import { NextResponse } from "next/server";

export function corsHeaders(request: Request) {
  const origin = request.headers.get("origin");
  const allowed = process.env.PUBLIC_API_ALLOWED_ORIGIN || "*";
  const allowOrigin = allowed === "*" || origin === allowed ? origin || "*" : "";
  return {
    "Access-Control-Allow-Origin": allowOrigin,
    "Access-Control-Allow-Headers": "authorization, content-type, idempotency-key, x-enquiry-source",
    "Access-Control-Allow-Methods": "GET, POST, PATCH, DELETE, OPTIONS",
    "Access-Control-Expose-Headers": "content-disposition",
    "Access-Control-Max-Age": "600",
    // The allowed origin is echoed back, so shared caches must key on it.
    Vary: "Origin",
  };
}

export function json(request: Request, body: unknown, init: ResponseInit = {}) {
  const headers = new Headers(init.headers);
  for (const [key, value] of Object.entries(corsHeaders(request))) {
    if (value) headers.set(key, value);
  }
  headers.set("Content-Type", "application/json");
  return NextResponse.json(body, { ...init, headers });
}

export function getBearerToken(request: Request) {
  const value = request.headers.get("authorization");
  if (!value?.startsWith("Bearer ")) return null;
  return value.slice("Bearer ".length).trim() || null;
}

/**
 * The caller's address as reported by the hosting platform. Vercel sets
 * x-real-ip and overwrites x-forwarded-for, so neither can be forged there.
 */
export function clientAddress(request: Request) {
  const real = request.headers.get("x-real-ip")?.trim();
  if (real) return real.slice(0, 64);
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded ? forwarded.slice(0, 64) : "unknown";
}
