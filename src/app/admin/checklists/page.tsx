import { createServerSupabase } from "@/lib/supabase-server";
import { getAdminLanguage, translate } from "@/lib/admin-i18n";

export default async function ChecklistsPage() {
  const language = await getAdminLanguage();
  const t = (text: string) => translate(language, text);
  const supabase = await createServerSupabase();
  const [{ data: templates }, { data: items }] = await Promise.all([
    supabase.from("checklist_templates").select("id,name,corridor,sector,active").order("name"),
    supabase.from("transaction_checklist_items").select("id,name,status,na_reason").order("created_at"),
  ]);
  return (
    <div>
      <header className="page-header"><div><span className="eyebrow">{t("Readiness")}</span><h1>{t("Checklists")}</h1></div></header>
      <h2>{t("Reusable templates")}</h2>
      <div className="data-card" style={{ marginBottom: 18 }}><table className="data-table"><thead><tr><th>{t("Name")}</th><th>{t("Corridor")}</th><th>{t("Sector")}</th><th>{t("Status")}</th></tr></thead><tbody>
        {(templates || []).map((item) => <tr key={item.id}><td><strong>{item.name}</strong></td><td>{item.corridor || "-"}</td><td>{item.sector || "-"}</td><td><span className="status">{item.active ? t("Active") : t("Inactive")}</span></td></tr>)}
      </tbody></table></div>
      <h2>{t("Transaction checklist items")}</h2>
      <div className="data-card"><table className="data-table"><thead><tr><th>{t("Item")}</th><th>{t("Status")}</th><th>{t("N/A reason")}</th></tr></thead><tbody>
        {(items || []).map((item) => <tr key={item.id}><td>{item.name}</td><td><span className="status">{t(item.status)}</span></td><td>{item.na_reason || "-"}</td></tr>)}
      </tbody></table></div>
    </div>
  );
}
