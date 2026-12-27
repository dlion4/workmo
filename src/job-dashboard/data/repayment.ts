/* S-1/S-8 · Loan records align with the unified registry (src/data/loans.ts);
   next-due dates derive from the demo clock so no instalment looks overdue. */
import { LEGACY_LOAN, WORK_LOAN } from "@/data/loans";
import { nextMonthlyDue } from "@/lib/demo-clock";

export type RepaymentModel = "fixed" | "payg" | "lump";

export type RepaymentLoan = {
  id: string;
  ref: string;
  contractType: string;
  employer: string;
  country: string;
  principalKes: number;
  interestPct: number;
  totalRepayableKes: number;
  disbursedAt: string;
  repaymentStartTrigger: string;
  outstandingKes: number;
  repaidKes: number;
  lockedModel: RepaymentModel | null;
  lockedAt: string | null;
  monthlySalaryKes: number;
  nextInstalmentAt: string;
  graceDays: number;
  channel: string;
  instalmentKes: number;
  termMonths: number;
  status: "repaying" | "settled" | "overdue";
  adminThresholdKes: number;
};

export type ModelHistoryEntry = {
  id: string;
  at: string;
  kind: "model-locked" | "model-changed" | "restructure" | "early-repay" | "auto-collect" | "grace-extended";
  actor: string;
  title: string;
  detail: string;
  amountKes?: number;
  ref: string;
};

export type AutoCollection = {
  enabled: boolean;
  channel: string;
  mpesaLine: string;
  graceDays: number;
  reminderDaysBefore: number;
  lastAttempt: string;
  lastResult: "success" | "pending" | "skipped";
};

export type RepaymentContract = {
  id: string;
  name: string;
  ref: string;
  docId: string;
  signedAt: string;
  status: "signed" | "awaiting-signature";
};

