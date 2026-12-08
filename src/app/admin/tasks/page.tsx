import Link from "next/link";
import { createServerSupabase } from "@/lib/supabase-server";
import { getAdminLanguage, languageLocale, translate } from "@/lib/admin-i18n";
import { formatDate, isPast } from "@/lib/format";
import { optionList, priorities, taskStatuses } from "@/lib/options";
import { EmptyRow, FilterBar, PageHeader, Pagination, Pill, TransactionLink, pageNumber, searchTerm } from "../ui/parts";

const PAGE_SIZE = 30;

export default async function TasksPage({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; priority?: string; due?: string; page?: string }> }) {
  const params = await searchParams;
  const language = await getAdminLanguage();
  const t = (text: string) => translate(language, text);
  const locale = languageLocale(language);
  const supabase = await createServerSupabase();
  const page = pageNumber(params.page);
  const term = searchTerm(params.q);
  const today = new Date().toISOString().slice(0, 10);

  let query = supabase
    .from("tasks")
    .select("id,transaction_id,title,description,due_on,priority,phase1_status,transactions(id,reference)", { count: "exact" })
    .order("due_on", { ascending: true, nullsFirst: false })
    .order("created_at", { ascending: false })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  if (term) query = query.or(`title.ilike.%${term}%,description.ilike.%${term}%`);
  if (params.status && (taskStatuses as readonly string[]).includes(params.status)) query = query.eq("phase1_status", params.status);
  if (params.priority && (priorities as readonly string[]).includes(params.priority)) query = query.eq("priority", params.priority);
  if (params.due === "overdue") query = query.lt("due_on", today).not("phase1_status", "in", "(completed,cancelled)");
  const { data: tasks, count, error } = await query;
  const filtered = Boolean(term || params.status || params.priority || params.due);

  return (
    <div>
      <PageHeader eyebrow={t("Follow-up")} title={t("Tasks")}
        intro={t("Follow-up actions across all transactions. Add or update tasks from a transaction record.")} />
      <FilterBar basePath="/admin/tasks" values={params} fields={[
        { kind: "search", name: "q", label: t("Search"), placeholder: t("Search task title or description") },
        { kind: "select", name: "status", label: t("Status"), options: optionList(taskStatuses, t) },
        { kind: "select", name: "priority", label: t("Priority"), options: optionList(priorities, t) },
        { kind: "select", name: "due", label: t("Due"), options: [["overdue", t("Overdue")]] },
      ]} />
      {error ? <p className="form-error" role="alert">{error.message}</p> : null}
      <div className="data-card">
        <table className="data-table wrap">
          <thead><tr><th>{t("Transaction")}</th><th>{t("Task")}</th><th>{t("Due")}</th><th>{t("Priority")}</th><th>{t("Status")}</th><th></th></tr></thead>
          <tbody>
            {(tasks ?? []).map((item) => {
              const transaction = item.transactions as unknown as { id: string; reference: string } | null;
              const done = item.phase1_status === "completed" || item.phase1_status === "cancelled";
              return (
                <tr key={item.id}>
                  <td><TransactionLink id={transaction?.id ?? item.transaction_id} reference={transaction?.reference} /></td>
                  <td className="text-cell"><strong>{item.title}</strong>{item.description ? <><br /><span className="cell-sub">{item.description}</span></> : null}</td>
                  <td className={!done && isPast(item.due_on) ? "overdue" : undefined}>{formatDate(item.due_on, locale)}</td>
                  <td><Pill value={item.priority} label={t(item.priority)} /></td>
                  <td><Pill value={item.phase1_status} label={t(item.phase1_status)} /></td>
                  <td>{item.transaction_id ? <Link className="ref-link" href={`/admin/transactions/${item.transaction_id}?tab=tasks`}>{t("Open")}</Link> : null}</td>
                </tr>
              );
            })}
            {!tasks?.length && <EmptyRow colSpan={6}>{filtered ? t("No tasks match these filters.") : t("No tasks recorded yet. Add tasks from the Tasks tab of a transaction record.")}</EmptyRow>}
          </tbody>
        </table>
      </div>
      <Pagination basePath="/admin/tasks" params={params} page={page} pageSize={PAGE_SIZE} total={count ?? 0} />
    </div>
  );
}
