import { describe, expect, it } from "vitest";
import { clientAddress, corsHeaders } from "@/lib/api";
import { describeDatabaseError } from "@/lib/db-errors";
import {
  MAX_DOCUMENT_BYTES, buildStorageKey, documentMetadataSchema, isAcceptedFile, isAcceptedSize,
  isStorageKeyForTransaction, safeFileName,
} from "@/lib/documents";
import { canTransition, nextStatuses } from "@/lib/transaction-lifecycle";

const transactionId = "20000000-0000-4000-8000-000000000001";

describe("document validation", () => {
  it("accepts an extension only with its own content type", () => {
    expect(isAcceptedFile("invoice.PDF", "application/pdf")).toBe(true);
    expect(isAcceptedFile("invoice.pdf", "application/pdf; charset=binary")).toBe(true);
    expect(isAcceptedFile("invoice.pdf", "image/png")).toBe(false);
    expect(isAcceptedFile("payload.html", "text/html")).toBe(false);
    expect(isAcceptedFile("no-extension", "application/pdf")).toBe(false);
  });

  it("enforces the 1 byte to 20 MB size range", () => {
    expect(isAcceptedSize(0)).toBe(false);
    expect(isAcceptedSize(1)).toBe(true);
    expect(isAcceptedSize(MAX_DOCUMENT_BYTES)).toBe(true);
    expect(isAcceptedSize(MAX_DOCUMENT_BYTES + 1)).toBe(false);
    expect(isAcceptedSize(1.5)).toBe(false);
  });

  it("builds storage keys that stay inside the transaction folder", () => {
    const key = buildStorageKey(transactionId, "../../etc/pass wd.pdf");
    expect(key.startsWith(`${transactionId}/`)).toBe(true);
    expect(key).not.toContain("..");
    expect(isStorageKeyForTransaction(key, transactionId)).toBe(true);
    expect(isStorageKeyForTransaction(key, "20000000-0000-4000-8000-000000000002")).toBe(false);
    expect(isStorageKeyForTransaction(`${transactionId}/../other/file.pdf`, transactionId)).toBe(false);
    expect(safeFileName("...")).toBe("document");
  });

  it("parses form metadata with defaults and empty values", () => {
    const parsed = documentMetadataSchema.parse({
      document_name: " Invoice ", source_party: "Supplier", organization_id: "", document_date: "", is_restricted: "false",
    });
    expect(parsed).toMatchObject({
      document_type: "other", document_name: "Invoice", organization_id: null, document_date: null, is_restricted: false,
    });
    expect(documentMetadataSchema.parse({ document_name: "A", source_party: "B" }).is_restricted).toBe(true);
    expect(documentMetadataSchema.safeParse({ document_name: "A", source_party: "" }).success).toBe(false);
    expect(documentMetadataSchema.safeParse({ document_name: "A", source_party: "B", document_date: "31/12/2026" }).success).toBe(false);
  });
});

describe("transaction lifecycle", () => {
  it("allows only the documented moves", () => {
    expect(nextStatuses("draft")).toEqual(["active", "cancelled"]);
    expect(canTransition("draft", "completed")).toBe(false);
    expect(canTransition("active", "completed")).toBe(true);
    expect(canTransition("completed", "closed")).toBe(true);
    expect(canTransition("cancelled", "active")).toBe(false);
    expect(canTransition("closed", "active")).toBe(false);
    expect(canTransition("closed", "closed")).toBe(true);
    expect(canTransition("active", "bogus")).toBe(false);
  });
});

describe("database error messages", () => {
  it("passes trigger messages through and names constraint failures", () => {
    expect(describeDatabaseError({ code: "P0001", message: "A transaction cannot move from draft to completed" }, "x"))
      .toBe("A transaction cannot move from draft to completed");
    expect(describeDatabaseError({ code: "23514", message: 'violates check constraint "phase1_active_requires_buyer_owner"' }, "x"))
      .toMatch(/buyer/);
    expect(describeDatabaseError({ code: "42501", message: "new row violates row-level security policy" }, "x"))
      .toMatch(/permission/);
    expect(describeDatabaseError({ code: "XX000", message: "internal detail" }, "fallback")).toBe("fallback");
  });
});

describe("API helpers", () => {
  it("allows the idempotency header cross-origin and varies on origin", () => {
    const headers = corsHeaders(new Request("https://api.test", { headers: { origin: "https://app.test" } }));
    expect(headers["Access-Control-Allow-Headers"]).toContain("idempotency-key");
    expect(headers.Vary).toBe("Origin");
  });

  it("prefers the platform-set client address", () => {
    const request = new Request("https://api.test", { headers: { "x-real-ip": "198.51.100.7", "x-forwarded-for": "203.0.113.1, 10.0.0.1" } });
    expect(clientAddress(request)).toBe("198.51.100.7");
    expect(clientAddress(new Request("https://api.test", { headers: { "x-forwarded-for": "203.0.113.1, 10.0.0.1" } }))).toBe("203.0.113.1");
    expect(clientAddress(new Request("https://api.test"))).toBe("unknown");
  });
});
