import { createHash, randomUUID } from "node:crypto";
import { NextRequest } from "next/server";
import { z } from "zod";
import { corsHeaders, json } from "@/lib/api";
import { requireRole } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase";

export async function OPTIONS(request: Request) {
  return new Response(null, { status: 204, headers: corsHeaders(request) });
}

const documentType = z.enum([
  "registration", "invoice", "contract", "specification", "packing_list", "certificate",
  "inspection_report", "shipping_document", "photo_video", "other",
]);
const acceptedMimeTypes = new Set([
  "application/pdf", "image/jpeg", "image/png", "image/webp", "image/gif",
  "video/mp4", "video/quicktime", "text/plain", "text/csv",
  "application/msword", "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.ms-excel", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
]);
const acceptedExtensions = new Set([
  ".pdf", ".jpg", ".jpeg", ".png", ".webp", ".gif", ".mp4", ".mov", ".txt", ".csv",
  ".doc", ".docx", ".xls", ".xlsx",
]);
const maxBytes = 20 * 1024 * 1024;

function isUuid(value: string) {
  return z.string().uuid().safeParse(value).success;
}

function safeFileName(value: string) {
  const cleaned = value.normalize("NFKC").replace(/[^\w.-]+/g, "_").replace(/^\.+/, "").slice(-120);
  return cleaned || "document";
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

export async function POST(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const auth = await requireRole(request, ["admin", "operations"]);
  if ("error" in auth) return json(request, { error: auth.error }, { status: auth.status });
  const { id: transactionId } = await context.params;
  if (!isUuid(transactionId)) return json(request, { error: "Invalid transaction id" }, { status: 400 });

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return json(request, { error: "Request must be multipart form data" }, { status: 400 });
  }
  const file = form.get("file");
  if (!(file instanceof File)) return json(request, { error: "A document file is required" }, { status: 400 });
  if (file.size < 1 || file.size > maxBytes) {
    return json(request, { error: "Document must be between 1 byte and 20 MB" }, { status: 413 });
  }
  const mimeType = file.type.toLowerCase();
  const extension = file.name.toLowerCase().match(/\.[^.]+$/)?.[0] ?? "";
  if (!acceptedMimeTypes.has(mimeType) || !acceptedExtensions.has(extension)) {
    return json(request, { error: "This document file type is not supported" }, { status: 415 });
  }

  const documentTypeResult = documentType.safeParse(form.get("document_type") || "other");
  const documentName = String(form.get("document_name") || file.name).trim();
  const sourceParty = String(form.get("source_party") || "").trim();
  const organizationId = String(form.get("organization_id") || "").trim();
  const documentKey = String(form.get("document_key") || "").trim();
  const documentDate = String(form.get("document_date") || "").trim();
  const expiryDate = String(form.get("expiry_date") || "").trim();
  const notes = String(form.get("notes") || "").trim();
  const restrictedValue = String(form.get("is_restricted") ?? "true").toLowerCase();
  if (!documentTypeResult.success || !documentName || documentName.length > 300 || !sourceParty || sourceParty.length > 200 ||
      (organizationId && !isUuid(organizationId)) || (documentKey && !isUuid(documentKey)) ||
      (documentDate && !z.iso.date().safeParse(documentDate).success) ||
      (expiryDate && !z.iso.date().safeParse(expiryDate).success) ||
      !["true", "false"].includes(restrictedValue) || notes.length > 5000) {
    return json(request, { error: "Invalid document metadata" }, { status: 400 });
  }

  const admin = createAdminClient();
  const fileContent = Buffer.from(await file.arrayBuffer());
  const checksum = createHash("sha256").update(fileContent).digest("hex");
  const storageKey = `${transactionId}/${randomUUID()}-${safeFileName(file.name)}`;
  const { error: uploadError } = await admin.storage.from("trade-documents").upload(storageKey, fileContent, {
    contentType: mimeType,
    cacheControl: "3600",
    upsert: false,
  });
  if (uploadError) return json(request, { error: "Could not store document file" }, { status: 500 });

  const { data, error } = await admin.rpc("create_document_version", {
    p_document_key: documentKey || null,
    p_transaction_id: transactionId,
    p_organization_id: organizationId || null,
    p_document_type: documentTypeResult.data,
    p_document_name: documentName,
    p_storage_key: storageKey,
    p_mime_type: mimeType,
    p_size_bytes: file.size,
    p_sha256: checksum,
    p_source_party: sourceParty,
    p_document_date: documentDate || null,
    p_uploaded_by: auth.user.id,
    p_is_restricted: restrictedValue === "true",
    p_expiry_date: expiryDate || null,
    p_notes: notes || null,
  });
  if (error) {
    const { error: cleanupError } = await admin.storage.from("trade-documents").remove([storageKey]);
    if (cleanupError) {
      return json(request, { error: "Document metadata failed and uploaded file cleanup failed; contact support with the upload time." }, { status: 500 });
    }
    if (error.code === "P0001" || ["23503", "23514", "23502", "22023"].includes(error.code ?? "")) {
      return json(request, { error: "Document metadata violates a database rule" }, { status: 400 });
    }
    return json(request, { error: "Could not save document metadata" }, { status: 500 });
  }
  return json(request, { data }, { status: 201 });
}
