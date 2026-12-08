import Link from "next/link";
import type { ReactNode } from "react";
import type { createServerSupabase } from "@/lib/supabase-server";
import { embeddedName, formatDate, formatDateTime, isPast } from "@/lib/format";
import {
  assessmentSections, checkCategories, checkResults, checklistStatuses, documentReviewStatuses, documentTypes,
  eventSources, eventTypes, evidenceOriginLabels, evidenceOrigins, goodsSteps, inspectionOutcomes, inspectionTypes,
  issueCategories, issueStatuses, milestoneCategories, milestoneStatuses, optionList, partyRoles, priorities,
  requirementCategories, requirementStatuses, taskStatuses, timelineTracks,
} from "@/lib/options";
import ResourceForm, { type FieldSpec } from "../../ui/ResourceForm";
import StatusSelect from "../../ui/StatusSelect";
import ActionButton from "../../ui/ActionButton";
import { DocumentUpload, DownloadButton } from "../../ui/DocumentTools";
import AssessmentForm from "../../ui/AssessmentForm";
import { EmptyRow, Pill } from "../../ui/parts";

export type TabKey =
  | "overview" | "parties" | "requirements" | "evidence" | "documents" | "checklist" | "assessment"
  | "milestones" | "tasks" | "timeline" | "inspections" | "issues" | "decisions";

export type SectionContext = {
  id: string;
  t: (text: string) => string;
  locale: string;
  supabase: Awaited<ReturnType<typeof createServerSupabase>>;
  closed: boolean;
  orgOptions: Array<[string, string]>;
  userOptions: Array<[string, string]>;
  transaction: Record<string, unknown> & { status: string };
};

const api = (id: string, resource: string, recordId?: string) =>
  `/api/transactions/${id}/resources/${resource}${recordId ? `?record_id=${recordId}` : ""}`;

function Table({ head, children, empty, colSpan }: { head: string[]; children: ReactNode[]; empty: string; colSpan?: number }) {
  return (
    <div className="data-card">
      <table className="data-table wrap">
        <thead><tr>{head.map((label) => <th key={label}>{label}</th>)}</tr></thead>
        <tbody>{children.length ? children : <EmptyRow colSpan={colSpan ?? head.length}>{empty}</EmptyRow>}</tbody>
      </table>
    </div>
  );
}

function LoadError({ message }: { message?: string }) {
  return message ? <p className="form-error" role="alert">Could not load these records: {message}</p> : null;
}

function milestoneTitle(value: unknown) {
  const row = (Array.isArray(value) ? value[0] : value) as { title?: string | null; name?: string | null } | null | undefined;
  return row?.title || row?.name || null;
}

function Intro({ children }: { children: ReactNode }) {
  return <p className="section-intro">{children}</p>;
}

/* ---------------------------------------------------------------- overview */

async function overview({ id, t, locale, supabase }: SectionContext) {
  const today = new Date().toISOString().slice(0, 10);
  const [tasks, milestones, issues, checklist, events] = await Promise.all([
    supabase.from("tasks").select("id,title,due_on,priority,phase1_status").eq("transaction_id", id).not("phase1_status", "in", "(completed,cancelled)").order("due_on", { ascending: true, nullsFirst: false }).limit(50),
    supabase.from("milestones").select("id,title,name,due_date,phase1_status").eq("transaction_id", id).not("phase1_status", "in", "(completed,cancelled)").order("due_date", { ascending: true, nullsFirst: false }).limit(50),
    supabase.from("issues").select("id,title,priority,status,due_date,next_action").eq("transaction_id", id).not("status", "in", "(resolved,closed)").order("due_date").limit(50),
    supabase.from("transaction_checklist_items").select("id,name,status,is_mandatory").eq("transaction_id", id).eq("status", "open").eq("is_mandatory", true).limit(50),
    supabase.from("transaction_events").select("id,title,event_date,track,source_type").eq("transaction_id", id).order("event_date", { ascending: false }).limit(6),
  ]);
  const overdueTasks = (tasks.data ?? []).filter((item) => item.due_on && item.due_on < today);
  const nextMilestone = (milestones.data ?? [])[0];
  const highIssues = (issues.data ?? []).filter((item) => ["high", "critical"].includes(item.priority));
  const cards: Array<[string, ReactNode, string, string]> = [
    [t("Open tasks"), String(tasks.data?.length ?? 0), overdueTasks.length ? `${overdueTasks.length} ${t("overdue")}` : t("None overdue"), "tasks"],
    [t("Next milestone"), nextMilestone ? (nextMilestone.title || nextMilestone.name) : "—", nextMilestone ? formatDate(nextMilestone.due_date, locale) : t("No open milestones"), "milestones"],
    [t("Open issues"), String(issues.data?.length ?? 0), highIssues.length ? `${highIssues.length} ${t("high or critical")}` : t("None high or critical"), "issues"],
    [t("Mandatory items open"), String(checklist.data?.length ?? 0), t("Checklist items still to complete"), "checklist"],
  ];
  return (
    <>
      <section className="summary-grid">
        {cards.map(([label, value, note, tab]) => (
          <Link key={label} className="metric-link" href={`/admin/transactions/${id}?tab=${tab}`}>
            <span>{label}</span><strong className="metric-text">{value}</strong><small className="muted">{note}</small>
          </Link>
        ))}
      </section>
      <div className="dashboard-grid">
        <section className="panel">
          <div className="section-head"><h2>{t("Next actions")}</h2><Link href={`/admin/transactions/${id}?tab=tasks`}>{t("All tasks")}</Link></div>
          {(tasks.data ?? []).length ? (
            <ul className="follow-list">
              {(tasks.data ?? []).slice(0, 6).map((item) => (
                <li key={item.id}><span><strong>{item.title}</strong><small>{t(item.priority)} · {t(item.phase1_status)}</small></span>
                  <small className={isPast(item.due_on) ? "overdue" : undefined}>{formatDate(item.due_on, locale)}</small></li>
              ))}
            </ul>
          ) : <p className="muted">{t("No open tasks. Add one from the Tasks tab.")}</p>}
        </section>
        <section className="panel">
          <div className="section-head"><h2>{t("Recent timeline")}</h2><Link href={`/admin/transactions/${id}?tab=timeline`}>{t("Full timeline")}</Link></div>
          {(events.data ?? []).length ? (
            <ul className="follow-list">
              {(events.data ?? []).map((item) => (
                <li key={item.id}><span><strong>{item.title}</strong><small>{t(item.track)} · {t(item.source_type)}</small></span><small>{formatDate(item.event_date, locale)}</small></li>
              ))}
            </ul>
          ) : <p className="muted">{t("No timeline events yet.")}</p>}
        </section>
      </div>
    </>
  );
}

