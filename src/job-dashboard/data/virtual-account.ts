export type VirtualActivityType = "salary-credit" | "deposit" | "transfer-out" | "repayment-sweep" | "advance-credit" | "fee";

export type VirtualActivity = {
  id: string;
  at: string;
  type: VirtualActivityType;
  title: string;
  counterparty: string;
  channel: "EFT" | "M-Pesa" | "Internal" | "Payroll";
  amountKes: number;
  balanceAfterKes: number;
  status: "confirmed" | "pending" | "failed";
  ref: string;
  channelRef: string;
  note: string;
};

export type DepositInstruction = {
  id: string;
  rail: "mpesa" | "eft" | "salary" | "agent";
  title: string;
  badge: string;
  eta: string;
  fee: string;
  fields: { label: string; value: string; copyable?: boolean }[];
  note: string;
};

export type SalaryMandate = {
  id: string;
  employer: string;
  country: string;
  role: string;
  sharePct: number;
  expectedKes: number;
  payday: string;
  status: "confirmed" | "awaiting-employer" | "paused";
  confirmedAt: string;
  autoRepay: boolean;
  ref: string;
};

export type LinkedDestination = {
  id: string;
  type: "mpesa" | "bank" | "wallet" | "airtel";
  label: string;
  masked: string;
  holder: string;
  verified: boolean;
  adminGated: boolean;
  defaultPayout: boolean;
  dailyCapKes: number;
};

export type VirtualStatement = {
  id: string;
  period: string;
  openingKes: number;
  creditsKes: number;
  debitsKes: number;
  closingKes: number;
  txCount: number;
  status: "ready" | "generating";
  brokerVerified: boolean;
  ref: string;
};

export type VirtualAuditEntry = {
  id: string;
  at: string;
  actor: string;
  action: string;
  detail: string;
  ip: string;
};

export const virtualAccountProfile = {
  id: "VA-2024-0081",
  bankName: "Equity Bank Kenya",
  branchName: "Kimathi Virtual Branch",
  accountHolder: "Oscar Kipkania · WORKMO",
  accountNoMasked: "2201 •••• •••• 4190",
  accountNoFull: "22010819004190",
  sortCode: "EQBLKE068",
  swiftCode: "EQBLKENA",
  paybill: "247247",
  paybillAccount: "WM-VA-0081",
  currency: "KES" as const,
  balanceKes: 32700,
  pendingCreditsKes: 12000,
  monthInKes: 118000,
  monthOutKes: 85300,
  dailyTransferCapKes: 150000,
  status: "active" as const,
  issuedAt: "14 Aug 2024 · 13:22 EAT",
  autoSweepRepayment: true,
  lockedToMemberId: "WM-2024-0081",
};

export const depositInstructions: DepositInstruction[] = [
  {
    id: "dep-mpesa",
    rail: "mpesa",
    title: "M-Pesa Paybill to virtual account",
    badge: "Instant · SIMULATED",
    eta: "Under 60 seconds",
    fee: "Standard M-Pesa tariff",
    fields: [
      { label: "Paybill business no.", value: "247247", copyable: true },
      { label: "Account reference", value: "WM-VA-0081", copyable: true },
      { label: "Account name", value: "Oscar Kipkania · WORKMO" },
    ],
    note: "Credits appear in your virtual account and ledger automatically.",
  },
  {
    id: "dep-eft",
    rail: "eft",
    title: "Kenyan bank EFT / PesaLink",
    badge: "Same day · SIMULATED",
    eta: "PesaLink instant · EFT 2–4 hrs",
    fee: "KES 0 from WORKMO",
    fields: [
      { label: "Bank", value: "Equity Bank Kenya" },
      { label: "Account no.", value: "2201 •••• •••• 4190", copyable: false },
      { label: "Branch / sort code", value: "EQBLKE068", copyable: true },
      { label: "SWIFT (international)", value: "EQBLKENA", copyable: true },
    ],
    note: "Reveal your full account number above (2FA) before initiating an EFT.",
  },
  {
    id: "dep-salary",
    rail: "salary",
    title: "Employer salary / payroll credit",
    badge: "Auto-repay ready",
    eta: "On payroll date",
    fee: "Free",
    fields: [
      { label: "Payroll bank", value: "Equity Bank Kenya (068)" },
      { label: "Beneficiary", value: "Oscar Kipkania · WORKMO" },
      { label: "Payroll ref", value: "WM-VA-0081", copyable: true },
    ],
    note: "When salary lands, scheduled loan instalments sweep first and the rest stays yours.",
  },
];

