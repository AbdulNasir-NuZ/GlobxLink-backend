import { NextRequest } from "next/server";
import { z } from "zod";
import { corsHeaders, json } from "@/lib/api";
import { requireRole } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase";

export async function OPTIONS(request: Request) {
  return new Response(null, { status: 204, headers: corsHeaders(request) });
}

const inviteSchema = z.object({
  email: z.email(),
  display_name: z.string().trim().min(1).max(200),
  role: z.enum(["admin", "operations", "viewer", "user"]).default("viewer"),
});

export async function GET(request: NextRequest) {
  const auth = await requireRole(request, ["admin"]);
  if ("error" in auth) return json(request, { error: auth.error }, { status: auth.status });
  const params = request.nextUrl.searchParams;
  const page = Math.min(Math.max(Number(params.get("page")) || 1, 1), 1000);
  const perPage = Math.min(Math.max(Number(params.get("per_page")) || 50, 1), 100);
  const admin = createAdminClient();
  const [{ data: authData, error: authError }, { count, error: countError }] = await Promise.all([
    admin.auth.admin.listUsers({ page, perPage }),
    admin.from("profiles").select("id", { count: "exact", head: true }),
  ]);
  if (authError || countError) return json(request, { error: "Could not retrieve user accounts" }, { status: 500 });
  const authUsers = authData.users;
  const { data: profiles, error: profileError } = await admin.from("profiles")
    .select("id,role,active,display_name,suspended_at,created_at")
    .in("id", authUsers.map((user) => user.id));
  if (profileError) return json(request, { error: "Could not retrieve user profiles" }, { status: 500 });
  const profilesById = new Map((profiles ?? []).map((profile) => [profile.id, profile]));
  return json(request, {
    data: authUsers.map((user) => {
      const profile = profilesById.get(user.id);
      return profile ? { ...profile, email: user.email ?? null, last_sign_in_at: user.last_sign_in_at ?? null } : null;
    }).filter((user) => user !== null),
    pagination: { page, per_page: perPage, total: count ?? 0 },
  });
}

export async function POST(request: NextRequest) {
  const auth = await requireRole(request, ["admin"]);
  if ("error" in auth) return json(request, { error: auth.error }, { status: auth.status });
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json(request, { error: "Request body must be valid JSON" }, { status: 400 });
  }
  const parsed = inviteSchema.safeParse(body);
  if (!parsed.success) return json(request, { error: "Invalid user invitation", details: parsed.error.issues }, { status: 400 });

  const admin = createAdminClient();
  const { data: invited, error: inviteError } = await admin.auth.admin.inviteUserByEmail(
    parsed.data.email.trim().toLowerCase(),
    { data: { display_name: parsed.data.display_name } },
  );
  if (inviteError || !invited.user) {
    return json(request, { error: "Could not invite user. The email may already be registered." }, { status: 400 });
  }
  const { data: profile, error: profileError } = await admin.from("profiles")
    .update({ role: parsed.data.role, display_name: parsed.data.display_name, active: true, suspended_at: null, updated_by: auth.user.id })
    .eq("id", invited.user.id)
    .select("id,role,active,display_name,suspended_at,created_at")
    .single();
  if (profileError) return json(request, { error: "User was invited but their profile could not be updated" }, { status: 500 });
  return json(request, { data: { ...profile, email: invited.user.email ?? null } }, { status: 201 });
}
