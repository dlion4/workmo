import type {
  LoanStatement,
  MonthlyAccountStatement,
  SosFundStatementRow,
  Statement,
  StatementAccessEvent,
  StatementAccount,
  StatementsDashboardData,
  TaxYearSummary,
} from "@/finance-dashboard/types/finance";

export const accountLabels: Record<StatementAccount, string> = {
  wallet: "Workmo Wallet · WM-WAL-0001",
  "virtual-account": "Equity Virtual Account · ••••4190",
  loan: "Loan · WM-LON-2025-00123",
  "sos-fund": "SOS Fund · WM-SOS-0081",
};

function statement(
  id: string,
  account: StatementAccount,
  periodLabel: string,
  from: string,
  to: string,
  opening: number,
  deposits: number,
  withdrawals: number,
  repayments: number,
  fees: number,
  txCount: number,
  status: Statement["status"],
  brokerVerified: boolean,
  hmac: string,
): Statement {
  const closing = opening + deposits - withdrawals - repayments - fees;
  return {
    id,
    account,
    accountLabel: accountLabels[account],
    periodLabel,
    from,
    to,
    openingKes: opening,
    closingKes: closing,
    txCount,
    status,
    generatedAt: `${to}T18:00:00+03:00`,
    brokerVerified,
    hmac,
    lines: [
      { label: "Opening balance", amountKes: opening, count: 0 },
      { label: "Deposits", amountKes: deposits, count: Math.max(1, Math.round(txCount * 0.35)) },
      { label: "Withdrawals", amountKes: withdrawals, count: Math.max(0, Math.round(txCount * 0.3)) },
      { label: "Repayments", amountKes: repayments, count: Math.max(0, Math.round(txCount * 0.2)) },
      { label: "Fees", amountKes: fees, count: Math.max(0, Math.round(txCount * 0.15)) },
      { label: "Closing balance", amountKes: closing, count: 0 },
    ],
  };
}

export const statementMocks: Statement[] = [
  statement("WM-STM-2026-0112", "wallet", "Dec 2026 (to date)", "2026-12-01", "2026-12-11", 21_300, 24_465, 15_000, 7_500, 315, 18, "generating", true, "hmac:9f2c…a41e"),
  statement("WM-STM-2026-0111", "wallet", "Nov 2026", "2026-11-01", "2026-11-30", 17_850, 46_200, 22_500, 15_000, 520, 31, "ready", true, "hmac:3b7d…e902"),
  statement("WM-STM-2026-0110", "virtual-account", "Nov 2026", "2026-11-01", "2026-11-30", 31_400, 85_000, 58_800, 15_000, 0, 22, "ready", true, "hmac:71aa…0c3f"),
  statement("WM-STM-2026-0109", "loan", "Nov 2026", "2026-11-01", "2026-11-30", 182_750, 0, 0, 15_000, 0, 3, "ready", true, "hmac:c41e…77b0"),
  statement("WM-STM-2026-0108", "sos-fund", "Nov 2026", "2026-11-01", "2026-11-30", 81_600, 1_500, 0, 0, 0, 1, "ready", false, "hmac:5e90…2d14"),
  statement("WM-STM-2026-0107", "wallet", "Oct 2026", "2026-10-01", "2026-10-31", 14_200, 41_750, 20_000, 15_000, 465, 27, "ready", true, "hmac:a83f…91c2"),
  statement("WM-STM-2026-0106", "virtual-account", "Oct 2026", "2026-10-01", "2026-10-31", 22_900, 85_000, 61_500, 15_000, 0, 20, "ready", true, "hmac:08bd…f6e1"),
  statement("WM-STM-2026-0105", "loan", "Oct 2026", "2026-10-01", "2026-10-31", 197_750, 0, 0, 15_000, 0, 3, "ready", true, "hmac:e2c7…4a58"),
  statement("WM-STM-2026-0104", "sos-fund", "Oct 2026", "2026-10-01", "2026-10-31", 80_100, 1_500, 0, 0, 0, 1, "ready", false, "hmac:66f1…b3d9"),
  statement("WM-STM-2026-0103", "wallet", "Q3 2026", "2026-07-01", "2026-09-30", 9_850, 118_400, 64_000, 45_000, 1_050, 84, "ready", true, "hmac:d9a2…17ce"),
  statement("WM-STM-2026-0102", "virtual-account", "Q3 2026", "2026-07-01", "2026-09-30", 12_300, 255_000, 199_400, 45_000, 0, 61, "failed", false, "hmac:—"),
  statement("WM-STM-2026-0101", "loan", "Q3 2026", "2026-07-01", "2026-09-30", 242_750, 0, 0, 45_000, 0, 9, "ready", true, "hmac:4c18…8e2a"),
];

