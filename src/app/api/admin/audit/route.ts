import { NextRequest } from "next/server";
import { z } from "zod";
import { corsHeaders, json } from "@/lib/api";
import { requireRole } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase";

export async function OPTIONS(request: Request) {
  return new Response(null, { status: 204, headers: corsHeaders(request) });
}

export async function GET(request: NextRequest) {
  const auth = await requireRole(request, ["admin"]);
  if ("error" in auth) return json(request, { error: auth.error }, { status: auth.status });
  const params = request.nextUrl.searchParams;
  const parsed = z.object({
    limit: z.coerce.number().int().min(1).max(100).default(50),
    offset: z.coerce.number().int().min(0).max(10000).default(0),
    actor_id: z.string().uuid().optional(),
    entity_id: z.string().uuid().optional(),
    entity_type: z.string().trim().min(1).max(100).optional(),
    action: z.string().trim().min(1).max(100).optional(),
  }).safeParse({
    limit: params.get("limit") ?? undefined,
    offset: params.get("offset") ?? undefined,
    actor_id: params.get("actor_id") ?? undefined,
    entity_id: params.get("entity_id") ?? undefined,
    entity_type: params.get("entity_type") ?? undefined,
    action: params.get("action") ?? undefined,
  });
  if (!parsed.success) return json(request, { error: "Invalid audit filters", details: parsed.error.issues }, { status: 400 });
  const admin = createAdminClient();
  let query = admin.from("audit_log").select("*", { count: "exact" })
    .order("at", { ascending: false }).range(parsed.data.offset, parsed.data.offset + parsed.data.limit - 1);
  if (parsed.data.actor_id) query = query.eq("actor_id", parsed.data.actor_id);
  if (parsed.data.entity_id) query = query.eq("entity_id", parsed.data.entity_id);
  if (parsed.data.entity_type) query = query.eq("entity_type", parsed.data.entity_type);
  if (parsed.data.action) query = query.eq("action", parsed.data.action);
  const { data, error, count } = await query;
  if (error) return json(request, { error: "Could not retrieve audit history" }, { status: 500 });
  return json(request, {
    data,
    pagination: { limit: parsed.data.limit, offset: parsed.data.offset, total: count ?? 0 },
  });
}

export async function POST(request: NextRequest) {
  const auth = await requireRole(request, ["admin"]);
  if ("error" in auth) return json(request, { error: auth.error }, { status: auth.status });
  return json(request, { error: "Audit entries are created by database triggers and controlled operations." }, { status: 405 });
}

export async function PATCH(request: NextRequest) {
  const auth = await requireRole(request, ["admin"]);
  if ("error" in auth) return json(request, { error: auth.error }, { status: auth.status });
  return json(request, { error: "Audit entries are append-only." }, { status: 405 });
}

export async function DELETE(request: NextRequest) {
  const auth = await requireRole(request, ["admin"]);
  if ("error" in auth) return json(request, { error: auth.error }, { status: auth.status });
  return json(request, { error: "Audit entries are append-only." }, { status: 405 });
}
