/**
 * Reference content shared with the workspace (V1.3) and admin (V1.2) designs: how checks,
 * changes and fees work, and the current trade corridors. Strings are English source text;
 * the admin translates them with `translate`.
 */

export const guides = ["checks", "changes", "fees", "corridors"] as const;
export type Guide = (typeof guides)[number];

export const guideTitles: Record<Guide, string> = {
  checks: "What We Check and How We Check It",
  changes: "When Something Changes",
  fees: "How Our Fees Work",
  corridors: "Trade corridors & sectors",
};

export const guideDescriptions: Record<Guide, string> = {
  checks: "A layered, evidence-based approach to understand providers, products and transaction readiness.",
  changes: "A structured way to manage changes, delays and other issues during a transaction.",
  fees: "Every engagement is scoped before work begins.",
  corridors: "Current commercial focus and future expansion",
};

export const checkLevels = [
  {
    title: "Provider-Stated",
    description: "Information supplied by the business (provider or supplier).",
    examples: [
      "Company profile and business details",
      "Product range and specifications",
      "Production capacity and lead times",
      "Commercial terms (e.g. price, payment, MOQ)",
      "Certificates and claims (e.g. quality, standards)",
    ],
  },
  {
    title: "GlobxLink-Checked",
    description: "Checks performed by GlobxLink directly, within an agreed scope.",
    examples: [
      "Business identity and available documents (e.g. registration, tax, contact verification)",
      "Product and packaging review (labels, quantity, condition, basic conformity)",
      "On-site or remote observations (e.g. facility, stock, production readiness)",
      "Consistency of information and documentation",
      "Shipment-readiness checks (within scope)",
    ],
  },
  {
    title: "Partner-Assessed",
    description: "Specialist findings from qualified third-party partners.",
    examples: [
      "Laboratory testing (e.g. composition, purity, safety)",
      "Technical measurements (e.g. dimensions, performance, material grade)",
      "Formal quality inspections (e.g. pre-shipment inspection, quantity and condition)",
      "Product performance testing (where applicable)",
      "Independent inspection reports and evidence",
    ],
  },
] as const;

export const checkDepths = [
  ["Basic Physical Checks", "Visual and practical checks within an agreed scope (e.g. quantity, packaging, labelling, visible defects)."],
  ["Specialist Inspections", "In-depth technical or laboratory assessments carried out by qualified inspection partners."],
] as const;

export const checkNote = "Checks are performed according to the scope agreed for each engagement. Provider statements, documentary evidence, GlobxLink observations and independent specialist findings are recorded distinctly.";
export const evidenceLegend = "Provider statement ≠ direct check ≠ specialist finding. No blanket certification.";

export const changeSteps = [
  ["Identify", "An issue or change is identified against the agreed plan."],
  ["Document", "Record the issue, the available information and its impact."],
  ["Communicate", "Inform the relevant parties and confirm the facts and next steps."],
  ["Assign", "Agree on the required action, responsible party and a new timeline (if needed)."],
  ["Follow Up", "Track the action, capture updates and keep the transaction record current."],
] as const;

export const changeExample = {
  title: "Example: Production Delay",
  description: "The supplier informs us that production will take 5 additional days due to raw material delivery.",
  facts: [
    ["Issue identified", "Production milestone not met (delay)."],
    ["Date recorded", "24 Nov 2026"],
    ["Responsible party", "Supplier"],
    ["Next action", "Confirm revised production date and share update."],
    ["Follow-up status", "In Progress"],
  ],
} as const;

export const changeBanner = [
  "Coordination is not only about following the plan.",
  "It is also about making changes, discrepancies and next actions visible when the plan changes.",
] as const;

export const feeModels = [
  {
    title: "Fixed Service Fees",
    description: "For defined work with a clear scope and deliverable.",
    exampleTitle: "Provider Request or Trade Readiness Assessment",
    example: "Review a requirement, assess relevant providers or a specific transaction, and deliver a structured output (e.g. shortlist or assessment).",
  },
  {
    title: "Project-Based Coordination",
    description: "For end-to-end or multi-stage transaction support.",
    exampleTitle: "Transaction Execution Coordination",
    example: "Coordinate an agreed transaction, adapting to its complexity, scope and milestones (e.g. production, documentation, inspections and delivery follow-up).",
  },
  {
    title: "Transparent Third-Party Costs",
    description: "For external services when required, clearly identified and agreed in advance.",
    exampleTitle: "Inspections, Laboratory Testing or Travel",
    example: "Costs such as product inspections, laboratory testing or on-ground visits are quoted separately and passed through at cost (or at an agreed rate).",
  },
] as const;

export const feeCopy = [
  "Every engagement is scoped before work begins. Our fees reflect the requirements, complexity and coordination involved, not simply the value of the goods being traded.",
  "We use fixed fees for defined assessments and provider requests, and project-based fees for transaction execution coordination. Ongoing support can be arranged through defined coordination retainers.",
  "Any external costs, including inspections, laboratory testing, travel and other third-party services, are identified separately and agreed with you in advance.",
] as const;

export const feeBanner = "Clear scope. Transparent fees. No unexpected commitments.";

export const corridors = {
  current: [
    ["Türkiye — Current Provider-Network Focus", "Manufacturers, suppliers and service providers across the initial focus sectors."],
    ["Africa — Demand Market", "African SMEs and businesses seeking reliable cross-border trade execution."],
  ],
  direction: ["Current: Türkiye to Africa", "Developing pilot: Africa to Türkiye"],
  future: ["China — Expansion Market", "Provider-network development and future corridor expansion."],
  sector: ["Packaging & Industrial Supplies", "Packaging materials, industrial packaging, consumables and essential business supplies."],
  note: "Approved sector list: remaining categories not specified in the requirements document.",
} as const;

/** Every English string above, for translation coverage checks. */
export function referenceStrings(): string[] {
  const values: string[] = [];
  const walk = (value: unknown) => {
    if (typeof value === "string") values.push(value);
    else if (Array.isArray(value)) value.forEach(walk);
    else if (value && typeof value === "object") Object.values(value).forEach(walk);
  };
  walk([guideTitles, guideDescriptions, checkLevels, checkDepths, checkNote, evidenceLegend, changeSteps, changeExample, changeBanner, feeModels, feeCopy, feeBanner, corridors]);
  return values;
}
