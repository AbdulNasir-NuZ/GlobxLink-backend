import { NextResponse } from "next/server";
import { createServerSupabase } from "@/lib/supabase-server";
import { hasSupabasePublicConfig } from "@/lib/supabase-config";

/**
 * Signs the user out and returns to the login page. POST only, so another site
 * cannot sign people out with a link or an image tag.
 */
export async function POST(request: Request) {
  // Browsers send Origin on form posts; refuse ones started from another site.
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  if (hasSupabasePublicConfig()) {
    const supabase = await createServerSupabase();
    await supabase.auth.signOut();
  }
  return NextResponse.redirect(new URL("/login", request.url), { status: 303 });
}
