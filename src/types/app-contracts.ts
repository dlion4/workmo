/* J-5 Contracts types and state (workmoMO.md §6 J-5, §15). */

import type { ContractType, Job, LineItem } from "@/types";

export interface LineCostItem {
  item: LineItem;
  label: string;
  costKes: number;
  icon: string;
  explanation: string;
}

export interface ContractCoverageRow {
  item: LineItem;
  label: string;
  costKes: number;
  coveredBy: "workmo" | "worker" | "sponsor" | "split" | "none";
  workmoPaysKes: number;
  workerOwesNowKes: number;
  sponsorPaysKes: number;
}

export interface ContractHistoryItem {
  id: string; // WM-CTR-2026-0012
  jobId: string;
  jobTitle: string;
  employerName: string;
  contractType: ContractType;
  workmoCoveredKes: number;
  workerPaidKes: number;
  chosenAt: string; // ISO EAT
  status: "active" | "saved" | "applied" | "superseded";
}

export interface SponsorApplicationData {
  sponsorName: string;
  sponsorPhone: string;
  sponsorEmail: string;
  relationship: string;
  organization: string;
  commitmentAmountKes: number;
  notes: string;
}

export interface EndowmentApplicationData {
  motivationStatement: string;
  county: string;
  annualHouseholdIncomeKes: number;
  academicLevel: string;
  refereeName: string;
  refereePhone: string;
}
