import Link from "next/link";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase-server";
import { requireAdminAction } from "@/lib/admin-action";
import { getAdminLanguage, languageLocale, translate } from "@/lib/admin-i18n";
import { describeDatabaseError } from "@/lib/db-errors";
import { formatDate, formatDateTime } from "@/lib/format";
import { enquiryStatuses } from "@/lib/options";
import FormError from "../../FormError";
import { Pill } from "../../ui/parts";

const uuidPattern = /^[0-9a-f-]{36}$/i;

async function setStatus(id: string, formData: FormData) {
  "use server";
  const status = String(formData.get("status") || "");
  if (!(enquiryStatuses as readonly string[]).includes(status)) redirect(`/admin/enquiries/${id}?error=${encodeURIComponent("Choose a valid status.")}`);
  const { supabase } = await requireAdminAction();
  const { error } = await supabase.from("public_enquiries").update({ status, updated_at: new Date().toISOString() }).eq("id", id);
  if (error) redirect(`/admin/enquiries/${id}?error=${encodeURIComponent(describeDatabaseError(error, "The status could not be changed."))}`);
  revalidatePath("/admin/enquiries");
  revalidatePath(`/admin/enquiries/${id}`);
  redirect(`/admin/enquiries/${id}?saved=1`);
}

/**
 * Creates (or reuses) the organisation and contact named in the enquiry, marks the
 * enquiry as being reviewed, and opens the new-transaction form pre-filled from it.
 */
async function convert(id: string, formData: FormData) {
  "use server";
  const { supabase, user, admin } = await requireAdminAction();
  const auth = { user };
  const fail = (message: string): never => redirect(`/admin/enquiries/${id}?error=${encodeURIComponent(message)}`);
  const { data: enquiry } = await supabase.from("public_enquiries").select("*").eq("id", id).maybeSingle();
  if (!enquiry) fail("The enquiry could not be loaded.");

  const type = String(formData.get("phase1_type") || "buyer");
  const organizationType = ["buyer", "supplier", "logistics", "inspection", "other"].includes(type) ? type : "buyer";
  const name = String(formData.get("organization_name") || enquiry!.company || enquiry!.name).trim().slice(0, 300);
  if (!name) fail("Enter the organisation name.");

  let organizationId: string | null = null;
  const { data: existing } = await supabase.from("organizations").select("id").is("archived_at", null).ilike("name", name).limit(1);
  if (existing?.length) {
    organizationId = existing[0].id;
  } else {
    const { data: created, error } = await supabase.from("organizations").insert({
      name, legal_name: name, phase1_type: organizationType,
      country: enquiry!.country || null, contact_email: enquiry!.email || null, phone: enquiry!.phone || null,
      notes: `Created from website enquiry of ${String(enquiry!.created_at).slice(0, 10)}.`,
      created_by: auth.user.id, updated_by: auth.user.id,
    }).select("id").single();
    if (error) fail(describeDatabaseError(error, `The organisation could not be created: ${error.message}`));
    organizationId = created!.id;
    const { error: contactError } = await admin.rpc("create_organization_contact", {
      p_organization_id: organizationId, p_name: enquiry!.name, p_email: enquiry!.email || null, p_phone: enquiry!.phone || null,
      p_position: null, p_preferred_language: null, p_is_primary: true, p_notes: "From website enquiry", p_actor: auth.user.id,
    });
    if (contactError) console.error("enquiry contact not created", contactError);
  }

  if (enquiry!.status === "new") await supabase.from("public_enquiries").update({ status: "reviewing" }).eq("id", id);
  revalidatePath("/admin/organizations");
  revalidatePath("/admin/enquiries");
  if (formData.get("next") === "organisation") redirect(`/admin/organizations/${organizationId}`);
  const query = new URLSearchParams({ new: "1", enquiry: id, product: enquiry!.product || "" });
  query.set(organizationType === "supplier" ? "supplier" : "buyer", organizationId!);
  redirect(`/admin/transactions?${query.toString()}#new`);
}

