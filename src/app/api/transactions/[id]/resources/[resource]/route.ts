import { NextRequest } from "next/server";
import { z } from "zod";
import { corsHeaders, json } from "@/lib/api";
import { requireRole } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase";

export async function OPTIONS(request: Request) {
  return new Response(null, { status: 204, headers: corsHeaders(request) });
}

const resourceConfig = {
  parties: { table: "transaction_parties", order: "created_at", search: "role" },
  requirements: { table: "requirements", order: "created_at", search: "description" },
  verifications: { table: "verifications", order: "created_at", search: "claim_checked" },
  checklist: { table: "transaction_checklist_items", order: "created_at", search: "name" },
  assessments: { table: "assessments", order: "created_at", search: "summary" },
  milestones: { table: "milestones", order: "created_at", search: "title" },
  dependencies: { table: "milestone_dependencies", order: "created_at", search: null },
  tasks: { table: "tasks", order: "created_at", search: "title" },
  events: { table: "transaction_events", order: "event_date", search: "title" },
  inspections: { table: "inspections", order: "created_at", search: "inspection_scope" },
  issues: { table: "issues", order: "created_at", search: "title" },
  decisions: { table: "decisions", order: "created_at", search: "decision_title" },
} as const;

const schemas = {
  parties: z.object({
    organization_id: z.string().uuid(),
    role: z.enum(["buyer", "supplier", "agent", "logistics", "inspector", "other"]),
    contact_id: z.string().uuid().nullable().optional(),
    responsibility: z.string().trim().max(2000).nullable().optional(),
  }),
  requirements: z.object({
    requirement_key: z.string().uuid().optional(),
    category: z.enum(["product", "quantity", "quality", "packaging", "labelling", "documentation", "delivery", "other"]),
    description: z.string().trim().min(1).max(10000),
    expected_value: z.string().trim().max(2000).nullable().optional(),
    tolerance: z.string().trim().max(1000).nullable().optional(),
    unit: z.string().trim().max(100).nullable().optional(),
    source: z.string().trim().min(1).max(2000),
    change_reason: z.string().trim().max(2000).optional(),
    change_approved_by: z.string().trim().max(200).optional(),
  }).superRefine((value, context) => {
    if (value.requirement_key && !value.change_reason?.trim()) {
      context.addIssue({ code: "custom", path: ["change_reason"], message: "A version change requires a reason." });
    }
    if (value.requirement_key && !value.change_approved_by?.trim()) {
      context.addIssue({ code: "custom", path: ["change_approved_by"], message: "A version change requires an approver." });
    }
  }),
  verifications: z.object({
    organization_id: z.string().uuid().nullable().optional(),
    check_category: z.enum(["legal_identity", "representative_authority", "address", "bank_details", "references", "capability", "other"]),
    claim_checked: z.string().trim().min(1).max(5000),
    evidence_origin: z.enum(["supplier_provided", "third_party_source", "globxlink_checked"]),
    evidence_document_id: z.string().uuid().nullable().optional(),
    evidence_source: z.string().trim().min(1).max(2000),
    verification_method: z.string().trim().min(1).max(2000),
    check_result: z.enum(["confirmed", "partially_confirmed", "not_confirmed", "unable_to_verify"]),
    limitations: z.string().trim().max(5000).nullable().optional(),
    review_date: z.iso.date().nullable().optional(),
  }),
  checklist: z.object({
    name: z.string().trim().min(1).max(500),
    stage: z.string().trim().min(1).max(100).default("verify"),
    is_mandatory: z.boolean().default(false),
    required_document_type: z.enum(["registration", "invoice", "contract", "specification", "packing_list", "certificate", "inspection_report", "shipping_document", "photo_video", "other"]).nullable().optional(),
  }),
  assessments: z.object({
    summary: z.string().trim().max(10000).nullable().optional(),
    issued: z.boolean().default(false),
    items: z.array(z.object({
      section: z.enum(["confirmed", "unconfirmed", "missing", "concern", "dependency", "recommended_action", "next_step"]),
      description: z.string().trim().min(1).max(5000),
      responsible_party: z.string().trim().max(200).nullable().optional(),
      linked_task_id: z.string().uuid().nullable().optional(),
      sort_order: z.number().int().min(0).optional(),
    })).max(250).default([]),
  }),
  milestones: z.object({
    title: z.string().trim().min(1).max(500),
    description: z.string().trim().max(5000).nullable().optional(),
    category: z.enum(["verification", "commercial", "production", "payment", "documentation", "inspection", "shipment", "delivery", "other"]).default("other"),
    responsible_org_id: z.string().uuid().nullable().optional(),
    internal_owner_id: z.string().uuid().nullable().optional(),
    due_date: z.iso.date().nullable().optional(),
    phase1_status: z.enum(["not_started", "in_progress", "awaiting_external_party", "completed", "delayed", "cancelled"]).default("not_started"),
  }),
  dependencies: z.object({
    milestone_id: z.string().uuid(),
    depends_on_id: z.string().uuid(),
  }),
  tasks: z.object({
    title: z.string().trim().min(1).max(500),
    description: z.string().trim().max(5000).nullable().optional(),
    milestone_id: z.string().uuid().nullable().optional(),
    responsible_org_id: z.string().uuid().nullable().optional(),
    assigned_user_id: z.string().uuid().nullable().optional(),
    due_on: z.iso.date().nullable().optional(),
    priority: z.enum(["low", "normal", "high", "critical"]).default("normal"),
    phase1_status: z.enum(["open", "in_progress", "awaiting_response", "completed", "cancelled"]).default("open"),
  }),
  events: z.object({
    track: z.enum(["transaction", "goods"]),
    event_type: z.enum([
      "stage_change", "status_change", "milestone_update", "document_received", "inspection",
      "shipment_update", "issue_raised", "decision", "specification_change", "payment_milestone_status", "other",
    ]),
    title: z.string().trim().min(1).max(500),
    description: z.string().trim().min(1).max(5000),
    event_date: z.iso.datetime().optional(),
    source_type: z.enum(["internal", "buyer", "supplier", "carrier", "logistics", "inspector", "other"]).default("internal"),
    source_reference: z.string().trim().max(500).nullable().optional(),
    goods_step: z.enum(["production_ready", "quantity_packaging_check", "loading_sealed", "departed", "in_transit", "transshipment", "customs_update", "arrived", "delivered", "condition_event"]).nullable().optional(),
    evidence_document_id: z.string().uuid().nullable().optional(),
    corrects_event_id: z.string().uuid().nullable().optional(),
  }).superRefine((value, context) => {
    if (value.track === "goods" && !value.goods_step) {
      context.addIssue({ code: "custom", path: ["goods_step"], message: "Goods timeline entries require a goods step." });
    }
  }),
  inspections: z.object({
    phase1_type: z.enum(["basic_globxlink_check", "specialist_partner_inspection"]),
    inspection_scope: z.string().trim().min(1).max(5000),
    inspection_criteria: z.string().trim().max(5000).nullable().optional(),
    goods_description: z.string().trim().max(2000).nullable().optional(),
    inspector_org_id: z.string().uuid().nullable().optional(),
    inspector_name: z.string().trim().max(200).nullable().optional(),
    inspection_location: z.string().trim().max(500).nullable().optional(),
    scheduled_date: z.iso.date().nullable().optional(),
    outcome: z.enum(["meets_checked_criteria", "discrepancy_identified", "inconclusive", "not_completed"]).nullable().optional(),
    findings: z.string().trim().max(10000).nullable().optional(),
    limitations: z.string().trim().max(5000).nullable().optional(),
  }).superRefine((value, context) => {
    if (value.phase1_type === "specialist_partner_inspection" && !value.inspector_org_id) {
      context.addIssue({ code: "custom", path: ["inspector_org_id"], message: "Specialist inspections require an inspector organization." });
    }
  }),
  issues: z.object({
    title: z.string().trim().min(1).max(500),
    category: z.enum(["quality", "quantity", "documentation", "payment", "production", "shipment", "communication", "other"]).default("other"),
    priority: z.enum(["low", "normal", "high", "critical"]).default("normal"),
    internal_owner_id: z.string().uuid().nullable().optional(),
    responsible_org_id: z.string().uuid().nullable().optional(),
    next_action: z.string().trim().min(1).max(5000),
    due_date: z.iso.date(),
    status: z.enum(["open", "investigating", "awaiting_external_party", "escalated", "resolved", "closed"]).default("open"),
    resolution_notes: z.string().trim().max(5000).nullable().optional(),
  }).superRefine((value, context) => {
    if (["resolved", "closed"].includes(value.status) && !value.resolution_notes?.trim()) {
      context.addIssue({ code: "custom", path: ["resolution_notes"], message: "Resolution notes are required." });
    }
  }),
  decisions: z.object({
    decision_title: z.string().trim().min(1).max(500),
    decision_description: z.string().trim().max(5000).nullable().optional(),
    decision_date: z.iso.datetime().optional(),
    reason: z.string().trim().min(1).max(5000),
    related_issue_id: z.string().uuid().nullable().optional(),
    evidence_document_id: z.string().uuid().nullable().optional(),
  }),
};

