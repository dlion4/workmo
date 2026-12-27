export type AdvanceProductKey = "salary" | "quick-1m" | "short-3m" | "emergency";

export type AdvanceStatus = "applied" | "approved" | "disbursed" | "repaying" | "settled" | "overdue" | "cancelled";

export type AdvanceChannel =
  | "Virtual Account ••4190"
  | "M-Pesa ••••78"
  | "Equity Bank ••••4412"
  | "KCB Bank ••••9071"
  | "Workmo Wallet";

export type AdvanceProduct = {
  key: AdvanceProductKey;
  name: string;
  tagline: string;
  icon: string;
  tone: string;
  minKes: number;
  maxKes: number;
  termOptionsMonths: number[];
  termLabel: string;
  monthlyRatePct: number;
  flatFeePct: number;
  speedLabel: string;
  repayRule: string;
  collateral: string;
  eligibleMaxKes: number;
  popular?: boolean;
  example: { amountKes: number; termMonths: number };
};

export type AdvanceScheduleRow = {
  period: number;
  dueDate: string;
  principalKes: number;
  feeInterestKes: number;
  totalKes: number;
  status: "paid" | "due" | "overdue" | "scheduled";
};

export type AdvanceRepaymentRow = {
  id: string;
  at: string;
  amountKes: number;
  channel: string;
  ref: string;
  balanceAfterKes: number;
  status: "confirmed" | "simulated";
};

export type AdvanceAuditItem = {
  id: string;
  at: string;
  actor: string;
  action: string;
  ref: string;
  detail: string;
};

export type AdvanceRecord = {
  id: string;
  ref: string;
  ledgerRef: string;
  memberId: string;
  productKey: AdvanceProductKey;
  product: string;
  amountKes: number;
  feeKes: number;
  interestKes: number;
  totalRepayableKes: number;
  termMonths: number;
  termLabel: string;
  instalmentKes: number;
  appliedAt: string;
  disbursedAt: string | null;
  nextDue: string;
  balanceKes: number;
  repaidKes: number;
  status: AdvanceStatus;
  channel: AdvanceChannel;
  purpose: string;
  autoDeduct: boolean;
  daysOverdue?: number;
  schedule: AdvanceScheduleRow[];
  repayments: AdvanceRepaymentRow[];
  audit: { at: string; actor: string; text: string }[];
};

export type EligibilityFactor = {
  key: string;
  label: string;
  metric: string;
  score: number;
  maxScore: number;
  weightLabel: string;
  impactKes: number;
  tone: string;
  note: string;
};

export type EligibilityProfile = {
  memberId: string;
  memberName: string;
  netSalaryKes: number;
  normalLoanRepayKes: number;
  walletBalanceKes: number;
  virtualBalanceKes: number;
  sosFundBalanceKes: number;
  score: number;
  tier: string;
  grossCeilingKes: number;
  maxActiveFunded: number;
  coolingPeriodDays: number;
  graceDays: number;
  maxDtiPct: number;
  lastDefaultDaysAgo: number | null;
  factors: EligibilityFactor[];
};

export type AutoDeductConfig = {
  enabled: boolean;
  primaryRail: AdvanceChannel;
  fallbackRail: AdvanceChannel;
  reminderHoursBefore: number;
  sweepOnPayday: boolean;
  paydayLabel: string;
  lastRunAt: string;
  lastRunStatus: "success" | "paused" | "pending";
};

export type GuardrailRule = {
  id: string;
  icon: string;
  title: string;
  limit: string;
  status: "ok" | "watch" | "locked";
  detail: string;
};

export type LimitBoostItem = {
  id: string;
  title: string;
  gainKes: number;
  done: boolean;
  href: string;
  cta: string;
};

export const advanceStatusMeta: Record<AdvanceStatus, { label: string; tone: string; step: number }> = {
  applied: { label: "Under review", tone: "--app-applied", step: 1 },
  approved: { label: "Approved", tone: "--app-approved", step: 2 },
  disbursed: { label: "Disbursed", tone: "--brand-purple", step: 3 },
  repaying: { label: "Repaying", tone: "--app-repaying", step: 4 },
  settled: { label: "Settled", tone: "--app-completed", step: 5 },
  overdue: { label: "Overdue", tone: "--brand-danger", step: 4 },
  cancelled: { label: "Cancelled", tone: "--app-frozen", step: 0 },
};

