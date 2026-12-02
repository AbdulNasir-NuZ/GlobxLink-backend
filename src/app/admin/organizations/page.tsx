import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase-server";
import { getAdminLanguage, translate } from "@/lib/admin-i18n";
import { describeDatabaseError } from "@/lib/db-errors";
import FormError from "../FormError";

const organizationTypes = ["buyer", "supplier", "logistics", "inspection", "bank_financial", "other"] as const;

async function createOrganization(formData: FormData) {
  "use server";
  const supabase = await createServerSupabase();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/login");
  const name = String(formData.get("name") || "").trim();
  const requestedType = String(formData.get("phase1_type") || "other");
  const type = (organizationTypes as readonly string[]).includes(requestedType) ? requestedType : "other";
  if (!name) redirect(`/admin/organizations?error=${encodeURIComponent("Enter the organisation name.")}`);
  const { error } = await supabase.from("organizations").insert({
    name,
    legal_name: name,
    phase1_type: type,
    country: String(formData.get("country") || "").trim() || null,
    contact_email: String(formData.get("contact_email") || "").trim() || null,
    created_by: auth.user.id,
    updated_by: auth.user.id,
  });
  if (error) {
    redirect(`/admin/organizations?error=${encodeURIComponent(describeDatabaseError(error, "The organisation could not be saved."))}`);
  }
  revalidatePath("/admin/organizations");
  redirect("/admin/organizations");
}

export default async function OrganizationsPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const language = await getAdminLanguage();
  const t = (text: string) => translate(language, text);
  const supabase = await createServerSupabase();
  const { data: organizations } = await supabase
    .from("organizations")
    .select("id,name,legal_name,phase1_type,organization_type,country,contact_email")
    .is("archived_at", null)
    .order("name");

  return (
    <div>
      <header className="page-header"><div><span className="eyebrow">{t("Counterparties")}</span><h1>{t("Organisations")}</h1></div></header>
      <FormError message={error} />
      <form action={createOrganization} className="form-grid">
        <label>{t("Name")}<input name="name" required maxLength={300} /></label>
        <label>{t("Type")}<select name="phase1_type" defaultValue="buyer">
          <option value="buyer">{t("Buyer")}</option>
          <option value="supplier">{t("Supplier")}</option>
          <option value="logistics">{t("Logistics")}</option>
          <option value="inspection">{t("Inspection partner")}</option>
          <option value="bank_financial">{t("Bank or financial institution")}</option>
          <option value="other">{t("Other")}</option>
        </select></label>
        <label>{t("Country")}<input name="country" maxLength={100} /></label>
        <label>{t("Contact email")}<input name="contact_email" type="email" /></label>
        <button className="primary-button full" type="submit">{t("Add organisation")}</button>
      </form>
      <div className="data-card"><table className="data-table"><thead><tr><th>{t("Name")}</th><th>{t("Type")}</th><th>{t("Country")}</th><th>{t("Email")}</th></tr></thead><tbody>
        {(organizations || []).map((item) => <tr key={item.id}><td><strong>{item.legal_name || item.name}</strong></td><td>{t(String(item.phase1_type || item.organization_type).replaceAll("_", " "))}</td><td>{item.country || "-"}</td><td>{item.contact_email || "-"}</td></tr>)}
      </tbody></table></div>
    </div>
  );
}
