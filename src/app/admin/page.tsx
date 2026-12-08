import Link from "next/link";
import type { ReactNode } from "react";
import { createServerSupabase } from "@/lib/supabase-server";
import { getAdminLanguage, languageLocale, translate } from "@/lib/admin-i18n";
import { formatDate, isPast } from "@/lib/format";
import { StageBars, transactionStages } from "./Bars";
import { Pill } from "./ui/parts";

type Row = { id: string; transaction_id: string; transaction_reference?: string | null; title?: string | null; name?: string | null };

export default async function AdminHome() {
  const language = await getAdminLanguage();
  const t = (text: string) => translate(language, text);
  const locale = languageLocale(language);
  const supabase = await createServerSupabase();
  const now = new Date();
  const today = now.toISOString().slice(0, 10);
  const inTwoWeeks = new Date(now.getTime() + 14 * 86400000).toISOString().slice(0, 10);

  const [active, newEnquiries, overdue, upcoming, missing, awaiting, highIssues, stages, recent, events] = await Promise.all([
    supabase.from("transactions").select("id", { count: "exact", head: true }).in("status", ["active", "on_hold"]).is("archived_at", null),
    supabase.from("public_enquiries").select("id", { count: "exact", head: true }).eq("status", "new"),
    supabase.from("v_overdue_tasks").select("id,transaction_id,transaction_reference,title,due_on,priority", { count: "exact" }).order("due_on").limit(6),
    supabase.from("v_upcoming_milestones").select("id,transaction_id,transaction_reference,title,name,due_date", { count: "exact" }).gte("due_date", today).lte("due_date", inTwoWeeks).order("due_date").limit(6),
    supabase.from("v_missing_mandatory_documents").select("id,transaction_id,transaction_reference,name,required_document_type", { count: "exact" }).limit(6),
    supabase.from("v_awaiting_external").select("id,transaction_id,kind,title,due_date", { count: "exact" }).order("due_date", { nullsFirst: false }).limit(6),
    supabase.from("v_open_issues").select("id,transaction_id,transaction_reference,title,priority,due_date", { count: "exact" }).in("priority", ["high", "critical"]).order("due_date").limit(6),
    supabase.from("transactions").select("current_stage,stage").is("archived_at", null).not("status", "in", "(cancelled,closed)").limit(2000),
    supabase.from("transactions").select("id,reference,title,product,current_stage,stage,status,updated_at").is("archived_at", null).order("updated_at", { ascending: false }).limit(6),
    supabase.from("transaction_events").select("id,title,event_date,recorded_at,track,transaction_id,transactions(reference)").order("recorded_at", { ascending: false }).limit(6),
  ]);

  const failed = [overdue, upcoming, missing, awaiting, highIssues].find((result) => result.error);
  const references = new Map<string, string>();
  for (const item of recent.data ?? []) references.set(item.id, item.reference);

  const watch: Array<{ key: string; label: string; count: number | null; tone: "bad" | "warn" | "info"; href: string; rows: ReactNode[]; empty: string }> = [
    {
      key: "overdue", label: t("Overdue tasks"), count: overdue.count, tone: "bad", href: "/admin/tasks?due=overdue", empty: t("No overdue tasks."),
      rows: (overdue.data ?? []).map((item) => <Item key={item.id} row={item} title={item.title} meta={`${t(item.priority)} · ${t("due")} ${formatDate(item.due_on, locale)}`} />),
    },
    {
      key: "milestones", label: t("Milestones due in 14 days"), count: upcoming.count, tone: "info", href: "/admin/milestones?due=upcoming", empty: t("Nothing due in the next two weeks."),
      rows: (upcoming.data ?? []).map((item) => <Item key={item.id} row={item} title={item.title || item.name} meta={formatDate(item.due_date, locale)} />),
    },
    {
      key: "issues", label: t("High & critical issues"), count: highIssues.count, tone: "bad", href: "/admin/issues?priority=high_critical", empty: t("No high or critical issues open."),
      rows: (highIssues.data ?? []).map((item) => <Item key={item.id} row={item} title={item.title} meta={`${t(item.priority)} · ${formatDate(item.due_date, locale)}`} late={isPast(item.due_date)} />),
    },
    {
      key: "documents", label: t("Missing mandatory documents"), count: missing.count, tone: "warn", href: "/admin/checklists?missing=1", empty: t("All mandatory documents are in."),
      rows: (missing.data ?? []).map((item) => <Item key={item.id} row={item} title={item.name} meta={t(item.required_document_type)} />),
    },
    {
      key: "awaiting", label: t("Awaiting external parties"), count: awaiting.count, tone: "warn", href: "/admin/tasks?status=awaiting_response", empty: t("Nothing waiting on others."),
      rows: (awaiting.data ?? []).map((item) => <Item key={`${item.kind}-${item.id}`} row={item} title={item.title} meta={`${t(item.kind)} · ${formatDate(item.due_date, locale)}`} />),
    },
  ];

  return (
    <div>
      <header className="page-header">
        <div><span className="eyebrow">GlobxLink / {t("Operations")}</span><h1>{t("Operations home")}</h1><p className="page-intro">{t("What needs attention today, across every transaction. Each count opens the records behind it.")}</p></div>
        <div className="header-actions"><Link className="secondary-button" href="/admin/enquiries?status=new">{t("Review enquiries")}</Link><Link className="primary-button" href="/admin/transactions?new=1#new">{t("New transaction")}</Link></div>
      </header>
      {failed?.error ? <p className="setup-warning">{t("Some operational views could not be loaded")}: {failed.error.message}</p> : null}
      <section className="metric-grid">
        <Link className="metric-link" href="/admin/transactions?status=active"><span>{t("Active transactions")}</span><strong>{active.count ?? 0}</strong></Link>
        <Link className="metric-link" href="/admin/enquiries?status=new"><span>{t("New enquiries")}</span><strong>{newEnquiries.count ?? 0}</strong></Link>
        <Link className={`metric-link ${overdue.count ? "alert" : ""}`} href="/admin/tasks?due=overdue"><span>{t("Overdue tasks")}</span><strong>{overdue.count ?? 0}</strong></Link>
        <Link className={`metric-link ${highIssues.count ? "alert" : ""}`} href="/admin/issues?priority=high_critical"><span>{t("High & critical issues")}</span><strong>{highIssues.count ?? 0}</strong></Link>
      </section>

      <div className="watch-grid">
        {watch.map((item) => (
          <section key={item.key} className={`panel watch tone-${item.count ? item.tone : "none"}`}>
            <div className="section-head"><h2>{item.label} <span className="count-badge">{item.count ?? 0}</span></h2><Link href={item.href}>{t("View all")}</Link></div>
            {item.rows.length ? <ul className="follow-list">{item.rows}</ul> : <p className="muted">{item.empty}</p>}
          </section>
        ))}
        <section className="panel watch">
          <h2>{t("Stage distribution")}</h2>
          <StageBars rows={(stages.data ?? []).map((item) => item.current_stage || item.stage)} t={t} stages={transactionStages} />
        </section>
      </div>

      <div className="dashboard-grid">
        <section className="panel">
          <div className="section-head"><h2>{t("Recently updated transactions")}</h2><Link href="/admin/transactions">{t("View all")}</Link></div>
          {recent.data?.length ? (
            <ul className="follow-list">
              {recent.data.map((item) => (
                <li key={item.id}><span><Link className="ref-link" href={`/admin/transactions/${item.id}`}>{item.reference}</Link><small>{item.title || item.product} · {t(item.current_stage || item.stage)}</small></span>
                  <span className="end"><Pill value={item.status} label={t(item.status)} /><small>{formatDate(item.updated_at, locale)}</small></span></li>
              ))}
            </ul>
          ) : <p className="muted">{t("No transactions yet.")} <Link href="/admin/transactions?new=1#new">{t("Create the first one")}</Link></p>}
        </section>
        <section className="panel">
          <div className="section-head"><h2>{t("Latest timeline entries")}</h2><Link href="/admin/timeline">{t("View all")}</Link></div>
          {events.data?.length ? (
            <ul className="follow-list">
              {events.data.map((item) => (
                <li key={item.id}><span><Link href={`/admin/transactions/${item.transaction_id}?tab=timeline`}><strong>{item.title}</strong></Link><small>{(item.transactions as { reference?: string } | null)?.reference} · {t(item.track)}</small></span><small>{formatDate(item.event_date, locale)}</small></li>
              ))}
            </ul>
          ) : <p className="muted">{t("No timeline entries yet.")}</p>}
        </section>
      </div>
    </div>
  );
}

function Item({ row, title, meta, late }: { row: Row; title: string | null | undefined; meta: string; late?: boolean }) {
  return (
    <li>
      <span><Link href={`/admin/transactions/${row.transaction_id}`}><strong>{title || "—"}</strong></Link><small>{row.transaction_reference ?? ""}</small></span>
      <small className={late ? "overdue" : undefined}>{meta}</small>
    </li>
  );
}
