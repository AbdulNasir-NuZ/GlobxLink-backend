import { describe, expect, it } from "vitest";
import { getEnvAccounts, matchEnvAccount } from "@/lib/env-accounts";

const env = { ADMIN_EMAIL: " Admin@Example.test ", ADMIN_PASSWORD: "admin-pass", USER_EMAIL: "user@example.test", USER_PASSWORD: "user-pass" };

describe("env accounts", () => {
  it("reads the admin and viewer accounts", () => {
    expect(getEnvAccounts(env)).toEqual([
      { email: "admin@example.test", password: "admin-pass", role: "admin" },
      { email: "user@example.test", password: "user-pass", role: "viewer" },
    ]);
  });

  it("skips an account with a missing password", () => {
    expect(getEnvAccounts({ ...env, USER_PASSWORD: "" })).toHaveLength(1);
    expect(getEnvAccounts({})).toEqual([]);
  });

  it("matches email case-insensitively and password exactly", () => {
    const accounts = getEnvAccounts(env);
    expect(matchEnvAccount("ADMIN@example.test", "admin-pass", accounts)?.role).toBe("admin");
    expect(matchEnvAccount("user@example.test", "user-pass", accounts)?.role).toBe("viewer");
    expect(matchEnvAccount("admin@example.test", "Admin-pass", accounts)).toBeNull();
    expect(matchEnvAccount("admin@example.test", "user-pass", accounts)).toBeNull();
    expect(matchEnvAccount("other@example.test", "admin-pass", accounts)).toBeNull();
  });
});
