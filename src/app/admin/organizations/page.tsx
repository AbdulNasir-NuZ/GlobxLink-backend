import Link from "next/link";
import { createServerSupabase } from "@/lib/supabase-server";
import { getAdminLanguage, translate } from "@/lib/admin-i18n";
import { optionList, organizationStatuses, organizationTypes } from "@/lib/options";
import ResourceForm, { type FieldSpec } from "../ui/ResourceForm";
import { EmptyRow, FilterBar, PageHeader, Pagination, Pill, pageNumber, searchTerm } from "../ui/parts";

const PAGE_SIZE = 30;

export default async function OrganizationsPage({ searchParams }: { searchParams: Promise<{ q?: string; type?: string; status?: string; page?: string; new?: string; archived?: string }> }) {
  const params = await searchParams;
  const language = await getAdminLanguage();
  const t = (text: string) => translate(language, text);
  const supabase = await createServerSupabase();
  const page = pageNumber(params.page);
  const term = searchTerm(params.q);

  let query = supabase
    .from("organizations")
    .select("id,name,legal_name,trading_name,phase1_type,organization_type,phase1_status,country,city,sector,contact_email,archived_at,contacts(count)", { count: "exact" })
    .order("name")
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  if (params.archived !== "1") query = query.is("archived_at", null);
  if (term) query = query.or(`name.ilike.%${term}%,legal_name.ilike.%${term}%,trading_name.ilike.%${term}%,country.ilike.%${term}%,sector.ilike.%${term}%`);
  if (params.type && (organizationTypes as readonly string[]).includes(params.type)) query = query.eq("phase1_type", params.type);
  if (params.status && (organizationStatuses as readonly string[]).includes(params.status)) query = query.eq("phase1_status", params.status);
  const { data: organizations, count, error } = await query;

  const fields: FieldSpec[] = [
    { name: "legal_name", label: t("Legal name"), required: true, maxLength: 300 },
    { name: "trading_name", label: t("Trading name"), maxLength: 300 },
    { name: "phase1_type", label: t("Type"), type: "select", options: optionList(organizationTypes, t), required: true, defaultValue: "buyer" },
    { name: "phase1_status", label: t("Status"), type: "select", options: optionList(organizationStatuses, t), required: true, defaultValue: "under_review" },
    { name: "country", label: t("Country"), maxLength: 100 },
    { name: "city", label: t("City"), maxLength: 200 },
    { name: "sector", label: t("Sector"), maxLength: 200 },
    { name: "registration_number", label: t("Registration number"), maxLength: 200 },
    { name: "contact_email", label: t("Contact email"), type: "email" },
    { name: "phone", label: t("Phone"), maxLength: 100 },
    { name: "website", label: t("Website"), placeholder: "https://", hint: t("Full address including https://") },
    { name: "address", label: t("Address"), maxLength: 1000 },
    { name: "notes", label: t("Notes"), type: "textarea", maxLength: 5000 },
  ];

  return (
    <div>
      <PageHeader eyebrow={t("Counterparties")} title={t("Organisations")} intro={t("Buyers, suppliers and service providers, with their contacts. Open one to edit it, manage contacts or see its transactions.")} />
      <ResourceForm title={t("Add organisation")} open={params.new === "1"} action="/api/organizations" fields={fields} submitLabel={t("Add organisation")} successMessage={t("Organisation added.")} />
      <FilterBar basePath="/admin/organizations" values={params} fields={[
        { kind: "search", name: "q", label: t("Search"), placeholder: t("Search name, country or sector") },
        { kind: "select", name: "type", label: t("Type"), options: optionList(organizationTypes, t) },
        { kind: "select", name: "status", label: t("Status"), options: optionList(organizationStatuses, t) },
      ]} />
      {error ? <p className="form-error" role="alert">{error.message}</p> : null}
      <div className="data-card">
        <table className="data-table">
          <thead><tr><th>{t("Name")}</th><th>{t("Type")}</th><th>{t("Location")}</th><th>{t("Sector")}</th><th>{t("Contacts")}</th><th>{t("Status")}</th></tr></thead>
          <tbody>
            {(organizations ?? []).map((item) => {
              const contacts = (item.contacts as unknown as Array<{ count: number }> | null)?.[0]?.count ?? 0;
              return (
                <tr key={item.id} className={item.archived_at ? "archived" : undefined}>
                  <td><Link className="ref-link" href={`/admin/organizations/${item.id}`}>{item.legal_name || item.name}</Link>{item.trading_name ? <><br /><span className="cell-sub">{item.trading_name}</span></> : null}</td>
                  <td>{t(item.phase1_type || item.organization_type)}</td>
                  <td>{[item.city, item.country].filter(Boolean).join(", ") || "—"}</td>
                  <td>{item.sector || "—"}</td>
                  <td>{contacts}</td>
                  <td><Pill value={item.phase1_status} label={t(item.phase1_status)} tone={item.phase1_status === "active" ? "good" : item.phase1_status === "inactive" ? "neutral" : "warn"} /></td>
                </tr>
              );
            })}
            {!organizations?.length && <EmptyRow colSpan={6}>{term || params.type || params.status ? t("No organisations match these filters.") : t("No organisations yet. Add the first buyer or supplier above.")}</EmptyRow>}
          </tbody>
        </table>
      </div>
      <Pagination basePath="/admin/organizations" params={params} page={page} pageSize={PAGE_SIZE} total={count ?? 0} />
    </div>
  );
}
