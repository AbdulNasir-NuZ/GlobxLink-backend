// Creates the admin (and optional viewer) login from .env.local: `npm run setup:users`.
// Safe to re-run: an existing account gets the password and role from the file.
import { createClient } from "@supabase/supabase-js";

const env = process.env;
const url = env.SUPABASE_URL || env.NEXT_PUBLIC_SUPABASE_URL;
const secret = env.SUPABASE_SECRET_KEY || env.SUPABASE_SERVICE_ROLE_KEY;

function fail(message) {
  console.error(message);
  process.exit(1);
}

if (!url || !secret) fail("Set SUPABASE_URL and SUPABASE_SECRET_KEY in .env.local.");
if (!env.ADMIN_EMAIL || !env.ADMIN_PASSWORD) fail("Set ADMIN_EMAIL and ADMIN_PASSWORD in .env.local.");
if (Boolean(env.USER_EMAIL) !== Boolean(env.USER_PASSWORD)) fail("Set both USER_EMAIL and USER_PASSWORD, or neither.");

const supabase = createClient(url, secret, { auth: { persistSession: false, autoRefreshToken: false } });

async function findUser(email) {
  for (let page = 1; ; page += 1) {
    const { data, error } = await supabase.auth.admin.listUsers({ page, perPage: 200 });
    if (error) fail(`Could not list users: ${error.message}`);
    const match = data.users.find((user) => user.email?.toLowerCase() === email.toLowerCase());
    if (match || data.users.length < 200) return match;
  }
}

async function setupUser(email, password, role) {
  const existing = await findUser(email);
  const { data, error } = existing
    ? await supabase.auth.admin.updateUserById(existing.id, { password, email_confirm: true })
    : await supabase.auth.admin.createUser({ email, password, email_confirm: true });
  if (error) fail(`Could not ${existing ? "update" : "create"} ${email}: ${error.message}`);

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .update({ role, active: true })
    .eq("id", data.user.id)
    .select("id")
    .maybeSingle();
  if (profileError || !profile) {
    fail(`No profile updated for ${email}: ${profileError?.message ?? "row missing"}. Run the migrations first.`);
  }
  console.log(`${existing ? "Updated" : "Created"} ${role}: ${email}`);
}

await setupUser(env.ADMIN_EMAIL, env.ADMIN_PASSWORD, "admin");
if (env.USER_EMAIL) await setupUser(env.USER_EMAIL, env.USER_PASSWORD, "viewer");
