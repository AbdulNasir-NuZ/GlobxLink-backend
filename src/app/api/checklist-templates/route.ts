import { NextRequest } from "next/server";
import { z } from "zod";
import { corsHeaders, json } from "@/lib/api";
import { requireRole } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase";

export async function OPTIONS(request: Request) {
  return new Response(null, { status: 204, headers: corsHeaders(request) });
}

const schema = z.object({
  template_key: z.string().uuid().optional(),
  name: z.string().trim().min(1).max(300),
  corridor: z.string().trim().max(200).nullable().optional(),
  sector: z.string().trim().max(200).nullable().optional(),
  items: z.array(z.object({
    name: z.string().trim().min(1).max(500),
    stage: z.string().trim().max(100).default("verify"),
    is_mandatory: z.boolean().default(false),
    guidance: z.string().trim().max(2000).nullable().optional(),
    required_document_type: z.enum([
      "registration", "invoice", "contract", "specification", "packing_list", "certificate",
      "inspection_report", "shipping_document", "photo_video", "other",
    ]).nullable().optional(),
  })).max(250).default([]),
});

export async function GET(request: NextRequest) {
  const auth = await requireRole(request, ["admin", "operations", "viewer"]);
  if ("error" in auth) return json(request, { error: auth.error }, { status: auth.status });
  const admin = createAdminClient();
  let query = admin.from("checklist_templates").select("*,checklist_template_items(*)")
    .order("name").order("version", { ascending: false });
  if (request.nextUrl.searchParams.get("include_inactive") !== "true") query = query.eq("is_active", true);
  const search = request.nextUrl.searchParams.get("q")?.trim().slice(0, 100);
  if (search) query = query.ilike("name", `%${search}%`);
  const { data, error } = await query;
  if (error) return json(request, { error: "Could not retrieve checklist templates" }, { status: 500 });
  return json(request, { data });
}

export async function POST(request: NextRequest) {
  const auth = await requireRole(request, ["admin"]);
  if ("error" in auth) return json(request, { error: auth.error }, { status: auth.status });
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json(request, { error: "Request body must be valid JSON" }, { status: 400 });
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) return json(request, { error: "Invalid checklist template", details: parsed.error.issues }, { status: 400 });
  const admin = createAdminClient();
  const { data, error } = await admin.rpc("create_checklist_template_version", {
    p_template_key: parsed.data.template_key ?? null,
    p_name: parsed.data.name,
    p_corridor: parsed.data.corridor ?? null,
    p_sector: parsed.data.sector ?? null,
    p_actor: auth.user.id,
    p_items: parsed.data.items,
  });
  if (error) {
    if (["23503", "23514", "23502", "22P02"].includes(error.code ?? "")) {
      return json(request, { error: "Checklist template data violates a database rule" }, { status: 400 });
    }
    if (error.message.includes("version not found")) return json(request, { error: "Active checklist template version not found" }, { status: 404 });
    if (error.code === "P0001") return json(request, { error: error.message }, { status: 400 });
    return json(request, { error: "Could not create checklist template version" }, { status: 500 });
  }
  return json(request, { data }, { status: 201 });
}

export async function PATCH(request: NextRequest) {
  const auth = await requireRole(request, ["admin"]);
  if ("error" in auth) return json(request, { error: auth.error }, { status: auth.status });
  return json(request, { error: "Checklist templates are versioned; create a new version instead." }, { status: 405 });
}

export async function DELETE(request: NextRequest) {
  const auth = await requireRole(request, ["admin"]);
  if ("error" in auth) return json(request, { error: auth.error }, { status: auth.status });
  return json(request, { error: "Checklist templates cannot be deleted." }, { status: 405 });
}
