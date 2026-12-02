import { createServerSupabase } from "@/lib/supabase-server";
import { getAdminLanguage, translate } from "@/lib/admin-i18n";

export default async function AdminHome() {
  const language = await getAdminLanguage();
  const t = (text: string) => translate(language, text);
  const supabase = await createServerSupabase();
  const [enquiries, transactions, tasks, organizations] = await Promise.all([
    supabase.from("public_enquiries").select("id", { count: "exact", head: true }).eq("status", "new"),
    supabase.from("transactions").select("id", { count: "exact", head: true }).eq("status", "active"),
    supabase.from("tasks").select("id", { count: "exact", head: true }).in("phase1_status", ["open", "in_progress", "awaiting_response"]),
    supabase.from("organizations").select("id", { count: "exact", head: true }).is("archived_at", null),
  ]);

  return (
    <div>
      <header className="page-header"><div><span className="eyebrow">{t("Operations")}</span><h1>{t("Operations home")}</h1></div></header>
      <section className="metric-grid">
        <article><span>{t("New enquiries")}</span><strong>{enquiries.count ?? 0}</strong></article>
        <article><span>{t("Active transactions")}</span><strong>{transactions.count ?? 0}</strong></article>
        <article><span>{t("Open tasks")}</span><strong>{tasks.count ?? 0}</strong></article>
        <article><span>{t("Organisations")}</span><strong>{organizations.count ?? 0}</strong></article>
      </section>
    </div>
  );
}