/* ----------------------------------------------------------------- parties */

async function parties({ id, t, supabase, closed, orgOptions }: SectionContext) {
  const { data, error } = await supabase.from("transaction_parties")
    .select("id,role,responsibility,archived_at,organization:organizations(id,name,legal_name,country),contact:contacts(full_name,name,email)")
    .eq("transaction_id", id).order("archived_at", { ascending: true, nullsFirst: true }).order("created_at");
  const fields: FieldSpec[] = [
    { name: "organization_id", label: t("Organisation"), type: "select", options: orgOptions, required: true },
    { name: "role", label: t("Role"), type: "select", options: optionList(partyRoles, t), required: true },
    { name: "responsibility", label: t("Responsibility"), type: "textarea", maxLength: 2000 },
  ];
  return (
    <>
      <Intro>{t("Organisations taking part and what each is responsible for. Adding a buyer or supplier party updates the transaction's buyer or supplier.")}</Intro>
      {!closed && <ResourceForm title={t("Add party")} action={api(id, "parties")} fields={fields} submitLabel={t("Add party")} />}
      <LoadError message={error?.message} />
      <Table head={[t("Organisation"), t("Role"), t("Contact"), t("Responsibility"), ""]} empty={t("No parties linked yet.")}>
        {(data ?? []).map((item) => {
          const organization = (Array.isArray(item.organization) ? item.organization[0] : item.organization) as { id: string; name: string; legal_name: string | null; country: string | null } | null;
          const contact = (Array.isArray(item.contact) ? item.contact[0] : item.contact) as { full_name: string | null; name: string | null; email: string | null } | null;
          return (
            <tr key={item.id} className={item.archived_at ? "archived" : undefined}>
              <td>{organization ? <Link href={`/admin/organizations/${organization.id}`}><strong>{organization.legal_name || organization.name}</strong></Link> : "—"}<br /><small className="muted">{organization?.country}</small></td>
              <td><Pill value={item.role} label={t(item.role)} tone="info" />{item.archived_at ? <> <Pill value="archived" label={t("Archived")} tone="neutral" /></> : null}</td>
              <td>{contact ? (contact.full_name || contact.name) : "—"}{contact?.email ? <><br /><small className="muted">{contact.email}</small></> : null}</td>
              <td>{item.responsibility || "—"}</td>
              <td>{closed ? null : item.archived_at
                ? <ActionButton action={api(id, "parties", item.id)} body={{ archived: false }} label={t("Restore")} />
                : <ActionButton action={api(id, "parties", item.id)} body={{ archived: true }} label={t("Archive")} confirm={t("Archive this party? It stays in the history and can be restored.")} />}</td>
            </tr>
          );
        })}
      </Table>
    </>
  );
}

/* ------------------------------------------------------------ requirements */

