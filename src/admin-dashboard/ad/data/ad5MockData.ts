import { ContractProduct, ContractTemplate, CoverageValue, LineItemKey } from "../types";
import { AuditEntry } from "../types";

const now = Date.now();
const ago = (hours: number) => new Date(now - hours * 3600_000).toISOString();

export const LINE_ITEMS: { key: LineItemKey; label: string; icon: string; typicalKes: number }[] = [
  { key: "passport", label: "Passport", icon: "bi-person-vcard", typicalKes: 7500 },
  { key: "medical", label: "Medical / GAMCA", icon: "bi-heart-pulse", typicalKes: 18500 },
  { key: "visa", label: "Visa & Permits", icon: "bi-airplane", typicalKes: 42000 },
  { key: "offer-letter", label: "Offer Letter", icon: "bi-file-earmark-text", typicalKes: 9500 },
  { key: "air-ticket", label: "Air Ticket", icon: "bi-airplane-engines", typicalKes: 88000 },
  { key: "training", label: "Skills Training", icon: "bi-mortarboard", typicalKes: 26000 },
  { key: "accommodation", label: "Accommodation", icon: "bi-house-door", typicalKes: 22000 },
  { key: "transport", label: "Local Transport", icon: "bi-bus-front", typicalKes: 8500 },
  { key: "processing-fee", label: "Processing Fee", icon: "bi-receipt", typicalKes: 12000 },
];

export const COVERAGE_LABELS: Record<CoverageValue, string> = {
  workmo: "WORKMO",
  worker: "Worker",
  sponsor: "Sponsor",
  split: "50 / 50",
  none: "Not covered",
};

const COV = (row: [CoverageValue, CoverageValue, CoverageValue, CoverageValue, CoverageValue, CoverageValue, CoverageValue, CoverageValue, CoverageValue]) =>
  Object.fromEntries(LINE_ITEMS.map((l, i) => [l.key, row[i]])) as Record<LineItemKey, CoverageValue>;

// Column order follows LINE_ITEMS: passport, medical, visa, offer-letter, air-ticket, training, accommodation, transport, processing-fee
const COVERAGE_ROWS: Record<ContractProduct["id"], [CoverageValue, CoverageValue, CoverageValue, CoverageValue, CoverageValue, CoverageValue, CoverageValue, CoverageValue, CoverageValue]> = {
  "total-cover": ["workmo", "workmo", "workmo", "workmo", "workmo", "workmo", "workmo", "workmo", "workmo"],
  "half-half": ["split", "split", "split", "split", "split", "split", "split", "split", "split"],
  customizable: ["worker", "worker", "workmo", "workmo", "workmo", "workmo", "workmo", "workmo", "split"],
  "user-covers-all": ["worker", "worker", "worker", "worker", "worker", "worker", "worker", "worker", "worker"],
  sponsored: ["sponsor", "sponsor", "sponsor", "sponsor", "sponsor", "sponsor", "sponsor", "sponsor", "sponsor"],
  endowment: ["workmo", "workmo", "workmo", "workmo", "workmo", "workmo", "workmo", "workmo", "workmo"],
  "local-first": ["none", "none", "none", "none", "none", "none", "workmo", "workmo", "workmo"],
};

