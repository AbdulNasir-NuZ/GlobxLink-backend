import Link from "next/link";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase-server";
import { getAdminLanguage, languageLocale, translate } from "@/lib/admin-i18n";
import { describeDatabaseError } from "@/lib/db-errors";
import { requireAdminAction } from "@/lib/admin-action";
import { canTransition, isTransactionStatus, nextStatuses } from "@/lib/transaction-lifecycle";
import { corridorLabel, corridorOptions, embeddedName, formatDate, stages } from "@/lib/format";
import FormError from "../../FormError";
import { Pill } from "../../ui/parts";
import { sections, type SectionContext, type TabKey } from "./sections";

const uuidPattern = /^[0-9a-f-]{36}$/i;
const dateText = (value: FormDataEntryValue | null) => {
  const text = String(value || "");
  return /^\d{4}-\d{2}-\d{2}$/.test(text) ? text : null;
};

async function updateTransaction(id: string, formData: FormData) {
  "use server";
  const { supabase, user } = await requireAdminAction();
  const auth = { user };
  const page =`/admin/transactions/${id}`;
  const fail = (message: string): never => redirect(`${page}?error=${encodeURIComponent(message)}`);

  const { data: current, error: currentError } = await supabase.from("transactions")
    .select("status").eq("id", id).maybeSingle();
  if (currentError || !current) fail("The transaction could not be loaded.");

  const stage = String(formData.get("stage") || "");
  const status = String(formData.get("status") || "");
  if (!(stages as readonly string[]).includes(stage) || !isTransactionStatus(status)) fail("Choose a valid stage and status.");
  if (!canTransition(current!.status, status)) {
    fail(`A transaction cannot move from ${current!.status.replaceAll("_", " ")} to ${status.replaceAll("_", " ")}.`);
  }
  const organization = (field: string) => {
    const value = String(formData.get(field) || "");
    return uuidPattern.test(value) ? value : null;
  };
  const text = (field: string, max: number) => String(formData.get(field) || "").trim().slice(0, max) || null;
  const product = text("product", 200);
  if (!product) fail("Enter the product.");
  const direction = String(formData.get("corridor_direction") || "other");
  const corridorDirection = corridorOptions.some(([value]) => value === direction) ? direction : "other";
  const corridorText = text("corridor", 100);

  if (status === "active" && !organization("buyer_id")) fail("Select a buyer before the transaction becomes active.");
  if (status === "completed" && !dateText(formData.get("actual_completion_date"))) fail("Enter the completion date before marking the transaction completed.");
  if (status === "cancelled" && !text("cancellation_reason", 2000)) fail("Enter a cancellation reason before cancelling the transaction.");

  // The database audits the change and writes the timeline entry itself.
  const { error } = await supabase.from("transactions").update({
    title: text("title", 200) ?? product,
    product,
    product_name: product,
    stage,
    current_stage: stage,
    status,
    buyer_id: organization("buyer_id"),
    supplier_id: organization("supplier_id"),
    corridor_direction: corridorDirection,
    corridor: corridorDirection === "other" ? corridorText : corridorLabel(corridorDirection),
    origin_country: text("origin_country", 100),
    destination_country: text("destination_country", 100),
    sector: text("sector", 100),
    target_completion_date: dateText(formData.get("target_completion_date")),
    actual_completion_date: dateText(formData.get("actual_completion_date")),
    cancellation_reason: text("cancellation_reason", 2000),
    updated_by: auth.user.id,
  }).eq("id", id);
  if (error) fail(describeDatabaseError(error, "The transaction could not be updated."));
  revalidatePath(page);
  redirect(`${page}?saved=1`);
}

const tabs: Array<{ key: TabKey; label: string; table?: string; filter?: "parties" | "requirements" }> = [
  { key: "overview", label: "Overview" },
  { key: "parties", label: "Parties", table: "transaction_parties", filter: "parties" },
  { key: "requirements", label: "Requirements", table: "requirements", filter: "requirements" },
  { key: "evidence", label: "Evidence", table: "verifications" },
  { key: "documents", label: "Documents", table: "documents" },
  { key: "checklist", label: "Checklist", table: "transaction_checklist_items" },
  { key: "assessment", label: "Assessment", table: "assessments" },
  { key: "milestones", label: "Milestones", table: "milestones" },
  { key: "tasks", label: "Tasks", table: "tasks" },
  { key: "timeline", label: "Timeline", table: "transaction_events" },
  { key: "inspections", label: "Inspections", table: "inspections" },
  { key: "issues", label: "Issues", table: "issues" },
  { key: "decisions", label: "Decisions", table: "decisions" },
];

