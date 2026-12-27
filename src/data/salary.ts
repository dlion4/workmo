/* Salary & Remittances (F-page · /finance/salary) — the loop that drives the loan:
   employer pays -> worker remits home -> instalment is deducted. */

export const SALARY = {
  pastEmployer: "Al Noor Facilities Co.",
  pastMonthlyKes: 88_000,
  pastEnded: "Nov 2026",
  nextEmployer: "Gulf Star Security LLC",
  nextMonthlyKes: 96_000,
  nextMonthlySar: 2_775,
  nextStarts: "15 Jan 2027 (departure) · first pay 28 Feb 2027",
  paydayRule: "28th of every month · credited to your WORKMO virtual account / remittance",
  sarRate: 34.6,
};

export type Payslip = {
  id: string;
  period: string;
  employer: string;
  grossKes: number;
  deductions: { label: string; amountKes: number }[];
  netKes: number;
  status: "paid" | "projected";
  paidOn: string;
  loanLine?: string;
};

const deductionsFor = (paye: number) => [
  { label: "NSSF Tier I", amountKes: 1_080 },
  { label: "SHIF health", amountKes: 1_700 },
  { label: "Housing levy", amountKes: 440 },
  { label: "PAYE", amountKes: paye },
];

export const PAST_PAYSLIPS: Payslip[] = [
  { id: "PS-2026-11", period: "Nov 2026", employer: SALARY.pastEmployer, grossKes: 88_000, deductions: deductionsFor(12_133), netKes: 72_647, status: "paid", paidOn: "28 Nov 2026" },
  { id: "PS-2026-10", period: "Oct 2026", employer: SALARY.pastEmployer, grossKes: 88_000, deductions: deductionsFor(12_133), netKes: 72_647, status: "paid", paidOn: "28 Oct 2026" },
  { id: "PS-2026-09", period: "Sep 2026", employer: SALARY.pastEmployer, grossKes: 88_000, deductions: deductionsFor(12_133), netKes: 72_647, status: "paid", paidOn: "28 Sep 2026" },
  { id: "PS-2026-08", period: "Aug 2026", employer: SALARY.pastEmployer, grossKes: 88_000, deductions: deductionsFor(12_133), netKes: 72_647, status: "paid", paidOn: "28 Aug 2026" },
  { id: "PS-2026-07", period: "Jul 2026", employer: SALARY.pastEmployer, grossKes: 88_000, deductions: deductionsFor(12_133), netKes: 72_647, status: "paid", paidOn: "28 Jul 2026" },
];

export const UPCOMING_PAYSLIP: Payslip = {
  id: "PS-2027-02-PROJ",
  period: "Feb 2027 (projected)",
  employer: SALARY.nextEmployer,
  grossKes: 96_000,
  deductions: [
    { label: "Workmo loan instalment — WM-LON-2026-00412", amountKes: 15_306 },
    { label: "Remittance to family — Rose Kipkania", amountKes: 35_000 },
  ],
  netKes: 45_694,
  status: "projected",
  paidOn: "28 Feb 2027 · projected",
  loanLine: "Auto-deducted from first foreign remittance",
};

export type Remittance = {
  id: string;
  at: string;
  to: string;
  relation: string;
  amountKes: number;
  rate: string;
  feeKes: number;
  status: "delivered" | "in-transit" | "scheduled";
  channel: string;
  ref: string;
};

export const REMITTANCES: Remittance[] = [
  { id: "RM-2026-012", at: "10 Dec 2026", to: "Rose Kipkania", relation: "Mother · Bungoma", amountKes: 20_000, rate: "—", feeKes: 0, status: "delivered", channel: "Workmo wallet → M-Pesa", ref: "WM-RMT-2026-0312" },
  { id: "RM-2026-011", at: "28 Nov 2026", to: "Rose Kipkania", relation: "Mother · Bungoma", amountKes: 25_000, rate: "—", feeKes: 0, status: "delivered", channel: "Virtual account → bank", ref: "WM-RMT-2026-0298" },
  { id: "RM-2026-010", at: "28 Oct 2026", to: "Dennis Kipkania", relation: "Brother · student upkeep", amountKes: 10_000, rate: "—", feeKes: 0, status: "delivered", channel: "Workmo wallet → M-Pesa", ref: "WM-RMT-2026-0241" },
  { id: "RM-2026-009", at: "28 Sep 2026", to: "Rose Kipkania", relation: "Mother · Bungoma", amountKes: 25_000, rate: "—", feeKes: 0, status: "delivered", channel: "Virtual account → bank", ref: "WM-RMT-2026-0189" },
  { id: "RM-2027-001", at: "28 Feb 2027 (planned)", to: "Rose Kipkania", relation: "Mother · Bungoma", amountKes: 35_000, rate: "1 SAR ≈ KES 34.6", feeKes: 0, status: "scheduled", channel: "Riyadh salary remittance", ref: "WM-RMT-2027-0001" },
];

export type Beneficiary = {
  id: string;
  name: string;
  relation: string;
  location: string;
  sharePct: number;
  payoutTo: string;
  phone: string;
};

export const BENEFICIARIES: Beneficiary[] = [
  { id: "BEN-01", name: "Rose Kipkania", relation: "Mother", location: "Bungoma", sharePct: 60, payoutTo: "M-Pesa ••••072", phone: "+254 722 000 654" },
  { id: "BEN-02", name: "Dennis Kipkania", relation: "Brother · student", location: "Bungoma", sharePct: 40, payoutTo: "Equity Bank ••••2288", phone: "+254 733 000 981" },
];

export type FamilyDependent = {
  id: string;
  name: string;
  relation: string;
  cover: string;
  coverKes: number;
  status: "active" | "pending";
};

export const FAMILY_DEPENDENTS: FamilyDependent[] = [
  { id: "DEP-01", name: "Rose Kipkania", relation: "Mother", cover: "Family Guard · medical", coverKes: 100_000, status: "active" },
  { id: "DEP-02", name: "Dennis Kipkania", relation: "Brother", cover: "Family Guard · student", coverKes: 50_000, status: "active" },
];

export const SALARY_DISPUTES: { id: string; period: string; status: string; note: string }[] = [];
