import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

/**
 * Route handlers are exercised with a fake Supabase client: each test queues
 * the results the handler's queries should receive, then inspects the calls.
 */
type Result = { data?: unknown; error?: { code?: string; message?: string } | null; count?: number | null };

const state = vi.hoisted(() => ({
  role: "admin" as "admin" | "operations" | "viewer",
  results: [] as Result[],
  calls: [] as Array<{ table: string; ops: Array<[string, unknown[]]> }>,
  storage: {
    createSignedUploadUrl: vi.fn(),
    download: vi.fn(),
    remove: vi.fn(),
    upload: vi.fn(),
  },
  rpc: vi.fn(),
}));

function builder(table: string) {
  const call = { table, ops: [] as Array<[string, unknown[]]> };
  state.calls.push(call);
  const proxy: Record<string, unknown> = new Proxy({}, {
    get(_target, property: string) {
      if (property === "then") {
        const result = state.results.shift() ?? { data: null, error: null };
        return (resolve: (value: Result) => void) => resolve({ error: null, ...result });
      }
      return (...args: unknown[]) => {
        call.ops.push([property, args]);
        return proxy;
      };
    },
  });
  return proxy;
}

vi.mock("@/lib/auth", () => ({
  requireRole: vi.fn(async (_request: Request, allowed: string[]) => (
    allowed.includes(state.role)
      ? { user: { id: "00000000-0000-4000-8000-000000000001", email: "ops@example.test" }, role: state.role }
      : { error: "Forbidden", status: 403 }
  )),
}));

vi.mock("@/lib/supabase", () => ({
  createAdminClient: () => ({
    from: (table: string) => builder(table),
    rpc: state.rpc,
    storage: { from: () => state.storage },
  }),
}));

vi.mock("@/lib/supabase-config", () => ({ hasSupabaseAdminConfig: () => true }));

const transactionId = "20000000-0000-4000-8000-000000000001";
const context = <T extends Record<string, string>>(params: T) => ({ params: Promise.resolve(params) });
const jsonRequest = (url: string, method: string, body: unknown, headers: Record<string, string> = {}) =>
  new NextRequest(url, { method, body: JSON.stringify(body), headers: { "content-type": "application/json", ...headers } });

beforeEach(() => {
  state.role = "admin";
  state.results = [];
  state.calls = [];
  vi.clearAllMocks();
});

describe("POST /api/enquiries", () => {
  const enquiry = { type: "contact", name: "Jane Doe", email: "jane@example.test", message: "I would like to know more." };

  it("rejects a sixth enquiry from the same address within ten minutes", async () => {
    const { POST } = await import("@/app/api/enquiries/route");
    state.results.push({ count: 5 });
    const response = await POST(jsonRequest("https://api.test/api/enquiries", "POST", enquiry, { "x-real-ip": "198.51.100.7" }));
    expect(response.status).toBe(429);
    const limitQuery = state.calls[0];
    expect(limitQuery.ops).toContainEqual(["eq", ["source_ip", "198.51.100.7"]]);
    expect(state.calls).toHaveLength(1);
  });

  it("stores an enquiry under the limit", async () => {
    const { POST } = await import("@/app/api/enquiries/route");
    state.results.push({ count: 4 }, { data: { id: "e1" } });
    const response = await POST(jsonRequest("https://api.test/api/enquiries", "POST", enquiry, { "x-real-ip": "198.51.100.7" }));
    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({ success: true, reference: "e1" });
  });
});

describe("POST /api/transactions", () => {
  it("refuses to create a transaction that is already completed", async () => {
    const { POST } = await import("@/app/api/transactions/route");
    const response = await POST(jsonRequest("https://api.test/api/transactions", "POST", {
      title: "Cotton", status: "completed", buyer_id: "10000000-0000-4000-8000-000000000001",
    }));
    expect(response.status).toBe(400);
    expect(state.calls).toHaveLength(0);
  });
});