export const loanStatements: LoanStatement[] = [
  {
    id: "WM-LON-2025-00123",
    title: "Total Cover · Riyadh hospitality",
    contract: "WM-CTR-A · fixed · 24 months",
    principalKes: 260_000,
    interestKes: 31_200,
    repaidKes: 108_450,
    balanceKes: 182_750,
    status: "repaying",
    events: [
      { date: "2025-12-04", label: "Disbursement · visa, ticket, medical", amountKes: 260_000, balanceKes: 260_000, kind: "disbursement" },
      { date: "2026-01-31", label: "Interest posted · 12% p.a.", amountKes: 2_600, balanceKes: 262_600, kind: "interest" },
      { date: "2026-02-05", label: "Repayment · Equity ••••4412", amountKes: 15_000, balanceKes: 247_600, kind: "repayment" },
      { date: "2026-06-05", label: "Repayment · M-Pesa STK", amountKes: 15_000, balanceKes: 212_150, kind: "repayment" },
      { date: "2026-11-05", label: "Repayment · Equity ••••4412", amountKes: 15_000, balanceKes: 182_750, kind: "repayment" },
    ],
  },
  {
    id: "WM-LON-2026-00241",
    title: "Local first-month cover · Mombasa Port Logistics",
    contract: "WM-CTR-LOCAL · fixed · 3 months",
    principalKes: 45_000,
    interestKes: 0,
    repaidKes: 15_000,
    balanceKes: 30_000,
    status: "repaying",
    events: [
      { date: "2026-11-02", label: "Disbursement · first-month expenses", amountKes: 45_000, balanceKes: 45_000, kind: "disbursement" },
      { date: "2026-12-05", label: "Repayment · salary deduction", amountKes: 15_000, balanceKes: 30_000, kind: "repayment" },
    ],
  },
  {
    id: "WM-ADV-2026-00087",
    title: "Salary advance · 2 months",
    contract: "WM-ADV · 0% fee",
    principalKes: 20_000,
    interestKes: 0,
    repaidKes: 20_000,
    balanceKes: 0,
    status: "settled",
    events: [
      { date: "2026-07-10", label: "Disbursement · M-Pesa B2C", amountKes: 20_000, balanceKes: 20_000, kind: "disbursement" },
      { date: "2026-08-05", label: "Repayment · wallet", amountKes: 10_000, balanceKes: 10_000, kind: "repayment" },
      { date: "2026-09-05", label: "Settlement · loan-free", amountKes: 10_000, balanceKes: 0, kind: "settlement" },
    ],
  },
];

export const virtualMonths: MonthlyAccountStatement[] = [
  { id: "VA-2026-11", month: "Nov 2026", creditsKes: 85_000, debitsKes: 73_800, closingKes: 42_600, txCount: 22 },
  { id: "VA-2026-10", month: "Oct 2026", creditsKes: 85_000, debitsKes: 76_500, closingKes: 31_400, txCount: 20 },
  { id: "VA-2026-09", month: "Sep 2026", creditsKes: 85_000, debitsKes: 80_100, closingKes: 22_900, txCount: 21 },
  { id: "VA-2026-08", month: "Aug 2026", creditsKes: 85_000, debitsKes: 82_300, closingKes: 18_000, txCount: 19 },
  { id: "VA-2026-07", month: "Jul 2026", creditsKes: 85_000, debitsKes: 82_000, closingKes: 15_300, txCount: 21 },
  { id: "VA-2026-06", month: "Jun 2026", creditsKes: 78_000, debitsKes: 75_700, closingKes: 12_300, txCount: 18 },
];

