import { NextRequest } from "next/server";
import { z } from "zod";
import { corsHeaders, json } from "@/lib/api";
import { requireRole } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase";

export async function OPTIONS(request: Request) {
  return new Response(null, { status: 204, headers: corsHeaders(request) });
}

export async function GET(request: NextRequest) {
  const auth = await requireRole(request, ["admin", "operations", "viewer"]);
  if ("error" in auth) return json(request, { error: auth.error }, { status: auth.status });
  const limit = Math.min(Math.max(Number(request.nextUrl.searchParams.get("limit")) || 50, 1), 100);
  const unreadOnly = request.nextUrl.searchParams.get("unread") === "true";
  const admin = createAdminClient();
  let query = admin.from("notifications").select("*", { count: "exact" })
    .eq("recipient_id", auth.user.id).order("created_at", { ascending: false }).limit(limit);
  if (unreadOnly) query = query.is("read_at", null);
  const { data, error, count } = await query;
  if (error) return json(request, { error: "Could not retrieve notifications" }, { status: 500 });
  return json(request, { data, unread_count: unreadOnly ? count ?? 0 : (data ?? []).filter((item) => !item.read_at).length });
}

const updateSchema = z.object({
  read: z.boolean(),
});

export async function PATCH(request: NextRequest) {
  const auth = await requireRole(request, ["admin", "operations", "viewer"]);
  if ("error" in auth) return json(request, { error: auth.error }, { status: auth.status });
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json(request, { error: "Request body must be valid JSON" }, { status: 400 });
  }
  const parsed = updateSchema.safeParse(body);
  const id = request.nextUrl.searchParams.get("id");
  if (!parsed.success || !id || !z.string().uuid().safeParse(id).success) {
    return json(request, { error: "A valid notification id and read value are required" }, { status: 400 });
  }
  const admin = createAdminClient();
  const { data, error } = await admin.from("notifications")
    .update({ read_at: parsed.data.read ? new Date().toISOString() : null })
    .eq("id", id).eq("recipient_id", auth.user.id).select("*").maybeSingle();
  if (error) return json(request, { error: "Could not update notification" }, { status: 500 });
  if (!data) return json(request, { error: "Notification not found" }, { status: 404 });
  return json(request, { data });
}
