import { getSupabasePublicConfig, hasSupabaseAdminConfig } from "./supabase-config";

export type DbStatus = { state: "connected" | "setup" | "down"; label: string; detail: string };

/**
 * Pings Supabase's REST API with the publishable key; row-level security keeps the result empty.
 * The probed column comes from the newest migration, so an out-of-date schema shows up here.
 */
export async function getDbStatus(): Promise<DbStatus> {
  const config = getSupabasePublicConfig();
  if (!config) return { state: "setup", label: "Not configured", detail: "Supabase URL or publishable key is missing" };

  try {
    // One request with no retries, so a down database cannot hold up the page.
    const response = await fetch(new URL("/rest/v1/transaction_parties?select=id,archived_at&limit=1", config.url), {
      headers: { apikey: config.key, Authorization: `Bearer ${config.key}` },
      cache: "no-store",
      signal: AbortSignal.timeout(4000),
    });
    if (!response.ok) {
      const body = (await response.json().catch(() => null)) as { code?: string } | null;
      // PGRST205 / 42P01: table missing; 42703 / PGRST204: column missing.
      const missingTable = ["PGRST205", "42P01", "42703", "PGRST204"].includes(body?.code ?? "");
      return missingTable
        ? { state: "setup", label: "Migrations needed", detail: "Database reached, but not every migration in supabase/migrations has run" }
        : { state: "down", label: "Connection error", detail: `Supabase answered with HTTP ${response.status}` };
    }
    if (!hasSupabaseAdminConfig()) {
      return { state: "setup", label: "Connected, secret key missing", detail: "Admin APIs need SUPABASE_SECRET_KEY" };
    }
    return { state: "connected", label: "Database connected", detail: "Supabase is reachable" };
  } catch {
    return { state: "down", label: "Unreachable", detail: "Could not reach Supabase" };
  }
}
