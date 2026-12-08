import Link from "next/link";
import { createServerSupabase } from "@/lib/supabase-server";
import { getAdminLanguage, languageLocale, translate } from "@/lib/admin-i18n";
import { formatDate } from "@/lib/format";
import { inspectionOutcomes, inspectionTypes, optionList } from "@/lib/options";
import { EmptyRow, FilterBar, PageHeader, Pagination, Pill, TransactionLink, pageNumber, searchTerm } from "../ui/parts";

const PAGE_SIZE = 30;

export default async function InspectionsPage({ searchParams }: { searchParams: Promise<{ q?: string; type?: string; outcome?: string; page?: string }> }) {
  const params = await searchParams;
  const language = await getAdminLanguage();
  const t = (text: string) => translate(language, text);
  const locale = languageLocale(language);
  const supabase = await createServerSupabase();
  const page = pageNumber(params.page);
  const term = searchTerm(params.q);

  let query = supabase
    .from("inspections")
    .select("id,transaction_id,phase1_type,inspection_scope,outcome,findings,limitations,scheduled_date,inspected_at,transactions(id,reference)", { count: "exact" })
    .order("scheduled_date", { ascending: false, nullsFirst: false })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  if (term) query = query.or(`inspection_scope.ilike.%${term}%,findings.ilike.%${term}%,limitations.ilike.%${term}%`);
  if (params.type && (inspectionTypes as readonly string[]).includes(params.type)) query = query.eq("phase1_type", params.type);
  if (params.outcome === "pending") query = query.is("outcome", null);
  else if (params.outcome && (inspectionOutcomes as readonly string[]).includes(params.outcome)) query = query.eq("outcome", params.outcome);
  const { data: inspections, count, error } = await query;
  const filtered = Boolean(term || params.type || params.outcome);

  return (
    <div>
      <PageHeader eyebrow={t("Evidence")} title={t("Inspections")}
        intro={t("Inspections across all transactions, with what was and was not checked. Add or update inspections from a transaction record.")} />
      <FilterBar basePath="/admin/inspections" values={params} fields={[
        { kind: "search", name: "q", label: t("Search"), placeholder: t("Search scope, findings or limitations") },
        { kind: "select", name: "type", label: t("Type"), options: optionList(inspectionTypes, t) },
        { kind: "select", name: "outcome", label: t("Outcome"), options: [["pending", t("No outcome yet")], ...optionList(inspectionOutcomes, t)] },
      ]} />
      {error ? <p className="form-error" role="alert">{error.message}</p> : null}
      <div className="data-card">
        <table className="data-table wrap">
          <thead><tr><th>{t("Transaction")}</th><th>{t("Type")}</th><th>{t("Scope")}</th><th>{t("Outcome")}</th><th>{t("Findings")}</th><th>{t("Limitations")}</th><th>{t("Date")}</th><th></th></tr></thead>
          <tbody>
            {(inspections ?? []).map((item) => {
              const transaction = item.transactions as unknown as { id: string; reference: string } | null;
              return (
                <tr key={item.id}>
                  <td><TransactionLink id={transaction?.id ?? item.transaction_id} reference={transaction?.reference} /></td>
                  <td>{t(item.phase1_type)}</td>
                  <td className="text-cell">{item.inspection_scope || "—"}</td>
                  <td><Pill value={item.outcome} label={t(item.outcome)} /></td>
                  <td className="text-cell">{item.findings || "—"}</td>
                  <td className="text-cell">{item.limitations || "—"}</td>
                  <td>{formatDate(item.inspected_at || item.scheduled_date, locale)}</td>
                  <td>{item.transaction_id ? <Link className="ref-link" href={`/admin/transactions/${item.transaction_id}?tab=inspections`}>{t("Open")}</Link> : null}</td>
                </tr>
              );
            })}
            {!inspections?.length && <EmptyRow colSpan={8}>{filtered ? t("No inspections match these filters.") : t("No inspections recorded yet. Add inspections from the Inspections tab of a transaction record.")}</EmptyRow>}
          </tbody>
        </table>
      </div>
      <Pagination basePath="/admin/inspections" params={params} page={page} pageSize={PAGE_SIZE} total={count ?? 0} />
    </div>
  );
}
