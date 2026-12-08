import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import Link from "next/link";
import { createServerSupabase } from "@/lib/supabase-server";
import { getAdminLanguage, languageLocale, translate } from "@/lib/admin-i18n";
import { describeDatabaseError } from "@/lib/db-errors";
import { requireAdminAction } from "@/lib/admin-action";
import { corridorLabel, corridorOptions, embeddedName, formatDate, isPast, stages } from "@/lib/format";
import { optionList, transactionStatuses } from "@/lib/options";
import FormError from "../FormError";
import { EmptyRow, FilterBar, PageHeader, Pagination, Pill, pageNumber, searchTerm } from "../ui/parts";

const uuidPattern = /^[0-9a-f-]{36}$/i;
const PAGE_SIZE = 25;

async function createTransaction(formData: FormData) {
  "use server";
  const { supabase, user } = await requireAdminAction();
  const auth = { user };
  const text =(field: string, max: number) => String(formData.get(field) || "").trim().slice(0, max) || null;
  const product = text("product", 200);
  if (!product) redirect(`/admin/transactions?new=1&error=${encodeURIComponent("Enter the product.")}`);
  const organization = (field: string) => {
    const value = String(formData.get(field) || "");
    return uuidPattern.test(value) ? value : null;
  };
  const direction = String(formData.get("corridor_direction") || "other");
  const corridorDirection = corridorOptions.some(([value]) => value === direction) ? direction : "other";
  const quantity = Number(formData.get("quantity"));
  const target = String(formData.get("target_completion_date") || "");
  const enquiryId = organization("enquiry_id");
  // New transactions start as drafts; they become active from the record page once a buyer is set.
  const { data, error } = await supabase.from("transactions").insert({
    title: text("title", 200) ?? product,
    product,
    product_name: product,
    buyer_id: organization("buyer_id"),
    supplier_id: organization("supplier_id"),
    checklist_template_id: organization("checklist_template_id"),
    enquiry_id: enquiryId,
    created_by: auth.user.id,
    updated_by: auth.user.id,
    internal_owner: auth.user.id,
    corridor_direction: corridorDirection,
    corridor: corridorDirection === "other" ? text("corridor", 100) : corridorLabel(corridorDirection),
    origin_country: text("origin_country", 100),
    destination_country: text("destination_country", 100),
    sector: text("sector", 100),
    quantity: Number.isFinite(quantity) && quantity > 0 ? quantity : null,
    quantity_unit: text("quantity_unit", 40),
    target_completion_date: /^\d{4}-\d{2}-\d{2}$/.test(target) ? target : null,
    start_date: new Date().toISOString().slice(0, 10),
  }).select("id").single();
  if (error) {
    redirect(`/admin/transactions?new=1&error=${encodeURIComponent(describeDatabaseError(error, `The transaction could not be created: ${error.message}`))}`);
  }
  if (enquiryId) {
    await supabase.from("public_enquiries").update({ status: "qualified" }).eq("id", enquiryId).in("status", ["new", "reviewing"]);
    revalidatePath("/admin/enquiries");
  }
  revalidatePath("/admin/transactions");
  revalidatePath("/admin");
  redirect(`/admin/transactions/${data.id}?saved=1`);
}

type Search = { error?: string; new?: string; q?: string; status?: string; stage?: string; corridor?: string; page?: string; archived?: string; enquiry?: string; product?: string; buyer?: string; supplier?: string };

