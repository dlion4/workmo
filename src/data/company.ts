/* H-3 Company content — legal entity, licences, offices, compliance stance,
   commission disclosure, press & milestones, careers. All dates EAT. */

import type {
  CareerRole, CommissionRow, CompanyFact, CompliancePillar, LegalEntity, Licence, Office, PressItem, ResidencyItem,
} from "@/types";
import { LEADERS } from "@/data/about";
import { fmtDate, fmtDateTime, kes, kesCompact } from "@/data/format";

/** S1 — header facts (count-up). */
export const COMPANY_FACTS: CompanyFact[] = [
  { id: "cf-team", label: "Team members", value: 46, icon: "bi-person-badge" },
  { id: "cf-recruiters", label: "Ground recruiters", value: 320, icon: "bi-people" },
  { id: "cf-offices", label: "Offices in Kenya", value: 5, icon: "bi-geo-alt" },
  { id: "cf-partners", label: "Partner employers", value: 40, suffix: "+", icon: "bi-buildings" },
];

/** S2 — legal entity. */
export const LEGAL_ENTITY: LegalEntity = {
  registeredName: "WORKMO Limited",
  tradingName: "WORKMO",
  companyNo: "PVT-7LUQ2B9X",
  incorporatedAt: "2021-03-15T09:00:00+03:00",
  kraPin: "P052147893K",
  registeredOffice: "4th Floor, Kimathi Way House, Kimathi Way, Nairobi CBD",
  postalAddress: "P.O. Box 10443 – 00100, Nairobi, Kenya",
  directors: ["Daniel Milimo (Chair & CEO)", "Musa Abdi (Finance)", "Aisha Noor (Technology)"],
  auditors: "Kariuki Njoroge & Associates, CPA(K) — FY2025 accounts signed 27 Mar 2026",
  bankers: [
    { bank: "KCB Bank Kenya", paybill: "522522", account: "your member no., e.g. WM-MBR-00123" },
    { bank: "Equity Bank", paybill: "247247", account: "your member no., e.g. WM-MBR-00123" },
    { bank: "Co-operative Bank", paybill: "400200", account: "your member no., e.g. WM-MBR-00123" },
  ],
};

/** S2 — licences & regulators. */
export const LICENCES: Licence[] = [
  {
    id: "lic-nea", regulator: "National Employment Authority", short: "NEA", icon: "bi-person-vcard",
    title: "Private Employment Agency licence", number: "NEA/PEA/2021/0472",
    validTo: "2027-12-31T23:59:00+03:00", status: "active",
    scope: "Recruitment and placement of Kenyan workers locally and abroad, including Gulf bilateral-agreement markets.",
  },
  {
    id: "lic-cbk", regulator: "Central Bank of Kenya", short: "CBK", icon: "bi-bank2",
    title: "Digital Credit Provider licence", number: "CBK/DCP/2023/0118",
    validTo: "2027-06-30T23:59:00+03:00", status: "active",
    scope: "Job-cost financing, salary advances and quick loans under the CBK (Digital Credit Providers) Regulations, 2022.",
  },
  {
    id: "lic-odpc", regulator: "Office of the Data Protection Commissioner", short: "ODPC", icon: "bi-shield-lock",
    title: "Data controller & processor registration", number: "ODPC/DCP/2022/1987",
    validTo: "2027-03-14T23:59:00+03:00", status: "active",
    scope: "Processing of worker identity, medical and financial data under the Data Protection Act, 2019.",
  },
  {
    id: "lic-kra", regulator: "Kenya Revenue Authority", short: "KRA", icon: "bi-receipt",
    title: "Tax compliance certificate", number: "KRA-TCC-2026-8841207",
    validTo: "2027-05-31T23:59:00+03:00", status: "active",
    scope: "PAYE, VAT and corporate tax filings current; withholding tax on recruiter commissions remitted monthly.",
  },
  {
    id: "lic-brs", regulator: "Business Registration Service", short: "BRS", icon: "bi-journal-check",
    title: "Annual returns & beneficial ownership", number: "PVT-7LUQ2B9X / AR-2026", status: "filed",
    scope: "Annual returns and the beneficial-ownership register filed with the Registrar of Companies for 2026.",
  },
  {
    id: "lic-ira", regulator: "Insurance Regulatory Authority", short: "IRA", icon: "bi-umbrella",
    title: "SOS fund underwriting partnership", number: "Group policy WM-SOS-GRP-2024", status: "partnered",
    scope: "Emergency repatriation and medical-evacuation cover on the SOS fund is underwritten by an IRA-licensed insurer.",
  },
];

