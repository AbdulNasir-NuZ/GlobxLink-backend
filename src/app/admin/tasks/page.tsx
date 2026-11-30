import { createServerSupabase } from "@/lib/supabase-server";
import { getAdminLanguage, languageLocale, translate } from "@/lib/admin-i18n";

export default async function TasksPage() {
  const language = await getAdminLanguage();
  const t = (text: string) => translate(language, text);
  const supabase = await createServerSupabase();
  const { data: tasks } = await supabase
    .from("tasks")
    .select("id,title,due_date,priority,status")
    .order("due_date", { ascending: true, nullsFirst: false })
    .limit(250);

  return (
    <div>
      <header className="page-header"><div><span className="eyebrow">{t("Follow-up")}</span><h1>{t("Tasks")}</h1></div></header>
      <div className="data-card"><table className="data-table"><thead><tr><th>{t("Task")}</th><th>{t("Due")}</th><th>{t("Priority")}</th><th>{t("Status")}</th></tr></thead><tbody>
        {(tasks || []).map((item) => <tr key={item.id}><td><strong>{item.title}</strong></td><td>{item.due_date ? new Date(item.due_date).toLocaleDateString(languageLocale(language)) : "-"}</td><td>{t(item.priority)}</td><td><span className="status">{t(item.status)}</span></td></tr>)}
      </tbody></table></div>
    </div>
  );
}
