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
  const admin = createAdminClient();
  const [
    overdueTasks, upcomingMilestones, missingDocuments, awaitingExternal,
    openIssues, transactions, recentTransactions,
  ] = await Promise.all([
    admin.from("v_overdue_tasks").select("*").limit(100),
    admin.from("v_upcoming_milestones").select("*").limit(100),
    admin.from("v_missing_mandatory_documents").select("*").limit(100),
    admin.from("v_awaiting_external").select("*").limit(100),
    admin.from("v_open_issues").select("*").in("severity", ["high", "critical"]).limit(100),
    admin.from("transactions").select("current_stage,status").in("status", ["active", "on_hold"]),
    admin.from("transactions").select("id,reference,title,status,current_stage,updated_at")
      .is("archived_at", null).order("updated_at", { ascending: false }).limit(20),
  ]);
  const results = [overdueTasks, upcomingMilestones, missingDocuments, awaitingExternal, openIssues, transactions, recentTransactions];
  if (results.some((result) => result.error)) {
    return json(request, { error: "Could not retrieve operations summary" }, { status: 500 });
  }
  const transactionCounts = new Map<string, { stage: string; status: string; count: number }>();
  for (const transaction of transactions.data ?? []) {
    const key = `${transaction.current_stage}:${transaction.status}`;
    const current = transactionCounts.get(key);
    transactionCounts.set(key, {
      stage: transaction.current_stage,
      status: transaction.status,
      count: (current?.count ?? 0) + 1,
    });
  }
  return json(request, {
    data: {
      overdue_tasks: overdueTasks.data ?? [],
      upcoming_milestones: upcomingMilestones.data ?? [],
      missing_mandatory_documents: missingDocuments.data ?? [],
      awaiting_external: awaitingExternal.data ?? [],
      high_priority_issues: openIssues.data ?? [],
      transactions_by_stage_status: [...transactionCounts.values()],
      recently_updated_transactions: recentTransactions.data ?? [],
    },
  });
}
