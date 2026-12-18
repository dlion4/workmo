/* J-6 Application & Repayment Status types (workmoMO.md §6 J-6, §14). */

import type { ContractType } from "@/types";
import type { AppState } from "@/types/app";

export type RepaymentModelType = "fixed" | "payg" | "lump";

export interface AmortizationRow {
  period: number;
  date: string; // ISO EAT
  principalKes: number;
  interestKes: number;
  instalmentKes: number;
  balanceKes: number;
  status: "due" | "paid" | "upcoming";
}

export interface RepaymentSchedule {
  model: RepaymentModelType;
  termMonths: number;
  paygPct: number;
  monthlyInstalmentKes: number;
  totalInterestKes: number;
  totalRepayableKes: number;
  rows: AmortizationRow[];
}

export interface PlacementSummary {
  applicationId: string;
  jobId: string;
  jobTitle: string;
  employerId: string;
  employerName: string;
  country: string;
  city: string;
  monthlySalaryKes: number;
  startDate: string; // ISO EAT
  state: AppState;
}

export interface FinancingSummary {
  loanRef: string; // WM-LON-2026-00412
  contractType: ContractType;
  workmoCoveredKes: number;
  workerPaidUpfrontKes: number;
  loanPrincipalKes: number;
  interestPct: number;
  feesKes: number;
  totalRepayableKes: number;
  repaymentStartTrigger: string;
}

export interface RepaymentProgress {
  repaidKes: number;
  totalRepayableKes: number;
  progressPct: number;
  nextInstalmentDate: string; // ISO EAT
  nextInstalmentKes: number;
  monthsRemaining: number;
  payoffProjectedDate: string; // ISO EAT
  modelLocked: boolean;
  lockedModelType: RepaymentModelType;
}

export interface StatusAuditEntry {
  id: string;
  at: string; // ISO EAT
  event: string;
  actor: string;
  details: string;
}
