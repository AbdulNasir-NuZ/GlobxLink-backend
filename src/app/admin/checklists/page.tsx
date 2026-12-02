import { createServerSupabase } from "@/lib/supabase-server";
import { getAdminLanguage, translate } from "@/lib/admin-i18n";

export default async function ChecklistsPage() {
  const language = await getAdminLanguage();
  const t = (text: string) => translate(language, text);
  const supabase = await createServerSupabase();
  const [{ data: templates }, { data: items }] = await Promise.all([
    supabase.from("checklist_templates").select("id,name,corridor,sector,version,is_active").order("name").order("version", { ascending: false }),
    supabase.from("transaction_checklist_items")
      .select("id,name,stage,is_mandatory,status,not_applicable_reason,transactions(reference)")
      .order("created_at", { ascending: false })
      .limit(250),
  ]);
  return (
    <div>
      <header className="page-header"><div><span className="eyebrow">{t("Readiness")}</span><h1>{t("Checklists")}</h1></div></header>
      <h2>{t("Reusable templates")}</h2>
      <div className="data-card" style={{ marginBottom: 18 }}><table className="data-table"><thead><tr><th>{t("Name")}</th><th>{t("Version")}</th><th>{t("Corridor")}</th><th>{t("Sector")}</th><th>{t("Status")}</th></tr></thead><tbody>
        {(templates || []).map((item) => <tr key={item.id}><td><strong>{item.name}</strong></td><td>v{item.version}</td><td>{item.corridor || "-"}</td><td>{item.sector || "-"}</td><td><span className="status">{item.is_active ? t("Active") : t("Inactive")}</span></td></tr>)}
      </tbody></table></div>
      <h2>{t("Transaction checklist items")}</h2>
      <div className="data-card"><table className="data-table"><thead><tr><th>{t("Transaction")}</th><th>{t("Item")}</th><th>{t("Stage")}</th><th>{t("Status")}</th><th>{t("N/A reason")}</th></tr></thead><tbody>
        {(items || []).map((item) => {
          const transaction = item.transactions as unknown as { reference: string } | null;
          return <tr key={item.id}><td>{transaction?.reference || "-"}</td><td>{item.name}{item.is_mandatory ? " *" : ""}</td><td>{t(item.stage)}</td><td><span className="status">{t(item.status)}</span></td><td>{item.not_applicable_reason || "-"}</td></tr>;
        })}
      </tbody></table></div>
    </div>
  );
}
