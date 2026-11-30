import { createServerSupabase } from "@/lib/supabase-server";
import { getAdminLanguage, translate } from "@/lib/admin-i18n";

export default async function IssuesPage() {
  const language = await getAdminLanguage();
  const t = (text: string) => translate(language, text);
  const supabase = await createServerSupabase();
  const { data: issues } = await supabase
    .from("issues")
    .select("id,title,severity,next_action,deadline,status,resolution")
    .order("created_at", { ascending: false });
  return (
    <div>
      <header className="page-header"><div><span className="eyebrow">{t("Exceptions")}</span><h1>{t("Issues")}</h1></div></header>
      <div className="data-card"><table className="data-table"><thead><tr><th>{t("Issue")}</th><th>{t("Severity")}</th><th>{t("Next action")}</th><th>{t("Deadline")}</th><th>{t("Status")}</th></tr></thead><tbody>
        {(issues || []).map((item) => <tr key={item.id}><td><strong>{item.title}</strong></td><td><span className="status">{t(item.severity)}</span></td><td>{item.next_action || "-"}</td><td>{item.deadline || "-"}</td><td><span className="status">{t(item.status)}</span></td></tr>)}
      </tbody></table></div>
    </div>
  );
}
