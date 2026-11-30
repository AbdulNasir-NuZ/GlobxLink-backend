import { NextRequest } from "next/server";
import { z } from "zod";
import { corsHeaders, json } from "@/lib/api";
import { requireRole } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase";

export async function OPTIONS(request: Request) {
  return new Response(null, { status: 204, headers: corsHeaders(request) });
}

const schema = z.object({
  document_id: z.string().uuid(),
  expires_in: z.number().int().min(30).max(900).default(300),
});

export async function POST(request: NextRequest) {
  const auth = await requireRole(request, ["admin", "operations", "viewer"]);
  if ("error" in auth) return json(request, { error: auth.error }, { status: auth.status });
  const parsed = schema.safeParse(await request.json());
  if (!parsed.success) return json(request, { error: "Invalid document request" }, { status: 400 });

  const admin = createAdminClient();
  const { data: document, error } = await admin
    .from("documents")
    .select("storage_path, restricted, is_restricted")
    .eq("id", parsed.data.document_id)
    .maybeSingle();
  if (error || !document) return json(request, { error: "Document not found" }, { status: 404 });
  if ((document.is_restricted ?? document.restricted) && auth.role === "viewer") {
    return json(request, { error: "Restricted document" }, { status: 403 });
  }

  const { data, error: signedError } = await admin.storage
    .from("trade-documents")
    .createSignedUrl(document.storage_path, parsed.data.expires_in);
  if (signedError || !data) return json(request, { error: "Could not create download URL" }, { status: 500 });

  return json(request, { url: data.signedUrl, expires_in: parsed.data.expires_in });
}
