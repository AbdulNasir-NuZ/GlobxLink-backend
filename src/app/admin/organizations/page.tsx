import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase-server";
import { getAdminLanguage, translate } from "@/lib/admin-i18n";

async function createOrganization(formData: FormData) {
  "use server";
  const supabase = await createServerSupabase();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/login");
  await supabase.from("organizations").insert({
    name: String(formData.get("name") || "").trim(),
    organization_type: String(formData.get("organization_type") || "other"),
    country: String(formData.get("country") || "").trim() || null,
    contact_email: String(formData.get("contact_email") || "").trim() || null,
  });
  revalidatePath("/admin/organizations");
}

export default async function OrganizationsPage() {
  const language = await getAdminLanguage();
  const t = (text: string) => translate(language, text);
  const supabase = await createServerSupabase();
  const { data: organizations } = await supabase
    .from("organizations")
    .select("id,name,organization_type,country,contact_email")
    .is("archived_at", null)
    .order("name");

  return (
    <div>
      <header className="page-header"><div><span className="eyebrow">{t("Counterparties")}</span><h1>{t("Organisations")}</h1></div></header>
      <form action={createOrganization} className="form-grid">
        <label>{t("Name")}<input name="name" required /></label>
        <label>{t("Type")}<select name="organization_type"><option value="buyer">{t("Buyer")}</option><option value="supplier">{t("Supplier")}</option><option value="inspection_partner">{t("Inspection partner")}</option><option value="service_provider">{t("Service provider")}</option><option value="other">{t("Other")}</option></select></label>
        <label>{t("Country")}<input name="country" /></label>
        <label>{t("Contact email")}<input name="contact_email" type="email" /></label>
        <button className="primary-button full" type="submit">{t("Add organisation")}</button>
      </form>
      <div className="data-card"><table className="data-table"><thead><tr><th>{t("Name")}</th><th>{t("Type")}</th><th>{t("Country")}</th><th>{t("Email")}</th></tr></thead><tbody>
        {(organizations || []).map((item) => <tr key={item.id}><td><strong>{item.name}</strong></td><td>{t(item.organization_type.replaceAll("_", " "))}</td><td>{item.country || "-"}</td><td>{item.contact_email || "-"}</td></tr>)}
      </tbody></table></div>
    </div>
  );
}