export default async function EnquiryDetail({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string; saved?: string }> }) {
  const { id } = await params;
  const { error, saved } = await searchParams;
  const language = await getAdminLanguage();
  const t = (text: string) => translate(language, text);
  const locale = languageLocale(language);
  if (!uuidPattern.test(id)) return <h1>{t("Enquiry not found")}</h1>;
  const supabase = await createServerSupabase();
  const [{ data: enquiry }, { data: linked }] = await Promise.all([
    supabase.from("public_enquiries").select("*").eq("id", id).maybeSingle(),
    supabase.from("transactions").select("id,reference,title,status").eq("enquiry_id", id),
  ]);
  if (!enquiry) return <div><h1>{t("Enquiry not found")}</h1><Link href="/admin/enquiries">{t("Back to enquiries")}</Link></div>;

  const facts: Array<[string, string | null]> = [
    [t("Type"), t(enquiry.type)], [t("Email"), enquiry.email], [t("Phone"), enquiry.phone], [t("Company"), enquiry.company],
    [t("Country"), enquiry.country], [t("Product"), enquiry.product], [t("Quantity"), enquiry.quantity], [t("Corridor"), enquiry.corridor],
    [t("Consent"), enquiry.consent ? t("Yes") : t("No")], [t("Received"), formatDateTime(enquiry.created_at, locale)],
  ];

  return (
    <div>
      <nav className="breadcrumb" aria-label="Breadcrumb"><Link href="/admin/enquiries">{t("Enquiries")}</Link><span aria-hidden="true">/</span><span>{enquiry.name}</span></nav>
      <header className="record-header">
        <div className="record-title"><span className="eyebrow">{t(enquiry.type)}</span><h1>{enquiry.subject || enquiry.company || enquiry.name}</h1>
          <div className="record-pills"><Pill value={enquiry.status} label={t(enquiry.status)} /><span className="muted">{enquiry.name} · {formatDate(enquiry.created_at, locale)}</span></div></div>
      </header>
      <FormError message={error} />
      {saved && !error ? <p className="form-notice" role="status">{t("Changes saved.")}</p> : null}
      <div className="dashboard-grid">
        <section className="panel">
          <h2>{t("Message")}</h2>
          <p className="message-text">{enquiry.message}</p>
          <dl className="fact-list">{facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value || "—"}</dd></div>)}</dl>
        </section>
        <div className="stack">
          <section className="panel">
            <h2>{t("Review")}</h2>
            <form action={setStatus.bind(null, id)} className="inline-form">
              <label><span className="sr-only">{t("Status")}</span>
                <select name="status" defaultValue={enquiry.status}>{enquiryStatuses.map((status) => <option key={status} value={status}>{t(status)}</option>)}</select></label>
              <button className="secondary-button" type="submit">{t("Update status")}</button>
            </form>
            <p className="muted">{t("New → reviewing → qualified (a transaction was opened) or declined / closed.")}</p>
          </section>
          <section className="panel">
            <h2>{t("Convert")}</h2>
            <form action={convert.bind(null, id)} className="form-grid flat">
              <label className="full"><span>{t("Organisation name")}</span><input name="organization_name" defaultValue={enquiry.company || enquiry.name} maxLength={300} /></label>
              <label className="full"><span>{t("Organisation type")}</span><select name="phase1_type" defaultValue={enquiry.type === "provider_request" ? "buyer" : "buyer"}>
                {["buyer", "supplier", "logistics", "inspection", "other"].map((type) => <option key={type} value={type}>{t(type)}</option>)}</select>
                <small className="hint">{t("An organisation with the same name is reused rather than duplicated.")}</small></label>
              <div className="form-actions full">
                <button className="secondary-button" type="submit" name="next" value="organisation">{t("Create organisation only")}</button>
                <button className="primary-button" type="submit" name="next" value="transaction">{t("Create organisation and transaction")}</button>
              </div>
            </form>
          </section>
          <section className="panel">
            <h2>{t("Linked transactions")}</h2>
            {linked?.length ? <ul className="follow-list">{linked.map((item) => <li key={item.id}><span><Link className="ref-link" href={`/admin/transactions/${item.id}`}>{item.reference}</Link><small>{item.title}</small></span><Pill value={item.status} label={t(item.status)} /></li>)}</ul>
              : <p className="muted">{t("No transaction has been opened from this enquiry.")}</p>}
          </section>
        </div>
      </div>
    </div>
  );
}
