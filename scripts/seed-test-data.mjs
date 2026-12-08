#!/usr/bin/env node
// Creates a small set of clearly labelled TEST records through the app's own API
// routes, so it exercises validation, triggers and permissions end to end.
//
//   node --env-file=.env.local scripts/seed-test-data.mjs [base-url]
//
// Needs the dev server running (default http://localhost:3100) and ADMIN_EMAIL /
// ADMIN_PASSWORD in the environment. Run it once; every record name starts with "TEST".

const base = process.argv[2] ?? "http://localhost:3100";
const results = [];
let cookie = "";

async function call(method, path, body, { form = false, expect = [200, 201], label } = {}) {
  const headers = { cookie, origin: base };
  let payload;
  if (form) payload = body;
  else if (body !== undefined) {
    headers["content-type"] = "application/json";
    payload = JSON.stringify(body);
  }
  const response = await fetch(base + path, { method, headers, body: payload, redirect: "manual" });
  const text = await response.text();
  let data = null;
  try { data = JSON.parse(text); } catch { data = text.slice(0, 200); }
  const ok = expect.includes(response.status);
  results.push({ ok, step: label ?? `${method} ${path}`, status: response.status, error: ok ? "" : JSON.stringify(data).slice(0, 300) });
  if (!ok) console.error(`✗ ${label ?? path} → ${response.status}`, JSON.stringify(data).slice(0, 400));
  return data;
}

async function login() {
  const response = await fetch(`${base}/api/auth/login`, {
    method: "POST",
    headers: { "content-type": "application/json", origin: base },
    body: JSON.stringify({ email: process.env.ADMIN_EMAIL, password: process.env.ADMIN_PASSWORD }),
  });
  if (!response.ok) throw new Error(`Login failed: ${response.status} ${await response.text()}`);
  cookie = response.headers.getSetCookie().map((value) => value.split(";")[0]).join("; ");
  console.log("✓ signed in as admin");
}

const day = (offset) => new Date(Date.now() + offset * 86400000).toISOString().slice(0, 10);

await login();

// Website intake (public endpoint, no session needed).
await call("POST", "/api/enquiries", {
  type: "provider_request", name: "TEST Amina Okafor", email: "amina.test@example.com", company: "TEST Lagos Packaging Ltd",
  country: "Nigeria", subject: "Corrugated cartons supplier", message: "We need 20,000 corrugated cartons per month from Türkiye. Please advise suppliers.",
  product: "Corrugated cartons", quantity: "20,000 / month", corridor: "Türkiye to Africa", consent: true, website: "",
}, { label: "public enquiry" });

const buyer = (await call("POST", "/api/organizations", {
  legal_name: "TEST Accra Foods Ltd", phase1_type: "buyer", phase1_status: "active", country: "Ghana", city: "Accra",
  sector: "Food packaging", contact_email: "ops@example.com", website: "https://example.com",
}, { label: "organisation: buyer" }))?.data;
const supplier = (await call("POST", "/api/organizations", {
  legal_name: "TEST Istanbul Ambalaj A.Ş.", phase1_type: "supplier", phase1_status: "under_review", country: "Türkiye", city: "Istanbul", sector: "Packaging",
}, { label: "organisation: supplier" }))?.data;
const inspector = (await call("POST", "/api/organizations", {
  legal_name: "TEST Bosphorus Inspection Services", phase1_type: "inspection", phase1_status: "active", country: "Türkiye",
}, { label: "organisation: inspection partner" }))?.data;
if (!buyer?.id || !supplier?.id || !inspector?.id) throw new Error("Organisations were not created; stopping.");

await call("POST", `/api/organizations/${buyer.id}/contacts`, { full_name: "TEST Kwame Mensah", position: "Procurement lead", email: "kwame.test@example.com", is_primary: true }, { label: "contact" });

const transaction = (await call("POST", "/api/transactions", {
  title: "TEST Corrugated cartons for Accra", product: "Corrugated cartons (5-ply)", corridor_direction: "turkiye_to_africa",
  corridor: "Türkiye → Africa", origin_country: "Türkiye", destination_country: "Ghana", sector: "Packaging & industrial supplies",
  quantity: 20000, quantity_unit: "cartons", buyer_id: buyer.id, supplier_id: supplier.id, status: "active",
  target_completion_date: day(45), idempotency_key: `seed-${Date.now()}`,
}, { label: "transaction (active)" }))?.data;
if (!transaction?.id) throw new Error("Transaction was not created; stopping.");
const r = (resource, body, label, extra) => call("POST", `/api/transactions/${transaction.id}/resources/${resource}`, body, { label, ...extra });