export const initialContractProducts: ContractProduct[] = [
  {
    id: "total-cover", label: "Total Cover", shortLabel: "Total Cover", tagline: "WORKMO bears 100% of upfront cost",
    description: "WORKMO finances visa, passport, medical, air ticket, training, accommodation, transport & processing. Worker repays from salary once placed.",
    icon: "bi-shield-fill-check", active: true, clientsCount: 8, financedKes: 1375000,
    coverage: COV(COVERAGE_ROWS["total-cover"]), ratePct: 10, processingFeeKes: 0,
    defaultModel: "fixed", termMonthsMin: 12, termMonthsMax: 36, instalmentCapPct: 30,
    eligibility: {
      kycLevel: "standard", references: 2, priorDefaults: "none", expenseLegitimacy: false, employerConfirmation: true,
      sponsorVerification: false, endowmentCriteria: false,
      notes: ["Standard IPRS + DCI clearance", "2 verified referees", "No prior facility default", "Employer offer letter must be signed"],
    },
    criteria: ["Signed offer letter", "Clean prior-default check", "Verifiable county of residence"],
    termsText: "WORKMO advances the full secured-job cost and recovers the principal plus a fixed 10% facility charge over the elected term. Repayment begins after the first salary credit. Early settlement is free of penalty.",
    version: "v3.4", lastEditedAt: ago(30), lastEditedBy: "Dr. Lilian Omolo",
  },
  {
    id: "half-half", label: "Half-Half (50/50)", shortLabel: "Half-Half", tagline: "Cost split between worker & WORKMO",
    description: "WORKMO pays 50% of each secured-job line item; the worker covers the other 50% upfront before travel processing begins.",
    icon: "bi-pie-chart-fill", active: true, clientsCount: 5, financedKes: 705000,
    coverage: COV(COVERAGE_ROWS["half-half"]), ratePct: 8, processingFeeKes: 2500,
    defaultModel: "fixed", termMonthsMin: 12, termMonthsMax: 24, instalmentCapPct: 25,
    eligibility: {
      kycLevel: "standard", references: 2, priorDefaults: "review", expenseLegitimacy: false, employerConfirmation: true,
      sponsorVerification: false, endowmentCriteria: false,
      notes: ["IPRS + DCI clearance", "Worker must show 50% upfront funds", "Prior defaults reviewed case-by-case"],
    },
    criteria: ["Proof of 50% upfront payment", "Employer confirmation", "Upfront funds source attestation (AML)"],
    termsText: "Worker settles 50% of computed line-item costs before contract activation. WORKMO finances the balance at 8% facility charge, recovered over a fixed 12–24 month term.",
    version: "v2.8", lastEditedAt: ago(58), lastEditedBy: "Davis Mwamburi",
  },
  {
    id: "customizable", label: "Customizable", shortLabel: "Customizable", tagline: "Worker selects line items to self-fund",
    description: "Worker selects specific line items to cover upfront; WORKMO finances the remaining items. Coverage breakdown is computed per application (J-5).",
    icon: "bi-sliders2", active: true, clientsCount: 3, financedKes: 268000,
    coverage: COV(COVERAGE_ROWS.customizable), ratePct: 9, processingFeeKes: 1500,
    defaultModel: "fixed", termMonthsMin: 6, termMonthsMax: 30, instalmentCapPct: 28,
    eligibility: {
      kycLevel: "enhanced", references: 2, priorDefaults: "review", expenseLegitimacy: false, employerConfirmation: true,
      sponsorVerification: false, endowmentCriteria: false,
      notes: ["Enhanced KYC incl. bank statement", "Selected line items must be pre-paid", "Coverage recomputed at AD-4 approval"],
    },
    criteria: ["Signed coverage selection", "Proof of pre-paid line items", "Employer confirmation"],
    termsText: "The worker's coverage toggles are frozen at contract signature. WORKMO's financed share plus a 9% facility charge is recovered over the elected term, with free early settlement.",
    version: "v2.2", lastEditedAt: ago(96), lastEditedBy: "Martin Kariuki",
  },
  {
    id: "user-covers-all", label: "User-Covers-All", shortLabel: "Self-Funded", tagline: "Worker self-funds; WORKMO secures the job",
    description: "Worker pays all charges directly. WORKMO provides employer sourcing, documentation support, and SOS coverage with no repayment obligation.",
    icon: "bi-person-check-fill", active: true, clientsCount: 2, financedKes: 0,
    coverage: COV(COVERAGE_ROWS["user-covers-all"]), ratePct: 0, processingFeeKes: 4500,
    defaultModel: "lump", termMonthsMin: 0, termMonthsMax: 0, instalmentCapPct: 0,
    eligibility: {
      kycLevel: "standard", references: 1, priorDefaults: "allowed", expenseLegitimacy: false, employerConfirmation: true,
      sponsorVerification: false, endowmentCriteria: false,
      notes: ["Standard KYC", "Proof of funds / source-of-funds attestation", "No loan created"],
    },
    criteria: ["Full upfront payment receipt", "Source-of-funds declaration"],
    termsText: "No financing facility is created. WORKMO charges a one-off processing fee and provides placement, documentation, and SOS support services.",
    version: "v1.9", lastEditedAt: ago(140), lastEditedBy: "Mercy Jepchumba",
  },
  {
    id: "sponsored", label: "Sponsored", shortLabel: "Sponsored", tagline: "Third party covers the worker's expenses",
    description: "An individual, NGO, religious organisation, or employer sponsor covers the placement expenses; worker applies with sponsor details for legitimacy review.",
    icon: "bi-heart-fill", active: true, clientsCount: 4, financedKes: 402000,
    coverage: COV(COVERAGE_ROWS.sponsored), ratePct: 0, processingFeeKes: 0,
    defaultModel: "lump", termMonthsMin: 0, termMonthsMax: 0, instalmentCapPct: 0,
    eligibility: {
      kycLevel: "full", references: 2, priorDefaults: "none", expenseLegitimacy: true, employerConfirmation: true,
      sponsorVerification: true, endowmentCriteria: false,
      notes: ["Full KYC/AML on sponsor", "Sponsor registration & bank guarantee", "Relationship to worker declared", "AD-4 sponsor review mandatory"],
    },
    criteria: ["Sponsor registration / ID", "Commitment letter & bank guarantee", "Source-of-funds attestation", "Relationship declaration"],
    termsText: "The sponsor is liable for the declared line items under a sponsor agreement. Any shortfall is escalated to AD-4 before travel processing. No worker repayment is created.",
    version: "v3.1", lastEditedAt: ago(72), lastEditedBy: "Mercy Jepchumba",
  },
  {
    id: "endowment", label: "Workmo Endowment", shortLabel: "Endowment", tagline: "Fully free placement for qualified workers",
    description: "Endowment covers 100% of the placement free of repayment for qualified, vetted applicants. Eligibility is reviewed on stated need criteria.",
    icon: "bi-gift-fill", active: true, clientsCount: 2, financedKes: 513000,
    coverage: COV(COVERAGE_ROWS.endowment), ratePct: 0, processingFeeKes: 0,
    defaultModel: "lump", termMonthsMin: 0, termMonthsMax: 0, instalmentCapPct: 0,
    eligibility: {
      kycLevel: "full", references: 2, priorDefaults: "none", expenseLegitimacy: true, employerConfirmation: true,
      sponsorVerification: false, endowmentCriteria: true,
      notes: ["Full KYC incl. household income", "Community recommendation letter", "Need-criteria score ≥ 70/100", "AD-4 endowment review mandatory"],
    },
    criteria: ["Household income < KES 40,000/mo", "First-generation formal employment", "No prior WORKMO loan or default", "TVET / diploma qualification", "Community recommendation letter"],
    termsText: "Awarded applicants receive a fully funded placement with no repayment obligation. The endowment agreement records the grant, the award criteria, and post-placement reporting duties.",
    version: "v2.0", lastEditedAt: ago(48), lastEditedBy: "Davis Mwamburi",
  },
  {
    id: "local-first", label: "Local First-Month Cover", shortLabel: "Local 1st-Mo", tagline: "Kenyan jobs: first month financed",
    description: "For local placements, WORKMO covers first-month rent, transport, and essential expenses; the worker repays over 3 months from salary.",
    icon: "bi-geo-alt-fill", active: true, clientsCount: 6, financedKes: 116000,
    coverage: COV(COVERAGE_ROWS["local-first"]), ratePct: 6, processingFeeKes: 0,
    defaultModel: "fixed", termMonthsMin: 3, termMonthsMax: 3, instalmentCapPct: 20,
    eligibility: {
      kycLevel: "enhanced", references: 2, priorDefaults: "none", expenseLegitimacy: true, employerConfirmation: true,
      sponsorVerification: false, endowmentCriteria: false,
      notes: ["Comprehensive details submission", "Landlord & rent quote confirmation", "Employer onboarding letter", "AD-4 local-cover factor review"],
    },
    criteria: ["Rent agreement / landlord confirmation", "Employer onboarding letter", "3-month repayment acceptance", "Expense legitimacy within policy caps"],
    termsText: "WORKMO disburses the approved first-month cover directly to the documented expenses. The worker repays the facility plus 6% charge in three equal monthly instalments.",
    version: "v1.6", lastEditedAt: ago(20), lastEditedBy: "Dr. Lilian Omolo",
  },
];