async function requirements({ id, t, locale, supabase, closed }: SectionContext) {
  const { data, error } = await supabase.from("requirements")
    .select("id,requirement_key,version,category,description,expected_value,tolerance,unit,source,phase1_status,change_reason,change_approved_by,confirmed_by,confirmed_at,created_at")
    .eq("transaction_id", id).order("category").order("version", { ascending: false });
  const rows = data ?? [];
  const current = rows.filter((item) => item.phase1_status !== "superseded");
  const history = rows.filter((item) => item.phase1_status === "superseded");
  const fields: FieldSpec[] = [
    { name: "category", label: t("Category"), type: "select", options: optionList(requirementCategories, t), required: true },
    { name: "source", label: t("Source"), required: true, placeholder: t("e.g. Buyer purchase order"), maxLength: 2000 },
    { name: "description", label: t("Requirement"), type: "textarea", required: true, maxLength: 10000 },
    { name: "expected_value", label: t("Expected value"), maxLength: 2000 },
    { name: "unit", label: t("Unit"), maxLength: 100 },
    { name: "tolerance", label: t("Tolerance"), maxLength: 1000 },
  ];
  const versionFields: FieldSpec[] = [
    { name: "requirement_key", label: t("Requirement to change"), type: "select", required: true, full: true,
      options: current.filter((item) => item.phase1_status === "confirmed").map((item) => [item.requirement_key, `${t(item.category)} · v${item.version} · ${String(item.description).slice(0, 60)}`] as [string, string]) },
    ...fields,
    { name: "change_reason", label: t("Reason for change"), required: true, maxLength: 2000 },
    { name: "change_approved_by", label: t("Approved by"), required: true, maxLength: 200 },
  ];
  const confirmed = current.filter((item) => item.phase1_status === "confirmed").length;
  return (
    <>
      <Intro>{t("Agreed product, quantity, quality, packaging, labelling, documentation and delivery requirements. Confirmed requirements are never overwritten: a change creates a new version with its reason.")}</Intro>
      {!closed && <ResourceForm title={t("Add requirement")} action={api(id, "requirements")} fields={fields} submitLabel={t("Add requirement")} />}
      {!closed && confirmed > 0 && <ResourceForm title={t("Change a confirmed requirement (new version)")} action={api(id, "requirements")} fields={versionFields} submitLabel={t("Save new version")} />}
      <LoadError message={error?.message} />
      <Table head={[t("Category"), t("Requirement"), t("Expected"), t("Version"), t("Status"), t("Source")]} empty={t("No requirements recorded yet.")}>
        {current.map((item) => (
          <tr key={item.id}>
            <td><strong>{t(item.category)}</strong></td>
            <td className="text-cell">{item.description}{item.change_reason ? <><br /><small className="muted">{t("Changed")}: {item.change_reason}{item.change_approved_by ? ` · ${item.change_approved_by}` : ""}</small></> : null}</td>
            <td>{[item.expected_value, item.unit].filter(Boolean).join(" ") || "—"}{item.tolerance ? <><br /><small className="muted">± {item.tolerance}</small></> : null}</td>
            <td>v{item.version}</td>
            <td>{closed || item.phase1_status === "confirmed"
              ? <><Pill value={item.phase1_status} label={t(item.phase1_status)} />{item.confirmed_at ? <><br /><small className="muted">{formatDate(item.confirmed_at, locale)}</small></> : null}</>
              : <StatusSelect label={t("Status")} action={api(id, "requirements", item.id)} field="phase1_status" value={item.phase1_status} options={optionList(requirementStatuses, t)} />}</td>
            <td className="text-cell">{item.source}</td>
          </tr>
        ))}
      </Table>
      {history.length > 0 && (
        <details className="history">
          <summary>{t("Previous versions")} ({history.length})</summary>
          <Table head={[t("Category"), t("Requirement"), t("Expected"), t("Version"), t("Recorded")]} empty="">
            {history.map((item) => (
              <tr key={item.id} className="archived"><td>{t(item.category)}</td><td className="text-cell">{item.description}</td><td>{[item.expected_value, item.unit].filter(Boolean).join(" ") || "—"}</td><td>v{item.version}</td><td>{formatDate(item.created_at, locale)}</td></tr>
            ))}
          </Table>
        </details>
      )}
    </>
  );
}

/* ---------------------------------------------------------------- evidence */

async function evidence({ id, t, locale, supabase, closed, orgOptions }: SectionContext) {
  const [{ data, error }, { data: documents }] = await Promise.all([
    supabase.from("verifications")
      .select("id,check_category,claim_checked,evidence_origin,verification_method,check_result,evidence_source,checked_at,limitations,review_date,organization:organizations(name,legal_name)")
      .eq("transaction_id", id).order("checked_at", { ascending: false }),
    supabase.from("documents").select("id,document_name,version_number").eq("transaction_id", id).neq("review_status", "superseded").order("uploaded_at", { ascending: false }),
  ]);
  const fields: FieldSpec[] = [
    { name: "check_category", label: t("Check"), type: "select", options: optionList(checkCategories, t), required: true },
    { name: "organization_id", label: t("Organisation checked"), type: "select", options: orgOptions },
    { name: "claim_checked", label: t("What was checked"), type: "textarea", required: true, maxLength: 5000 },
    { name: "evidence_origin", label: t("Evidence type"), type: "select", required: true, options: evidenceOrigins.map((value) => [value, t(evidenceOriginLabels[value])] as [string, string]) },
    { name: "check_result", label: t("Result"), type: "select", required: true, options: optionList(checkResults, t) },
    { name: "evidence_source", label: t("Evidence source"), required: true, maxLength: 2000, placeholder: t("e.g. Trade registry extract") },
    { name: "verification_method", label: t("Method"), required: true, maxLength: 2000, placeholder: t("e.g. Registry lookup, video call") },
    { name: "evidence_document_id", label: t("Supporting document"), type: "select", options: (documents ?? []).map((item) => [item.id, `${item.document_name} v${item.version_number}`] as [string, string]) },
    { name: "review_date", label: t("Review again on"), type: "date" },
    { name: "limitations", label: t("Limitations"), type: "textarea", maxLength: 5000, hint: t("What this check does not show.") },
  ];
  return (
    <>
      <Intro>{t("One record per check. Provider-stated, third-party sourced and GlobxLink-checked evidence are kept distinct; there is no blanket \"verified\" badge.")}</Intro>
      {!closed && <ResourceForm title={t("Record a check")} action={api(id, "verifications")} fields={fields} submitLabel={t("Save check")} />}
      <LoadError message={error?.message} />
      <Table head={[t("Check"), t("What was checked"), t("Evidence type"), t("Result"), t("Method / source"), t("Date"), t("Limitations")]} empty={t("No checks recorded yet.")}>
        {(data ?? []).map((item) => (
          <tr key={item.id}>
            <td><strong>{t(item.check_category)}</strong>{embeddedName(item.organization) ? <><br /><small className="muted">{embeddedName(item.organization)}</small></> : null}</td>
            <td className="text-cell">{item.claim_checked}</td>
            <td><Pill value={item.evidence_origin} label={t(evidenceOriginLabels[item.evidence_origin] ?? item.evidence_origin)} tone="info" /></td>
            <td><Pill value={item.check_result} label={t(item.check_result)} /></td>
            <td className="text-cell">{item.verification_method}<br /><small className="muted">{item.evidence_source}</small></td>
            <td>{formatDate(item.checked_at, locale)}</td>
            <td className="text-cell">{item.limitations || "—"}</td>
          </tr>
        ))}
      </Table>
    </>
  );
}

