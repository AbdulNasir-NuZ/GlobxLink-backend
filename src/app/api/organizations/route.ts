import { NextRequest } from "next/server";
import { z } from "zod";
import { corsHeaders, json } from "@/lib/api";
import { requireRole } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase";

export async function OPTIONS(request: Request) {
  return new Response(null, { status: 204, headers: corsHeaders(request) });
}

const organizationSchema = z.object({
  legal_name: z.string().trim().min(1).max(300),
  trading_name: z.string().trim().max(300).nullable().optional(),
  country_code: z.string().trim().length(2).toUpperCase().nullable().optional(),
  country: z.string().trim().max(100).nullable().optional(),
  city: z.string().trim().max(200).nullable().optional(),
  registration_number: z.string().trim().max(200).nullable().optional(),
  website: z.url().nullable().optional(),
  address: z.string().trim().max(1000).nullable().optional(),
  sector: z.string().trim().max(200).nullable().optional(),
  phase1_type: z.enum(["buyer", "supplier", "logistics", "inspection", "bank_financial", "other"]).default("other"),
  phase1_status: z.enum(["active", "inactive", "under_review"]).default("under_review"),
  contact_email: z.email().nullable().optional(),
  phone: z.string().trim().max(100).nullable().optional(),
  notes: z.string().trim().max(5000).nullable().optional(),
});

export async function GET(request: NextRequest) {
  const auth = await requireRole(request, ["admin", "operations", "viewer"]);
  if ("error" in auth) return json(request, { error: auth.error }, { status: auth.status });
  const params = request.nextUrl.searchParams;
  const limit = Math.min(Math.max(Number(params.get("limit")) || 50, 1), 100);
  const offset = Math.min(Math.max(Number(params.get("offset")) || 0, 0), 10000);
  const admin = createAdminClient();
  let query = admin.from("organizations").select("*", { count: "exact" })
    .order("legal_name", { ascending: true }).range(offset, offset + limit - 1);
  if (params.get("include_archived") !== "true") query = query.is("archived_at", null);
  const search = params.get("q")?.trim().slice(0, 100);
  const type = params.get("type");
  const status = params.get("status");
  if (search) query = query.ilike("legal_name", `%${search}%`);
  if (type) query = query.eq("phase1_type", type);
  if (status) query = query.eq("phase1_status", status);
  const { data, error, count } = await query;
  if (error) return json(request, { error: "Could not retrieve organizations" }, { status: 500 });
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
  const parsed = organizationSchema.safeParse(body);
  if (!parsed.success) return json(request, { error: "Invalid organization data", details: parsed.error.issues }, { status: 400 });

  const admin = createAdminClient();
  const { data, error } = await admin.from("organizations").insert({
    ...parsed.data,
    name: parsed.data.legal_name,
    country: parsed.data.country ?? parsed.data.country_code ?? null,
    organization_type: parsed.data.phase1_type === "bank_financial" ? "bank" : parsed.data.phase1_type,
    created_by: auth.user.id,
    updated_by: auth.user.id,
  }).select("*").single();
  if (error) {
    if (["23503", "23514", "23502"].includes(error.code ?? "")) {
      return json(request, { error: "Organization data violates a database rule" }, { status: 400 });
    }
    return json(request, { error: "Could not create organization" }, { status: 500 });
  }
  return json(request, { data }, { status: 201 });
}
