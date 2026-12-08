"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { describeApiError } from "./ResourceForm";

/** Records a Trade Readiness & Coordination Assessment: one text box per section, one item per line. */
export default function AssessmentForm({
  action,
  sections,
  title,
}: {
  action: string;
  sections: ReadonlyArray<readonly [string, string]>;
  title: string;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [, startTransition] = useTransition();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const items = sections.flatMap(([section]) =>
      String(data.get(section) || "").split("\n").map((line) => line.trim()).filter(Boolean)
        .map((description, index) => ({ section, description, sort_order: index })));
    if (!items.length && !String(data.get("summary") || "").trim()) {
      setError("Add a summary or at least one item.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(action, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ summary: String(data.get("summary") || "").trim() || null, issued: data.get("issued") === "on", items }),
      });
      const body = await response.json().catch(() => null);
      if (!response.ok) {
        setError(describeApiError(body, "The assessment could not be saved."));
        return;
      }
      form.reset();
      (form.closest("details") as HTMLDetailsElement | null)?.removeAttribute("open");
      startTransition(() => router.refresh());
    } catch {
      setError("The server could not be reached.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <details className="form-panel">
      <summary><span className="plus" aria-hidden="true">+</span>{title}</summary>
      <form className="form-grid" onSubmit={submit}>
        <label className="full"><span>Summary</span><textarea name="summary" rows={3} maxLength={10000} /></label>
        {sections.map(([section, label]) => (
          <label key={section}><span>{label}</span><textarea name={section} rows={3} placeholder="One item per line" /></label>
        ))}
        <label className="check full"><input type="checkbox" name="issued" /><span>Issued to the client</span></label>
        <div className="form-actions full">
          {error ? <p className="form-error" role="alert">{error}</p> : <span />}
          <button className="primary-button" type="submit" disabled={busy}>{busy ? "Saving…" : "Save assessment"}</button>
        </div>
      </form>
    </details>
  );
}
