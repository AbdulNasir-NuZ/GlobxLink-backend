import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { NextRequest } from "next/server";
import { createServerSupabase } from "@/lib/supabase-server";
import { hasSupabasePublicConfig } from "@/lib/supabase-config";
import { createWorkspaceBridge, type WorkspacePayload } from "./workspace-bridge";

export const dynamic = "force-dynamic";

function emptyWorkspacePayload(): WorkspacePayload {
  return {
    connected: false,
    account: null,
    transactions: [],
    organizations: [],
    enquiries: [],
    milestones: [],
    documents: [],
    issues: [],
    requirements: [],
  };
}

const requirementCategories = ["product", "quantity", "quality", "packaging", "labelling", "documentation", "delivery"] as const;

type RequirementRow = {
  category: string | null;
  description: string | null;
  expected_value: string | null;
  unit: string | null;
} & Record<(typeof requirementCategories)[number], string | null>;

/** Collapses the current requirement records into the one-row summary the workspace shows. */
function summarizeRequirements(rows: RequirementRow[]): Array<Record<string, string | null>> {
  if (!rows.length) return [];
  const summary: Record<string, string | null> = {};
  for (const category of requirementCategories) {
    const current = rows
      .filter((row) => row.category === category && row.description)
      .map((row) => {
        const value = [row.expected_value, row.unit].filter(Boolean).join(" ");
        return value ? `${row.description}: ${value}` : row.description;
      });
    // Records created before Phase 1 kept one free-text column per category.
    const legacy = rows.map((row) => row[category]).find(Boolean) ?? null;
    summary[category] = current.length ? current.join("; ") : legacy;
  }
  return [summary];
}

const transactionColumns = "id,reference,title,product,product_name,corridor,sector,buyer_id,supplier_id,origin_country,destination_country,current_stage,stage,status,start_date,target_completion_date,updated_at,created_at";

async function getWorkspacePayload(selectedId: string | null): Promise<WorkspacePayload> {
  if (!hasSupabasePublicConfig()) return emptyWorkspacePayload();

  const supabase = await createServerSupabase();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) return emptyWorkspacePayload();

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("active, role, display_name")
    .eq("id", auth.user.id)
    .maybeSingle();
  if (profileError) throw new Error(`Could not verify workspace access: ${profileError.message}`);
  if (!profile?.active) return emptyWorkspacePayload();

  const [transactionsResult, organizationsResult, enquiriesResult] = await Promise.all([
    supabase.from("transactions")
      .select(transactionColumns)
      .is("archived_at", null)
      .order("updated_at", { ascending: false })
      .limit(200),
    supabase.from("organizations")
      .select("id,name,organization_type,phase1_type,phase1_status,country,sector")
      .is("archived_at", null)
      .order("name")
      .limit(300),
    supabase.from("public_enquiries")
      .select("id,type,name,company,product,quantity,corridor,status,created_at")
      .order("created_at", { ascending: false })
      .limit(100),
  ]);
  if (transactionsResult.error) throw new Error(`Could not load workspace transactions: ${transactionsResult.error.message}`);
  if (organizationsResult.error) throw new Error(`Could not load workspace organizations: ${organizationsResult.error.message}`);
  if (enquiriesResult.error) throw new Error(`Could not load workspace requests: ${enquiriesResult.error.message}`);

  // The page renders the first transaction as the selected record. A record outside the
  // loaded page (older than the newest 200) is fetched on its own rather than silently swapped.
  const loaded = transactionsResult.data ?? [];
  let requested = selectedId ? loaded.find((item) => item.id === selectedId) : undefined;
  if (selectedId && !requested) {
    const { data: single } = await supabase.from("transactions").select(transactionColumns).eq("id", selectedId).maybeSingle();
    if (single) requested = single as unknown as (typeof loaded)[number];
  }
  const transactions = requested ? [requested, ...loaded.filter((item) => item.id !== requested.id)] : loaded;

  // Buyers and suppliers of the listed transactions are needed even when they fall outside the first page of organisations.
  const knownOrganizations = new Set((organizationsResult.data ?? []).map((item) => item.id));
  const missingOrganizations = [...new Set(transactions.flatMap((item) => [item.buyer_id, item.supplier_id]).filter((value): value is string => Boolean(value) && !knownOrganizations.has(value)))];
  if (missingOrganizations.length) {
    const { data: extra } = await supabase.from("organizations").select("id,name,organization_type,phase1_type,phase1_status,country,sector").in("id", missingOrganizations);
    organizationsResult.data?.push(...(extra ?? []));
  }
  const selectedTransaction = transactions[0];
  const [milestonesResult, documentsResult, issuesResult, requirementsResult] = selectedTransaction
    ? await Promise.all([
      supabase.from("milestones")
        .select("id,name,title,planned_date,due_date,status,phase1_status,responsible_party,responsible_org:organizations(name)")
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
        .select("category,description,expected_value,unit,product,quantity,quality,packaging,labelling,documentation,delivery,created_at")
        .eq("transaction_id", selectedTransaction.id)
        .or("phase1_status.is.null,phase1_status.neq.superseded")
        .order("created_at", { ascending: false }),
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
    account: { email: auth.user.email ?? null, name: profile.display_name ?? null, role: profile.role ?? null },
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
      responsible_party: item.responsible_party
        ?? (item.responsible_org as unknown as { name: string | null } | null)?.name
        ?? null,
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
    requirements: summarizeRequirements((requirementsResult.data ?? []) as RequirementRow[]),
  };
}

export async function GET(request: NextRequest) {
  const requestedId = request.nextUrl.searchParams.get("transaction");
  const selectedId = requestedId && /^[0-9a-f-]{36}$/i.test(requestedId) ? requestedId : null;
  const [referencePage, payload] = await Promise.all([
    readFile(join(process.cwd(), "public", "workspace-reference.html"), "utf8"),
    getWorkspacePayload(selectedId).catch((error: unknown): WorkspacePayload => {
      // Show the reason in the page rather than a bare 500.
      console.error("workspace load failed", error);
      const message = error instanceof Error ? error.message : String(error);
      const schema = /does not exist|schema cache|Could not find/i.test(message);
      return {
        ...emptyWorkspacePayload(),
        problem: schema
          ? "The database schema is out of date. Run every migration in supabase/migrations, then reload."
          : "Workspace records could not be loaded. Try again shortly.",
      };
    }),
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
