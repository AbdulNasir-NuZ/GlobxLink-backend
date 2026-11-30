import { createAdminClient } from "./supabase";
import { getBearerToken } from "./api";
import { hasSupabaseAdminConfig } from "./supabase-config";

export type AppRole = "admin" | "operations" | "viewer";

export async function requireRole(request: Request, allowed: AppRole[]) {
  if (!hasSupabaseAdminConfig()) {
    return { error: "Backend is not configured. Set the Supabase environment variables before using internal APIs.", status: 503 as const };
  }
  const token = getBearerToken(request);
  if (!token) return { error: "Unauthorized", status: 401 as const };

  const admin = createAdminClient();
  const { data: auth, error: authError } = await admin.auth.getUser(token);
  if (authError || !auth.user) return { error: "Unauthorized", status: 401 as const };

  const { data: profile, error: profileError } = await admin
    .from("profiles")
    .select("role, active")
    .eq("id", auth.user.id)
    .maybeSingle();

  if (profileError || !profile || !profile.active) {
    return { error: "Forbidden", status: 403 as const };
  }
  if (!allowed.includes(profile.role as AppRole)) {
    return { error: "Forbidden", status: 403 as const };
  }

  return { user: auth.user, role: profile.role as AppRole };
}
