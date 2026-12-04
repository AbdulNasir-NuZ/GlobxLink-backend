import { createAdminClient } from "./supabase";
import { getBearerToken } from "./api";
import { hasSupabaseAdminConfig } from "./supabase-config";
import { createServerClient } from "@supabase/ssr";
import { getSupabasePublicConfig } from "./supabase-config";

function requestCookies(request: Request) {
  return (request.headers.get("cookie") ?? "")
    .split(";")
    .map((cookie) => cookie.trim())
    .filter(Boolean)
    .map((cookie) => {
      const separator = cookie.indexOf("=");
      const value = separator < 0 ? "" : cookie.slice(separator + 1);
      let decodedValue = value;
      try {
        decodedValue = decodeURIComponent(value);
      } catch {
        decodedValue = value;
      }
      return {
        name: separator < 0 ? cookie : cookie.slice(0, separator),
        value: decodedValue,
      };
    });
}

export type AppRole = "admin" | "operations" | "viewer" | "user";

export async function requireRole(request: Request, allowed: AppRole[]) {
  if (!hasSupabaseAdminConfig()) {
    return { error: "Backend is not configured. Set the Supabase environment variables before using internal APIs.", status: 503 as const };
  }
  const admin = createAdminClient();
  const token = getBearerToken(request);
  let authUser;
  if (token) {
    const { data, error } = await admin.auth.getUser(token);
    if (error || !data.user) return { error: "Unauthorized", status: 401 as const };
    authUser = data.user;
  } else {
    const config = getSupabasePublicConfig();
    if (!config) return { error: "Backend is not configured.", status: 503 as const };
    const supabase = createServerClient(config.url, config.key, {
      cookies: {
        getAll: () => requestCookies(request),
        setAll: () => {},
      },
    });
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) return { error: "Unauthorized", status: 401 as const };
    authUser = data.user;
  }

  const { data: profile, error: profileError } = await admin
    .from("profiles")
    .select("role, active")
    .eq("id", authUser.id)
    .maybeSingle();

  if (profileError || !profile || !profile.active) {
    return { error: "Forbidden", status: 403 as const };
  }
  if (!allowed.includes(profile.role as AppRole)) {
    return { error: "Forbidden", status: 403 as const };
  }

  return { user: authUser, role: profile.role as AppRole };
}
