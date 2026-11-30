import { createClient } from "@supabase/supabase-js";
import { getSupabasePublicConfig } from "./supabase-config";

export function createAdminClient() {
  const config = getSupabasePublicConfig();
  if (!config) {
    throw new Error("Supabase public configuration is missing. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (or NEXT_PUBLIC_SUPABASE_ANON_KEY) in .env.local.");
  }
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key || key.includes("your-service-role-key")) {
    throw new Error("SUPABASE_SERVICE_ROLE_KEY is missing from .env.local.");
  }
  return createClient(config.url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
