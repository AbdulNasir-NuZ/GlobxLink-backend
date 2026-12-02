import { createServerSupabase } from "@/lib/supabase-server";
import { getAdminLanguage, languageLocale, translate } from "@/lib/admin-i18n";

export default async function TasksPage() {
  const language = await getAdminLanguage();
  const t = (text: string) => translate(language, text);
  const supabase = await createServerSupabase();
  const { data: tasks } = await supabase
    .from("tasks")
    .select("id,title,due_on,priority,phase1_status,transactions(reference)")
    .order("due_on", { ascending: true, nullsFirst: false })
    .limit(250);

  return (
    <div>
      <header className="page-header"><div><span className="eyebrow">{t("Follow-up")}</span><h1>{t("Tasks")}</h1></div></header>
      <div className="data-card"><table className="data-table"><thead><tr><th>{t("Transaction")}</th><th>{t("Task")}</th><th>{t("Due")}</th><th>{t("Priority")}</th><th>{t("Status")}</th></tr></thead><tbody>
        {(tasks || []).map((item) => {
          const transaction = item.transactions as unknown as { reference: string } | null;
          return <tr key={item.id}><td>{transaction?.reference || "-"}</td><td><strong>{item.title}</strong></td><td>{item.due_on ? new Date(`${item.due_on}T00:00:00Z`).toLocaleDateString(languageLocale(language), { timeZone: "UTC" }) : "-"}</td><td>{t(item.priority)}</td><td><span className="status">{t(item.phase1_status)}</span></td></tr>;
        })}
      </tbody></table></div>
    </div>
  );
}