export default async function TransactionsPage({ searchParams }: { searchParams: Promise<Search> }) {
  const params = await searchParams;
  const language = await getAdminLanguage();
  const t = (text: string) => translate(language, text);
  const locale = languageLocale(language);
  const supabase = await createServerSupabase();
  const page = pageNumber(params.page);
  const term = searchTerm(params.q);

  let query = supabase
    .from("transactions")
    .select("id,reference,title,product,corridor,corridor_direction,sector,current_stage,stage,status,target_completion_date,updated_at,archived_at,buyer:organizations!buyer_id(name,legal_name),supplier:organizations!supplier_id(name,legal_name)", { count: "exact" })
    .order("updated_at", { ascending: false })
    .range((page - 1) * PAGE_SIZE, page * PAGE_SIZE - 1);
  if (params.archived !== "1") query = query.is("archived_at", null);
  if (term) query = query.or(`reference.ilike.%${term}%,title.ilike.%${term}%,product.ilike.%${term}%,sector.ilike.%${term}%`);
  if (params.status && (transactionStatuses as readonly string[]).includes(params.status)) query = query.eq("status", params.status);
  if (params.stage && (stages as readonly string[]).includes(params.stage)) query = query.eq("current_stage", params.stage);
  if (params.corridor && corridorOptions.some(([value]) => value === params.corridor)) query = query.eq("corridor_direction", params.corridor);

  const [{ data: transactions, count, error: listError }, { data: organizations }, { data: templates }] = await Promise.all([
    query,
    supabase.from("organizations").select("id,legal_name,name,phase1_type").is("archived_at", null).in("phase1_type", ["buyer", "supplier"]).order("name").limit(1000),
    supabase.from("checklist_templates").select("id,name,version,corridor,sector").eq("is_active", true).order("name"),
  ]);
  const buyers = (organizations || []).filter((item) => item.phase1_type === "buyer");
  const suppliers = (organizations || []).filter((item) => item.phase1_type === "supplier");
  const showForm = params.new === "1" || Boolean(params.error);

  return (
    <div>
      <PageHeader eyebrow={t("Trade coordination")} title={t("Transactions")} intro={t("Every coordinated trade has one record. Open a record to manage its parties, requirements, evidence, documents, milestones, tasks and issues.")}
        actions={<Link className="primary-button" href="/admin/transactions?new=1#new">{t("New transaction")}</Link>} />
      <FormError message={params.error} />
      <details className="form-panel" id="new" open={showForm}>
        <summary><span className="plus" aria-hidden="true">+</span>{t("New transaction")}</summary>
        <form action={createTransaction} className="form-grid">
          {params.enquiry && uuidPattern.test(params.enquiry) ? <input type="hidden" name="enquiry_id" value={params.enquiry} /> : null}
          <label><span>{t("Product")} <b className="req">*</b></span><input name="product" required maxLength={200} defaultValue={params.product ?? ""} /></label>
          <label><span>{t("Title")}</span><input name="title" maxLength={200} placeholder={t("Defaults to the product")} /></label>
          <label><span>{t("Buyer")}</span><select name="buyer_id" defaultValue={params.buyer ?? ""}><option value="">—</option>{buyers.map((item) => <option key={item.id} value={item.id}>{item.legal_name || item.name}</option>)}</select>
            <small className="hint">{t("Needed before the transaction becomes active.")} <Link href="/admin/organizations?new=1">{t("Add organisation")}</Link></small></label>
          <label><span>{t("Supplier")}</span><select name="supplier_id" defaultValue={params.supplier ?? ""}><option value="">—</option>{suppliers.map((item) => <option key={item.id} value={item.id}>{item.legal_name || item.name}</option>)}</select></label>
          <label><span>{t("Corridor")}</span><select name="corridor_direction" defaultValue="turkiye_to_africa">{corridorOptions.map(([value, label]) => <option key={value} value={value}>{t(label)}</option>)}</select></label>
          <label><span>{t("Corridor (if other)")}</span><input name="corridor" maxLength={100} /></label>
          <label><span>{t("Origin country")}</span><input name="origin_country" maxLength={100} /></label>
          <label><span>{t("Destination country")}</span><input name="destination_country" maxLength={100} /></label>
          <label><span>{t("Sector")}</span><input name="sector" maxLength={100} placeholder={t("e.g. Packaging & industrial supplies")} /></label>
          <label><span>{t("Target completion")}</span><input name="target_completion_date" type="date" /></label>
          <label><span>{t("Quantity")}</span><input name="quantity" type="number" min="0" step="any" /></label>
          <label><span>{t("Unit")}</span><input name="quantity_unit" maxLength={40} placeholder={t("e.g. tonnes, pallets")} /></label>
          <label className="full"><span>{t("Checklist template")}</span><select name="checklist_template_id" defaultValue=""><option value="">{t("None")}</option>{(templates ?? []).map((item) => <option key={item.id} value={item.id}>{item.name} v{item.version}{item.corridor ? ` · ${item.corridor}` : ""}</option>)}</select>
            <small className="hint">{t("The template's items are copied to the new transaction.")}</small></label>
          <div className="form-actions full"><span className="muted">{t("A reference such as GXL-2026-0001 is generated automatically.")}</span><button className="primary-button" type="submit">{t("Create transaction")}</button></div>
        </form>
      </details>

      <FilterBar basePath="/admin/transactions" values={params as Record<string, string | undefined>} fields={[
        { kind: "search", name: "q", label: t("Search"), placeholder: t("Search reference, title, product or sector") },
        { kind: "select", name: "status", label: t("Status"), options: optionList(transactionStatuses, t) },
        { kind: "select", name: "stage", label: t("Stage"), options: optionList(stages, t) },
        { kind: "select", name: "corridor", label: t("Corridor"), options: corridorOptions.map(([value, label]) => [value, t(label)] as [string, string]) },
      ]} />
      {listError ? <p className="form-error" role="alert">{t("Transactions could not be loaded")}: {listError.message}</p> : null}
      <div className="data-card">
        <table className="data-table">
          <thead><tr><th>{t("Reference")}</th><th>{t("Buyer → supplier")}</th><th>{t("Corridor")}</th><th>{t("Stage")}</th><th>{t("Status")}</th><th>{t("Target")}</th><th>{t("Updated")}</th></tr></thead>
          <tbody>
            {(transactions ?? []).map((item) => {
              const stage = item.current_stage || item.stage;
              const index = (stages as readonly string[]).indexOf(stage);
              const late = isPast(item.target_completion_date) && !["completed", "closed", "cancelled"].includes(item.status);
              return (
                <tr key={item.id} className={item.archived_at ? "archived" : undefined}>
                  <td><Link className="ref-link" href={`/admin/transactions/${item.id}`}>{item.reference}</Link><br /><span className="cell-sub">{item.title || item.product || "—"}</span></td>
                  <td>{embeddedName(item.buyer) ?? <span className="muted">{t("No buyer")}</span>}<br /><span className="cell-sub">→ {embeddedName(item.supplier) ?? t("No supplier")}</span></td>
                  <td>{corridorLabel(item.corridor_direction, item.corridor)}{item.sector ? <><br /><span className="cell-sub">{item.sector}</span></> : null}</td>
                  <td><span className="mini-stages" aria-label={t(stage)}>{stages.map((name, position) => <i key={name} className={position <= index ? "on" : undefined} />)}</span> {t(stage)}</td>
                  <td><Pill value={item.status} label={t(item.status)} /></td>
                  <td className={late ? "overdue" : undefined}>{formatDate(item.target_completion_date, locale)}</td>
                  <td>{formatDate(item.updated_at, locale)}</td>
                </tr>
              );
            })}
            {!transactions?.length && !listError && (
              <EmptyRow colSpan={7}>{term || params.status || params.stage || params.corridor ? t("No transactions match these filters.") : <>{t("No transactions yet.")} <Link href="/admin/transactions?new=1#new">{t("Create the first one")}</Link></>}</EmptyRow>
            )}
          </tbody>
        </table>
      </div>
      <Pagination basePath="/admin/transactions" params={params as Record<string, string | undefined>} page={page} pageSize={PAGE_SIZE} total={count ?? 0} />
    </div>
  );
}
