import { NextResponse } from "next/server";
import { getEnvAccounts } from "@/lib/env-accounts";
import { hasSupabaseAdminConfig, hasSupabasePublicConfig } from "@/lib/supabase-config";

export async function GET() {
  return NextResponse.json({
    service: "GlobxLink Backend",
    status: hasSupabaseAdminConfig() ? "ready" : "configuration_required",
    configuration: {
      supabase: hasSupabasePublicConfig() ? "configured" : "missing_public_credentials",
      serverKey: hasSupabaseAdminConfig() ? "configured" : "missing_or_invalid",
      login: getEnvAccounts().some((account) => account.role === "admin") ? "configured" : "missing_admin_credentials",
    },
    routes: {
      public: ["POST /api/enquiries"],
      internal: [
        "GET /api/enquiries",
        "GET|POST /api/transactions",
        "GET|PATCH /api/transactions/[id]",
        "POST /api/documents/signed-url",
      ],
    },
  });
}