export const repaymentLoans: RepaymentLoan[] = [
  {
    id: "rl-01",
    ref: "WM-LON-2026-00241",
    contractType: "Local First-Month Cover",
    employer: "Mombasa Port Logistics",
    country: "Kenya",
    principalKes: 45000,
    interestPct: 0,
    totalRepayableKes: 45000,
    disbursedAt: "12 Dec 2024 · 14:02 EAT",
    repaymentStartTrigger: "Month 2 after placement (16 Jan 2025)",
    outstandingKes: 30000,
    repaidKes: 15000,
    lockedModel: "fixed",
    lockedAt: "22 Dec 2024 · 08:15 EAT",
    monthlySalaryKes: 52000,
    nextInstalmentAt: nextMonthlyDue(5),
    graceDays: 7,
    channel: "Equity Bank ••••4412",
    instalmentKes: 15000,
    termMonths: 3,
    status: "repaying",
    adminThresholdKes: 100000,
  },
  {
    id: "rl-02",
    ref: "WM-LON-2025-00098",
    contractType: "Customizable",
    employer: "Sakura Precision Works K.K.",
    country: "Japan",
    principalKes: 120000,
    interestPct: 2.5,
    totalRepayableKes: 123000,
    disbursedAt: "02 Jan 2025 · 10:15 EAT",
    repaymentStartTrigger: "First salary credit abroad (est. 25 Mar 2025)",
    outstandingKes: 112750,
    repaidKes: 10250,
    lockedModel: "fixed",
    lockedAt: "03 Jan 2025 · 09:20 EAT",
    monthlySalaryKes: 164000,
    nextInstalmentAt: nextMonthlyDue(10),
    graceDays: 7,
    channel: "Virtual account ••4190",
    instalmentKes: 10250,
    termMonths: 12,
    status: "repaying",
    adminThresholdKes: 100000,
  },
  {
    id: "rl-03",
    ref: "WM-LON-2025-00210",
    contractType: "Total Cover",
    employer: "Al Noor Facilities Co.",
    country: "Saudi Arabia",
    principalKes: 185000,
    interestPct: 3,
    totalRepayableKes: 190550,
    disbursedAt: "16 Dec 2024 · 11:40 EAT",
    repaymentStartTrigger: "Month 2 after placement (16 Feb 2025)",
    outstandingKes: 175050,
    repaidKes: 15500,
    lockedModel: null,
    lockedAt: null,
    monthlySalaryKes: 88000,
    nextInstalmentAt: "Not started · lock a model",
    graceDays: 7,
    channel: "Equity Bank ••••4412",
    instalmentKes: 0,
    termMonths: 18,
    status: "repaying",
    adminThresholdKes: 100000,
  },
  {
    id: "rl-04",
    ref: "WM-ADV-2024-0455",
    contractType: "Quick advance",
    employer: "WORKMO Treasury",
    country: "Kenya",
    principalKes: 20000,
    interestPct: 0,
    totalRepayableKes: 20000,
    disbursedAt: "04 Dec 2024 · 10:35 EAT",
    repaymentStartTrigger: "Next salary cycle (10 Jan 2025)",
    outstandingKes: 10000,
    repaidKes: 10000,
    lockedModel: "fixed",
    lockedAt: "04 Dec 2024 · 10:40 EAT",
    monthlySalaryKes: 52000,
    nextInstalmentAt: nextMonthlyDue(10),
    graceDays: 5,
    channel: "Virtual account ••4190",
    instalmentKes: 10000,
    termMonths: 2,
    status: "repaying",
    adminThresholdKes: 50000,
  },
  {
    id: "rl-05",
    ref: LEGACY_LOAN.id,
    contractType: LEGACY_LOAN.contractType,
    employer: "Riyadh hospitality · completed 2025",
    country: "Saudi Arabia",
    principalKes: LEGACY_LOAN.principalKes,
    interestPct: LEGACY_LOAN.interestPct,
    totalRepayableKes: LEGACY_LOAN.totalRepayableKes,
    disbursedAt: "04 Dec 2025 · 14:02 EAT",
    repaymentStartTrigger: "Fixed schedule · 14th of every month",
    outstandingKes: LEGACY_LOAN.balanceKes,
    repaidKes: LEGACY_LOAN.repaidKes,
    lockedModel: "fixed",
    lockedAt: "22 Dec 2025 · 08:15 EAT",
    monthlySalaryKes: 96000,
    nextInstalmentAt: nextMonthlyDue(LEGACY_LOAN.instalmentDayOfMonth ?? 14),
    graceDays: 7,
    channel: "Equity Bank ••••4412",
    instalmentKes: LEGACY_LOAN.instalmentKes,
    termMonths: 24,
    status: "repaying",
    adminThresholdKes: 100000,
  },
  {
    id: "rl-06",
    ref: WORK_LOAN.id,
    contractType: WORK_LOAN.contractType,
    employer: WORK_LOAN.linkage.kind === "job" ? WORK_LOAN.linkage.employerName : "—",
    country: WORK_LOAN.linkage.kind === "job" ? WORK_LOAN.linkage.country : "—",
    principalKes: WORK_LOAN.principalKes,
    interestPct: WORK_LOAN.interestPct,
    totalRepayableKes: WORK_LOAN.totalRepayableKes,
    disbursedAt: "Committed 25 Nov 2026 · 11:00 EAT",
    repaymentStartTrigger: WORK_LOAN.repaymentTrigger ?? "After first remittance",
    outstandingKes: WORK_LOAN.balanceKes,
    repaidKes: WORK_LOAN.repaidKes,
    lockedModel: null,
    lockedAt: null,
    monthlySalaryKes: WORK_LOAN.linkage.kind === "job" ? WORK_LOAN.linkage.monthlySalaryKes : 96000,
    nextInstalmentAt: "After first remittance · ~28 Feb 2027",
    graceDays: 7,
    channel: "Salary remittance · auto",
    instalmentKes: WORK_LOAN.instalmentKes,
    termMonths: 18,
    status: "repaying",
    adminThresholdKes: 100000,
  },
];

