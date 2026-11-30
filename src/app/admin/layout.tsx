import Link from "next/link";
import Image from "next/image";
import { redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase-server";
import { hasSupabaseAdminConfig } from "@/lib/supabase-config";
import { getAdminLanguage, translate } from "@/lib/admin-i18n";
import AdminLanguagePicker from "./AdminLanguagePicker";
import AdminNavigation from "./AdminNavigation";

export const dynamic = "force-dynamic";

async function signOut() {
  "use server";
  const supabase = await createServerSupabase();
  await supabase.auth.signOut();
  redirect("/login");
}

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  if (!hasSupabaseAdminConfig()) {
    return (
      <main className="setup-page">
        <section className="setup-card">
          <Image alt="GlobxLink" className="setup-logo" height={85} priority src="/globxlink-logo.png" width={170} />
          <span className="eyebrow">Backend setup required</span>
          <h1>Connect this workspace to Supabase</h1>
          <p>The admin pages need your Supabase project URL, publishable key, and service role key. The example file contains placeholders only.</p>
          <ol>
            <li>Copy <code>.env.example</code> to <code>.env.local</code> in the project root.</li>
            <li>In Supabase, open <strong>Project Settings → API</strong>.</li>
            <li>Set <code>NEXT_PUBLIC_SUPABASE_URL</code>, <code>NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</code> (or the legacy anon key), and <code>SUPABASE_SERVICE_ROLE_KEY</code> to the project’s actual values.</li>
            <li>Run the SQL migration in <code>supabase/migrations</code>, then restart the Next.js server.</li>
          </ol>
          <p className="setup-warning">Keep <code>SUPABASE_SERVICE_ROLE_KEY</code> private. Never add it to frontend code or expose it as a <code>NEXT_PUBLIC_</code> variable.</p>
        </section>
      </main>
    );
  }

  const supabase = await createServerSupabase();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name, role, active")
    .eq("id", auth.user.id)
    .maybeSingle();
  if (!profile?.active) redirect("/login");

  const language = await getAdminLanguage();
  const t = (text: string) => translate(language, text);
  const navigation = [
    { href: "/admin", label: t("Operations") },
    { href: "/admin/enquiries", label: t("Enquiries") },
    { href: "/admin/transactions", label: t("Transactions") },
    { href: "/admin/requirements", label: t("Requirements") },
    { href: "/admin/evidence", label: t("Evidence") },
    { href: "/admin/organizations", label: t("Organisations") },
    { href: "/admin/documents", label: t("Documents") },
    { href: "/admin/checklists", label: t("Checklists") },
    { href: "/admin/milestones", label: t("Milestones") },
    { href: "/admin/tasks", label: t("Tasks") },
    { href: "/admin/timeline", label: t("Timeline") },
    { href: "/admin/inspections", label: t("Inspections") },
    { href: "/admin/issues", label: t("Issues") },
    { href: "/admin/decisions", label: t("Decisions") },
    { href: "/admin/audit", label: t("Audit") },
  ];

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <Link className="brand" href="/admin" aria-label="GlobxLink admin home">
          <Image alt="GlobxLink" height={85} priority src="/globxlink-logo.png" width={170} />
        </Link>
        <div className="sidebar-section-label">{t("Operations")}</div>
        <AdminNavigation items={navigation} label={t("Operations navigation")} />
        <div className="profile">
          <strong>{profile.display_name || auth.user.email}</strong>
          <span>{t(profile.role)}</span>
          <form action={signOut}><button className="logout-button" type="submit">{t("Sign out")}</button></form>
        </div>
      </aside>
      <main className="admin-main">
        <header className="admin-topbar">
          <div className="topbar-title">{t("Operations")}</div>
          <AdminLanguagePicker currentLanguage={language} label={t("Language")} />
        </header>
        <div className="admin-content">{children}</div>
      </main>
    </div>
  );
}
