import { createClient } from "@supabase/supabase-js";
import { getSupabasePublicConfig, getSupabaseServerKey } from "./supabase-config";

export function createAdminClient() {
  const config = getSupabasePublicConfig();
  if (!config) {
    throw new Error("Supabase public configuration is missing. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (or NEXT_PUBLIC_SUPABASE_ANON_KEY) in .env.local.");
  }
  const key = getSupabaseServerKey();
  if (!key) {
    throw new Error("SUPABASE_SECRET_KEY (or the legacy SUPABASE_SERVICE_ROLE_KEY) is missing from .env.local.");
  }
  return createClient(config.url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