/** S2 — data residency. */
export const RESIDENCY: ResidencyItem[] = [
  { id: "res-primary", icon: "bi-hdd-rack", label: "Primary data", value: "Nairobi, Kenya — in-country Tier III data centre" },
  { id: "res-dr", icon: "bi-arrow-repeat", label: "Disaster recovery", value: "Encrypted replica in Mombasa (in-country)" },
  { id: "res-transfer", icon: "bi-globe2", label: "Cross-border", value: "Only with DPA 2019 safeguards (ss. 48–50) and your consent" },
  { id: "res-retention", icon: "bi-archive", label: "Retention", value: "Documents 7 years · audit trail 7 years" },
  { id: "res-encryption", icon: "bi-lock", label: "Encryption", value: "TLS 1.3 in transit · AES-256 vault at rest (Phase 2)" },
];

const HUB_HOURS = [
  { days: [1, 2, 3, 4, 5], open: "08:30", close: "17:00" },
  { days: [6], open: "09:00", close: "13:00" },
];
const HUB_HOURS_LABEL = ["Mon–Fri · 08:30–17:00", "Sat · 09:00–13:00"];

/** S3 — offices (Nairobi HQ + 4 recruitment hubs). */
export const OFFICES: Office[] = [
  {
    id: "off-nairobi", name: "Nairobi HQ", kind: "hq", county: "Nairobi County",
    address: "4th Floor, Kimathi Way House, Kimathi Way, Nairobi CBD",
    landmark: "Two minutes from Kenyatta Avenue · lifts and step-free access",
    phone: "+254 20 765 4321", email: "nairobi@workmo.co.ke",
    lead: "Daniel Milimo", leadRole: "Head of Operations",
    lon: 36.82, lat: -1.29,
    hours: [
      { days: [1, 2, 3, 4, 5], open: "08:00", close: "17:30" },
      { days: [6], open: "09:00", close: "13:00" },
    ],
    hoursLabel: ["Mon–Fri · 08:00–17:30", "Sat · 09:00–13:00", "SOS desk · 24/7"],
    services: ["Walk-in registration", "Verification desk", "Pre-departure training centre", "SOS command desk"],
    label: { side: "right", dy: 0 },
  },
  {
    id: "off-mombasa", name: "Mombasa hub", kind: "hub", county: "Mombasa County",
    address: "2nd Floor, Jubilee Arcade, Moi Avenue, Mombasa",
    landmark: "Short walk from the Moi Avenue tusks",
    phone: "+254 41 223 4567", email: "mombasa@workmo.co.ke",
    lead: "Rehema Milimo", leadRole: "Hub Manager · Coast",
    lon: 39.67, lat: -4.04,
    hours: HUB_HOURS, hoursLabel: HUB_HOURS_LABEL,
    services: ["Gulf departures desk", "Wafid (GCC) medical referrals", "WhatsApp support centre (Swahili & Arabic)", "Document drop-off"],
    label: { side: "left", dy: 0 },
  },
  {
    id: "off-kisumu", name: "Kisumu hub", kind: "hub", county: "Kisumu County",
    address: "Mega Plaza, Oginga Odinga Street, Kisumu",
    landmark: "Five minutes' walk from the Kisumu bus park",
    phone: "+254 57 202 3344", email: "kisumu@workmo.co.ke",
    lead: "Achieng Odhiambo", leadRole: "Hub Manager · Nyanza",
    lon: 34.76, lat: -0.09, pin: { lon: 34.76, lat: -0.24 },
    hours: HUB_HOURS, hoursLabel: HUB_HOURS_LABEL,
    services: ["Recruiter onboarding", "Document checks", "Local jobs desk (First-Month-Cover)", "Family information sessions"],
    label: { side: "left", dy: 6 },
  },
  {
    id: "off-eldoret", name: "Eldoret hub", kind: "hub", county: "Uasin Gishu County",
    address: "Zion Mall, Uganda Road, Eldoret",
    landmark: "Along Uganda Road, opposite the main matatu stage",
    phone: "+254 53 203 1188", email: "eldoret@workmo.co.ke",
    lead: "Kiprono Rotich", leadRole: "Hub Manager · North Rift",
    lon: 35.27, lat: 0.51, pin: { lon: 35.47, lat: 0.62 },
    hours: HUB_HOURS, hoursLabel: HUB_HOURS_LABEL,
    services: ["Recruiter onboarding", "Driver & security screening", "Trans-Nzoia & Uasin Gishu outreach", "Medical test bookings"],
    label: { side: "right", dy: 0 },
  },
  {
    id: "off-kakamega", name: "Kakamega hub", kind: "hub", county: "Kakamega County",
    address: "Kakamega Business Centre, Canon Awori Street, Kakamega",
    landmark: "Two minutes from Muliro Gardens",
    phone: "+254 56 203 0761", email: "kakamega@workmo.co.ke",
    lead: "Faith Chebet", leadRole: "Hub Manager · Western",
    lon: 34.75, lat: 0.28, pin: { lon: 34.75, lat: 0.45 },
    hours: HUB_HOURS, hoursLabel: HUB_HOURS_LABEL,
    services: ["Recruiter onboarding (Kakamega & Bungoma)", "Endowment applications desk", "Walk-in registration", "Family information sessions"],
    label: { side: "left", dy: -6 },
  },
];

