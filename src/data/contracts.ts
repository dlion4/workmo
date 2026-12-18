import type { ContractInfo, LineItem } from "@/types";

/** The 5+ Work-Now-Pay-Later financing contracts (workmoMO.md §15). */
export const CONTRACTS: ContractInfo[] = [
  {
    type: "total-cover", label: "Total Cover", tagline: "WORKMO bears everything — you start with KES 0.",
    colorVar: "--contract-total-cover", icon: "bi-shield-fill-check",
    coverage: {
      passport: "workmo", medical: "workmo", visa: "workmo", "offer-letter": "workmo",
      "air-ticket": "workmo", training: "workmo", accommodation: "workmo", transport: "workmo",
      "processing-fee": "workmo",
    },
    ratePct: 12, repaymentDefault: "Fixed instalments over 12 months once earning",
    eligibility: "Standard KYC — national ID, phone, next of kin",
    bestFor: "First-time workers going abroad with no savings",
  },
  {
    type: "half-half", label: "Half-Half", tagline: "You and WORKMO split every upfront cost 50/50.",
    colorVar: "--contract-half-half", icon: "bi-pie-chart-fill",
    coverage: {
      passport: "split", medical: "split", visa: "split", "offer-letter": "split",
      "air-ticket": "split", training: "split", accommodation: "split", transport: "split",
      "processing-fee": "split",
    },
    ratePct: 8, repaymentDefault: "Fixed instalments over 9 months once earning",
    eligibility: "Standard KYC + proof of a small upfront contribution",
    bestFor: "Workers who can raise half the costs and want lower repayments",
  },
  {
    type: "customizable", label: "Customizable", tagline: "Pick the line items you cover — WORKMO finances the rest.",
    colorVar: "--contract-customizable", icon: "bi-sliders",
    coverage: {
      passport: "worker", medical: "workmo", visa: "workmo", "offer-letter": "workmo",
      "air-ticket": "workmo", training: "workmo", accommodation: "split", transport: "worker",
      "processing-fee": "split",
    },
    ratePct: 10, repaymentDefault: "Flexible — fixed, PAYG or lump-sum once earning",
    eligibility: "Standard KYC + item-by-item selection at application",
    bestFor: "Workers who can cover some items (e.g. passport) themselves",
  },
  {
    type: "user-covers-all", label: "User-Covers-All", tagline: "You pay all upfront costs; WORKMO still places and supports you.",
    colorVar: "--contract-user-covers", icon: "bi-person-fill-check",
    coverage: {
      passport: "worker", medical: "worker", visa: "worker", "offer-letter": "worker",
      "air-ticket": "worker", training: "worker", accommodation: "worker", transport: "worker",
      "processing-fee": "worker",
    },
    feesKes: 15000, repaymentDefault: "No loan — a one-off facilitation fee of KES 15,000",
    eligibility: "Standard KYC + ability to self-fund (verified at application)",
    bestFor: "Workers with savings who still want WORKMO's verified placement",
  },
  {
    type: "sponsored", label: "Sponsored", tagline: "A vetted third-party sponsor pays — you repay WORKMO later.",
    colorVar: "--contract-sponsored", icon: "bi-people-fill",
    coverage: {
      passport: "sponsor", medical: "sponsor", visa: "sponsor", "offer-letter": "sponsor",
      "air-ticket": "sponsor", training: "sponsor", accommodation: "sponsor", transport: "sponsor",
      "processing-fee": "sponsor",
    },
    ratePct: 6, repaymentDefault: "Fixed instalments over 12 months once earning",
    eligibility: "Sponsor legitimacy verification (agreement, ID, funds proof)",
    bestFor: "Workers with a family member or employer abroad who can sponsor",
  },
  {
    type: "endowment", label: "Workmo Endowment", tagline: "Free financing — apply and qualify on merit.",
    colorVar: "--contract-endowment", icon: "bi-mortarboard-fill",
    coverage: {
      passport: "workmo", medical: "workmo", visa: "workmo", "offer-letter": "workmo",
      "air-ticket": "workmo", training: "workmo", accommodation: "workmo", transport: "workmo",
      "processing-fee": "workmo",
    },
    repaymentDefault: "Pay-as-you-go (10% of salary) once earning — no fixed instalments",
    eligibility: "Motivation letter + criteria review (county, sector, references)",
    bestFor: "High-potential workers from underserved counties",
  },
  {
    type: "local-first", label: "Local First-Month-Cover", tagline: "For Kenyan jobs: WORKMO covers your first month, repay over 3 months.",
    colorVar: "--contract-local-first", icon: "bi-geo-alt-fill",
    coverage: {
      passport: "none", medical: "workmo", visa: "none", "offer-letter": "workmo",
      "air-ticket": "none", training: "workmo", accommodation: "worker", transport: "workmo",
      "processing-fee": "workmo",
    },
    ratePct: 5, repaymentDefault: "3 equal monthly instalments starting month 2",
    eligibility: "Comprehensive details + legitimacy factors (references, employer confirmation)",
    bestFor: "Local jobs in Nairobi, Mombasa, Naivasha, Eldoret…",
  },
];

/** H-1 teaser shows the 6 go-abroad contract chips (local-first appears on /jobs local). */
export const TEASER_CONTRACTS: ContractInfo[] = CONTRACTS.filter((c) => c.type !== "local-first");

export function contractByType(type: ContractInfo["type"]): ContractInfo | undefined {
  return CONTRACTS.find((c) => c.type === type);
}

/** Sample upfront line-item costs for a Gulf placement — drives the coverage preview modal. */
export const SAMPLE_LINE_COSTS: { item: LineItem; label: string; costKes: number }[] = [
  { item: "passport", label: "Passport (new / renewal)", costKes: 12500 },
  { item: "medical", label: "Medical fitness test", costKes: 8500 },
  { item: "visa", label: "Visa & embassy fees", costKes: 45000 },
  { item: "offer-letter", label: "Offer-letter processing", costKes: 15000 },
  { item: "air-ticket", label: "Air ticket (NBO → DOH)", costKes: 85000 },
  { item: "training", label: "Pre-departure training", costKes: 25000 },
  { item: "accommodation", label: "Accommodation (first month)", costKes: 30000 },
  { item: "transport", label: "Airport pickup & transport", costKes: 5000 },
  { item: "processing-fee", label: "WORKMO processing fee", costKes: 20000 },
];

export const LINE_ITEM_LABEL: Record<LineItem, string> = {
  passport: "Passport", medical: "Medical", visa: "Visa", "offer-letter": "Offer letter",
  "air-ticket": "Air ticket", training: "Training", accommodation: "Accommodation",
  transport: "Transport", "processing-fee": "Processing fee",
};