export const modelHistory: ModelHistoryEntry[] = [
  { id: "mh-01", at: "28 Jan 2025 · 07:45 EAT", kind: "early-repay", actor: "Oscar Kipkania", title: "Early repayment applied", detail: "KES 5,000 paid ahead of the February instalment — final instalment reduced.", amountKes: 5000, ref: "WM-LON-2025-00123" },
  { id: "mh-02", at: "14 Jan 2025 · 13:20 EAT", kind: "auto-collect", actor: "Oscar Kipkania", title: "Auto-collection switched on", detail: "STK push on the due date via Equity Bank ••••4412.", ref: "WM-LON-2025-00123" },
  { id: "mh-03", at: "09 Jan 2025 · 08:10 EAT", kind: "restructure", actor: "Admin · Finance", title: "Restructure approved", detail: "Term extended from 9 to 12 months for the Japan cover after employer start-date change.", ref: "WM-LON-2025-00098" },
  { id: "mh-04", at: "03 Jan 2025 · 09:20 EAT", kind: "model-locked", actor: "Oscar Kipkania", title: "Fixed model locked", detail: "12-month fixed schedule at 2.5% interest. 2FA verified.", ref: "WM-LON-2025-00098" },
  { id: "mh-05", at: "22 Dec 2024 · 08:15 EAT", kind: "model-locked", actor: "Oscar Kipkania", title: "Fixed model locked", detail: "3-month fixed schedule, 0% interest on local first-month cover.", ref: "WM-LON-2025-00123" },
  { id: "mh-06", at: "04 Dec 2024 · 10:40 EAT", kind: "model-locked", actor: "Oscar Kipkania", title: "Advance model locked", detail: "2-month fixed schedule, 0% fee.", ref: "WM-ADV-2024-0455" },
  { id: "mh-07", at: "14 Oct 2024 · 09:40 EAT", kind: "early-repay", actor: "Oscar Kipkania", title: "Loan cleared early", detail: "KES 20,000 lump sum closed the Kakamega cover loan 1 month early.", amountKes: 20000, ref: "WM-LON-2024-00098" },
  { id: "mh-08", at: "02 Nov 2024 · 15:45 EAT", kind: "early-repay", actor: "Oscar Kipkania", title: "Early settlement", detail: "Mavoko cover loan settled 2 months early — KES 1,100 bonus credited.", amountKes: 30000, ref: "WM-LON-2024-00077" },
  { id: "mh-09", at: "19 Dec 2023 · 09:00 EAT", kind: "grace-extended", actor: "Admin · Finance", title: "Grace period applied", detail: "7-day grace used on the December instalment — no penalty charged.", ref: "WM-LON-2025-00123" },
  { id: "mh-10", at: "22 Jul 2023 · 08:05 EAT", kind: "early-repay", actor: "Oscar Kipkania", title: "Final instalment cleared", detail: "Delivery rider cover loan repaid in full.", amountKes: 8667, ref: "WM-LON-2023-00061" },
  { id: "mh-11", at: "20 Dec 2022 · 16:00 EAT", kind: "early-repay", actor: "Oscar Kipkania", title: "Loan cleared", detail: "Bungoma storekeeper cover cleared on schedule.", amountKes: 8000, ref: "WM-LON-2022-00044" },
  { id: "mh-12", at: "11 Aug 2021 · 11:00 EAT", kind: "restructure", actor: "Admin · Finance", title: "Term restructured", detail: "Kapsabet cover extended by 2 months after harvest delay.", ref: "WM-LON-2021-00018" },
];

export const autoCollectionSeed: AutoCollection = {
  enabled: true,
  channel: "Equity Bank ••••4412",
  mpesaLine: "+254 7•• ••• •78",
  graceDays: 7,
  reminderDaysBefore: 3,
  lastAttempt: "28 Jan 2025 · 07:45 EAT",
  lastResult: "success",
};

