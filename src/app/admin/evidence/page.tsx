import Link from "next/link";
import { createServerSupabase } from "@/lib/supabase-server";
import { getAdminLanguage, languageLocale, translate } from "@/lib/admin-i18n";
import { embeddedName, formatDate } from "@/lib/format";
import { checkCategories, checkResults, evidenceOriginLabels, evidenceOrigins, optionList } from "@/lib/options";
import { EmptyRow, FilterBar, PageHeader, Pagination, Pill, TransactionLink, pageNumber, searchTerm } from "../ui/parts";

const PAGE_SIZE = 30;

export default async function EvidencePage({ searchParams }: { searchParams: Promise<{ q?: string; origin?: string; result?: string; category?: string; page?: string }> }) {
  const params = await searchParams;
  const language = await getAdminLanguage();
  const t = (text: string) => translate(language, text);
  const locale = languageLocale(language);
  const supabase = await createServerSupabase();
  const page = pageNumber(params.page);
  const term = searchTerm(params.q);

  let query = supabase
    .from("verifications")
    .select("id,transaction_id,check_category,claim_checked,evidence_origin,verification_method,check_result,evidence_source,checked_at,limitations,organization:organizations(name,legal_name),transactions(id,reference)", { count: "exact" })
    .order("checked_at", { ascending: false })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  if (term) query = query.or(`claim_checked.ilike.%${term}%,evidence_source.ilike.%${term}%,verification_method.ilike.%${term}%,limitations.ilike.%${term}%`);
  if (params.origin && (evidenceOrigins as readonly string[]).includes(params.origin)) query = query.eq("evidence_origin", params.origin);
  if (params.result && (checkResults as readonly string[]).includes(params.result)) query = query.eq("check_result", params.result);
  if (params.category && (checkCategories as readonly string[]).includes(params.category)) query = query.eq("check_category", params.category);
  const { data: evidence, count, error } = await query;
  const filtered = Boolean(term || params.origin || params.result || params.category);
  const originLabel = (value: string | null) => (value ? t(evidenceOriginLabels[value] ?? value) : "");

  return (
    <div>
      <PageHeader eyebrow={t("Evidence record")} title={t("Verification & evidence")}
        intro={t("Checks recorded across all transactions, with where each piece of evidence came from. Add or update evidence from a transaction record.")} />
      <FilterBar basePath="/admin/evidence" values={params} fields={[
        { kind: "search", name: "q", label: t("Search"), placeholder: t("Search claim, source, method or limitations") },
        { kind: "select", name: "origin", label: t("Evidence type"), options: evidenceOrigins.map((value) => [value, originLabel(value)] as const) },
        { kind: "select", name: "result", label: t("Result"), options: optionList(checkResults, t) },
        { kind: "select", name: "category", label: t("Category"), options: optionList(checkCategories, t) },
      ]} />
      {error ? <p className="form-error" role="alert">{error.message}</p> : null}
      <div className="data-card">
        <table className="data-table wrap">
          <thead><tr><th>{t("Transaction")}</th><th>{t("Evidence type")}</th><th>{t("Subject")}</th><th>{t("Method")}</th><th>{t("Result")}</th><th>{t("Source")}</th><th>{t("Date")}</th><th>{t("Limitations")}</th><th></th></tr></thead>
          <tbody>
            {(evidence ?? []).map((item) => {
              const transaction = item.transactions as unknown as { id: string; reference: string } | null;
              const organization = embeddedName(item.organization);
              return (
                <tr key={item.id}>
                  <td><TransactionLink id={transaction?.id ?? item.transaction_id} reference={transaction?.reference} />{organization ? <><br /><span className="cell-sub">{organization}</span></> : null}</td>
                  <td><Pill value={item.evidence_origin} label={originLabel(item.evidence_origin)} tone="info" /><br /><span className="cell-sub">{t(item.check_category)}</span></td>
                  <td className="text-cell"><strong>{item.claim_checked}</strong></td>
                  <td className="text-cell">{item.verification_method || "—"}</td>
                  <td><Pill value={item.check_result} label={t(item.check_result)} /></td>
                  <td className="text-cell">{item.evidence_source || "—"}</td>
                  <td>{formatDate(item.checked_at, locale)}</td>
                  <td className="text-cell">{item.limitations || "—"}</td>
                  <td>{item.transaction_id ? <Link className="ref-link" href={`/admin/transactions/${item.transaction_id}?tab=evidence`}>{t("Open")}</Link> : null}</td>
                </tr>
              );
            })}
            {!evidence?.length && <EmptyRow colSpan={9}>{filtered ? t("No evidence matches these filters.") : t("No evidence recorded yet. Record checks from the Evidence tab of a transaction record.")}</EmptyRow>}
          </tbody>
        </table>
      </div>
      <Pagination basePath="/admin/evidence" params={params} page={page} pageSize={PAGE_SIZE} total={count ?? 0} />
    </div>
  );
}
