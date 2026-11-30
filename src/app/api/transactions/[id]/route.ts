import { NextRequest } from "next/server";
import { z } from "zod";
import { corsHeaders, json } from "@/lib/api";
import { requireRole } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase";

export async function OPTIONS(request: Request) {
  return new Response(null, { status: 204, headers: corsHeaders(request) });
}

const updateSchema = z.object({
  corridor: z.string().trim().max(100).optional(),
  sector: z.string().trim().max(100).optional(),
  product: z.string().trim().max(200).optional(),
  buyer_id: z.string().uuid().optional(),
  supplier_id: z.string().uuid().optional(),
  stage: z.enum(["verify", "structure", "track", "coordinate"]).optional(),
  status: z.enum(["active", "completed", "on_hold", "closed"]).optional(),
});

export async function GET(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const auth = await requireRole(request, ["admin", "operations", "viewer"]);
  if ("error" in auth) return json(request, { error: auth.error }, { status: auth.status });
  const { id } = await context.params;
  const admin = createAdminClient();
  const { data, error } = await admin.from("transactions").select("*").eq("id", id).maybeSingle();
  if (error) return json(request, { error: "Could not retrieve transaction" }, { status: 500 });
  if (!data) return json(request, { error: "Transaction not found" }, { status: 404 });
  return json(request, { data });
}

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const auth = await requireRole(request, ["admin", "operations"]);
  if ("error" in auth) return json(request, { error: auth.error }, { status: auth.status });
  const { id } = await context.params;
  const parsed = updateSchema.safeParse(await request.json());
  if (!parsed.success) return json(request, { error: "Invalid transaction data" }, { status: 400 });

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("transactions")
    .update({ ...parsed.data, updated_at: new Date().toISOString() })
    .eq("id", id)
    .select("*")
    .maybeSingle();
  if (error) return json(request, { error: "Could not update transaction" }, { status: 500 });
  if (!data) return json(request, { error: "Transaction not found" }, { status: 404 });

  await admin.from("audit_log").insert({
    actor_id: auth.user.id,
    entity_type: "transaction",
    entity_id: id,
    action: "updated",
    details: parsed.data,
  });
  return json(request, { data });
}
