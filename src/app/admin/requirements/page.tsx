import { createServerSupabase } from "@/lib/supabase-server";
import { getAdminLanguage, translate } from "@/lib/admin-i18n";

export default async function RequirementsPage() {
  const language = await getAdminLanguage();
  const t = (text: string) => translate(language, text);
  const supabase = await createServerSupabase();
  const { data: requirements } = await supabase
    .from("requirements")
    .select("id,version,product,quantity,quality,packaging,labelling,documentation,delivery,change_reason,created_at")
    .order("created_at", { ascending: false });
  return (
    <div>
      <header className="page-header"><div><span className="eyebrow">{t("Transaction structure")}</span><h1>{t("Requirements")}</h1></div></header>
      <div className="data-card"><table className="data-table"><thead><tr><th>{t("Version")}</th><th>{t("Product")}</th><th>{t("Quantity")}</th><th>{t("Quality")}</th><th>{t("Packaging")}</th><th>{t("Delivery")}</th><th>{t("Change reason")}</th></tr></thead><tbody>
        {(requirements || []).map((item) => <tr key={item.id}><td>v{item.version}</td><td>{item.product || "-"}</td><td>{item.quantity || "-"}</td><td>{item.quality || "-"}</td><td>{item.packaging || "-"}</td><td>{item.delivery || "-"}</td><td>{item.change_reason || "-"}</td></tr>)}
      </tbody></table></div>
    </div>
  );
}
