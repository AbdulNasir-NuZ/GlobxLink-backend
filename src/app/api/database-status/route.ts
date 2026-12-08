import { NextResponse } from "next/server";
import { getAdminLanguage, translate } from "@/lib/admin-i18n";
import { getDbStatus } from "@/lib/db-status";

export async function GET() {
  const [status, language] = await Promise.all([getDbStatus(), getAdminLanguage()]);
  const detail = status.state === "connected"
    ? ""
    : status.label === "Not configured"
      ? translate(language, "Supabase configuration is missing.")
      : status.label === "Connected, secret key missing"
        ? translate(language, "The database is reachable, but server credentials are missing.")
        : status.label === "Migrations needed"
          ? translate(language, "The database schema is incomplete.")
          : status.detail.startsWith("Supabase answered with HTTP")
            ? translate(language, "Supabase returned an HTTP error.")
            : translate(language, "Could not reach Supabase.");

  return NextResponse.json({
    state: status.state,
    label: translate(language, status.state === "connected" ? "Database connected" : "Database is not connected"),
    detail,
  }, {
    headers: { "Cache-Control": "no-store" },
  });
}