type ParsedWrite = {
  [K in Resource]: { resource: K; input: z.infer<(typeof schemas)[K]> }
}[Resource];

type ParseWriteResult = { ok: true; value: ParsedWrite } | { ok: false; error: z.ZodError };

function parseWrite(resource: Resource, body: unknown): ParseWriteResult {
  switch (resource) {
    case "parties": {
      const parsed = schemas.parties.safeParse(body);
      return parsed.success ? { ok: true, value: { resource, input: parsed.data } } : { ok: false, error: parsed.error };
    }
    case "requirements": {
      const parsed = schemas.requirements.safeParse(body);
      return parsed.success ? { ok: true, value: { resource, input: parsed.data } } : { ok: false, error: parsed.error };
    }
    case "verifications": {
      const parsed = schemas.verifications.safeParse(body);
      return parsed.success ? { ok: true, value: { resource, input: parsed.data } } : { ok: false, error: parsed.error };
    }
    case "checklist": {
      const parsed = schemas.checklist.safeParse(body);
      return parsed.success ? { ok: true, value: { resource, input: parsed.data } } : { ok: false, error: parsed.error };
    }
    case "assessments": {
      const parsed = schemas.assessments.safeParse(body);
      return parsed.success ? { ok: true, value: { resource, input: parsed.data } } : { ok: false, error: parsed.error };
    }
    case "milestones": {
      const parsed = schemas.milestones.safeParse(body);
      return parsed.success ? { ok: true, value: { resource, input: parsed.data } } : { ok: false, error: parsed.error };
    }
    case "dependencies": {
      const parsed = schemas.dependencies.safeParse(body);
      return parsed.success ? { ok: true, value: { resource, input: parsed.data } } : { ok: false, error: parsed.error };
    }
    case "tasks": {
      const parsed = schemas.tasks.safeParse(body);
      return parsed.success ? { ok: true, value: { resource, input: parsed.data } } : { ok: false, error: parsed.error };
    }
    case "events": {
      const parsed = schemas.events.safeParse(body);
      return parsed.success ? { ok: true, value: { resource, input: parsed.data } } : { ok: false, error: parsed.error };
    }
    case "inspections": {
      const parsed = schemas.inspections.safeParse(body);
      return parsed.success ? { ok: true, value: { resource, input: parsed.data } } : { ok: false, error: parsed.error };
    }
    case "issues": {
      const parsed = schemas.issues.safeParse(body);
      return parsed.success ? { ok: true, value: { resource, input: parsed.data } } : { ok: false, error: parsed.error };
    }
    case "decisions": {
      const parsed = schemas.decisions.safeParse(body);
      return parsed.success ? { ok: true, value: { resource, input: parsed.data } } : { ok: false, error: parsed.error };
    }
  }
}