/** S5 — compliance stance. */
export const COMPLIANCE: CompliancePillar[] = [
  {
    id: "cmp-kyc", icon: "bi-person-check", title: "KYC & AML", status: "In force",
    body: "Every worker, sponsor and employer is identified before a shilling moves, under the Proceeds of Crime and Anti-Money Laundering Act.",
    points: [
      "National ID / passport verified before any financing",
      "Sanctions & watchlist screening (live in Phase 2; SIMULATED today)",
      "Employer vetting: licence, references and past placements",
      "Suspicious transactions reported to the Financial Reporting Centre",
    ],
    reviewedAt: "2026-10-14T10:00:00+03:00", href: "/policies", hrefLabel: "AML policy",
  },
  {
    id: "cmp-dpa", icon: "bi-shield-lock", title: "Data Protection Act, 2019", status: "In force",
    body: "WORKMO is an ODPC-registered data controller and processor. Medical and identity documents are treated as sensitive personal data.",
    points: [
      "Consent log for every data use — withdraw any time",
      "Access, correction and erasure requests answered within 7 days",
      "Data stays in Kenya; cross-border only with DPA safeguards",
      "Documents and audit trail retained 7 years, then destroyed",
    ],
    reviewedAt: "2026-09-30T10:00:00+03:00", href: "/policies", hrefLabel: "Privacy policy",
  },
  {
    id: "cmp-rights", icon: "bi-globe-europe-africa", title: "Foreign-worker rights", status: "In force",
    body: "Placements follow Kenya's bilateral labour agreements and the NEA code for private employment agencies.",
    points: [
      "Your passport stays with you — never held by WORKMO or employers",
      "Contracts checked against bilateral labour agreements (Saudi Arabia, UAE, Qatar)",
      "No recruitment fees charged beyond your signed contract",
      "24/7 SOS line, consulate liaison and repatriation fund",
    ],
    reviewedAt: "2026-10-02T10:00:00+03:00", href: "/sos", hrefLabel: "How SOS works",
  },
  {
    id: "cmp-commission", icon: "bi-cash-coin", title: "Recruiter commission disclosure", status: "Published",
    body: "Ground recruiters are paid by WORKMO from its own revenue. Commissions are disclosed in every contract a worker signs.",
    points: [
      "KES 500 per placed worker — or KES 150/month recurring",
      "KES 50/month per active referral client",
      "Never added to your loan or deducted from your salary",
      "Clawback and NEA report on any fraudulent placement",
    ],
    reviewedAt: "2026-11-03T10:00:00+03:00", href: "/terms", hrefLabel: "Recruiter terms",
  },
];

