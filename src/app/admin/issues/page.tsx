import Link from "next/link";
import { createServerSupabase } from "@/lib/supabase-server";
import { getAdminLanguage, languageLocale, translate } from "@/lib/admin-i18n";
import { formatDate, isPast } from "@/lib/format";
import { issueCategories, issueStatuses, optionList, priorities } from "@/lib/options";
import { EmptyRow, FilterBar, PageHeader, Pagination, Pill, TransactionLink, pageNumber, searchTerm } from "../ui/parts";

const PAGE_SIZE = 30;

export default async function IssuesPage({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; priority?: string; category?: string; page?: string }> }) {
  const params = await searchParams;
  const language = await getAdminLanguage();
  const t = (text: string) => translate(language, text);
  const locale = languageLocale(language);
  const supabase = await createServerSupabase();
  const page = pageNumber(params.page);
  const term = searchTerm(params.q);

  let query = supabase
    .from("issues")
    .select("id,transaction_id,title,priority,category,next_action,due_date,status,resolution_notes,transactions(id,reference)", { count: "exact" })
    .order("status", { ascending: true })
    .order("due_date", { ascending: true, nullsFirst: false })
    .order("created_at", { ascending: false })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  if (term) query = query.or(`title.ilike.%${term}%,next_action.ilike.%${term}%,resolution_notes.ilike.%${term}%`);
  // "open" means anything not yet resolved or closed. The dashboard's high/critical link counts open issues only.
  const openOnly = params.status === "open" || (params.priority === "high_critical" && !params.status);
  if (openOnly) query = query.not("status", "in", "(resolved,closed)");
  else if (params.status && (issueStatuses as readonly string[]).includes(params.status)) query = query.eq("status", params.status);
  if (params.priority === "high_critical") query = query.in("priority", ["high", "critical"]);
  else if (params.priority && (priorities as readonly string[]).includes(params.priority)) query = query.eq("priority", params.priority);
  if (params.category && (issueCategories as readonly string[]).includes(params.category)) query = query.eq("category", params.category);
  const { data: issues, count, error } = await query;
  const filtered = Boolean(term || params.status || params.priority || params.category);

  return (
    <div>
      <PageHeader eyebrow={t("Exceptions")} title={t("Issues")}
        intro={t("Issues raised across all transactions, open ones first. Add or update issues from a transaction record.")} />
      <FilterBar basePath="/admin/issues" values={params} fields={[
        { kind: "search", name: "q", label: t("Search"), placeholder: t("Search issue, next action or resolution") },
        { kind: "select", name: "status", label: t("Status"), options: [["open", t("Open (not resolved or closed)")], ...optionList(issueStatuses.filter((value) => value !== "open"), t)] },
        { kind: "select", name: "priority", label: t("Severity"), options: [["high_critical", t("High or critical")], ...optionList(priorities, t)] },
        { kind: "select", name: "category", label: t("Category"), options: optionList(issueCategories, t) },
      ]} />
      {error ? <p className="form-error" role="alert">{error.message}</p> : null}
      <div className="data-card">
        <table className="data-table wrap">
          <thead><tr><th>{t("Transaction")}</th><th>{t("Issue")}</th><th>{t("Severity")}</th><th>{t("Next action")}</th><th>{t("Deadline")}</th><th>{t("Status")}</th><th></th></tr></thead>
          <tbody>
            {(issues ?? []).map((item) => {
              const transaction = item.transactions as unknown as { id: string; reference: string } | null;
              const done = item.status === "resolved" || item.status === "closed";
              return (
                <tr key={item.id}>
                  <td><TransactionLink id={transaction?.id ?? item.transaction_id} reference={transaction?.reference} /></td>
                  <td className="text-cell"><strong>{item.title}</strong><br /><span className="cell-sub">{t(item.category)}</span></td>
                  <td><Pill value={item.priority} label={t(item.priority)} /></td>
                  <td className="text-cell">{item.next_action || "—"}</td>
                  <td className={!done && isPast(item.due_date) ? "overdue" : undefined}>{formatDate(item.due_date, locale)}</td>
                  <td className="text-cell"><Pill value={item.status} label={t(item.status)} />{item.resolution_notes ? <><br /><span className="cell-sub">{item.resolution_notes}</span></> : null}</td>
                  <td>{item.transaction_id ? <Link className="ref-link" href={`/admin/transactions/${item.transaction_id}?tab=issues`}>{t("Open")}</Link> : null}</td>
                </tr>
              );
            })}
            {!issues?.length && <EmptyRow colSpan={7}>{filtered ? t("No issues match these filters.") : t("No issues recorded yet. Raise issues from the Issues tab of a transaction record.")}</EmptyRow>}
          </tbody>
        </table>
      </div>
      <Pagination basePath="/admin/issues" params={params} page={page} pageSize={PAGE_SIZE} total={count ?? 0} />
    </div>
  );
}
