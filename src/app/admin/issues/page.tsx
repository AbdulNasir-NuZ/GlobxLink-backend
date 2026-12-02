import { createServerSupabase } from "@/lib/supabase-server";
import { getAdminLanguage, translate } from "@/lib/admin-i18n";

export default async function IssuesPage() {
  const language = await getAdminLanguage();
  const t = (text: string) => translate(language, text);
  const supabase = await createServerSupabase();
  const { data: issues } = await supabase
    .from("issues")
    .select("id,title,priority,category,next_action,due_date,status,resolution_notes,transactions(reference)")
    .order("created_at", { ascending: false })
    .limit(250);
  return (
    <div>
      <header className="page-header"><div><span className="eyebrow">{t("Exceptions")}</span><h1>{t("Issues")}</h1></div></header>
      <div className="data-card"><table className="data-table"><thead><tr><th>{t("Transaction")}</th><th>{t("Issue")}</th><th>{t("Severity")}</th><th>{t("Next action")}</th><th>{t("Deadline")}</th><th>{t("Status")}</th></tr></thead><tbody>
        {(issues || []).map((item) => {
          const transaction = item.transactions as unknown as { reference: string } | null;
          return <tr key={item.id}><td>{transaction?.reference || "-"}</td><td><strong>{item.title}</strong><br />{t(item.category)}</td><td><span className="status">{t(item.priority)}</span></td><td>{item.next_action}</td><td>{item.due_date}</td><td><span className="status">{t(item.status)}</span>{item.resolution_notes ? <><br />{item.resolution_notes}</> : null}</td></tr>;
        })}
      </tbody></table></div>
    </div>
  );
}
