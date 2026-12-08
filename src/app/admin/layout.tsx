import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase-server";
import { hasSupabaseAdminConfig } from "@/lib/supabase-config";
import { signOut } from "@/app/auth-actions";
import { getAdminLanguage, translate } from "@/lib/admin-i18n";
import { getDbStatus } from "@/lib/db-status";
import { guides, guideTitles } from "@/lib/reference-content";
import AdminLanguagePicker from "./AdminLanguagePicker";
import AdminLiveToast from "./AdminLiveToast";
import AdminNavigation from "./AdminNavigation";
import AdminMenuControls from "./AdminMenuControls";
import AdminMoreTools from "./AdminMoreTools";
import ThemeToggle from "./ThemeToggle";
import BrandLogo from "../BrandLogo";
import { cookies } from "next/headers";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "GlobxLink — Staff administration",
};

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  if (!hasSupabaseAdminConfig()) {
    return (
      <main className="setup-page">
        <section className="setup-card">
          <BrandLogo className="setup-logo" height={360} priority width={684} />
          <span className="eyebrow">Backend setup required</span>
          <h1>Connect this workspace to Supabase</h1>
          <p>The admin pages need your Supabase project URL, publishable key, and a server-only secret key. The example file contains placeholders only.</p>
          <ol>
            <li>Copy <code>.env.example</code> to <code>.env.local</code> in the project root.</li>
            <li>In Supabase, open <strong>Project Settings → API</strong>.</li>
            <li>Set <code>SUPABASE_URL</code>, <code>SUPABASE_PUBLISHABLE_KEY</code> (or the legacy anon key), and <code>SUPABASE_SECRET_KEY</code> to the project’s actual values.</li>
            <li>Run every SQL migration in <code>supabase/migrations</code> in filename order, then restart the Next.js server.</li>
          </ol>
          <p className="setup-warning">Keep <code>SUPABASE_SECRET_KEY</code> private. Never add it to frontend code or expose it as a <code>NEXT_PUBLIC_</code> variable.</p>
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
  // Admin and Operations manage records here; Viewers read the workspace.
  if (profile.role !== "admin" && profile.role !== "operations") redirect(profile.role === "user" ? "/dashboard" : "/workspace");

  const [language, db, cookieStore] = await Promise.all([getAdminLanguage(), getDbStatus(), cookies()]);
  const theme = cookieStore.get("gxl-theme")?.value === "dark" ? "dark" : "light";
  const t = (text: string) => translate(language, text);
  const navigation = [
    { href: "/admin", label: t("Dashboard") },
    { href: "/admin/transactions", label: t("Transactions") },
    { href: "/admin/organizations", label: t("Provider network") },
    { href: "/admin/enquiries", label: t("Trade requests") },
    { href: "/admin/milestones", label: t("Milestones") },
    { href: "/admin/documents", label: t("Documents") },
    { href: "/admin/issues", label: t("Issues & actions") },
    { href: "/admin/evidence", label: t("Evidence & checks") },
  ];
  const additionalOperations = [
    { href: "/admin/requirements", label: t("Requirements") },
    { href: "/admin/checklists", label: t("Checklists") },
    { href: "/admin/tasks", label: t("Tasks") },
    { href: "/admin/timeline", label: t("Timeline") },
    { href: "/admin/inspections", label: t("Inspections") },
    { href: "/admin/decisions", label: t("Decisions") },
    ...(profile.role === "admin" ? [{ href: "/admin/audit", label: t("Audit") }] : []),
  ];
  const management = [
    ...guides.map((guide) => ({ href: `/admin/guides/${guide}`, label: t(guideTitles[guide]) })),
    { href: "/admin/reports", label: t("Reports") },
  ];

  return (
    <div className="admin-shell" data-nav-open="false" data-theme={theme}>
      <a className="admin-skip-link" href="#admin-main">{t("Skip to content")}</a>
      <aside className="admin-sidebar" id="admin-sidebar">
        <Link className="brand" href="/admin" aria-label="GlobxLink admin home">
          <BrandLogo alt="" height={360} priority width={684} />
        </Link>
        <div className="admin-identity">
          <span><strong>{t("Staff workspace")}</strong><small>{t("Live operations")}</small></span>
        </div>
        <div className="admin-nav-section">
          <div className="sidebar-section-label">{t("Operations")}</div>
          <AdminNavigation items={navigation} label={t("Operations navigation")} />
          <AdminMoreTools items={additionalOperations} label={t("Additional operations")} title={t("More tools")} />
        </div>
        <div className="admin-nav-section">
          <div className="sidebar-section-label">{t("Management")}</div>
          <AdminNavigation items={management} label={t("Reference guides")} />
        </div>
        <div className="admin-sidebar-footer">GLOBXLINK · ADMIN V1.2</div>
      </aside>
      <main className="admin-main" id="admin-main" tabIndex={-1}>
        <header className="admin-topbar">
          <div className="topbar-left">
            <AdminMenuControls items={[...navigation, ...additionalOperations, ...management]} workspace={t("Staff workspace")} />
          </div>
          <div className="topbar-actions">
            <ThemeToggle initial={theme} labels={{ dark: t("Dark theme"), light: t("Light theme") }} />
            <form action={signOut} className="admin-logout">
              <button
                aria-label={t("Sign out")}
                className="admin-logout-button"
                data-tooltip={t("Sign out")}
                title={t("Sign out")}
                type="submit"
              >
                <svg aria-hidden="true" viewBox="0 0 24 24">
                  <path d="M12 2v10" />
                  <path d="M5.6 5.6a8.5 8.5 0 1 0 12.8 0" />
                </svg>
              </button>
            </form>
            <div className="admin-account-inline">
              <span className="admin-account-info">
                <strong>{auth.user.email || profile.display_name}</strong>
                <small>{t(profile.role)}</small>
              </span>
              <Link className="admin-account-workspace" href="/workspace">{t("Open workspace")}</Link>
            </div>
            <details className="admin-account-menu">
              <summary aria-label={`${auth.user.email ?? profile.display_name}, ${t(profile.role)}`}>
                <span aria-hidden="true" className="admin-account-avatar">
                  {(profile.display_name || auth.user.email || "A").slice(0, 1).toUpperCase()}
                </span>
                <span className="admin-account-info">
                  <strong>{auth.user.email || profile.display_name}</strong>
                  <small>{t(profile.role)}</small>
                </span>
                <svg aria-hidden="true" className="admin-account-chevron" viewBox="0 0 24 24"><path d="m6 9 6 6 6-6" /></svg>
              </summary>
              <div className="admin-account-popover">
                <div className="admin-account-details">
                  <strong>{auth.user.email || profile.display_name}</strong>
                  <span>{t(profile.role)}</span>
                </div>
                <Link className="admin-account-workspace" href="/workspace">{t("Open workspace")}</Link>
              </div>
            </details>
            <AdminLanguagePicker currentLanguage={language} label={t("Language")} />
          </div>
        </header>
        <div className="admin-content">
          {db.state === "connected" ? (
            <AdminLiveToast message={t("Connected to Supabase. Dashboard data reflects live records.")} />
          ) : (
            <p className="setup-warning admin-setup" role="status">
              <strong>{t("Setup required")}:</strong>{" "}
              {db.label === "Migrations needed" ? t("The database schema is out of date. Run every migration in supabase/migrations, then reload.") : `${db.label} — ${db.detail}`}
            </p>
          )}
          {children}
        </div>
      </main>
    </div>
  );
}
