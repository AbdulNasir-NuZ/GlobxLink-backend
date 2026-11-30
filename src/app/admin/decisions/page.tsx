import { createServerSupabase } from "@/lib/supabase-server";
import { getAdminLanguage, languageLocale, translate } from "@/lib/admin-i18n";

export default async function DecisionsPage() {
  const language = await getAdminLanguage();
  const t = (text: string) => translate(language, text);
  const supabase = await createServerSupabase();
  const { data: decisions } = await supabase
    .from("decisions")
    .select("id,decision,rationale,decided_at")
    .order("decided_at", { ascending: false });
  return (
    <div>
      <header className="page-header"><div><span className="eyebrow">{t("Governance")}</span><h1>{t("Decisions")}</h1></div></header>
      <div className="data-card"><table className="data-table"><thead><tr><th>{t("Decision")}</th><th>{t("Rationale")}</th><th>{t("Recorded")}</th></tr></thead><tbody>
        {(decisions || []).map((item) => <tr key={item.id}><td><strong>{item.decision}</strong></td><td>{item.rationale || "-"}</td><td>{new Date(item.decided_at).toLocaleDateString(languageLocale(language))}</td></tr>)}
      </tbody></table></div>
    </div>
  );
}
