import { createServerSupabase } from "@/lib/supabase-server";
import { getAdminLanguage, languageLocale, translate } from "@/lib/admin-i18n";

export default async function TimelinePage() {
  const language = await getAdminLanguage();
  const t = (text: string) => translate(language, text);
  const supabase = await createServerSupabase();
  const { data: events } = await supabase
    .from("transaction_events")
    .select("id,track,event_type,event_date,recorded_at,source,description")
    .order("event_date", { ascending: false });
  return (
    <div>
      <header className="page-header"><div><span className="eyebrow">{t("History")}</span><h1>{t("Transaction timeline")}</h1></div></header>
      <div className="data-card"><table className="data-table"><thead><tr><th>{t("Track")}</th><th>{t("Event")}</th><th>{t("Event date")}</th><th>{t("Source")}</th><th>{t("Description")}</th></tr></thead><tbody>
        {(events || []).map((item) => <tr key={item.id}><td>{t(item.track)}</td><td><strong>{t(item.event_type)}</strong></td><td>{item.event_date ? new Date(item.event_date).toLocaleDateString(languageLocale(language)) : "-"}</td><td>{item.source || "-"}</td><td>{item.description}</td></tr>)}
      </tbody></table></div>
    </div>
  );
}