/* --------------------------------------------------------------- documents */

async function documents({ id, t, locale, supabase, closed, orgOptions }: SectionContext) {
  const { data, error } = await supabase.from("documents")
    .select("id,document_key,document_name,document_type,version_number,source_party,review_status,is_restricted,expiry_date,uploaded_at,size_bytes,mime_type")
    .eq("transaction_id", id).order("uploaded_at", { ascending: false });
  const rows = data ?? [];
  const latest = rows.filter((item) => item.review_status !== "superseded");
  const older = rows.filter((item) => item.review_status === "superseded");
  const typeOptions = optionList(documentTypes, t);
  const size = (bytes: number | null) => bytes ? bytes > 1048576 ? `${(bytes / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB` : "";
  return (
    <>
      <Intro>{t("Files are kept in private storage and opened through short-lived links. Uploading a new version keeps the earlier one as superseded.")}</Intro>
      {!closed && <DocumentUpload transactionId={id} documentTypes={typeOptions} organizations={orgOptions} title={t("Upload document")} />}
      <LoadError message={error?.message} />
      <Table head={[t("Document"), t("Category"), t("Source"), t("Review"), t("Access"), t("Expiry"), t("Uploaded"), ""]} empty={t("No documents uploaded yet.")}>
        {latest.map((item) => (
          <tr key={item.id}>
            <td><strong>{item.document_name}</strong> <small className="muted">v{item.version_number}</small><br /><small className="muted">{size(item.size_bytes)}</small></td>
            <td>{t(item.document_type)}</td>
            <td>{item.source_party}</td>
            <td>{closed ? <Pill value={item.review_status} label={t(item.review_status)} />
              : <StatusSelect label={t("Review status")} action={api(id, "documents", item.id)} field="review_status" value={item.review_status} options={optionList(documentReviewStatuses, t)} />}</td>
            <td>{item.is_restricted ? <Pill value="restricted" label={t("Restricted")} tone="warn" /> : <Pill value="standard" label={t("Standard")} tone="neutral" />}</td>
            <td className={isPast(item.expiry_date) ? "overdue" : undefined}>{formatDate(item.expiry_date, locale)}</td>
            <td>{formatDate(item.uploaded_at, locale)}</td>
            <td className="row-actions">
              <DownloadButton documentId={item.id} label={t("Open")} />
              {!closed && item.document_key ? <DocumentUpload transactionId={id} documentTypes={typeOptions} organizations={orgOptions} documentKey={item.document_key} title={t("New version")} /> : null}
            </td>
          </tr>
        ))}
      </Table>
      {older.length > 0 && (
        <details className="history">
          <summary>{t("Superseded versions")} ({older.length})</summary>
          <Table head={[t("Document"), t("Category"), t("Source"), t("Uploaded"), ""]} empty="">
            {older.map((item) => (
              <tr key={item.id} className="archived"><td>{item.document_name} v{item.version_number}</td><td>{t(item.document_type)}</td><td>{item.source_party}</td><td>{formatDate(item.uploaded_at, locale)}</td><td><DownloadButton documentId={item.id} label={t("Open")} /></td></tr>
            ))}
          </Table>
        </details>
      )}
    </>
  );
}

/* --------------------------------------------------------------- checklist */

async function checklist({ id, t, supabase, closed }: SectionContext) {
  const [{ data, error }, { data: documents }] = await Promise.all([
    supabase.from("transaction_checklist_items")
      .select("id,name,stage,is_mandatory,required_document_type,status,not_applicable_reason,evidence_document_id,completed_at")
      .eq("transaction_id", id).order("created_at"),
    supabase.from("documents").select("id,document_name,document_type,version_number").eq("transaction_id", id).neq("review_status", "superseded"),
  ]);
  const rows = data ?? [];
  const done = rows.filter((item) => item.status !== "open").length;
  const fields: FieldSpec[] = [
    { name: "name", label: t("Item"), required: true, maxLength: 500, full: true },
    { name: "stage", label: t("Stage"), type: "select", options: optionList(["verify", "structure", "track", "coordinate"], t), defaultValue: "verify", required: true },
    { name: "required_document_type", label: t("Requires document"), type: "select", options: optionList(documentTypes, t) },
    { name: "is_mandatory", label: t("Mandatory"), type: "checkbox" },
  ];
  const documentName = (documentId: string | null) => (documents ?? []).find((item) => item.id === documentId)?.document_name;
  return (
    <>
      <Intro>{t("Mandatory items must be done, or marked not applicable with a reason, before the transaction can be completed.")} {rows.length ? `${done} / ${rows.length} ${t("complete")}.` : ""}</Intro>
      {rows.length > 0 && <div className="progress" aria-hidden="true"><span style={{ width: `${Math.round(done / rows.length * 100)}%` }} /></div>}
      {!closed && <ResourceForm title={t("Add checklist item")} action={api(id, "checklist")} fields={fields} submitLabel={t("Add item")} />}
      <LoadError message={error?.message} />
      <Table head={[t("Item"), t("Stage"), t("Evidence"), t("Status")]} empty={t("No checklist items. Choose a template when creating a transaction, or add items here.")}>
        {rows.map((item) => {
          const matching = (documents ?? []).filter((document) => !item.required_document_type || document.document_type === item.required_document_type);
          return (
            <tr key={item.id}>
              <td><strong>{item.name}</strong>{item.is_mandatory ? <> <Pill value="mandatory" label={t("Mandatory")} tone="warn" /></> : null}
                {item.not_applicable_reason ? <><br /><small className="muted">{t("N/A")}: {item.not_applicable_reason}</small></> : null}</td>
              <td>{t(item.stage)}</td>
              <td>{item.required_document_type ? <>{t(item.required_document_type)}<br /></> : null}
                {item.evidence_document_id ? <small>{documentName(item.evidence_document_id) ?? t("Linked document")}</small>
                  : item.required_document_type && !closed ? (
                    matching.length ? <StatusSelect label={t("Link document")} action={api(id, "checklist", item.id)} field="evidence_document_id" value=""
                      options={[["", t("Link a document…")], ...matching.map((document) => [document.id, `${document.document_name} v${document.version_number}`] as [string, string])]} />
                      : <small className="muted">{t("Upload a matching document first.")}</small>
                  ) : null}</td>
              <td>{closed ? <Pill value={item.status} label={t(item.status)} />
                : <StatusSelect label={t("Status")} action={api(id, "checklist", item.id)} field="status" value={item.status}
                  options={optionList(checklistStatuses, t)} needsNote={["not_applicable"]} noteField="not_applicable_reason" noteLabel={t("Reason it does not apply")} />}</td>
            </tr>
          );
        })}
      </Table>
    </>
  );
}

