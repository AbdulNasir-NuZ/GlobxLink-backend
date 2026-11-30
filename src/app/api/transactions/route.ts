import { NextRequest } from "next/server";
import { z } from "zod";
import { corsHeaders, json } from "@/lib/api";
import { requireRole } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase";

export async function OPTIONS(request: Request) {
  return new Response(null, { status: 204, headers: corsHeaders(request) });
}

const transactionSchema = z.object({
  enquiry_id: z.string().uuid().optional(),
  title: z.string().trim().min(1).max(200).optional(),
  corridor: z.string().trim().max(100).optional(),
  corridor_direction: z.enum(["turkiye_to_africa", "africa_to_turkiye", "other"]).optional(),
  origin_country: z.string().trim().max(100).optional(),
  destination_country: z.string().trim().max(100).optional(),
  sector: z.string().trim().max(100).optional(),
  product: z.string().trim().max(200).optional(),
  product_name: z.string().trim().max(200).optional(),
  quantity: z.number().positive().optional(),
  quantity_unit: z.string().trim().max(40).optional(),
  currency: z.string().trim().length(3).optional(),
  estimated_value: z.number().nonnegative().optional(),
  buyer_id: z.string().uuid().optional(),
  supplier_id: z.string().uuid().optional(),
  checklist_template_id: z.string().uuid().optional(),
  stage: z.enum(["verify", "structure", "track", "coordinate"]).optional(),
  current_stage: z.enum(["verify", "structure", "track", "coordinate"]).optional(),
  status: z.enum(["draft", "active", "on_hold", "completed", "cancelled", "closed"]).default("draft"),
  actual_completion_date: z.iso.date().optional(),
  target_completion_date: z.iso.date().optional(),
  cancellation_reason: z.string().trim().max(2000).optional(),
  idempotency_key: z.string().trim().min(8).max(200).optional(),
}).superRefine((value, context) => {
  if (!value.title && !value.product && !value.product_name) {
    context.addIssue({ code: "custom", path: ["title"], message: "A transaction title or product is required." });
  }
  if (value.status !== "draft" && !value.buyer_id) {
    context.addIssue({ code: "custom", path: ["buyer_id"], message: "An active transaction requires a buyer." });
  }
  if (value.status === "completed" && !value.actual_completion_date) {
    context.addIssue({ code: "custom", path: ["actual_completion_date"], message: "Completion date is required." });
  }
  if (value.status === "cancelled" && !value.cancellation_reason) {
    context.addIssue({ code: "custom", path: ["cancellation_reason"], message: "Cancellation reason is required." });
  }
});

export async function GET(request: NextRequest) {
  const auth = await requireRole(request, ["admin", "operations", "viewer"]);
  if ("error" in auth) return json(request, { error: auth.error }, { status: auth.status });

  const params = request.nextUrl.searchParams;
  const pagination = z.object({
    limit: z.coerce.number().int().min(1).max(100).default(50),
    offset: z.coerce.number().int().min(0).max(10000).default(0),
  }).safeParse({
    limit: params.get("limit") ?? undefined,
    offset: params.get("offset") ?? undefined,
  });
  if (!pagination.success) return json(request, { error: "Invalid pagination values" }, { status: 400 });
  const { limit, offset } = pagination.data;
  const sortFields = {
    created: "created_at",
    updated: "updated_at",
    due: "target_completion_date",
  } as const;
  const sort = params.get("sort");
  const orderBy = sort && Object.prototype.hasOwnProperty.call(sortFields, sort)
    ? sortFields[sort as keyof typeof sortFields]
    : "created_at";
  const ascending = params.get("direction") === "asc";
  const admin = createAdminClient();
  let query = admin.from("transactions").select("*", { count: "exact" })
    .order(orderBy, { ascending, nullsFirst: false }).range(offset, offset + limit - 1);
  const status = params.get("status");
  const stage = params.get("stage");
  const owner = params.get("owner");
  const buyer = params.get("buyer");
  const supplier = params.get("supplier");
  const corridor = params.get("corridor");
  const sector = params.get("sector");
  const reference = params.get("reference");

  for (const [name, value] of [["owner", owner], ["buyer", buyer], ["supplier", supplier]] as const) {
    if (value && !z.string().uuid().safeParse(value).success) {
      return json(request, { error: `Invalid ${name} filter` }, { status: 400 });
    }
  }
  if (status && !["draft", "active", "on_hold", "completed", "cancelled", "closed"].includes(status)) {
    return json(request, { error: "Invalid status filter" }, { status: 400 });
  }
  if (stage && !["verify", "structure", "track", "coordinate"].includes(stage)) {
    return json(request, { error: "Invalid stage filter" }, { status: 400 });
  }
  if (corridor && !["turkiye_to_africa", "africa_to_turkiye", "other"].includes(corridor)) {
    return json(request, { error: "Invalid corridor filter" }, { status: 400 });
  }

  if (status) query = query.eq("status", status);
  if (stage) query = query.eq("current_stage", stage);
  if (owner) query = query.eq("internal_owner", owner);
  if (buyer) query = query.eq("buyer_id", buyer);
  if (supplier) query = query.eq("supplier_id", supplier);
  if (corridor) query = query.eq("corridor_direction", corridor);
  if (sector) query = query.eq("sector", sector);
  if (reference) query = query.ilike("reference", `%${reference.slice(0, 80)}%`);

  const { data, error, count } = await query;
  if (error) return json(request, { error: "Could not retrieve transactions" }, { status: 500 });
  return json(request, { data, pagination: { limit, offset, total: count ?? 0 } });
}