await r("parties", { organization_id: inspector.id, role: "inspector", responsibility: "Pre-shipment quantity and packaging check" }, "party: inspector");
const req = (await r("requirements", { category: "product", description: "5-ply corrugated cartons, brown kraft", expected_value: "600 x 400 x 400", unit: "mm", source: "TEST buyer RFQ of 1 Dec" }, "requirement: product"))?.data;
await r("requirements", { category: "quantity", description: "Monthly volume", expected_value: "20000", unit: "cartons", tolerance: "5%", source: "TEST buyer RFQ" }, "requirement: quantity");
await r("requirements", { category: "labelling", description: "Buyer logo printed one colour on two sides", source: "TEST buyer email" }, "requirement: labelling");
if (req?.id) {
  await call("PATCH", `/api/transactions/${transaction.id}/resources/requirements?record_id=${req.id}`, { phase1_status: "confirmed" }, { label: "requirement: confirm" });
  await r("requirements", { requirement_key: req.requirement_key, category: "product", description: "5-ply corrugated cartons, white top liner", expected_value: "600 x 400 x 400", unit: "mm", source: "TEST buyer change request", change_reason: "Buyer asked for a white top liner", change_approved_by: "TEST Kwame Mensah" }, "requirement: new version");
}
await r("verifications", { organization_id: supplier.id, check_category: "legal_identity", claim_checked: "Company is registered in Istanbul", evidence_origin: "third_party_source", evidence_source: "TEST Turkish trade registry extract", verification_method: "Registry lookup", check_result: "confirmed", limitations: "Does not confirm production capacity" }, "evidence: registry");
await r("verifications", { organization_id: supplier.id, check_category: "capability", claim_checked: "Monthly capacity of 100,000 cartons", evidence_origin: "supplier_provided", evidence_source: "TEST supplier profile", verification_method: "Supplier statement", check_result: "unable_to_verify" }, "evidence: capability");

const pdf = new Blob(["%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n"], { type: "application/pdf" });
const form = new FormData();
form.set("file", pdf, "TEST-specification.pdf");
form.set("document_name", "TEST Carton specification");
form.set("document_type", "specification");
form.set("source_party", "Buyer");
form.set("is_restricted", "false");
const documentRow = (await call("POST", `/api/transactions/${transaction.id}/documents`, form, { form: true, label: "document upload" }))?.data;

await r("checklist", { name: "Signed purchase order", stage: "structure", is_mandatory: true, required_document_type: "contract" }, "checklist: mandatory");
await r("checklist", { name: "Supplier registration checked", stage: "verify", is_mandatory: false }, "checklist: optional");

const milestone = (await r("milestones", { title: "Production complete", category: "production", due_date: day(10), phase1_status: "in_progress", responsible_org_id: supplier.id }, "milestone: production"))?.data;
await r("milestones", { title: "Pre-shipment inspection", category: "inspection", due_date: day(14), responsible_org_id: inspector.id }, "milestone: inspection");
await r("milestones", { title: "Proforma invoice confirmed", category: "commercial", due_date: day(-5), phase1_status: "completed" }, "milestone: completed");
await r("tasks", { title: "Chase supplier for artwork proof", due_on: day(-2), priority: "high", milestone_id: milestone?.id ?? null }, "task: overdue");
await r("tasks", { title: "Book inspection slot", due_on: day(7), priority: "normal", phase1_status: "awaiting_response" }, "task: awaiting");
await r("events", { track: "transaction", event_type: "milestone_update", title: "Proforma invoice received", description: "Supplier sent proforma invoice by email.", source_type: "supplier", source_reference: "TEST email 2 Dec" }, "timeline: transaction");
await r("events", { track: "goods", event_type: "shipment_update", goods_step: "production_ready", title: "Production started", description: "Supplier reports production started on line 2.", source_type: "supplier", event_date: new Date(Date.now() - 3 * 86400000).toISOString() }, "timeline: goods");
await r("inspections", { phase1_type: "specialist_partner_inspection", inspection_scope: "Quantity, dimensions and print quality of 5% sample", inspector_org_id: inspector.id, scheduled_date: day(14) }, "inspection");
const issue = (await r("issues", { title: "Artwork proof delayed", category: "production", priority: "high", next_action: "Call supplier and agree a new proof date", due_date: day(2) }, "issue: high"))?.data;
await r("decisions", { decision_title: "Accept white top liner at +3% price", reason: "Buyer confirmed the price change in writing", related_issue_id: issue?.id ?? null }, "decision");
await r("assessments", { summary: "TEST readiness assessment", issued: false, items: [
  { section: "confirmed", description: "Supplier registration confirmed" },
  { section: "missing", description: "Signed purchase order" },
  { section: "recommended_action", description: "Book pre-shipment inspection" },
] }, "assessment");
if (documentRow?.id) {
  await call("POST", "/api/documents/signed-url", { document_id: documentRow.id }, { label: "document signed URL" });
}

await call("POST", "/api/transactions", { product: "TEST Industrial gloves", corridor_direction: "africa_to_turkiye", status: "draft" }, { label: "transaction (draft)" });
await call("GET", `/api/transactions/${transaction.id}/export`, undefined, { label: "export" });
await call("GET", "/api/admin/operations-summary", undefined, { label: "operations summary" });

const failed = results.filter((item) => !item.ok);
console.log(`\n${results.length - failed.length}/${results.length} steps passed. Transaction: ${transaction.reference} (${transaction.id})`);
if (failed.length) {
  console.table(failed);
  process.exitCode = 1;
}
