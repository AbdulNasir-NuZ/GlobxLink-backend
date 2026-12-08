import Link from "next/link";
import { createServerSupabase } from "@/lib/supabase-server";
import { getAdminLanguage, languageLocale, translate } from "@/lib/admin-i18n";
import { formatDate } from "@/lib/format";
import { optionList, organizationStatuses, organizationTypes } from "@/lib/options";
import ResourceForm, { type FieldSpec } from "../../ui/ResourceForm";
import ActionButton from "../../ui/ActionButton";
import { EmptyRow, Pill } from "../../ui/parts";

const uuidPattern = /^[0-9a-f-]{36}$/i;

export default async function OrganizationDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const language = await getAdminLanguage();
  const t = (text: string) => translate(language, text);
  const locale = languageLocale(language);
  if (!uuidPattern.test(id)) return <h1>{t("Organisation not found")}</h1>;
  const supabase = await createServerSupabase();
  const [{ data: organization }, { data: contacts }, { data: transactions }, { data: partyRows }] = await Promise.all([
    supabase.from("organizations").select("*").eq("id", id).maybeSingle(),
    supabase.from("contacts").select("id,full_name,name,email,phone,position,is_primary,archived_at").eq("organization_id", id).order("is_primary", { ascending: false }).order("full_name"),
    supabase.from("transactions").select("id,reference,title,status,updated_at,buyer_id,supplier_id").or(`buyer_id.eq.${id},supplier_id.eq.${id}`).order("updated_at", { ascending: false }).limit(100),
    supabase.from("transaction_parties").select("role,transaction:transactions(id,reference,title,status,updated_at)").eq("organization_id", id).is("archived_at", null).limit(100),
  ]);
  if (!organization) return <div><h1>{t("Organisation not found")}</h1><Link href="/admin/organizations">{t("Back to organisations")}</Link></div>;

  // Transactions where the organisation is buyer, supplier or another party.
  const linked = new Map<string, { id: string; reference: string; title: string | null; status: string; updated_at: string; role: string }>();
  for (const item of transactions ?? []) linked.set(item.id, { ...item, role: item.buyer_id === id ? "buyer" : "supplier" });
  for (const row of partyRows ?? []) {
    const transaction = (Array.isArray(row.transaction) ? row.transaction[0] : row.transaction) as { id: string; reference: string; title: string | null; status: string; updated_at: string } | null;
    if (transaction && !linked.has(transaction.id)) linked.set(transaction.id, { ...transaction, role: row.role });
  }

  const editFields: FieldSpec[] = [
    { name: "legal_name", label: t("Legal name"), required: true, maxLength: 300, defaultValue: organization.legal_name || organization.name },
    { name: "trading_name", label: t("Trading name"), maxLength: 300, defaultValue: organization.trading_name, emptyAs: "null" },
    { name: "phase1_type", label: t("Type"), type: "select", options: optionList(organizationTypes, t), required: true, defaultValue: organization.phase1_type ?? "other" },
    { name: "phase1_status", label: t("Status"), type: "select", options: optionList(organizationStatuses, t), required: true, defaultValue: organization.phase1_status ?? "under_review" },
    { name: "country", label: t("Country"), maxLength: 100, defaultValue: organization.country, emptyAs: "null" },
    { name: "city", label: t("City"), maxLength: 200, defaultValue: organization.city, emptyAs: "null" },
    { name: "sector", label: t("Sector"), maxLength: 200, defaultValue: organization.sector, emptyAs: "null" },
    { name: "registration_number", label: t("Registration number"), maxLength: 200, defaultValue: organization.registration_number, emptyAs: "null" },
    { name: "contact_email", label: t("Contact email"), type: "email", defaultValue: organization.contact_email, emptyAs: "null" },
    { name: "phone", label: t("Phone"), maxLength: 100, defaultValue: organization.phone, emptyAs: "null" },
    { name: "website", label: t("Website"), defaultValue: organization.website, emptyAs: "null" },
    { name: "address", label: t("Address"), maxLength: 1000, defaultValue: organization.address, emptyAs: "null" },
    { name: "notes", label: t("Notes"), type: "textarea", maxLength: 5000, defaultValue: organization.notes, emptyAs: "null" },
  ];
  const contactFields: FieldSpec[] = [
    { name: "full_name", label: t("Name"), required: true, maxLength: 200 },
    { name: "position", label: t("Position"), maxLength: 200 },
    { name: "email", label: t("Email"), type: "email" },
    { name: "phone", label: t("Phone"), maxLength: 100 },
    { name: "is_primary", label: t("Primary contact"), type: "checkbox" },
  ];
  const facts: Array<[string, string | null]> = [
    [t("Type"), t(organization.phase1_type || organization.organization_type)], [t("Country"), [organization.city, organization.country].filter(Boolean).join(", ")],
    [t("Sector"), organization.sector], [t("Registration number"), organization.registration_number], [t("Email"), organization.contact_email],
    [t("Phone"), organization.phone], [t("Website"), organization.website], [t("Address"), organization.address],
  ];
  const archived = Boolean(organization.archived_at);

  return (
    <div>
      <nav className="breadcrumb" aria-label="Breadcrumb"><Link href="/admin/organizations">{t("Organisations")}</Link><span aria-hidden="true">/</span><span>{organization.legal_name || organization.name}</span></nav>
      <header className="record-header">
        <div className="record-title"><span className="eyebrow">{t(organization.phase1_type || "organisation")}</span><h1>{organization.legal_name || organization.name}</h1>
          <div className="record-pills"><Pill value={organization.phase1_status} label={t(organization.phase1_status)} tone={organization.phase1_status === "active" ? "good" : "warn"} />{archived ? <Pill value="archived" label={t("Archived")} tone="neutral" /> : null}{organization.trading_name ? <span className="muted">{organization.trading_name}</span> : null}</div></div>
        <div className="header-actions">
          <Link className="secondary-button" href={`/admin/transactions?new=1&${organization.phase1_type === "supplier" ? "supplier" : "buyer"}=${id}#new`}>{t("New transaction")}</Link>
          <ActionButton action={`/api/organizations/${id}`} body={{ archived: !archived }} label={archived ? t("Restore") : t("Archive")} confirm={archived ? undefined : t("Archive this organisation? It will be hidden from lists but kept in history.")} />
        </div>
      </header>
      <div className="dashboard-grid">
        <section className="panel"><h2>{t("Details")}</h2>
          <dl className="fact-list">{facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value || "—"}</dd></div>)}</dl>
          {organization.notes ? <p className="message-text">{organization.notes}</p> : null}
        </section>
        <section className="panel"><div className="section-head"><h2>{t("Transactions")}</h2><span className="muted">{linked.size}</span></div>
          {linked.size ? <ul className="follow-list">{[...linked.values()].map((item) => (
            <li key={item.id}><span><Link className="ref-link" href={`/admin/transactions/${item.id}`}>{item.reference}</Link><small>{item.title} · {t(item.role)}</small></span><Pill value={item.status} label={t(item.status)} /></li>
          ))}</ul> : <p className="muted">{t("Not linked to any transaction yet.")}</p>}
        </section>
      </div>
      <ResourceForm title={t("Edit organisation")} method="PATCH" action={`/api/organizations/${id}`} fields={editFields} submitLabel={t("Save changes")} />
      <div className="section-head"><h2>{t("Contacts")}</h2></div>
      <ResourceForm title={t("Add contact")} action={`/api/organizations/${id}/contacts`} fields={contactFields} submitLabel={t("Add contact")} successMessage={t("Contact added.")} />
      <div className="data-card">
        <table className="data-table"><thead><tr><th>{t("Name")}</th><th>{t("Position")}</th><th>{t("Email")}</th><th>{t("Phone")}</th><th></th></tr></thead><tbody>
          {(contacts ?? []).filter((item) => !item.archived_at).map((item) => (
            <tr key={item.id}>
              <td><strong>{item.full_name || item.name}</strong>{item.is_primary ? <> <Pill value="primary" label={t("Primary")} tone="good" /></> : null}</td>
              <td>{item.position || "—"}</td><td>{item.email ? <a href={`mailto:${item.email}`}>{item.email}</a> : "—"}</td><td>{item.phone || "—"}</td>
              <td className="row-actions">
                {!item.is_primary && <ActionButton action={`/api/organizations/${id}/contacts/${item.id}`} body={{ is_primary: true }} label={t("Make primary")} />}
                <ActionButton action={`/api/organizations/${id}/contacts/${item.id}`} body={{ archived: true }} label={t("Archive")} confirm={t("Archive this contact?")} />
              </td>
            </tr>
          ))}
          {!(contacts ?? []).some((item) => !item.archived_at) && <EmptyRow colSpan={5}>{t("No contacts yet.")}</EmptyRow>}
        </tbody></table>
      </div>
      <p className="muted small-print">{t("Created")} {formatDate(organization.created_at, locale)} · {t("Updated")} {formatDate(organization.updated_at, locale)}</p>
    </div>
  );
}
