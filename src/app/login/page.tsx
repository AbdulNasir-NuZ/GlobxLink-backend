import { getAdminLanguage, translate } from "@/lib/admin-i18n";
import { hasSupabasePublicConfig } from "@/lib/supabase-config";
import LoginForm, { type LoginText } from "./LoginForm";

export const dynamic = "force-dynamic";

/** Only same-site paths: "//host" or "/\host" would leave the site. */
function safeNext(value: string | string[] | undefined) {
  const requested = typeof value === "string" ? value : "";
  return /^\/(?![/\\])/.test(requested) ? requested : "/admin";
}

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  const next = safeNext((await searchParams).next);
  const language = await getAdminLanguage();
  const t = (value: string) => translate(language, value);
  // The landing page's "User login" asks to come back to the workspace.
  const userLogin = next.startsWith("/workspace");
  const text: LoginText = {
    eyebrow: t(userLogin ? "Coordination workspace" : "Internal workspace"),
    title: t(userLogin ? "User sign in" : "Sign in"),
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
  return <LoginForm language={language} next={next} supabaseConfigured={hasSupabasePublicConfig()} text={text} />;
}
