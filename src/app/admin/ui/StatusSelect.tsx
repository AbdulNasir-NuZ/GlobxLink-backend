"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { describeApiError } from "./ResourceForm";

/**
 * A status dropdown that saves as soon as it changes. Options listed in
 * `needsNote` ask for a short note first (for example a resolution note or the
 * reason an item does not apply), which is sent as `noteField`.
 */
export default function StatusSelect({
  action,
  field,
  value,
  options,
  needsNote = [],
  noteField,
  noteLabel = "Note",
  disabled = false,
  label,
}: {
  action: string;
  field: string;
  value: string;
  options: ReadonlyArray<readonly [string, string]>;
  needsNote?: string[];
  noteField?: string;
  noteLabel?: string;
  disabled?: boolean;
  label: string;
}) {
  const router = useRouter();
  const [current, setCurrent] = useState(value);
  const [pending, setPending] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [, startTransition] = useTransition();

  async function save(next: string, noteText?: string) {
    setBusy(true);
    setError(null);
    try {
      const body: Record<string, unknown> = { [field]: next === "" ? null : next };
      if (noteField && noteText) body[noteField] = noteText;
      const response = await fetch(action, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        setError(describeApiError(result, "Could not save."));
        setCurrent(value);
        return;
      }
      setCurrent(next);
      setPending(null);
      setNote("");
      startTransition(() => router.refresh());
    } catch {
      setError("The server could not be reached.");
      setCurrent(value);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="status-select">
      <select
        aria-label={label}
        value={pending ?? current}
        disabled={disabled || busy}
        onChange={(event) => {
          const next = event.target.value;
          if (needsNote.includes(next) && noteField) setPending(next);
          else void save(next);
        }}
      >
        {options.map(([optionValue, optionLabel]) => <option key={optionValue} value={optionValue}>{optionLabel}</option>)}
      </select>
      {pending && (
        <div className="status-note">
          <input aria-label={noteLabel} placeholder={noteLabel} value={note} onChange={(event) => setNote(event.target.value)} />
          <button type="button" className="mini-button" disabled={!note.trim() || busy} onClick={() => void save(pending, note.trim())}>Save</button>
          <button type="button" className="mini-button ghost" onClick={() => { setPending(null); setNote(""); }}>Cancel</button>
        </div>
      )}
      {error && <small className="form-error" role="alert">{error}</small>}
    </div>
  );
}
