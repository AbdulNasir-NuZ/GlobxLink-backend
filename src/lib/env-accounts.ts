import { createHash, timingSafeEqual } from "node:crypto";
import type { AppRole } from "./auth";

export type EnvAccount = { email: string; password: string; role: AppRole };

/** The only logins the app accepts: ADMIN_* (admin) and USER_* (viewer) from the environment. */
export function getEnvAccounts(env: Record<string, string | undefined> = process.env): EnvAccount[] {
  const accounts: EnvAccount[] = [];
  const add = (email: string | undefined, password: string | undefined, role: AppRole) => {
    const cleanEmail = email?.trim().toLowerCase();
    if (cleanEmail && password) accounts.push({ email: cleanEmail, password, role });
  };
  add(env.ADMIN_EMAIL, env.ADMIN_PASSWORD, "admin");
  add(env.USER_EMAIL, env.USER_PASSWORD, "viewer");
  return accounts;
}

function sameSecret(a: string, b: string) {
  // Hashing first gives equal-length buffers, so the comparison time does not leak the length.
  return timingSafeEqual(createHash("sha256").update(a).digest(), createHash("sha256").update(b).digest());
}

/** Returns the env account whose email and password both match, or null. */
export function matchEnvAccount(email: string, password: string, accounts = getEnvAccounts()): EnvAccount | null {
  const wanted = email.trim().toLowerCase();
  let found: EnvAccount | null = null;
  for (const account of accounts) {
    // Check every account so the response time does not depend on which one matched.
    if (sameSecret(account.email, wanted) && sameSecret(account.password, password)) found = account;
  }
  return found;
}