export const advanceChannels: { value: AdvanceChannel; eta: string; feeNote: string; icon: string }[] = [
  { value: "Virtual Account ••4190", eta: "Instant", feeNote: "KES 0 transfer fee", icon: "bi-bank" },
  { value: "M-Pesa ••••78", eta: "< 60 sec", feeNote: "Standard B2C tariff", icon: "bi-phone" },
  { value: "Workmo Wallet", eta: "Instant", feeNote: "KES 0 internal", icon: "bi-wallet2" },
  { value: "Equity Bank ••••4412", eta: "2–4 hrs EFT", feeNote: "KES 0 from WORKMO", icon: "bi-building" },
];

export const advancePurposes = [
  "Household rent & utilities",
  "School fees (term deposit)",
  "Family medical expense",
  "Work tools / uniform",
  "Travel / transit support",
  "Emergency upkeep abroad",
  "Other personal expense",
];

export const advanceProducts: AdvanceProduct[] = [
  {
    key: "salary",
    name: "Salary Advance",
    tagline: "Bridge to payday · ≤ 30 days",
    icon: "bi-calendar-check",
    tone: "--brand-purple",
    minKes: 2000,
    maxKes: 150000,
    termOptionsMonths: [1],
    termLabel: "≤ 30 days",
    monthlyRatePct: 0,
    flatFeePct: 2.0,
    speedLabel: "Instant",
    repayRule: "Single sweep on payday (28th)",
    collateral: "Verified payroll redirect",
    eligibleMaxKes: 110000,
    example: { amountKes: 50000, termMonths: 1 },
  },
  {
    key: "quick-1m",
    name: "1-Month Quick Loan",
    tagline: "Fast 30-day cash · KES 5k–100k",
    icon: "bi-lightning-charge-fill",
    tone: "--brand-primary",
    minKes: 5000,
    maxKes: 100000,
    termOptionsMonths: [1],
    termLabel: "1 month",
    monthlyRatePct: 2.5,
    flatFeePct: 1.5,
    speedLabel: "< 5 min",
    repayRule: "1 lump repayment in 30 days",
    collateral: "Repayment history + salary",
    eligibleMaxKes: 100000,
    popular: true,
    example: { amountKes: 50000, termMonths: 1 },
  },
  {
    key: "short-3m",
    name: "3-Month Short Loan",
    tagline: "Spread over 3 months · KES 10k–200k",
    icon: "bi-layers",
    tone: "--brand-accent",
    minKes: 10000,
    maxKes: 200000,
    termOptionsMonths: [2, 3],
    termLabel: "2–3 months",
    monthlyRatePct: 2.2,
    flatFeePct: 2.0,
    speedLabel: "Same day",
    repayRule: "Equal monthly instalments",
    collateral: "Salary + clean track record",
    eligibleMaxKes: 110000,
    example: { amountKes: 75000, termMonths: 3 },
  },
  {
    key: "emergency",
    name: "Emergency Advance",
    tagline: "Fast-track against wallet & SOS",
    icon: "bi-heart-pulse",
    tone: "--brand-sos",
    minKes: 2000,
    maxKes: 60000,
    termOptionsMonths: [1, 2],
    termLabel: "1–2 months · 24h",
    monthlyRatePct: 0.75,
    flatFeePct: 1.0,
    speedLabel: "Priority 24/7",
    repayRule: "Grace-protected in crisis",
    collateral: "Wallet + SOS fund (KES 84,600)",
    eligibleMaxKes: 60000,
    example: { amountKes: 25000, termMonths: 2 },
  },
];

export const eligibilityProfile: EligibilityProfile = {
  memberId: "WM-2024-0081",
  memberName: "Oscar Kipkania",
  netSalaryKes: 150000,
  normalLoanRepayKes: 20000,
  walletBalanceKes: 18450,
  virtualBalanceKes: 32700,
  sosFundBalanceKes: 84600,
  score: 86,
  tier: "Tier A · Strong",
  grossCeilingKes: 150000,
  maxActiveFunded: 4,
  coolingPeriodDays: 30,
  graceDays: 5,
  maxDtiPct: 45,
  lastDefaultDaysAgo: null,
  factors: [
    { key: "salary", label: "Net monthly salary", metric: "KES 150,000/mo", score: 34, maxScore: 35, weightLabel: "35%", impactKes: 90000, tone: "--brand-primary", note: "Verified payroll from Al Noor Facilities + Mombasa Port." },
    { key: "history", label: "Repayment history", metric: "7 settled · 0 defaults", score: 26, maxScore: 30, weightLabel: "30%", impactKes: 35000, tone: "--brand-secondary", note: "1 minor grace-window item lowers score by 4 pts." },
    { key: "obligations", label: "Existing obligations", metric: "KES 20,000/mo (13.3%)", score: 15, maxScore: 20, weightLabel: "20%", impactKes: -15000, tone: "--brand-warning", note: "Normal financing deduction leaves healthy headroom." },
    { key: "wallet", label: "Wallet & SOS reserves", metric: "KES 135,750 combined", score: 11, maxScore: 15, weightLabel: "15%", impactKes: 40000, tone: "--brand-purple", note: "Wallet, virtual account, and SOS fund bolster limit." },
  ],
};