const patchSchemas = {
  parties: z.object({
    contact_id: z.string().uuid().nullable().optional(),
    responsibility: z.string().trim().max(2000).nullable().optional(),
    archived: z.boolean().optional(),
  }).refine((value) => Object.keys(value).length > 0),
  checklist: z.object({
    status: z.enum(["open", "done", "not_applicable"]).optional(),
    not_applicable_reason: z.string().trim().max(2000).nullable().optional(),
    evidence_document_id: z.string().uuid().nullable().optional(),
  }).refine((value) => Object.keys(value).length > 0),
  requirements: z.object({
    category: z.enum(["product", "quantity", "quality", "packaging", "labelling", "documentation", "delivery", "other"]).optional(),
    description: z.string().trim().min(1).max(10000).optional(),
    expected_value: z.string().trim().max(2000).nullable().optional(),
    tolerance: z.string().trim().max(1000).nullable().optional(),
    unit: z.string().trim().max(100).nullable().optional(),
    source: z.string().trim().min(1).max(2000).optional(),
    phase1_status: z.enum(["draft", "awaiting_confirmation", "confirmed"]).optional(),
  }).refine((value) => Object.keys(value).length > 0),
  milestones: z.object({
    title: z.string().trim().min(1).max(500).optional(),
    description: z.string().trim().max(5000).nullable().optional(),
    due_date: z.iso.date().nullable().optional(),
    phase1_status: z.enum(["not_started", "in_progress", "awaiting_external_party", "completed", "delayed", "cancelled"]).optional(),
  }).refine((value) => Object.keys(value).length > 0),
  tasks: z.object({
    title: z.string().trim().min(1).max(500).optional(),
    description: z.string().trim().max(5000).nullable().optional(),
    assigned_user_id: z.string().uuid().nullable().optional(),
    due_on: z.iso.date().nullable().optional(),
    priority: z.enum(["low", "normal", "high", "critical"]).optional(),
    phase1_status: z.enum(["open", "in_progress", "awaiting_response", "completed", "cancelled"]).optional(),
  }).refine((value) => Object.keys(value).length > 0),
  issues: z.object({
    title: z.string().trim().min(1).max(500).optional(),
    priority: z.enum(["low", "normal", "high", "critical"]).optional(),
    internal_owner_id: z.string().uuid().nullable().optional(),
    next_action: z.string().trim().max(5000).optional(),
    due_date: z.iso.date().nullable().optional(),
    status: z.enum(["open", "investigating", "awaiting_external_party", "escalated", "resolved", "closed"]).optional(),
    resolution_notes: z.string().trim().max(5000).nullable().optional(),
  }).refine((value) => Object.keys(value).length > 0),
  inspections: z.object({
    outcome: z.enum(["meets_checked_criteria", "discrepancy_identified", "inconclusive", "not_completed"]).nullable().optional(),
    findings: z.string().trim().max(10000).nullable().optional(),
    limitations: z.string().trim().max(5000).nullable().optional(),
    scheduled_date: z.iso.date().nullable().optional(),
  }).refine((value) => Object.keys(value).length > 0),
  // Document files are immutable; only the review state and access flag change.
  documents: z.object({
    review_status: z.enum(["not_reviewed", "under_review", "accepted_for_record", "rejected"]).optional(),
    is_restricted: z.boolean().optional(),
    expiry_date: z.iso.date().nullable().optional(),
  }).refine((value) => Object.keys(value).length > 0),
};

