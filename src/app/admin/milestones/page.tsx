import { createServerSupabase } from "@/lib/supabase-server";
import { getAdminLanguage, translate } from "@/lib/admin-i18n";

export default async function MilestonesPage() {
  const language = await getAdminLanguage();
  const t = (text: string) => translate(language, text);
  const supabase = await createServerSupabase();
  const { data: milestones } = await supabase
    .from("milestones")
    .select("id,name,planned_date,status,responsible_party,transaction_id")
    .order("planned_date");
  return (
    <div>
      <header className="page-header"><div><span className="eyebrow">{t("Execution")}</span><h1>{t("Milestones")}</h1></div></header>
      <div className="data-card"><table className="data-table"><thead><tr><th>{t("Milestone")}</th><th>{t("Planned date")}</th><th>{t("Responsible")}</th><th>{t("Status")}</th></tr></thead><tbody>
        {(milestones || []).map((item) => <tr key={item.id}><td><strong>{item.name}</strong></td><td>{item.planned_date || "-"}</td><td>{item.responsible_party || "-"}</td><td><span className="status">{t(item.status)}</span></td></tr>)}
      </tbody></table></div>
    </div>
  );
}
