import { createServerSupabase } from "@/lib/supabase-server";
import { getAdminLanguage, languageLocale, translate } from "@/lib/admin-i18n";

export default async function EvidencePage() {
  const language = await getAdminLanguage();
  const t = (text: string) => translate(language, text);
  const supabase = await createServerSupabase();
  const { data: evidence } = await supabase
    .from("verifications")
    .select("id,check_category,claim_checked,evidence_origin,verification_method,check_result,evidence_source,checked_at,limitations")
    .order("checked_at", { ascending: false })
    .limit(250);
  return (
    <div>
      <header className="page-header"><div><span className="eyebrow">{t("Evidence record")}</span><h1>{t("Verification & evidence")}</h1></div></header>
      <div className="data-card"><table className="data-table"><thead><tr><th>{t("Evidence type")}</th><th>{t("Subject")}</th><th>{t("Method")}</th><th>{t("Result")}</th><th>{t("Source")}</th><th>{t("Date")}</th><th>{t("Limitations")}</th></tr></thead><tbody>
        {(evidence || []).map((item) => <tr key={item.id}><td><span className="status">{t(item.evidence_origin)}</span><br />{t(item.check_category)}</td><td><strong>{item.claim_checked}</strong></td><td>{item.verification_method}</td><td>{t(item.check_result)}</td><td>{item.evidence_source}</td><td>{new Date(item.checked_at).toLocaleDateString(languageLocale(language))}</td><td>{item.limitations || "-"}</td></tr>)}
      </tbody></table></div>
    </div>
  );
}
