import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import Link from "next/link";
import { createServerSupabase } from "@/lib/supabase-server";
import { getAdminLanguage, translate } from "@/lib/admin-i18n";
import { describeDatabaseError } from "@/lib/db-errors";
import FormError from "../FormError";

const uuidPattern = /^[0-9a-f-]{36}$/i;

async function createTransaction(formData: FormData) {
  "use server";
  const supabase = await createServerSupabase();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/login");
  const product = String(formData.get("product") || "").trim();
  if (!product) redirect(`/admin/transactions?error=${encodeURIComponent("Enter the product.")}`);
  const organization = (field: string) => {
    const value = String(formData.get(field) || "");
    return uuidPattern.test(value) ? value : null;
  };
  // New transactions start as drafts; they become active from the record page once a buyer is set.
  const { data, error } = await supabase.from("transactions").insert({
    title: product,
    product,
    buyer_id: organization("buyer_id"),
    supplier_id: organization("supplier_id"),
    created_by: auth.user.id,
    updated_by: auth.user.id,
    internal_owner: auth.user.id,
    corridor: String(formData.get("corridor") || "").trim() || null,
    sector: String(formData.get("sector") || "").trim() || null,
  }).select("id").single();
  if (error) {
    redirect(`/admin/transactions?error=${encodeURIComponent(describeDatabaseError(error, "The transaction could not be created."))}`);
  }
  revalidatePath("/admin/transactions");
  redirect(`/admin/transactions/${data.id}`);
}

export default async function TransactionsPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const language = await getAdminLanguage();
  const t = (text: string) => translate(language, text);
  const supabase = await createServerSupabase();
  const [{ data: transactions }, { data: organizations }] = await Promise.all([
    supabase
      .from("transactions")
      .select("id,reference,product,corridor,sector,current_stage,stage,status")
      .order("created_at", { ascending: false })
      .limit(100),
    supabase
      .from("organizations")
      .select("id,legal_name,name,phase1_type")
      .is("archived_at", null)
      .in("phase1_type", ["buyer", "supplier"])
      .order("name")
      .limit(500),
  ]);
  const buyers = (organizations || []).filter((item) => item.phase1_type === "buyer");
  const suppliers = (organizations || []).filter((item) => item.phase1_type === "supplier");

  return (
    <div>
      <header className="page-header"><div><span className="eyebrow">{t("Trade coordination")}</span><h1>{t("Transactions")}</h1></div></header>
      <FormError message={error} />
      <form action={createTransaction} className="form-grid">
        <label>{t("Product")}<input name="product" required maxLength={200} /></label>
        <label>{t("Corridor")}<select name="corridor"><option value="">{t("Select corridor")}</option><option value="Türkiye to Africa">Türkiye to Africa</option><option value="Africa to Türkiye">Africa to Türkiye</option><option value="China expansion">China expansion</option></select></label>
        <label>{t("Buyer")}<select name="buyer_id" defaultValue=""><option value="">-</option>{buyers.map((item) => <option key={item.id} value={item.id}>{item.legal_name || item.name}</option>)}</select></label>
        <label>{t("Supplier")}<select name="supplier_id" defaultValue=""><option value="">-</option>{suppliers.map((item) => <option key={item.id} value={item.id}>{item.legal_name || item.name}</option>)}</select></label>
        <label className="full">{t("Sector")}<input name="sector" maxLength={100} /></label>
        <button className="primary-button full" type="submit">{t("Create transaction")}</button>
      </form>
      <div className="data-card"><table className="data-table"><thead><tr><th>{t("Reference")}</th><th>{t("Product")}</th><th>{t("Corridor")}</th><th>{t("Stage")}</th><th>{t("Status")}</th></tr></thead><tbody>
        {(transactions || []).map((item) => <tr key={item.id}><td><Link href={`/admin/transactions/${item.id}`}><strong>{item.reference}</strong></Link></td><td>{item.product || "-"}</td><td>{item.corridor || "-"}</td><td>{t(item.current_stage || item.stage)}</td><td><span className="status">{t(item.status)}</span></td></tr>)}
      </tbody></table></div>
    </div>
  );
}
