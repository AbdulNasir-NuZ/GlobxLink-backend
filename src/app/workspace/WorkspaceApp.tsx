"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import AdminLanguagePicker from "../admin/AdminLanguagePicker";
import ThemeToggle, { type AdminTheme } from "../admin/ThemeToggle";
import BrandLogo from "../BrandLogo";
import type { AdminLanguage } from "@/lib/admin-languages";
import type {
  WorkspaceDocument,
  WorkspaceEnquiry,
  WorkspaceIssue,
  WorkspaceMilestone,
  WorkspaceOrganization,
  WorkspacePayload,
  WorkspaceTransaction,
} from "./workspace-data";
import { translateWorkspace } from "./workspace-i18n";

type WorkspaceView =
  | "overview"
  | "transactions"
  | "record"
  | "providers"
  | "requests"
  | "flow"
  | "milestones"
  | "documents"
  | "issues"
  | "changes"
  | "evidence"
  | "corridors"
  | "fees"
  | "reports"
  | "help";

type DbStatus = { state: "connected" | "setup" | "down"; label: string; detail: string };
type NavItem = { id: WorkspaceView; label: string; icon: string };
type NavGroup = { label: string; items: NavItem[] };

const navigation: NavGroup[] = [
  {
    label: "WORKSPACE",
    items: [
      { id: "overview", label: "Overview", icon: "grid" },
      { id: "transactions", label: "Transactions", icon: "layers" },
      { id: "providers", label: "Provider network", icon: "building" },
      { id: "requests", label: "Requests", icon: "clipboard" },
    ],
  },
  {
    label: "COORDINATION",
    items: [
      { id: "flow", label: "Coordination flow", icon: "link" },
      { id: "milestones", label: "Milestones", icon: "flag" },
      { id: "documents", label: "Documents", icon: "file" },
      { id: "issues", label: "Issues & actions", icon: "alert" },
      { id: "changes", label: "When Something Changes", icon: "clock" },
    ],
  },
  {
    label: "REFERENCE",
    items: [
      { id: "evidence", label: "Evidence & checks", icon: "shield" },
      { id: "corridors", label: "Trade corridors & sectors", icon: "globe" },
      { id: "fees", label: "How Our Fees Work", icon: "receipt" },
      { id: "reports", label: "Reports", icon: "chart" },
      { id: "help", label: "Help & scope", icon: "help" },
    ],
  },
];

const stageDescriptions = [
  "Review available information and evidence.",
  "Clarify what has been agreed.",
  "Keep progress and outstanding requirements visible.",
  "Turn updates and discrepancies into actions.",
];
const stages = ["Verify", "Structure", "Track", "Coordinate"];
const languageLocales: Record<AdminLanguage, string> = { en: "en", ar: "ar", tr: "tr-TR", fr: "fr-FR" };

const iconContent: Record<string, ReactNode> = {
  grid: <><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></>,
  layers: <><path d="m12 3 9 5-9 5-9-5 9-5Z" /><path d="m3 12 9 5 9-5M3 16l9 5 9-5" /></>,
  building: <><rect x="4" y="3" width="16" height="18" rx="2" /><path d="M9 21v-4h6v4M8 7h1m6 0h1M8 11h1m6 0h1" /></>,
  clipboard: <><rect x="5" y="4" width="14" height="17" rx="2" /><path d="M9 4.5V3h6v1.5M8 9h8m-8 4h8m-8 4h5" /></>,
  link: <><path d="M10 13a5 5 0 0 0 7.1 0l2-2a5 5 0 0 0-7.1-7.1l-1.1 1.1" /><path d="M14 11a5 5 0 0 0-7.1 0l-2 2a5 5 0 0 0 7.1 7.1l1.1-1.1" /></>,
  flag: <><path d="M5 21V4m0 1h14l-3 5 3 5H5" /></>,
  file: <><path d="M6 3h8l5 5v13H6z" /><path d="M14 3v6h5M9 13h7m-7 4h7" /></>,
  alert: <><path d="m12 3 9 17H3L12 3Z" /><path d="M12 9v5m0 3h.01" /></>,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  shield: <><path d="M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z" /><path d="m9 12 2 2 4-4" /></>,
  globe: <><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" /></>,
  receipt: <><path d="M5 3v18l3-2 4 2 4-2 3 2V3H5Z" /><path d="M9 8h6m-6 4h6m-6 4h4" /></>,
  chart: <><path d="M4 20V10m5 10V4m5 16v-7m5 7V7" /></>,
  help: <><circle cx="12" cy="12" r="9" /><path d="M9.6 9a2.5 2.5 0 1 1 4.3 1.8c-1.2 1.2-1.9 1.4-1.9 3m0 3h.01" /></>,
  info: <><circle cx="12" cy="12" r="9" /><path d="M12 11v5m0-8h.01" /></>,
  arrow: <><path d="M5 12h14m-6-6 6 6-6 6" /></>,
  home: <><path d="m3 10 9-7 9 7" /><path d="M5 9v12h14V9M9 21v-7h6v7" /></>,
  power: <><path d="M12 2v10" /><path d="M5.6 5.6a8.5 8.5 0 1 0 12.8 0" /></>,
};

function Icon({ name, className }: { name: string; className?: string }) {
  return (
    <svg aria-hidden="true" className={["workspace-icon", className].filter(Boolean).join(" ")} viewBox="0 0 24 24">
      {iconContent[name] ?? iconContent.file}
    </svg>
  );
}

function statusName(value: string | null | undefined) {
  if (!value) return "Pending";
  const normalized = value.replaceAll("_", " ").replaceAll("-", " ").trim();
  return normalized.replace(/\b\w/g, (letter) => letter.toLocaleUpperCase("en"));
}

