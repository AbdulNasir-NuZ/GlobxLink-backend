import { createServerSupabase } from "@/lib/supabase-server";
import { getAdminLanguage, languageLocale, translate } from "@/lib/admin-i18n";

export default async function DecisionsPage() {
  const language = await getAdminLanguage();
  const t = (text: string) => translate(language, text);
  const supabase = await createServerSupabase();
  const { data: decisions } = await supabase
    .from("decisions")
    .select("id,decision_title,decision_description,reason,decision_maker,decision_date,transactions(reference)")
    .order("decision_date", { ascending: false })
    .limit(250);
  return (
    <div>
      <header className="page-header"><div><span className="eyebrow">{t("Governance")}</span><h1>{t("Decisions")}</h1></div></header>
      <div className="data-card"><table className="data-table"><thead><tr><th>{t("Transaction")}</th><th>{t("Decision")}</th><th>{t("Rationale")}</th><th>{t("Responsible")}</th><th>{t("Recorded")}</th></tr></thead><tbody>
        {(decisions || []).map((item) => {
          const transaction = item.transactions as unknown as { reference: string } | null;
          return <tr key={item.id}><td>{transaction?.reference || "-"}</td><td><strong>{item.decision_title}</strong>{item.decision_description && item.decision_description !== item.decision_title ? <><br />{item.decision_description}</> : null}</td><td>{item.reason}</td><td>{item.decision_maker}</td><td>{item.decision_date ? new Date(item.decision_date).toLocaleDateString(languageLocale(language)) : "-"}</td></tr>;
        })}
      </tbody></table></div>
    </div>
  );
}
