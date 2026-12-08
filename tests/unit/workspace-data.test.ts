import { describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { loadPublicWorkspacePayload } from "@/app/workspace/workspace-data";

describe("public workspace payload", () => {
  it("returns aggregate counts only and queries no record details", async () => {
    const transactionsQuery = {
      select: vi.fn().mockReturnThis(),
      is: vi.fn().mockResolvedValue({ count: 7, error: null }),
    };
    const organizationsQuery = {
      select: vi.fn().mockReturnThis(),
      is: vi.fn().mockResolvedValue({ count: 4, error: null }),
    };
    const from = vi.fn((table: string) => {
      if (table === "transactions") return transactionsQuery;
      if (table === "organizations") return organizationsQuery;
      throw new Error(`Unexpected public workspace query: ${table}`);
    });
    const supabase = { from } as unknown as SupabaseClient;

    const payload = await loadPublicWorkspacePayload(supabase, {
      email: null,
      name: "Public view",
      role: "viewer",
    });

    expect(payload.publicSummary).toEqual({ transactions: 7, organizations: 4 });
    expect(payload.transactions).toEqual([]);
    expect(payload.organizations).toEqual([]);
    expect(payload.enquiries).toEqual([]);
    expect(payload.milestones).toEqual([]);
    expect(payload.documents).toEqual([]);
    expect(payload.issues).toEqual([]);
    expect(payload.requirements).toEqual([]);
    expect(from.mock.calls.map(([table]) => table)).toEqual(["transactions", "organizations"]);
    expect(transactionsQuery.select).toHaveBeenCalledWith("id", { count: "exact", head: true });
    expect(organizationsQuery.select).toHaveBeenCalledWith("id", { count: "exact", head: true });
  });
});