export const sosRows: SosFundStatementRow[] = [
  { id: "SOS-TX-0112", date: "2026-12-01", label: "Monthly contribution · wallet", kind: "contribution", amountKes: 1_500, balanceKes: 84_600 },
  { id: "SOS-TX-0111", date: "2026-11-01", label: "Monthly contribution · wallet", kind: "contribution", amountKes: 1_500, balanceKes: 83_100 },
  { id: "SOS-TX-0110", date: "2026-10-01", label: "Monthly contribution · wallet", kind: "contribution", amountKes: 1_500, balanceKes: 81_600 },
  { id: "SOS-TX-0109", date: "2026-09-14", label: "Claim · medical referral, Riyadh", kind: "claim", amountKes: 6_000, balanceKes: 80_100 },
  { id: "SOS-TX-0108", date: "2026-09-01", label: "Monthly contribution · wallet", kind: "contribution", amountKes: 1_500, balanceKes: 86_100 },
  { id: "SOS-TX-0107", date: "2026-08-01", label: "Monthly contribution · wallet", kind: "contribution", amountKes: 1_500, balanceKes: 84_600 },
];

export const taxYears: TaxYearSummary[] = [
  { year: 2026, interestPaidKes: 26_400, feesPaidKes: 3_115, savingsInterestKes: 1_840, realizedKes: -27_675, status: "draft" },
  { year: 2025, interestPaidKes: 4_800, feesPaidKes: 1_260, savingsInterestKes: 420, realizedKes: -5_640, status: "ready" },
];

const at = (day: number, hour: number, minute: number) =>
  `2026-12-${String(day).padStart(2, "0")}T${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}:00+03:00`;

export const accessMocks: StatementAccessEvent[] = [
  { id: "ACC-STM-3021", at: at(11, 9, 40), actor: "Oscar Kipkania", action: "Generation queued · wallet Dec 2026", ref: "WM-STM-2026-0112", channel: "web", tone: "gold" },
  { id: "ACC-STM-3020", at: at(10, 18, 2), actor: "Oscar Kipkania", action: "Downloaded PDF · wallet Nov 2026", ref: "WM-STM-2026-0111", channel: "export", tone: "blue" },
  { id: "ACC-STM-3019", at: at(10, 17, 55), actor: "WORKMO ledger", action: "HMAC signature verified", ref: "WM-STM-2026-0111", channel: "system", tone: "green" },
  { id: "ACC-STM-3018", at: at(9, 12, 14), actor: "Oscar Kipkania", action: "Share link created · 48h expiry", ref: "WM-STM-2026-0110", channel: "share", tone: "gold" },
  { id: "ACC-STM-3017", at: at(8, 8, 30), actor: "Faith Chebet", action: "Viewed shared statement", ref: "WM-STM-2026-0110", channel: "share", tone: "blue" },
  { id: "ACC-STM-3016", at: at(7, 16, 45), actor: "WORKMO ledger", action: "Generation failed · bank feed gap", ref: "WM-STM-2026-0102", channel: "system", tone: "red" },
  { id: "ACC-STM-3015", at: at(6, 10, 5), actor: "Oscar Kipkania", action: "Downloaded XLSX · loan Nov 2026", ref: "WM-STM-2026-0109", channel: "export", tone: "blue" },
  { id: "ACC-STM-3014", at: at(5, 14, 22), actor: "Oscar Kipkania", action: "KRA summary draft opened · 2026", ref: "TAX-2026", channel: "web", tone: "blue" },
  { id: "ACC-STM-3013", at: at(4, 9, 0), actor: "WORKMO ledger", action: "Monthly statements issued", ref: "BATCH-2026-11", channel: "system", tone: "green" },
  { id: "ACC-STM-3012", at: at(3, 11, 37), actor: "Oscar Kipkania", action: "Share link revoked", ref: "WM-STM-2026-0106", channel: "share", tone: "red" },
];

export const initialStatementsDashboard: StatementsDashboardData = {
  summary: { generatedYear: 41, lastStatement: "Nov 2026", queued: 1, verifiedPct: 75, updatedAt: at(11, 9, 40) },
  statements: statementMocks,
  loans: loanStatements,
  virtualMonths,
  sosRows,
  taxYears,
  access: accessMocks,
};
