import type { AboutModel, Leader, LandingStat, TimelineMilestone, ValueCard } from "@/types";

/* H-2 About Us content — the WORKMO story, model, impact, leadership, values. */

/** S2 — origin story timeline (Nairobi → 38 countries). */
export const TIMELINE: TimelineMilestone[] = [
  {
    id: "wm-2021-founding", date: "Mar 2021", year: "2021",
    title: "Founded in Nairobi",
    body: "WORKMO Ltd registers at Kimathi Way, Nairobi — three people, one question: why do upfront visa and ticket costs stop thousands of qualified Kenyans from taking real jobs?",
    chip: { label: "Nairobi · HQ", cls: "wm-chip--info" },
  },
  {
    id: "wm-2021-first-gulf", date: "Dec 2021", year: "2021",
    title: "First Gulf placements",
    body: "The first 40 housekeeping and security workers fly to Doha and Riyadh with WORKMO covering every upfront cost — the first repayment lands the month their first salary does.",
    chip: { label: "Gulf · 40 placed", cls: "wm-chip--region-gulf" },
  },
  {
    id: "wm-2022-contracts", date: "Jun 2022", year: "2022",
    title: "The contracts product",
    body: "Total Cover and Half-Half launch, followed by Customizable and Sponsored — workers now see exactly what is covered, line by line, before they commit a single shilling.",
    chip: { label: "4 contracts live", cls: "wm-chip--contract-half-half" },
  },
  {
    id: "wm-2023-virtual", date: "Feb 2023", year: "2023",
    title: "Wallet + virtual accounts",
    body: "A partner bank issues a virtual Kenyan account to every placed worker. Salaries and M-Pesa repayments flow through one wallet with one double-entry ledger behind it.",
    chip: { label: "Virtual accounts", cls: "wm-chip--ok" },
  },
  {
    id: "wm-2024-sos", date: "Sep 2024", year: "2024",
    title: "SOS fund goes live",
    body: "The 24/7 SOS line (0700 112 911) and the emergency repatriation fund launch. First incident: a Doha worker's medical emergency — repatriation coordinated in 61 hours.",
    chip: { label: "SOS · 24/7", cls: "wm-chip--sos" },
  },
  {
    id: "wm-2026-38", date: "Jan 2026", year: "2026",
    title: "38 countries and growing",
    body: "Placements now span the Gulf, Europe, the UK, USA, Japan, Canada and local Kenya — with the Endowment and Local First-Month-Cover contracts widening access.",
    chip: { label: "38 countries", cls: "wm-chip--contract-total-cover" },
  },
];

/** S3 — Work-Now-Pay-Later model, explained for families. */
export const MODEL: AboutModel = {
  columns: [
    {
      id: "covers", icon: "bi-shield-fill-check", title: "What WORKMO covers",
      body: "The upfront costs that usually block a job — paid before you fly, not after.",
      items: [
        "Visa & embassy fees",
        "Passport (new or renewal)",
        "Medical fitness & Gulf medical",
        "Air ticket (negotiated fares)",
        "Pre-departure training",
        "Accommodation (first month)",
        "Processing & document fees",
      ],
    },
    {
      id: "repays", icon: "bi-cash-stack", title: "What the worker repays",
      body: "Only what was financed — never the full job cost — on a model you choose.",
      items: [
        "Fixed instalments (9–24 months)",
        "Pay-as-you-go (10% of salary)",
        "Lump sum with early-clear bonus",
        "Interest from 5% on Endowment",
        "One-off fee on User-Covers-All",
        "Local jobs: repay over 3 months",
      ],
    },
    {
      id: "when", icon: "bi-hourglass-split", title: "When repayment starts",
      body: "Never before you're earning. The clock starts on your first salary, not on your application.",
      items: [
        "Abroad: first instalment in month 2",
        "Local: first month covered, then months 2–4",
        "Grace until placement is confirmed",
        "Auto-collected from wallet / M-Pesa / virtual account",
        "Repayment pauses if work is suspended (SOS reviewed)",
        "Clear your loan early — no penalties",
      ],
    },
  ],
  sampleFinancedKes: 246000,
  sampleInstalmentKes: 8500,
  sampleMonths: 12,
};

