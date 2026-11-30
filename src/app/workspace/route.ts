import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { createServerSupabase } from "@/lib/supabase-server";
import { hasSupabasePublicConfig } from "@/lib/supabase-config";
import { createWorkspaceBridge, type WorkspacePayload } from "./workspace-bridge";

export const dynamic = "force-dynamic";

function emptyWorkspacePayload(): WorkspacePayload {
  return {
    connected: false,
    transactions: [],
    organizations: [],
    enquiries: [],
    milestones: [],
    documents: [],
    issues: [],
    requirements: [],
  };
}

async function getWorkspacePayload(): Promise<WorkspacePayload> {
  if (!hasSupabasePublicConfig()) return emptyWorkspacePayload();

  const supabase = await createServerSupabase();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return emptyWorkspacePayload();

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("active")
    .eq("id", auth.user.id)
    .maybeSingle();
  if (profileError) throw new Error(`Could not verify workspace access: ${profileError.message}`);
  if (!profile?.active) return emptyWorkspacePayload();

  const [transactionsResult, organizationsResult, enquiriesResult] = await Promise.all([
    supabase.from("transactions")
      .select("id,reference,title,product,product_name,corridor,sector,buyer_id,supplier_id,origin_country,destination_country,current_stage,stage,status,start_date,target_completion_date,updated_at,created_at")
      .is("archived_at", null)
      .order("updated_at", { ascending: false })
      .limit(100),
    supabase.from("organizations")
      .select("id,name,organization_type,phase1_type,phase1_status,country,sector")
      .is("archived_at", null)
      .order("name")
      .limit(100),
    supabase.from("public_enquiries")
      .select("id,type,name,company,product,quantity,corridor,status,created_at")
      .order("created_at", { ascending: false })
      .limit(100),
  ]);
  if (transactionsResult.error) throw new Error(`Could not load workspace transactions: ${transactionsResult.error.message}`);
  if (organizationsResult.error) throw new Error(`Could not load workspace organizations: ${organizationsResult.error.message}`);
  if (enquiriesResult.error) throw new Error(`Could not load workspace requests: ${enquiriesResult.error.message}`);

  const transactions = transactionsResult.data ?? [];
  const selectedTransaction = transactions[0];
  const [milestonesResult, documentsResult, issuesResult, requirementsResult] = selectedTransaction
    ? await Promise.all([
      supabase.from("milestones")
        .select("id,name,title,planned_date,due_date,status,phase1_status,responsible_party")
        .eq("transaction_id", selectedTransaction.id)
        .order("planned_date"),
      supabase.from("documents")
        .select("id,name,document_name,review_status,source_party,created_at")
        .eq("transaction_id", selectedTransaction.id)
        .order("created_at", { ascending: false }),
      supabase.from("issues")
        .select("id,title,severity,status,next_action,deadline,due_date,responsible_org_id")
        .eq("transaction_id", selectedTransaction.id)
        .order("created_at", { ascending: false }),
      supabase.from("requirements")
        .select("product,quantity,quality,packaging,labelling,documentation,delivery,created_at")
        .eq("transaction_id", selectedTransaction.id)
        .order("created_at", { ascending: false })
        .limit(1),
    ])
    : [
      { data: [], error: null },
      { data: [], error: null },
      { data: [], error: null },
      { data: [], error: null },
    ];

  if (milestonesResult.error) throw new Error(`Could not load transaction milestones: ${milestonesResult.error.message}`);
  if (documentsResult.error) throw new Error(`Could not load transaction documents: ${documentsResult.error.message}`);
  if (issuesResult.error) throw new Error(`Could not load transaction issues: ${issuesResult.error.message}`);
  if (requirementsResult.error) throw new Error(`Could not load transaction requirements: ${requirementsResult.error.message}`);

  return {
    connected: true,
    transactions: transactions.map(item => ({
      id: item.id,
      reference: item.reference,
      title: item.title,
      product: item.product,
      product_name: item.product_name,
      corridor: item.corridor,
      sector: item.sector,
      buyer_id: item.buyer_id,
      supplier_id: item.supplier_id,
      origin_country: item.origin_country,
      destination_country: item.destination_country,
      current_stage: item.current_stage,
      stage: item.stage,
      status: item.status,
      start_date: item.start_date,
      target_completion_date: item.target_completion_date,
      created_at: item.created_at,
    })),
    organizations: (organizationsResult.data ?? []).map(item => ({
      id: item.id,
      name: item.name,
      organization_type: item.organization_type,
      phase1_type: item.phase1_type,
      phase1_status: item.phase1_status,
      country: item.country,
      sector: item.sector,
    })),
    enquiries: (enquiriesResult.data ?? []).map(item => ({
      id: item.id,
      type: item.type,
      name: item.name,
      company: item.company,
      product: item.product,
      quantity: item.quantity,
      corridor: item.corridor,
      status: item.status,
      created_at: item.created_at,
    })),
    milestones: (milestonesResult.data ?? []).map(item => ({
      id: item.id,
      name: item.name,
      title: item.title,
      planned_date: item.planned_date,
      due_date: item.due_date,
      status: item.status,
      phase1_status: item.phase1_status,
      responsible_party: item.responsible_party,
    })),
    documents: (documentsResult.data ?? []).map(item => ({
      id: item.id,
      name: item.name,
      document_name: item.document_name,
      review_status: item.review_status,
      source_party: item.source_party,
      created_at: item.created_at,
    })),
    issues: (issuesResult.data ?? []).map(item => ({
      id: item.id,
      title: item.title,
      severity: item.severity,
      status: item.status,
      next_action: item.next_action,
      deadline: item.deadline,
      due_date: item.due_date,
      responsible_org_id: item.responsible_org_id,
    })),
    requirements: (requirementsResult.data ?? []).map(item => ({
      product: item.product,
      quantity: item.quantity,
      quality: item.quality,
      packaging: item.packaging,
      labelling: item.labelling,
      documentation: item.documentation,
      delivery: item.delivery,
    })),
  };
}

export async function GET() {
  const [referencePage, payload] = await Promise.all([
    readFile(join(process.cwd(), "public", "workspace-reference.html"), "utf8"),
    getWorkspacePayload(),
  ]);
  const hook = "document.querySelectorAll('[data-icon]')";
  if (!referencePage.includes(hook)) throw new Error("Workspace reference page integration point is missing.");

  const html = referencePage.replace(hook, `${createWorkspaceBridge(payload)}\n${hook}`);
  return new Response(html, {
    headers: {
      "Cache-Control": "private, no-store",
      "Content-Type": "text/html; charset=utf-8",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
