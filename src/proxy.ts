import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { getSupabasePublicConfig } from "@/lib/supabase-config";

/**
 * Pages that need a signed-in user; anyone else is sent to /login and brought back afterwards.
 * /workspace is public (signed-out visitors see illustrative content) but still matched below so
 * signed-in users get their session refreshed there.
 */
const protectedPaths = ["/admin", "/dashboard"];

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  const config = getSupabasePublicConfig();
  if (!config) return response;

  const supabase = createServerClient(config.url, config.key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesToSet) {
        // A refreshed session must reach both the page rendered for this request and the
        // browser. Writing it only to the response leaves the page holding the old, already
        // used refresh token, which Supabase rejects, and the user is signed out.
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, {
          ...options,
          // Session cookies are only read on the server; keep them away from page scripts.
          httpOnly: true,
          sameSite: "lax",
          secure: process.env.NODE_ENV === "production",
        }));
      },
    },
  });

  const { data } = await supabase.auth.getUser();
  const { pathname, search } = request.nextUrl;
  const isProtected = protectedPaths.some((path) => pathname === path || pathname.startsWith(`${path}/`));
  if (!data.user && isProtected) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    url.searchParams.set("next", `${pathname}${search}`);
    const redirect = NextResponse.redirect(url);
    // Keep any cookie changes, such as a cleared expired session.
    response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
    return redirect;
  }
  return response;
}

export const config = {
  matcher: ["/admin/:path*", "/dashboard", "/workspace", "/api/:path*", "/login"],
};
