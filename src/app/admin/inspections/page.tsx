import { createServerSupabase } from "@/lib/supabase-server";
import { getAdminLanguage, translate } from "@/lib/admin-i18n";

export default async function InspectionsPage() {
  const language = await getAdminLanguage();
  const t = (text: string) => translate(language, text);
  const supabase = await createServerSupabase();
  const { data: inspections } = await supabase
    .from("inspections")
    .select("id,phase1_type,inspection_scope,outcome,findings,limitations,scheduled_date,inspected_at,transactions(reference)")
    .order("scheduled_date", { ascending: false, nullsFirst: false })
    .limit(250);
  return (
    <div>
      <header className="page-header"><div><span className="eyebrow">{t("Evidence")}</span><h1>{t("Inspections")}</h1></div></header>
      <div className="data-card"><table className="data-table"><thead><tr><th>{t("Transaction")}</th><th>{t("Type")}</th><th>{t("Scope")}</th><th>{t("Outcome")}</th><th>{t("Findings")}</th><th>{t("Limitations")}</th><th>{t("Date")}</th></tr></thead><tbody>
        {(inspections || []).map((item) => {
          const transaction = item.transactions as unknown as { reference: string } | null;
          return <tr key={item.id}><td>{transaction?.reference || "-"}</td><td><span className="status">{t(item.phase1_type)}</span></td><td>{item.inspection_scope}</td><td>{item.outcome ? t(item.outcome) : "-"}</td><td>{item.findings || "-"}</td><td>{item.limitations || "-"}</td><td>{item.scheduled_date || item.inspected_at || "-"}</td></tr>;
        })}
      </tbody></table></div>
    </div>
  );
}
