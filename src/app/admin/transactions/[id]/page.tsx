import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase-server";
import { getAdminLanguage, languageLocale, translate } from "@/lib/admin-i18n";
import { describeDatabaseError } from "@/lib/db-errors";
import { canTransition, isTransactionStatus, nextStatuses } from "@/lib/transaction-lifecycle";
import FormError from "../../FormError";

const stages = ["verify", "structure", "track", "coordinate"] as const;
const uuidPattern = /^[0-9a-f-]{36}$/i;

async function updateTransaction(id: string, formData: FormData) {
  "use server";
  const supabase = await createServerSupabase();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/login");
  const page = `/admin/transactions/${id}`;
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
  const completionDate = String(formData.get("actual_completion_date") || "");
  const cancellationReason = String(formData.get("cancellation_reason") || "").trim();

  // The database audits the change and writes the timeline entry itself.
  const { error } = await supabase.from("transactions").update({
    stage,
    current_stage: stage,
    status,
    buyer_id: organization("buyer_id"),
    supplier_id: organization("supplier_id"),
    actual_completion_date: /^\d{4}-\d{2}-\d{2}$/.test(completionDate) ? completionDate : null,
    cancellation_reason: cancellationReason || null,
    updated_by: auth.user.id,
  }).eq("id", id);
  if (error) fail(describeDatabaseError(error, "The transaction could not be updated."));
  revalidatePath(page);
  redirect(page);
}

export default async function TransactionDetail({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const { id } = await params;
  const { error } = await searchParams;
  const language = await getAdminLanguage();
  const t = (text: string) => translate(language, text);
  if (!uuidPattern.test(id)) return <div><h1>{t("Transaction not found")}</h1></div>;
  const supabase = await createServerSupabase();
  const [{ data: transaction }, { data: milestones }, { data: documents }, { data: tasks }, { data: organizations }] = await Promise.all([
    supabase.from("transactions").select("*").eq("id", id).maybeSingle(),
    supabase.from("milestones").select("id,title,name,due_date,planned_date,phase1_status,status,responsible_party,responsible_org:organizations(name)").eq("transaction_id", id).order("due_date"),
    supabase.from("documents").select("id,document_name,name,review_status,is_restricted,uploaded_at,created_at").eq("transaction_id", id).order("uploaded_at"),
    supabase.from("tasks").select("id,title,due_on,due_date,priority,phase1_status,status").eq("transaction_id", id).order("due_on"),
    supabase.from("organizations").select("id,legal_name,name,phase1_type").in("phase1_type", ["buyer", "supplier"]).order("name").limit(500),
  ]);

  if (!transaction) return <div><h1>{t("Transaction not found")}</h1></div>;

  const currentStage = transaction.current_stage || transaction.stage;
  const statusOptions = [transaction.status as string, ...nextStatuses(transaction.status)];
  const buyers = (organizations || []).filter((item) => item.phase1_type === "buyer");
  const suppliers = (organizations || []).filter((item) => item.phase1_type === "supplier");
  const locale = languageLocale(language);
  const day = (value: string | null) => (value ? new Date(value).toLocaleDateString(locale) : "-");

  return (
    <div>
      <header className="page-header"><div><span className="eyebrow">{t("Transaction")}</span><h1>{transaction.reference}</h1></div></header>
      <FormError message={error} />
      {transaction.status === "closed" ? (
        <p className="form-grid">{t("Closed")} — {t("This transaction is closed and can no longer be changed.")}</p>
      ) : (
        <form action={updateTransaction.bind(null, id)} className="form-grid">
          <label>{t("Stage")}<select name="stage" defaultValue={currentStage}>{stages.map((stage) => <option key={stage} value={stage}>{t(stage)}</option>)}</select></label>
          <label>{t("Status")}<select name="status" defaultValue={transaction.status}>{statusOptions.map((status) => <option key={status} value={status}>{t(status)}</option>)}</select></label>
          <label>{t("Buyer")}<select name="buyer_id" defaultValue={transaction.buyer_id ?? ""}><option value="">-</option>{buyers.map((item) => <option key={item.id} value={item.id}>{item.legal_name || item.name}</option>)}</select></label>
          <label>{t("Supplier")}<select name="supplier_id" defaultValue={transaction.supplier_id ?? ""}><option value="">-</option>{suppliers.map((item) => <option key={item.id} value={item.id}>{item.legal_name || item.name}</option>)}</select></label>
          <label>{t("Completion date")}<input name="actual_completion_date" type="date" defaultValue={transaction.actual_completion_date ?? ""} /></label>
          <label>{t("Cancellation reason")}<input name="cancellation_reason" maxLength={2000} defaultValue={transaction.cancellation_reason ?? ""} /></label>
          <button className="primary-button full" type="submit">{t("Save changes")}</button>
        </form>
      )}

      <section className="metric-grid" style={{ gridTemplateColumns: "repeat(3, minmax(0, 1fr))", marginBottom: 18 }}>
        <article><span>{t("Product")}</span><strong style={{ fontSize: 16 }}>{transaction.product || "-"}</strong></article>
        <article><span>{t("Corridor")}</span><strong style={{ fontSize: 16 }}>{transaction.corridor || "-"}</strong></article>
        <article><span>{t("Sector")}</span><strong style={{ fontSize: 16 }}>{transaction.sector || "-"}</strong></article>
      </section>

      <h2>{t("Milestones")}</h2>
      <div className="data-card" style={{ marginBottom: 18 }}>
        <table className="data-table"><thead><tr><th>{t("Name")}</th><th>{t("Planned")}</th><th>{t("Responsible")}</th><th>{t("Status")}</th></tr></thead><tbody>
          {(milestones || []).map((item) => {
            const organization = item.responsible_org as unknown as { name: string | null } | null;
            return <tr key={item.id}><td>{item.title || item.name}</td><td>{item.due_date || item.planned_date || "-"}</td><td>{organization?.name || item.responsible_party || "-"}</td><td><span className="status">{t(item.phase1_status || item.status)}</span></td></tr>;
          })}
        </tbody></table>
      </div>

      <h2>{t("Tasks")}</h2>
      <div className="data-card" style={{ marginBottom: 18 }}>
        <table className="data-table"><thead><tr><th>{t("Task")}</th><th>{t("Due")}</th><th>{t("Priority")}</th><th>{t("Status")}</th></tr></thead><tbody>
          {(tasks || []).map((item) => <tr key={item.id}><td>{item.title}</td><td>{day(item.due_on || item.due_date)}</td><td>{t(item.priority)}</td><td><span className="status">{t(item.phase1_status || item.status)}</span></td></tr>)}
        </tbody></table>
      </div>

      <h2>{t("Documents")}</h2>
      <div className="data-card">
        <table className="data-table"><thead><tr><th>{t("Name")}</th><th>{t("Review status")}</th><th>{t("Restriction")}</th><th>{t("Recorded")}</th></tr></thead><tbody>
          {(documents || []).map((item) => <tr key={item.id}><td>{item.document_name || item.name}</td><td>{t(item.review_status)}</td><td>{item.is_restricted ? t("Restricted") : t("Standard")}</td><td>{day(item.uploaded_at || item.created_at)}</td></tr>)}
        </tbody></table>
      </div>
    </div>
  );
}
