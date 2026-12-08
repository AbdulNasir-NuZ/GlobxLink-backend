import Link from "next/link";
import { createServerSupabase } from "@/lib/supabase-server";
import { getAdminLanguage, translate } from "@/lib/admin-i18n";
import { optionList, requirementCategories, requirementStatuses } from "@/lib/options";
import { EmptyRow, FilterBar, PageHeader, Pagination, Pill, TransactionLink, pageNumber, searchTerm } from "../ui/parts";

const PAGE_SIZE = 30;
const statusOptions = [...requirementStatuses, "superseded"] as const;

export default async function RequirementsPage({ searchParams }: { searchParams: Promise<{ q?: string; category?: string; status?: string; superseded?: string; page?: string }> }) {
  const params = await searchParams;
  const language = await getAdminLanguage();
  const t = (text: string) => translate(language, text);
  const supabase = await createServerSupabase();
  const page = pageNumber(params.page);
  const term = searchTerm(params.q);

  let query = supabase
    .from("requirements")
    .select("id,transaction_id,version,category,description,expected_value,tolerance,unit,source,phase1_status,change_reason,transactions(id,reference)", { count: "exact" })
    .order("created_at", { ascending: false })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  if (term) query = query.or(`description.ilike.%${term}%,expected_value.ilike.%${term}%,source.ilike.%${term}%,change_reason.ilike.%${term}%`);
  if (params.category && (requirementCategories as readonly string[]).includes(params.category)) query = query.eq("category", params.category);
  if (params.status && (statusOptions as readonly string[]).includes(params.status)) query = query.eq("phase1_status", params.status);
  else if (params.superseded !== "1") query = query.neq("phase1_status", "superseded");
  const { data: requirements, count, error } = await query;
  const filtered = Boolean(term || params.category || params.status || params.superseded);

  return (
    <div>
      <PageHeader eyebrow={t("Transaction structure")} title={t("Requirements")}
        intro={t("Current requirement versions across all transactions; superseded versions are hidden unless you include them. Add or update requirements from a transaction record.")} />
      <FilterBar basePath="/admin/requirements" values={params} fields={[
        { kind: "search", name: "q", label: t("Search"), placeholder: t("Search description, value, source or change reason") },
        { kind: "select", name: "category", label: t("Category"), options: optionList(requirementCategories, t) },
        { kind: "select", name: "status", label: t("Status"), options: optionList(statusOptions, t) },
        { kind: "select", name: "superseded", label: t("Versions"), options: [["1", t("Include superseded")]] },
      ]} />
      {error ? <p className="form-error" role="alert">{error.message}</p> : null}
      <div className="data-card">
        <table className="data-table wrap">
          <thead><tr><th>{t("Transaction")}</th><th>{t("Category")}</th><th>{t("Description")}</th><th>{t("Expected value")}</th><th>{t("Version")}</th><th>{t("Status")}</th><th>{t("Change reason")}</th><th></th></tr></thead>
          <tbody>
            {(requirements ?? []).map((item) => {
              const transaction = item.transactions as unknown as { id: string; reference: string } | null;
              const expected = [item.expected_value, item.unit].filter(Boolean).join(" ");
              return (
                <tr key={item.id}>
                  <td><TransactionLink id={transaction?.id ?? item.transaction_id} reference={transaction?.reference} /></td>
                  <td>{t(item.category)}</td>
                  <td className="text-cell"><strong>{item.description}</strong>{item.source ? <><br /><span className="cell-sub">{item.source}</span></> : null}</td>
                  <td className="text-cell">{expected || "—"}{item.tolerance ? ` (±${item.tolerance})` : ""}</td>
                  <td>v{item.version}</td>
                  <td><Pill value={item.phase1_status} label={t(item.phase1_status)} /></td>
                  <td className="text-cell">{item.change_reason || "—"}</td>
                  <td>{item.transaction_id ? <Link className="ref-link" href={`/admin/transactions/${item.transaction_id}?tab=requirements`}>{t("Open")}</Link> : null}</td>
                </tr>
              );
            })}
            {!requirements?.length && <EmptyRow colSpan={8}>{filtered ? t("No requirements match these filters.") : t("No requirements recorded yet. Add requirements from the Requirements tab of a transaction record.")}</EmptyRow>}
          </tbody>
        </table>
      </div>
      <Pagination basePath="/admin/requirements" params={params} page={page} pageSize={PAGE_SIZE} total={count ?? 0} />
    </div>
  );
}
