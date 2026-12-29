/* S-1/S-8 · Loans come from the unified registry (src/data/loans.ts); next-due
   dates are derived from the demo clock so no instalment looks overdue. */
import { LEGACY_LOAN, WORK_LOAN } from "@/data/loans";
import { nextMonthlyDate, nextMonthlyDue } from "@/lib/demo-clock";

export type FinanceTxType =
  | "disbursement"
  | "repayment"
  | "advance"
  | "deposit"
  | "withdrawal"
  | "pay"
  | "commission"
  | "sos-contribution"
  | "sos-claim"
  | "transfer"
  | "refund";

export type FinanceTxStatus = "completed" | "pending" | "scheduled" | "failed";

export type FinanceTransaction = {
  id: string;
  at: string;
  type: FinanceTxType;
  title: string;
  counterparty: string;
  amountKes: number;
  channel: string;
  status: FinanceTxStatus;
  balanceAfterKes: number;
  ref: string;
  account: "wallet" | "virtual" | "loan" | "sos-fund";
};

export type LoanStatus = "disbursed" | "repaying" | "settled" | "overdue" | "written-off";

export type AmortRow = { period: number; date: string; instalmentKes: number; principalKes: number; balanceKes: number; status: "paid" | "due" | "scheduled" };

export type FinanceLoan = {
  id: string;
  ref: string;
  contractType: string;
  employer: string;
  principalKes: number;
  interestPct: number;
  totalRepayableKes: number;
  disbursedAt: string;
  repaymentModel: "fixed" | "payg" | "lump";
  termMonths: number;
  instalmentKes: number;
  nextInstalmentAt: string;
  balanceKes: number;
  repaidKes: number;
  status: LoanStatus;
  channel: string;
  schedule: AmortRow[];
};

export type FinanceAlert = {
  id: string;
  kind: "repayment-due" | "repayment-received" | "advance-eligible" | "statement-ready" | "virtual-credit" | "contribution-due" | "rate-change" | "overdue" | "sos-claim";
  title: string;
  body: string;
  at: string;
  priority: "info" | "warning" | "critical" | "positive";
  href: string;
  actionLabel: string;
  read: boolean;
  amountKes?: number;
};

export type AdvanceEligibility = {
  eligibleKes: number;
  maxTermMonths: number;
  ratePct: number;
  basedOn: string[];
  nextStep: string;
};

export const walletState = {
  balanceKes: 18450,
  savingsBalanceKes: 42000,
  pendingInKes: 6500,
  pendingOutKes: 0,
  todayNetKes: 6500,
  limitDailyKes: 150000,
  limitMonthlyKes: 500000,
  monthlyUsedKes: 63450,
  lastCreditAt: "02 Feb 2025 · 08:05 EAT",
};

export const virtualAccount = {
  bank: "Equity Bank",
  accountName: "Oscar Kipkania · WORKMO Virtual",
  accountMasked: "2201 •••• •••• 4190",
  currency: "KES",
  balanceKes: 32700,
  status: "active",
  issuedAt: "14 Aug 2024 · 13:22 EAT",
  salaryRedirect: true,
  sortCode: "EQBLKE068",
};

export const sosFundState = {
  balanceKes: 84600,
  contributionKes: 1500,
  cadence: "Monthly · 1st of the month",
  nextContributionAt: "01 Mar 2025 · 08:00 EAT",
  tier: "Full repatriation",
  tierCeilingKes: 250000,
  contributionsToDateKes: 21000,
  claimsPaidKes: 270000,
  status: "active",
};

export const advanceEligibility: AdvanceEligibility = {
  eligibleKes: 25000,
  maxTermMonths: 3,
  ratePct: 0,
  basedOn: ["Salary verified · KES 88,000 / month", "9 clean instalments on record", "No open default or arrears", "Employer confirmation current"],
  nextStep: "Choose amount and term, then confirm with your wallet PIN.",
};

