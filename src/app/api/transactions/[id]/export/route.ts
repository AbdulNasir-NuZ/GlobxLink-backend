import { NextRequest } from "next/server";
import { z } from "zod";
import { corsHeaders, json } from "@/lib/api";
import { requireRole } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase";

export async function OPTIONS(request: Request) {
  return new Response(null, { status: 204, headers: corsHeaders(request) });
}

function csvCell(value: unknown) {
  let text = value == null ? "" : String(value);
  if (/^[\s]*[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""').replace(/\r?\n/g, " ")}"`;
}

function csvPayload(groups: Record<string, unknown[]>) {
  const rows = [["record_type", "record_id", "transaction_id", "payload_json"].map(csvCell).join(",")];
  for (const [type, records] of Object.entries(groups)) {
    for (const record of records) {
      const value = typeof record === "object" && record !== null ? record as Record<string, unknown> : {};
      rows.push([
        csvCell(type),
        csvCell(value.id ?? value.milestone_id ?? ""),
        csvCell(value.transaction_id ?? ""),
        csvCell(JSON.stringify(record)),
      ].join(","));
    }
  }
  return rows.join("\r\n");
}

function isUuid(value: string) {
  return z.string().uuid().safeParse(value).success;
}

export async function GET(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const auth = await requireRole(request, ["admin", "operations"]);
  if ("error" in auth) return json(request, { error: auth.error }, { status: auth.status });
  const { id } = await context.params;
  if (!isUuid(id)) return json(request, { error: "Invalid transaction id" }, { status: 400 });
  const admin = createAdminClient();
  const { data: transaction, error: transactionError } = await admin.from("transactions").select("*").eq("id", id).maybeSingle();
  if (transactionError) return json(request, { error: "Could not retrieve transaction export" }, { status: 500 });
  if (!transaction) return json(request, { error: "Transaction not found" }, { status: 404 });

  const [
    parties, requirements, verifications, documents, checklist, assessments,
    milestones, dependencies, tasks, events, inspections, issues, decisions,
  ] = await Promise.all([
    admin.from("transaction_parties").select("*").eq("transaction_id", id),
    admin.from("requirements").select("*").eq("transaction_id", id).order("created_at"),
    admin.from("verifications").select("*").eq("transaction_id", id).order("checked_at"),
    admin.from("documents").select("id,organization_id,document_key,version_number,document_name,document_type,mime_type,size_bytes,sha256,source_party,document_date,uploaded_by,uploaded_at,review_status,is_restricted,expiry_date,notes")
      .eq("transaction_id", id).order("uploaded_at", { ascending: false }),
    admin.from("transaction_checklist_items").select("*").eq("transaction_id", id).order("created_at"),
    admin.from("assessments").select("*").eq("transaction_id", id).order("version"),
    admin.from("milestones").select("*").eq("transaction_id", id).order("created_at"),
    admin.from("milestone_dependencies").select("*").eq("transaction_id", id).order("created_at"),
    admin.from("tasks").select("*").eq("transaction_id", id).order("created_at"),
    admin.from("transaction_events").select("*").eq("transaction_id", id).order("event_date"),
    admin.from("inspections").select("*").eq("transaction_id", id).order("created_at"),
    admin.from("issues").select("*").eq("transaction_id", id).order("created_at"),
    admin.from("decisions").select("*").eq("transaction_id", id).order("decision_date"),
  ]);
  const moduleResults = [
    parties, requirements, verifications, documents, checklist, assessments, milestones,
    dependencies, tasks, events, inspections, issues, decisions,
  ];
  if (moduleResults.some((result) => result.error)) {
    return json(request, { error: "Could not collect all transaction records for export" }, { status: 500 });
  }

  const partyRecords = parties.data ?? [];
  const issueRecords = issues.data ?? [];
  const assessmentRecords = assessments.data ?? [];
  const transactionDocuments = documents.data ?? [];
  const organizationIds = [...new Set([
    transaction.buyer_id,
    transaction.supplier_id,
    ...partyRecords.map((party) => party.organization_id),
    ...transactionDocuments.map((document) => document.organization_id),
  ].filter((value): value is string => Boolean(value)))];
  const assessmentIds = assessmentRecords.map((assessment) => assessment.id);
  const issueIds = issueRecords.map((issue) => issue.id);
  const [organizationsResult, contactsResult, organizationDocumentsResult, assessmentItemsResult, issueUpdatesResult] = await Promise.all([
    organizationIds.length
      ? admin.from("organizations").select("*").in("id", organizationIds)
      : Promise.resolve({ data: [], error: null }),
    organizationIds.length
      ? admin.from("contacts").select("*").in("organization_id", organizationIds)
      : Promise.resolve({ data: [], error: null }),
    organizationIds.length
      ? admin.from("documents").select("id,organization_id,document_key,version_number,document_name,document_type,mime_type,size_bytes,sha256,source_party,document_date,uploaded_by,uploaded_at,review_status,is_restricted,expiry_date,notes")
        .in("organization_id", organizationIds).order("uploaded_at", { ascending: false })
      : Promise.resolve({ data: [], error: null }),
    assessmentIds.length
      ? admin.from("assessment_items").select("*").in("assessment_id", assessmentIds).order("sort_order")
      : Promise.resolve({ data: [], error: null }),
    issueIds.length
      ? admin.from("issue_updates").select("*").in("issue_id", issueIds).order("created_at")
      : Promise.resolve({ data: [], error: null }),
  ]);
  if (organizationsResult.error || contactsResult.error || organizationDocumentsResult.error || assessmentItemsResult.error || issueUpdatesResult.error) {
    return json(request, { error: "Could not collect all linked records for export" }, { status: 500 });
  }

  const documentsById = new Map([
    ...transactionDocuments,
    ...(organizationDocumentsResult.data ?? []),
  ].map((document) => [document.id, document]));
  const groups: Record<string, unknown[]> = {
    transactions: [transaction],
    parties: partyRecords,
    organizations: organizationsResult.data ?? [],
    contacts: contactsResult.data ?? [],
    requirements: requirements.data ?? [],
    verifications: verifications.data ?? [],
    documents: [...documentsById.values()],
    checklist: checklist.data ?? [],
    assessments: assessmentRecords,
    assessment_items: assessmentItemsResult.data ?? [],
    milestones: milestones.data ?? [],
    milestone_dependencies: dependencies.data ?? [],
    tasks: tasks.data ?? [],
    events: events.data ?? [],
    inspections: inspections.data ?? [],
    issues: issueRecords,
    issue_updates: issueUpdatesResult.data ?? [],
    decisions: decisions.data ?? [],
  };
  const exportedAt = new Date().toISOString();
  const counts = Object.fromEntries(Object.entries(groups).map(([type, records]) => [type, records.length]));
  const bundle = {
    format_version: "globxlink-phase1-export-v1",
    exported_at: exportedAt,
    transaction_reference: transaction.reference,
    records: groups,
    document_index: groups.documents,
    csv: csvPayload(groups),
  };
  const { error: auditError } = await admin.from("audit_log").insert({
    actor_id: auth.user.id,
    entity_type: "transaction",
    entity_id: id,
    action: "exported",
    details: { format: "json_csv", exported_at: exportedAt, counts },
    new_value: { format: "json_csv", counts },
    at: exportedAt,
  });
  if (auditError) return json(request, { error: "Transaction export could not be audited" }, { status: 500 });

  return new Response(JSON.stringify(bundle), {
    status: 200,
    headers: {
      ...corsHeaders(request),
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="${transaction.reference}-export.json"`,
      "Cache-Control": "no-store",
    },
  });
}
