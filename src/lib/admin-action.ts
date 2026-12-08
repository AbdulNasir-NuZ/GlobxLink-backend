import { redirect } from "next/navigation";
import { createAdminClient } from "./supabase";
import { createServerSupabase } from "./supabase-server";

/**
 * Server actions are public endpoints in their own right, so each one checks the
 * caller again rather than relying on the admin layout having run.
 */
export async function requireAdminAction() {
  const supabase = await createServerSupabase();
  const { data: auth } = await supabase.auth.getUser();
  if (!auth.user) redirect("/login");
  const { data: profile } = await supabase.from("profiles").select("role,active").eq("id", auth.user.id).maybeSingle();
  if (!profile?.active || !["admin", "operations"].includes(profile.role)) redirect("/login");
  return { supabase, user: auth.user, admin: createAdminClient() };
}
