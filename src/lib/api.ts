import { NextResponse } from "next/server";

export function corsHeaders(request: Request) {
  const origin = request.headers.get("origin");
  const allowed = process.env.PUBLIC_API_ALLOWED_ORIGIN || "*";
  const allowOrigin = allowed === "*" || origin === allowed ? origin || "*" : "";
  return {
    "Access-Control-Allow-Origin": allowOrigin,
    "Access-Control-Allow-Headers": "authorization, content-type, x-enquiry-source",
    "Access-Control-Allow-Methods": "GET, POST, PATCH, DELETE, OPTIONS",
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
