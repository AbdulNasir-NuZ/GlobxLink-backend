type DatabaseError = { code?: string | null; message?: string | null };

const constraintMessages: Record<string, string> = {
  phase1_active_requires_buyer_owner: "Select a buyer before the transaction becomes active.",
  phase1_completed_requires_date: "Enter the completion date before marking the transaction completed.",
  phase1_cancelled_requires_reason: "Enter a cancellation reason before cancelling the transaction.",
  phase1_checklist_na_has_reason: "Give a reason when marking a checklist item not applicable.",
  phase1_checklist_document_evidence: "Attach the required document before marking this item done.",
  phase1_issue_resolution_has_notes: "Add resolution notes before resolving or closing the issue.",
};

/** Turns a Postgres/PostgREST error into a sentence that can be shown to a user. */
export function describeDatabaseError(error: DatabaseError, fallback: string) {
  const message = error.message ?? "";
  // Business rules raised by triggers are written to be read by people.
  if (error.code === "P0001" && message) return message;
  for (const [constraint, text] of Object.entries(constraintMessages)) {
    if (message.includes(constraint)) return text;
  }
  if (error.code === "42501" || /row-level security/i.test(message)) {
    return "Your account does not have permission to make this change.";
  }
  if (error.code === "23505") return "A record with these details already exists.";
  return fallback;
}