export async function POST(request: NextRequest) {
  const auth = await requireRole(request, ["admin", "operations"]);
  if ("error" in auth) return json(request, { error: auth.error }, { status: auth.status });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json(request, { error: "Request body must be valid JSON" }, { status: 400 });
  }
  const parsed = transactionSchema.safeParse(body);
  if (!parsed.success) return json(request, { error: "Invalid transaction data", details: parsed.error.issues }, { status: 400 });

  const { idempotency_key: bodyKey, ...input } = parsed.data;
  const headerKey = request.headers.get("idempotency-key")?.trim();
  if (headerKey && !z.string().min(8).max(200).safeParse(headerKey).success) {
    return json(request, { error: "Idempotency-Key must be between 8 and 200 characters" }, { status: 400 });
  }
  const idempotencyKey = headerKey || bodyKey;
  const admin = createAdminClient();

  if (idempotencyKey) {
    const { data: existing, error: lookupError } = await admin.from("transactions")
      .select("*").eq("idempotency_key", idempotencyKey).maybeSingle();
    if (lookupError) return json(request, { error: "Could not check the idempotency key" }, { status: 500 });
    if (existing) {
      if (existing.created_by !== auth.user.id) {
        return json(request, { error: "Idempotency key has already been used" }, { status: 409 });
      }
      return json(request, { data: existing, replayed: true });
    }
  }

  const product = input.product_name ?? input.product;
  const title = input.title ?? product;
  const { data, error } = await admin.from("transactions").insert({
    ...input,
    title,
    product,
    product_name: product,
    current_stage: input.current_stage ?? input.stage ?? "verify",
    stage: input.stage ?? input.current_stage ?? "verify",
    status: input.status,
    transaction_ref: null,
    reference: null,
    idempotency_key: idempotencyKey ?? null,
    internal_owner: auth.user.id,
    created_by: auth.user.id,
    updated_by: auth.user.id,
  }).select("*").single();
  if (error) {
    if (error.code === "23505" && idempotencyKey) {
      const { data: existing, error: lookupError } = await admin.from("transactions")
        .select("*").eq("idempotency_key", idempotencyKey).maybeSingle();
      if (lookupError) return json(request, { error: "Could not check the idempotency key" }, { status: 500 });
      if (existing?.created_by === auth.user.id) return json(request, { data: existing, replayed: true });
    }
    if (error.code === "23505") return json(request, { error: "Transaction reference or idempotency key already exists" }, { status: 409 });
    if (error.code === "P0001") return json(request, { error: error.message }, { status: 400 });
    if (["23503", "23514", "23502"].includes(error.code ?? "")) {
      return json(request, { error: "Transaction data does not meet the database business rules" }, { status: 400 });
    }
    return json(request, { error: "Could not create transaction" }, { status: 500 });
  }
  return json(request, { data, replayed: false }, { status: 201 });
}