export const initialContractTemplates: ContractTemplate[] = [
  {
    id: "WM-TPL-001", name: "Employment Contract — GCC Skilled",
    category: "employment",
    description: "Bilingual English/Arabic employment terms for Gulf placements: wage, hours, leave, housing and repatriation.",
    contractTypes: ["total-cover", "half-half", "customizable", "user-covers-all"],
    eSignEnabled: true, version: "v3.2", signers: ["Worker", "Employer", "WORKMO"], clauses: 24,
    status: "active", updatedAt: ago(40), updatedBy: "Mercy Jepchumba", hash: "sha256:7b91c4…e102",
  },
  {
    id: "WM-TPL-002", name: "Repayment Contract — Fixed Model",
    category: "repayment",
    description: "Fixed reducing-balance facility agreement with amortization schedule, instalment cap, and early-settlement clause.",
    contractTypes: ["total-cover", "half-half", "customizable", "local-first"],
    eSignEnabled: true, version: "v4.0", signers: ["Worker", "WORKMO Finance"], clauses: 18,
    status: "active", updatedAt: ago(26), updatedBy: "Dr. Lilian Omolo", hash: "sha256:a04d17…9f32",
  },
  {
    id: "WM-TPL-003", name: "Repayment Contract — PAYG Model",
    category: "repayment",
    description: "Pay-as-you-go salary-percentage repayment agreement with salary redirect and reconciliation terms.",
    contractTypes: ["total-cover", "half-half", "customizable"],
    eSignEnabled: true, version: "v2.1", signers: ["Worker", "WORKMO Finance"], clauses: 16,
    status: "active", updatedAt: ago(82), updatedBy: "Dr. Lilian Omolo", hash: "sha256:11cf80…b729",
  },
  {
    id: "WM-TPL-004", name: "Endowment Agreement",
    category: "endowment",
    description: "Free-placement award letter: eligibility criteria, grant value, reporting duties, and clawback on misrepresentation.",
    contractTypes: ["endowment"],
    eSignEnabled: true, version: "v2.3", signers: ["Worker", "WORKMO Endowment Board"], clauses: 14,
    status: "active", updatedAt: ago(64), updatedBy: "Davis Mwamburi", hash: "sha256:d190be…0a41",
  },
  {
    id: "WM-TPL-005", name: "Sponsor Agreement",
    category: "sponsor",
    description: "Third-party commitment, bank guarantee, AML source-of-funds attestation, and sponsor liability clauses.",
    contractTypes: ["sponsored"],
    eSignEnabled: true, version: "v3.0", signers: ["Sponsor", "Worker", "WORKMO"], clauses: 21,
    status: "active", updatedAt: ago(52), updatedBy: "Mercy Jepchumba", hash: "sha256:92ad41…7c80",
  },
  {
    id: "WM-TPL-006", name: "Local First-Month Cover Agreement",
    category: "local-cover",
    description: "Three-month local placement cover: rent, transport, food caps, and landlord/employer verification annexes.",
    contractTypes: ["local-first"],
    eSignEnabled: true, version: "v1.8", signers: ["Worker", "WORKMO"], clauses: 12,
    status: "active", updatedAt: ago(18), updatedBy: "Dennis Ndung'u", hash: "sha256:4e7710…3d18",
  },
  {
    id: "WM-TPL-007", name: "Recruiter Terms & Commission Disclosure",
    category: "recruiter",
    description: "500 KES per-head / recurring commission disclosure, clawback on fraud, and ground-team code of conduct.",
    contractTypes: ["total-cover", "half-half", "customizable", "sponsored", "endowment", "local-first"],
    eSignEnabled: true, version: "v2.6", signers: ["Recruiter", "WORKMO"], clauses: 17,
    status: "active", updatedAt: ago(120), updatedBy: "Jackson Maina", hash: "sha256:cc3912…8f05",
  },
  {
    id: "WM-TPL-008", name: "EU Care Worker Addendum (Draft)",
    category: "employment",
    description: "German/EU statutory working-time, language progression, and recognition clauses for healthcare placements.",
    contractTypes: ["half-half", "customizable", "sponsored"],
    eSignEnabled: false, version: "v0.9", signers: ["Worker", "Employer"], clauses: 9,
    status: "draft", updatedAt: ago(8), updatedBy: "Martin Kariuki", hash: "sha256:6af001…b2ca",
  },
  {
    id: "WM-TPL-009", name: "Employer Grant Sponsorship Rider",
    category: "sponsor",
    description: "Employer-funded training & visa grant rider for partner employers with active HRSD / MOHRE licences.",
    contractTypes: ["sponsored"],
    eSignEnabled: true, version: "v1.4", signers: ["Employer", "WORKMO"], clauses: 11,
    status: "active", updatedAt: ago(220), updatedBy: "Mercy Jepchumba", hash: "sha256:0d88f2…9e13",
  },
  {
    id: "WM-TPL-010", name: "Legacy Half-Half Paper Form (Archived)",
    category: "repayment",
    description: "Retired pre-e-sign paper form, retained for DPA 2019 seven-year document retention.",
    contractTypes: ["half-half"],
    eSignEnabled: false, version: "v1.0", signers: ["Worker"], clauses: 6,
    status: "archived", updatedAt: ago(9200), updatedBy: "System", hash: "sha256:ff0123…aa90",
  },
];