export const virtualActivities: VirtualActivity[] = [
  { id: "va-01", at: "02 Feb 2025 · 09:10 EAT", type: "salary-credit", title: "Salary part-credit — Al Noor Facilities", counterparty: "Al Noor Facilities Co.", channel: "Payroll", amountKes: 44000, balanceAfterKes: 32700, status: "confirmed", ref: "WM-VTX-2025-0412", channelRef: "SWIFT-KSA-99182", note: "Mid-cycle allowance credited to virtual account." },
  { id: "va-02", at: "01 Feb 2025 · 16:40 EAT", type: "transfer-out", title: "Transfer out to M-Pesa", counterparty: "Oscar Kipkania · +254 7•• ••• •78", channel: "M-Pesa", amountKes: -11300, balanceAfterKes: -11300, status: "confirmed", ref: "WM-VTX-2025-0409", channelRef: "SOK9A1B2C3", note: "Family upkeep transfer — Bungoma." },
  { id: "va-03", at: "28 Jan 2025 · 07:45 EAT", type: "repayment-sweep", title: "Auto-sweep — Cover instalment 1 of 3", counterparty: "Loan WM-LON-2025-00123", channel: "Internal", amountKes: -15000, balanceAfterKes: 0, status: "confirmed", ref: "WM-VTX-2025-0388", channelRef: "INT-SWEEP-0128", note: "Automatic repayment from virtual balance." },
  { id: "va-04", at: "24 Jan 2025 · 13:15 EAT", type: "deposit", title: "M-Pesa Paybill deposit", counterparty: "M-Pesa ••••072", channel: "M-Pesa", amountKes: 12000, balanceAfterKes: 15000, status: "pending", ref: "WM-VTX-2025-0371", channelRef: "SOK8R2M4NV", note: "Pending partner-bank settlement confirmation." },
  { id: "va-05", at: "12 Jan 2025 · 09:15 EAT", type: "deposit", title: "Transfer from Workmo Wallet", counterparty: "Workmo Wallet", channel: "Internal", amountKes: 8000, balanceAfterKes: 3000, status: "confirmed", ref: "WM-VTX-2025-0340", channelRef: "INT-W2V-0112", note: "Top-up ahead of January loan sweep." },
  { id: "va-06", at: "28 Dec 2024 · 18:00 EAT", type: "salary-credit", title: "Salary deposit — Al Noor Facilities", counterparty: "Al Noor Facilities Co.", channel: "Payroll", amountKes: 88000, balanceAfterKes: 88000, status: "confirmed", ref: "WM-VTX-2024-1894", channelRef: "SWIFT-KSA-88412", note: "December payroll credit." },
  { id: "va-07", at: "28 Dec 2024 · 18:05 EAT", type: "transfer-out", title: "Transfer out to Equity Bank", counterparty: "Equity Bank •••• 4412", channel: "EFT", amountKes: -45000, balanceAfterKes: 43000, status: "confirmed", ref: "WM-VTX-2024-1895", channelRef: "EQBL0044121228", note: "Savings move to linked Equity account." },
  { id: "va-08", at: "15 Dec 2024 · 11:20 EAT", type: "transfer-out", title: "Transfer to Workmo Wallet", counterparty: "Workmo Wallet", channel: "Internal", amountKes: -20000, balanceAfterKes: 23000, status: "confirmed", ref: "WM-VTX-2024-1820", channelRef: "INT-V2W-1215", note: "Funded wallet for bill payments." },
  { id: "va-09", at: "04 Dec 2024 · 10:35 EAT", type: "advance-credit", title: "Quick advance credit", counterparty: "WORKMO Treasury", channel: "Internal", amountKes: 20000, balanceAfterKes: 43000, status: "confirmed", ref: "WM-ADV-2024-0455", channelRef: "INT-ADV-0455", note: "2-month advance disbursed to virtual account." },
  { id: "va-10", at: "28 Nov 2024 · 17:55 EAT", type: "salary-credit", title: "Salary deposit — Al Noor Facilities", counterparty: "Al Noor Facilities Co.", channel: "Payroll", amountKes: 88000, balanceAfterKes: 23000, status: "confirmed", ref: "WM-VTX-2024-1740", channelRef: "SWIFT-KSA-77210", note: "November payroll credit." },
  { id: "va-11", at: "10 Nov 2024 · 08:05 EAT", type: "repayment-sweep", title: "Auto-sweep — Kakamega cover final", counterparty: "Loan WM-LON-2024-00098", channel: "Internal", amountKes: -10000, balanceAfterKes: 13000, status: "confirmed", ref: "WM-VTX-2024-1690", channelRef: "INT-SWEEP-1110", note: "Final instalment cleared." },
  { id: "va-12", at: "01 Nov 2024 · 06:00 EAT", type: "fee", title: "Virtual account monthly ledger fee", counterparty: "Equity Virtual Ledger", channel: "Internal", amountKes: -180, balanceAfterKes: 23000, status: "confirmed", ref: "WM-VTX-2024-1644", channelRef: "INT-FEE-1101", note: "Partner-bank monthly maintenance." },
];

