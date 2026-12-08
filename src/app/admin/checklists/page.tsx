import Link from "next/link";
import { createServerSupabase } from "@/lib/supabase-server";
import { getAdminLanguage, translate } from "@/lib/admin-i18n";
import { checklistStatuses, documentTypes, optionList } from "@/lib/options";
import { EmptyRow, FilterBar, PageHeader, Pagination, Pill, TransactionLink, pageNumber, searchTerm } from "../ui/parts";

const PAGE_SIZE = 30;

export default async function ChecklistsPage({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; document?: string; missing?: string; page?: string }> }) {
  const params = await searchParams;
  const language = await getAdminLanguage();
  const t = (text: string) => translate(language, text);
  const supabase = await createServerSupabase();
  const page = pageNumber(params.page);
  const term = searchTerm(params.q);

  let query = supabase.from("transaction_checklist_items")
    .select("id,transaction_id,name,stage,is_mandatory,required_document_type,status,not_applicable_reason,transactions(id,reference)", { count: "exact" })
    .order("created_at", { ascending: false })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  if (term) query = query.or(`name.ilike.%${term}%,not_applicable_reason.ilike.%${term}%`);
  if (params.missing === "1") query = query.eq("is_mandatory", true).eq("status", "open").not("required_document_type", "is", null);
  else if (params.status && (checklistStatuses as readonly string[]).includes(params.status)) query = query.eq("status", params.status);
  if (params.document && (documentTypes as readonly string[]).includes(params.document)) query = query.eq("required_document_type", params.document);

  const [{ data: templates, error: templatesError }, { data: items, count, error }] = await Promise.all([
    supabase.from("checklist_templates").select("id,name,corridor,sector,version,is_active").order("name").order("version", { ascending: false }),
    query,
  ]);
  const filtered = Boolean(term || params.status || params.document || params.missing);

  return (
    <div>
      <PageHeader eyebrow={t("Readiness")} title={t("Checklists")}
        intro={t("Checklist items across all transactions. Add or update checklist items from a transaction record.")} />
      <h2>{t("Transaction checklist items")}</h2>
      <FilterBar basePath="/admin/checklists" values={params} fields={[
        { kind: "search", name: "q", label: t("Search"), placeholder: t("Search item or N/A reason") },
        { kind: "select", name: "status", label: t("Status"), options: optionList(checklistStatuses, t) },
        { kind: "select", name: "document", label: t("Required document"), options: optionList(documentTypes, t) },
        { kind: "select", name: "missing", label: t("Missing"), options: [["1", t("Missing mandatory documents")]] },
      ]} />
      {error ? <p className="form-error" role="alert">{error.message}</p> : null}
      <div className="data-card" style={{ marginBottom: 18 }}>
        <table className="data-table wrap">
          <thead><tr><th>{t("Transaction")}</th><th>{t("Item")}</th><th>{t("Stage")}</th><th>{t("Required document")}</th><th>{t("Status")}</th><th>{t("N/A reason")}</th><th></th></tr></thead>
          <tbody>
            {(items ?? []).map((item) => {
              const transaction = item.transactions as unknown as { id: string; reference: string } | null;
              return (
                <tr key={item.id}>
                  <td><TransactionLink id={transaction?.id ?? item.transaction_id} reference={transaction?.reference} /></td>
                  <td className="text-cell"><strong>{item.name}</strong>{item.is_mandatory ? <><br /><span className="cell-sub">{t("Mandatory")}</span></> : null}</td>
                  <td>{t(item.stage)}</td>
                  <td>{item.required_document_type ? t(item.required_document_type) : "—"}</td>
                  <td><Pill value={item.status} label={t(item.status)} /></td>
                  <td className="text-cell">{item.not_applicable_reason || "—"}</td>
                  <td>{item.transaction_id ? <Link className="ref-link" href={`/admin/transactions/${item.transaction_id}?tab=checklist`}>{t("Open")}</Link> : null}</td>
                </tr>
              );
            })}
            {!items?.length && <EmptyRow colSpan={7}>{filtered ? t("No checklist items match these filters.") : t("No checklist items recorded yet. Apply a template from the Checklist tab of a transaction record.")}</EmptyRow>}
          </tbody>
        </table>
      </div>
      <Pagination basePath="/admin/checklists" params={params} page={page} pageSize={PAGE_SIZE} total={count ?? 0} />

      <h2>{t("Reusable templates")}</h2>
      {templatesError ? <p className="form-error" role="alert">{templatesError.message}</p> : null}
      <div className="data-card">
        <table className="data-table">
          <thead><tr><th>{t("Name")}</th><th>{t("Version")}</th><th>{t("Corridor")}</th><th>{t("Sector")}</th><th>{t("Status")}</th></tr></thead>
          <tbody>
            {(templates ?? []).map((item) => (
              <tr key={item.id}>
                <td><strong>{item.name}</strong></td>
                <td>v{item.version}</td>
                <td>{item.corridor || "—"}</td>
                <td>{item.sector || "—"}</td>
                <td><Pill value={item.is_active ? "active" : "inactive"} label={item.is_active ? t("Active") : t("Inactive")} /></td>
              </tr>
            ))}
            {!templates?.length && <EmptyRow colSpan={5}>{t("No checklist templates yet.")}</EmptyRow>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
