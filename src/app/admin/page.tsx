import Link from "next/link";
import type { ReactNode } from "react";
import { createServerSupabase } from "@/lib/supabase-server";
import { getAdminLanguage, languageLocale, translate } from "@/lib/admin-i18n";
import { formatDate, isPast } from "@/lib/format";
import { StageBars, transactionStages } from "./Bars";
import { Pill } from "./ui/parts";

type Row = {
  id: string;
  transaction_id: string;
  transaction_reference?: string | null;
  title?: string | null;
  name?: string | null;
};

type FollowUp = {
  id: string;
  kind: "milestone" | "issue";
  title: string | null;
  due: string | null;
  owner: string | null;
  reference: string | null;
};

type WatchItem = {
  key: string;
  label: string;
  count: number | null;
  tone: "bad" | "warn" | "info";
  href: string;
  rows: ReactNode[];
  empty: string;
};

function relationValue(value: unknown, key: string): string | null {
  const row = Array.isArray(value) ? value[0] : value;
  if (!row || typeof row !== "object" || !(key in row)) return null;
  const field = (row as Record<string, unknown>)[key];
  return typeof field === "string" && field ? field : null;
}

export default async function AdminHome() {
  const language = await getAdminLanguage();
  const t = (text: string) => translate(language, text);
  const locale = languageLocale(language);
  const supabase = await createServerSupabase();
  const now = new Date();
  const today = now.toISOString().slice(0, 10);
  const inTwoWeeks = new Date(now.getTime() + 14 * 86400000).toISOString().slice(0, 10);

  const [
    active,
    enquiries,
    documents,
    issues,
    overdue,
    upcoming,
    missing,
    awaiting,
    highIssues,
    stages,
    milestonesDue,
    issuesDue,
    recent,
    events,
  ] = await Promise.all([
    supabase.from("transactions").select("id", { count: "exact", head: true }).in("status", ["active", "on_hold"]).is("archived_at", null),
    supabase.from("public_enquiries").select("id", { count: "exact", head: true }).in("status", ["new", "reviewing", "qualified"]),
    supabase.from("documents").select("id", { count: "exact", head: true }).in("review_status", ["not_reviewed", "under_review"]),
    supabase.from("issues").select("id", { count: "exact", head: true }).not("status", "in", "(resolved,closed)"),
    supabase.from("v_overdue_tasks").select("id,transaction_id,transaction_reference,title,due_on,priority", { count: "exact" }).order("due_on").limit(6),
    supabase.from("v_upcoming_milestones").select("id,transaction_id,transaction_reference,title,name,due_date", { count: "exact" }).gte("due_date", today).lte("due_date", inTwoWeeks).order("due_date").limit(6),
    supabase.from("v_missing_mandatory_documents").select("id,transaction_id,transaction_reference,name,required_document_type", { count: "exact" }).limit(6),
    supabase.from("v_awaiting_external").select("id,transaction_id,kind,title,due_date", { count: "exact" }).order("due_date", { nullsFirst: false }).limit(6),
    supabase.from("v_open_issues").select("id,transaction_id,transaction_reference,title,priority,due_date", { count: "exact" }).in("priority", ["high", "critical"]).order("due_date").limit(6),
    supabase.from("transactions").select("current_stage,stage").is("archived_at", null).not("status", "in", "(cancelled,closed)").limit(2000),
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
    supabase.from("transactions")
      .select("id,reference,title,product,current_stage,stage,status,updated_at,buyer:organizations!transactions_buyer_id_fkey(name,legal_name)")
      .is("archived_at", null)
      .order("updated_at", { ascending: false })
      .limit(6),
    supabase.from("transaction_events")
      .select("id,title,event_date,recorded_at,track,transaction_id,transactions(reference)")
      .order("recorded_at", { ascending: false })
      .limit(6),
  ]);

  const failed = [active, enquiries, documents, issues, overdue, upcoming, missing, awaiting, highIssues, stages, milestonesDue, issuesDue, recent, events]
    .find((result) => result.error);

  const followUps: FollowUp[] = [
    ...(milestonesDue.data ?? []).map((item) => ({
      id: item.id,
      kind: "milestone" as const,
      title: item.title || item.name,
      due: item.due_date || item.planned_date,
      owner: relationValue(item.responsible_org, "name") || item.responsible_party,
      reference: relationValue(item.transactions, "reference"),
    })),
    ...(issuesDue.data ?? []).map((item) => ({
      id: item.id,
      kind: "issue" as const,
      title: item.title,
      due: item.due_date,
      owner: relationValue(item.responsible_org, "name"),
      reference: relationValue(item.transactions, "reference"),
    })),
  ].sort((left, right) => (left.due ?? "").localeCompare(right.due ?? "")).slice(0, 5);

  const metrics = [
    ["Active transactions", active.count, "/admin/transactions", "transactions"],
    ["Open requests", enquiries.count, "/admin/enquiries", "enquiries"],
    ["Outstanding documents", documents.count, "/admin/documents", "documents"],
    ["Open issues", issues.count, "/admin/issues", "issues"],
  ] as const;

  const watch: WatchItem[] = [
    {
      key: "overdue",
      label: t("Overdue tasks"),
      count: overdue.count,
      tone: "bad",
      href: "/admin/tasks?due=overdue",
      empty: t("No overdue tasks."),
      rows: (overdue.data ?? []).map((item) => (
        <Item key={item.id} row={item} title={item.title} meta={`${t(item.priority)} · ${t("due")} ${formatDate(item.due_on, locale)}`} />
      )),
    },
    {
      key: "milestones",
      label: t("Milestones due in 14 days"),
      count: upcoming.count,
      tone: "info",
      href: "/admin/milestones?due=upcoming",
      empty: t("Nothing due in the next two weeks."),
      rows: (upcoming.data ?? []).map((item) => (
        <Item key={item.id} row={item} title={item.title || item.name} meta={formatDate(item.due_date, locale)} />
      )),
    },
    {
      key: "issues",
      label: t("High & critical issues"),
      count: highIssues.count,
      tone: "bad",
      href: "/admin/issues?priority=high_critical",
      empty: t("No high or critical issues open."),
      rows: (highIssues.data ?? []).map((item) => (
        <Item key={item.id} row={item} title={item.title} meta={`${t(item.priority)} · ${formatDate(item.due_date, locale)}`} late={isPast(item.due_date)} />
      )),
    },
    {
      key: "documents",
      label: t("Missing mandatory documents"),
      count: missing.count,
      tone: "warn",
      href: "/admin/checklists?missing=1",
      empty: t("All mandatory documents are in."),
      rows: (missing.data ?? []).map((item) => (
        <Item key={item.id} row={item} title={item.name} meta={t(item.required_document_type)} />
      )),
    },
    {
      key: "awaiting",
      label: t("Awaiting external parties"),
      count: awaiting.count,
      tone: "warn",
      href: "/admin/tasks?status=awaiting_response",
      empty: t("Nothing waiting on others."),
      rows: (awaiting.data ?? []).map((item) => (
        <Item key={`${item.kind}-${item.id}`} row={item} title={item.title} meta={`${t(item.kind)} · ${formatDate(item.due_date, locale)}`} />
      )),
    },
  ];

  return (
    <div>
      <header className="page-header">
        <div>
          <span className="eyebrow">GlobxLink / {t("Operations")}</span>
          <h1>{t("Dashboard")}</h1>
          <p className="page-intro">{t("Manage trade records, responsibilities and follow-up from one workspace.")}</p>
        </div>
        <div className="header-actions">
          <Link className="secondary-button" href="/admin/enquiries?status=new">{t("Review enquiries")}</Link>
          <Link className="primary-button" href="/admin/transactions?new=1#new">{t("New transaction")}</Link>
        </div>
      </header>

      {failed?.error ? <p className="setup-warning">{t("Some operational views could not be loaded")}: {failed.error.message}</p> : null}

      <section className="metric-grid">
        {metrics.map(([label, count, href, icon]) => (
          <Link className="metric-link" href={href} key={label}>
            <span>{t(label)}</span>
            <strong>{count ?? 0}</strong>
            <span aria-hidden="true" className={`metric-icon metric-icon-${icon}`}>
              <svg viewBox="0 0 24 24">
                {icon === "transactions" && <path d="M4 7h15l-3-3M20 7v5M20 17H5l3 3M4 17v-5" />}
                {icon === "enquiries" && <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m4 7 8 6 8-6" /></>}
                {icon === "documents" && <><path d="M6 3h8l5 5v13H6z" /><path d="M14 3v5h5M9 13h7M9 17h7" /></>}
                {icon === "issues" && <><path d="M12 3 2.8 19h18.4L12 3Z" /><path d="M12 9v4M12 16h.01" /></>}
              </svg>
            </span>
          </Link>
        ))}
      </section>

      <div className="dashboard-grid">
        <section className="panel">
          <div className="card-head"><h2>{t("Transactions by stage")}</h2></div>
          <div className="panel-body">
            <StageBars rows={(stages.data ?? []).map((item) => item.current_stage || item.stage)} t={t} stages={transactionStages} />
          </div>
        </section>
        <section className="panel">
          <div className="card-head"><h2>{t("Upcoming follow-up")}</h2></div>
          <div className="panel-body">
            {followUps.length ? (
              <ul className="follow-list">
                {followUps.map((item) => (
                  <li key={`${item.kind}-${item.id}`}>
                    <span><strong>{item.title || "—"}</strong><small>{[item.reference, item.owner].filter(Boolean).join(" · ") || t("Not recorded")}</small></span>
                    <small>{formatDate(item.due, locale)}</small>
                  </li>
                ))}
              </ul>
            ) : <p className="muted">{t("No upcoming follow-ups.")}</p>}
          </div>
        </section>
      </div>

      <div className="watch-grid">
        {watch.map((item) => (
          <section key={item.key} className={`panel watch tone-${item.count ? item.tone : "none"}`}>
            <div className="section-head">
              <h2>{item.label} <span className="count-badge">{item.count ?? 0}</span></h2>
              <Link href={item.href}>{t("View all")}</Link>
            </div>
            {item.rows.length ? <ul className="follow-list">{item.rows}</ul> : <p className="muted">{item.empty}</p>}
          </section>
        ))}
      </div>

      <div className="dashboard-grid">
        <section className="data-card">
          <div className="card-head"><h2>{t("Recent transactions")}</h2><Link href="/admin/transactions">{t("View all")}</Link></div>
          <table className="data-table">
            <thead><tr><th>{t("Reference")}</th><th>{t("Product")}</th><th>{t("Buyer")}</th><th>{t("Stage")}</th><th>{t("Status")}</th></tr></thead>
            <tbody>
              {(recent.data ?? []).map((item) => (
                <tr key={item.id}>
                  <td><Link href={`/admin/transactions/${item.id}`}><strong>{item.reference || "—"}</strong></Link></td>
                  <td>{item.product || "—"}</td>
                  <td>{relationValue(item.buyer, "legal_name") || relationValue(item.buyer, "name") || "—"}</td>
                  <td>{t(item.current_stage || item.stage || "—")}</td>
                  <td><Pill value={item.status} label={t(item.status || "—")} /></td>
                </tr>
              ))}
              {!recent.data?.length && <tr><td colSpan={5} className="muted">{t("No transactions yet.")}</td></tr>}
            </tbody>
          </table>
        </section>
        <section className="panel">
          <div className="section-head"><h2>{t("Latest timeline entries")}</h2><Link href="/admin/timeline">{t("View all")}</Link></div>
          {events.data?.length ? (
            <ul className="follow-list">
              {events.data.map((item) => (
                <li key={item.id}>
                  <span>
                    <Link href={`/admin/transactions/${item.transaction_id}?tab=timeline`}><strong>{item.title}</strong></Link>
                    <small>{relationValue(item.transactions, "reference") || "—"} · {t(item.track)}</small>
                  </span>
                  <small>{formatDate(item.event_date, locale)}</small>
                </li>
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
