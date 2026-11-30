import { NextRequest } from "next/server";
import { z } from "zod";
import { corsHeaders, json } from "@/lib/api";
import { requireRole } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase";

export async function OPTIONS(request: Request) {
  return new Response(null, { status: 204, headers: corsHeaders(request) });
}

const contactSchema = z.object({
  full_name: z.string().trim().min(1).max(200),
  email: z.email().nullable().optional(),
  phone: z.string().trim().max(100).nullable().optional(),
  position: z.string().trim().max(200).nullable().optional(),
  preferred_language: z.string().trim().max(40).nullable().optional(),
  is_primary: z.boolean().default(false),
  notes: z.string().trim().max(5000).nullable().optional(),
});

function isUuid(value: string) {
  return z.string().uuid().safeParse(value).success;
}

export async function GET(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const auth = await requireRole(request, ["admin", "operations", "viewer"]);
  if ("error" in auth) return json(request, { error: auth.error }, { status: auth.status });
  const { id } = await context.params;
  if (!isUuid(id)) return json(request, { error: "Invalid organization id" }, { status: 400 });
  const admin = createAdminClient();
  const { data, error } = await admin.from("contacts").select("*").eq("organization_id", id)
    .is("archived_at", null).order("is_primary", { ascending: false }).order("full_name");
  if (error) return json(request, { error: "Could not retrieve organization contacts" }, { status: 500 });
  return json(request, { data });
}

export async function POST(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const auth = await requireRole(request, ["admin", "operations"]);
  if ("error" in auth) return json(request, { error: auth.error }, { status: auth.status });
  const { id } = await context.params;
  if (!isUuid(id)) return json(request, { error: "Invalid organization id" }, { status: 400 });
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json(request, { error: "Request body must be valid JSON" }, { status: 400 });
  }
  const parsed = contactSchema.safeParse(body);
  if (!parsed.success) return json(request, { error: "Invalid contact data", details: parsed.error.issues }, { status: 400 });

  const admin = createAdminClient();
  const input = parsed.data;
  const { data, error } = await admin.rpc("create_organization_contact", {
    p_organization_id: id,
    p_name: input.full_name,
    p_email: input.email ?? null,
    p_phone: input.phone ?? null,
    p_position: input.position ?? null,
    p_preferred_language: input.preferred_language ?? null,
    p_is_primary: input.is_primary,
    p_notes: input.notes ?? null,
    p_actor: auth.user.id,
  });
  if (error) {
    if (["23503", "23514", "23502"].includes(error.code ?? "")) {
      return json(request, { error: "Contact data violates a database rule" }, { status: 400 });
    }
    return json(request, { error: "Could not create organization contact" }, { status: 500 });
  }
  return json(request, { data }, { status: 201 });
}
