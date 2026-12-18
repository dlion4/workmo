/* H-6 Contracts content — per-contract "how it works", coverage split maths,
   local first-month-cover steps, repayment models, eligibility checks, FAQ. */

import type { ContractInfo, ContractType, CoverageSide, LineItem } from "@/types";
import { SAMPLE_LINE_COSTS } from "@/data/contracts";
import { kes } from "@/data/format";

/** The 8 line items shown in the public matrix (spec S4). */
export const MATRIX_ITEMS: { item: LineItem; label: string; icon: string }[] = [
  { item: "passport", label: "Passport", icon: "bi-file-earmark-person" },
  { item: "medical", label: "Medical", icon: "bi-heart-pulse" },
  { item: "visa", label: "Visa", icon: "bi-stamp" },
  { item: "offer-letter", label: "Offer letter", icon: "bi-file-earmark-text" },
  { item: "air-ticket", label: "Air ticket", icon: "bi-airplane" },
  { item: "training", label: "Training", icon: "bi-mortarboard" },
  { item: "accommodation", label: "Accommodation", icon: "bi-house" },
  { item: "transport", label: "Transport", icon: "bi-truck" },
];

export const HOW_IT_WORKS: Record<ContractType, string[]> = {
  "total-cover": [
    "WORKMO pays visa, passport, medical, ticket, training, housing and processing",
    "You pay KES 0 before you fly",
    "Repay from salary once placed — 12 months by default",
  ],
  "half-half": [
    "WORKMO pays half of every secured-job cost",
    "You cover the other half upfront (M-Pesa or bank)",
    "Smaller loan, lower monthly repayments",
  ],
  customizable: [
    "Pick the items you'll pay yourself — e.g. passport + medical",
    "WORKMO covers everything you didn't pick",
    "Repayment sized to exactly what we financed",
  ],
  "user-covers-all": [
    "You pay every charge yourself",
    "WORKMO still verifies the employer and secures the job",
    "One-off facilitation fee — no loan, no interest",
  ],
  sponsored: [
    "A family member, NGO or employer pays your costs",
    "Apply with your sponsor's details — we verify them",
    "Any balance is repaid to WORKMO from salary",
  ],
  endowment: [
    "Fully free placement for qualified, vetted applicants",
    "Apply with a motivation letter — criteria review",
    "No fixed instalments: give back 10% of salary once earning",
  ],
  "local-first": [
    "WORKMO covers your first month's expenses",
    "Repay over 3 months from your salary",
    "For verified local jobs only",
  ],
};

export interface CoverageSplit {
  totalKes: number;
  workmoKes: number;
  workerKes: number;
  sponsorKes: number;
}

/** what each side pays on the sample Gulf placement. `workerItems` overrides
 *  coverage for Customizable (the items the worker chose to pay). */
export function computeSplit(c: ContractInfo, workerItems?: LineItem[]): CoverageSplit {
  let workmo = 0, worker = 0, sponsor = 0, total = 0;
  for (const { item, costKes } of SAMPLE_LINE_COSTS) {
    total += costKes;
    const side: CoverageSide = workerItems ? (workerItems.includes(item) ? "worker" : "workmo") : c.coverage[item];
    if (side === "workmo") workmo += costKes;
    else if (side === "worker") worker += costKes;
    else if (side === "sponsor") sponsor += costKes;
    else if (side === "split") { workmo += costKes / 2; worker += costKes / 2; }
  }
  return { totalKes: total, workmoKes: Math.round(workmo), workerKes: Math.round(worker), sponsorKes: sponsor };
}

export const LOCAL_STEPS = [
  { icon: "bi-search", title: "Apply", body: "Pick a verified local job — Nairobi, Mombasa, Thika, Eldoret, Naivasha." },
  { icon: "bi-person-vcard", title: "Submit details", body: "National ID, KRA PIN, next of kin, two referees and your offer letter." },
  { icon: "bi-shield-check", title: "We verify", body: "Employer confirmation, references and expense legitimacy — 2–4 working days." },
  { icon: "bi-check2-circle", title: "Approved", body: "First month covered (transport, deposit, meals); repay in 3 instalments." },
];

export const LOCAL_EXAMPLE = { coverKes: 24000, instalmentKes: 8400, months: 3, ratePct: 5 };

export interface RepaymentModel {
  id: "fixed-1y" | "fixed-2y" | "payg" | "lump";
  label: string;
  icon: string;
  summary: string;
  points: string[];
}

