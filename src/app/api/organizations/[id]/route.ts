import { NextRequest } from "next/server";
import { z } from "zod";
import { corsHeaders, json } from "@/lib/api";
import { requireRole } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase";

export async function OPTIONS(request: Request) {
  return new Response(null, { status: 204, headers: corsHeaders(request) });
}

const updateSchema = z.object({
  legal_name: z.string().trim().min(1).max(300).optional(),
  trading_name: z.string().trim().max(300).nullable().optional(),
  country_code: z.string().trim().length(2).toUpperCase().nullable().optional(),
  country: z.string().trim().max(100).nullable().optional(),
  city: z.string().trim().max(200).nullable().optional(),
  registration_number: z.string().trim().max(200).nullable().optional(),
  website: z.url().nullable().optional(),
  address: z.string().trim().max(1000).nullable().optional(),
  sector: z.string().trim().max(200).nullable().optional(),
  phase1_type: z.enum(["buyer", "supplier", "logistics", "inspection", "bank_financial", "other"]).optional(),
  phase1_status: z.enum(["active", "inactive", "under_review"]).optional(),
  contact_email: z.email().nullable().optional(),
  phone: z.string().trim().max(100).nullable().optional(),
  notes: z.string().trim().max(5000).nullable().optional(),
  archived: z.boolean().optional(),
}).refine((value) => Object.keys(value).length > 0);

function isUuid(value: string) {
  return z.string().uuid().safeParse(value).success;
}

export async function GET(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const auth = await requireRole(request, ["admin", "operations", "viewer"]);
  if ("error" in auth) return json(request, { error: auth.error }, { status: auth.status });
  const { id } = await context.params;
  if (!isUuid(id)) return json(request, { error: "Invalid organization id" }, { status: 400 });
  const admin = createAdminClient();
  const { data: organization, error: organizationError } = await admin.from("organizations").select("*,contacts(*)")
    .eq("id", id).maybeSingle();
  if (organizationError) return json(request, { error: "Could not retrieve organization" }, { status: 500 });
  if (!organization) return json(request, { error: "Organization not found" }, { status: 404 });
  let documentsQuery = admin.from("documents")
    .select("id,transaction_id,document_name,document_type,version_number,review_status,is_restricted,uploaded_at")
    .eq("organization_id", id).order("uploaded_at", { ascending: false });
  if (auth.role === "viewer") documentsQuery = documentsQuery.eq("is_restricted", false);
  const [partiesResult, documentsResult, verificationsResult] = await Promise.all([
    admin.from("transaction_parties").select("transaction_id,role,transactions(id,reference,title,status,current_stage)")
      .eq("organization_id", id),
    documentsQuery,
    admin.from("verifications").select("*").eq("organization_id", id).order("checked_at", { ascending: false }),
  ]);
  if (partiesResult.error || documentsResult.error || verificationsResult.error) {
    return json(request, { error: "Could not retrieve linked organization records" }, { status: 500 });
  }
  return json(request, {
    data: {
      ...organization,
      transactions: partiesResult.data ?? [],
      documents: documentsResult.data ?? [],
      verifications: verificationsResult.data ?? [],
    },
  });
}

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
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
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) return json(request, { error: "Invalid organization data", details: parsed.error.issues }, { status: 400 });

  const { archived, ...fields } = parsed.data;
  const update: Record<string, unknown> = {
    ...fields,
    updated_by: auth.user.id,
  };
  if (fields.legal_name) {
    update.name = fields.legal_name;
  }
  if (fields.phase1_type) {
    update.organization_type = fields.phase1_type === "bank_financial" ? "bank" : fields.phase1_type;
  }
  if (archived !== undefined) update.archived_at = archived ? new Date().toISOString() : null;

  const admin = createAdminClient();
  const { data, error } = await admin.from("organizations").update(update).eq("id", id).select("*").maybeSingle();
  if (error) {
    if (["23503", "23514", "23502"].includes(error.code ?? "")) {
      return json(request, { error: "Organization update violates a database rule" }, { status: 400 });
    }
    return json(request, { error: "Could not update organization" }, { status: 500 });
  }
  if (!data) return json(request, { error: "Organization not found" }, { status: 404 });
  return json(request, { data });
}

export async function DELETE(request: NextRequest) {
  const auth = await requireRole(request, ["admin", "operations"]);
  if ("error" in auth) return json(request, { error: auth.error }, { status: auth.status });
  return json(request, { error: "Organizations cannot be deleted; archive the organization instead." }, { status: 405 });
}
