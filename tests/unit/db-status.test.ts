import { afterEach, describe, expect, it, vi } from "vitest";
import { getDbStatus } from "@/lib/db-status";

function setEnv(values: Record<string, string>) {
  for (const key of ["SUPABASE_URL", "SUPABASE_PUBLISHABLE_KEY", "SUPABASE_SECRET_KEY", "NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "NEXT_PUBLIC_SUPABASE_ANON_KEY", "SUPABASE_SERVICE_ROLE_KEY"]) {
    vi.stubEnv(key, values[key] ?? "");
  }
}

const configured = { SUPABASE_URL: "https://db.test", SUPABASE_PUBLISHABLE_KEY: "pub-key-1", SUPABASE_SECRET_KEY: "secret-key-1" };

function respond(status: number, body: unknown) {
  vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json", "content-range": "*/0" } })));
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("getDbStatus", () => {
  it("reports missing configuration without calling Supabase", async () => {
    setEnv({});
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    expect((await getDbStatus()).label).toBe("Not configured");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("reports connected when the query succeeds", async () => {
    setEnv(configured);
    respond(200, []);
    expect(await getDbStatus()).toMatchObject({ state: "connected", label: "Database connected" });
  });

  it("flags a missing secret key", async () => {
    setEnv({ ...configured, SUPABASE_SECRET_KEY: "" });
    respond(200, []);
    expect((await getDbStatus()).label).toBe("Connected, secret key missing");
  });

  it("asks for migrations when the table is missing", async () => {
    setEnv(configured);
    respond(404, { code: "PGRST205", message: "Could not find the table" });
    expect((await getDbStatus()).label).toBe("Migrations needed");
  });

  it("reports unreachable when the request fails", async () => {
    setEnv(configured);
    vi.stubGlobal("fetch", vi.fn(async () => { throw new TypeError("fetch failed"); }));
    expect((await getDbStatus()).state).toBe("down");
  });
});
