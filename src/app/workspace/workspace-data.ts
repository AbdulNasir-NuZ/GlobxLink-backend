import type { SupabaseClient } from "@supabase/supabase-js";

export type WorkspaceTransaction = {
  id: string;
  reference: string | null;
  title: string | null;
  product: string | null;
  product_name: string | null;
  corridor: string | null;
  sector: string | null;
  buyer_id: string | null;
  supplier_id: string | null;
  origin_country: string | null;
  destination_country: string | null;
  current_stage: string | null;
  stage: string | null;
  status: string | null;
  start_date: string | null;
  target_completion_date: string | null;
  created_at: string | null;
};

export type WorkspaceOrganization = {
  id: string;
  name: string;
  organization_type: string | null;
  phase1_type: string | null;
  phase1_status: string | null;
  country: string | null;
  sector: string | null;
};

export type WorkspaceEnquiry = {
  id: string;
  type: string | null;
  name: string | null;
  company: string | null;
  product: string | null;
  quantity: string | null;
  corridor: string | null;
  status: string | null;
  created_at: string | null;
};

export type WorkspaceMilestone = {
  id: string;
  name: string | null;
  title: string | null;
  planned_date: string | null;
  due_date: string | null;
  status: string | null;
  phase1_status: string | null;
  responsible_party: string | null;
};

export type WorkspaceDocument = {
  id: string;
  name: string | null;
  document_name: string | null;
  review_status: string | null;
  source_party: string | null;
  created_at: string | null;
};

export type WorkspaceIssue = {
  id: string;
  title: string;
  severity: string | null;
  status: string | null;
  next_action: string | null;
  deadline: string | null;
  due_date: string | null;
  responsible_org_id: string | null;
};

export type WorkspaceRequirement = Record<string, string | null>;

export type WorkspacePayload = {
  account: { email: string | null; name: string | null; role: string };
  publicSummary?: { transactions: number; organizations: number };
  transactions: WorkspaceTransaction[];
  organizations: WorkspaceOrganization[];
  enquiries: WorkspaceEnquiry[];
  milestones: WorkspaceMilestone[];
  documents: WorkspaceDocument[];
  issues: WorkspaceIssue[];
  requirements: WorkspaceRequirement[];
};

const requirementCategories = ["product", "quantity", "quality", "packaging", "labelling", "documentation", "delivery"] as const;

type RequirementRow = {
  category: string | null;
  description: string | null;
  expected_value: string | null;
  unit: string | null;
} & Record<(typeof requirementCategories)[number], string | null>;

export function summarizeRequirements(rows: RequirementRow[]): WorkspaceRequirement[] {
  if (!rows.length) return [];
  const summary: WorkspaceRequirement = {};
  for (const category of requirementCategories) {
    const current = rows
      .filter((row) => row.category === category && row.description)
      .map((row) => {
        const value = [row.expected_value, row.unit].filter(Boolean).join(" ");
        return value ? `${row.description}: ${value}` : row.description;
      });
    const legacy = rows.map((row) => row[category]).find(Boolean) ?? null;
    summary[category] = current.length ? current.join("; ") : legacy;
  }
  return [summary];
}

export async function loadPublicWorkspacePayload(
  supabase: SupabaseClient,
  account: WorkspacePayload["account"],
): Promise<WorkspacePayload> {
  const [transactionsResult, organizationsResult] = await Promise.all([
    supabase.from("transactions")
      .select("id", { count: "exact", head: true })
      .is("archived_at", null),
    supabase.from("organizations")
      .select("id", { count: "exact", head: true })
      .is("archived_at", null),
  ]);
  if (transactionsResult.error) throw new Error(`Could not load public transaction summary: ${transactionsResult.error.message}`);
  if (organizationsResult.error) throw new Error(`Could not load public organization summary: ${organizationsResult.error.message}`);

  return {
    account,
    publicSummary: {
      transactions: transactionsResult.count ?? 0,
      organizations: organizationsResult.count ?? 0,
    },
    transactions: [],
    organizations: [],
    enquiries: [],
    milestones: [],
    documents: [],
    issues: [],
    requirements: [],
  };
}

const transactionColumns = "id,reference,title,product,product_name,corridor,sector,buyer_id,supplier_id,origin_country,destination_country,current_stage,stage,status,start_date,target_completion_date,updated_at,created_at";

function relatedOrganizationName(value: unknown): string | null {
  const item = Array.isArray(value) ? value[0] : value;
  if (!item || typeof item !== "object" || !("name" in item)) return null;
  return typeof item.name === "string" ? item.name : null;
}

export async function loadWorkspacePayload(
  supabase: SupabaseClient,
  account: WorkspacePayload["account"],
  selectedId: string | null,
): Promise<WorkspacePayload> {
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

  // A selected record may be older than the newest 200 transactions.
  const loaded = transactionsResult.data ?? [];
  let requested = selectedId ? loaded.find((item) => item.id === selectedId) : undefined;
  if (selectedId && !requested) {
    const { data: single, error } = await supabase.from("transactions").select(transactionColumns).eq("id", selectedId).maybeSingle();
    if (error) throw new Error(`Could not load the selected workspace transaction: ${error.message}`);
    if (single) requested = single as unknown as (typeof loaded)[number];
  }
  const transactions = requested ? [requested, ...loaded.filter((item) => item.id !== requested.id)] : loaded;

  const knownOrganizations = new Set((organizationsResult.data ?? []).map((item) => item.id));
  const missingOrganizations = [...new Set(transactions.flatMap((item) => [item.buyer_id, item.supplier_id]).filter((value): value is string => Boolean(value) && !knownOrganizations.has(value)))];
  if (missingOrganizations.length) {
    const { data: extra, error } = await supabase.from("organizations").select("id,name,organization_type,phase1_type,phase1_status,country,sector").in("id", missingOrganizations);
    if (error) throw new Error(`Could not load workspace transaction organizations: ${error.message}`);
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
    account,
    transactions: transactions.map((item) => ({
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
    organizations: (organizationsResult.data ?? []).map((item) => ({
      id: item.id,
      name: item.name,
      organization_type: item.organization_type,
      phase1_type: item.phase1_type,
      phase1_status: item.phase1_status,
      country: item.country,
      sector: item.sector,
    })),
    enquiries: (enquiriesResult.data ?? []).map((item) => ({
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
    milestones: (milestonesResult.data ?? []).map((item) => ({
      id: item.id,
      name: item.name,
      title: item.title,
      planned_date: item.planned_date,
      due_date: item.due_date,
      status: item.status,
      phase1_status: item.phase1_status,
      responsible_party: item.responsible_party ?? relatedOrganizationName(item.responsible_org),
    })),
    documents: (documentsResult.data ?? []).map((item) => ({
      id: item.id,
      name: item.name,
      document_name: item.document_name,
      review_status: item.review_status,
      source_party: item.source_party,
      created_at: item.created_at,
    })),
    issues: (issuesResult.data ?? []).map((item) => ({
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