export const REPAYMENT_MODELS: RepaymentModel[] = [
  {
    id: "fixed-1y", label: "Fixed · 1 year", icon: "bi-calendar3",
    summary: "12 equal monthly instalments — clear the loan fastest.",
    points: ["Same amount every month", "Auto-collected from wallet or M-Pesa", "Lowest total interest"],
  },
  {
    id: "fixed-2y", label: "Fixed · 2 years", icon: "bi-calendar-range",
    summary: "24 smaller instalments — easier on a starting salary.",
    points: ["Half-size monthly payments", "Switch to 1 year any time", "Restructure if income changes"],
  },
  {
    id: "payg", label: "Pay-as-you-go", icon: "bi-percent",
    summary: "A fixed share of each salary — pays more in good months.",
    points: ["10% of every salary credited", "Nothing due if no salary that month", "Ideal for seasonal work"],
  },
  {
    id: "lump", label: "Lump sum", icon: "bi-lightning-charge",
    summary: "Clear everything at once and keep a 2% early-clear bonus.",
    points: ["Pay the full balance any time", "2% bonus credited to your wallet", "No penalty for early payment"],
  },
];

/** monthly instalment on a reducing balance (annual rate %). */
export function instalment(principal: number, annualRatePct: number, months: number): number {
  const r = annualRatePct / 100 / 12;
  if (r === 0) return principal / months;
  return (principal * r) / (1 - Math.pow(1 + r, -months));
}

export const ELIGIBILITY_CHECKS = [
  { icon: "bi-person-vcard", title: "Identity", body: "National ID or passport matched to IPRS; selfie check at sign-up.", applies: "All contracts" },
  { icon: "bi-people", title: "References", body: "Two referees called — a former employer and a community or church leader.", applies: "All contracts" },
  { icon: "bi-heart-pulse", title: "Health", body: "Medical fitness for the destination — booked at an approved clinic.", applies: "All abroad jobs" },
  { icon: "bi-clock-history", title: "Prior placements", body: "Earlier placements and any unpaid WORKMO balances or defaults.", applies: "Financed contracts" },
  { icon: "bi-building-check", title: "Sponsor legitimacy", body: "Sponsor ID, source-of-funds proof and a signed sponsor agreement.", applies: "Sponsored" },
  { icon: "bi-mortarboard", title: "Endowment criteria", body: "Motivation letter, county of origin, household income and an interview.", applies: "Endowment" },
];

export const FAQ = [
  { q: "When does repayment start?", a: "Only after your first salary lands. Abroad, the first instalment is due in month 2 of work; for Local First-Month-Cover, months 2–4. Nothing is due while you wait for a visa or a flight." },
  { q: "What if I'm not placed?", a: "You owe nothing for costs WORKMO paid. If the visa is refused or the employer withdraws, the financed amount is written off. Under Half-Half or Customizable, unused amounts you paid are refunded to M-Pesa within 14 days." },
  { q: "What if I lose the job abroad?", a: "Call the SOS line (0700 112 911). Repayments pause while your case is reviewed; we help with a transfer to another vetted employer or repatriation, and the balance is restructured — never handed to a collector." },
  { q: "Can I switch contracts?", a: "Yes — free, any time before your visa is filed. After filing, you can switch from Total Cover to Half-Half by paying the difference, which reduces your loan." },
  { q: "Is there interest?", a: "Total Cover 12%, Customizable 10%, Half-Half 8%, Sponsored 6%, Local First-Month-Cover 5% — reducing balance, shown in KES before you sign. Endowment has no interest; User-Covers-All is a one-off KES 15,000 fee." },
  { q: "Who holds my passport?", a: "You do. WORKMO keeps copies in your document vault — never the original — and our employer contracts forbid passport holding." },
  { q: "Can someone else pay part of my costs?", a: "Yes. Choose Sponsored if one person or organisation pays everything, or Customizable and pay your chosen items from any M-Pesa number." },
  { q: "What do recruiters earn from my contract?", a: "Ground recruiters are paid by WORKMO from its own revenue (KES 500 per placement). It is never added to your loan or deducted from your salary." },
];

export function comparisonText(contracts: ContractInfo[]): string {
  return [
    "WORKMO — CONTRACT COMPARISON",
    "Sample: Gulf placement, total upfront KES 246,000.",
    "",
    ...contracts.map((c) => {
      const s = computeSplit(c);
      const rate = c.ratePct ? `${c.ratePct}% interest` : c.feesKes ? `${kes(c.feesKes)} fee` : "no interest";
      return `• ${c.label} — WORKMO ${kes(s.workmoKes)} · you ${kes(s.workerKes)}${s.sponsorKes ? ` · sponsor ${kes(s.sponsorKes)}` : ""} · ${rate}. ${c.repaymentDefault}.`;
    }),
    "",
    "Repayment starts only after your first salary. Full terms shown before you sign.",
  ].join("\n");
}
