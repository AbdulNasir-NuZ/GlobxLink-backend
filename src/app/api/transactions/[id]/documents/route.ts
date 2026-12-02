import { createHash } from "node:crypto";
import { NextRequest } from "next/server";
import { z } from "zod";
import { corsHeaders, json } from "@/lib/api";
import { requireRole } from "@/lib/auth";
import {
  DOCUMENT_BUCKET, MAX_INLINE_UPLOAD_BYTES, buildStorageKey, documentMetadataSchema,
  isAcceptedFile, isAcceptedSize, isStorageKeyForTransaction, normalizeMimeType, type DocumentMetadata,
} from "@/lib/documents";
import { createAdminClient } from "@/lib/supabase";

export async function OPTIONS(request: Request) {
  return new Response(null, { status: 204, headers: corsHeaders(request) });
}

type AdminClient = ReturnType<typeof createAdminClient>;

function isUuid(value: string) {
  return z.string().uuid().safeParse(value).success;
}

export async function GET(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const auth = await requireRole(request, ["admin", "operations", "viewer"]);
  if ("error" in auth) return json(request, { error: auth.error }, { status: auth.status });
  const { id } = await context.params;
  if (!isUuid(id)) return json(request, { error: "Invalid transaction id" }, { status: 400 });
  const admin = createAdminClient();
  let query = admin.from("documents")
    .select("id,transaction_id,organization_id,document_key,version_number,document_name,document_type,mime_type,size_bytes,source_party,document_date,uploaded_by,uploaded_at,review_status,is_restricted,expiry_date,notes")
    .eq("transaction_id", id).order("uploaded_at", { ascending: false });
  if (auth.role === "viewer") query = query.eq("is_restricted", false);
  const { data, error } = await query;
  if (error) return json(request, { error: "Could not retrieve transaction documents" }, { status: 500 });
  return json(request, { data });
}

/**
 * Records a stored file as a document version. `removeOnFailure` is false when
 * the failure means the file already belongs to a recorded document.
 */
async function recordDocument(
  request: Request,
  admin: AdminClient,
  input: {
    transactionId: string; storageKey: string; mimeType: string; sizeBytes: number;
    checksum: string; uploadedBy: string; metadata: DocumentMetadata;
  },
) {
  const { metadata } = input;
  const { data, error } = await admin.rpc("create_document_version", {
    p_document_key: metadata.document_key,
    p_transaction_id: input.transactionId,
    p_organization_id: metadata.organization_id,
    p_document_type: metadata.document_type,
    p_document_name: metadata.document_name,
    p_storage_key: input.storageKey,
    p_mime_type: input.mimeType,
    p_size_bytes: input.sizeBytes,
    p_sha256: input.checksum,
    p_source_party: metadata.source_party,
    p_document_date: metadata.document_date,
    p_uploaded_by: input.uploadedBy,
    p_is_restricted: metadata.is_restricted,
    p_expiry_date: metadata.expiry_date,
    p_notes: metadata.notes,
  });
  if (!error) return json(request, { data }, { status: 201 });

  // A duplicate storage key means this upload was already recorded; keep the file.
  if (error.code === "23505") {
    return json(request, { error: "This upload has already been recorded as a document" }, { status: 409 });
  }
  const { error: cleanupError } = await admin.storage.from(DOCUMENT_BUCKET).remove([input.storageKey]);
  if (cleanupError) {
    console.error("Orphaned document upload", { storageKey: input.storageKey, cleanupError });
    return json(request, { error: "Document metadata failed and uploaded file cleanup failed; contact support with the upload time." }, { status: 500 });
  }
  if (error.code === "23503") {
    return json(request, { error: "The transaction, organization or document key does not exist" }, { status: 400 });
  }
  if (error.code === "P0001") return json(request, { error: error.message }, { status: 400 });
  if (["23514", "23502", "22023"].includes(error.code ?? "")) {
    return json(request, { error: "Document metadata violates a database rule" }, { status: 400 });
  }
  return json(request, { error: "Could not save document metadata" }, { status: 500 });
}

const completeSchema = documentMetadataSchema.extend({ storage_key: z.string().min(1).max(400) });