/** S5 — commission disclosure table (§17). */
export const COMMISSIONS: CommissionRow[] = [
  {
    id: "com-per-head", type: "Per-head placement", amountKes: 500, cadence: "One-off",
    trigger: "Recruit's status becomes Solid — officially acquired a job", paidBy: "WORKMO", workerCostKes: 0,
  },
  {
    id: "com-recurring", type: "Recurring (elected model)", amountKes: 150, cadence: "Monthly",
    trigger: "Each month a client you placed is active abroad", paidBy: "WORKMO", workerCostKes: 0,
  },
  {
    id: "com-referral", type: "Referral", amountKes: 50, cadence: "Monthly",
    trigger: "Per active client brought in by a recruiter you referred", paidBy: "WORKMO", workerCostKes: 0,
  },
];

/** S6 — press, awards & milestones (newest first). */
export const PRESS: PressItem[] = [
  {
    id: "pr-10000", kind: "milestone", source: "WORKMO", date: "2026-10-06T09:00:00+03:00",
    title: "10,000 workers placed across 38 countries",
    summary: "The 10,000th placement — a care assistant from Bungoma heading to Vancouver — closes a five-year run that began with 40 Gulf workers.",
  },
  {
    id: "pr-bd-2026", kind: "press", source: "Business Daily", date: "2026-08-19T07:00:00+03:00",
    title: "Work now, pay later: the financing behind Kenya's labour migration",
    summary: "How WORKMO's contracts move visa, ticket and medical costs off workers' shoulders and onto salary-linked repayment.",
  },
  {
    id: "pr-award-2026", kind: "award", source: "AfriTech Inclusion Awards", date: "2026-06-12T19:00:00+03:00",
    title: "Financial Inclusion Innovator of the Year 2026",
    summary: "Recognised for the Endowment contract, which finances placements at no cost for qualifying workers from underserved counties.",
  },
  {
    id: "pr-nation-2026", kind: "press", source: "Nation", date: "2026-03-04T07:00:00+03:00",
    title: "Endowment contract opens free job financing to youth in Western Kenya",
    summary: "Kakamega and Bungoma applicants make up a third of the first Endowment cohort, the paper reports.",
  },
  {
    id: "pr-38", kind: "milestone", source: "WORKMO", date: "2026-01-20T09:00:00+03:00",
    title: "38 countries: Canada, Japan and Malta programmes expand",
    summary: "New employer partners in Vancouver, Nagoya and St Julian's take WORKMO's placement footprint to 38 countries.",
  },
  {
    id: "pr-award-2025", kind: "award", source: "Kenya Diaspora Welfare Forum", date: "2025-11-28T19:00:00+03:00",
    title: "Worker Welfare Champion 2025",
    summary: "Awarded for the 24/7 SOS line and repatriation fund after 90+ interventions with every call answered by a named agent.",
  },
  {
    id: "pr-1b", kind: "milestone", source: "WORKMO", date: "2025-06-30T09:00:00+03:00",
    title: "KES 1 billion financed upfront",
    summary: "Cumulative visas, tickets, medicals and training paid for workers passes KES 1B, with on-schedule repayment holding at 94%.",
  },
  {
    id: "pr-capital-2024", kind: "press", source: "Capital FM", date: "2024-09-17T07:00:00+03:00",
    title: "WORKMO launches 24/7 SOS line for Kenyans working abroad",
    summary: "The 0700 112 911 line routes to a named agent, an emergency fund and consulate liaison — a first for a Kenyan recruiter.",
  },
  {
    id: "pr-techcabal-2023", kind: "press", source: "TechCabal", date: "2023-03-08T07:00:00+03:00",
    title: "Virtual accounts let Gulf workers repay straight from salary",
    summary: "WORKMO's partner-bank accounts give every placed worker a Kenyan account number for salary, savings and repayments.",
  },
  {
    id: "pr-pledge-2022", kind: "award", source: "Fair Recruitment Pledge", date: "2022-11-10T10:00:00+03:00",
    title: "Zero-fee-to-worker pledge signatory",
    summary: "WORKMO commits publicly that workers never pay recruitment fees beyond the contract they sign.",
  },
  {
    id: "pr-1000", kind: "milestone", source: "WORKMO", date: "2022-08-23T09:00:00+03:00",
    title: "1,000th worker placed",
    summary: "Eight months after the first 40 Gulf placements, WORKMO crosses 1,000 workers placed in Qatar, Saudi Arabia and the UAE.",
  },
];