export const salaryMandates: SalaryMandate[] = [
  { id: "sm-01", employer: "Al Noor Facilities Co.", country: "Saudi Arabia", role: "Facilities Technician", sharePct: 100, expectedKes: 88000, payday: "28th monthly", status: "confirmed", confirmedAt: "14 Aug 2024 · 13:22 EAT", autoRepay: true, ref: "WM-PAY-2024-0081" },
  { id: "sm-02", employer: "Mombasa Port Logistics", country: "Kenya", role: "Heavy Truck Driver", sharePct: 50, expectedKes: 26000, payday: "5th monthly", status: "confirmed", confirmedAt: "16 Dec 2024 · 10:15 EAT", autoRepay: true, ref: "WM-PAY-2024-0412" },
  { id: "sm-03", employer: "Sakura Precision Works K.K.", country: "Japan", role: "Quality Inspector", sharePct: 60, expectedKes: 98400, payday: "25th monthly", status: "awaiting-employer", confirmedAt: "Pending placement start", autoRepay: true, ref: "WM-PAY-2025-0031" },
  { id: "sm-04", employer: "Kilimanjaro Logistics Ltd", country: "Kenya", role: "Warehouse Assistant", sharePct: 35, expectedKes: 14700, payday: "30th monthly", status: "paused", confirmedAt: "Paused by worker", autoRepay: false, ref: "WM-PAY-2025-0049" },
];

