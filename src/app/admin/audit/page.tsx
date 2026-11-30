import { createServerSupabase } from "@/lib/supabase-server";
import { getAdminLanguage, languageLocale, translate } from "@/lib/admin-i18n";

export default async function AuditPage() {
  const language = await getAdminLanguage();
  const t = (text: string) => translate(language, text);
  const supabase = await createServerSupabase();
  const { data: events } = await supabase
    .from("audit_log")
    .select("id,entity_type,entity_id,action,details,created_at")
    .order("created_at", { ascending: false })
    .limit(250);
  return (
    <div>
      <header className="page-header"><div><span className="eyebrow">{t("Immutable history")}</span><h1>{t("Audit log")}</h1></div></header>
      <div className="data-card"><table className="data-table"><thead><tr><th>{t("Action")}</th><th>{t("Entity")}</th><th>{t("Details")}</th><th>{t("Time")}</th></tr></thead><tbody>
        {(events || []).map((item) => <tr key={item.id}><td><strong>{t(item.action)}</strong></td><td>{t(item.entity_type)}</td><td>{JSON.stringify(item.details)}</td><td>{new Date(item.created_at).toLocaleString(languageLocale(language))}</td></tr>)}
      </tbody></table></div>
    </div>
  );
}