function dateLabel(value: string | null | undefined, language: AdminLanguage) {
  if (!value) return "—";
  const date = new Date(`${value.slice(0, 10)}T12:00:00`);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat(languageLocales[language], { dateStyle: "medium" }).format(date);
}

function transactionName(item: WorkspaceTransaction) {
  return item.product || item.product_name || item.title || item.reference || "Transaction";
}

function partyName(item: WorkspaceOrganization | undefined) {
  return item ? [item.name, item.country].filter(Boolean).join(" · ") : "Not recorded";
}

function StatusPill({ value, t }: { value: string | null | undefined; t: (value: string) => string }) {
  const label = statusName(value);
  return <span className={`workspace-status status-${label.toLowerCase().replaceAll(" ", "-")}`}>{t(label)}</span>;
}

function Card({
  title,
  icon,
  action,
  children,
  className,
}: {
  title: string;
  icon: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={["workspace-card", className].filter(Boolean).join(" ")}>
      <header className="workspace-card-head">
        <h2><Icon name={icon} />{title}</h2>
        {action}
      </header>
      <div className="workspace-card-body">{children}</div>
    </section>
  );
}

function EmptyState({ children }: { children: ReactNode }) {
  return <p className="workspace-empty">{children}</p>;
}

function DataTable({
  headers,
  rows,
  empty,
}: {
  headers: string[];
  rows: Array<{ key: string; cells: ReactNode[] }>;
  empty: string;
}) {
  if (!rows.length) return <EmptyState>{empty}</EmptyState>;
  return (
    <div className="workspace-table-wrap">
      <table className="workspace-table">
        <thead><tr>{headers.map((header) => <th key={header}>{header}</th>)}</tr></thead>
        <tbody>
          {rows.map((row) => <tr key={row.key}>{row.cells.map((cell, index) => <td key={`${row.key}-${index}`}>{cell}</td>)}</tr>)}
        </tbody>
      </table>
    </div>
  );
}