export const linkedDestinations: LinkedDestination[] = [
  { id: "ld-01", type: "mpesa", label: "Primary M-Pesa", masked: "+254 7•• ••• •78", holder: "BRIAN OTIENO", verified: true, adminGated: true, defaultPayout: true, dailyCapKes: 150000 },
  { id: "ld-02", type: "bank", label: "Equity Bank · Bungoma", masked: "•••• •••• 4412", holder: "BRIAN OTIENO", verified: true, adminGated: true, defaultPayout: false, dailyCapKes: 500000 },
  { id: "ld-03", type: "wallet", label: "Workmo Wallet", masked: "WM-WAL-0081", holder: "Oscar Kipkania", verified: true, adminGated: false, defaultPayout: false, dailyCapKes: 250000 },
  { id: "ld-04", type: "bank", label: "KCB Bank · Kakamega", masked: "•••• •••• 9071", holder: "BRIAN OTIENO", verified: true, adminGated: false, defaultPayout: false, dailyCapKes: 300000 },
  { id: "ld-05", type: "airtel", label: "Airtel Money backup", masked: "+254 73• ••• 176", holder: "BRIAN OTIENO", verified: false, adminGated: false, defaultPayout: false, dailyCapKes: 70000 },
  { id: "ld-06", type: "bank", label: "Co-operative Bank", masked: "•••• •••• 3310", holder: "BRIAN OTIENO", verified: true, adminGated: false, defaultPayout: false, dailyCapKes: 250000 },
  { id: "ld-07", type: "mpesa", label: "Esther Otieno · Next of kin", masked: "+254 733 ••• 176", holder: "ESTHER OTIENO", verified: true, adminGated: false, defaultPayout: false, dailyCapKes: 50000 },
  { id: "ld-08", type: "bank", label: "NCBA Loop Savings", masked: "•••• •••• 7820", holder: "BRIAN OTIENO", verified: true, adminGated: false, defaultPayout: false, dailyCapKes: 200000 },
  { id: "ld-09", type: "wallet", label: "WORKMO SOS Fund", masked: "WM-SOS-0081", holder: "Oscar Kipkania", verified: true, adminGated: false, defaultPayout: false, dailyCapKes: 50000 },
  { id: "ld-10", type: "bank", label: "Absa Bank Kenya", masked: "•••• •••• 6104", holder: "BRIAN OTIENO", verified: false, adminGated: false, defaultPayout: false, dailyCapKes: 150000 },
];

export const virtualStatements: VirtualStatement[] = [
  { id: "vs-01", period: "January 2025", openingKes: 23000, creditsKes: 20000, debitsKes: 15000, closingKes: 28000, txCount: 5, status: "ready", brokerVerified: true, ref: "WM-VSTM-2025-01" },
  { id: "vs-02", period: "December 2024", openingKes: 23000, creditsKes: 108000, debitsKes: 65000, closingKes: 66000, txCount: 8, status: "ready", brokerVerified: true, ref: "WM-VSTM-2024-12" },
  { id: "vs-03", period: "November 2024", openingKes: 13000, creditsKes: 88000, debitsKes: 10180, closingKes: 90820, txCount: 6, status: "ready", brokerVerified: true, ref: "WM-VSTM-2024-11" },
  { id: "vs-04", period: "October 2024", openingKes: 18500, creditsKes: 88000, debitsKes: 93500, closingKes: 13000, txCount: 7, status: "ready", brokerVerified: true, ref: "WM-VSTM-2024-10" },
  { id: "vs-05", period: "September 2024", openingKes: 14200, creditsKes: 118000, debitsKes: 113700, closingKes: 18500, txCount: 9, status: "ready", brokerVerified: true, ref: "WM-VSTM-2024-09" },
  { id: "vs-06", period: "August 2024", openingKes: 0, creditsKes: 52000, debitsKes: 37800, closingKes: 14200, txCount: 4, status: "ready", brokerVerified: true, ref: "WM-VSTM-2024-08" },
  { id: "vs-07", period: "July 2024", openingKes: 0, creditsKes: 0, debitsKes: 0, closingKes: 0, txCount: 0, status: "ready", brokerVerified: false, ref: "WM-VSTM-2024-07" },
  { id: "vs-08", period: "June 2024", openingKes: 0, creditsKes: 0, debitsKes: 0, closingKes: 0, txCount: 0, status: "ready", brokerVerified: false, ref: "WM-VSTM-2024-06" },
  { id: "vs-09", period: "May 2024", openingKes: 0, creditsKes: 0, debitsKes: 0, closingKes: 0, txCount: 0, status: "ready", brokerVerified: false, ref: "WM-VSTM-2024-05" },
  { id: "vs-10", period: "April 2024", openingKes: 0, creditsKes: 0, debitsKes: 0, closingKes: 0, txCount: 0, status: "ready", brokerVerified: false, ref: "WM-VSTM-2024-04" },
  { id: "vs-11", period: "March 2024", openingKes: 0, creditsKes: 0, debitsKes: 0, closingKes: 0, txCount: 0, status: "ready", brokerVerified: false, ref: "WM-VSTM-2024-03" },
  { id: "vs-12", period: "February 2024", openingKes: 0, creditsKes: 0, debitsKes: 0, closingKes: 0, txCount: 0, status: "ready", brokerVerified: false, ref: "WM-VSTM-2024-02" },
];