export const autoDeductSeed: AutoDeductConfig = {
  enabled: true,
  primaryRail: "Virtual Account ••4190",
  fallbackRail: "M-Pesa ••••78",
  reminderHoursBefore: 48,
  sweepOnPayday: true,
  paydayLabel: "28th monthly · 07:00 EAT",
  lastRunAt: "28 Jan 2025 · 07:05 EAT",
  lastRunStatus: "success",
};

export const guardrailRules: GuardrailRule[] = [
  { id: "gr-01", icon: "bi-stack", title: "Max active funded advances", limit: "4 concurrent", status: "ok", detail: "Prevents stacking beyond safe monthly payback." },
  { id: "gr-02", icon: "bi-pie-chart", title: "Debt-to-income ceiling", limit: "≤ 45% of net pay", status: "ok", detail: "Includes normal deployment loan + advance instalments." },
  { id: "gr-03", icon: "bi-hourglass-split", title: "Post-default cooling period", limit: "30 days locked", status: "ok", detail: "Zero defaults on record — account eligible today." },
  { id: "gr-04", icon: "bi-calendar-heart", title: "Grace period before penalty", limit: "5 calendar days", status: "watch", detail: "WM-ADV-2025-0431 is day 2 of 5 grace (KES 0 fee)." },
  { id: "gr-05", icon: "bi-shield-lock", title: "SOS collateral floor", limit: "≤ 70% of SOS fund", status: "locked", detail: "Keeps emergency repatriation balance protected." },
  { id: "gr-06", icon: "bi-key", title: "Security & approval gate", limit: "Wallet PIN + 2FA", status: "locked", detail: "Mandatory for every draw, repay, and restructure." },
];

export const limitBoostItems: LimitBoostItem[] = [
  { id: "lb-01", title: "Clear grace-period balance on WM-ADV-2025-0431", gainKes: 12000, done: false, href: "#s6-repay", cta: "Repay KES 4,240" },
  { id: "lb-02", title: "Route 100% salary to Virtual Account ••4190", gainKes: 18000, done: true, href: "/finance/account", cta: "Verified" },
  { id: "lb-03", title: "Keep KES 25,000+ wallet savings for 60 days", gainKes: 15000, done: false, href: "/finance/wallet", cta: "Open wallet" },
  { id: "lb-04", title: "Confirm auto-deduct with M-Pesa fallback", gainKes: 10000, done: true, href: "#s7-autodeduct", cta: "Active" },
];

export const utilizationChart = [
  { month: "Sep", borrowedKes: 20000, repaidKes: 20400 },
  { month: "Oct", borrowedKes: 35000, repaidKes: 18200 },
  { month: "Nov", borrowedKes: 15000, repaidKes: 33200 },
  { month: "Dec", borrowedKes: 40000, repaidKes: 22000 },
  { month: "Jan", borrowedKes: 42000, repaidKes: 36700 },
  { month: "Feb", borrowedKes: 25000, repaidKes: 10700 },
];

export type AdvanceQuote = {
  amountKes: number;
  feeKes: number;
  interestKes: number;
  totalRepayableKes: number;
  termMonths: number;
  instalmentKes: number;
  firstDueDate: string;
  aprApproxPct: number;
  schedule: AdvanceScheduleRow[];
};

const MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function formatDueOffset(monthsAhead: number, baseIso = "2025-02-02"): string {
  const d = new Date(`${baseIso}T07:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() + monthsAhead);
  d.setUTCDate(Math.min(28, d.getUTCDate()));
  return `${String(d.getUTCDate()).padStart(2, "0")} ${MONTHS_SHORT[d.getUTCMonth()]} ${d.getUTCFullYear()} · 07:00 EAT`;
}

/** Deterministic cost & amortisation calculator shared by UI and API routes. */
export function computeAdvanceQuote(
  product: AdvanceProduct,
  amountKes: number,
  termMonths: number,
  baseIso = "2025-02-02",
): AdvanceQuote {
  const cleanAmount = Math.max(0, Math.round(amountKes));
  const cleanTerm = Math.max(1, Math.min(3, Math.round(termMonths)));
  const feeKes = Math.round((cleanAmount * product.flatFeePct) / 100);
  // Reducing-balance monthly interest approximation
  const interestKes = Math.round(cleanAmount * (product.monthlyRatePct / 100) * ((cleanTerm + 1) / 2));
  const totalRepayableKes = cleanAmount + feeKes + interestKes;
  const instalmentKes = Math.ceil(totalRepayableKes / cleanTerm);
  const aprApproxPct = Math.round((product.monthlyRatePct * 12 + (product.flatFeePct * 12) / cleanTerm) * 10) / 10;

  let remPrincipal = cleanAmount;
  let remCharges = feeKes + interestKes;
  const schedule: AdvanceScheduleRow[] = Array.from({ length: cleanTerm }, (_, idx) => {
    const isLast = idx === cleanTerm - 1;
    const principalPart = isLast ? remPrincipal : Math.round(cleanAmount / cleanTerm);
    const chargesPart = isLast ? remCharges : Math.round((feeKes + interestKes) / cleanTerm);
    remPrincipal -= principalPart;
    remCharges -= chargesPart;
    return {
      period: idx + 1,
      dueDate: formatDueOffset(idx + 1, baseIso),
      principalKes: principalPart,
      feeInterestKes: chargesPart,
      totalKes: principalPart + chargesPart,
      status: idx === 0 ? "due" : "scheduled",
    };
  });

  return {
    amountKes: cleanAmount,
    feeKes,
    interestKes,
    totalRepayableKes,
    termMonths: cleanTerm,
    instalmentKes,
    firstDueDate: schedule[0]?.dueDate ?? formatDueOffset(1, baseIso),
    aprApproxPct,
    schedule,
  };
}

export const advanceRecordsSeed: AdvanceRecord[] = [
  {
    id: "adv-01",
    ref: "WM-ADV-2025-0518",
    ledgerRef: "LDG-2025-9910",
    memberId: "WM-2024-0081",
    productKey: "salary",
    product: "Salary Advance",
    amountKes: 25000,
    feeKes: 500,
    interestKes: 0,
    totalRepayableKes: 25500,
    termMonths: 1,
    termLabel: "≤ 30 days",
    instalmentKes: 25500,
    appliedAt: "02 Feb 2025 · 11:15 EAT",
    disbursedAt: null,
    nextDue: "28 Feb 2025 · 07:00 EAT",
    balanceKes: 25500,
    repaidKes: 0,
    status: "applied",
    channel: "Virtual Account ••4190",
    purpose: "School fees (term deposit) — Bungoma",
    autoDeduct: true,
    schedule: [{ period: 1, dueDate: "28 Feb 2025 · 07:00 EAT", principalKes: 25000, feeInterestKes: 500, totalKes: 25500, status: "scheduled" }],
    repayments: [],
    audit: [{ at: "02 Feb 2025 · 11:15 EAT", actor: "Oscar Kipkania", text: "Application submitted via Finance F-5 (PIN + 2FA verified)." }],
  },
  {
    id: "adv-02",
    ref: "WM-ADV-2025-0504",
    ledgerRef: "LDG-2025-9842",
    memberId: "WM-2024-0081",
    productKey: "emergency",
    product: "Emergency Advance",
    amountKes: 15000,
    feeKes: 150,
    interestKes: 113,
    totalRepayableKes: 15263,
    termMonths: 1,
    termLabel: "1 month",
    instalmentKes: 15263,
    appliedAt: "01 Feb 2025 · 18:02 EAT",
    disbursedAt: null,
    nextDue: "01 Mar 2025 · 07:00 EAT",
    balanceKes: 15263,
    repaidKes: 0,
    status: "approved",
    channel: "M-Pesa ••••78",
    purpose: "Family medical expense — Kakamega",
    autoDeduct: true,
    schedule: [{ period: 1, dueDate: "01 Mar 2025 · 07:00 EAT", principalKes: 15000, feeInterestKes: 263, totalKes: 15263, status: "scheduled" }],
    repayments: [],
    audit: [
      { at: "01 Feb 2025 · 18:02 EAT", actor: "Oscar Kipkania", text: "Emergency advance requested against SOS fund reserve." },
      { at: "01 Feb 2025 · 18:19 EAT", actor: "Mercy Wanjiru · Credit", text: "Approved fast-track (17 min SLA). Ready to disburse." },
    ],
  },
  {
    id: "adv-03",
    ref: "WM-ADV-2025-0489",
    ledgerRef: "LDG-2025-9714",
    memberId: "WM-2024-0081",
    productKey: "quick-1m",
    product: "1-Month Quick Loan",
    amountKes: 20000,
    feeKes: 300,
    interestKes: 500,
    totalRepayableKes: 20800,
    termMonths: 1,
    termLabel: "1 month",
    instalmentKes: 20800,
    appliedAt: "24 Jan 2025 · 09:30 EAT",
    disbursedAt: "24 Jan 2025 · 09:36 EAT",
    nextDue: "24 Feb 2025 · 07:00 EAT",
    balanceKes: 20800,
    repaidKes: 0,
    status: "disbursed",
    channel: "Virtual Account ••4190",
    purpose: "Travel / transit support — JKIA",
    autoDeduct: true,
    schedule: [{ period: 1, dueDate: "24 Feb 2025 · 07:00 EAT", principalKes: 20000, feeInterestKes: 800, totalKes: 20800, status: "due" }],
    repayments: [],
    audit: [
      { at: "24 Jan 2025 · 09:30 EAT", actor: "Oscar Kipkania", text: "Submitted 1-Month Quick Loan application." },
      { at: "24 Jan 2025 · 09:33 EAT", actor: "Scoring Engine", text: "Auto-approved · Score 86/100 · Tier A." },
      { at: "24 Jan 2025 · 09:36 EAT", actor: "Treasury", text: "KES 20,000 credited to Virtual Account ••4190." },
    ],
  },
  {
    id: "adv-04",
    ref: "WM-ADV-2025-0462",
    ledgerRef: "LDG-2025-9508",
    memberId: "WM-2024-0081",
    productKey: "short-3m",
    product: "3-Month Short Loan",
    amountKes: 30000,
    feeKes: 600,
    interestKes: 1320,
    totalRepayableKes: 31920,
    termMonths: 3,
    termLabel: "3 months",
    instalmentKes: 10640,
    appliedAt: "28 Dec 2024 · 14:10 EAT",
    disbursedAt: "28 Dec 2024 · 14:25 EAT",
    nextDue: "28 Feb 2025 · 07:00 EAT",
    balanceKes: 21280,
    repaidKes: 10640,
    status: "repaying",
    channel: "Equity Bank ••••4412",
    purpose: "Household rent & utilities — Nairobi",
    autoDeduct: true,
    schedule: [
      { period: 1, dueDate: "28 Jan 2025 · 07:00 EAT", principalKes: 10000, feeInterestKes: 640, totalKes: 10640, status: "paid" },
      { period: 2, dueDate: "28 Feb 2025 · 07:00 EAT", principalKes: 10000, feeInterestKes: 640, totalKes: 10640, status: "due" },
      { period: 3, dueDate: "28 Mar 2025 · 07:00 EAT", principalKes: 10000, feeInterestKes: 640, totalKes: 10640, status: "scheduled" },
    ],
    repayments: [{ id: "rp-01", at: "28 Jan 2025 · 07:05 EAT", amountKes: 10640, channel: "Virtual Account ••4190", ref: "WM-TXN-2025-0912", balanceAfterKes: 21280, status: "confirmed" }],
    audit: [
      { at: "28 Dec 2024 · 14:10 EAT", actor: "Oscar Kipkania", text: "Applied for 3-Month Short Loan (KES 30,000)." },
      { at: "28 Dec 2024 · 14:25 EAT", actor: "Treasury", text: "Disbursed via Equity Bank EFT ••••4412." },
      { at: "28 Jan 2025 · 07:05 EAT", actor: "Auto-deduct", text: "Instalment 1/3 (KES 10,640) collected on schedule." },
    ],
  },
  {
    id: "adv-05",
    ref: "WM-ADV-2025-0431",
    ledgerRef: "LDG-2025-9311",
    memberId: "WM-2024-0081",
    productKey: "salary",
    product: "Salary Advance",
    amountKes: 12000,
    feeKes: 240,
    interestKes: 0,
    totalRepayableKes: 12240,
    termMonths: 1,
    termLabel: "≤ 30 days",
    instalmentKes: 12240,
    appliedAt: "02 Jan 2025 · 08:20 EAT",
    disbursedAt: "02 Jan 2025 · 08:22 EAT",
    nextDue: "31 Jan 2025 · 07:00 EAT",
    balanceKes: 4240,
    repaidKes: 8000,
    status: "overdue",
    daysOverdue: 2,
    channel: "M-Pesa ••••78",
    purpose: "Work tools / uniform — Riyadh",
    autoDeduct: false,
    schedule: [{ period: 1, dueDate: "31 Jan 2025 · 07:00 EAT", principalKes: 12000, feeInterestKes: 240, totalKes: 12240, status: "overdue" }],
    repayments: [{ id: "rp-02", at: "30 Jan 2025 · 16:40 EAT", amountKes: 8000, channel: "M-Pesa ••••78", ref: "WM-TXN-2025-0991", balanceAfterKes: 4240, status: "confirmed" }],
    audit: [
      { at: "02 Jan 2025 · 08:22 EAT", actor: "Treasury", text: "Disbursed KES 12,000 via M-Pesa ••••78." },
      { at: "30 Jan 2025 · 16:40 EAT", actor: "Oscar Kipkania", text: "Partial repayment of KES 8,000 posted." },
      { at: "01 Feb 2025 · 00:05 EAT", actor: "System", text: "Moved to overdue (grace day 2 of 5 · KES 0 late fee)." },
    ],
  },
  {
    id: "adv-06",
    ref: "WM-ADV-2024-0398",
    ledgerRef: "LDG-2024-8820",
    memberId: "WM-2024-0081",
    productKey: "quick-1m",
    product: "1-Month Quick Loan",
    amountKes: 20000,
    feeKes: 300,
    interestKes: 500,
    totalRepayableKes: 20800,
    termMonths: 1,
    termLabel: "1 month",
    instalmentKes: 20800,
    appliedAt: "04 Dec 2024 · 10:30 EAT",
    disbursedAt: "04 Dec 2024 · 10:35 EAT",
    nextDue: "Settled 03 Jan 2025",
    balanceKes: 0,
    repaidKes: 20800,
    status: "settled",
    channel: "Virtual Account ••4190",
    purpose: "Emergency upkeep abroad",
    autoDeduct: true,
    schedule: [{ period: 1, dueDate: "04 Jan 2025 · 07:00 EAT", principalKes: 20000, feeInterestKes: 800, totalKes: 20800, status: "paid" }],
    repayments: [{ id: "rp-03", at: "03 Jan 2025 · 11:12 EAT", amountKes: 20800, channel: "Virtual Account ••4190", ref: "WM-TXN-2025-0041", balanceAfterKes: 0, status: "confirmed" }],
    audit: [{ at: "03 Jan 2025 · 11:12 EAT", actor: "Auto-deduct", text: "Settled 1 day early." }],
  },
  {
    id: "adv-07",
    ref: "WM-ADV-2024-0354",
    ledgerRef: "LDG-2024-8410",
    memberId: "WM-2024-0081",
    productKey: "emergency",
    product: "Emergency Advance",
    amountKes: 15000,
    feeKes: 150,
    interestKes: 113,
    totalRepayableKes: 15263,
    termMonths: 1,
    termLabel: "1 month",
    instalmentKes: 15263,
    appliedAt: "06 Nov 2024 · 20:14 EAT",
    disbursedAt: "06 Nov 2024 · 20:28 EAT",
    nextDue: "Settled 29 Nov 2024",
    balanceKes: 0,
    repaidKes: 15263,
    status: "settled",
    channel: "M-Pesa ••••78",
    purpose: "Clinic deposit — Trans-Nzoia",
    autoDeduct: true,
    schedule: [{ period: 1, dueDate: "06 Dec 2024 · 07:00 EAT", principalKes: 15000, feeInterestKes: 263, totalKes: 15263, status: "paid" }],
    repayments: [{ id: "rp-04", at: "29 Nov 2024 · 08:05 EAT", amountKes: 15263, channel: "Virtual Account ••4190", ref: "WM-TXN-2024-1755", balanceAfterKes: 0, status: "confirmed" }],
    audit: [{ at: "29 Nov 2024 · 08:05 EAT", actor: "Oscar Kipkania", text: "Cleared in full on payday." }],
  },
  {
    id: "adv-08",
    ref: "WM-ADV-2024-0312",
    ledgerRef: "LDG-2024-7924",
    memberId: "WM-2024-0081",
    productKey: "short-3m",
    product: "3-Month Short Loan",
    amountKes: 35000,
    feeKes: 700,
    interestKes: 1540,
    totalRepayableKes: 37240,
    termMonths: 3,
    termLabel: "3 months",
    instalmentKes: 12414,
    appliedAt: "03 Oct 2024 · 12:05 EAT",
    disbursedAt: "03 Oct 2024 · 12:40 EAT",
    nextDue: "Settled 28 Dec 2024",
    balanceKes: 0,
    repaidKes: 37240,
    status: "settled",
    channel: "KCB Bank ••••9071",
    purpose: "Document attestation & courier",
    autoDeduct: true,
    schedule: [
      { period: 1, dueDate: "03 Nov 2024 · 07:00 EAT", principalKes: 11667, feeInterestKes: 747, totalKes: 12414, status: "paid" },
      { period: 2, dueDate: "03 Dec 2024 · 07:00 EAT", principalKes: 11667, feeInterestKes: 747, totalKes: 12414, status: "paid" },
      { period: 3, dueDate: "03 Jan 2025 · 07:00 EAT", principalKes: 11666, feeInterestKes: 746, totalKes: 12412, status: "paid" },
    ],
    repayments: [{ id: "rp-05", at: "28 Dec 2024 · 18:15 EAT", amountKes: 12412, channel: "Virtual Account ••4190", ref: "WM-TXN-2024-1899", balanceAfterKes: 0, status: "confirmed" }],
    audit: [{ at: "28 Dec 2024 · 18:15 EAT", actor: "Auto-deduct", text: "All 3 instalments settled." }],
  },
  {
    id: "adv-09",
    ref: "WM-ADV-2024-0270",
    ledgerRef: "LDG-2024-7302",
    memberId: "WM-2024-0081",
    productKey: "salary",
    product: "Salary Advance",
    amountKes: 20000,
    feeKes: 400,
    interestKes: 0,
    totalRepayableKes: 20400,
    termMonths: 1,
    termLabel: "≤ 30 days",
    instalmentKes: 20400,
    appliedAt: "10 Sep 2024 · 09:00 EAT",
    disbursedAt: "10 Sep 2024 · 09:02 EAT",
    nextDue: "Settled 28 Sep 2024",
    balanceKes: 0,
    repaidKes: 20400,
    status: "settled",
    channel: "Workmo Wallet",
    purpose: "Mombasa port haulage float",
    autoDeduct: true,
    schedule: [{ period: 1, dueDate: "28 Sep 2024 · 07:00 EAT", principalKes: 20000, feeInterestKes: 400, totalKes: 20400, status: "paid" }],
    repayments: [{ id: "rp-06", at: "28 Sep 2024 · 07:00 EAT", amountKes: 20400, channel: "Virtual Account ••4190", ref: "WM-TXN-2024-1522", balanceAfterKes: 0, status: "confirmed" }],
    audit: [{ at: "28 Sep 2024 · 07:00 EAT", actor: "Auto-deduct", text: "Payday sweep cleared." }],
  },
  {
    id: "adv-10",
    ref: "WM-ADV-2024-0228",
    ledgerRef: "LDG-2024-6891",
    memberId: "WM-2024-0081",
    productKey: "quick-1m",
    product: "1-Month Quick Loan",
    amountKes: 18000,
    feeKes: 270,
    interestKes: 450,
    totalRepayableKes: 18720,
    termMonths: 1,
    termLabel: "1 month",
    instalmentKes: 18720,
    appliedAt: "08 Aug 2024 · 15:40 EAT",
    disbursedAt: "08 Aug 2024 · 15:44 EAT",
    nextDue: "Settled 05 Sep 2024",
    balanceKes: 0,
    repaidKes: 18720,
    status: "settled",
    channel: "M-Pesa ••••78",
    purpose: "Household rent — Bungoma",
    autoDeduct: true,
    schedule: [{ period: 1, dueDate: "08 Sep 2024 · 07:00 EAT", principalKes: 18000, feeInterestKes: 720, totalKes: 18720, status: "paid" }],
    repayments: [{ id: "rp-07", at: "05 Sep 2024 · 10:15 EAT", amountKes: 18720, channel: "M-Pesa ••••78", ref: "WM-TXN-2024-1390", balanceAfterKes: 0, status: "confirmed" }],
    audit: [{ at: "05 Sep 2024 · 10:15 EAT", actor: "Oscar Kipkania", text: "Settled early via M-Pesa." }],
  },
  {
    id: "adv-11",
    ref: "WM-ADV-2024-0185",
    ledgerRef: "LDG-2024-6210",
    memberId: "WM-2024-0081",
    productKey: "salary",
    product: "Salary Advance",
    amountKes: 10000,
    feeKes: 200,
    interestKes: 0,
    totalRepayableKes: 10200,
    termMonths: 1,
    termLabel: "≤ 30 days",
    instalmentKes: 10200,
    appliedAt: "12 Jun 2024 · 11:25 EAT",
    disbursedAt: "12 Jun 2024 · 11:27 EAT",
    nextDue: "Settled 28 Jun 2024",
    balanceKes: 0,
    repaidKes: 10200,
    status: "settled",
    channel: "M-Pesa ••••78",
    purpose: "Kenya Power prepaid & food",
    autoDeduct: true,
    schedule: [{ period: 1, dueDate: "28 Jun 2024 · 07:00 EAT", principalKes: 10000, feeInterestKes: 200, totalKes: 10200, status: "paid" }],
    repayments: [{ id: "rp-08", at: "28 Jun 2024 · 07:02 EAT", amountKes: 10200, channel: "M-Pesa ••••78", ref: "WM-TXN-2024-1102", balanceAfterKes: 0, status: "confirmed" }],
    audit: [{ at: "28 Jun 2024 · 07:02 EAT", actor: "Auto-deduct", text: "Settled in full." }],
  },
  {
    id: "adv-12",
    ref: "WM-ADV-2024-0140",
    ledgerRef: "LDG-2024-5704",
    memberId: "WM-2024-0081",
    productKey: "emergency",
    product: "Emergency Advance",
    amountKes: 8000,
    feeKes: 80,
    interestKes: 60,
    totalRepayableKes: 8140,
    termMonths: 1,
    termLabel: "1 month",
    instalmentKes: 8140,
    appliedAt: "19 Apr 2024 · 17:50 EAT",
    disbursedAt: "19 Apr 2024 · 18:01 EAT",
    nextDue: "Settled 15 May 2024",
    balanceKes: 0,
    repaidKes: 8140,
    status: "settled",
    channel: "Workmo Wallet",
    purpose: "Urgent transport — Eldoret",
    autoDeduct: true,
    schedule: [{ period: 1, dueDate: "19 May 2024 · 07:00 EAT", principalKes: 8000, feeInterestKes: 140, totalKes: 8140, status: "paid" }],
    repayments: [{ id: "rp-09", at: "15 May 2024 · 13:30 EAT", amountKes: 8140, channel: "Workmo Wallet", ref: "WM-TXN-2024-0814", balanceAfterKes: 0, status: "confirmed" }],
    audit: [{ at: "15 May 2024 · 13:30 EAT", actor: "Oscar Kipkania", text: "Cleared in full via wallet." }],
  },
];

export const advanceAuditSeed: AdvanceAuditItem[] = [
  { id: "aa-01", at: "02 Feb 2025 · 11:15 EAT", actor: "Oscar Kipkania", action: "Advance applied", ref: "WM-ADV-2025-0518", detail: "Salary Advance KES 25,000 → Virtual Account ••4190." },
  { id: "aa-02", at: "01 Feb 2025 · 18:19 EAT", actor: "Mercy Wanjiru", action: "Advance approved", ref: "WM-ADV-2025-0504", detail: "Emergency Advance KES 15,000 fast-track approved." },
  { id: "aa-03", at: "01 Feb 2025 · 00:05 EAT", actor: "System", action: "Grace window started", ref: "WM-ADV-2025-0431", detail: "KES 4,240 balance entered 5-day fee-free grace." },
  { id: "aa-04", at: "30 Jan 2025 · 16:40 EAT", actor: "Oscar Kipkania", action: "Partial repayment", ref: "WM-ADV-2025-0431", detail: "KES 8,000 posted from M-Pesa ••••78." },
  { id: "aa-05", at: "28 Jan 2025 · 07:05 EAT", actor: "Auto-deduct", action: "Instalment swept", ref: "WM-ADV-2025-0462", detail: "KES 10,640 (1/3) collected from Virtual Account ••4190." },
  { id: "aa-06", at: "24 Jan 2025 · 09:36 EAT", actor: "Treasury", action: "Advance disbursed", ref: "WM-ADV-2025-0489", detail: "KES 20,000 credited to Virtual Account ••4190." },
  { id: "aa-07", at: "09 Jan 2025 · 08:00 EAT", actor: "Scoring Engine", action: "Eligibility raised", ref: "WM-2024-0081", detail: "Gross ceiling updated to KES 150,000 (Tier A · 86/100)." },
  { id: "aa-08", at: "03 Jan 2025 · 11:12 EAT", actor: "Auto-deduct", action: "Advance settled", ref: "WM-ADV-2024-0398", detail: "KES 20,800 cleared 1 day ahead of due date." },
  { id: "aa-09", at: "28 Dec 2024 · 18:15 EAT", actor: "Auto-deduct", action: "Advance settled", ref: "WM-ADV-2024-0312", detail: "Final KES 12,412 paid · 3/3 on time." },
  { id: "aa-10", at: "28 Dec 2024 · 14:25 EAT", actor: "Treasury", action: "Advance disbursed", ref: "WM-ADV-2025-0462", detail: "KES 30,000 wired to Equity Bank ••••4412." },
];
