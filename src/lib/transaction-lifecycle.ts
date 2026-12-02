export const transactionStatuses = ["draft", "active", "on_hold", "completed", "cancelled", "closed"] as const;
export type TransactionStatus = (typeof transactionStatuses)[number];

/**
 * Allowed status moves. The database trigger phase1_transaction_change
 * enforces the same table; this copy lets the interface offer only valid moves.
 */
const transitions: Record<TransactionStatus, readonly TransactionStatus[]> = {
  draft: ["active", "cancelled"],
  active: ["on_hold", "completed", "cancelled"],
  on_hold: ["active", "cancelled"],
  completed: ["closed", "active"],
  cancelled: [],
  closed: [],
};

export function isTransactionStatus(value: unknown): value is TransactionStatus {
  return typeof value === "string" && (transactionStatuses as readonly string[]).includes(value);
}

export function nextStatuses(status: string): readonly TransactionStatus[] {
  return isTransactionStatus(status) ? transitions[status] : transactionStatuses;
}

export function canTransition(from: string, to: string) {
  return from === to || (isTransactionStatus(to) && nextStatuses(from).includes(to));
}