const RECRUITER_PITCH =
  "Register jobseekers in your county and walk them through WORKMO. KES 500 per placed worker or KES 150/month per active abroad client, plus KES 50/month referrals.";

/** S7 — careers (ground recruiters + team roles). */
export const CAREERS: CareerRole[] = [
  {
    id: "car-gr-western", title: "Ground Recruiter — Western", team: "Recruitment", location: "Kakamega & Bungoma",
    type: "Commission", closes: "2027-01-31T17:00:00+03:00", recruiter: true, summary: RECRUITER_PITCH,
  },
  {
    id: "car-gr-nyanza", title: "Ground Recruiter — Nyanza", team: "Recruitment", location: "Kisumu & Siaya",
    type: "Commission", closes: "2027-01-31T17:00:00+03:00", recruiter: true, summary: RECRUITER_PITCH,
  },
  {
    id: "car-gr-rift", title: "Ground Recruiter — North Rift", team: "Recruitment", location: "Eldoret & Trans-Nzoia",
    type: "Commission", closes: "2027-01-31T17:00:00+03:00", recruiter: true, summary: RECRUITER_PITCH,
  },
  {
    id: "car-verification", title: "Verification Officer", team: "Verification", location: "Nairobi HQ",
    type: "Full-time", closes: "2026-12-18T17:00:00+03:00",
    summary: "Run KYC, employer-confirmation and legitimacy checks on applications in the verification queue.",
  },
  {
    id: "car-sos", title: "SOS Response Agent", team: "SOS Ops", location: "Nairobi HQ · 24/7 rota",
    type: "Shift-based", closes: "2026-12-15T17:00:00+03:00",
    summary: "Answer the 0700 112 911 line, open incidents and coordinate consulates, families and repatriation partners.",
  },
  {
    id: "car-finance", title: "Finance Analyst — Loans & Reconciliation", team: "Finance", location: "Nairobi HQ",
    type: "Full-time", closes: "2027-01-08T17:00:00+03:00",
    summary: "Reconcile M-Pesa, bank and virtual-account statements against the ledger; own repayment-performance reporting.",
  },
  {
    id: "car-wa-support", title: "WhatsApp Support Specialist (Swahili & Arabic)", team: "Support", location: "Mombasa hub",
    type: "Full-time", closes: "2026-12-22T17:00:00+03:00",
    summary: "Support Gulf-based workers on WhatsApp — repayments, documents and wellbeing check-ins in Swahili and Arabic.",
  },
  {
    id: "car-employer-rel", title: "Employer Relations Manager — Gulf", team: "Jobs", location: "Dubai, UAE (relocation supported)",
    type: "Full-time", closes: "2027-01-15T17:00:00+03:00",
    summary: "Grow and vet employer partners across the UAE, Qatar and Saudi Arabia; lead on-site accommodation inspections.",
  },
  {
    id: "car-trainer", title: "Pre-departure Training Facilitator", team: "Training", location: "Nairobi & Mombasa",
    type: "Contract", closes: "2026-12-30T17:00:00+03:00",
    summary: "Deliver the 2-week bootcamp: workplace safety, worker rights, money abroad and Arabic bio-data basics.",
  },
  {
    id: "car-frontend", title: "Frontend Engineer (React)", team: "Technology", location: "Nairobi · hybrid",
    type: "Full-time", closes: "2027-01-22T17:00:00+03:00",
    summary: "Build the four WORKMO dashboards with React, TanStack and Bootstrap — accessibility and low-bandwidth first.",
  },
  {
    id: "car-compliance", title: "Compliance Officer (DPA 2019)", team: "Compliance", location: "Nairobi HQ",
    type: "Full-time", closes: "2027-01-29T17:00:00+03:00",
    summary: "Own ODPC filings, consent logs, data-subject requests and the quarterly NEA and CBK compliance packs.",
  },
];

