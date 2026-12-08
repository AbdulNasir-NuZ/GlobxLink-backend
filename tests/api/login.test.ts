import { beforeEach, describe, expect, it, vi } from "vitest";

/** The env login route with fake Supabase clients; env values are set per test. */
const state = vi.hoisted(() => ({
  signIn: vi.fn(),
  listUsers: vi.fn(),
  createUser: vi.fn(),
  updateUserById: vi.fn(),
  profileUpdates: [] as unknown[],
}));

vi.mock("@/lib/supabase-config", () => ({ hasSupabaseAdminConfig: () => true }));
vi.mock("@/lib/supabase-server", () => ({
  createServerSupabase: async () => ({ auth: { signInWithPassword: state.signIn } }),
}));
vi.mock("@/lib/supabase", () => ({
  createAdminClient: () => ({
    auth: { admin: { listUsers: state.listUsers, createUser: state.createUser, updateUserById: state.updateUserById } },
    from: () => ({
      update: (values: unknown) => {
        state.profileUpdates.push(values);
        const chain = { eq: () => chain, select: () => chain, maybeSingle: async () => ({ data: { id: "u1" }, error: null }) };
        return chain;
      },
    }),
  }),
}));

const { POST } = await import("@/app/api/auth/login/route");
const login = (email: string, password: string, mode: "admin" | "user" = "admin") =>
  POST(new Request("http://localhost/api/auth/login", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email, password, mode }) }));

beforeEach(() => {
  vi.clearAllMocks();
  state.profileUpdates = [];
  vi.stubEnv("ADMIN_EMAIL", "admin@example.test");
  vi.stubEnv("ADMIN_PASSWORD", "admin-pass");
  vi.stubEnv("USER_EMAIL", "user@example.test");
  vi.stubEnv("USER_PASSWORD", "user-pass");
});

describe("POST /api/auth/login", () => {
  it("rejects credentials that are not in the env without touching Supabase", async () => {
    const response = await login("admin@example.test", "wrong");
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: "Invalid login credentials" });
    expect(state.signIn).not.toHaveBeenCalled();
  });

  it("rejects admin and user credentials on the wrong sign-in page before touching Supabase", async () => {
    const adminOnUserPage = await login("admin@example.test", "admin-pass", "user");
    const userOnAdminPage = await login("user@example.test", "user-pass", "admin");

    expect(adminOnUserPage.status).toBe(401);
    expect(userOnAdminPage.status).toBe(401);
    expect(await adminOnUserPage.json()).toEqual({ error: "Invalid login credentials" });
    expect(await userOnAdminPage.json()).toEqual({ error: "Invalid login credentials" });
    expect(state.signIn).not.toHaveBeenCalled();
    expect(state.createUser).not.toHaveBeenCalled();
  });

  it("creates the Supabase account on first login and makes it an active admin", async () => {
    state.signIn
      .mockResolvedValueOnce({ data: { user: null }, error: { message: "Invalid login credentials" } })
      .mockResolvedValueOnce({ data: { user: { id: "u1" } }, error: null });
    state.listUsers.mockResolvedValue({ data: { users: [] }, error: null });
    state.createUser.mockResolvedValue({ data: { user: { id: "u1" } }, error: null });

    const response = await login("Admin@Example.test", "admin-pass");
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true, role: "admin" });
    expect(state.createUser).toHaveBeenCalledWith({ email: "admin@example.test", password: "admin-pass", email_confirm: true });
    expect(state.profileUpdates).toEqual([{ role: "admin", active: true }]);
  });

  it("updates an existing account whose password no longer matches the env", async () => {
    state.signIn
      .mockResolvedValueOnce({ data: { user: null }, error: { message: "Invalid login credentials" } })
      .mockResolvedValueOnce({ data: { user: { id: "u2" } }, error: null });
    state.listUsers.mockResolvedValue({ data: { users: [{ id: "u2", email: "user@example.test" }] }, error: null });
    state.updateUserById.mockResolvedValue({ data: { user: { id: "u2" } }, error: null });

    const response = await login("user@example.test", "user-pass", "user");
    expect(response.status).toBe(200);
    expect(state.updateUserById).toHaveBeenCalledWith("u2", { password: "user-pass", email_confirm: true });
    expect(state.createUser).not.toHaveBeenCalled();
    expect(state.profileUpdates).toEqual([{ role: "viewer", active: true }]);
  });

  it("signs straight in when the account is already in step", async () => {
    state.signIn.mockResolvedValueOnce({ data: { user: { id: "u1" } }, error: null });
    const response = await login("admin@example.test", "admin-pass");
    expect(response.status).toBe(200);
    expect(state.listUsers).not.toHaveBeenCalled();
    expect(state.profileUpdates).toEqual([{ role: "admin", active: true }]);
  });

  it("reports when no env login is configured", async () => {
    vi.stubEnv("ADMIN_PASSWORD", "");
    vi.stubEnv("USER_PASSWORD", "");
    expect((await login("admin@example.test", "admin-pass")).status).toBe(503);
  });
});
