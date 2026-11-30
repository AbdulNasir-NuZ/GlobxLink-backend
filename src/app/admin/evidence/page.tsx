import { createServerSupabase } from "@/lib/supabase-server";
import { getAdminLanguage, translate } from "@/lib/admin-i18n";

export default async function EvidencePage() {
  const language = await getAdminLanguage();
  const t = (text: string) => translate(language, text);
  const supabase = await createServerSupabase();
  const { data: evidence } = await supabase
    .from("verifications")
    .select("id,evidence_type,subject,method,result,evidence_date,limitations,source")
    .order("created_at", { ascending: false });
  return (
    <div>
      <header className="page-header"><div><span className="eyebrow">{t("Evidence record")}</span><h1>{t("Verification & evidence")}</h1></div></header>
      <div className="data-card"><table className="data-table"><thead><tr><th>{t("Evidence type")}</th><th>{t("Subject")}</th><th>{t("Method")}</th><th>{t("Result")}</th><th>{t("Source")}</th><th>{t("Date")}</th><th>{t("Limitations")}</th></tr></thead><tbody>
        {(evidence || []).map((item) => <tr key={item.id}><td><span className="status">{t(item.evidence_type)}</span></td><td><strong>{item.subject}</strong></td><td>{item.method || "-"}</td><td>{item.result || "-"}</td><td>{item.source || "-"}</td><td>{item.evidence_date || "-"}</td><td>{item.limitations || "-"}</td></tr>)}
      </tbody></table></div>
    </div>
  );
}
