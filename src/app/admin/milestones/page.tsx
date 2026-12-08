import Link from "next/link";
import { createServerSupabase } from "@/lib/supabase-server";
import { getAdminLanguage, languageLocale, translate } from "@/lib/admin-i18n";
import { embeddedName, formatDate, isPast } from "@/lib/format";
import { milestoneCategories, milestoneStatuses, optionList } from "@/lib/options";
import { EmptyRow, FilterBar, PageHeader, Pagination, Pill, TransactionLink, pageNumber, searchTerm } from "../ui/parts";

const PAGE_SIZE = 30;

export default async function MilestonesPage({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; category?: string; due?: string; page?: string }> }) {
  const params = await searchParams;
  const language = await getAdminLanguage();
  const t = (text: string) => translate(language, text);
  const locale = languageLocale(language);
  const supabase = await createServerSupabase();
  const page = pageNumber(params.page);
  const term = searchTerm(params.q);
  const now = new Date();
  const today = now.toISOString().slice(0, 10);
  const inTwoWeeks = new Date(now.getTime() + 14 * 86400000).toISOString().slice(0, 10);

  let query = supabase
    .from("milestones")
    .select("id,transaction_id,title,category,due_date,phase1_status,responsible_party,responsible_org:organizations(name),transactions(id,reference)", { count: "exact" })
    .order("due_date", { ascending: true, nullsFirst: false })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  if (term) query = query.or(`title.ilike.%${term}%,responsible_party.ilike.%${term}%`);
  if (params.status && (milestoneStatuses as readonly string[]).includes(params.status)) query = query.eq("phase1_status", params.status);
  if (params.category && (milestoneCategories as readonly string[]).includes(params.category)) query = query.eq("category", params.category);
  if (params.due === "upcoming") query = query.gte("due_date", today).lte("due_date", inTwoWeeks).not("phase1_status", "in", "(completed,cancelled)");
  if (params.due === "overdue") query = query.lt("due_date", today).not("phase1_status", "in", "(completed,cancelled)");
  const { data: milestones, count, error } = await query;
  const filtered = Boolean(term || params.status || params.category || params.due);

  return (
    <div>
      <PageHeader eyebrow={t("Execution")} title={t("Milestones")}
        intro={t("Planned milestones across all transactions. Add or update milestones from a transaction record.")} />
      <FilterBar basePath="/admin/milestones" values={params} fields={[
        { kind: "search", name: "q", label: t("Search"), placeholder: t("Search milestone or responsible party") },
        { kind: "select", name: "status", label: t("Status"), options: optionList(milestoneStatuses, t) },
        { kind: "select", name: "category", label: t("Category"), options: optionList(milestoneCategories, t) },
        { kind: "select", name: "due", label: t("Due"), options: [["upcoming", t("Due in the next 14 days")], ["overdue", t("Overdue")]] },
      ]} />
      {error ? <p className="form-error" role="alert">{error.message}</p> : null}
      <div className="data-card">
        <table className="data-table wrap">
          <thead><tr><th>{t("Transaction")}</th><th>{t("Milestone")}</th><th>{t("Planned date")}</th><th>{t("Responsible")}</th><th>{t("Status")}</th><th></th></tr></thead>
          <tbody>
            {(milestones ?? []).map((item) => {
              const transaction = item.transactions as unknown as { id: string; reference: string } | null;
              const done = item.phase1_status === "completed" || item.phase1_status === "cancelled";
              return (
                <tr key={item.id}>
                  <td><TransactionLink id={transaction?.id ?? item.transaction_id} reference={transaction?.reference} /></td>
                  <td className="text-cell"><strong>{item.title}</strong><br /><span className="cell-sub">{t(item.category)}</span></td>
                  <td className={!done && isPast(item.due_date) ? "overdue" : undefined}>{formatDate(item.due_date, locale)}</td>
                  <td className="text-cell">{embeddedName(item.responsible_org) || item.responsible_party || "—"}</td>
                  <td><Pill value={item.phase1_status} label={t(item.phase1_status)} /></td>
                  <td>{item.transaction_id ? <Link className="ref-link" href={`/admin/transactions/${item.transaction_id}?tab=milestones`}>{t("Open")}</Link> : null}</td>
                </tr>
              );
            })}
            {!milestones?.length && <EmptyRow colSpan={6}>{filtered ? t("No milestones match these filters.") : t("No milestones recorded yet. Add milestones from the Milestones tab of a transaction record.")}</EmptyRow>}
          </tbody>
        </table>
      </div>
      <Pagination basePath="/admin/milestones" params={params} page={page} pageSize={PAGE_SIZE} total={count ?? 0} />
    </div>
  );
}
