import { NextRequest } from "next/server";
import { z } from "zod";
import { corsHeaders, json } from "@/lib/api";
import { requireRole } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase";

export async function OPTIONS(request: Request) {
  return new Response(null, { status: 204, headers: corsHeaders(request) });
}

const updateSchema = z.object({
  role: z.enum(["admin", "operations", "viewer", "user"]).optional(),
  active: z.boolean().optional(),
  display_name: z.string().trim().min(1).max(200).nullable().optional(),
}).refine((value) => Object.keys(value).length > 0);

function isUuid(value: string) {
  return z.string().uuid().safeParse(value).success;
}

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const auth = await requireRole(request, ["admin"]);
  if ("error" in auth) return json(request, { error: auth.error }, { status: auth.status });
  const { id } = await context.params;
  if (!isUuid(id)) return json(request, { error: "Invalid user id" }, { status: 400 });
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json(request, { error: "Request body must be valid JSON" }, { status: 400 });
  }
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) return json(request, { error: "Invalid user update", details: parsed.error.issues }, { status: 400 });

  const update: Record<string, unknown> = { ...parsed.data, updated_by: auth.user.id };
  if (parsed.data.active !== undefined) {
    update.suspended_at = parsed.data.active ? null : new Date().toISOString();
  }
  const admin = createAdminClient();
  const { data: profile, error } = await admin.from("profiles").update(update).eq("id", id)
    .select("id,role,active,display_name,suspended_at,created_at").maybeSingle();
  if (error) {
    if (error.message.includes("last active administrator")) {
      return json(request, { error: "At least one active administrator must remain" }, { status: 409 });
    }
    return json(request, { error: "Could not update user profile" }, { status: 500 });
  }
  if (!profile) return json(request, { error: "User not found" }, { status: 404 });
  const { data: userData, error: userError } = await admin.auth.admin.getUserById(id);
  if (userError) return json(request, { error: "Profile changed but account details could not be retrieved" }, { status: 500 });
  return json(request, { data: { ...profile, email: userData.user.email ?? null } });
}

export async function DELETE(request: NextRequest) {
  const auth = await requireRole(request, ["admin"]);
  if ("error" in auth) return json(request, { error: auth.error }, { status: auth.status });
  return json(request, { error: "User accounts cannot be deleted here; suspend the profile instead." }, { status: 405 });
}