const AUDIT_SEED: [string, string, string, string, string, string, number][] = [
  ["RATE_UPDATED", "total-cover", "ratePct: 11%", "ratePct: 10%", "Treasury rate review: lower facility charge for clean-repayment cohort", "Dr. Lilian Omolo", 30],
  ["COVERAGE_UPDATED", "customizable", "passport: WORKMO", "passport: Worker", "Admin aligned passport cost with worker-selected line items", "Martin Kariuki", 96],
  ["CONTRACT_PUBLISHED", "v2026.03", "draft config", "live on /contracts", "Quarterly contract product publish after compliance sign-off", "Davis Mwamburi", 12],
  ["ELIGIBILITY_UPDATED", "sponsored", "kycLevel: enhanced", "kycLevel: full", "AML policy escalation: full KYC/AML on sponsors", "Mercy Jepchumba", 72],
  ["REPAYMENT_DEFAULTS_UPDATED", "local-first", "term: 3–6 months", "term: 3 months", "Locked local cover to 3-month statutory repayment window", "Dr. Lilian Omolo", 20],
  ["TEMPLATE_UPDATED", "WM-TPL-002", "version v3.9", "version v4.0", "Added instalment cap clause (30% of net salary)", "Mercy Jepchumba", 26],
  ["CONTRACT_ACTIVATED", "local-first", "active: false", "active: true", "Launched local first-month cover for Kenyan placements", "Davis Mwamburi", 700],
  ["TERMS_UPDATED", "endowment", "clauses: 18", "clauses: 21", "Added post-placement reporting and clawback language", "Davis Mwamburi", 48],
  ["COVERAGE_UPDATED", "local-first", "accommodation: Split", "accommodation: WORKMO", "AD-4 legitimacy review required full first-month rent cover", "Dennis Ndung'u", 64],
  ["TEMPLATE_ARCHIVED", "WM-TPL-010", "status: active", "status: archived", "Retired paper form after e-sign console rollout", "Mercy Jepchumba", 9200],
  ["CONTRACT_CONFIG_COSIGNED", "half-half", "ratePct: 9%", "ratePct: 8%", "4-eyes co-signed with Davis Mwamburi", "Dr. Lilian Omolo", 58],
  ["CRITERIA_UPDATED", "endowment", "4 criteria", "5 criteria", "Added community recommendation letter to need audit", "Mercy Jepchumba", 140],
];

