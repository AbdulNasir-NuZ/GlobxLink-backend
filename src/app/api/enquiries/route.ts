import { NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase";
import { corsHeaders, json } from "@/lib/api";
import { requireRole } from "@/lib/auth";
import { enquirySchema } from "@/lib/validation";
import { hasSupabaseAdminConfig } from "@/lib/supabase-config";

const submissions = new Map<string, { count: number; resetAt: number }>();

export async function OPTIONS(request: Request) {
  return new Response(null, { status: 204, headers: corsHeaders(request) });
}

export async function POST(request: NextRequest) {
  if (!hasSupabaseAdminConfig()) {
    return json(request, { error: "Backend is not configured. Set the Supabase environment variables before accepting enquiries." }, { status: 503 });
  }
  try {
    if (request.headers.get("content-type")?.includes("application/json") !== true) {
      return json(request, { error: "Content-Type must be application/json" }, { status: 415 });
    }
    const raw = await request.json();
    const result = enquirySchema.safeParse(raw);
    if (!result.success) {
      return json(request, { error: "Please check the required fields", details: result.error.flatten() }, { status: 400 });
    }
    if (result.data.website) {
      return json(request, { error: "Submission rejected" }, { status: 400 });
    }

    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    const now = Date.now();
    const window = submissions.get(ip);
    if (!window || window.resetAt <= now) {
      submissions.set(ip, { count: 1, resetAt: now + 10 * 60 * 1000 });
    } else if (window.count >= 5) {
      return json(request, { error: "Too many submissions. Please try again later." }, { status: 429 });
    } else {
      window.count += 1;
    }

    const admin = createAdminClient();
    const { data, error } = await admin
      .from("public_enquiries")
      .insert({
        type: result.data.type,
        name: result.data.name,
        email: result.data.email,
        company: result.data.company,
        phone: result.data.phone,
        country: result.data.country,
        subject: result.data.subject,
        message: result.data.message,
        product: result.data.product,
        quantity: result.data.quantity,
        corridor: result.data.corridor,
        consent: result.data.consent,
        source_ip: ip,
      })
      .select("id")
      .single();

    if (error) {
      console.error("Enquiry insert failed", error);
      return json(request, { error: "We could not submit your enquiry. Please try again." }, { status: 500 });
    }

    return json(request, { success: true, reference: data.id }, { status: 201 });
  } catch (error) {
    console.error("Enquiry request failed", error);
    return json(request, { error: "We could not process your enquiry." }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  const auth = await requireRole(request, ["admin", "operations", "viewer"]);
  if ("error" in auth) return json(request, { error: auth.error }, { status: auth.status });

  const status = request.nextUrl.searchParams.get("status");
  const type = request.nextUrl.searchParams.get("type");
  const admin = createAdminClient();
  let query = admin
    .from("public_enquiries")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(100);
  if (status) query = query.eq("status", status);
  if (type) query = query.eq("type", type);

  const { data, error } = await query;
  if (error) return json(request, { error: "Could not retrieve enquiries" }, { status: 500 });
  return json(request, { data });
}
