"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { describeApiError } from "./ResourceForm";

const INLINE_LIMIT = 4 * 1024 * 1024;
const MAX_BYTES = 20 * 1024 * 1024;
const ACCEPT = ".pdf,.jpg,.jpeg,.png,.webp,.gif,.mp4,.mov,.txt,.csv,.doc,.docx,.xls,.xlsx";

/** Opens a private document through a short-lived signed URL. */
export function DownloadButton({ documentId, label = "Open" }: { documentId: string; label?: string }) {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  async function open() {
    setBusy(true);
    setError(null);
    // Open the tab first so pop-up blockers allow it, then point it at the file.
    const tab = window.open("about:blank", "_blank");
    try {
      const response = await fetch("/api/documents/signed-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ document_id: documentId, expires_in: 120 }),
      });
      const body = await response.json().catch(() => null);
      if (!response.ok || !body?.url) {
        tab?.close();
        setError(describeApiError(body, "Could not open the document."));
        return;
      }
      if (tab) tab.location.href = body.url;
      else window.location.href = body.url;
    } catch {
      tab?.close();
      setError("The server could not be reached.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <span className="action-button">
      <button type="button" className="mini-button ghost" disabled={busy} onClick={() => void open()}>{busy ? "…" : label}</button>
      {error && <small className="form-error" role="alert">{error}</small>}
    </span>
  );
}

/**
 * Uploads a document to private storage. Files up to 4 MB go through the API
 * directly; larger ones (up to 20 MB) use a signed upload URL first.
 */
export function DocumentUpload({
  transactionId,
  documentTypes,
  organizations,
  documentKey,
  title,
}: {
  transactionId: string;
  documentTypes: ReadonlyArray<readonly [string, string]>;
  organizations: ReadonlyArray<readonly [string, string]>;
  /** Set to upload a new version of an existing document. */
  documentKey?: string;
  title: string;
}) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [, startTransition] = useTransition();
  const base = `/api/transactions/${transactionId}/documents`;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const file = data.get("file");
    setError(null);
    setNotice(null);
    if (!(file instanceof File) || file.size === 0) {
      setError("Choose a file to upload.");
      return;
    }
    if (file.size > MAX_BYTES) {
      setError("The file is larger than 20 MB.");
      return;
    }
    data.set("is_restricted", data.get("is_restricted") ? "true" : "false");
    if (documentKey) data.set("document_key", documentKey);
    setBusy(true);
    try {
      let response: Response;
      if (file.size <= INLINE_LIMIT) {
        response = await fetch(base, { method: "POST", body: data });
      } else {
        const mime = file.type || "application/octet-stream";
        const ticket = await fetch(`${base}/upload-url`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ file_name: file.name, mime_type: mime, size_bytes: file.size }),
        });
        const ticketBody = await ticket.json().catch(() => null);
        if (!ticket.ok) {
          setError(describeApiError(ticketBody, "Could not prepare the upload."));
          return;
        }
        const put = await fetch(ticketBody.data.upload_url, { method: "PUT", headers: { "content-type": mime }, body: file });
        if (!put.ok) {
          setError("The file could not be uploaded to storage.");
          return;
        }
        const metadata: Record<string, unknown> = { storage_key: ticketBody.data.storage_key };
        for (const [key, value] of data.entries()) if (key !== "file" && typeof value === "string" && value) metadata[key] = value;
        metadata.is_restricted = data.get("is_restricted") === "true";
        response = await fetch(base, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(metadata) });
      }
      const body = await response.json().catch(() => null);
      if (!response.ok) {
        setError(describeApiError(body, "The document could not be saved."));
        return;
      }
      form.reset();
      setNotice("Document uploaded.");
      startTransition(() => router.refresh());
    } catch {
      setError("The server could not be reached.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <details className="form-panel" open={false}>
      <summary><span className="plus" aria-hidden="true">+</span>{title}</summary>
      <form onSubmit={submit} className="form-grid">
        <label className="full"><span>File <b className="req">*</b></span><input name="file" type="file" accept={ACCEPT} required /><small className="hint">PDF, images, video, Office or text files, up to 20 MB. Stored privately.</small></label>
        <label><span>Document name</span><input name="document_name" maxLength={300} placeholder="Defaults to the file name" /></label>
        <label><span>Category</span><select name="document_type" defaultValue="other">{documentTypes.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
        <label><span>Source party <b className="req">*</b></span><input name="source_party" required maxLength={200} placeholder="Who supplied it, e.g. Supplier" /></label>
        <label><span>Organisation</span><select name="organization_id" defaultValue=""><option value="">—</option>{organizations.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
        <label><span>Document date</span><input name="document_date" type="date" /></label>
        <label><span>Expiry date</span><input name="expiry_date" type="date" /></label>
        <label className="full"><span>Notes</span><textarea name="notes" rows={2} maxLength={5000} /></label>
        <label className="check full"><input name="is_restricted" type="checkbox" defaultChecked /><span>Restricted — viewers cannot open this file</span></label>
        <div className="form-actions full">
          {error ? <p className="form-error" role="alert">{error}</p> : notice ? <p className="form-notice" role="status">{notice}</p> : <span />}
          <button className="primary-button" type="submit" disabled={busy}>{busy ? "Uploading…" : "Upload document"}</button>
        </div>
      </form>
    </details>
  );
}
