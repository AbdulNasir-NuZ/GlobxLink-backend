import { createServerSupabase } from "@/lib/supabase-server";
import { getAdminLanguage, languageLocale, translate } from "@/lib/admin-i18n";

export default async function DocumentsPage() {
  const language = await getAdminLanguage();
  const t = (text: string) => translate(language, text);
  const supabase = await createServerSupabase();
  // Row-level security hides restricted documents from viewers.
  const { data: documents } = await supabase
    .from("documents")
    .select("id,document_name,document_type,version_number,source_party,review_status,is_restricted,uploaded_at,transactions(reference)")
    .order("uploaded_at", { ascending: false })
    .limit(250);

  return (
    <div>
      <header className="page-header"><div><span className="eyebrow">{t("Evidence library")}</span><h1>{t("Documents")}</h1></div></header>
      <div className="data-card"><table className="data-table"><thead><tr><th>{t("Transaction")}</th><th>{t("Name")}</th><th>{t("Category")}</th><th>{t("Source")}</th><th>{t("Review")}</th><th>{t("Access")}</th><th>{t("Recorded")}</th></tr></thead><tbody>
        {(documents || []).map((item) => {
          const transaction = item.transactions as unknown as { reference: string } | null;
          return <tr key={item.id}><td>{transaction?.reference || "-"}</td><td><strong>{item.document_name}</strong> v{item.version_number}</td><td>{t(item.document_type)}</td><td>{item.source_party}</td><td><span className="status">{t(item.review_status)}</span></td><td>{item.is_restricted ? t("Restricted") : t("Standard")}</td><td>{item.uploaded_at ? new Date(item.uploaded_at).toLocaleDateString(languageLocale(language)) : "-"}</td></tr>;
        })}
      </tbody></table></div>
    </div>
  );
}
