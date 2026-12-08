"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition, type FormEvent } from "react";

export type FieldSpec = {
  name: string;
  label: string;
  type?: "text" | "textarea" | "select" | "date" | "datetime" | "number" | "checkbox" | "email";
  options?: ReadonlyArray<readonly [string, string]>;
  required?: boolean;
  full?: boolean;
  placeholder?: string;
  hint?: string;
  defaultValue?: string | number | boolean | null;
  /** Leave out of the request when empty (default) or send null. */
  emptyAs?: "omit" | "null";
  maxLength?: number;
};

type ApiIssue = { path?: Array<string | number>; message?: string };

/** Turns an API error body into one readable sentence. */
export function describeApiError(body: unknown, fallback: string, labels: Record<string, string> = {}): string {
  const value = body as { error?: string; details?: ApiIssue[] } | null;
  const details = (value?.details ?? [])
    .map((issue) => {
      const field = issue.path?.[0];
      const label = field !== undefined ? labels[String(field)] ?? String(field).replaceAll("_", " ") : "";
      return [label, issue.message].filter(Boolean).join(": ");
    })
    .filter(Boolean);
  return [value?.error ?? fallback, ...details].join(" · ");
}

function readFields(form: HTMLFormElement, fields: FieldSpec[]) {
  const body: Record<string, unknown> = {};
  for (const field of fields) {
    const element = form.elements.namedItem(field.name) as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement | null;
    if (!element) continue;
    if (field.type === "checkbox") {
      body[field.name] = (element as HTMLInputElement).checked;
      continue;
    }
    const raw = element.value.trim();
    if (!raw) {
      if (field.emptyAs === "null") body[field.name] = null;
      continue;
    }
    if (field.type === "number") body[field.name] = Number(raw);
    else if (field.type === "datetime") body[field.name] = new Date(raw).toISOString();
    else body[field.name] = raw;
  }
  return body;
}

/**
 * A form that sends its fields as JSON to one of the internal API routes, shows
 * the API's validation message on failure and refreshes the page on success.
 */
export default function ResourceForm({
  action,
  method = "POST",
  fields,
  submitLabel,
  title,
  open = false,
  fixed,
  successMessage,
  className,
}: {
  action: string;
  method?: "POST" | "PATCH";
  fields: FieldSpec[];
  submitLabel: string;
  /** When set, the form sits inside a collapsible panel with this heading. */
  title?: string;
  open?: boolean;
  fixed?: Record<string, unknown>;
  successMessage?: string;
  className?: string;
}) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const detailsRef = useRef<HTMLDetailsElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [, startTransition] = useTransition();
  const labels = Object.fromEntries(fields.map((field) => [field.name, field.label]));

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setError(null);
    setNotice(null);
    setBusy(true);
    try {
      const response = await fetch(action, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...readFields(form, fields), ...fixed }),
      });
      const body = await response.json().catch(() => null);
      if (!response.ok) {
        setError(describeApiError(body, `The request failed (HTTP ${response.status}).`, labels));
        return;
      }
      if (method === "POST") form.reset();
      setNotice(successMessage ?? "Saved.");
      if (detailsRef.current && method === "POST") detailsRef.current.open = false;
      startTransition(() => router.refresh());
    } catch {
      setError("The server could not be reached. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  const formBody = (
    <form ref={formRef} onSubmit={submit} className={`form-grid ${className ?? ""}`} noValidate={false}>
      {fields.map((field) => {
        const id = `${action}-${field.name}`.replace(/[^\w-]/g, "_");
        const defaultValue = field.defaultValue === null || field.defaultValue === undefined ? undefined : String(field.defaultValue);
        const common = { id, name: field.name, required: field.required, placeholder: field.placeholder, maxLength: field.maxLength };
        let control;
        if (field.type === "textarea") control = <textarea {...common} rows={3} defaultValue={defaultValue} />;
        else if (field.type === "select") {
          control = (
            <select {...common} defaultValue={defaultValue ?? ""}>
              {!field.required && <option value="">—</option>}
              {field.required && defaultValue === undefined && <option value="" disabled>Select…</option>}
              {(field.options ?? []).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          );
        } else if (field.type === "checkbox") {
          return (
            <label key={field.name} className={`check ${field.full ? "full" : ""}`} htmlFor={id}>
              <input id={id} name={field.name} type="checkbox" defaultChecked={field.defaultValue === true} />
              <span>{field.label}</span>
            </label>
          );
        } else {
          const type = field.type === "datetime" ? "datetime-local" : field.type ?? "text";
          control = <input {...common} type={type} step={field.type === "number" ? "any" : undefined} defaultValue={defaultValue} />;
        }
        return (
          <label key={field.name} className={field.full || field.type === "textarea" ? "full" : undefined} htmlFor={id}>
            <span>{field.label}{field.required ? <b className="req" aria-hidden="true"> *</b> : null}</span>
            {control}
            {field.hint ? <small className="hint">{field.hint}</small> : null}
          </label>
        );
      })}
      <div className="form-actions full">
        {error ? <p className="form-error" role="alert">{error}</p> : notice ? <p className="form-notice" role="status">{notice}</p> : <span />}
        <button className="primary-button" type="submit" disabled={busy}>{busy ? "Saving…" : submitLabel}</button>
      </div>
    </form>
  );

  if (!title) return formBody;
  return (
    <details ref={detailsRef} className="form-panel" open={open}>
      <summary><span className="plus" aria-hidden="true">+</span>{title}</summary>
      {formBody}
    </details>
  );
}