/* -------------------------------------------------------------- assessment */

async function assessment({ id, t, locale, supabase, closed }: SectionContext) {
  const { data, error } = await supabase.from("assessments")
    .select("id,summary,issued,issued_at,created_at,version,assessment_items(id,section,description,responsible_party,sort_order)")
    .eq("transaction_id", id).order("created_at", { ascending: false });
  return (
    <>
      <Intro>{t("Trade Readiness & Coordination Assessment: what is confirmed, unconfirmed or missing, concerns, dependencies, recommended actions and next steps.")}</Intro>
      {!closed && <AssessmentForm action={api(id, "assessments")} sections={optionList(assessmentSections, t)} title={t("New assessment")} />}
      <LoadError message={error?.message} />
      {(data ?? []).length === 0 && <p className="muted empty-block">{t("No assessment recorded yet.")}</p>}
      {(data ?? []).map((item) => {
        const items = (item.assessment_items ?? []) as Array<{ id: string; section: string; description: string; responsible_party: string | null; sort_order: number | null }>;
        return (
          <article key={item.id} className="panel assessment">
            <div className="section-head"><h2>{t("Assessment")} · {formatDate(item.created_at, locale)}</h2><Pill value={item.issued ? "issued" : "draft"} label={item.issued ? t("Issued") : t("Draft")} tone={item.issued ? "good" : "neutral"} /></div>
            {item.summary ? <p>{item.summary}</p> : null}
            <div className="assessment-grid">
              {assessmentSections.map((section) => {
                const sectionItems = items.filter((entry) => entry.section === section).sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
                return (
                  <div key={section}><h3>{t(section)}</h3>
                    {sectionItems.length ? <ul>{sectionItems.map((entry) => <li key={entry.id}>{entry.description}{entry.responsible_party ? <small className="muted"> · {entry.responsible_party}</small> : null}</li>)}</ul> : <p className="muted">—</p>}
                  </div>
                );
              })}
            </div>
          </article>
        );
      })}
    </>
  );
}

/* -------------------------------------------------------------- milestones */

async function milestones({ id, t, locale, supabase, closed, orgOptions, userOptions }: SectionContext) {
  const { data, error } = await supabase.from("milestones")
    .select("id,title,name,description,category,due_date,phase1_status,completed_at,responsible_party,responsible_org:organizations(name,legal_name),owner:profiles!internal_owner_id(display_name)")
    .eq("transaction_id", id).order("due_date", { ascending: true, nullsFirst: false });
  const fields: FieldSpec[] = [
    { name: "title", label: t("Milestone"), required: true, maxLength: 500 },
    { name: "category", label: t("Category"), type: "select", options: optionList(milestoneCategories, t), defaultValue: "other", required: true },
    { name: "due_date", label: t("Due date"), type: "date" },
    { name: "phase1_status", label: t("Status"), type: "select", options: optionList(milestoneStatuses, t), defaultValue: "not_started", required: true },
    { name: "responsible_org_id", label: t("Responsible organisation"), type: "select", options: orgOptions },
    { name: "internal_owner_id", label: t("Internal owner"), type: "select", options: userOptions },
    { name: "description", label: t("Description"), type: "textarea", maxLength: 5000 },
  ];
  const rows = data ?? [];
  const complete = rows.filter((item) => item.phase1_status === "completed").length;
  return (
    <>
      <Intro>{rows.length ? `${complete} / ${rows.length} ${t("milestones complete")}.` : t("Agreed milestones with a due date, a responsible organisation and an internal owner.")}</Intro>
      {rows.length > 0 && <div className="progress" aria-hidden="true"><span style={{ width: `${Math.round(complete / rows.length * 100)}%` }} /></div>}
      {!closed && <ResourceForm title={t("Add milestone")} action={api(id, "milestones")} fields={fields} submitLabel={t("Add milestone")} />}
      <LoadError message={error?.message} />
      <Table head={[t("Milestone"), t("Category"), t("Due"), t("Responsible"), t("Owner"), t("Status")]} empty={t("No milestones yet.")}>
        {rows.map((item) => {
          const late = isPast(item.due_date) && !["completed", "cancelled"].includes(item.phase1_status);
          return (
            <tr key={item.id}>
              <td><strong>{item.title || item.name}</strong>{item.description ? <><br /><small className="muted">{item.description}</small></> : null}</td>
              <td>{t(item.category)}</td>
              <td className={late ? "overdue" : undefined}>{formatDate(item.due_date, locale)}{late ? <><br /><small>{t("Overdue")}</small></> : null}{item.completed_at ? <><br /><small className="muted">{t("Done")} {formatDate(item.completed_at, locale)}</small></> : null}</td>
              <td>{embeddedName(item.responsible_org) || item.responsible_party || "—"}</td>
              <td>{(item.owner as { display_name?: string } | null)?.display_name || "—"}</td>
              <td>{closed ? <Pill value={item.phase1_status} label={t(item.phase1_status)} />
                : <StatusSelect label={t("Status")} action={api(id, "milestones", item.id)} field="phase1_status" value={item.phase1_status} options={optionList(milestoneStatuses, t)} />}</td>
            </tr>
          );
        })}
      </Table>
    </>
  );
}

