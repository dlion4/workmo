/* My Placement (J-page · /app/placement) — the 24-month contract record.
   Everything derives from PLACEMENT (src/data/app-status.ts); no facts are
   re-typed here. Loan figures come from the unified registry (src/data/loans.ts). */

import { FINANCING, PLACEMENT, PROGRESS } from "@/data/app-status";
import { WORK_LOAN } from "@/data/loans";

export const PLACEMENT_PHASE = "approved-awaiting-departure" as const;

const START = new Date(PLACEMENT.startDate); // 15 Jan 2027
export const CONTRACT_START_ISO = PLACEMENT.startDate;
export const CONTRACT_END_ISO = "2029-01-15T09:00:00+03:00"; // START + 24 months

export function daysUntil(iso: string, now: Date = new Date()): number {
  return Math.max(0, Math.ceil((new Date(iso).getTime() - now.getTime()) / 86_400_000));
}

export function daysToDeparture(now: Date = new Date()): number {
  return daysUntil(PLACEMENT.startDate, now);
}

/** Month X of 24 — 0 while pre-departure, 1..24 once the contract has started. */
export function monthOfContract(now: Date = new Date()): number {
  const months = (now.getFullYear() - START.getFullYear()) * 12 + (now.getMonth() - START.getMonth());
  const elapsed = now.getDate() >= START.getDate() ? months : months - 1;
  return Math.min(24, Math.max(0, elapsed));
}

export const CONTRACT_TERMS = {
  role: PLACEMENT.jobTitle,
  employer: PLACEMENT.employerName,
  city: PLACEMENT.city,
  country: PLACEMENT.country,
  monthlySalaryKes: PLACEMENT.monthlySalaryKes,
  monthlySalarySar: 2_775,
  fxNote: "Fixed at contract signing · 1 SAR ≈ KES 34.6",
  hoursPerDay: 8,
  daysPerWeek: 6,
  weeklyRestDay: "Friday",
  annualLeaveDays: 21,
  leaveNote: "After each completed 12 months · plus Eid holidays per employer calendar",
  overtimeRule: "1.5× hourly rate, employer consent required",
  accommodation: "Employer-provided · shared staff compound near duty station",
  meals: "2 meals per shift provided on duty",
  probationDays: 90,
  noticePeriodDays: 60,
  durationMonths: 24,
  renewable: "Renewable once · same or revised terms, decided in the renewal window (month 22)",
  contractRef: "WM-CTR-00412",
};

export type PlacementDoc = {
  id: string;
  name: string;
  status: "ready" | "in-progress" | "pending" | "missing";
  detail: string;
  expires?: string;
  action: string;
  href: string;
};

export const PLACEMENT_DOCS: PlacementDoc[] = [
  { id: "DOC-0412-03", name: "Offer letter (e-sign)", status: "ready", detail: "Signed 20 Nov 2026 · countersigned by employer", action: "View", href: "/app/documents" },
  { id: "DOC-0412-01", name: "Gulf medical fitness", status: "ready", detail: "Certified 28 Nov 2026 · GAMCA centre, Nairobi", action: "View", href: "/app/documents" },
  { id: "DOC-0412-02", name: "Police clearance (DCI)", status: "ready", detail: "Issued 09 Dec 2026 · valid 6 months", action: "View", href: "/app/documents" },
  { id: "PLC-VISA-01", name: "Work visa (Saudi Arabia)", status: "ready", detail: "Issued 08 Dec 2026 · single-entry, converted to residency on arrival", expires: "2027-01-10", action: "View", href: "/app/documents" },
  { id: "PLC-IQAMA-01", name: "Residency permit (Iqama)", status: "pending", detail: "Employer files within 90 days of arrival · reminder set for month 1", expires: "2027-04-15", action: "Track", href: "/app/placement" },
  { id: "PLC-INS-01", name: "Insurance card (medical + injury)", status: "pending", detail: "Issued on departure · cover runs to contract end + 30 days", action: "Track", href: "/finance/protection" },
  { id: "DOC-PASS-01", name: "Passport validity", status: "ready", detail: "Valid to 22 Mar 2031 · more than 6 months beyond contract end", expires: "2031-03-22", action: "View", href: "/app/documents" },
];

export type PlacementContact = {
  id: string;
  name: string;
  role: string;
  org: string;
  phone: string;
  channel: "call" | "whatsapp" | "in-app";
  href?: string;
};

