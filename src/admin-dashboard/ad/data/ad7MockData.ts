import { Loan, LoanCollection } from "../types";

const now = Date.now();
const ago = (hours: number) => new Date(now - hours * 3600_000).toISOString();
const ahead = (days: number) => new Date(now + days * 86_400_000).toISOString();

/** Money-touching guardrail thresholds (KES) from workmoMO.md §17. */
export const LOAN_COSIGN_THRESHOLD_KES = 50000;
export const WRITE_OFF_COSIGN_THRESHOLD_KES = 50000;

/** Loans awaiting a decision in the AD-7 approval queue. */
export const ad7ExtraLoans: Loan[] = [
  {
    id: "WM-LON-2026-00051",
    memberId: "WM-MBR-00113",
    memberName: "Cynthia Achieng",
    contractType: "local-first",
    principalKes: 16500,
    totalRepayableKes: 17490,
    balanceKes: 17490,
    repaidKes: 0,
    instalmentKes: 5830,
    nextInstalmentAt: ahead(30),
    status: "applied",
    disbursementChannel: "mpesa",
    model: "fixed",
    termMonths: 3,
    recruiterName: "Peter Nalyanya",
  },
  {
    id: "WM-LON-2026-00052",
    memberId: "WM-MBR-00115",
    memberName: "Esther Mueni",
    contractType: "local-first",
    principalKes: 18500,
    totalRepayableKes: 19610,
    balanceKes: 19610,
    repaidKes: 0,
    instalmentKes: 6537,
    nextInstalmentAt: ahead(30),
    status: "applied",
    disbursementChannel: "mpesa",
    model: "fixed",
    termMonths: 3,
    recruiterName: "Jackson Maina",
  },
  {
    id: "WM-LON-2026-00053",
    memberId: "WM-MBR-00117",
    memberName: "Nelson Oduor",
    contractType: "total-cover",
    principalKes: 138000,
    totalRepayableKes: 151800,
    balanceKes: 151800,
    repaidKes: 0,
    instalmentKes: 12650,
    nextInstalmentAt: ahead(30),
    status: "applied",
    disbursementChannel: "bank",
    model: "fixed",
    termMonths: 12,
    coSignRequired: true,
    recruiterName: "Lydia Muthoni",
  },
];