/* ------------------------- text exports (copy / download) ------------------------- */

export function entityText(e: LegalEntity): string {
  return [
    `${e.registeredName} (trading as ${e.tradingName})`,
    `Company no.: ${e.companyNo} · Incorporated ${fmtDate(e.incorporatedAt)}`,
    `KRA PIN: ${e.kraPin}`,
    `Registered office: ${e.registeredOffice}`,
    `Postal address: ${e.postalAddress}`,
  ].join("\n");
}

export function factSheetText(e: LegalEntity, licences: Licence[], residency: ResidencyItem[]): string {
  return [
    "WORKMO — COMPANY FACT SHEET",
    `Generated ${fmtDateTime(new Date().toISOString())}`,
    "",
    entityText(e),
    `Directors: ${e.directors.join(", ")}`,
    `Auditors: ${e.auditors}`,
    `Collections: ${e.bankers.map((b) => `${b.bank} Paybill ${b.paybill}`).join("; ")} — account: ${e.bankers[0]?.account ?? ""}`,
    "",
    "LICENCES & REGISTRATIONS",
    ...licences.map(
      (l) => `• ${l.regulator} (${l.short}) — ${l.title}: ${l.number}${l.validTo ? ` · valid to ${fmtDate(l.validTo)}` : ""} · ${l.status.toUpperCase()}`,
    ),
    "",
    "DATA RESIDENCY",
    ...residency.map((r) => `• ${r.label}: ${r.value}`),
    "",
    "Registry checks on this page are SIMULATED in Phase 1 — confirm directly with each regulator.",
  ].join("\n");
}

export function pressKitText(p: { entity: LegalEntity; facts: CompanyFact[]; offices: Office[]; press: PressItem[] }): string {
  return [
    "WORKMO — PRESS KIT",
    `Generated ${fmtDateTime(new Date().toISOString())}`,
    "",
    "BOILERPLATE",
    `${p.entity.registeredName} is Kenya's Work-Now-Pay-Later jobs & finance platform. WORKMO pays the upfront costs of a job — visa, passport, medical, air ticket, training — places workers with vetted employers in 38 countries, and is repaid from salary once the worker is earning.`,
    "",
    "KEY FACTS",
    `• 10,000+ workers placed · 38 countries · ${kesCompact(1_200_000_000)} financed upfront`,
    ...p.facts.map((f) => `• ${f.label}: ${f.value.toLocaleString("en-KE")}${f.suffix ?? ""}`),
    `• Recruiter commissions: ${kes(500)} per placement or ${kes(150)}/month recurring, plus ${kes(50)}/month referrals — paid by WORKMO`,
    "",
    "LEADERSHIP",
    ...LEADERS.map((l) => `• ${l.name} — ${l.role} (${l.base})`),
    "",
    "OFFICES",
    ...p.offices.map((o) => `• ${o.name}: ${o.address} · ${o.phone}`),
    "",
    "RECENT COVERAGE & MILESTONES",
    ...p.press.slice(0, 6).map((it) => `• ${fmtDate(it.date)} — ${it.source}: ${it.title}`),
    "",
    "MEDIA CONTACT",
    "press@workmo.co.ke · +254 20 765 4321 (Mon–Fri 08:00–17:30 EAT)",
  ].join("\n");
}
