import { createServerSupabase } from "@/lib/supabase-server";
import { getAdminLanguage, translate } from "@/lib/admin-i18n";
import { Bars, StageBars, transactionStages } from "../Bars";

const tables = [
  ["Transactions", "transactions"],
  ["Organisations", "organizations"],
  ["Enquiries", "public_enquiries"],
  ["Milestones", "milestones"],
  ["Documents", "documents"],
  ["Issues", "issues"],
  ["Evidence", "verifications"],
] as const;

export default async function ReportsPage() {
  const language = await getAdminLanguage();
  const t = (text: string) => translate(language, text);
  const supabase = await createServerSupabase();
  const [counts, stages, milestones, completed] = await Promise.all([
    Promise.all(tables.map(([, table]) => supabase.from(table).select("id", { count: "exact", head: true }))),
    supabase.from("transactions").select("current_stage,stage").is("archived_at", null).limit(1000),
    supabase.from("milestones").select("id", { count: "exact", head: true }),
    supabase.from("milestones").select("id", { count: "exact", head: true }).eq("phase1_status", "completed"),
  ]);
  const recordCounts = tables.map(([label], index) => [label, counts[index].count ?? 0] as const);
  const total = recordCounts.reduce((sum, [, count]) => sum + count, 0);
  const completion = milestones.count ? Math.round(((completed.count ?? 0) / milestones.count) * 100) : 0;

  return (
    <div>
      <header className="page-header"><div><span className="eyebrow">GlobxLink / {t("Management")}</span><h1>{t("Reports")}</h1><p className="page-intro">{t("Summary derived from live records.")}</p></div></header>
      <section className="metric-grid metric-grid-two">
        <article><span>{t("Total records")}</span><strong>{total}</strong></article>
        <article><span>{t("Milestone completion")}</span><strong>{completion}%</strong></article>
      </section>
      <div className="dashboard-grid">
        <section className="panel"><h2>{t("Records by type")}</h2><Bars data={recordCounts} t={t} /></section>
        <section className="panel"><h2>{t("Stage distribution")}</h2><StageBars rows={(stages.data ?? []).map((item) => item.current_stage || item.stage)} stages={transactionStages} t={t} /></section>
      </div>
    </div>
  );
}