/* ------------------------------------------------------------------- tasks */

async function tasks({ id, t, locale, supabase, closed, orgOptions, userOptions }: SectionContext) {
  const [{ data, error }, { data: milestoneRows }] = await Promise.all([
    supabase.from("tasks")
      .select("id,title,description,due_on,priority,phase1_status,completed_at,milestone:milestones(title,name),assignee:profiles!assigned_user_id(display_name),responsible_org:organizations(name,legal_name)")
      .eq("transaction_id", id).order("due_on", { ascending: true, nullsFirst: false }),
    supabase.from("milestones").select("id,title,name").eq("transaction_id", id).order("due_date"),
  ]);
  const fields: FieldSpec[] = [
    { name: "title", label: t("Task"), required: true, maxLength: 500 },
    { name: "due_on", label: t("Due date"), type: "date" },
    { name: "priority", label: t("Priority"), type: "select", options: optionList(priorities, t), defaultValue: "normal", required: true },
    { name: "assigned_user_id", label: t("Assigned to"), type: "select", options: userOptions },
    { name: "milestone_id", label: t("Milestone"), type: "select", options: (milestoneRows ?? []).map((item) => [item.id, item.title || item.name] as [string, string]) },
    { name: "responsible_org_id", label: t("Responsible organisation"), type: "select", options: orgOptions },
    { name: "description", label: t("Description"), type: "textarea", maxLength: 5000 },
  ];
  return (
    <>
      <Intro>{t("Next actions with an owner, a due date and a priority. Overdue tasks appear on the operations home.")}</Intro>
      {!closed && <ResourceForm title={t("Add task")} action={api(id, "tasks")} fields={fields} submitLabel={t("Add task")} />}
      <LoadError message={error?.message} />
      <Table head={[t("Task"), t("Milestone"), t("Assigned to"), t("Due"), t("Priority"), t("Status")]} empty={t("No tasks yet.")}>
        {(data ?? []).map((item) => {
          const late = isPast(item.due_on) && !["completed", "cancelled"].includes(item.phase1_status);
          return (
            <tr key={item.id}>
              <td><strong>{item.title}</strong>{item.description ? <><br /><small className="muted">{item.description}</small></> : null}</td>
              <td>{milestoneTitle(item.milestone) || "—"}</td>
              <td>{(item.assignee as { display_name?: string } | null)?.display_name || embeddedName(item.responsible_org) || "—"}</td>
              <td className={late ? "overdue" : undefined}>{formatDate(item.due_on, locale)}{late ? <><br /><small>{t("Overdue")}</small></> : null}</td>
              <td><Pill value={item.priority} label={t(item.priority)} tone={item.priority === "critical" ? "bad" : item.priority === "high" ? "warn" : "neutral"} /></td>
              <td>{closed ? <Pill value={item.phase1_status} label={t(item.phase1_status)} />
                : <StatusSelect label={t("Status")} action={api(id, "tasks", item.id)} field="phase1_status" value={item.phase1_status} options={optionList(taskStatuses, t)} />}</td>
            </tr>
          );
        })}
      </Table>
    </>
  );
}

/* ---------------------------------------------------------------- timeline */