export const repaymentContracts: RepaymentContract[] = [
  { id: "rc-01", name: "Local first-month repayment agreement", ref: "WM-APP-2024-0881-LOCAL", docId: "WM-DOC-2024-0881", signedAt: "22 Dec 2024 · 08:15 EAT", status: "signed" },
  { id: "rc-02", name: "Japan loan repayment contract", ref: "WM-LON-2025-00098", docId: "WM-DOC-2025-0031", signedAt: "03 Jan 2025 · 09:20 EAT", status: "signed" },
  { id: "rc-03", name: "Total Cover repayment contract", ref: "WM-LON-2025-00210", docId: "WM-DOC-2025-0104", signedAt: "—", status: "awaiting-signature" },
];

export const fixedTermOptions = [3, 6, 12, 18, 24, 36];

export const paygOptions = [5, 8, 10, 12, 15, 20];

export const modelLabels: Record<RepaymentModel, { label: string; icon: string; tone: string; detail: string }> = {
  fixed: { label: "Fixed duration", icon: "bi-calendar3", tone: "--brand-primary", detail: "Same instalment every month for a set term." },
  payg: { label: "Pay-as-you-go", icon: "bi-percent", tone: "--brand-accent", detail: "Pay a share of salary each month — term flexes." },
  lump: { label: "Lump-sum / early-clear", icon: "bi-lightning-charge", tone: "--brand-secondary", detail: "Pay more each month and clear sooner, with a bonus." },
};

/** Fixed-term amortisation with a reducing balance. */
export function buildFixedSchedule(principal: number, annualRatePct: number, termMonths: number, startMonthIso = "2025-02-05") {
  const monthlyRate = annualRatePct / 100 / 12;
  const instalment = monthlyRate > 0 ? (principal * monthlyRate) / (1 - Math.pow(1 + monthlyRate, -termMonths)) : principal / termMonths;
  let balance = principal;
  const start = new Date(startMonthIso);
  return Array.from({ length: termMonths }, (_, index) => {
    const interest = balance * monthlyRate;
    const principalPart = Math.min(balance, instalment - interest);
    balance = Math.max(0, balance - principalPart);
    const due = new Date(start);
    due.setMonth(start.getMonth() + index);
    return {
      period: index + 1,
      date: `${String(due.getDate()).padStart(2, "0")} ${["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][due.getMonth()]} ${due.getFullYear()}`,
      principalKes: Math.round(principalPart),
      interestKes: Math.round(interest),
      instalmentKes: Math.round(principalPart + interest),
      balanceKes: Math.round(balance),
      status: index === 0 ? ("paid" as const) : index === 1 ? ("due" as const) : ("scheduled" as const),
    };
  });
}

/** Pay-as-you-go projection from a salary share. */
export function buildPaygProjection(outstanding: number, salaryKes: number, sharePct: number) {
  const monthly = Math.round((salaryKes * sharePct) / 100);
  const months = monthly > 0 ? Math.ceil(outstanding / monthly) : 0;
  return {
    monthlyKes: monthly,
    months,
    totalKes: monthly * months,
    lowKes: Math.round(monthly * 0.85),
    highKes: Math.round(monthly * 1.15),
  };
}

/** Lump-sum / early-clear projection from a chosen monthly amount. */
export function buildLumpProjection(outstanding: number, monthlyKes: number, annualRatePct: number) {
  if (monthlyKes <= 0) return { months: 0, totalKes: 0, interestKes: 0, bonusKes: 0, savedKes: 0 };
  const monthlyRate = annualRatePct / 100 / 12;
  let balance = outstanding;
  let months = 0;
  let interest = 0;
  while (balance > 0 && months < 240) {
    const monthInterest = balance * monthlyRate;
    interest += monthInterest;
    balance = Math.max(0, balance + monthInterest - monthlyKes);
    months += 1;
  }
  const bonusKes = Math.round(outstanding * 0.005);
  return {
    months,
    totalKes: Math.round(outstanding + interest - bonusKes),
    interestKes: Math.round(interest),
    bonusKes,
    savedKes: Math.round(interest * 0.35 + bonusKes),
  };
}