export default function WorkspaceApp({
  payload,
  dbStatus,
  language,
  initialTheme,
  problem,
  publicView,
  signOutAction,
}: {
  payload: WorkspacePayload;
  dbStatus: DbStatus;
  language: AdminLanguage;
  initialTheme: AdminTheme;
  problem?: string;
  publicView: boolean;
  signOutAction?: () => Promise<void>;
}) {
  const t = (text: string) => translateWorkspace(language, text);
  const [view, setView] = useState<WorkspaceView>("overview");
  const [stageHash, setStageHash] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const syncHash = () => {
      const [candidate, stage] = window.location.hash.slice(1).split("/");
      const valid = navigation.flatMap((group) => group.items.map((item) => item.id));
      const next = candidate === "record" ? "record" : valid.includes(candidate as WorkspaceView) ? candidate as WorkspaceView : "overview";
      setView(next);
      setStageHash(stage ?? "");
      setMenuOpen(false);
    };
    syncHash();
    window.addEventListener("hashchange", syncHash);
    return () => window.removeEventListener("hashchange", syncHash);
  }, []);

  useEffect(() => {
    if (view !== "flow" || !stageHash) return;
    requestAnimationFrame(() => document.getElementById(`stage-${stageHash}`)?.scrollIntoView({ block: "nearest", behavior: "smooth" }));
  }, [stageHash, view]);

  useEffect(() => {
    if (!menuOpen) return;
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setMenuOpen(false);
      document.querySelector<HTMLButtonElement>(".workspace-menu-toggle")?.focus();
    }

    document.addEventListener("keydown", closeOnEscape);
    return () => document.removeEventListener("keydown", closeOnEscape);
  }, [menuOpen]);

  const organizations = useMemo(() => new Map(payload.organizations.map((item) => [item.id, item])), [payload.organizations]);
  const selected = payload.transactions[0];
  const buyer = selected?.buyer_id ? organizations.get(selected.buyer_id) : undefined;
  const supplier = selected?.supplier_id ? organizations.get(selected.supplier_id) : undefined;
  const completeMilestones = payload.milestones.filter((item) => ["complete", "completed"].includes(String(item.phase1_status || item.status).toLowerCase())).length;
  const receivedDocuments = payload.documents.filter((item) => ["received", "accepted_for_record", "accepted for record"].includes(String(item.review_status).toLowerCase()));
  const openIssues = payload.issues.filter((item) => !["resolved", "closed"].includes(String(item.status).toLowerCase()));
  const isAdmin = payload.account.role === "admin";
  const publicSummary = payload.publicSummary ?? { transactions: payload.transactions.length, organizations: payload.organizations.length };
  const emptyRecordMessage = (otherwise: string) => t(publicView ? "Detailed records are hidden in the public view." : otherwise);

  const changeLink = (href: string, label: string, icon = "arrow") => (
    <Link className="workspace-link" href={href}>{label}<Icon name={icon} /></Link>
  );
  const sectionLink = (target: WorkspaceView, label: string, icon = "layers") => (
    <a className="workspace-outline-link" href={`#${target}`} onClick={() => setMenuOpen(false)}>{label}<Icon name={icon} /></a>
  );
  const recordUrl = (transaction: WorkspaceTransaction) => `/workspace?transaction=${encodeURIComponent(transaction.id)}#record`;
  const pageHeading = (label: string, title: string, description: string, action?: ReactNode) => (
    <div className="workspace-heading">
      <div>
        <div className="workspace-eyebrow">{t(label)}</div>
        <h1>{t(title)}</h1>
        <p>{t(description)}</p>
      </div>
      {action}
    </div>
  );
  const transactionCard = (transaction?: WorkspaceTransaction) => {
    if (!transaction) {
      return (
        <section className="workspace-card workspace-transaction-card">
          <div className="workspace-card-body">
            <h2>{t(publicView ? "Public workspace summary" : "No transactions yet.")}</h2>
            <p>{t(publicView ? "Transaction-level information is hidden in the public view." : "No transaction is selected.")}</p>
            {isAdmin && changeLink("/admin/transactions", t("Open administration"))}
          </div>
        </section>
      );
    }
    const transactionBuyer = transaction.buyer_id ? organizations.get(transaction.buyer_id) : undefined;
    const transactionSupplier = transaction.supplier_id ? organizations.get(transaction.supplier_id) : undefined;
    const corridor = transaction.corridor || [transaction.origin_country, transaction.destination_country].filter(Boolean).join(" → ") || "Not recorded";
    return (
      <section className="workspace-card workspace-transaction-card">
        <div className="workspace-transaction-top">
          <div className="workspace-transaction-mark"><Icon name="layers" /></div>
          <div className="workspace-transaction-title">
            <span className="workspace-reference">{transaction.reference || t("Transaction")}</span>
            <h2>{transactionName(transaction)}</h2>
            <p>{transaction.sector || t("Trade coordination")}</p>
          </div>
          <div className="workspace-transaction-state">
            <StatusPill value={transaction.status || transaction.current_stage || transaction.stage} t={t} />
            <div className="workspace-dates">
              <span><small>{t("Start date")}</small><strong>{dateLabel(transaction.start_date || transaction.created_at, language)}</strong></span>
              <span><small>{t("Target delivery")}</small><strong>{dateLabel(transaction.target_completion_date, language)}</strong></span>
            </div>
            <Link className="workspace-link" href={recordUrl(transaction)}>{t("Open record")}<Icon name="arrow" /></Link>
          </div>
        </div>
        <dl className="workspace-transaction-meta">
          <div><dt>{t("Buyer")}</dt><dd>{partyName(transactionBuyer)}</dd></div>
          <div><dt>{t("Supplier")}</dt><dd>{partyName(transactionSupplier)}</dd></div>
          <div><dt>{t("Trade corridor")}</dt><dd dir="auto">{corridor}</dd></div>
          <div><dt>{t("Current coordination stage")}</dt><dd>{t(statusName(transaction.current_stage || transaction.stage))}</dd></div>
        </dl>
      </section>
    );
  };
  const stageCards = (compact: boolean) => {
    const currentStage = String(selected?.current_stage || selected?.stage || "").toLowerCase();
    const currentIndex = stages.findIndex((name) => currentStage.includes(name.toLowerCase()));
    return (
      <div className={compact ? "workspace-stages" : "workspace-stages workspace-stages-detailed"}>
        {stages.map((name, index) => {
          const state = !selected ? "Not recorded" : currentIndex < 0 ? "Pending" : index < currentIndex ? "Complete" : index === currentIndex ? "In Progress" : "Pending";
          return (
            <a className={`workspace-stage${index === currentIndex ? " is-current" : ""}`} href={`#flow/${name.toLowerCase()}`} id={`stage-${name.toLowerCase()}`} key={name}>
              <div className="workspace-stage-title">
                <span className="workspace-stage-icon"><Icon name={["shield", "clipboard", "chart", "link"][index]} /></span>
                <span><small>{t("Stage")} 0{index + 1}</small><strong>{t(name)}</strong></span>
              </div>
              <p>{t(stageDescriptions[index])}</p>
              <StatusPill value={state} t={t} />
            </a>
          );
        })}
      </div>
    );
  };
  const milestoneRows = (items: WorkspaceMilestone[]) => items.map((item) => ({
    key: item.id,
    cells: [
      <strong key={`${item.id}-title`}>{item.title || item.name || t("Milestone")}</strong>,
      dateLabel(item.planned_date || item.due_date, language),
      <StatusPill key={`${item.id}-status`} value={item.phase1_status || item.status} t={t} />,
      item.responsible_party || t("Not assigned"),
    ],
  }));
  const documentRows = (items: WorkspaceDocument[]) => items.map((item) => ({
    key: item.id,
    cells: [
      <strong key={`${item.id}-name`}>{item.document_name || item.name || t("Document")}</strong>,
      <StatusPill key={`${item.id}-status`} value={item.review_status} t={t} />,
      dateLabel(item.created_at, language),
      item.source_party || t("Not recorded"),
    ],
  }));
  const issueRows = (items: WorkspaceIssue[]) => items.map((item) => ({
    key: item.id,
    cells: [
      <strong key={`${item.id}-title`}>{item.title}</strong>,
      item.responsible_org_id ? organizations.get(item.responsible_org_id)?.name || t("Not assigned") : t("Not assigned"),
      item.next_action || t("Not recorded"),
      dateLabel(item.due_date || item.deadline, language),
      <StatusPill key={`${item.id}-status`} value={item.status} t={t} />,
    ],
  }));
  const transactionRows = payload.transactions.map((item) => {
    const itemBuyer = item.buyer_id ? organizations.get(item.buyer_id) : undefined;
    const itemSupplier = item.supplier_id ? organizations.get(item.supplier_id) : undefined;
    return {
      key: item.id,
      cells: [
        <><strong key={`${item.id}-reference`}>{item.reference || t("Transaction")}</strong><span className="workspace-cell-subtitle">{transactionName(item)}</span></>,
        <><span key={`${item.id}-buyer`}>{partyName(itemBuyer)}</span><span className="workspace-cell-subtitle">{partyName(itemSupplier)}</span></>,
        item.corridor || [item.origin_country, item.destination_country].filter(Boolean).join(" → ") || t("Not recorded"),
        <StatusPill key={`${item.id}-stage`} value={item.current_stage || item.stage} t={t} />,
        <Link className="workspace-link" href={recordUrl(item)} key={`${item.id}-open`}>{t("Open record")}<Icon name="arrow" /></Link>,
      ],
    };
  });
  const enquiryRows = payload.enquiries.map((item: WorkspaceEnquiry) => ({
    key: item.id,
    cells: [
      <><strong key={`${item.id}-id`}>{item.id.slice(0, 8)}</strong><span className="workspace-cell-subtitle">{dateLabel(item.created_at, language)}</span></>,
      statusName(item.type),
      item.company || item.name || t("Not recorded"),
      item.product || t("Not recorded"),
      <StatusPill key={`${item.id}-status`} value={item.status} t={t} />,
    ],
  }));
  const requirement = payload.requirements[0];
  const requirementValues = requirement
    ? [
      ["Product specifications", requirement.product || requirement.product_description],
      ["Quantity", requirement.quantity],
      ["Quality", requirement.quality],
      ["Packaging", requirement.packaging],
      ["Labelling", requirement.labelling],
      ["Required documents", requirement.documentation],
      ["Delivery", requirement.delivery],
    ].filter((entry): entry is [string, string] => typeof entry[1] === "string" && entry[1].length > 0)
    : [];
  const requirementContent = requirementValues.length
    ? <dl className="workspace-requirements">{requirementValues.map(([label, value]) => <div key={label}><dt>{t(label)}</dt><dd>{value}</dd></div>)}</dl>
    : <EmptyState>{emptyRecordMessage("No requirements recorded for this transaction.")}</EmptyState>;
  const selectedTransactionCard = selected ? transactionCard(selected) : transactionCard();

  const viewHeadings: Record<WorkspaceView, { label: string; title: string; description: string }> = {
    overview: { label: "Workspace / 01", title: "Coordination overview", description: "One transaction. A clear operational picture." },
    transactions: { label: "Workspace / 02", title: "Transactions", description: "Live register of scoped coordination engagements." },
    record: { label: `Transactions / ${selected?.reference || "Record"}`, title: "Transaction record", description: "One transaction with its current database-backed coordination details." },
    providers: { label: "Workspace / 03", title: "Provider network", description: "Organizations and counterparties currently recorded in the workspace." },
    requests: { label: "Workspace / 04", title: "Requests", description: "Live enquiries and service requests received by the workspace." },
    flow: { label: "Coordination / Method", title: "See How Trade Coordination Works", description: "Four connected stages. Progress and the selected record are read from Supabase." },
    milestones: { label: "Coordination / 01", title: "Milestones", description: "Agreed milestone monitoring and progress follow-up." },
    documents: { label: "Coordination / 02", title: "Documents", description: "Evidence and documents recorded for the selected engagement." },
    issues: { label: "Coordination / 03", title: "Issues & actions", description: "Documenting discrepancies and coordinating follow-up." },
    changes: { label: "Coordination / 03", title: "When Something Changes", description: "A structured way to manage changes, delays and other issues during a transaction." },
    evidence: { label: "Reference / Evidence", title: "What We Check and How We Check It", description: "A layered, evidence-based approach to understand providers, products and transaction readiness." },
    corridors: { label: "Reference / Guidance", title: "Trade corridors & sectors", description: "Current commercial focus and future expansion." },
    fees: { label: "Reference / Fees", title: "How Our Fees Work", description: "Every engagement is scoped before work begins." },
    reports: { label: "Reference / Reporting", title: "Coordination summary", description: "A live summary derived from workspace records." },
    help: { label: "Reference / Guidance", title: "Help & scope", description: "How to use this workspace and interpret the records displayed." },
  };
  const heading = viewHeadings[view];

  let content: ReactNode;
  switch (view) {
    case "overview":
      content = (
        <>
          {publicView ? (
            <div className="workspace-stats">
              <article><span>{t("Transactions")}</span><strong>{publicSummary.transactions}</strong><small>{t("Aggregate total")}</small></article>
              <article><span>{t("Organizations")}</span><strong>{publicSummary.organizations}</strong><small>{t("Aggregate total")}</small></article>
              <article><span>{t("Requests")}</span><strong>{t("Private")}</strong><small>{t("Details are not public")}</small></article>
              <article><span>{t("Operational records")}</span><strong>{t("Private")}</strong><small>{t("Details are not public")}</small></article>
            </div>
          ) : (
            <div className="workspace-stats">
              <article><span>{t("Transactions")}</span><strong>{payload.transactions.length}</strong><small>{t("Total records")}</small></article>
              <article><span>{t("Milestones complete")}</span><strong>{completeMilestones} / {payload.milestones.length}</strong><small>{t("Recorded for selected transaction")}</small></article>
              <article><span>{t("Documents received")}</span><strong>{receivedDocuments.length} / {payload.documents.length}</strong><small>{t("Recorded for selected transaction")}</small></article>
              <article><span>{t("Open issues")}</span><strong>{openIssues.length}</strong><small>{t("Require follow-up")}</small></article>
            </div>
          )}
          {selectedTransactionCard}
          <div className="workspace-section-heading">
            <div><h2>{t("Coordination stages")}</h2><p>{t("One transaction. Four connected stages.")}</p></div>
            {sectionLink("flow", t("Explore workflow"))}
          </div>
          {stageCards(true)}
          <div className="workspace-content-grid">
            <div className="workspace-stack">
              <Card title={t("Milestone progress")} icon="flag" action={sectionLink("milestones", t("View all"))}>
                <DataTable headers={[t("Milestone"), t("Planned date"), t("Status"), t("Responsible party")]} rows={milestoneRows(payload.milestones.slice(0, 5))} empty={emptyRecordMessage("No milestones recorded for this transaction.")} />
              </Card>
              <Card title={t("Agreed requirements")} icon="clipboard" action={isAdmin ? changeLink("/admin/requirements", t("Open administration")) : undefined}>
                {requirementContent}
              </Card>
            </div>
            <div className="workspace-stack">
              <Card title={t("Document register")} icon="file" action={sectionLink("documents", t("View all"))}>
                <DataTable headers={[t("Document"), t("Status"), t("Date recorded"), t("Responsible party")]} rows={documentRows(payload.documents.slice(0, 5))} empty={emptyRecordMessage("No documents recorded for this transaction.")} />
              </Card>
              <Card title={t("Issues & actions")} icon="alert" action={sectionLink("issues", t("View issues"))}>
                <DataTable headers={[t("Issue"), t("Responsible party"), t("Next action"), t("Follow-up date"), t("Status")]} rows={issueRows(openIssues.slice(0, 3))} empty={emptyRecordMessage("No issues recorded for this transaction.")} />
              </Card>
            </div>
          </div>
        </>
      );
      break;
    case "transactions":
      content = (
        <>
          <Card title={t("Transaction register")} icon="layers">
            <DataTable headers={[t("Reference / product"), t("Buyer / supplier"), t("Trade corridor"), t("Current stage"), t("Record")]} rows={transactionRows} empty={emptyRecordMessage("No transactions yet.")} />
          </Card>
          {selected && <><div className="workspace-section-heading"><h2>{t("Selected transaction")}</h2></div>{selectedTransactionCard}{stageCards(true)}</>}
        </>
      );
      break;
    case "record":
      content = (
        <>
          <nav aria-label={t("Transaction navigation")} className="workspace-record-nav">
            {(["overview", "flow", "milestones", "documents", "issues"] as const).map((target) => (
              <a href={`#${target}`} key={target}>{t(target === "overview" ? "Overview" : target === "flow" ? "Coordination flow" : viewHeadings[target].title)}</a>
            ))}
          </nav>
          {!selected && <p className="workspace-callout">{emptyRecordMessage("No transaction is selected.")}</p>}
          {selectedTransactionCard}
          {selected && (
            <>
              <div className="workspace-content-grid">
                <Card title={t("Transaction overview")} icon="layers">
                  <dl className="workspace-requirements">
                    <div><dt>{t("Reference")}</dt><dd>{selected.reference || t("Not recorded")}</dd></div>
                    <div><dt>{t("Product")}</dt><dd>{transactionName(selected)}</dd></div>
                    <div><dt>{t("Buyer")}</dt><dd>{partyName(buyer)}</dd></div>
                    <div><dt>{t("Supplier")}</dt><dd>{partyName(supplier)}</dd></div>
                    <div><dt>{t("Trade corridor")}</dt><dd>{selected.corridor || t("Not recorded")}</dd></div>
                    <div><dt>{t("Current stage")}</dt><dd>{t(statusName(selected.current_stage || selected.stage))}</dd></div>
                  </dl>
                </Card>
                <Card title={t("Agreed requirements")} icon="clipboard" action={isAdmin ? changeLink("/admin/requirements", t("Open administration")) : undefined}>
                  {requirementContent}
                </Card>
              </div>
              <div className="workspace-section-heading"><h2>{t("Coordination record")}</h2></div>
              <div className="workspace-stack">
                <Card title={t("Milestones")} icon="flag"><DataTable headers={[t("Milestone"), t("Planned date"), t("Status"), t("Responsible party")]} rows={milestoneRows(payload.milestones)} empty={emptyRecordMessage("No milestones recorded for this transaction.")} /></Card>
                <Card title={t("Documents")} icon="file"><DataTable headers={[t("Document"), t("Status"), t("Date recorded"), t("Responsible party")]} rows={documentRows(payload.documents)} empty={emptyRecordMessage("No documents recorded for this transaction.")} /></Card>
                <Card title={t("Issues & actions")} icon="alert"><DataTable headers={[t("Issue"), t("Responsible party"), t("Next action"), t("Follow-up date"), t("Status")]} rows={issueRows(payload.issues)} empty={emptyRecordMessage("No issues recorded for this transaction.")} /></Card>
              </div>
            </>
          )}
        </>
      );
      break;
    case "providers":
      content = (
        <Card title={t("Organization register")} icon="building">
          <DataTable headers={[t("Organization"), t("Type"), t("Location"), t("Sector"), t("Evidence state"), ...(isAdmin ? [t("Details")] : [])]} rows={payload.organizations.map((item) => ({
            key: item.id,
            cells: [<strong key={`${item.id}-name`}>{item.name}</strong>, t(item.phase1_type || item.organization_type || "Other"), item.country || t("Not recorded"), item.sector || t("Not recorded"), <StatusPill key={`${item.id}-status`} value={item.phase1_status || "under_review"} t={t} />, ...(isAdmin ? [<Link className="workspace-link" href="/admin/organizations" key={`${item.id}-admin`}>{t("Open administration")}<Icon name="arrow" /></Link>] : [])],
          }))} empty={emptyRecordMessage("No organizations are recorded yet.")} />
        </Card>
      );
      break;
    case "requests":
      content = (
        <>
          {publicView
            ? <p className="workspace-callout">{t("Request details and contact information are hidden in the public view.")}</p>
            : <Card title={t("Request register")} icon="clipboard" action={isAdmin ? changeLink("/admin/enquiries", t("Open administration")) : undefined}>
              <DataTable headers={[t("Request"), t("Type"), t("Company / contact"), t("Product"), t("Status")]} rows={enquiryRows} empty={t("No requests have been received yet.")} />
            </Card>}
          <div className="workspace-section-heading"><h2>{t("Service scope")}</h2></div>
          <div className="workspace-content-grid">
            {[
              ["Provider request", "Review a requirement, assess relevant providers or a specific transaction, and deliver a structured output (e.g. shortlist or assessment)."],
              ["Transaction execution coordination", "Coordinate an agreed transaction, adapting to its complexity, scope and milestones (e.g. production, documentation, inspections and delivery follow-up)."],
            ].map(([title, description]) => <Card key={title} title={t(title)} icon="clipboard"><p>{t(description)}</p></Card>)}
          </div>
        </>
      );
      break;
    case "flow":
      content = <>{selected && selectedTransactionCard}{stageCards(false)}<p className="workspace-callout">{t(publicView ? "Public view does not display transaction-level progress." : "Stage progress reflects the current transaction record.")}</p></>;
      break;
    case "milestones": {
      const nextMilestone = payload.milestones.find((item) => !["completed", "complete", "cancelled"].includes(String(item.phase1_status || item.status).toLowerCase()));
      const progress = payload.milestones.length ? Math.round((completeMilestones / payload.milestones.length) * 100) : 0;
      if (publicView) {
        content = <p className="workspace-callout">{t("Milestone details and progress are hidden in the public view.")}</p>;
        break;
      }
      content = (
        <>
          {selected && selectedTransactionCard}
          <div className="workspace-content-grid">
            <Card title={t("Milestone completion")} icon="flag">
              <strong className="workspace-progress-count">{completeMilestones} / {payload.milestones.length}</strong>
              <div className="workspace-progress" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}><span style={{ width: `${progress}%` }} /></div>
            </Card>
            <Card title={t("Next scheduled milestone")} icon="clock">
              <strong className="workspace-progress-count">{dateLabel(nextMilestone?.planned_date || nextMilestone?.due_date, language)}</strong>
              <p>{nextMilestone?.title || nextMilestone?.name || t("No milestones recorded for this transaction.")}</p>
            </Card>
          </div>
          <Card title={t("Milestone register")} icon="flag">
            <DataTable headers={[t("Milestone"), t("Planned date"), t("Status"), t("Responsible party")]} rows={milestoneRows(payload.milestones)} empty={emptyRecordMessage("No milestones recorded for this transaction.")} />
          </Card>
        </>
      );
      break;
    }
    case "documents":
      content = publicView
        ? <p className="workspace-callout">{t("Document details and review statuses are hidden in the public view.")}</p>
        : <>{selected && selectedTransactionCard}<Card title={t("Document register")} icon="file"><DataTable headers={[t("Document"), t("Status"), t("Date recorded"), t("Responsible party")]} rows={documentRows(payload.documents)} empty={emptyRecordMessage("No documents recorded for this transaction.")} /></Card><p className="workspace-callout">{t("Document receipt is not equivalent to independent verification or technical certification.")}</p></>;
      break;
    case "issues":
      content = publicView
        ? <p className="workspace-callout">{t("Issue details and follow-up actions are hidden in the public view.")}</p>
        : <>{selected && selectedTransactionCard}<Card title={t("Issue register")} icon="alert"><DataTable headers={[t("Issue"), t("Responsible party"), t("Next action"), t("Follow-up date"), t("Status")]} rows={issueRows(payload.issues)} empty={emptyRecordMessage("No issues recorded for this transaction.")} /></Card></>;
      break;
    case "changes":
      content = (
        <>
          {publicView
            ? <p className="workspace-callout">{t("Issue details and follow-up actions are hidden in the public view.")}</p>
            : payload.issues.length ? <Card title={t("Current follow-up actions")} icon="alert"><DataTable headers={[t("Issue"), t("Responsible party"), t("Next action"), t("Follow-up date"), t("Status")]} rows={issueRows(payload.issues)} empty={t("No records are available for this view.")} /></Card> : <p className="workspace-callout">{t("There are no open issues in the selected transaction.")}</p>}
          <div className="workspace-content-grid">
            {[
              ["Identify", "An issue or change is identified against the agreed plan."],
              ["Document", "Record the issue, the available information and its impact."],
              ["Communicate", "Inform the relevant parties and confirm the facts and next steps."],
              ["Assign", "Agree on the required action, responsible party and a new timeline (if needed)."],
              ["Follow Up", "Track the action, capture updates and keep the transaction record current."],
            ].map(([title, description]) => <Card key={title} title={t(title)} icon="clock"><p>{t(description)}</p></Card>)}
          </div>
        </>
      );
      break;
    case "evidence":
      content = (
        <div className="workspace-content-grid">
          {[
            ["Provider-Stated", "Information supplied by the business (provider or supplier).", "Company profile and business details"],
            ["GlobxLink-Checked", "Checks performed by GlobxLink directly, within an agreed scope.", "Consistency of information and documentation"],
            ["Partner-Assessed", "Specialist findings from qualified third-party partners.", "Independent inspection reports and evidence"],
          ].map(([title, description, example]) => <Card key={title} title={t(title)} icon="shield"><p>{t(description)}</p><ul className="workspace-list"><li>{t(example)}</li></ul></Card>)}
          <p className="workspace-callout">{t("Provider statement ≠ direct check ≠ specialist finding. No blanket certification.")}</p>
        </div>
      );
      break;
    case "corridors": {
      const countries = new Map<string, number>();
      payload.organizations.forEach((item) => {
        if (item.country) countries.set(item.country, (countries.get(item.country) ?? 0) + 1);
      });
      content = (
        <>
          <div className="workspace-content-grid">
            <Card title={t("Provider network")} icon="building"><p>{t(publicView ? "Aggregate organization count only; provider names and details are private." : "Organizations and counterparties currently recorded in the workspace.")}</p><strong className="workspace-progress-count">{publicView ? publicSummary.organizations : payload.organizations.length}</strong></Card>
            <Card title={t("Current commercial focus and future expansion")} icon="globe">
              {countries.size ? <ul className="workspace-list">{[...countries.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([country, count]) => <li key={country}>{country}<span>{count}</span></li>)}</ul> : <EmptyState>{emptyRecordMessage("No organizations are recorded yet.")}</EmptyState>}
            </Card>
          </div>
          <Card title={t("Organization register")} icon="building">
            <DataTable headers={[t("Organization"), t("Location"), t("Sector"), t("Type")]} rows={payload.organizations.map((item) => ({ key: item.id, cells: [<strong key={`${item.id}-name`}>{item.name}</strong>, item.country || t("Not recorded"), item.sector || t("Not recorded"), item.phase1_type || item.organization_type || t("Other")] }))} empty={emptyRecordMessage("No organizations are recorded yet.")} />
          </Card>
        </>
      );
      break;
    }
    case "fees":
      content = (
        <>
          <Card title={t("How Our Fees Work")} icon="receipt">
            <div className="workspace-prose">
              <p>{t("Every engagement is scoped before work begins. Our fees reflect the requirements, complexity and coordination involved, not simply the value of the goods being traded.")}</p>
              <p>{t("We use fixed fees for defined assessments and provider requests, and project-based fees for transaction execution coordination. Ongoing support can be arranged through defined coordination retainers.")}</p>
              <p>{t("Any external costs, including inspections, laboratory testing, travel and other third-party services, are identified separately and agreed with you in advance.")}</p>
            </div>
          </Card>
          <div className="workspace-content-grid">
            {[
              ["Fixed Service Fees", "For defined work with a clear scope and deliverable."],
              ["Project-Based Coordination", "For end-to-end or multi-stage transaction support."],
              ["Transparent Third-Party Costs", "For external services when required, clearly identified and agreed in advance."],
            ].map(([title, description]) => <Card key={title} title={t(title)} icon="receipt"><p>{t(description)}</p></Card>)}
          </div>
        </>
      );
      break;
    case "reports": {
      const statusCounts = <T,>(items: T[], getStatus: (item: T) => string) => {
        const counts = new Map<string, number>();
        items.forEach((item) => {
          const status = getStatus(item);
          counts.set(status, (counts.get(status) ?? 0) + 1);
        });
        return [...counts.entries()];
      };
      const milestoneCounts = statusCounts(payload.milestones, (item) => statusName(item.status));
      const documentCounts = statusCounts(payload.documents, (item) => statusName(item.review_status));
      const reportBars = (items: Array<[string, number]>) => items.length
        ? <div className="workspace-report-bars">{items.map(([label, count]) => <div key={label}><span>{t(label)}</span><div className="workspace-progress"><span style={{ width: `${(count / Math.max(...items.map((item) => item[1]))) * 100}%` }} /></div><strong>{count}</strong></div>)}</div>
        : <EmptyState>{t("No records are available for this view.")}</EmptyState>;
      content = (
        <>
          {publicView ? (
            <>
              <div className="workspace-stats">
                <article><span>{t("Transactions")}</span><strong>{publicSummary.transactions}</strong><small>{t("Aggregate total")}</small></article>
                <article><span>{t("Organizations")}</span><strong>{publicSummary.organizations}</strong><small>{t("Aggregate total")}</small></article>
                <article><span>{t("Requests")}</span><strong>{t("Private")}</strong><small>{t("Details are not public")}</small></article>
                <article><span>{t("Operational records")}</span><strong>{t("Private")}</strong><small>{t("Details are not public")}</small></article>
              </div>
              <p className="workspace-callout">{t("Detailed report breakdowns are hidden in the public view.")}</p>
            </>
          ) : (
            <>
              <div className="workspace-stats">
                <article><span>{t("Transactions")}</span><strong>{payload.transactions.length}</strong><small>{t("Total records")}</small></article>
                <article><span>{t("Organizations")}</span><strong>{payload.organizations.length}</strong><small>{t("Total records")}</small></article>
                <article><span>{t("Requests")}</span><strong>{payload.enquiries.length}</strong><small>{t("Total records")}</small></article>
                <article><span>{t("Open issues")}</span><strong>{openIssues.length}</strong><small>{t("Require follow-up")}</small></article>
              </div>
              <div className="workspace-content-grid">
                <Card title={t("Milestone status")} icon="flag">{reportBars(milestoneCounts)}</Card>
                <Card title={t("Document status")} icon="file">{reportBars(documentCounts)}</Card>
              </div>
            </>
          )}
        </>
      );
      break;
    }
    case "help":
      content = (
        <div className="workspace-content-grid">
          <Card title={t("Workspace guidance")} icon="help">
            <div className="workspace-help">
              <details open><summary>{t("Are transaction records live?")}</summary><p>{t(publicView ? "The public view shows aggregate transaction and organization counts only; record-level information remains private." : "Transaction, milestone, document, issue, organization and enquiry records on the operational pages are read from your authenticated Supabase workspace.")}</p></details>
              <details><summary>{t("What does a status mean?")}</summary><p>{t("Each status reflects the current recorded state of an individual item, not a universal provider certification.")}</p></details>
              <details><summary>{t("Where can I update records?")}</summary><p>{t(publicView ? "Sign in through the appropriate workspace to access authorized operations." : "Use the linked administration pages to manage transactions, organizations, enquiries and requirements.")}</p></details>
            </div>
          </Card>
          <Card title={t("Service boundaries")} icon="shield">
            <p>{t("Evidence and guidance content describes the coordination scope. It does not imply independent certification, guaranteed availability or commercial terms.")}</p>
          </Card>
        </div>
      );
      break;
  }

  const visibleNav = navigation.map((group) => (
    <div className="workspace-nav-group" key={group.label}>
      <div className="workspace-nav-label">{t(group.label)}</div>
      <nav aria-label={t(group.label)} className="workspace-nav">
        {group.items.map((item) => (
          <a
            aria-current={view === item.id || (view === "record" && item.id === "transactions") ? "page" : undefined}
            className={view === item.id || (view === "record" && item.id === "transactions") ? "active" : undefined}
            href={`#${item.id}`}
            key={item.id}
            onClick={() => setMenuOpen(false)}
          >
            <Icon name={item.icon} />
            <span>{t(item.label)}</span>
            {item.id === "issues" && openIssues.length > 0 && <span className="workspace-nav-count">{openIssues.length}</span>}
          </a>
        ))}
      </nav>
    </div>
  ));

  return (
    <div className="workspace-shell" data-theme={initialTheme} dir={language === "ar" ? "rtl" : "ltr"} lang={language}>
      <a className="workspace-skip" href="#workspace-main">{t("Skip to content")}</a>
      {menuOpen && <button aria-label={t("Close navigation")} className="workspace-backdrop" onClick={() => setMenuOpen(false)} type="button" />}
      <aside aria-label={t("Workspace navigation")} className={`workspace-sidebar${menuOpen ? " is-open" : ""}`}>
        <Link aria-label={t("GlobxLink overview")} className="workspace-brand" href="/workspace#overview" onClick={() => setMenuOpen(false)}>
          <BrandLogo alt="" height={360} priority width={684} />
        </Link>
        <div className="workspace-identity">
          <span className="workspace-identity-icon"><Icon name="layers" /></span>
          <span><strong>{t("Trade coordination")}</strong><small>{payload.account.name || payload.account.email || t("Live workspace")}</small></span>
        </div>
        <div className="workspace-navigation" id="workspace-navigation">{visibleNav}</div>
        <div className="workspace-account">
          <span className="workspace-account-icon"><Icon name="shield" /></span>
          <span className="workspace-account-details"><strong>{t(publicView ? "Public read-only view" : payload.account.role === "viewer" ? "Read-only workspace" : "Live workspace")}</strong><small>{t(publicView ? "No sign-in required" : payload.account.role)}</small></span>
          {signOutAction && (
            <form action={signOutAction} className="workspace-logout">
              <button
                aria-label="Logout session"
                className="workspace-logout-button"
                data-tooltip="Logout session"
                title="Logout session"
                type="submit"
              >
                <Icon name="power" />
              </button>
            </form>
          )}
        </div>
      </aside>
      <div className="workspace-main">
        <header className="workspace-topbar">
          <div className="workspace-topbar-left">
            <button
              aria-controls="workspace-navigation"
              aria-expanded={menuOpen}
              aria-label={t(menuOpen ? "Close navigation" : "Open navigation")}
              className="workspace-menu-toggle"
              onClick={() => setMenuOpen((open) => !open)}
              type="button"
            >
              <span /><span /><span />
            </button>
            <div className="workspace-breadcrumb"><span>{t("Workspace")}</span><Icon name="arrow" /><strong>{t(heading.title)}</strong></div>
          </div>
          <div className="workspace-topbar-actions">
            <Link className="workspace-home-button" href="/" title={t("Home")}>
              <Icon name="home" /><span>{t("Home")}</span>
            </Link>
            {isAdmin && (
              <Link className="workspace-home-button" href="/admin" title={t("Administration")}>
                <Icon name="building" /><span>{t("Administration")}</span>
              </Link>
            )}
            <span className={`workspace-connection ${dbStatus.state}`} title={dbStatus.detail}>
              <span className="workspace-connection-dot" />{t(dbStatus.state === "connected" ? "Supabase connected" : dbStatus.label)}
            </span>
            <ThemeToggle initial={initialTheme} labels={{ dark: t("Dark theme"), light: t("Light theme") }} />
            <AdminLanguagePicker currentLanguage={language} label={t("Language")} />
          </div>
        </header>
        <main className="workspace-content" id="workspace-main" tabIndex={-1}>
          {pageHeading(heading.label, heading.title, heading.description, view === "overview" && selected ? sectionLink("record", t("View transaction record")) : undefined)}
          {(problem || dbStatus.state !== "connected") && (
            <div className={`workspace-notice ${dbStatus.state}`} role="status">
              <Icon name="info" />
              <span>{t(problem || (dbStatus.label === "Migrations needed" ? dbStatus.detail : dbStatus.detail))}</span>
            </div>
          )}
          {view !== "overview" && dbStatus.state === "connected" && (
            <div className="workspace-notice is-live" role="status"><Icon name="info" /><span>{t(publicView ? "Public view: only aggregate counts are shown; record details remain private." : "Records on this page are loaded from your authenticated Supabase workspace.")}</span></div>
          )}
          {content}
          <footer className="workspace-footer"><span>© GlobxLink · {t("Trade coordination")}</span><span>{t(publicView ? "Public view · aggregate counts only" : dbStatus.state === "connected" ? "Live Supabase records" : dbStatus.label)}</span></footer>
        </main>
      </div>
    </div>
  );
}