/**
 * Two ways to add a document:
 *  - multipart/form-data with a `file` field, for files up to 4 MB;
 *  - application/json with the `storage_key` returned by
 *    POST .../documents/upload-url, after the file was sent to that URL.
 */
export async function POST(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const auth = await requireRole(request, ["admin", "operations"]);
  if ("error" in auth) return json(request, { error: auth.error }, { status: auth.status });
  const { id: transactionId } = await context.params;
  if (!isUuid(transactionId)) return json(request, { error: "Invalid transaction id" }, { status: 400 });
  const admin = createAdminClient();

  if (request.headers.get("content-type")?.includes("application/json")) {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return json(request, { error: "Request body must be valid JSON" }, { status: 400 });
    }
    const parsed = completeSchema.safeParse(body);
    if (!parsed.success) return json(request, { error: "Invalid document metadata", details: parsed.error.issues }, { status: 400 });
    const { storage_key: storageKey, ...metadata } = parsed.data;
    if (!isStorageKeyForTransaction(storageKey, transactionId)) {
      return json(request, { error: "storage_key does not belong to this transaction" }, { status: 400 });
    }

    const { data: stored, error: downloadError } = await admin.storage.from(DOCUMENT_BUCKET).download(storageKey);
    if (downloadError || !stored) {
      return json(request, { error: "No uploaded file was found for this storage_key" }, { status: 404 });
    }
    const mimeType = normalizeMimeType(stored.type);
    if (!isAcceptedSize(stored.size) || !isAcceptedFile(storageKey, mimeType)) {
      await admin.storage.from(DOCUMENT_BUCKET).remove([storageKey]);
      return json(request, { error: "The uploaded file type or size is not supported" }, { status: 415 });
    }
    const checksum = createHash("sha256").update(Buffer.from(await stored.arrayBuffer())).digest("hex");
    return recordDocument(request, admin, {
      transactionId, storageKey, mimeType, sizeBytes: stored.size, checksum, uploadedBy: auth.user.id, metadata,
    });
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return json(request, { error: "Request must be multipart form data or JSON" }, { status: 400 });
  }
  const file = form.get("file");
  if (!(file instanceof File)) return json(request, { error: "A document file is required" }, { status: 400 });
  if (file.size < 1) return json(request, { error: "The document file is empty" }, { status: 400 });
  if (file.size > MAX_INLINE_UPLOAD_BYTES) {
    return json(request, {
      error: "Files over 4 MB must be sent through a signed upload URL: POST documents/upload-url, upload the file, then POST the returned storage_key here.",
    }, { status: 413 });
  }
  const mimeType = normalizeMimeType(file.type);
  if (!isAcceptedFile(file.name, mimeType)) {
    return json(request, { error: "This document file type is not supported" }, { status: 415 });
  }
  const text = (name: string) => {
    const value = form.get(name);
    return typeof value === "string" ? value : undefined;
  };
  const parsed = documentMetadataSchema.safeParse({
    document_type: text("document_type") || undefined,
    document_name: text("document_name") || file.name,
    source_party: text("source_party"),
    organization_id: text("organization_id"),
    document_key: text("document_key"),
    document_date: text("document_date"),
    expiry_date: text("expiry_date"),
    notes: text("notes"),
    is_restricted: text("is_restricted")?.toLowerCase() || undefined,
  });
  if (!parsed.success) return json(request, { error: "Invalid document metadata", details: parsed.error.issues }, { status: 400 });

  const fileContent = Buffer.from(await file.arrayBuffer());
  const checksum = createHash("sha256").update(fileContent).digest("hex");
  const storageKey = buildStorageKey(transactionId, file.name);
  const { error: uploadError } = await admin.storage.from(DOCUMENT_BUCKET).upload(storageKey, fileContent, {
    contentType: mimeType,
    cacheControl: "3600",
    upsert: false,
  });
  if (uploadError) return json(request, { error: "Could not store document file" }, { status: 500 });

  return recordDocument(request, admin, {
    transactionId, storageKey, mimeType, sizeBytes: file.size, checksum, uploadedBy: auth.user.id, metadata: parsed.data,
  });
}
