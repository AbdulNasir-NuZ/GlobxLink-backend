import { NextRequest } from "next/server";
import { corsHeaders, json } from "@/lib/api";
import { requireRole } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase";
import { z } from "zod";

export async function OPTIONS(request: Request) {
  return new Response(null, { status: 204, headers: corsHeaders(request) });
}

const transactionSchema = z.object({
  enquiry_id: z.string().uuid().optional(),
  reference: z.string().trim().min(3).max(40).optional(),
  corridor: z.string().trim().max(100).optional(),
  sector: z.string().trim().max(100).optional(),
  product: z.string().trim().max(200).optional(),
  buyer_id: z.string().uuid().optional(),
  supplier_id: z.string().uuid().optional(),
  stage: z.enum(["verify", "structure", "track", "coordinate"]).default("verify"),
  status: z.enum(["active", "completed", "on_hold", "closed"]).default("active"),
});

export async function GET(request: NextRequest) {
  const auth = await requireRole(request, ["admin", "operations", "viewer"]);
  if ("error" in auth) return json(request, { error: auth.error }, { status: auth.status });

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("transactions")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(250);
  if (error) return json(request, { error: "Could not retrieve transactions" }, { status: 500 });
  return json(request, { data });
}

export async function POST(request: NextRequest) {
  const auth = await requireRole(request, ["admin", "operations"]);
  if ("error" in auth) return json(request, { error: auth.error }, { status: auth.status });

  const parsed = transactionSchema.safeParse(await request.json());
  if (!parsed.success) return json(request, { error: "Invalid transaction data" }, { status: 400 });

  const admin = createAdminClient();
  const reference = parsed.data.reference || `GXL-${new Date().getFullYear()}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
  const { data, error } = await admin
    .from("transactions")
    .insert({
      ...parsed.data,
      reference,
      internal_owner: auth.user.id,
    })
    .select("*")
    .single();
  if (error) return json(request, { error: "Could not create transaction" }, { status: 500 });

  await admin.from("audit_log").insert({
    actor_id: auth.user.id,
    entity_type: "transaction",
    entity_id: data.id,
    action: "created",
  });
  return json(request, { data }, { status: 201 });
}
