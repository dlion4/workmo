/* S-1 · Unified loan registry — the single source both dashboards import.
   Jobs and Finance render this record; neither dashboard owns its own copy of
   the loan facts any more. Loans are typed: a loan either finances an active
   job placement (job-linked) or stands on its own (legacy / personal).
   Nothing was deleted — every pre-registry loan keeps its record and history;
   it is simply typed and cross-linked. */

import { FINANCING, PLACEMENT, PROGRESS } from "@/data/app-status";

export type LoanLinkage =
  | {
      kind: "job";
      applicationId: string;
      jobId: string;
      employerName: string;
      country: string;
      city: string;
      jobTitle: string;
      placementStart: string;
      monthlySalaryKes: number;
      repaymentTrigger: string;
    }
  | { kind: "legacy"; note: string }
  | { kind: "personal"; note: string };

export type UnifiedLoan = {
  id: string;
  title: string;
  contractType: string;
  linkage: LoanLinkage;
  currency: "KES";
  principalKes: number;
  interestPct: number;
  totalRepayableKes: number;
  repaidKes: number;
  balanceKes: number;
  instalmentKes: number;
  /** Fixed collection day of month, or null while repayment is trigger-based. */
  instalmentDayOfMonth: number | null;
  status: "financing-approved" | "repaying" | "settled";
  repaymentTrigger?: string;
};

/** The active job loan — figures mirror PLACEMENT / FINANCING / PROGRESS (one record). */
export const WORK_LOAN: UnifiedLoan = {
  id: FINANCING.loanRef, // WM-LON-2026-00412
  title: `Total Cover · ${PLACEMENT.jobTitle} · ${PLACEMENT.employerName}`,
  contractType: "Total Cover",
  linkage: {
    kind: "job",
    applicationId: PLACEMENT.applicationId,
    jobId: PLACEMENT.jobId,
    employerName: PLACEMENT.employerName,
    country: PLACEMENT.country,
    city: PLACEMENT.city,
    jobTitle: PLACEMENT.jobTitle,
    placementStart: PLACEMENT.startDate,
    monthlySalaryKes: PLACEMENT.monthlySalaryKes,
    repaymentTrigger: FINANCING.repaymentStartTrigger,
  },
  currency: "KES",
  principalKes: FINANCING.loanPrincipalKes,
  interestPct: FINANCING.interestPct,
  totalRepayableKes: FINANCING.totalRepayableKes,
  repaidKes: PROGRESS.repaidKes,
  balanceKes: FINANCING.totalRepayableKes - PROGRESS.repaidKes,
  instalmentKes: PROGRESS.nextInstalmentKes,
  instalmentDayOfMonth: null,
  status: "repaying",
  repaymentTrigger: FINANCING.repaymentStartTrigger,
};

/** Legacy loan — kept (never deleted), typed as legacy and cross-linked as "no active job". */
export const LEGACY_LOAN: UnifiedLoan = {
  id: "WM-LON-2025-00123",
  title: "Total Cover · Riyadh hospitality (2025 placement)",
  contractType: "Total Cover",
  linkage: {
    kind: "legacy",
    note: "Personal · legacy cover — no active job attached. This loan funded a completed 2025 placement; repayments continue on the fixed day-14 schedule.",
  },
  currency: "KES",
  principalKes: 260_000,
  interestPct: 12,
  totalRepayableKes: 291_200,
  repaidKes: 108_450,
  balanceKes: 182_750,
  instalmentKes: 15_000,
  instalmentDayOfMonth: 14,
  status: "repaying",
};

/** Local cover loan — the Mombasa first-month cover (previously mis-referenced). */
export const LOCAL_COVER_LOAN: UnifiedLoan = {
  id: "WM-LON-2026-00241",
  title: "Local first-month cover · Mombasa Port Logistics",
  contractType: "Local First-Month Cover",
  linkage: {
    kind: "legacy",
    note: "Local first-month cover for a completed Mombasa placement — final instalments on the day-5 schedule.",
  },
  currency: "KES",
  principalKes: 45_000,
  interestPct: 0,
  totalRepayableKes: 45_000,
  repaidKes: 15_000,
  balanceKes: 30_000,
  instalmentKes: 15_000,
  instalmentDayOfMonth: 5,
  status: "repaying",
};

export const LOANS: UnifiedLoan[] = [WORK_LOAN, LEGACY_LOAN, LOCAL_COVER_LOAN];

export function getLoan(id: string): UnifiedLoan | undefined {
  return LOANS.find((loan) => loan.id === id);
}

export function getLoanByApplication(applicationId: string): UnifiedLoan | undefined {
  return LOANS.find((loan) => loan.linkage.kind === "job" && loan.linkage.applicationId === applicationId);
}

export function getJobForLoan(loanId: string): Extract<LoanLinkage, { kind: "job" }> | undefined {
  const loan = getLoan(loanId);
  return loan && loan.linkage.kind === "job" ? loan.linkage : undefined;
}
