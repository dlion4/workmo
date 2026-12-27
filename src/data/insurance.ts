/* Protection Center (F-page · /finance/protection) — policies, claims, family
   cover and beneficiaries handled inside Workmo. Cover windows tie to the
   placement contract (15 Jan 2027 → contract end + 30-day grace). */

export type Policy = {
  id: string;
  name: string;
  sumAssuredKes: number;
  premiumKes: number;
  paidBy: string;
  validFrom: string;
  validTo: string;
  status: "active-from-departure" | "active" | "closed";
  points: string[];
};

export const POLICIES: Policy[] = [
  {
    id: "POL-INJ-00412",
    name: "Job injury cover",
    sumAssuredKes: 500_000,
    premiumKes: 3_600,
    paidBy: "Employer (Gulf Star Security)",
    validFrom: "15 Jan 2027",
    validTo: "14 Feb 2029 (incl. 30-day grace)",
    status: "active-from-departure",
    points: ["Workplace accidents & disability", "Emergency evacuation to Kenya", "Employer liability top-up per contract"],
  },
  {
    id: "POL-MED-00412",
    name: "Medical cover (Gulf)",
    sumAssuredKes: 300_000,
    premiumKes: 2_400,
    paidBy: "Split · employer 60% / worker 40%",
    validFrom: "15 Jan 2027",
    validTo: "14 Feb 2029 (incl. 30-day grace)",
    status: "active-from-departure",
    points: ["Inpatient & outpatient at panel clinics", "Quarantine & communicable disease", "24h bilingual claims line"],
  },
  {
    id: "POL-LIFE-00412",
    name: "Life & repatriation cover",
    sumAssuredKes: 600_000,
    premiumKes: 1_800,
    paidBy: "Worker (auto from wallet)",
    validFrom: "15 Jan 2027",
    validTo: "14 Feb 2029 (incl. 30-day grace)",
    status: "active-from-departure",
    points: ["Life benefit to registered beneficiaries", "Repatriation expenses", "Family receives payout within 10 working days"],
  },
];

export type Claim = {
  id: string;
  title: string;
  policyId: string;
  filedOn: string;
  incidentOn: string;
  amountKes: number;
  status: "under-review" | "approved" | "paid" | "rejected";
  steps: { label: string; at?: string; done: boolean }[];
  note?: string;
};

export const CLAIMS: Claim[] = [
  {
    id: "WM-CLM-2026-0114",
    title: "Medical exam reimbursement",
    policyId: "POL-MED-00412",
    filedOn: "12 Dec 2026",
    incidentOn: "28 Nov 2026",
    amountKes: 6_500,
    status: "under-review",
    steps: [
      { label: "Submitted", at: "12 Dec 2026 · 09:12 EAT", done: true },
      { label: "Under review", at: "12 Dec 2026 · 14:40 EAT", done: true },
      { label: "Approved", done: false },
      { label: "Paid out", done: false },
    ],
    note: "SLA: decision within 10 working days · payout to wallet.",
  },
  {
    id: "WM-CLM-2024-0117",
    title: "Berlin medical incident — repatriation support",
    policyId: "POL-INJ-000881",
    filedOn: "21 Nov 2024",
    incidentOn: "18 Nov 2024",
    amountKes: 84_000,
    status: "paid",
    steps: [
      { label: "Submitted", at: "21 Nov 2024", done: true },
      { label: "Under review", at: "22 Nov 2024", done: true },
      { label: "Approved", at: "25 Nov 2024", done: true },
      { label: "Paid out", at: "21 Nov 2024 · wallet", done: true },
    ],
  },
];

export const CLAIM_TYPES = [
  { id: "injury", label: "Workplace injury", icon: "bi-bandaid", covered: true, note: "Covered while on duty or in employer accommodation." },
  { id: "medical", label: "Medical treatment", icon: "bi-heart-pulse", covered: true, note: "Panel clinics direct-bill; others reimburse within 10 days." },
  { id: "luggage", label: "Lost luggage / documents", icon: "bi-luggage", covered: true, note: "Up to KES 25,000 per trip, receipt required." },
  { id: "salary", label: "Unpaid salary", icon: "bi-cash-stack", covered: false, note: "Not an insurance claim — open a grievance in Support instead." },
  { id: "trip-cancel", label: "Trip cancellation", icon: "bi-x-octagon", covered: false, note: "Handled under contract restructure, not insurance." },
];

export type DependentCover = {
  id: string;
  name: string;
  relation: string;
  plan: string;
  coverKes: number;
  premiumKes: number;
  status: "active" | "pending";
};

export const FAMILY_COVER: DependentCover[] = [
  { id: "FC-01", name: "Rose Kipkania", relation: "Mother", plan: "Family Guard · medical", coverKes: 100_000, premiumKes: 500, status: "active" },
  { id: "FC-02", name: "Dennis Kipkania", relation: "Brother", plan: "Family Guard · student", coverKes: 50_000, premiumKes: 300, status: "active" },
];

export const FAMILY_TIER = {
  name: "Family Guard · Tier 2",
  covers: "Medical emergencies, maternity (mother plan), accident for dependents",
  note: "Premiums auto-deduct monthly with your SOS contribution on the 1st.",
};

export type InsBeneficiary = {
  id: string;
  name: string;
  relation: string;
  sharePct: number;
  phone: string;
};

export const INSURANCE_BENEFICIARIES: InsBeneficiary[] = [
  { id: "IB-01", name: "Rose Kipkania", relation: "Mother", sharePct: 60, phone: "+254 722 000 654" },
  { id: "IB-02", name: "Dennis Kipkania", relation: "Brother", sharePct: 40, phone: "+254 733 000 981" },
];

export const PROTECTION_FAQ = [
  { q: "When does my cover start?", a: "All three policies activate on departure (15 Jan 2027) and run to contract end plus a 30-day grace period." },
  { q: "How fast are claims paid?", a: "A decision lands within 10 working days of complete documents; approved payouts go straight to your Workmo wallet." },
  { q: "Who receives a life benefit?", a: "Your registered beneficiaries, in the shares you set — edits require your wallet PIN and take effect immediately." },
  { q: "Is unpaid salary covered?", a: "No — salary disputes go to the grievance desk (Support), not insurance. Workmo escalates to the employer and embassy on your behalf." },
];