const patchTables: Record<keyof typeof patchSchemas, string> = {
  parties: "transaction_parties",
  checklist: "transaction_checklist_items",
  requirements: "requirements",
  milestones: "milestones",
  tasks: "tasks",
  issues: "issues",
  inspections: "inspections",
  documents: "documents",
};

type Resource = keyof typeof resourceConfig;

function isUuid(value: string) {
  return z.string().uuid().safeParse(value).success;
}

function legacyMilestoneStatus(status: z.infer<typeof schemas.milestones>["phase1_status"]) {
  return status === "not_started" ? "pending" : status;
}

function legacyIssueSeverity(priority: z.infer<typeof schemas.issues>["priority"]) {
  return priority === "normal" ? "medium" : priority;
}

async function readJson(request: Request): Promise<{ body?: unknown; response?: Response }> {
  try {
    return { body: await request.json() };
  } catch {
    return { response: json(request, { error: "Request body must be valid JSON" }, { status: 400 }) };
  }
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string; resource: string }> },
) {
  const auth = await requireRole(request, ["admin", "operations", "viewer"]);
  if ("error" in auth) return json(request, { error: auth.error }, { status: auth.status });
  const { id, resource: resourceName } = await context.params;
  if (!isUuid(id)) return json(request, { error: "Invalid transaction id" }, { status: 400 });
  if (!Object.prototype.hasOwnProperty.call(resourceConfig, resourceName)) return json(request, { error: "Unknown transaction resource" }, { status: 404 });
  const resource = resourceName as Resource;
  const config = resourceConfig[resource];
  const params = request.nextUrl.searchParams;
  const limit = Math.min(Math.max(Number(params.get("limit")) || 50, 1), 100);
  const offset = Math.min(Math.max(Number(params.get("offset")) || 0, 0), 10000);
  const admin = createAdminClient();
  const selection = resource === "assessments"
    ? "*,assessment_items(*)"
    : resource === "issues" ? "*,issue_updates(*)" : "*";
  let query = admin.from(config.table).select(selection, { count: "exact" })
    .eq("transaction_id", id).order(config.order, { ascending: false }).range(offset, offset + limit - 1);
  const search = params.get("q")?.trim().slice(0, 100);
  if (search && config.search) query = query.ilike(config.search, `%${search}%`);
  if (resource === "parties" && params.get("include_archived") !== "true") query = query.is("archived_at", null);
  const status = params.get("status");
  if (status && ["checklist", "issues"].includes(resource)) query = query.eq("status", status);
  if (status && ["tasks", "milestones"].includes(resource)) query = query.eq("phase1_status", status);
  const { data, error, count } = await query;
  if (error) return json(request, { error: "Could not retrieve transaction resource" }, { status: 500 });
  return json(request, { data, pagination: { limit, offset, total: count ?? 0 } });
}

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string; resource: string }> },
) {
  const auth = await requireRole(request, ["admin", "operations"]);
  if ("error" in auth) return json(request, { error: auth.error }, { status: auth.status });
  const { id, resource: resourceName } = await context.params;
  if (!isUuid(id)) return json(request, { error: "Invalid transaction id" }, { status: 400 });
  if (!Object.prototype.hasOwnProperty.call(schemas, resourceName)) return json(request, { error: "Unknown transaction resource" }, { status: 404 });
  const resource = resourceName as Resource;
  const parsedBody = await readJson(request);
  if (parsedBody.response) return parsedBody.response;
  const parsed = parseWrite(resource, parsedBody.body);
  if (!parsed.ok) return json(request, { error: "Invalid resource data", details: parsed.error.issues }, { status: 400 });

  const admin = createAdminClient();
  let data: unknown;
  let error: { code?: string; message?: string } | null = null;
  const createdBy = auth.user.id;

  switch (parsed.value.resource) {
    case "parties": {
      const input = parsed.value.input;
      const result = await admin.from("transaction_parties")
        .insert({ ...input, transaction_id: id, created_by: createdBy, updated_by: createdBy }).select("*").single();
      data = result.data;
      error = result.error;
      if (result.error?.code === "23505") {
        // The same organization and role was added before and archived: restore it.
        const restored = await admin.from("transaction_parties")
          .update({ archived_at: null, contact_id: input.contact_id ?? null, responsibility: input.responsibility ?? null, updated_by: createdBy })
          .eq("transaction_id", id).eq("organization_id", input.organization_id).eq("role", input.role)
          .not("archived_at", "is", null).select("*").maybeSingle();
        if (restored.error) error = restored.error;
        else if (restored.data) {
          data = restored.data;
          error = null;
        }
      }
      break;
    }
    case "requirements": {
      const input = parsed.value.input;
      if (input.requirement_key) {
        const result = await admin.rpc("create_requirement_version", {
          p_transaction_id: id, p_requirement_key: input.requirement_key, p_category: input.category,
          p_description: input.description, p_expected_value: input.expected_value ?? null,
          p_tolerance: input.tolerance ?? null, p_unit: input.unit ?? null, p_source: input.source,
          p_change_reason: input.change_reason ?? null, p_change_approved_by: input.change_approved_by ?? null,
          p_actor: createdBy,
        });
        data = result.data;
        error = result.error;
      } else {
        const result = await admin.from("requirements").insert({
          requirement_key: crypto.randomUUID(), transaction_id: id, category: input.category,
          description: input.description, expected_value: input.expected_value ?? null,
          tolerance: input.tolerance ?? null, unit: input.unit ?? null, source: input.source,
          phase1_status: "draft", created_by: createdBy, updated_by: createdBy,
        }).select("*").single();
        data = result.data;
        error = result.error;
      }
      break;
    }
    case "verifications": {
      const input = parsed.value.input;
      const result = await admin.from("verifications").insert({
        ...input, transaction_id: id, evidence_type: input.evidence_origin === "supplier_provided"
          ? "provider-stated" : input.evidence_origin === "third_party_source" ? "partner-assessed" : "globxlink-checked",
        subject: input.claim_checked, method: input.verification_method, result: input.check_result,
        evidence_date: new Date().toISOString().slice(0, 10), source: input.evidence_source,
        checked_by: createdBy, created_by: createdBy, checked_at: new Date().toISOString(),
      }).select("*").single();
      data = result.data;
      error = result.error;
      break;
    }
    case "checklist": {
      const input = parsed.value.input;
      const result = await admin.from("transaction_checklist_items").insert({
        ...input, mandatory: input.is_mandatory, transaction_id: id,
        created_by: createdBy, updated_by: createdBy,
      }).select("*").single();
      data = result.data;
      error = result.error;
      break;
    }
    case "assessments": {
      const input = parsed.value.input;
      const result = await admin.rpc("create_phase1_assessment", {
        p_transaction_id: id, p_actor: createdBy, p_summary: input.summary ?? null,
        p_issued: input.issued, p_items: input.items,
      });
      data = result.data;
      error = result.error;
      break;
    }
    case "milestones": {
      const input = parsed.value.input;
      const result = await admin.from("milestones").insert({
        ...input, transaction_id: id, name: input.title, title: input.title,
        status: legacyMilestoneStatus(input.phase1_status),
        completed_at: input.phase1_status === "completed" ? new Date().toISOString() : null,
        created_by: createdBy, updated_by: createdBy,
      }).select("*").single();
      data = result.data;
      error = result.error;
      break;
    }
    case "dependencies": {
      const input = parsed.value.input;
      const result = await admin.from("milestone_dependencies").insert({
        ...input, transaction_id: id, created_by: createdBy,
      }).select("*").single();
      data = result.data;
      error = result.error;
      break;
    }
    case "tasks": {
      const input = parsed.value.input;
      const result = await admin.from("tasks").insert({
        ...input, transaction_id: id, owner: input.assigned_user_id,
        due_date: input.due_on ? `${input.due_on}T00:00:00.000Z` : null,
        status: input.phase1_status,
        completed_at: input.phase1_status === "completed" ? new Date().toISOString() : null,
        created_by: createdBy, updated_by: createdBy,
      }).select("*").single();
      data = result.data;
      error = result.error;
      break;
    }
    case "events": {
      const input = parsed.value.input;
      const result = await admin.from("transaction_events").insert({
        ...input, transaction_id: id, event_date: input.event_date ?? new Date().toISOString(),
        recorded_at: new Date().toISOString(), recorded_by: createdBy,
        source: input.source_type, source_type: input.source_type,
      }).select("*").single();
      data = result.data;
      error = result.error;
      break;
    }
    case "inspections": {
      const input = parsed.value.input;
      const result = await admin.from("inspections").insert({
        ...input, transaction_id: id, scope: input.inspection_scope,
        inspection_type: input.phase1_type === "specialist_partner_inspection" ? "specialist" : "basic",
        created_by: createdBy, updated_by: createdBy,
      }).select("*").single();
      data = result.data;
      error = result.error;
      break;
    }
    case "issues": {
      const input = parsed.value.input;
      const resolved = ["resolved", "closed"].includes(input.status);
      const result = await admin.from("issues").insert({
        ...input, transaction_id: id, severity: legacyIssueSeverity(input.priority),
        owner: input.internal_owner_id, internal_owner_id: input.internal_owner_id,
        resolution: input.resolution_notes, resolved_at: resolved ? new Date().toISOString() : null,
        created_by: createdBy, updated_by: createdBy,
      }).select("*").single();
      data = result.data;
      error = result.error;
      break;
    }
    case "decisions": {
      const input = parsed.value.input;
      const result = await admin.from("decisions").insert({
        ...input, transaction_id: id, decision: input.decision_title,
        rationale: input.reason, decided_by: createdBy,
        decision_maker: auth.user.email ?? auth.user.id,
        decision_date: input.decision_date ?? new Date().toISOString(),
        decided_at: input.decision_date ?? new Date().toISOString(),
        recorded_by: createdBy, created_by: createdBy, updated_by: createdBy,
      }).select("*").single();
      data = result.data;
      error = result.error;
      break;
    }
  }

  if (error) {
    if (error.code === "23505") return json(request, { error: "This resource already exists" }, { status: 409 });
    if (error.code === "P0001") return json(request, { error: error.message ?? "Resource violates a business rule" }, { status: 400 });
    if (["23503", "23514", "23502", "22P02"].includes(error.code ?? "")) {
      return json(request, { error: "Resource data violates a database rule" }, { status: 400 });
    }
    return json(request, { error: "Could not create transaction resource" }, { status: 500 });
  }
  return json(request, { data }, { status: 201 });
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string; resource: string }> },
) {
  const auth = await requireRole(request, ["admin", "operations"]);
  if ("error" in auth) return json(request, { error: auth.error }, { status: auth.status });
  const { id, resource: resourceName } = await context.params;
  if (!isUuid(id)) return json(request, { error: "Invalid transaction id" }, { status: 400 });
  if (!Object.prototype.hasOwnProperty.call(patchSchemas, resourceName)) return json(request, { error: "This resource cannot be updated" }, { status: 405 });
  const resource = resourceName as keyof typeof patchSchemas;
  const params = new URL(request.url).searchParams;
  const recordId = params.get("record_id");
  if (!recordId || !isUuid(recordId)) return json(request, { error: "A valid record_id is required" }, { status: 400 });
  const parsedBody = await readJson(request);
  if (parsedBody.response) return parsedBody.response;
  const parsed = patchSchemas[resource].safeParse(parsedBody.body);
  if (!parsed.success) return json(request, { error: "Invalid update data", details: parsed.error.issues }, { status: 400 });

  const admin = createAdminClient();
  const input = parsed.data;
  const update: Record<string, unknown> = { ...input, updated_by: auth.user.id };
  if (resource === "parties") {
    const partyInput = input as z.infer<typeof patchSchemas.parties>;
    delete update.archived;
    if (partyInput.archived !== undefined) update.archived_at = partyInput.archived ? new Date().toISOString() : null;
  } else if (resource === "requirements") {
    const requirementInput = input as z.infer<typeof patchSchemas.requirements>;
    if (requirementInput.phase1_status === "confirmed") {
      update.confirmed_by = auth.user.email ?? auth.user.id;
      update.confirmed_at = new Date().toISOString();
    }
    if (requirementInput.phase1_status && requirementInput.phase1_status !== "confirmed") {
      update.confirmed_by = null;
      update.confirmed_at = null;
    }
  } else if (resource === "checklist") {
    const checklistInput = input as z.infer<typeof patchSchemas.checklist>;
    if (checklistInput.status === "done") {
      update.completed_by = auth.user.id;
      update.completed_at = new Date().toISOString();
    } else if (checklistInput.status) {
      update.completed_by = null;
      update.completed_at = null;
    }
    if (checklistInput.status === "not_applicable") {
      update.not_applicable_reason = checklistInput.not_applicable_reason?.trim();
      update.na_reason = checklistInput.not_applicable_reason?.trim();
    }
  } else if (resource === "milestones") {
    const milestoneInput = input as z.infer<typeof patchSchemas.milestones>;
    if (milestoneInput.phase1_status) {
      update.status = legacyMilestoneStatus(milestoneInput.phase1_status);
      update.completed_at = milestoneInput.phase1_status === "completed" ? new Date().toISOString() : null;
    }
  } else if (resource === "tasks") {
    const taskInput = input as z.infer<typeof patchSchemas.tasks>;
    if (taskInput.phase1_status) {
      update.status = taskInput.phase1_status;
      update.completed_at = taskInput.phase1_status === "completed" ? new Date().toISOString() : null;
    }
    if ("assigned_user_id" in taskInput) update.owner = taskInput.assigned_user_id;
    if ("due_on" in taskInput) update.due_date = taskInput.due_on ? `${taskInput.due_on}T00:00:00.000Z` : null;
  } else if (resource === "issues") {
    const issueInput = input as z.infer<typeof patchSchemas.issues>;
    if (issueInput.priority) update.severity = legacyIssueSeverity(issueInput.priority);
    if ("internal_owner_id" in issueInput) update.owner = issueInput.internal_owner_id;
    if (issueInput.status && ["resolved", "closed"].includes(issueInput.status)) {
      if (!issueInput.resolution_notes?.trim()) {
        const { data: current, error: currentError } = await admin.from("issues")
          .select("resolution_notes").eq("id", recordId).eq("transaction_id", id).maybeSingle();
        if (currentError) return json(request, { error: "Could not validate issue update" }, { status: 500 });
        if (!current?.resolution_notes?.trim()) {
          return json(request, { error: "Resolution notes are required" }, { status: 400 });
        }
      }
      update.resolved_at = new Date().toISOString();
    } else if (issueInput.status) {
      update.resolved_at = null;
    }
    if ("resolution_notes" in issueInput) update.resolution = issueInput.resolution_notes;
  } else if (resource === "documents") {
    const documentInput = input as z.infer<typeof patchSchemas.documents>;
    if (documentInput.is_restricted !== undefined) update.restricted = documentInput.is_restricted;
    const { data: current, error: currentError } = await admin.from("documents")
      .select("review_status").eq("id", recordId).eq("transaction_id", id).maybeSingle();
    if (currentError) return json(request, { error: "Could not validate document update" }, { status: 500 });
    if (current?.review_status === "superseded") {
      return json(request, { error: "A superseded document version cannot be changed; update the latest version." }, { status: 400 });
    }
  }

  const result = await admin.from(patchTables[resource])
    .update(update).eq("id", recordId).eq("transaction_id", id).select("*").maybeSingle();
  if (result.error) {
    if (result.error.code === "P0001") {
      return json(request, { error: result.error.message }, { status: 400 });
    }
    if (["23503", "23514", "23502"].includes(result.error.code ?? "")) {
      return json(request, { error: "Resource update violates a business rule" }, { status: 400 });
    }
    return json(request, { error: "Could not update transaction resource" }, { status: 500 });
  }
  if (!result.data) return json(request, { error: "Transaction resource not found" }, { status: 404 });
  return json(request, { data: result.data });
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string; resource: string }> },
) {
  const auth = await requireRole(request, ["admin", "operations"]);
  if ("error" in auth) return json(request, { error: auth.error }, { status: auth.status });
  const { id, resource } = await context.params;
  if (resource === "parties") {
    return json(request, { error: "Parties cannot be deleted; PATCH the party with archived: true instead." }, { status: 405 });
  }
  if (resource !== "dependencies") {
    return json(request, { error: "Hard deletion is disabled; archive or close this record instead." }, { status: 405 });
  }

  // A dependency is only a link between two milestones, so a wrong one can be removed.
  if (!isUuid(id)) return json(request, { error: "Invalid transaction id" }, { status: 400 });
  const params = request.nextUrl.searchParams;
  const milestoneId = params.get("milestone_id");
  const dependsOnId = params.get("depends_on_id");
  if (!milestoneId || !dependsOnId || !isUuid(milestoneId) || !isUuid(dependsOnId)) {
    return json(request, { error: "Valid milestone_id and depends_on_id are required" }, { status: 400 });
  }
  const admin = createAdminClient();
  const result = await admin.from("milestone_dependencies").delete()
    .eq("transaction_id", id).eq("milestone_id", milestoneId).eq("depends_on_id", dependsOnId)
    .select("*").maybeSingle();
  if (result.error) {
    if (result.error.code === "P0001") return json(request, { error: result.error.message }, { status: 400 });
    return json(request, { error: "Could not remove milestone dependency" }, { status: 500 });
  }
  if (!result.data) return json(request, { error: "Milestone dependency not found" }, { status: 404 });
  return json(request, { data: result.data });
}