export const PLACEMENT_CONTACTS: PlacementContact[] = [
  { id: "CT-01", name: "Mohammed Al-Harbi", role: "Site supervisor", org: PLACEMENT.employerName, phone: "+966 55 000 4412", channel: "whatsapp" },
  { id: "CT-02", name: "Grace Njeri", role: "Workmo placement officer", org: "Workmo · Nairobi HQ", phone: "+254 711 000 123", channel: "in-app", href: "/app/communications" },
  { id: "CT-03", name: "Kenya Embassy — Riyadh", role: "Labour welfare desk", org: "Embassy of Kenya", phone: "+966 11 000 8890", channel: "call" },
  { id: "CT-04", name: "Workmo SOS line", role: "24/7 emergency", org: "Workmo Safety", phone: "0800 000 119", channel: "call", href: "/app/sos" },
];

export type PlacementEvent = {
  id: string;
  date: string;
  title: string;
  detail: string;
  kind: "milestone" | "document" | "money" | "travel";
  done: boolean;
};

export const PLACEMENT_TIMELINE: PlacementEvent[] = [
  { id: "PT-01", date: "2026-11-20", title: "Contract signed", detail: "Total Cover · offer letter e-signed by worker and employer.", kind: "milestone", done: true },
  { id: "PT-02", date: "2026-11-25", title: "Financing committed", detail: `${FINANCING.loanRef} · KES 246,000 upfront placement costs approved.`, kind: "money", done: true },
  { id: "PT-03", date: "2026-11-28", title: "Gulf medical passed", detail: "Medical fitness certificate certified in Nairobi.", kind: "document", done: true },
  { id: "PT-04", date: "2026-12-08", title: "Work visa issued", detail: "Single-entry work visa issued by employer's sponsor.", kind: "document", done: true },
  { id: "PT-05", date: "2026-12-15", title: "Flight booked", detail: "NBO → RUH · departure 15 Jan 2027, e-ticket in Documents.", kind: "travel", done: true },
  { id: "PT-06", date: "2027-01-15", title: "Departure", detail: "Fly to Riyadh · employer reception at King Khalid Intl.", kind: "travel", done: false },
  { id: "PT-07", date: "2027-04-15", title: "Probation ends (day 90)", detail: "Contract confirms automatically unless either side objects.", kind: "milestone", done: false },
  { id: "PT-08", date: "2027-02-28", title: "First remittance expected", detail: "First monthly wage remittance — loan repayments begin (auto).", kind: "money", done: false },
  { id: "PT-09", date: "2028-01-15", title: "Mid-contract review", detail: "Month 12 review · leave balance, salary review, welfare check.", kind: "milestone", done: false },
  { id: "PT-10", date: "2028-11-15", title: "Renewal window opens (month 22)", detail: "Employer's renewal or return decision — see End of Contract Center.", kind: "milestone", done: false },
  { id: "PT-11", date: "2029-01-15", title: "Contract ends", detail: "Clearance, final dues and repatriation per contract.", kind: "milestone", done: false },
];

/** Horizontal track ticks: position % across [start → end]. */
export const PLACEMENT_MILESTONES = [
  { id: "MS-01", label: "Departure", date: PLACEMENT.startDate, pct: 0 },
  { id: "MS-02", label: "1st remittance", date: "2027-02-28T09:00:00+03:00", pct: 4 },
  { id: "MS-03", label: "Probation ends", date: "2027-04-15T09:00:00+03:00", pct: 12.5 },
  { id: "MS-04", label: "Mid review", date: "2028-01-15T09:00:00+03:00", pct: 50 },
  { id: "MS-05", label: "Renewal window", date: "2028-11-15T09:00:00+03:00", pct: 91.5 },
  { id: "MS-06", label: "Contract end", date: CONTRACT_END_ISO, pct: 100 },
];

/** Money bridge — read-only mirror of the Finance dashboard (one registry). */
export const PLACEMENT_MONEY = {
  upcomingSalaryKes: PLACEMENT.monthlySalaryKes,
  firstPayday: "28 Feb 2027 (first remittance)",
  loanRef: WORK_LOAN.id,
  loanPrincipalKes: WORK_LOAN.principalKes,
  loanTotalRepayableKes: WORK_LOAN.totalRepayableKes,
  loanBalanceKes: WORK_LOAN.balanceKes,
  loanInstalmentKes: PROGRESS.nextInstalmentKes,
  repaymentTrigger: FINANCING.repaymentStartTrigger,
};