export default async function TransactionDetail({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string; tab?: string; saved?: string }>;
}) {
  const { id } = await params;
  const { error, tab: requestedTab, saved } = await searchParams;
  const language = await getAdminLanguage();
  const t = (text: string) => translate(language, text);
  if (!uuidPattern.test(id)) return <div><h1>{t("Transaction not found")}</h1></div>;
  const tab: TabKey = tabs.some((item) => item.key === requestedTab) ? requestedTab as TabKey : "overview";
  const supabase = await createServerSupabase();

  const [{ data: transaction, error: loadError }, { data: organizations }, { data: profiles }, counts] = await Promise.all([
    supabase.from("transactions")
      .select("*, buyer:organizations!buyer_id(id,name,legal_name,country), supplier:organizations!supplier_id(id,name,legal_name,country), owner:profiles!internal_owner(display_name)")
      .eq("id", id).maybeSingle(),
    supabase.from("organizations").select("id,name,legal_name,phase1_type,country").is("archived_at", null).order("name").limit(1000),
    supabase.from("profiles").select("id,display_name,role,active").eq("active", true).order("display_name"),
    Promise.all(tabs.map((item) => {
      if (!item.table) return Promise.resolve(null);
      let query = supabase.from(item.table).select("id", { count: "exact", head: true }).eq("transaction_id", id);
      if (item.filter === "parties") query = query.is("archived_at", null);
      if (item.filter === "requirements") query = query.neq("phase1_status", "superseded");
      return query.then((result) => result.count ?? 0);
    })),
  ]);

  if (loadError) {
    return <div><h1>{t("Transaction could not be loaded")}</h1><p className="form-error">{loadError.message}</p></div>;
  }
  if (!transaction) {
    return <div><h1>{t("Transaction not found")}</h1><p><Link href="/admin/transactions">{t("Back to transactions")}</Link></p></div>;
  }

  const locale = languageLocale(language);
  const currentStage = transaction.current_stage || transaction.stage;
  const stageIndex = (stages as readonly string[]).indexOf(currentStage);
  const orgOptions = (organizations ?? []).map((item) => [item.id, `${item.legal_name || item.name}${item.phase1_type ? ` · ${t(item.phase1_type)}` : ""}`] as [string, string]);
  const userOptions = (profiles ?? []).map((item) => [item.id, item.display_name || item.id.slice(0, 8)] as [string, string]);
  const closed = transaction.status === "closed";
  const buyerName = embeddedName(transaction.buyer);
  const supplierName = embeddedName(transaction.supplier);
  const ownerName = (transaction.owner as { display_name?: string | null } | null)?.display_name ?? null;

  const context: SectionContext = {
    id, t, locale, supabase, closed, orgOptions, userOptions, transaction,
  };
  const content = tab === "overview" ? null : await sections[tab](context);
  const statusOptions = [transaction.status as string, ...nextStatuses(transaction.status)];
  const buyers = (organizations ?? []).filter((item) => item.phase1_type === "buyer" || item.id === transaction.buyer_id);
  const suppliers = (organizations ?? []).filter((item) => item.phase1_type === "supplier" || item.id === transaction.supplier_id);

  return (
    <div>
      <nav className="breadcrumb" aria-label="Breadcrumb"><Link href="/admin/transactions">{t("Transactions")}</Link><span aria-hidden="true">/</span><span>{transaction.reference}</span></nav>
      <header className="record-header">
        <div className="record-title">
          <span className="eyebrow">{transaction.reference}</span>
          <h1>{transaction.title || transaction.product || transaction.reference}</h1>
          <div className="record-pills">
            <Pill value={transaction.status} label={t(transaction.status)} />
            <span className="muted">{corridorLabel(transaction.corridor_direction, transaction.corridor)}</span>
            {transaction.sector ? <span className="muted">· {transaction.sector}</span> : null}
          </div>
        </div>
        <div className="header-actions">
          <a className="secondary-button" href={`/workspace?transaction=${id}#record`}>{t("View in workspace")}</a>
          <a className="secondary-button" href={`/api/transactions/${id}/export`} download>{t("Export JSON / CSV")}</a>
        </div>
      </header>

      <ol className="stage-track" aria-label={t("Coordination stage")}>
        {stages.map((stage, index) => (
          <li key={stage} className={index < stageIndex ? "done" : index === stageIndex ? "current" : undefined} aria-current={index === stageIndex ? "step" : undefined}>
            <span className="stage-num">{index < stageIndex ? "✓" : index + 1}</span>{t(stage)}
          </li>
        ))}
      </ol>

      <dl className="fact-grid">
        <div><dt>{t("Buyer")}</dt><dd>{buyerName ?? <span className="muted">{t("Not set")}</span>}</dd></div>
        <div><dt>{t("Supplier")}</dt><dd>{supplierName ?? <span className="muted">{t("Not set")}</span>}</dd></div>
        <div><dt>{t("Product")}</dt><dd>{transaction.product || transaction.product_name || "—"}</dd></div>
        <div><dt>{t("Internal owner")}</dt><dd>{ownerName ?? "—"}</dd></div>
        <div><dt>{t("Target completion")}</dt><dd>{formatDate(transaction.target_completion_date, locale)}</dd></div>
        <div><dt>{t("Last updated")}</dt><dd>{formatDate(transaction.updated_at, locale)}</dd></div>
      </dl>

      <nav className="tabs" aria-label={t("Transaction sections")}>
        {tabs.map((item, index) => (
          <Link key={item.key} href={item.key === "overview" ? `/admin/transactions/${id}` : `/admin/transactions/${id}?tab=${item.key}`}
            className={item.key === tab ? "active" : undefined} aria-current={item.key === tab ? "page" : undefined} scroll={false}>
            {t(item.label)}{counts[index] !== null ? <span className="tab-count">{counts[index]}</span> : null}
          </Link>
        ))}
      </nav>

      <FormError message={error} />
      {saved && !error ? <p className="form-notice" role="status">{t("Changes saved.")}</p> : null}
      {closed ? <p className="setup-warning">{t("This transaction is closed and can no longer be changed.")}</p> : null}

      {tab === "overview" ? (
        <>
          {await sections.overview(context)}
          {!closed && (
            <details className="form-panel" open={Boolean(error)}>
              <summary><span className="plus" aria-hidden="true">✎</span>{t("Edit transaction details")}</summary>
              <form action={updateTransaction.bind(null, id)} className="form-grid">
                <label><span>{t("Product")} <b className="req">*</b></span><input name="product" required maxLength={200} defaultValue={transaction.product ?? transaction.product_name ?? ""} /></label>
                <label><span>{t("Title")}</span><input name="title" maxLength={200} defaultValue={transaction.title ?? ""} /></label>
                <label><span>{t("Stage")}</span><select name="stage" defaultValue={currentStage}>{stages.map((stage) => <option key={stage} value={stage}>{t(stage)}</option>)}</select></label>
                <label><span>{t("Status")}</span><select name="status" defaultValue={transaction.status}>{statusOptions.map((status) => <option key={status} value={status}>{t(status)}</option>)}</select><small className="hint">{t("Only moves allowed from the current status are listed.")}</small></label>
                <label><span>{t("Buyer")}</span><select name="buyer_id" defaultValue={transaction.buyer_id ?? ""}><option value="">—</option>{buyers.map((item) => <option key={item.id} value={item.id}>{item.legal_name || item.name}</option>)}</select><small className="hint">{t("Required before the transaction becomes active.")}</small></label>
                <label><span>{t("Supplier")}</span><select name="supplier_id" defaultValue={transaction.supplier_id ?? ""}><option value="">—</option>{suppliers.map((item) => <option key={item.id} value={item.id}>{item.legal_name || item.name}</option>)}</select></label>
                <label><span>{t("Corridor")}</span><select name="corridor_direction" defaultValue={transaction.corridor_direction ?? "other"}>{corridorOptions.map(([value, label]) => <option key={value} value={value}>{t(label)}</option>)}</select></label>
                <label><span>{t("Corridor (if other)")}</span><input name="corridor" maxLength={100} defaultValue={transaction.corridor_direction === "other" ? transaction.corridor ?? "" : ""} /></label>
                <label><span>{t("Origin country")}</span><input name="origin_country" maxLength={100} defaultValue={transaction.origin_country ?? ""} /></label>
                <label><span>{t("Destination country")}</span><input name="destination_country" maxLength={100} defaultValue={transaction.destination_country ?? ""} /></label>
                <label><span>{t("Sector")}</span><input name="sector" maxLength={100} defaultValue={transaction.sector ?? ""} /></label>
                <label><span>{t("Target completion")}</span><input name="target_completion_date" type="date" defaultValue={transaction.target_completion_date ?? ""} /></label>
                <label><span>{t("Completion date")}</span><input name="actual_completion_date" type="date" defaultValue={transaction.actual_completion_date ?? ""} /><small className="hint">{t("Required to mark the transaction completed.")}</small></label>
                <label><span>{t("Cancellation reason")}</span><input name="cancellation_reason" maxLength={2000} defaultValue={transaction.cancellation_reason ?? ""} /><small className="hint">{t("Required to cancel.")}</small></label>
                <div className="form-actions full"><span /><button className="primary-button" type="submit">{t("Save changes")}</button></div>
              </form>
            </details>
          )}
        </>
      ) : content}
    </div>
  );
}
