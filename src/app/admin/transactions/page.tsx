import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import Link from "next/link";
import { createServerSupabase } from "@/lib/supabase-server";
import { getAdminLanguage, translate } from "@/lib/admin-i18n";

async function createTransaction(formData: FormData) {
  "use server";
  const supabase = await createServerSupabase();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/login");
  const product = String(formData.get("product") || "").trim();
  const { error } = await supabase.from("transactions").insert({
    title: product,
    product,
    created_by: auth.user.id,
    updated_by: auth.user.id,
    internal_owner: auth.user.id,
    corridor: String(formData.get("corridor") || "").trim() || null,
    sector: String(formData.get("sector") || "").trim() || null,
  });
  if (error) throw new Error(`Could not create transaction: ${error.message}`);
  revalidatePath("/admin/transactions");
}

export default async function TransactionsPage() {
  const language = await getAdminLanguage();
  const t = (text: string) => translate(language, text);
  const supabase = await createServerSupabase();
  const { data: transactions } = await supabase
    .from("transactions")
    .select("id,reference,product,corridor,sector,stage,status")
    .order("created_at", { ascending: false })
    .limit(100);

  return (
    <div>
      <header className="page-header"><div><span className="eyebrow">{t("Trade coordination")}</span><h1>{t("Transactions")}</h1></div></header>
      <form action={createTransaction} className="form-grid">
        <label>{t("Product")}<input name="product" required /></label>
        <label>{t("Corridor")}<select name="corridor"><option value="">{t("Select corridor")}</option><option value="Türkiye to Africa">Türkiye to Africa</option><option value="Africa to Türkiye">Africa to Türkiye</option><option value="China expansion">China expansion</option></select></label>
        <label>{t("Sector")}<input name="sector" /></label>
        <button className="primary-button full" type="submit">{t("Create transaction")}</button>
      </form>
      <div className="data-card"><table className="data-table"><thead><tr><th>{t("Reference")}</th><th>{t("Product")}</th><th>{t("Corridor")}</th><th>{t("Stage")}</th><th>{t("Status")}</th></tr></thead><tbody>
        {(transactions || []).map((item) => <tr key={item.id}><td><Link href={`/admin/transactions/${item.id}`}><strong>{item.reference}</strong></Link></td><td>{item.product || "-"}</td><td>{item.corridor || "-"}</td><td>{t(item.stage)}</td><td><span className="status">{t(item.status)}</span></td></tr>)}
      </tbody></table></div>
    </div>
  );
}
