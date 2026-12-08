"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { describeApiError } from "./ResourceForm";

/** A button that sends one JSON request to an internal API and refreshes the page. */
export default function ActionButton({
  action,
  method = "PATCH",
  body,
  label,
  confirm,
  variant = "ghost",
}: {
  action: string;
  method?: "POST" | "PATCH" | "DELETE";
  body?: Record<string, unknown>;
  label: string;
  confirm?: string;
  variant?: "ghost" | "primary";
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  async function run() {
    if (confirm && !window.confirm(confirm)) return;
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(action, {
        method,
        headers: body ? { "Content-Type": "application/json" } : undefined,
        body: body ? JSON.stringify(body) : undefined,
      });
      const result = await response.json().catch(() => null);
      if (!response.ok) {
        setError(describeApiError(result, "Could not complete the action."));
        return;
      }
      startTransition(() => router.refresh());
    } catch {
      setError("The server could not be reached.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <span className="action-button">
      <button type="button" className={`mini-button ${variant === "ghost" ? "ghost" : ""}`} disabled={busy} onClick={() => void run()}>{busy ? "…" : label}</button>
      {error && <small className="form-error" role="alert">{error}</small>}
    </span>
  );
}
