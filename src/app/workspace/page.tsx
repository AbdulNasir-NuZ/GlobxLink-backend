import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import BrandLogo from "../BrandLogo";
import { signOut } from "../auth-actions";
import { getAdminLanguage } from "@/lib/admin-i18n";
import { getDbStatus, type DbStatus } from "@/lib/db-status";
import { hasSupabasePublicConfig } from "@/lib/supabase-config";
import { createServerSupabase } from "@/lib/supabase-server";
import WorkspaceApp from "./WorkspaceApp";
import { loadWorkspacePayload, type WorkspacePayload } from "./workspace-data";

export const dynamic = "force-dynamic";

const emptyPayload = (account: WorkspacePayload["account"]): WorkspacePayload => ({
  account,
  transactions: [],
  organizations: [],
  enquiries: [],
  milestones: [],
  documents: [],
  issues: [],
  requirements: [],
});

function isSchemaError(error: unknown) {
  const message = error instanceof Error ? error.message : String(error);
  return /PGRST20[45]|42P01|42703|does not exist|schema cache|could not find/i.test(message);
}

export default async function WorkspacePage({
  searchParams,
}: {
  searchParams: Promise<{ transaction?: string }>;
}) {
  if (!hasSupabasePublicConfig()) {
    return (
      <main className="setup-page">
        <section className="setup-card">
          <BrandLogo className="setup-logo" height={360} priority width={684} />
          <span className="eyebrow">Workspace setup required</span>
          <h1>Connect this workspace to Supabase</h1>
          <p>Workspace access requires a configured Supabase project and an authenticated account.</p>
        </section>
      </main>
    );
  }

  const [{ transaction }, language, cookieStore] = await Promise.all([
    searchParams,
    getAdminLanguage(),
    cookies(),
  ]);
  const selectedId = transaction && /^[0-9a-f-]{36}$/i.test(transaction) ? transaction : null;
  const supabase = await createServerSupabase();
  const { data: auth, error: authError } = await supabase.auth.getUser();
  if (authError || !auth.user) redirect(`/login?next=${encodeURIComponent("/workspace")}`);

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("active,role,display_name")
    .eq("id", auth.user.id)
    .maybeSingle();
  if (profileError) throw new Error(`Could not verify workspace access: ${profileError.message}`);
  if (!profile?.active) redirect("/login");
  if (profile.role === "user") redirect("/dashboard");
  if (!["admin", "operations", "viewer"].includes(profile.role ?? "")) redirect("/login");

  const account = {
    email: auth.user.email ?? null,
    name: profile.display_name ?? null,
    role: profile.role,
  };
  let payload = emptyPayload(account);
  let problem: string | undefined;
  let schemaProblem = false;
  try {
    payload = await loadWorkspacePayload(supabase, account, selectedId);
  } catch (error) {
    console.error("workspace load failed", error);
    schemaProblem = isSchemaError(error);
    problem = schemaProblem
      ? "The database schema is out of date. Run every migration in supabase/migrations, then reload."
      : "Workspace records could not be loaded. Try again shortly.";
  }

  let dbStatus: DbStatus = await getDbStatus();
  if (schemaProblem) {
    dbStatus = {
      state: "setup",
      label: "Migrations needed",
      detail: "Database reached, but not every migration in supabase/migrations has run",
    };
  }
  const initialTheme = cookieStore.get("gxl-theme")?.value === "dark" ? "dark" : "light";

  return (
    <WorkspaceApp
      dbStatus={dbStatus}
      initialTheme={initialTheme}
      language={language}
      payload={payload}
      problem={problem}
      signOutAction={signOut}
    />
  );
}
