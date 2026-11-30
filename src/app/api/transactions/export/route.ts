import { NextRequest } from "next/server";
import { corsHeaders, json } from "@/lib/api";
import { requireRole } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase";

export async function OPTIONS(request: Request) {
  return new Response(null, { status: 204, headers: corsHeaders(request) });
}

function csvCell(value: unknown) {
  let text = value == null ? "" : String(value);
  if (/^[\s]*[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""').replace(/\r?\n/g, " ")}"`;
}

export async function GET(request: NextRequest) {
  const auth = await requireRole(request, ["admin", "operations"]);
  if ("error" in auth) return json(request, { error: auth.error }, { status: auth.status });
  const params = request.nextUrl.searchParams;
  const status = params.get("status");
  const stage = params.get("stage");
  const reference = params.get("reference")?.trim().slice(0, 80);
  const admin = createAdminClient();
  const columns = [
    "reference", "title", "corridor", "sector", "product", "buyer_id", "supplier_id",
    "current_stage", "status", "estimated_value", "currency", "created_at",
  ];
  const records: Record<string, unknown>[] = [];
  const pageSize = 500;
  for (let offset = 0; offset < 10000; offset += pageSize) {
    let query = admin.from("transactions").select(
      "reference,title,corridor,sector,product,buyer_id,supplier_id,current_stage,status,estimated_value,currency,created_at",
    )
      .order("created_at", { ascending: false }).range(offset, offset + pageSize - 1);
    if (status) query = query.eq("status", status);
    if (stage) query = query.eq("current_stage", stage);
    if (reference) query = query.ilike("reference", `%${reference}%`);
    const { data, error } = await query;
    if (error) return json(request, { error: "Could not export transactions" }, { status: 500 });
    records.push(...(data ?? []).map((record) => ({
      reference: record.reference,
      title: record.title,
      corridor: record.corridor,
      sector: record.sector,
      product: record.product,
      buyer_id: record.buyer_id,
      supplier_id: record.supplier_id,
      current_stage: record.current_stage,
      status: record.status,
      estimated_value: record.estimated_value,
      currency: record.currency,
      created_at: record.created_at,
    })));
    if (!data || data.length < pageSize) break;
  }
  const header = columns.map(csvCell).join(",");
  const rows = records.map((record) => columns.map((column) => csvCell(record[column])).join(","));
  const csv = [header, ...rows].join("\r\n");
  return new Response(csv, {
    status: 200,
    headers: {
      ...corsHeaders(request),
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="transactions-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
