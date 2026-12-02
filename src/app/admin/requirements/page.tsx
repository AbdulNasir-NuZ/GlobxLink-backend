import { createServerSupabase } from "@/lib/supabase-server";
import { getAdminLanguage, translate } from "@/lib/admin-i18n";

export default async function RequirementsPage() {
  const language = await getAdminLanguage();
  const t = (text: string) => translate(language, text);
  const supabase = await createServerSupabase();
  const { data: requirements } = await supabase
    .from("requirements")
    .select("id,version,category,description,expected_value,tolerance,unit,source,phase1_status,change_reason,transactions(reference)")
    .order("created_at", { ascending: false })
    .limit(250);
  return (
    <div>
      <header className="page-header"><div><span className="eyebrow">{t("Transaction structure")}</span><h1>{t("Requirements")}</h1></div></header>
      <div className="data-card"><table className="data-table"><thead><tr><th>{t("Transaction")}</th><th>{t("Category")}</th><th>{t("Description")}</th><th>{t("Expected value")}</th><th>{t("Version")}</th><th>{t("Status")}</th><th>{t("Change reason")}</th></tr></thead><tbody>
        {(requirements || []).map((item) => {
          const transaction = item.transactions as unknown as { reference: string } | null;
          const expected = [item.expected_value, item.unit].filter(Boolean).join(" ");
          return <tr key={item.id}><td>{transaction?.reference || "-"}</td><td>{t(item.category)}</td><td><strong>{item.description}</strong><br />{item.source}</td><td>{expected || "-"}{item.tolerance ? ` (±${item.tolerance})` : ""}</td><td>v{item.version}</td><td><span className="status">{t(item.phase1_status)}</span></td><td>{item.change_reason || "-"}</td></tr>;
        })}
      </tbody></table></div>
    </div>
  );
}
