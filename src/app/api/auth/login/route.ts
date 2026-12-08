import { z } from "zod";
import { json } from "@/lib/api";
import { getEnvAccounts, matchEnvAccount, type EnvAccount } from "@/lib/env-accounts";
import { createAdminClient } from "@/lib/supabase";
import { hasSupabaseAdminConfig } from "@/lib/supabase-config";
import { createServerSupabase } from "@/lib/supabase-server";

const bodySchema = z.object({
  email: z.string().trim().min(1).max(320),
  password: z.string().min(1).max(200),
  mode: z.enum(["admin", "user"]),
});

const INVALID = "Invalid login credentials";

/**
 * Keeps the Supabase account for an env login in step with the env values:
 * same password, confirmed, active, with the env role. The database rules and
 * audit log identify people by this account.
 */
async function syncSupabaseAccount(account: EnvAccount) {
  const admin = createAdminClient();
  let userId: string | null = null;
  for (let page = 1; !userId; page += 1) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw new Error(`Could not list users: ${error.message}`);
    userId = data.users.find((user) => user.email?.toLowerCase() === account.email)?.id ?? null;
    if (data.users.length < 200) break;
  }

  const result = userId
    ? await admin.auth.admin.updateUserById(userId, { password: account.password, email_confirm: true })
    : await admin.auth.admin.createUser({ email: account.email, password: account.password, email_confirm: true });
  if (result.error || !result.data.user) throw new Error(`Could not prepare the account: ${result.error?.message ?? "no user"}`);
  return result.data.user.id;
}

async function setRole(userId: string, account: EnvAccount) {
  const { data, error } = await createAdminClient()
    .from("profiles")
    .update({ role: account.role, active: true })
    .eq("id", userId)
    .select("id")
    .maybeSingle();
  if (error || !data) throw new Error(`Could not set the account role: ${error?.message ?? "profile missing, run the migrations"}`);
}

export async function POST(request: Request) {
  if (getEnvAccounts().length === 0) {
    return json(request, { error: "Login is not configured. Set ADMIN_EMAIL and ADMIN_PASSWORD." }, { status: 503 });
  }
  if (!hasSupabaseAdminConfig()) {
    return json(request, { error: "Backend is not configured. Set the Supabase environment variables." }, { status: 503 });
  }

  const parsed = bodySchema.safeParse(await request.json().catch(() => null));
  const account = parsed.success ? matchEnvAccount(parsed.data.email, parsed.data.password) : null;
  const expectedRole = parsed.success ? (parsed.data.mode === "admin" ? "admin" : "viewer") : null;
  if (!account || account.role !== expectedRole) {
    await new Promise((resolve) => setTimeout(resolve, 400));
    return json(request, { error: INVALID }, { status: 401 });
  }

  try {
    const supabase = await createServerSupabase();
    let signIn = await supabase.auth.signInWithPassword({ email: account.email, password: account.password });
    if (signIn.error) {
      // First login, or the env password changed: bring the account in line, then retry.
      await syncSupabaseAccount(account);
      signIn = await supabase.auth.signInWithPassword({ email: account.email, password: account.password });
    }
    if (signIn.error || !signIn.data.user) throw new Error(signIn.error?.message ?? "Sign-in failed");
    await setRole(signIn.data.user.id, account);
    return json(request, { ok: true, role: account.role });
  } catch (error) {
    console.error("env login failed", error);
    return json(request, { error: "Sign-in failed on the server. Check the Supabase keys and that the migrations have run." }, { status: 500 });
  }
}
