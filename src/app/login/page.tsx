import { getAdminLanguage, translate } from "@/lib/admin-i18n";
import { hasSupabasePublicConfig } from "@/lib/supabase-config";
import LoginForm, { type LoginMode, type LoginText } from "./LoginForm";

export const dynamic = "force-dynamic";

/** Only same-site paths: "//host" or "/\host" would leave the site. */
function safeNext(value: string | string[] | undefined) {
  const requested = typeof value === "string" ? value : "";
  return /^\/(?![/\\])/.test(requested) ? requested : "/admin";
}

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  const next = safeNext((await searchParams).next);
  const nextPath = next.split(/[?#]/, 1)[0];
  const loginMode: LoginMode = nextPath === "/workspace" || nextPath.startsWith("/workspace/")
    || nextPath === "/dashboard" || nextPath.startsWith("/dashboard/")
    ? "user"
    : "admin";
  const language = await getAdminLanguage();
  const t = (value: string) => translate(language, value);
  const text: LoginText = {
    eyebrow: t(loginMode === "user" ? "Coordination workspace" : "Internal workspace"),
    title: t(loginMode === "user" ? "User sign in" : "Admin sign in"),
    email: t("Email"),
    password: t("Password"),
    submit: t("Sign in"),
    submitting: t("Signing in..."),
    failed: t("Sign-in failed. Please try again."),
    notConfigured: t("Supabase is not configured. Copy .env.example to .env.local, add your project URL and publishable key, then restart the server."),
    home: t("Back to home"),
    language: t("Language"),
    errors: { "Invalid login credentials": t("Invalid login credentials") },
  };
  return <LoginForm language={language} mode={loginMode} next={next} supabaseConfigured={hasSupabasePublicConfig()} text={text} />;
}
