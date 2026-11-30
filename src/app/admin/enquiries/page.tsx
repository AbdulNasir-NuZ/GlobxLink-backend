import { createServerSupabase } from "@/lib/supabase-server";
import { getAdminLanguage, languageLocale, translate } from "@/lib/admin-i18n";

export default async function EnquiriesPage() {
  const language = await getAdminLanguage();
  const t = (text: string) => translate(language, text);
  const supabase = await createServerSupabase();
  const { data: enquiries } = await supabase
    .from("public_enquiries")
    .select("id,type,name,email,company,country,status,created_at")
    .order("created_at", { ascending: false })
    .limit(100);

  return (
    <div>
      <header className="page-header"><div><span className="eyebrow">{t("Intake")}</span><h1>{t("Enquiries")}</h1></div></header>
      <div className="data-card">
        <table className="data-table">
          <thead><tr><th>{t("Name")}</th><th>{t("Type")}</th><th>{t("Company")}</th><th>{t("Country")}</th><th>{t("Status")}</th><th>{t("Received")}</th></tr></thead>
          <tbody>{(enquiries || []).map((item) => (
            <tr key={item.id}>
              <td><strong>{item.name}</strong><br />{item.email}</td>
              <td>{t(item.type.replace("_", " "))}</td>
              <td>{item.company || "-"}</td><td>{item.country || "-"}</td>
              <td><span className="status">{t(item.status)}</span></td>
              <td>{new Date(item.created_at).toLocaleDateString(languageLocale(language))}</td>
            </tr>
          ))}</tbody>
        </table>
      </div>
    </div>
  );
}