describe("document uploads", () => {
  it("issues a signed upload URL for a large accepted file", async () => {
    const { POST } = await import("@/app/api/transactions/[id]/documents/upload-url/route");
    state.results.push({ data: { id: transactionId } });
    state.storage.createSignedUploadUrl.mockResolvedValue({ data: { signedUrl: "https://storage.test/upload", token: "tok" }, error: null });
    const response = await POST(jsonRequest("https://api.test/x", "POST", {
      file_name: "Bill of lading.pdf", mime_type: "application/pdf", size_bytes: 15 * 1024 * 1024,
    }), context({ id: transactionId }));
    expect(response.status).toBe(201);
    const { data } = await response.json();
    expect(data.storage_key).toMatch(new RegExp(`^${transactionId}/[0-9a-f-]{36}-Bill_of_lading\\.pdf$`));
    expect(data.upload_url).toBe("https://storage.test/upload");
  });

  it("rejects files over 20 MB and unsupported types before issuing a URL", async () => {
    const { POST } = await import("@/app/api/transactions/[id]/documents/upload-url/route");
    const tooLarge = await POST(jsonRequest("https://api.test/x", "POST", {
      file_name: "a.pdf", mime_type: "application/pdf", size_bytes: 20 * 1024 * 1024 + 1,
    }), context({ id: transactionId }));
    expect(tooLarge.status).toBe(400);
    const wrongType = await POST(jsonRequest("https://api.test/x", "POST", {
      file_name: "a.html", mime_type: "text/html", size_bytes: 10,
    }), context({ id: transactionId }));
    expect(wrongType.status).toBe(415);
    expect(state.storage.createSignedUploadUrl).not.toHaveBeenCalled();
  });

  it("will not record a storage key that belongs to another transaction", async () => {
    const { POST } = await import("@/app/api/transactions/[id]/documents/route");
    const response = await POST(jsonRequest("https://api.test/x", "POST", {
      storage_key: "20000000-0000-4000-8000-000000000999/30000000-0000-4000-8000-000000000001-a.pdf",
      document_name: "A", source_party: "Supplier",
    }), context({ id: transactionId }));
    expect(response.status).toBe(400);
    expect(state.storage.download).not.toHaveBeenCalled();
  });

  it("records a directly uploaded file using the stored bytes", async () => {
    const { POST } = await import("@/app/api/transactions/[id]/documents/route");
    const storageKey = `${transactionId}/30000000-0000-4000-8000-000000000001-invoice.pdf`;
    state.storage.download.mockResolvedValue({ data: new Blob(["%PDF-1.7"], { type: "application/pdf" }), error: null });
    state.rpc.mockResolvedValue({ data: { id: "d1" }, error: null });
    const response = await POST(jsonRequest("https://api.test/x", "POST", {
      storage_key: storageKey, document_name: "Invoice", source_party: "Supplier", document_type: "invoice",
    }), context({ id: transactionId }));
    expect(response.status).toBe(201);
    expect(state.rpc).toHaveBeenCalledWith("create_document_version", expect.objectContaining({
      p_storage_key: storageKey, p_mime_type: "application/pdf", p_size_bytes: 8, p_is_restricted: true,
    }));
  });

  it("removes a direct upload whose stored type is not allowed", async () => {
    const { POST } = await import("@/app/api/transactions/[id]/documents/route");
    const storageKey = `${transactionId}/30000000-0000-4000-8000-000000000001-invoice.pdf`;
    state.storage.download.mockResolvedValue({ data: new Blob(["<html>"], { type: "text/html" }), error: null });
    state.storage.remove.mockResolvedValue({ error: null });
    const response = await POST(jsonRequest("https://api.test/x", "POST", {
      storage_key: storageKey, document_name: "Invoice", source_party: "Supplier",
    }), context({ id: transactionId }));
    expect(response.status).toBe(415);
    expect(state.storage.remove).toHaveBeenCalledWith([storageKey]);
    expect(state.rpc).not.toHaveBeenCalled();
  });

  it("sends inline uploads over 4 MB to the signed upload flow", async () => {
    const { POST } = await import("@/app/api/transactions/[id]/documents/route");
    const form = new FormData();
    form.set("file", new File([new Uint8Array(4 * 1024 * 1024 + 1)], "big.pdf", { type: "application/pdf" }));
    form.set("source_party", "Supplier");
    const response = await POST(new NextRequest("https://api.test/x", { method: "POST", body: form }), context({ id: transactionId }));
    expect(response.status).toBe(413);
    expect(state.storage.upload).not.toHaveBeenCalled();
  });
});

describe("transaction resources", () => {
  const milestoneA = "50000000-0000-4000-8000-000000000001";
  const milestoneB = "50000000-0000-4000-8000-000000000002";

  it("removes a milestone dependency", async () => {
    const { DELETE } = await import("@/app/api/transactions/[id]/resources/[resource]/route");
    state.results.push({ data: { milestone_id: milestoneB, depends_on_id: milestoneA } });
    const response = await DELETE(
      new NextRequest(`https://api.test/x?milestone_id=${milestoneB}&depends_on_id=${milestoneA}`, { method: "DELETE" }),
      context({ id: transactionId, resource: "dependencies" }),
    );
    expect(response.status).toBe(200);
    expect(state.calls[0].table).toBe("milestone_dependencies");
    expect(state.calls[0].ops.map(([op]) => op)).toContain("delete");
  });

  it("still refuses hard deletes for other resources and for viewers", async () => {
    const { DELETE } = await import("@/app/api/transactions/[id]/resources/[resource]/route");
    const tasks = await DELETE(new NextRequest("https://api.test/x", { method: "DELETE" }), context({ id: transactionId, resource: "tasks" }));
    expect(tasks.status).toBe(405);
    state.role = "viewer";
    const asViewer = await DELETE(new NextRequest("https://api.test/x", { method: "DELETE" }), context({ id: transactionId, resource: "dependencies" }));
    expect(asViewer.status).toBe(403);
  });

  it("archives a party instead of deleting it", async () => {
    const { PATCH } = await import("@/app/api/transactions/[id]/resources/[resource]/route");
    const partyId = "60000000-0000-4000-8000-000000000001";
    state.results.push({ data: { id: partyId, archived_at: "2026-12-02T00:00:00Z" } });
    const response = await PATCH(
      jsonRequest(`https://api.test/x?record_id=${partyId}`, "PATCH", { archived: true }),
      context({ id: transactionId, resource: "parties" }),
    );
    expect(response.status).toBe(200);
    const update = state.calls[0].ops.find(([op]) => op === "update")?.[1][0] as Record<string, unknown>;
    expect(update).toHaveProperty("archived_at");
    expect(update).not.toHaveProperty("archived");
  });

  it("restores an archived party when it is added again", async () => {
    const { POST } = await import("@/app/api/transactions/[id]/resources/[resource]/route");
    const organizationId = "10000000-0000-4000-8000-000000000001";
    state.results.push(
      { data: null, error: { code: "23505", message: "duplicate key" } },
      { data: { id: "p1", organization_id: organizationId, role: "buyer", archived_at: null } },
    );
    const response = await POST(
      jsonRequest("https://api.test/x", "POST", { organization_id: organizationId, role: "buyer" }),
      context({ id: transactionId, resource: "parties" }),
    );
    expect(response.status).toBe(201);
    expect((await response.json()).data.id).toBe("p1");
  });
});
