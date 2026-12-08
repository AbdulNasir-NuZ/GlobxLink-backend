import Link from "next/link";
import { createServerSupabase } from "@/lib/supabase-server";
import { getAdminLanguage, languageLocale, translate } from "@/lib/admin-i18n";
import { formatDate } from "@/lib/format";
import { documentReviewStatuses, documentTypes, optionList } from "@/lib/options";
import { EmptyRow, FilterBar, PageHeader, Pagination, Pill, TransactionLink, pageNumber, searchTerm } from "../ui/parts";

const PAGE_SIZE = 30;
const reviewOptions = [...documentReviewStatuses, "superseded"] as const;

export default async function DocumentsPage({ searchParams }: { searchParams: Promise<{ q?: string; type?: string; review?: string; superseded?: string; page?: string }> }) {
  const params = await searchParams;
  const language = await getAdminLanguage();
  const t = (text: string) => translate(language, text);
  const locale = languageLocale(language);
  const supabase = await createServerSupabase();
  const page = pageNumber(params.page);
  const term = searchTerm(params.q);

  // Row-level security hides restricted documents from viewers.
  let query = supabase
    .from("documents")
    .select("id,transaction_id,document_name,document_type,version_number,source_party,review_status,is_restricted,uploaded_at,transactions(id,reference)", { count: "exact" })
    .order("uploaded_at", { ascending: false })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  if (term) query = query.or(`document_name.ilike.%${term}%,source_party.ilike.%${term}%`);
  if (params.type && (documentTypes as readonly string[]).includes(params.type)) query = query.eq("document_type", params.type);
  if (params.review && (reviewOptions as readonly string[]).includes(params.review)) query = query.eq("review_status", params.review);
  else if (params.superseded !== "1") query = query.neq("review_status", "superseded");
  const { data: documents, count, error } = await query;
  const filtered = Boolean(term || params.type || params.review || params.superseded);

  return (
    <div>
      <PageHeader eyebrow={t("Evidence library")} title={t("Documents")}
        intro={t("Current document versions across all transactions; superseded versions are hidden unless you include them. Add or update documents from a transaction record.")} />
      <FilterBar basePath="/admin/documents" values={params} fields={[
        { kind: "search", name: "q", label: t("Search"), placeholder: t("Search document name or source") },
        { kind: "select", name: "type", label: t("Category"), options: optionList(documentTypes, t) },
        { kind: "select", name: "review", label: t("Review"), options: optionList(reviewOptions, t) },
        { kind: "select", name: "superseded", label: t("Versions"), options: [["1", t("Include superseded")]] },
      ]} />
      {error ? <p className="form-error" role="alert">{error.message}</p> : null}
      <div className="data-card">
        <table className="data-table wrap">
          <thead><tr><th>{t("Transaction")}</th><th>{t("Name")}</th><th>{t("Category")}</th><th>{t("Source")}</th><th>{t("Review")}</th><th>{t("Access")}</th><th>{t("Recorded")}</th><th></th></tr></thead>
          <tbody>
            {(documents ?? []).map((item) => {
              const transaction = item.transactions as unknown as { id: string; reference: string } | null;
              return (
                <tr key={item.id}>
                  <td><TransactionLink id={transaction?.id ?? item.transaction_id} reference={transaction?.reference} /></td>
                  <td className="text-cell"><strong>{item.document_name}</strong> <span className="cell-sub">v{item.version_number}</span></td>
                  <td>{t(item.document_type)}</td>
                  <td className="text-cell">{item.source_party || "—"}</td>
                  <td><Pill value={item.review_status} label={t(item.review_status)} /></td>
                  <td>{item.is_restricted ? t("Restricted") : t("Standard")}</td>
                  <td>{formatDate(item.uploaded_at, locale)}</td>
                  <td>{item.transaction_id ? <Link className="ref-link" href={`/admin/transactions/${item.transaction_id}?tab=documents`}>{t("Open")}</Link> : null}</td>
                </tr>
              );
            })}
            {!documents?.length && <EmptyRow colSpan={8}>{filtered ? t("No documents match these filters.") : t("No documents recorded yet. Upload documents from the Documents tab of a transaction record.")}</EmptyRow>}
          </tbody>
        </table>
      </div>
      <Pagination basePath="/admin/documents" params={params} page={page} pageSize={PAGE_SIZE} total={count ?? 0} />
    </div>
  );
}
