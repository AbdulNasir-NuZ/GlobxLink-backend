import { NextRequest } from "next/server";
import { z } from "zod";
import { corsHeaders, json } from "@/lib/api";
import { requireRole } from "@/lib/auth";
import { DOCUMENT_BUCKET, MAX_DOCUMENT_BYTES, buildStorageKey, isAcceptedFile, normalizeMimeType } from "@/lib/documents";
import { createAdminClient } from "@/lib/supabase";

export async function OPTIONS(request: Request) {
  return new Response(null, { status: 204, headers: corsHeaders(request) });
}

const schema = z.object({
  file_name: z.string().trim().min(1).max(300),
  mime_type: z.string().trim().min(1).max(200),
  size_bytes: z.number().int().min(1).max(MAX_DOCUMENT_BYTES),
});

/**
 * Issues a one-time URL the client uploads the file to directly, so large
 * files never pass through this API. The storage bucket enforces the 20 MB
 * limit and the allowed content types; the document is recorded afterwards by
 * POST .../documents with the returned storage_key.
 */
export async function POST(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const auth = await requireRole(request, ["admin", "operations"]);
  if ("error" in auth) return json(request, { error: auth.error }, { status: auth.status });
  const { id: transactionId } = await context.params;
  if (!z.string().uuid().safeParse(transactionId).success) {
    return json(request, { error: "Invalid transaction id" }, { status: 400 });
  }
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json(request, { error: "Request body must be valid JSON" }, { status: 400 });
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return json(request, { error: "A file name, content type and a size of 1 byte to 20 MB are required", details: parsed.error.issues }, { status: 400 });
  }
  const mimeType = normalizeMimeType(parsed.data.mime_type);
  if (!isAcceptedFile(parsed.data.file_name, mimeType)) {
    return json(request, { error: "This document file type is not supported" }, { status: 415 });
  }

  const admin = createAdminClient();
  const { data: transaction, error: transactionError } = await admin.from("transactions")
    .select("id").eq("id", transactionId).maybeSingle();
  if (transactionError) return json(request, { error: "Could not validate transaction" }, { status: 500 });
  if (!transaction) return json(request, { error: "Transaction not found" }, { status: 404 });

  const storageKey = buildStorageKey(transactionId, parsed.data.file_name);
  const { data, error } = await admin.storage.from(DOCUMENT_BUCKET).createSignedUploadUrl(storageKey);
  if (error || !data) return json(request, { error: "Could not create an upload URL" }, { status: 500 });

  return json(request, {
    data: {
      storage_key: storageKey,
      bucket: DOCUMENT_BUCKET,
      upload_url: data.signedUrl,
      token: data.token,
      method: "PUT",
      headers: { "content-type": mimeType },
      expires_in: 7200,
    },
  }, { status: 201 });
}
