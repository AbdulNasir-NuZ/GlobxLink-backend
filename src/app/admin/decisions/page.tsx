import Link from "next/link";
import { createServerSupabase } from "@/lib/supabase-server";
import { getAdminLanguage, languageLocale, translate } from "@/lib/admin-i18n";
import { formatDate } from "@/lib/format";
import { EmptyRow, FilterBar, PageHeader, Pagination, TransactionLink, pageNumber, searchTerm } from "../ui/parts";

const PAGE_SIZE = 30;

export default async function DecisionsPage({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  const params = await searchParams;
  const language = await getAdminLanguage();
  const t = (text: string) => translate(language, text);
  const locale = languageLocale(language);
  const supabase = await createServerSupabase();
  const page = pageNumber(params.page);
  const term = searchTerm(params.q);

  let query = supabase
    .from("decisions")
    .select("id,transaction_id,decision_title,decision_description,reason,decision_maker,decision_date,transactions(id,reference)", { count: "exact" })
    .order("decision_date", { ascending: false })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  if (term) query = query.or(`decision_title.ilike.%${term}%,decision_description.ilike.%${term}%,reason.ilike.%${term}%,decision_maker.ilike.%${term}%`);
  const { data: decisions, count, error } = await query;

  return (
    <div>
      <PageHeader eyebrow={t("Governance")} title={t("Decisions")}
        intro={t("Decisions recorded across all transactions, with who made them and why. Add or update decisions from a transaction record.")} />
      <FilterBar basePath="/admin/decisions" values={params} fields={[
        { kind: "search", name: "q", label: t("Search"), placeholder: t("Search decision, rationale or decision maker") },
      ]} />
      {error ? <p className="form-error" role="alert">{error.message}</p> : null}
      <div className="data-card">
        <table className="data-table wrap">
          <thead><tr><th>{t("Transaction")}</th><th>{t("Decision")}</th><th>{t("Rationale")}</th><th>{t("Responsible")}</th><th>{t("Recorded")}</th><th></th></tr></thead>
          <tbody>
            {(decisions ?? []).map((item) => {
              const transaction = item.transactions as unknown as { id: string; reference: string } | null;
              return (
                <tr key={item.id}>
                  <td><TransactionLink id={transaction?.id ?? item.transaction_id} reference={transaction?.reference} /></td>
                  <td className="text-cell"><strong>{item.decision_title}</strong>{item.decision_description && item.decision_description !== item.decision_title ? <><br /><span className="cell-sub">{item.decision_description}</span></> : null}</td>
                  <td className="text-cell">{item.reason || "—"}</td>
                  <td>{item.decision_maker || "—"}</td>
                  <td>{formatDate(item.decision_date, locale)}</td>
                  <td>{item.transaction_id ? <Link className="ref-link" href={`/admin/transactions/${item.transaction_id}?tab=decisions`}>{t("Open")}</Link> : null}</td>
                </tr>
              );
            })}
            {!decisions?.length && <EmptyRow colSpan={6}>{term ? t("No decisions match this search.") : t("No decisions recorded yet. Record decisions from the Decisions tab of a transaction record.")}</EmptyRow>}
          </tbody>
        </table>
      </div>
      <Pagination basePath="/admin/decisions" params={params} page={page} pageSize={PAGE_SIZE} total={count ?? 0} />
    </div>
  );
}
