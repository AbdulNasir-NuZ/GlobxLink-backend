import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase-server";
import { getAdminLanguage, languageLocale, translate } from "@/lib/admin-i18n";

async function updateTransaction(id: string, formData: FormData) {
  "use server";
  const supabase = await createServerSupabase();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/login");
  await supabase.from("transactions").update({
    stage: String(formData.get("stage")),
    status: String(formData.get("status")),
    updated_at: new Date().toISOString(),
  }).eq("id", id);
  await supabase.from("audit_log").insert({
    actor_id: auth.user.id,
    entity_type: "transaction",
    entity_id: id,
    action: "updated",
  });
  revalidatePath(`/admin/transactions/${id}`);
}

export default async function TransactionDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const language = await getAdminLanguage();
  const t = (text: string) => translate(language, text);
  const supabase = await createServerSupabase();
  const [{ data: transaction }, { data: milestones }, { data: documents }, { data: tasks }] = await Promise.all([
    supabase.from("transactions").select("*").eq("id", id).maybeSingle(),
    supabase.from("milestones").select("name,planned_date,status,responsible_party").eq("transaction_id", id).order("planned_date"),
    supabase.from("documents").select("id,name,review_status,restricted,created_at").eq("transaction_id", id).order("created_at"),
    supabase.from("tasks").select("id,title,due_date,priority,status").eq("transaction_id", id).order("due_date"),
  ]);

  if (!transaction) return <div><h1>{t("Transaction not found")}</h1></div>;

  return (
    <div>
      <header className="page-header"><div><span className="eyebrow">{t("Transaction")}</span><h1>{transaction.reference}</h1></div></header>
      <form action={updateTransaction.bind(null, id)} className="form-grid">
        <label>{t("Stage")}<select name="stage" defaultValue={transaction.stage}><option value="verify">{t("Verify")}</option><option value="structure">{t("Structure")}</option><option value="track">{t("Track")}</option><option value="coordinate">{t("Coordinate")}</option></select></label>
        <label>{t("Status")}<select name="status" defaultValue={transaction.status}><option value="active">{t("Active")}</option><option value="on_hold">{t("On hold")}</option><option value="completed">{t("Completed")}</option><option value="closed">{t("Closed")}</option></select></label>
        <button className="primary-button full" type="submit">{t("Save changes")}</button>
      </form>

      <section className="metric-grid" style={{ gridTemplateColumns: "repeat(3, minmax(0, 1fr))", marginBottom: 18 }}>
        <article><span>{t("Product")}</span><strong style={{ fontSize: 16 }}>{transaction.product || "-"}</strong></article>
        <article><span>{t("Corridor")}</span><strong style={{ fontSize: 16 }}>{transaction.corridor || "-"}</strong></article>
        <article><span>{t("Sector")}</span><strong style={{ fontSize: 16 }}>{transaction.sector || "-"}</strong></article>
      </section>

      <h2>{t("Milestones")}</h2>
      <div className="data-card" style={{ marginBottom: 18 }}>
        <table className="data-table"><thead><tr><th>{t("Name")}</th><th>{t("Planned")}</th><th>{t("Responsible")}</th><th>{t("Status")}</th></tr></thead><tbody>
          {(milestones || []).map((item, index) => <tr key={index}><td>{item.name}</td><td>{item.planned_date || "-"}</td><td>{item.responsible_party || "-"}</td><td><span className="status">{t(item.status)}</span></td></tr>)}
        </tbody></table>
      </div>

      <h2>{t("Tasks")}</h2>
      <div className="data-card" style={{ marginBottom: 18 }}>
        <table className="data-table"><thead><tr><th>{t("Task")}</th><th>{t("Due")}</th><th>{t("Priority")}</th><th>{t("Status")}</th></tr></thead><tbody>
          {(tasks || []).map((item) => <tr key={item.id}><td>{item.title}</td><td>{item.due_date ? new Date(item.due_date).toLocaleDateString(languageLocale(language)) : "-"}</td><td>{t(item.priority)}</td><td><span className="status">{t(item.status)}</span></td></tr>)}
        </tbody></table>
      </div>

      <h2>{t("Documents")}</h2>
      <div className="data-card">
        <table className="data-table"><thead><tr><th>{t("Name")}</th><th>{t("Review status")}</th><th>{t("Restriction")}</th><th>{t("Recorded")}</th></tr></thead><tbody>
          {(documents || []).map((item) => <tr key={item.id}><td>{item.name}</td><td>{t(item.review_status)}</td><td>{item.restricted ? t("Restricted") : t("Standard")}</td><td>{new Date(item.created_at).toLocaleDateString(languageLocale(language))}</td></tr>)}
        </tbody></table>
      </div>
    </div>
  );
}
