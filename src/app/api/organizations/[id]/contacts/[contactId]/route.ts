import { NextRequest } from "next/server";
import { z } from "zod";
import { corsHeaders, json } from "@/lib/api";
import { requireRole } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase";

export async function OPTIONS(request: Request) {
  return new Response(null, { status: 204, headers: corsHeaders(request) });
}

const updateSchema = z.object({
  full_name: z.string().trim().min(1).max(200).optional(),
  email: z.email().nullable().optional(),
  phone: z.string().trim().max(100).nullable().optional(),
  position: z.string().trim().max(200).nullable().optional(),
  preferred_language: z.string().trim().max(40).nullable().optional(),
  is_primary: z.boolean().optional(),
  notes: z.string().trim().max(5000).nullable().optional(),
  archived: z.boolean().optional(),
}).refine((value) => Object.keys(value).length > 0);

function isUuid(value: string) {
  return z.string().uuid().safeParse(value).success;
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string; contactId: string }> },
) {
  const auth = await requireRole(request, ["admin", "operations"]);
  if ("error" in auth) return json(request, { error: auth.error }, { status: auth.status });
  const { id, contactId } = await context.params;
  if (!isUuid(id) || !isUuid(contactId)) return json(request, { error: "Invalid organization or contact id" }, { status: 400 });
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json(request, { error: "Request body must be valid JSON" }, { status: 400 });
  }
  const parsed = updateSchema.safeParse(body);
  if (!parsed.success) return json(request, { error: "Invalid contact data", details: parsed.error.issues }, { status: 400 });

  const admin = createAdminClient();
  const { data: current, error: currentError } = await admin.from("contacts").select("id,organization_id,is_primary,primary_contact")
    .eq("id", contactId).eq("organization_id", id).maybeSingle();
  if (currentError) return json(request, { error: "Could not validate contact" }, { status: 500 });
  if (!current) return json(request, { error: "Contact not found" }, { status: 404 });

  const { is_primary: isPrimary, archived, full_name: fullName, ...fields } = parsed.data;
  if (isPrimary === true) {
    const { error } = await admin.rpc("set_primary_organization_contact", {
      p_contact_id: contactId,
      p_actor: auth.user.id,
    });
    if (error) return json(request, { error: "Could not update primary contact" }, { status: 500 });
  }

  const update: Record<string, unknown> = {
    ...fields,
    updated_by: auth.user.id,
  };
  if (fullName !== undefined) {
    update.full_name = fullName;
    update.name = fullName;
  }
  if (isPrimary === false) {
    update.is_primary = false;
    update.primary_contact = false;
  }
  if (archived !== undefined) {
    update.archived_at = archived ? new Date().toISOString() : null;
    if (archived && (current.is_primary || current.primary_contact)) {
      update.is_primary = false;
      update.primary_contact = false;
    }
  }

  const { data, error } = await admin.from("contacts").update(update).eq("id", contactId)
    .eq("organization_id", id).select("*").maybeSingle();
  if (error) {
    if (error.code === "23505") return json(request, { error: "The organization already has a primary contact" }, { status: 409 });
    return json(request, { error: "Could not update contact" }, { status: 500 });
  }
  if (!data) return json(request, { error: "Contact not found" }, { status: 404 });
  return json(request, { data });
}

export async function DELETE(request: NextRequest) {
  const auth = await requireRole(request, ["admin", "operations"]);
  if ("error" in auth) return json(request, { error: auth.error }, { status: auth.status });
  return json(request, { error: "Contacts cannot be deleted; archive the contact instead." }, { status: 405 });
}