async function timeline({ id, t, locale, supabase, closed }: SectionContext) {
  const [{ data, error }, { data: documents }] = await Promise.all([
    supabase.from("transaction_events")
      .select("id,track,event_type,goods_step,title,description,event_date,recorded_at,source_type,source_reference,corrects_event_id")
      .eq("transaction_id", id).order("event_date", { ascending: false }),
    supabase.from("documents").select("id,document_name,version_number").eq("transaction_id", id).neq("review_status", "superseded"),
  ]);
  const rows = data ?? [];
  const fields: FieldSpec[] = [
    { name: "track", label: t("Track"), type: "select", options: optionList(timelineTracks, t), required: true, defaultValue: "transaction" },
    { name: "event_type", label: t("Event type"), type: "select", options: optionList(eventTypes, t), required: true, defaultValue: "other" },
    { name: "title", label: t("Title"), required: true, maxLength: 500 },
    { name: "event_date", label: t("When it happened"), type: "datetime", hint: t("Leave empty for now. Stored separately from when it was entered.") },
    { name: "source_type", label: t("Source"), type: "select", options: optionList(eventSources, t), required: true, defaultValue: "internal" },
    { name: "source_reference", label: t("Source reference"), maxLength: 500, placeholder: t("e.g. Carrier email of 3 Dec") },
    { name: "goods_step", label: t("Goods step"), type: "select", options: optionList(goodsSteps, t), hint: t("Required for the goods track.") },
    { name: "evidence_document_id", label: t("Evidence document"), type: "select", options: (documents ?? []).map((item) => [item.id, `${item.document_name} v${item.version_number}`] as [string, string]) },
    { name: "corrects_event_id", label: t("Corrects earlier event"), type: "select", options: rows.map((item) => [item.id, `${formatDate(item.event_date, locale)} · ${item.title}`] as [string, string]), hint: t("Events are never edited; record a correction instead.") },
    { name: "description", label: t("Description"), type: "textarea", required: true, maxLength: 5000 },
  ];
  const corrected = new Set(rows.map((item) => item.corrects_event_id).filter(Boolean));
  const track = (name: string, title: string) => {
    const items = rows.filter((item) => item.track === name);
    return (
      <section className="panel">
        <h2>{title}</h2>
        {items.length ? (
          <ol className="timeline">
            {items.map((item) => {
              const late = item.recorded_at && new Date(item.recorded_at).getTime() - new Date(item.event_date).getTime() > 86400000;
              return (
                <li key={item.id} className={corrected.has(item.id) ? "corrected" : undefined}>
                  <time>{formatDateTime(item.event_date, locale)}</time>
                  <strong>{item.title}</strong>
                  <p>{item.description}</p>
                  <small className="muted">{[t(item.goods_step || item.event_type), `${t("Source")}: ${t(item.source_type)}${item.source_reference ? ` (${item.source_reference})` : ""}`, `${t("Entered")} ${formatDateTime(item.recorded_at, locale)}${late ? ` · ${t("entered late")}` : ""}`].join(" · ")}</small>
                  {item.corrects_event_id ? <small className="tag">{t("Correction")}</small> : null}
                  {corrected.has(item.id) ? <small className="tag warn">{t("Corrected by a later entry")}</small> : null}
                </li>
              );
            })}
          </ol>
        ) : <p className="muted">{t("No entries yet.")}</p>}
      </section>
    );
  };
  return (
    <>
      <Intro>{t("Two tracks: transaction progress, and goods / shipment events. Each entry records when it happened, when it was entered and the named source.")}</Intro>
      {!closed && <ResourceForm title={t("Add timeline entry")} action={api(id, "events")} fields={fields} submitLabel={t("Add entry")} />}
      <LoadError message={error?.message} />
      <div className="dashboard-grid">
        {track("transaction", t("Transaction progress"))}
        {track("goods", t("Goods & shipment"))}
      </div>
    </>
  );
}

/* ------------------------------------------------------------- inspections */

async function inspections({ id, t, locale, supabase, closed, orgOptions }: SectionContext) {
  const { data, error } = await supabase.from("inspections")
    .select("id,phase1_type,inspection_scope,inspection_criteria,goods_description,inspector_name,inspection_location,scheduled_date,outcome,findings,limitations,inspector:organizations!inspector_org_id(name,legal_name)")
    .eq("transaction_id", id).order("scheduled_date", { ascending: false, nullsFirst: false });
  const fields: FieldSpec[] = [
    { name: "phase1_type", label: t("Type"), type: "select", options: optionList(inspectionTypes, t), required: true },
    { name: "scheduled_date", label: t("Date"), type: "date" },
    { name: "inspection_scope", label: t("Scope"), type: "textarea", required: true, maxLength: 5000 },
    { name: "inspection_criteria", label: t("Criteria"), type: "textarea", maxLength: 5000 },
    { name: "inspector_org_id", label: t("Inspection partner"), type: "select", options: orgOptions, hint: t("Required for specialist partner inspections.") },
    { name: "inspector_name", label: t("Inspector"), maxLength: 200 },
    { name: "inspection_location", label: t("Location"), maxLength: 500 },
    { name: "goods_description", label: t("Goods"), maxLength: 2000 },
    { name: "outcome", label: t("Outcome"), type: "select", options: optionList(inspectionOutcomes, t) },
    { name: "findings", label: t("Findings"), type: "textarea", maxLength: 10000 },
    { name: "limitations", label: t("Limitations"), type: "textarea", maxLength: 5000 },
  ];
  return (
    <>
      <Intro>{t("Basic GlobxLink checks are recorded separately from specialist partner inspections. Neither is a technical certification.")}</Intro>
      {!closed && <ResourceForm title={t("Record inspection")} action={api(id, "inspections")} fields={fields} submitLabel={t("Save inspection")} />}
      <LoadError message={error?.message} />
      <Table head={[t("Type"), t("Scope / criteria"), t("Inspector"), t("Date"), t("Findings"), t("Outcome")]} empty={t("No inspections recorded yet.")}>
        {(data ?? []).map((item) => (
          <tr key={item.id}>
            <td><Pill value={item.phase1_type} label={t(item.phase1_type)} tone={item.phase1_type === "specialist_partner_inspection" ? "info" : "neutral"} /></td>
            <td className="text-cell">{item.inspection_scope}{item.inspection_criteria ? <><br /><small className="muted">{item.inspection_criteria}</small></> : null}</td>
            <td>{embeddedName(item.inspector) || item.inspector_name || "—"}{item.inspection_location ? <><br /><small className="muted">{item.inspection_location}</small></> : null}</td>
            <td>{formatDate(item.scheduled_date, locale)}</td>
            <td className="text-cell">{item.findings || "—"}{item.limitations ? <><br /><small className="muted">{t("Limitations")}: {item.limitations}</small></> : null}</td>
            <td>{closed ? <Pill value={item.outcome} label={t(item.outcome ?? "")} />
              : <StatusSelect label={t("Outcome")} action={api(id, "inspections", item.id)} field="outcome" value={item.outcome ?? ""} options={[["", t("Not recorded")], ...optionList(inspectionOutcomes, t)]} />}</td>
          </tr>
        ))}
      </Table>
    </>
  );
}

/* ------------------------------------------------------------------ issues */

