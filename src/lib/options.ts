/**
 * Allowed values for the Phase 1 records. They mirror the zod schemas in
 * src/app/api/transactions/[id]/resources/[resource]/route.ts and the
 * database enums, so forms only offer values the API accepts.
 */
export const transactionStatuses = ["draft", "active", "on_hold", "completed", "cancelled", "closed"] as const;
export const partyRoles = ["buyer", "supplier", "agent", "logistics", "inspector", "other"] as const;
export const organizationTypes = ["buyer", "supplier", "logistics", "inspection", "bank_financial", "other"] as const;
export const organizationStatuses = ["under_review", "active", "inactive"] as const;
export const requirementCategories = ["product", "quantity", "quality", "packaging", "labelling", "documentation", "delivery", "other"] as const;
export const requirementStatuses = ["draft", "awaiting_confirmation", "confirmed"] as const;
export const checkCategories = ["legal_identity", "representative_authority", "address", "bank_details", "references", "capability", "other"] as const;
export const evidenceOrigins = ["supplier_provided", "third_party_source", "globxlink_checked"] as const;
export const checkResults = ["confirmed", "partially_confirmed", "not_confirmed", "unable_to_verify"] as const;
export const documentTypes = ["registration", "invoice", "contract", "specification", "packing_list", "certificate", "inspection_report", "shipping_document", "photo_video", "other"] as const;
export const documentReviewStatuses = ["not_reviewed", "under_review", "accepted_for_record", "rejected"] as const;
export const checklistStatuses = ["open", "done", "not_applicable"] as const;
export const milestoneCategories = ["verification", "commercial", "production", "payment", "documentation", "inspection", "shipment", "delivery", "other"] as const;
export const milestoneStatuses = ["not_started", "in_progress", "awaiting_external_party", "completed", "delayed", "cancelled"] as const;
export const priorities = ["low", "normal", "high", "critical"] as const;
export const taskStatuses = ["open", "in_progress", "awaiting_response", "completed", "cancelled"] as const;
export const timelineTracks = ["transaction", "goods"] as const;
export const eventTypes = ["stage_change", "status_change", "milestone_update", "document_received", "inspection", "shipment_update", "issue_raised", "decision", "specification_change", "payment_milestone_status", "other"] as const;
export const eventSources = ["internal", "buyer", "supplier", "carrier", "logistics", "inspector", "other"] as const;
export const goodsSteps = ["production_ready", "quantity_packaging_check", "loading_sealed", "departed", "in_transit", "transshipment", "customs_update", "arrived", "delivered", "condition_event"] as const;
export const inspectionTypes = ["basic_globxlink_check", "specialist_partner_inspection"] as const;
export const inspectionOutcomes = ["meets_checked_criteria", "discrepancy_identified", "inconclusive", "not_completed"] as const;
export const issueCategories = ["quality", "quantity", "documentation", "payment", "production", "shipment", "communication", "other"] as const;
export const issueStatuses = ["open", "investigating", "awaiting_external_party", "escalated", "resolved", "closed"] as const;
export const assessmentSections = ["confirmed", "unconfirmed", "missing", "concern", "dependency", "recommended_action", "next_step"] as const;
export const enquiryStatuses = ["new", "reviewing", "qualified", "closed", "declined"] as const;
export const enquiryTypes = ["contact", "provider_request", "assessment_request"] as const;

/** Pairs [value, label] for a select, with labels passed through the page's translate function. */
export function optionList(values: readonly string[], t: (text: string) => string): Array<[string, string]> {
  return values.map((value) => [value, t(value)]);
}

export const evidenceOriginLabels: Record<string, string> = {
  supplier_provided: "Provider-stated",
  third_party_source: "Third-party sourced",
  globxlink_checked: "GlobxLink-checked",
};