export const financeTransactions: FinanceTransaction[] = [
  { id: "tx-01", at: "02 Feb 2025 · 08:05 EAT", type: "sos-contribution", title: "SOS fund monthly contribution", counterparty: "WORKMO SOS Fund", amountKes: -1500, channel: "M-Pesa Paybill 400200", status: "completed", balanceAfterKes: 18450, ref: "WM-SOS-2025-0312", account: "sos-fund" },
  { id: "tx-02", at: "01 Feb 2025 · 14:22 EAT", type: "deposit", title: "Deposit from M-Pesa", counterparty: "M-Pesa ••••072", amountKes: 6500, channel: "M-Pesa STK", status: "pending", balanceAfterKes: 19950, ref: "WM-TXN-2025-1204", account: "wallet" },
  { id: "tx-03", at: "28 Jan 2025 · 07:45 EAT", type: "repayment", title: "Cover instalment 1 of 3 received", counterparty: "Mombasa Port Logistics", amountKes: 15000, channel: "Equity Bank ••••4412", status: "completed", balanceAfterKes: 18450, ref: "WM-APP-2024-0881-LOCAL", account: "loan" },
  { id: "tx-04", at: "24 Jan 2025 · 10:30 EAT", type: "withdrawal", title: "Withdrawal to bank", counterparty: "Equity Bank ••••4412", amountKes: -12000, channel: "EFT", status: "completed", balanceAfterKes: 3450, ref: "WM-TXN-2025-1187", account: "wallet" },
  { id: "tx-05", at: "18 Jan 2025 · 16:12 EAT", type: "pay", title: "Payment — King's Supermarket", counterparty: "Till 884122", amountKes: -2450, channel: "Wallet", status: "completed", balanceAfterKes: 15450, ref: "WM-TXN-2025-1161", account: "wallet" },
  { id: "tx-06", at: "12 Jan 2025 · 09:15 EAT", type: "transfer", title: "Transfer to virtual account", counterparty: "Equity Virtual ••4190", amountKes: -8000, channel: "Internal ledger", status: "completed", balanceAfterKes: 17900, ref: "WM-TXN-2025-1144", account: "virtual" },
  { id: "tx-07", at: "08 Jan 2025 · 11:40 EAT", type: "commission", title: "Recruiter commission — referral", counterparty: "Ground recruiter · Faith Chebet", amountKes: 50, channel: "Internal ledger", status: "completed", balanceAfterKes: 25900, ref: "WM-COM-2025-0031", account: "wallet" },
  { id: "tx-08", at: "02 Jan 2025 · 08:05 EAT", type: "sos-contribution", title: "SOS fund monthly contribution", counterparty: "WORKMO SOS Fund", amountKes: -1500, channel: "M-Pesa Paybill 400200", status: "completed", balanceAfterKes: 25850, ref: "WM-SOS-2025-0301", account: "sos-fund" },
  { id: "tx-09", at: "28 Dec 2024 · 18:00 EAT", type: "deposit", title: "Salary deposit — Al Noor Facilities", counterparty: "Equity Bank ••••4412", amountKes: 88000, channel: "EFT credit", status: "completed", balanceAfterKes: 27350, ref: "WM-TXN-2024-1894", account: "virtual" },
  { id: "tx-10", at: "12 Dec 2024 · 14:02 EAT", type: "disbursement", title: "Local cover disbursement", counterparty: "Mombasa Port Logistics", amountKes: 45000, channel: "Equity Bank ••••4412", status: "completed", balanceAfterKes: 45000, ref: "WM-APP-2024-0881-LOCAL", account: "loan" },
  { id: "tx-11", at: "04 Dec 2024 · 10:35 EAT", type: "advance", title: "Quick advance — 2 months", counterparty: "WORKMO Treasury", amountKes: 20000, channel: "Virtual account", status: "completed", balanceAfterKes: 20000, ref: "WM-ADV-2024-0455", account: "loan" },
  { id: "tx-12", at: "21 Nov 2024 · 13:20 EAT", type: "sos-claim", title: "SOS claim — repatriation support", counterparty: "SOS Fund", amountKes: 84000, channel: "Internal ledger", status: "completed", balanceAfterKes: 0, ref: "WM-SOS-2024-0312", account: "sos-fund" },
  { id: "tx-13", at: "14 Oct 2024 · 09:40 EAT", type: "repayment", title: "Cover instalment 3 of 3 — Kakamega role", counterparty: "Kakamega Community Health", amountKes: 10000, channel: "KCB ••••9071", status: "completed", balanceAfterKes: 12800, ref: "WM-APP-2024-0601-LOCAL", account: "loan" },
  { id: "tx-14", at: "02 Oct 2024 · 08:05 EAT", type: "sos-contribution", title: "SOS fund monthly contribution", counterparty: "WORKMO SOS Fund", amountKes: -1500, channel: "M-Pesa Paybill 400200", status: "completed", balanceAfterKes: 22800, ref: "WM-SOS-2024-0288", account: "sos-fund" },
  { id: "tx-15", at: "12 Sep 2024 · 08:50 EAT", type: "disbursement", title: "Local cover disbursement", counterparty: "Kakamega Community Health", amountKes: 30000, channel: "KCB ••••9071", status: "completed", balanceAfterKes: 24300, ref: "WM-APP-2024-0601-LOCAL", account: "loan" },
];

