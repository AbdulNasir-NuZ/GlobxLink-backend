import { createServerSupabase } from "@/lib/supabase-server";
import { getAdminLanguage, translate } from "@/lib/admin-i18n";

export default async function DocumentsPage() {
  const language = await getAdminLanguage();
  const t = (text: string) => translate(language, text);
  const supabase = await createServerSupabase();
  const { data: documents } = await supabase
    .from("documents")
    .select("id,name,category,source_party,review_status,restricted,created_at")
    .order("created_at", { ascending: false });

  return (
    <div>
      <header className="page-header"><div><span className="eyebrow">{t("Evidence library")}</span><h1>{t("Documents")}</h1></div></header>
      <div className="data-card"><table className="data-table"><thead><tr><th>{t("Name")}</th><th>{t("Category")}</th><th>{t("Source")}</th><th>{t("Review")}</th><th>{t("Access")}</th></tr></thead><tbody>
        {(documents || []).map((item) => <tr key={item.id}><td><strong>{item.name}</strong></td><td>{item.category || "-"}</td><td>{item.source_party || "-"}</td><td><span className="status">{t(item.review_status)}</span></td><td>{item.restricted ? t("Restricted") : t("Standard")}</td></tr>)}
      </tbody></table></div>
    </div>
  );
}
