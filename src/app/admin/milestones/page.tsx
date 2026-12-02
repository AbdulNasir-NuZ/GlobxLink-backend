import { createServerSupabase } from "@/lib/supabase-server";
import { getAdminLanguage, translate } from "@/lib/admin-i18n";

export default async function MilestonesPage() {
  const language = await getAdminLanguage();
  const t = (text: string) => translate(language, text);
  const supabase = await createServerSupabase();
  const { data: milestones } = await supabase
    .from("milestones")
    .select("id,title,category,due_date,phase1_status,responsible_party,responsible_org:organizations(name),transactions(reference)")
    .order("due_date", { ascending: true, nullsFirst: false })
    .limit(250);
  return (
    <div>
      <header className="page-header"><div><span className="eyebrow">{t("Execution")}</span><h1>{t("Milestones")}</h1></div></header>
      <div className="data-card"><table className="data-table"><thead><tr><th>{t("Transaction")}</th><th>{t("Milestone")}</th><th>{t("Planned date")}</th><th>{t("Responsible")}</th><th>{t("Status")}</th></tr></thead><tbody>
        {(milestones || []).map((item) => {
          const transaction = item.transactions as unknown as { reference: string } | null;
          const organization = item.responsible_org as unknown as { name: string | null } | null;
          return <tr key={item.id}><td>{transaction?.reference || "-"}</td><td><strong>{item.title}</strong><br />{t(item.category)}</td><td>{item.due_date || "-"}</td><td>{organization?.name || item.responsible_party || "-"}</td><td><span className="status">{t(item.phase1_status)}</span></td></tr>;
        })}
      </tbody></table></div>
    </div>
  );
}
