/** Display helpers shared by the admin pages. */

/** "not_started" → "Not started". Free text is returned unchanged. */
export function humanize(value: string | null | undefined): string {
  if (!value) return "";
  if (!/^[a-z0-9_-]+$/.test(value)) return value;
  const spaced = value.replace(/[_-]+/g, " ").trim();
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

export type Tone = "good" | "warn" | "bad" | "info" | "neutral";

const tones: Record<string, Tone> = {
  // finished or positive
  completed: "good", complete: "good", done: "good", confirmed: "good", accepted_for_record: "good",
  resolved: "good", closed: "neutral", meets_checked_criteria: "good", active: "info", qualified: "good",
  // waiting or in motion
  in_progress: "info", investigating: "info", reviewing: "info", under_review: "warn", open: "info",
  awaiting_external_party: "warn", awaiting_response: "warn", awaiting_confirmation: "warn", on_hold: "warn",
  delayed: "warn", partially_confirmed: "warn", inconclusive: "warn", high: "warn", draft: "neutral",
  not_started: "neutral", not_reviewed: "neutral", new: "info", unable_to_verify: "warn",
  // problems
  critical: "bad", escalated: "bad", rejected: "bad", cancelled: "neutral", declined: "neutral",
  not_confirmed: "bad", discrepancy_identified: "bad", overdue: "bad", superseded: "neutral",
  not_applicable: "neutral", not_completed: "warn",
};

export function statusTone(value: string | null | undefined): Tone {
  return (value && tones[value]) || "neutral";
}

/** A date-only or timestamp value as "8 Dec 2026"; "—" when empty. */
export function formatDate(value: string | null | undefined, locale = "en-GB"): string {
  if (!value) return "—";
  const date = /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T12:00:00Z`) : new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString(locale, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
}

export function formatDateTime(value: string | null | undefined, locale = "en-GB"): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString(locale, { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "UTC" }) + " UTC";
}

/** True when a date-only value is before today (UTC). */
export function isPast(value: string | null | undefined): boolean {
  if (!value) return false;
  return value.slice(0, 10) < new Date().toISOString().slice(0, 10);
}

/** The name of an embedded organisation row returned by a PostgREST join. */
export function embeddedName(value: unknown): string | null {
  const row = (Array.isArray(value) ? value[0] : value) as { name?: string | null; legal_name?: string | null; reference?: string | null } | null | undefined;
  return row?.legal_name || row?.name || row?.reference || null;
}

export const corridorOptions = [
  ["turkiye_to_africa", "Türkiye → Africa"],
  ["africa_to_turkiye", "Africa → Türkiye"],
  ["other", "Other"],
] as const;

export function corridorLabel(direction: string | null | undefined, text?: string | null): string {
  const match = corridorOptions.find(([value]) => value === direction);
  if (text && (!match || direction === "other")) return text;
  return match && direction !== "other" ? match[1] : text || "—";
}

export const stages = ["verify", "structure", "track", "coordinate"] as const;