/** S4 — impact numbers (count-up). */
export const IMPACT: LandingStat[] = [
  {
    id: "imp-placed", label: "Workers placed", value: 10000, suffix: "+", icon: "bi-people-fill",
    blurb: "Gulf, Europe, UK, USA, Japan, Canada and Kenya since 2021.",
  },
  {
    id: "imp-countries", label: "Countries", value: 38, icon: "bi-globe2",
    blurb: "With 40+ verified employer partners and counting.",
  },
  {
    id: "imp-financed", label: "Financed upfront", value: 1.2, prefix: "KES ", suffix: "B", decimals: 1, icon: "bi-cash-coin",
    blurb: "Paid to visas, passports, medicals, tickets and training.",
  },
  {
    id: "imp-repaying", label: "Repaying on track", value: 2400, icon: "bi-graph-up-arrow",
    blurb: "Current loan book performing — 94% on-schedule.",
  },
  {
    id: "imp-sos", label: "SOS interventions", value: 137, icon: "bi-telephone-inbound",
    blurb: "Medical, safety and repatriation cases handled 24/7.",
  },
];

/** S5 — leadership. */
export const LEADERS: Leader[] = [
  {
    id: "ldr-ceo", name: "Wanjiku Kamau", role: "Chief Executive Officer", initials: "WK", base: "Nairobi County",
    bio: "15 years in international recruitment — ran Gulf placement desks before founding WORKMO to fix the upfront-cost barrier.",
    chip: "Strategy · Employer partnerships",
  },
  {
    id: "ldr-finance", name: "Musa Abdi", role: "Head of Finance", initials: "MA", base: "Mombasa County",
    bio: "Former Equity Bank payments lead; built the M-Pesa Daraja, bank EFT and virtual-account rails behind every repayment.",
    chip: "Ledger · Disbursements · Reconciliation",
  },
  {
    id: "ldr-verify", name: "Grace Njeri", role: "Head of Verification", initials: "GN", base: "Nakuru County",
    bio: "Ex-Kenya Police background investigations; leads employer vetting, KYC and the application verification queue.",
    chip: "KYC · Employer vetting · Compliance",
  },
  {
    id: "ldr-sos", name: "David Mwangi", role: "SOS & Safety Lead", initials: "DM", base: "Eldoret · Trans-Nzoia",
    bio: "Former consular logistics coordinator; commands the 24/7 SOS bus, repatriation partnerships and the emergency fund.",
    chip: "SOS dispatch · Repatriation · Consulate liaison",
  },
  {
    id: "ldr-tech", name: "Aisha Noor", role: "Head of Technology", initials: "AN", base: "Nairobi County",
    bio: "Led payments engineering at a Nairobi fintech for six years; owns the four dashboards, the ledger and Phase-2 integrations.",
    chip: "Platforms · Integrations · Data",
  },
];

/** S6 — values. */
export const VALUES: ValueCard[] = [
  {
    id: "val-dignity", icon: "bi-heart", title: "Dignity",
    body: "Workers are clients, not commodities. Every contract is shown in full before money moves, every fee is named, and every promise is in the signed terms.",
    points: ["No hidden charges — ever", "Plain-language contracts + e-sign", "Workers keep their passports"],
  },
  {
    id: "val-safety", icon: "bi-shield-check", title: "Safety",
    body: "We vet employers before placements, monitor every worker abroad, and the SOS line is answered 24/7 by a named agent — not a queue.",
    points: ["Employer licensing + on-site checks", "24/7 SOS · 0700 112 911", "Emergency repatriation fund"],
  },
  {
    id: "val-affordability", icon: "bi-wallet", title: "Affordability",
    body: "Upfront cost is the barrier, so we remove it. Repayment starts only when you earn, and it always fits within your salary — or we restructure it.",
    points: ["KES 0 upfront on Total Cover & Endowment", "Repay over 3–24 months, your choice", "Restructure if income changes"],
  },
];
