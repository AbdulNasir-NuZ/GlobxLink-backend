import { NextRequest } from "next/server";
import { corsHeaders, json } from "@/lib/api";
import { requireRole } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase";

export async function OPTIONS(request: Request) {
  return new Response(null, { status: 204, headers: corsHeaders(request) });
}

export async function GET(request: NextRequest) {
  const auth = await requireRole(request, ["admin", "operations", "viewer"]);
  if ("error" in auth) return json(request, { error: auth.error }, { status: auth.status });
  const term = request.nextUrl.searchParams.get("q")?.trim();
  if (!term || term.length < 2 || term.length > 100) {
    return json(request, { error: "Search term must contain between 2 and 100 characters" }, { status: 400 });
  }
  const pattern = `%${term.replace(/[\\%_]/g, "\\$&")}%`;
  const admin = createAdminClient();
  let documentQuery = admin.from("documents")
    .select("id,transaction_id,document_name,document_type,is_restricted,uploaded_at")
    .ilike("document_name", pattern).limit(25);
  if (auth.role === "viewer") documentQuery = documentQuery.eq("is_restricted", false);
  const [byReference, byTitle, byOrganization, byTradingName, documents] = await Promise.all([
    admin.from("transactions").select("id,reference,title,product,status,current_stage")
      .ilike("reference", pattern).limit(25),
    admin.from("transactions").select("id,reference,title,product,status,current_stage")
      .ilike("title", pattern).limit(25),
    admin.from("organizations").select("id,legal_name,trading_name,phase1_type,phase1_status")
      .is("archived_at", null).ilike("legal_name", pattern).limit(25),
    admin.from("organizations").select("id,legal_name,trading_name,phase1_type,phase1_status")
      .is("archived_at", null).ilike("trading_name", pattern).limit(25),
    documentQuery,
  ]);
  if (byReference.error || byTitle.error || byOrganization.error || byTradingName.error || documents.error) {
    return json(request, { error: "Search could not be completed" }, { status: 500 });
  }
  const transactionResults = new Map([
    ...(byReference.data ?? []),
    ...(byTitle.data ?? []),
  ].map((transaction) => [transaction.id, transaction]));
  const organizationResults = new Map([
    ...(byOrganization.data ?? []),
    ...(byTradingName.data ?? []),
  ].map((organization) => [organization.id, organization]));
  return json(request, {
    data: {
      transactions: [...transactionResults.values()],
      organizations: [...organizationResults.values()],
      documents: documents.data ?? [],
    },
  });
}