/** Collection / auto-debit state per loan account (AD-7 S5). */
export const initialLoanCollections: LoanCollection[] = [
  {
    loanId: "WM-LON-2026-00041", memberId: "WM-MBR-00101", memberName: "Oscar Kipkania",
    mode: "auto-sweep", status: "collected", channel: "virtual", amountDueKes: 16958, attempts: 6, missedPayments: 0,
    lastOutcome: "Virtual account salary sweep — matched on 1st attempt (ref MPE-QK92810A)",
    lastAttemptAt: ago(18), nextRetryAt: ahead(8),
  },
  {
    loanId: "WM-LON-2026-00042", memberId: "WM-MBR-00102", memberName: "Faith Chebet",
    mode: "bank-deduction", status: "collected", channel: "bank", amountDueKes: 10083, attempts: 12, missedPayments: 0,
    lastOutcome: "Equity EUR salary deduction — settled on schedule (ref EFT-DE992014)",
    lastAttemptAt: ago(40), nextRetryAt: ahead(12),
  },
  {
    loanId: "WM-LON-2026-00043", memberId: "WM-MBR-00103", memberName: "Rehema Milimo",
    mode: "stk-push", status: "missed", channel: "mpesa", amountDueKes: 14666, attempts: 2, missedPayments: 1,
    lastOutcome: "STK push declined by Daraja: insufficient M-Pesa balance (code 1)",
    lastAttemptAt: ago(120), nextRetryAt: ahead(0.3),
  },
  {
    loanId: "WM-LON-2026-00044", memberId: "WM-MBR-00104", memberName: "Zawadi Mutua",
    mode: "auto-sweep", status: "collected", channel: "virtual", amountDueKes: 0, attempts: 12, missedPayments: 0,
    lastOutcome: "Account settled — early lump-sum clearance via NCBA virtual custody",
    lastAttemptAt: ago(900),
  },
  {
    loanId: "WM-LON-2026-00045", memberId: "WM-MBR-00105", memberName: "Amani Wanjiku",
    mode: "stk-push", status: "grace", channel: "mpesa", amountDueKes: 8708, attempts: 1, missedPayments: 0,
    lastOutcome: "Worker requested salary-delay grace; granted 5 days",
    lastAttemptAt: ago(30), nextRetryAt: ahead(5), graceEndsAt: ahead(5),
  },
  {
    loanId: "WM-LON-2026-00046", memberId: "WM-MBR-00106", memberName: "Kevin Kipkemboi",
    mode: "stk-push", status: "missed", channel: "mpesa", amountDueKes: 16041, attempts: 3, missedPayments: 2,
    lastOutcome: "No STK response; login locked pending credential audit — escalated to collections",
    lastAttemptAt: ago(600), nextRetryAt: ahead(1),
  },
  {
    loanId: "WM-LON-2026-00047", memberId: "WM-MBR-00108", memberName: "Sharon Nyambura",
    mode: "auto-sweep", status: "collected", channel: "virtual", amountDueKes: 0, attempts: 6, missedPayments: 0,
    lastOutcome: "Employer-sponsored grant settled — no worker repayment due",
    lastAttemptAt: ago(100),
  },
  {
    loanId: "WM-LON-2026-00048", memberId: "WM-MBR-00109", memberName: "Geoffrey Wafula",
    mode: "auto-sweep", status: "scheduled", channel: "mpesa", amountDueKes: 10083, attempts: 5, missedPayments: 0,
    lastOutcome: "Last instalment collected on time via M-Pesa STK",
    lastAttemptAt: ago(28), nextRetryAt: ahead(9),
  },
  {
    loanId: "WM-LON-2026-00049", memberId: "WM-MBR-00110", memberName: "Beatrice Akinyi",
    mode: "bank-deduction", status: "scheduled", channel: "bank", amountDueKes: 15125, attempts: 4, missedPayments: 0,
    lastOutcome: "KCB standing order scheduled for next payroll date",
    lastAttemptAt: ago(20), nextRetryAt: ahead(16),
  },
  {
    loanId: "WM-LON-2026-00050", memberId: "WM-MBR-00112", memberName: "Halima Abdi",
    mode: "manual", status: "not-started", channel: "virtual", amountDueKes: 0, attempts: 0, missedPayments: 0,
    lastOutcome: "Awaiting approval & disbursement decision",
    lastAttemptAt: null,
  },
  {
    loanId: "WM-LON-2026-00051", memberId: "WM-MBR-00113", memberName: "Cynthia Achieng",
    mode: "manual", status: "not-started", channel: "mpesa", amountDueKes: 5830, attempts: 0, missedPayments: 0,
    lastOutcome: "Awaiting approval & disbursement decision",
    lastAttemptAt: null,
  },
  {
    loanId: "WM-LON-2026-00052", memberId: "WM-MBR-00115", memberName: "Esther Mueni",
    mode: "manual", status: "not-started", channel: "mpesa", amountDueKes: 6537, attempts: 0, missedPayments: 0,
    lastOutcome: "Awaiting approval & disbursement decision",
    lastAttemptAt: null,
  },
  {
    loanId: "WM-LON-2026-00053", memberId: "WM-MBR-00117", memberName: "Nelson Oduor",
    mode: "manual", status: "not-started", channel: "bank", amountDueKes: 12650, attempts: 0, missedPayments: 0,
    lastOutcome: "Awaiting approval & disbursement decision",
    lastAttemptAt: null,
  },
];

/** Loans that settled inside the current EAT month (seeded; new clearances are added live). */
export const ad7SettledThisMonthIds: string[] = ["WM-LON-2026-00047"];

/** NPL / recovery trend (Sep–Feb seeded; the live month is appended by the page). */
export const nplTrendSeed: { month: string; nplPct: number; recoveryPct: number; overdueKes: number }[] = [
  { month: "Sep", nplPct: 4.6, recoveryPct: 92.4, overdueKes: 138000 },
  { month: "Oct", nplPct: 5.8, recoveryPct: 91.1, overdueKes: 172000 },
  { month: "Nov", nplPct: 6.9, recoveryPct: 90.2, overdueKes: 205000 },
  { month: "Dec", nplPct: 7.4, recoveryPct: 89.6, overdueKes: 228000 },
  { month: "Jan", nplPct: 8.2, recoveryPct: 88.9, overdueKes: 261000 },
  { month: "Feb", nplPct: 8.9, recoveryPct: 88.1, overdueKes: 289000 },
];

/** Clearance certificates issued before this session (seeded so AD-7 S7 shows certified clients). */
export const ad7LegacyClearanceCerts: Record<string, { certNo: string; clearedAt: string }> = {
  "WM-LON-2026-00044": { certNo: "WM-CLR-2026-0087", clearedAt: ago(900) },
  "WM-LON-2026-00047": { certNo: "WM-CLR-2026-0102", clearedAt: ago(60) },
};
