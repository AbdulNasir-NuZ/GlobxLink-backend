import Link from "next/link";
import { createServerSupabase } from "@/lib/supabase-server";
import { getAdminLanguage, languageLocale, translate } from "@/lib/admin-i18n";
import { StageBars, transactionStages } from "./Bars";

type FollowUp = { id: string; kind: "milestone" | "issue"; title: string; due: string; owner: string | null; reference: string | null };

export default async function AdminHome() {
  const language = await getAdminLanguage();
  const t = (text: string) => translate(language, text);
  const day = (value: string) => new Date(`${value.slice(0, 10)}T12:00:00`).toLocaleDateString(languageLocale(language), { dateStyle: "medium" });
  const supabase = await createServerSupabase();
  const [transactions, enquiries, documents, issues, stages, milestonesDue, issuesDue, recent] = await Promise.all([
    supabase.from("transactions").select("id", { count: "exact", head: true }).in("status", ["active", "on_hold"]).is("archived_at", null),
    supabase.from("public_enquiries").select("id", { count: "exact", head: true }).in("status", ["new", "reviewing", "qualified"]),
    supabase.from("documents").select("id", { count: "exact", head: true }).in("review_status", ["not_reviewed", "under_review"]),
    supabase.from("issues").select("id", { count: "exact", head: true }).not("status", "in", "(resolved,closed)"),
    supabase.from("transactions").select("current_stage,stage").is("archived_at", null).not("status", "in", "(cancelled,closed)").limit(1000),
    supabase.from("milestones")
      .select("id,title,name,due_date,planned_date,responsible_party,responsible_org:organizations(name),transactions(reference)")
      .not("phase1_status", "in", "(completed,cancelled)")
      .not("due_date", "is", null)
      .order("due_date")
      .limit(6),
    supabase.from("issues")
      .select("id,title,due_date,responsible_org:organizations(name),transactions(reference)")
      .not("status", "in", "(resolved,closed)")
      .not("due_date", "is", null)
      .order("due_date")
      .limit(6),
    supabase.from("transactions").select("id,reference,product,current_stage,stage,status").is("archived_at", null).order("created_at", { ascending: false }).limit(5),
  ]);

  const name = (value: unknown) => (value as { name?: string | null; reference?: string | null } | null) ?? null;
  const followUps: FollowUp[] = [
    ...(milestonesDue.data ?? []).map((item) => ({
      id: item.id, kind: "milestone" as const, title: item.title || item.name, due: item.due_date || item.planned_date,
      owner: name(item.responsible_org)?.name || item.responsible_party, reference: name(item.transactions)?.reference ?? null,
    })),
    ...(issuesDue.data ?? []).map((item) => ({
      id: item.id, kind: "issue" as const, title: item.title, due: item.due_date,
      owner: name(item.responsible_org)?.name ?? null, reference: name(item.transactions)?.reference ?? null,
    })),
  ].sort((a, b) => a.due.localeCompare(b.due)).slice(0, 6);

  const metrics = [
    ["Active transactions", transactions.count, "/admin/transactions"],
    ["Open requests", enquiries.count, "/admin/enquiries"],
    ["Outstanding documents", documents.count, "/admin/documents"],
    ["Open issues", issues.count, "/admin/issues"],
  ] as const;

  return (
    <div>
      <header className="page-header">
        <div><span className="eyebrow">GlobxLink / {t("Operations")}</span><h1>{t("Coordination overview")}</h1><p className="page-intro">{t("Live records from Supabase. Totals cover every transaction you can see.")}</p></div>
        <Link className="primary-button" href="/admin/transactions">{t("Create transaction")}</Link>
      </header>
      <section className="metric-grid">
        {metrics.map(([label, count, href]) => <Link className="metric-link" href={href} key={label}><span>{t(label)}</span><strong>{count ?? 0}</strong></Link>)}
      </section>
      <div className="dashboard-grid">
        <section className="panel">
          <h2>{t("Stage distribution")}</h2>
          <StageBars rows={(stages.data ?? []).map((item) => item.current_stage || item.stage)} t={t} stages={transactionStages} />
        </section>
        <section className="panel">
          <h2>{t("Upcoming follow-ups")}</h2>
          {followUps.length ? (
            <ul className="follow-list">
              {followUps.map((item) => (
                <li key={`${item.kind}-${item.id}`}>
                  <span><strong>{item.title}</strong><small>{[item.reference, item.owner].filter(Boolean).join(" · ") || t("Not recorded")}</small></span>
                  <small>{day(item.due)}</small>
                </li>
              ))}
            </ul>
          ) : <p className="muted">{t("No upcoming follow-ups.")}</p>}
        </section>
      </div>
      <div className="section-head"><h2>{t("Recent transactions")}</h2><Link href="/admin/transactions">{t("View all")}</Link></div>
      <div className="data-card">
        <table className="data-table"><thead><tr><th>{t("Reference")}</th><th>{t("Product")}</th><th>{t("Stage")}</th><th>{t("Status")}</th></tr></thead><tbody>
          {(recent.data ?? []).map((item) => (
            <tr key={item.id}><td><Link href={`/admin/transactions/${item.id}`}><strong>{item.reference}</strong></Link></td><td>{item.product || "-"}</td><td>{t(item.current_stage || item.stage)}</td><td><span className="status">{t(item.status)}</span></td></tr>
          ))}
          {!recent.data?.length && <tr><td colSpan={4} className="muted">{t("No transactions yet.")}</td></tr>}
        </tbody></table>
      </div>
    </div>
  );
}