async function issues({ id, t, locale, supabase, closed, orgOptions, userOptions }: SectionContext) {
  const { data, error } = await supabase.from("issues")
    .select("id,title,category,priority,status,next_action,due_date,resolution_notes,reopen_count,responsible_org:organizations!responsible_org_id(name,legal_name),owner:profiles!internal_owner_id(display_name),issue_updates(id,update_text,created_at)")
    .eq("transaction_id", id).order("created_at", { ascending: false });
  const fields: FieldSpec[] = [
    { name: "title", label: t("Issue"), required: true, maxLength: 500 },
    { name: "category", label: t("Category"), type: "select", options: optionList(issueCategories, t), required: true, defaultValue: "other" },
    { name: "priority", label: t("Severity"), type: "select", options: optionList(priorities, t), required: true, defaultValue: "normal" },
    { name: "due_date", label: t("Deadline"), type: "date", required: true },
    { name: "internal_owner_id", label: t("Internal owner"), type: "select", options: userOptions },
    { name: "responsible_org_id", label: t("Responsible organisation"), type: "select", options: orgOptions },
    { name: "next_action", label: t("Next action"), type: "textarea", required: true, maxLength: 5000 },
  ];
  return (
    <>
      <Intro>{t("Discrepancies and problems with a severity, an owner, the next action and a deadline. Resolving needs resolution notes; reopening keeps the history.")}</Intro>
      {!closed && <ResourceForm title={t("Raise issue")} action={api(id, "issues")} fields={fields} submitLabel={t("Raise issue")} />}
      <LoadError message={error?.message} />
      <Table head={[t("Issue"), t("Severity"), t("Owner / responsible"), t("Next action"), t("Deadline"), t("Status")]} empty={t("No issues raised.")}>
        {(data ?? []).map((item) => {
          const open = !["resolved", "closed"].includes(item.status);
          const late = open && isPast(item.due_date);
          const updates = (item.issue_updates ?? []) as Array<{ id: string; update_text: string; created_at: string }>;
          return (
            <tr key={item.id}>
              <td><strong>{item.title}</strong><br /><small className="muted">{t(item.category)}{item.reopen_count ? ` · ${t("reopened")} ×${item.reopen_count}` : ""}</small>
                {updates.length > 0 && (
                  <details className="inline-history"><summary>{updates.length} {t("updates")}</summary>
                    <ul>{updates.sort((a, b) => b.created_at.localeCompare(a.created_at)).map((entry) => <li key={entry.id}><small className="muted">{formatDateTime(entry.created_at, locale)}</small> {entry.update_text}</li>)}</ul>
                  </details>
                )}</td>
              <td><Pill value={item.priority} label={t(item.priority)} tone={item.priority === "critical" ? "bad" : item.priority === "high" ? "warn" : "neutral"} /></td>
              <td>{(item.owner as { display_name?: string } | null)?.display_name || "—"}<br /><small className="muted">{embeddedName(item.responsible_org) || ""}</small></td>
              <td className="text-cell">{item.next_action}{item.resolution_notes ? <><br /><small className="muted">{t("Resolution")}: {item.resolution_notes}</small></> : null}</td>
              <td className={late ? "overdue" : undefined}>{formatDate(item.due_date, locale)}</td>
              <td>{closed ? <Pill value={item.status} label={t(item.status)} />
                : <StatusSelect label={t("Status")} action={api(id, "issues", item.id)} field="status" value={item.status} options={optionList(issueStatuses, t)}
                  needsNote={item.resolution_notes ? [] : ["resolved", "closed"]} noteField="resolution_notes" noteLabel={t("Resolution notes")} />}</td>
            </tr>
          );
        })}
      </Table>
    </>
  );
}

/* --------------------------------------------------------------- decisions */

async function decisions({ id, t, locale, supabase, closed }: SectionContext) {
  const [{ data, error }, { data: issueRows }] = await Promise.all([
    supabase.from("decisions")
      .select("id,decision_title,decision_description,reason,decision_maker,decision_date,related_issue:issues!related_issue_id(title)")
      .eq("transaction_id", id).order("decision_date", { ascending: false }),
    supabase.from("issues").select("id,title").eq("transaction_id", id).order("created_at", { ascending: false }),
  ]);
  const fields: FieldSpec[] = [
    { name: "decision_title", label: t("Decision"), required: true, maxLength: 500 },
    { name: "decision_date", label: t("Decided on"), type: "datetime" },
    { name: "reason", label: t("Rationale"), type: "textarea", required: true, maxLength: 5000 },
    { name: "decision_description", label: t("Details"), type: "textarea", maxLength: 5000 },
    { name: "related_issue_id", label: t("Related issue"), type: "select", options: (issueRows ?? []).map((item) => [item.id, item.title] as [string, string]) },
  ];
  return (
    <>
      <Intro>{t("Documented decisions with their rationale and who made them.")}</Intro>
      {!closed && <ResourceForm title={t("Record decision")} action={api(id, "decisions")} fields={fields} submitLabel={t("Save decision")} />}
      <LoadError message={error?.message} />
      <Table head={[t("Decision"), t("Rationale"), t("Related issue"), t("Decided by"), t("Date")]} empty={t("No decisions recorded.")}>
        {(data ?? []).map((item) => (
          <tr key={item.id}>
            <td><strong>{item.decision_title}</strong>{item.decision_description && item.decision_description !== item.decision_title ? <><br /><small className="muted">{item.decision_description}</small></> : null}</td>
            <td className="text-cell">{item.reason}</td>
            <td>{(item.related_issue as { title?: string } | null)?.title || "—"}</td>
            <td>{item.decision_maker}</td>
            <td>{formatDate(item.decision_date, locale)}</td>
          </tr>
        ))}
      </Table>
    </>
  );
}

export const sections: Record<TabKey, (context: SectionContext) => Promise<ReactNode>> = {
  overview, parties, requirements, evidence, documents, checklist, assessment, milestones, tasks, timeline, inspections, issues, decisions,
};