export const initialContractAuditEntries: AuditEntry[] = AUDIT_SEED.map(([action, entityId, beforeValue, afterValue, reason, actor, hours], i) => ({
  id: `WM-AUD-9${String(500 + i).padStart(3, "0")}`,
  actor,
  actorRole: actor === "Davis Mwamburi" ? "Super Admin" : actor === "Dr. Lilian Omolo" ? "Finance Admin" : actor === "Mercy Jepchumba" ? "Compliance Admin" : actor === "Martin Kariuki" ? "Jobs Admin" : actor === "Dennis Ndung'u" ? "Verification Admin" : "System",
  action,
  entity: action.startsWith("TEMPLATE") ? ("ContractTemplate" as const) : ("Contract" as const),
  entityId,
  beforeValue,
  afterValue,
  reason,
  timestamp: ago(hours),
  ip: "102.215.78.19 (Nairobi, KE)",
  requiresCoSign: action === "CONTRACT_CONFIG_COSIGNED" || action === "CONTRACT_PUBLISHED",
  coSignedBy: action === "CONTRACT_CONFIG_COSIGNED" ? "Davis Mwamburi" : action === "CONTRACT_PUBLISHED" ? "Mercy Jepchumba" : undefined,
}));

export const initialContractPublishState = {
  version: "v2026.03",
  publishedAt: ago(12),
  publishedBy: "Davis Mwamburi",
  pendingChanges: 3,
};
