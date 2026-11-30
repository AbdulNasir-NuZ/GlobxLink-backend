import { NextRequest } from "next/server";
import { z } from "zod";
import { corsHeaders, json } from "@/lib/api";
import { requireRole } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase";

export async function OPTIONS(request: Request) {
  return new Response(null, { status: 204, headers: corsHeaders(request) });
}

const updateSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  corridor: z.string().trim().max(100).nullable().optional(),
  corridor_direction: z.enum(["turkiye_to_africa", "africa_to_turkiye", "other"]).nullable().optional(),
  origin_country: z.string().trim().max(100).nullable().optional(),
  destination_country: z.string().trim().max(100).nullable().optional(),
  sector: z.string().trim().max(100).nullable().optional(),
  product: z.string().trim().max(200).nullable().optional(),
  product_name: z.string().trim().max(200).nullable().optional(),
  quantity: z.number().positive().nullable().optional(),
  quantity_unit: z.string().trim().max(40).nullable().optional(),
  currency: z.string().trim().length(3).nullable().optional(),
  estimated_value: z.number().nonnegative().nullable().optional(),
  buyer_id: z.string().uuid().nullable().optional(),
  supplier_id: z.string().uuid().nullable().optional(),
  checklist_template_id: z.string().uuid().nullable().optional(),
  internal_owner: z.string().uuid().nullable().optional(),
  stage: z.enum(["verify", "structure", "track", "coordinate"]).optional(),
  current_stage: z.enum(["verify", "structure", "track", "coordinate"]).optional(),
  status: z.enum(["draft", "active", "on_hold", "completed", "cancelled", "closed"]).optional(),
  actual_completion_date: z.iso.date().nullable().optional(),
  target_completion_date: z.iso.date().nullable().optional(),
  cancellation_reason: z.string().trim().max(2000).nullable().optional(),
}).refine((value) => Object.keys(value).length > 0, "At least one field is required");

function isUuid(value: string) {
  return z.string().uuid().safeParse(value).success;
}

export async function GET(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const auth = await requireRole(request, ["admin", "operations", "viewer"]);
  if ("error" in auth) return json(request, { error: auth.error }, { status: auth.status });
  const { id } = await context.params;
  if (!isUuid(id)) return json(request, { error: "Invalid transaction id" }, { status: 400 });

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
  if (!isUuid(id)) return json(request, { error: "Invalid transaction id" }, { status: 400 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json(request, { error: "Request body must be valid JSON" }, { status: 400 });
  }
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) return json(request, { error: "Invalid transaction data", details: parsed.error.issues }, { status: 400 });

  const fields = parsed.data;
  const status = fields.status;
  if (status && status !== "draft" && "buyer_id" in fields && !fields.buyer_id) {
    return json(request, { error: "An active transaction requires a buyer" }, { status: 400 });
  }
  if (status && status !== "draft" && !("buyer_id" in fields)) {
    const admin = createAdminClient();
    const { data: current, error: currentError } = await admin.from("transactions")
      .select("buyer_id").eq("id", id).maybeSingle();
    if (currentError) return json(request, { error: "Could not validate transaction" }, { status: 500 });
    if (!current) return json(request, { error: "Transaction not found" }, { status: 404 });
    if (!current.buyer_id) return json(request, { error: "An active transaction requires a buyer" }, { status: 400 });
  }
  if (status === "completed" && "actual_completion_date" in fields && !fields.actual_completion_date) {
    return json(request, { error: "Completion date is required" }, { status: 400 });
  }
  if (status === "completed" && !("actual_completion_date" in fields)) {
    const admin = createAdminClient();
    const { data: current, error: currentError } = await admin.from("transactions")
      .select("actual_completion_date").eq("id", id).maybeSingle();
    if (currentError) return json(request, { error: "Could not validate transaction" }, { status: 500 });
    if (!current) return json(request, { error: "Transaction not found" }, { status: 404 });
    if (!current.actual_completion_date) return json(request, { error: "Completion date is required" }, { status: 400 });
  }
  if (status === "cancelled" && "cancellation_reason" in fields && !fields.cancellation_reason?.trim()) {
    return json(request, { error: "Cancellation reason is required" }, { status: 400 });
  }
  if (status === "cancelled" && !("cancellation_reason" in fields)) {
    const admin = createAdminClient();
    const { data: current, error: currentError } = await admin.from("transactions")
      .select("cancellation_reason").eq("id", id).maybeSingle();
    if (currentError) return json(request, { error: "Could not validate transaction" }, { status: 500 });
    if (!current) return json(request, { error: "Transaction not found" }, { status: 404 });
    if (!current.cancellation_reason?.trim()) {
      return json(request, { error: "Cancellation reason is required" }, { status: 400 });
    }
  }

  const admin = createAdminClient();
  if (fields.internal_owner) {
    const { data: owner, error: ownerError } = await admin.from("profiles")
      .select("id,active,role").eq("id", fields.internal_owner).maybeSingle();
    if (ownerError) return json(request, { error: "Could not validate transaction owner" }, { status: 500 });
    if (!owner?.active || !["admin", "operations"].includes(owner.role)) {
      return json(request, { error: "Transaction owner must be an active admin or operations user" }, { status: 400 });
    }
  }

  const update: Record<string, unknown> = { ...fields, updated_by: auth.user.id };
  if (fields.current_stage || fields.stage) {
    update.current_stage = fields.current_stage ?? fields.stage;
    update.stage = fields.stage ?? fields.current_stage;
  }
  if ("product" in fields || "product_name" in fields) {
    const product = fields.product ?? fields.product_name ?? null;
    update.product = product;
    update.product_name = product;
  }
  for (const [key, value] of Object.entries(update)) {
    if (value === undefined) delete update[key];
  }

  const { data, error } = await admin.from("transactions").update(update).eq("id", id).select("*").maybeSingle();
  if (error) {
    if (error.code === "P0001") return json(request, { error: error.message }, { status: 400 });
    if (["23514", "23503", "23502"].includes(error.code ?? "")) {
      return json(request, { error: "Transaction update violates a business rule" }, { status: 400 });
    }
    return json(request, { error: "Could not update transaction" }, { status: 500 });
  }
  if (!data) return json(request, { error: "Transaction not found" }, { status: 404 });
  return json(request, { data });
}