export const virtualAuditLog: VirtualAuditEntry[] = [
  { id: "vaa-01", at: "02 Feb 2025 · 09:10 EAT", actor: "System", action: "Salary credit posted", detail: "KES 44,000 from Al Noor Facilities Co. (SWIFT-KSA-99182)", ip: "Partner Bank API" },
  { id: "vaa-02", at: "01 Feb 2025 · 16:40 EAT", actor: "Oscar Kipkania", action: "Transfer out confirmed", detail: "KES 11,300 to M-Pesa ••••78 · wallet PIN verified", ip: "197.176.42.18" },
  { id: "vaa-03", at: "28 Jan 2025 · 07:45 EAT", actor: "System", action: "Auto-sweep collected", detail: "KES 15,000 swept to loan WM-LON-2025-00123", ip: "Scheduler" },
  { id: "vaa-04", at: "24 Jan 2025 · 13:15 EAT", actor: "Oscar Kipkania", action: "Account number revealed", detail: "2FA TOTP verified before displaying 2201••••4190", ip: "197.176.42.18" },
  { id: "vaa-05", at: "20 Jan 2025 · 07:35 EAT", actor: "Oscar Kipkania", action: "Statement downloaded", detail: "December 2024 virtual statement (PDF)", ip: "41.90.64.203" },
  { id: "vaa-06", at: "16 Dec 2024 · 10:15 EAT", actor: "Employer · Mombasa Port", action: "Salary mandate confirmed", detail: "50% salary redirect · auto-repay active", ip: "Employer portal" },
  { id: "vaa-07", at: "04 Dec 2024 · 10:35 EAT", actor: "Treasury", action: "Quick advance credited", detail: "KES 20,000 credited to virtual account", ip: "Internal ledger" },
  { id: "vaa-08", at: "18 Nov 2024 · 14:20 EAT", actor: "Oscar Kipkania", action: "Deposit QR generated", detail: "Shared M-Pesa Paybill 247247 instructions", ip: "197.176.42.18" },
  { id: "vaa-09", at: "14 Aug 2024 · 13:22 EAT", actor: "WORKMO", action: "Virtual account issued", detail: "Equity Bank Kenya · 2201••••4190 locked to WM-2024-0081", ip: "Provisioning" },
  { id: "vaa-10", at: "14 Aug 2024 · 13:25 EAT", actor: "Admin · Finance", action: "Salary redirect verified", detail: "Al Noor Facilities mandate 100% approved", ip: "Admin console" },
];

export const virtualCashflowChart = [
  { month: "Sep", credits: 118000, debits: 113700 },
  { month: "Oct", credits: 88000, debits: 93500 },
  { month: "Nov", credits: 88000, debits: 10180 },
  { month: "Dec", credits: 108000, debits: 65000 },
  { month: "Jan", credits: 20000, debits: 15000 },
  { month: "Feb", credits: 56000, debits: 11300 },
];