export const financeLoans: FinanceLoan[] = [
  {
    id: "loan-01",
    ref: "WM-LON-2026-00241",
    contractType: "Local First-Month Cover",
    employer: "Mombasa Port Logistics",
    principalKes: 45000,
    interestPct: 0,
    totalRepayableKes: 45000,
    disbursedAt: "12 Dec 2024 · 14:02 EAT",
    repaymentModel: "fixed",
    termMonths: 3,
    instalmentKes: 15000,
    nextInstalmentAt: nextMonthlyDue(5),
    balanceKes: 30000,
    repaidKes: 15000,
    status: "repaying",
    channel: "Equity Bank ••••4412",
    schedule: [
      { period: 1, date: "05 Jan 2025", instalmentKes: 15000, principalKes: 15000, balanceKes: 30000, status: "paid" },
      { period: 2, date: nextMonthlyDate(5), instalmentKes: 15000, principalKes: 15000, balanceKes: 15000, status: "due" },
      { period: 3, date: "05 Feb 2027", instalmentKes: 15000, principalKes: 15000, balanceKes: 0, status: "scheduled" },
    ],
  },
  {
    id: "loan-02",
    ref: "WM-LON-2025-00098",
    contractType: "Customizable",
    employer: "Sakura Precision Works K.K.",
    principalKes: 120000,
    interestPct: 2.5,
    totalRepayableKes: 123000,
    disbursedAt: "02 Jan 2025 · 10:15 EAT",
    repaymentModel: "fixed",
    termMonths: 12,
    instalmentKes: 10250,
    nextInstalmentAt: nextMonthlyDue(10),
    balanceKes: 112750,
    repaidKes: 10250,
    status: "repaying",
    channel: "Virtual account ••4190",
    schedule: [
      { period: 1, date: "10 Jan 2025", instalmentKes: 10250, principalKes: 10250, balanceKes: 112750, status: "paid" },
      { period: 2, date: nextMonthlyDate(10), instalmentKes: 10250, principalKes: 10250, balanceKes: 102500, status: "due" },
      { period: 3, date: "10 Feb 2027", instalmentKes: 10250, principalKes: 10250, balanceKes: 92250, status: "scheduled" },
    ],
  },
  {
    id: "loan-03",
    ref: "WM-ADV-2024-0455",
    contractType: "Quick advance",
    employer: "WORKMO Treasury",
    principalKes: 20000,
    interestPct: 0,
    totalRepayableKes: 20000,
    disbursedAt: "04 Dec 2024 · 10:35 EAT",
    repaymentModel: "fixed",
    termMonths: 2,
    instalmentKes: 10000,
    nextInstalmentAt: nextMonthlyDue(10),
    balanceKes: 10000,
    repaidKes: 10000,
    status: "repaying",
    channel: "Virtual account ••4190",
    schedule: [
      { period: 1, date: "10 Jan 2025", instalmentKes: 10000, principalKes: 10000, balanceKes: 10000, status: "paid" },
      { period: 2, date: nextMonthlyDate(10), instalmentKes: 10000, principalKes: 10000, balanceKes: 0, status: "due" },
    ],
  },
  { id: "loan-04", ref: "WM-LON-2024-00098", contractType: "Local First-Month Cover", employer: "Kakamega Community Health", principalKes: 30000, interestPct: 0, totalRepayableKes: 30000, disbursedAt: "12 Sep 2024 · 08:50 EAT", repaymentModel: "fixed", termMonths: 3, instalmentKes: 10000, nextInstalmentAt: "Settled 14 Oct 2024", balanceKes: 0, repaidKes: 30000, status: "settled", channel: "KCB ••••9071", schedule: [{ period: 1, date: "12 Oct 2024", instalmentKes: 10000, principalKes: 10000, balanceKes: 20000, status: "paid" }, { period: 2, date: "12 Oct 2024", instalmentKes: 10000, principalKes: 10000, balanceKes: 10000, status: "paid" }, { period: 3, date: "14 Oct 2024", instalmentKes: 10000, principalKes: 10000, balanceKes: 0, status: "paid" }] },
  { id: "loan-05", ref: "WM-LON-2024-00077", contractType: "Local First-Month Cover", employer: "Mavoko Agro Processing", principalKes: 30000, interestPct: 0, totalRepayableKes: 30000, disbursedAt: "01 Aug 2024 · 08:30 EAT", repaymentModel: "fixed", termMonths: 3, instalmentKes: 10000, nextInstalmentAt: "Settled 02 Nov 2024", balanceKes: 0, repaidKes: 30000, status: "settled", channel: "Equity Bank ••••4412", schedule: [{ period: 1, date: "01 Sep 2024", instalmentKes: 10000, principalKes: 10000, balanceKes: 20000, status: "paid" }, { period: 2, date: "01 Oct 2024", instalmentKes: 10000, principalKes: 10000, balanceKes: 10000, status: "paid" }, { period: 3, date: "02 Nov 2024", instalmentKes: 10000, principalKes: 10000, balanceKes: 0, status: "paid" }] },
  { id: "loan-06", ref: "WM-LON-2023-00061", contractType: "Half-Half", employer: "Lake Region Deliveries", principalKes: 26000, interestPct: 1.5, totalRepayableKes: 26390, disbursedAt: "25 Apr 2023 · 08:00 EAT", repaymentModel: "fixed", termMonths: 3, instalmentKes: 8797, nextInstalmentAt: "Settled 22 Jul 2023", balanceKes: 0, repaidKes: 26390, status: "settled", channel: "M-Pesa ••••072", schedule: [{ period: 1, date: "25 May 2023", instalmentKes: 8797, principalKes: 8797, balanceKes: 17593, status: "paid" }, { period: 2, date: "25 Jun 2023", instalmentKes: 8797, principalKes: 8797, balanceKes: 8796, status: "paid" }, { period: 3, date: "22 Jul 2023", instalmentKes: 8796, principalKes: 8796, balanceKes: 0, status: "paid" }] },
  { id: "loan-07", ref: "WM-LON-2022-00044", contractType: "Local First-Month Cover", employer: "Bungoma Traders Ltd", principalKes: 24000, interestPct: 0, totalRepayableKes: 24000, disbursedAt: "22 Sep 2022 · 09:10 EAT", repaymentModel: "fixed", termMonths: 3, instalmentKes: 8000, nextInstalmentAt: "Settled 20 Dec 2022", balanceKes: 0, repaidKes: 24000, status: "settled", channel: "Equity Bank ••••2209", schedule: [{ period: 1, date: "22 Oct 2022", instalmentKes: 8000, principalKes: 8000, balanceKes: 16000, status: "paid" }, { period: 2, date: "22 Nov 2022", instalmentKes: 8000, principalKes: 8000, balanceKes: 8000, status: "paid" }, { period: 3, date: "20 Dec 2022", instalmentKes: 8000, principalKes: 8000, balanceKes: 0, status: "paid" }] },
  { id: "loan-08", ref: "WM-LON-2021-00033", contractType: "Total Cover", employer: "Al Noor Facilities", principalKes: 118000, interestPct: 2, totalRepayableKes: 120360, disbursedAt: "04 Oct 2021 · 09:20 EAT", repaymentModel: "fixed", termMonths: 12, instalmentKes: 10030, nextInstalmentAt: "Settled 02 Oct 2022", balanceKes: 0, repaidKes: 120360, status: "settled", channel: "Equity Bank ••••2209", schedule: [{ period: 1, date: "04 Nov 2021", instalmentKes: 10030, principalKes: 10030, balanceKes: 110330, status: "paid" }, { period: 2, date: "04 Dec 2021", instalmentKes: 10030, principalKes: 10030, balanceKes: 100300, status: "paid" }, { period: 3, date: "02 Oct 2022", instalmentKes: 10030, principalKes: 10030, balanceKes: 0, status: "paid" }] },
  { id: "loan-09", ref: "WM-LON-2021-00018", contractType: "Local First-Month Cover", employer: "Kapsabet Growers", principalKes: 22000, interestPct: 0, totalRepayableKes: 22000, disbursedAt: "13 Aug 2021 · 11:00 EAT", repaymentModel: "fixed", termMonths: 3, instalmentKes: 7333, nextInstalmentAt: "Settled 11 Nov 2021", balanceKes: 0, repaidKes: 22000, status: "settled", channel: "KCB ••••2138", schedule: [{ period: 1, date: "13 Sep 2021", instalmentKes: 7333, principalKes: 7333, balanceKes: 14667, status: "paid" }, { period: 2, date: "13 Oct 2021", instalmentKes: 7333, principalKes: 7333, balanceKes: 7334, status: "paid" }, { period: 3, date: "11 Nov 2021", instalmentKes: 7334, principalKes: 7334, balanceKes: 0, status: "paid" }] },
  { id: "loan-10", ref: "WM-LON-2020-00011", contractType: "Local First-Month Cover", employer: "Blue Reef Hotels", principalKes: 18000, interestPct: 0, totalRepayableKes: 18000, disbursedAt: "22 Sep 2020 · 08:40 EAT", repaymentModel: "fixed", termMonths: 3, instalmentKes: 6000, nextInstalmentAt: "Settled 19 Dec 2020", balanceKes: 0, repaidKes: 18000, status: "settled", channel: "M-Pesa ••••072", schedule: [{ period: 1, date: "22 Oct 2020", instalmentKes: 6000, principalKes: 6000, balanceKes: 12000, status: "paid" }, { period: 2, date: "22 Nov 2020", instalmentKes: 6000, principalKes: 6000, balanceKes: 6000, status: "paid" }, { period: 3, date: "19 Dec 2020", instalmentKes: 6000, principalKes: 6000, balanceKes: 0, status: "paid" }] },
  {
    id: "loan-11",
    ref: LEGACY_LOAN.id,
    contractType: LEGACY_LOAN.contractType,
    employer: "Riyadh hospitality · completed 2025",
    principalKes: LEGACY_LOAN.principalKes,
    interestPct: LEGACY_LOAN.interestPct,
    totalRepayableKes: LEGACY_LOAN.totalRepayableKes,
    disbursedAt: "04 Dec 2025 · 14:02 EAT",
    repaymentModel: "fixed",
    termMonths: 24,
    instalmentKes: LEGACY_LOAN.instalmentKes,
    nextInstalmentAt: nextMonthlyDue(LEGACY_LOAN.instalmentDayOfMonth ?? 14),
    balanceKes: LEGACY_LOAN.balanceKes,
    repaidKes: LEGACY_LOAN.repaidKes,
    status: "repaying",
    channel: "Equity Bank ••••4412",
    schedule: [
      { period: 1, date: "05 Feb 2026", instalmentKes: 15000, principalKes: 12400, balanceKes: 247600, status: "paid" },
      { period: 2, date: "05 Jun 2026", instalmentKes: 15000, principalKes: 35450, balanceKes: 212150, status: "paid" },
      { period: 3, date: "05 Nov 2026", instalmentKes: 15000, principalKes: 29400, balanceKes: LEGACY_LOAN.balanceKes, status: "paid" },
      { period: 4, date: nextMonthlyDate(14), instalmentKes: 15000, principalKes: 15000, balanceKes: 167750, status: "due" },
    ],
  },
  {
    id: "loan-12",
    ref: WORK_LOAN.id,
    contractType: WORK_LOAN.contractType,
    employer: WORK_LOAN.linkage.kind === "job" ? WORK_LOAN.linkage.employerName : "—",
    principalKes: WORK_LOAN.principalKes,
    interestPct: WORK_LOAN.interestPct,
    totalRepayableKes: WORK_LOAN.totalRepayableKes,
    disbursedAt: "Committed 25 Nov 2026 · 11:00 EAT",
    repaymentModel: "fixed",
    termMonths: 18,
    instalmentKes: WORK_LOAN.instalmentKes,
    nextInstalmentAt: "After first remittance · ~28 Feb 2027",
    balanceKes: WORK_LOAN.balanceKes,
    repaidKes: WORK_LOAN.repaidKes,
    status: "repaying",
    channel: "Salary remittance · auto",
    schedule: [
      { period: 1, date: "28 Mar 2027", instalmentKes: 15306, principalKes: 13240, balanceKes: 193400, status: "scheduled" },
      { period: 2, date: "28 Apr 2027", instalmentKes: 15306, principalKes: 13372, balanceKes: 180028, status: "scheduled" },
      { period: 3, date: "28 May 2027", instalmentKes: 15306, principalKes: 13503, balanceKes: 166525, status: "scheduled" },
    ],
  },
];

