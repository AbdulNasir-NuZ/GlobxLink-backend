import { createServerSupabase } from "@/lib/supabase-server";
import { getAdminLanguage, translate } from "@/lib/admin-i18n";

export default async function InspectionsPage() {
  const language = await getAdminLanguage();
  const t = (text: string) => translate(language, text);
  const supabase = await createServerSupabase();
  const { data: inspections } = await supabase
    .from("inspections")
    .select("id,inspection_type,scope,findings,limitations,inspected_at")
    .order("inspected_at", { ascending: false });
  return (
    <div>
      <header className="page-header"><div><span className="eyebrow">{t("Evidence")}</span><h1>{t("Inspections")}</h1></div></header>
      <div className="data-card"><table className="data-table"><thead><tr><th>{t("Type")}</th><th>{t("Scope")}</th><th>{t("Findings")}</th><th>{t("Limitations")}</th><th>{t("Date")}</th></tr></thead><tbody>
        {(inspections || []).map((item) => <tr key={item.id}><td><span className="status">{t(item.inspection_type)}</span></td><td>{item.scope || "-"}</td><td>{item.findings || "-"}</td><td>{item.limitations || "-"}</td><td>{item.inspected_at || "-"}</td></tr>)}
      </tbody></table></div>
    </div>
  );
}
