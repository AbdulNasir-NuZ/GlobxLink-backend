import { createServerSupabase } from "@/lib/supabase-server";
import { getAdminLanguage, languageLocale, translate } from "@/lib/admin-i18n";

export default async function TimelinePage() {
  const language = await getAdminLanguage();
  const t = (text: string) => translate(language, text);
  const supabase = await createServerSupabase();
  const { data: events } = await supabase
    .from("transaction_events")
    .select("id,track,event_type,goods_step,title,event_date,source_type,description,transactions(reference)")
    .order("event_date", { ascending: false })
    .limit(250);
  return (
    <div>
      <header className="page-header"><div><span className="eyebrow">{t("History")}</span><h1>{t("Transaction timeline")}</h1></div></header>
      <div className="data-card"><table className="data-table"><thead><tr><th>{t("Transaction")}</th><th>{t("Track")}</th><th>{t("Event")}</th><th>{t("Event date")}</th><th>{t("Source")}</th><th>{t("Description")}</th></tr></thead><tbody>
        {(events || []).map((item) => {
          const transaction = item.transactions as unknown as { reference: string } | null;
          return <tr key={item.id}><td>{transaction?.reference || "-"}</td><td>{t(item.track)}</td><td><strong>{item.title}</strong><br />{t(item.goods_step || item.event_type)}</td><td>{new Date(item.event_date).toLocaleDateString(languageLocale(language))}</td><td>{t(item.source_type)}</td><td>{item.description}</td></tr>;
        })}
      </tbody></table></div>
    </div>
  );
}