export const financeAlerts: FinanceAlert[] = [
  { id: "al-01", kind: "repayment-due", title: "Instalment due in 3 days", body: "KES 15,000 for the Mombasa Port Logistics cover loan is collected on 05 Feb at 07:00 EAT.", at: "02 Feb 2025 · 08:05 EAT", priority: "warning", href: "/finance/repayment", actionLabel: "Open repayment", read: false, amountKes: 15000 },
  { id: "al-02", kind: "virtual-credit", title: "Virtual account credited", body: "Salary credit of KES 88,000 from Al Noor Facilities landed in your virtual account.", at: "28 Dec 2024 · 18:00 EAT", priority: "positive", href: "/finance/account", actionLabel: "Open virtual account", read: false, amountKes: 88000 },
  { id: "al-03", kind: "advance-eligible", title: "Advance limit increased", body: "You can now borrow up to KES 25,000 in 1–3 months at 0% arrangement fee.", at: "09 Jan 2025 · 08:00 EAT", priority: "positive", href: "/finance/advances", actionLabel: "View advances", read: false, amountKes: 25000 },
  { id: "al-04", kind: "contribution-due", title: "SOS contribution scheduled", body: "KES 1,500 leaves M-Pesa Paybill 400200 on 01 Mar at 08:00 EAT.", at: "01 Feb 2025 · 08:05 EAT", priority: "info", href: "/finance/sos-fund", actionLabel: "Manage contribution", read: true, amountKes: 1500 },
  { id: "al-05", kind: "statement-ready", title: "January statement ready", body: "Wallet, virtual account and loan statement for January 2025 can be downloaded.", at: "20 Jan 2025 · 07:30 EAT", priority: "info", href: "/finance/statements", actionLabel: "Open statements", read: true },
  { id: "al-06", kind: "repayment-received", title: "Instalment received", body: "KES 15,000 received for cover instalment 1 of 3. No arrears on your record.", at: "28 Jan 2025 · 07:45 EAT", priority: "positive", href: "/finance/transactions", actionLabel: "View transaction", read: true, amountKes: 15000 },
  { id: "al-07", kind: "rate-change", title: "Wallet transfer limit raised", body: "Daily transfer cap increased from KES 100,000 to KES 150,000 after 6 clean months.", at: "14 Jan 2025 · 10:10 EAT", priority: "info", href: "/finance/wallet", actionLabel: "Open wallet", read: true },
  { id: "al-08", kind: "overdue", title: "Grace period used in December", body: "The 12 Dec instalment cleared on 19 Dec using the 7-day grace. No penalty was applied.", at: "19 Dec 2024 · 09:00 EAT", priority: "warning", href: "/finance/repayment", actionLabel: "Review schedule", read: true },
  { id: "al-09", kind: "sos-claim", title: "SOS claim settled", body: "KES 84,000 paid from the SOS fund for the Berlin medical incident.", at: "21 Nov 2024 · 13:20 EAT", priority: "positive", href: "/finance/sos-fund", actionLabel: "Open SOS fund", read: true, amountKes: 84000 },
  { id: "al-10", kind: "repayment-due", title: "Advance instalment due 10 Feb", body: "KES 10,000 final instalment for quick advance WM-ADV-2024-0455.", at: "01 Feb 2025 · 07:00 EAT", priority: "warning", href: "/finance/repayment", actionLabel: "Open repayment", read: false, amountKes: 10000 },
  { id: "al-11", kind: "statement-ready", title: "Q4 statement verified", body: "Your October–December statement is broker-verified against M-Pesa and bank history.", at: "08 Jan 2025 · 11:25 EAT", priority: "info", href: "/finance/statements", actionLabel: "Download", read: true },
  { id: "al-12", kind: "virtual-credit", title: "Salary redirect confirmed", body: "Al Noor Facilities salary now credits your WORKMO virtual account automatically.", at: "14 Aug 2024 · 13:22 EAT", priority: "positive", href: "/finance/account", actionLabel: "Open virtual account", read: true },
];

export const repaymentCurve = [
  { month: "Dec", repaid: 0, balance: 45000 },
  { month: "Jan", repaid: 15000, balance: 30000 },
  { month: "Feb", repaid: 30000, balance: 15000 },
  { month: "Mar", repaid: 45000, balance: 0 },
];

export const walletFlow = [
  { day: "Mon", credit: 6500, debit: 0 },
  { day: "Tue", credit: 0, debit: 2450 },
  { day: "Wed", credit: 0, debit: 8000 },
  { day: "Thu", credit: 50, debit: 0 },
  { day: "Fri", credit: 0, debit: 1500 },
  { day: "Sat", credit: 0, debit: 12000 },
  { day: "Sun", credit: 15000, debit: 0 },
];

export const financeSummary = {
  totalFinancedKes: 408000,
  totalRepaidKes: 321750,
  outstandingKes: 152750,
  walletBalanceKes: 18450,
  sosFundKes: 84600,
  advancesEligibleKes: 25000,
  nextInstalmentKes: 15000,
  nextInstalmentAt: "05 Feb 2025 · 07:00 EAT",
  repaymentModel: "Fixed · 3 equal instalments",
  arrearsKes: 0,
  monthsClean: 9,
  loanCount: 3,
  settledCount: 7,
};
