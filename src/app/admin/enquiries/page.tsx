import Link from "next/link";
import { createServerSupabase } from "@/lib/supabase-server";
import { getAdminLanguage, languageLocale, translate } from "@/lib/admin-i18n";
import { formatDate } from "@/lib/format";
import { enquiryStatuses, enquiryTypes, optionList } from "@/lib/options";
import { EmptyRow, FilterBar, PageHeader, Pagination, Pill, pageNumber, searchTerm } from "../ui/parts";

const PAGE_SIZE = 25;

export default async function EnquiriesPage({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; type?: string; page?: string }> }) {
  const params = await searchParams;
  const language = await getAdminLanguage();
  const t = (text: string) => translate(language, text);
  const locale = languageLocale(language);
  const supabase = await createServerSupabase();
  const page = pageNumber(params.page);
  const term = searchTerm(params.q);

  let query = supabase
    .from("public_enquiries")
    .select("id,type,name,email,company,country,product,status,created_at", { count: "exact" })
    .order("created_at", { ascending: false })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  if (term) query = query.or(`name.ilike.%${term}%,email.ilike.%${term}%,company.ilike.%${term}%,product.ilike.%${term}%`);
  if (params.status && (enquiryStatuses as readonly string[]).includes(params.status)) query = query.eq("status", params.status);
  if (params.type && (enquiryTypes as readonly string[]).includes(params.type)) query = query.eq("type", params.type);
  const [{ data: enquiries, count, error }, { count: newCount }] = await Promise.all([
    query,
    supabase.from("public_enquiries").select("id", { count: "exact", head: true }).eq("status", "new"),
  ]);

  return (
    <div>
      <PageHeader eyebrow={t("Intake")} title={t("Enquiries")}
        intro={`${t("Submissions from the public website. Review each one, then decline it, ask for details, or convert it into an organisation and a transaction.")}${newCount ? ` ${newCount} ${t("new")}.` : ""}`} />
      <FilterBar basePath="/admin/enquiries" values={params} fields={[
        { kind: "search", name: "q", label: t("Search"), placeholder: t("Search name, email, company or product") },
        { kind: "select", name: "status", label: t("Status"), options: optionList(enquiryStatuses, t) },
        { kind: "select", name: "type", label: t("Type"), options: optionList(enquiryTypes, t) },
      ]} />
      {error ? <p className="form-error" role="alert">{error.message}</p> : null}
      <div className="data-card">
        <table className="data-table">
          <thead><tr><th>{t("From")}</th><th>{t("Type")}</th><th>{t("Company")}</th><th>{t("Product")}</th><th>{t("Status")}</th><th>{t("Received")}</th></tr></thead>
          <tbody>
            {(enquiries ?? []).map((item) => (
              <tr key={item.id} className={item.status === "new" ? "unread" : undefined}>
                <td><Link className="ref-link" href={`/admin/enquiries/${item.id}`}>{item.name}</Link><br /><span className="cell-sub">{item.email}</span></td>
                <td>{t(item.type)}</td>
                <td>{item.company || "—"}{item.country ? <><br /><span className="cell-sub">{item.country}</span></> : null}</td>
                <td>{item.product || "—"}</td>
                <td><Pill value={item.status} label={t(item.status)} /></td>
                <td>{formatDate(item.created_at, locale)}</td>
              </tr>
            ))}
            {!enquiries?.length && <EmptyRow colSpan={6}>{term || params.status || params.type ? t("No enquiries match these filters.") : t("No enquiries yet. Website submissions to POST /api/enquiries appear here.")}</EmptyRow>}
          </tbody>
        </table>
      </div>
      <Pagination basePath="/admin/enquiries" params={params} page={page} pageSize={PAGE_SIZE} total={count ?? 0} />
    </div>
  );
}
