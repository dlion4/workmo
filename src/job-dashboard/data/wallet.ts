export type WalletTxType =
  | "deposit"
  | "withdrawal"
  | "p2p-in"
  | "p2p-out"
  | "savings-in"
  | "savings-out"
  | "virtual-in"
  | "virtual-out"
  | "loan-disbursement"
  | "refund"
  | "pay"
  | "interest";

export type WalletActivity = {
  id: string;
  at: string;
  type: WalletTxType;
  title: string;
  counterparty: string;
  channel: "M-Pesa" | "Virtual Account" | "Bank EFT" | "Workmo Wallet" | "Savings Vault" | "Treasury";
  amountKes: number;
  balanceAfterKes: number;
  status: "confirmed" | "pending" | "failed";
  ref: string;
  ledgerRef: string;
  note: string;
};

export type SavingsGoal = {
  id: string;
  name: string;
  category: string;
  targetKes: number;
  currentKes: number;
  ratePct: number;
  targetDate: string;
  autoSaveKes: number;
  icon: string;
  tone: string;
  status: "active" | "completed" | "paused";
  lastDepositAt: string;
};

export type WorkmoMember = {
  id: string;
  walletId: string;
  name: string;
  county: string;
  role: string;
  initials: string;
  verified: boolean;
  lastSentAt?: string;
};

export type ScheduledTransfer = {
  id: string;
  title: string;
  kind: "savings-goal" | "savings-vault" | "virtual-account" | "p2p" | "linked-bank";
  destination: string;
  amountKes: number;
  cadence: "Monthly · 1st" | "Monthly · 28th" | "Bi-weekly · Fri" | "Weekly · Mon";
  nextRun: string;
  status: "active" | "paused";
  runsCompleted: number;
  ref: string;
};

export type WalletLimitRule = {
  key: "dailyTransfer" | "maxBalance" | "singleP2p" | "monthlyOutflow";
  label: string;
  limitKes: number;
  usedKes: number;
  adminConfigurable: boolean;
  note: string;
};

export type WalletAuditItem = {
  id: string;
  at: string;
  actor: string;
  action: string;
  ref: string;
  detail: string;
  ip: string;
};

export const walletTypeMeta: Record<WalletTxType, { label: string; tone: string }> = {
  deposit: { label: "Deposit", tone: "--brand-secondary" },
  withdrawal: { label: "Withdrawal", tone: "--brand-purple" },
  "p2p-in": { label: "Member credit", tone: "--brand-secondary" },
  "p2p-out": { label: "Member transfer", tone: "--brand-primary" },
  "savings-in": { label: "To savings", tone: "--brand-accent" },
  "savings-out": { label: "From savings", tone: "--brand-info" },
  "virtual-in": { label: "From virtual", tone: "--brand-info" },
  "virtual-out": { label: "To virtual", tone: "--brand-primary" },
  "loan-disbursement": { label: "Loan deposit", tone: "--brand-secondary" },
  refund: { label: "Refund", tone: "--brand-warning" },
  pay: { label: "Pay", tone: "--brand-info" },
  interest: { label: "Savings interest", tone: "--brand-secondary" },
};

export const walletProfileSeed = {
  walletId: "WM-WAL-0081",
  memberId: "WM-2024-0081",
  holderName: "Oscar Kipkania",
  phoneMasked: "+254 7•• ••• •78",
  balanceKes: 18450,
  pendingInKes: 6500,
  savingsBalanceKes: 42000,
  savingsRatePct: 6.5,
  savingsInterestEarnedKes: 1840,
  monthInKes: 54550,
  monthOutKes: 36100,
  linkedVirtualId: "VA-2024-0081",
  linkedVirtualLabel: "Equity Virtual ••4190",
  linkedVirtualBalanceKes: 32700,
  dailyTransferCapKes: 150000,
  dailyUsedKes: 12000,
  maxBalanceKes: 500000,
  singleP2pCapKes: 70000,
  monthlyOutflowCapKes: 500000,
  monthlyOutflowUsedKes: 63450,
  status: "active" as const,
  walletPinSet: true,
  twoFactorEnabled: true,
  whitelistOnly: true,
  lastCreditAt: "01 Feb 2025 · 14:22 EAT",
};

export const savingsGoalsSeed: SavingsGoal[] = [
  {
    id: "sg-01",
    name: "Bungoma Plot Deposit",
    category: "Land & housing",
    targetKes: 100000,
    currentKes: 24000,
    ratePct: 6.5,
    targetDate: "Dec 2025",
    autoSaveKes: 3500,
    icon: "bi-house-heart",
    tone: "--brand-primary",
    status: "active",
    lastDepositAt: "28 Jan 2025 · 08:00 EAT",
  },
  {
    id: "sg-02",
    name: "Emergency Family Buffer",
    category: "Safety net",
    targetKes: 30000,
    currentKes: 12000,
    ratePct: 6.5,
    targetDate: "Jun 2025",
    autoSaveKes: 2000,
    icon: "bi-shield-check",
    tone: "--brand-secondary",
    status: "active",
    lastDepositAt: "28 Jan 2025 · 08:02 EAT",
  },
  {
    id: "sg-03",
    name: "Japan Departure Gear",
    category: "Travel prep",
    targetKes: 25000,
    currentKes: 4500,
    ratePct: 6.5,
    targetDate: "Mar 2025",
    autoSaveKes: 1500,
    icon: "bi-airplane",
    tone: "--brand-accent",
    status: "active",
    lastDepositAt: "15 Jan 2025 · 10:30 EAT",
  },
  {
    id: "sg-04",
    name: "Eldoret Delivery Boda",
    category: "Side income",
    targetKes: 40000,
    currentKes: 1500,
    ratePct: 6.5,
    targetDate: "Oct 2025",
    autoSaveKes: 0,
    icon: "bi-bicycle",
    tone: "--brand-purple",
    status: "paused",
    lastDepositAt: "04 Jan 2025 · 14:15 EAT",
  },
];

export const walletActivitiesSeed: WalletActivity[] = [
  { id: "wa-01", at: "01 Feb 2025 · 14:22 EAT", type: "deposit", title: "M-Pesa top-up (pending settlement)", counterparty: "M-Pesa ••••072", channel: "M-Pesa", amountKes: 6500, balanceAfterKes: 24950, status: "pending", ref: "WM-TXN-2025-1204", ledgerRef: "LDG-2025-9901", note: "Pending Daraja confirmation callback." },
  { id: "wa-02", at: "31 Jan 2025 · 09:00 EAT", type: "interest", title: "January savings interest credit", counterparty: "WORKMO Savings Vault", channel: "Savings Vault", amountKes: 228, balanceAfterKes: 18450, status: "confirmed", ref: "WM-INT-2025-0131", ledgerRef: "LDG-2025-9870", note: "6.5% p.a. monthly interest payout (mock)." },
  { id: "wa-03", at: "28 Jan 2025 · 08:00 EAT", type: "savings-in", title: "Auto-save → Bungoma Plot Deposit", counterparty: "Savings Goal · sg-01", channel: "Savings Vault", amountKes: -3500, balanceAfterKes: 18222, status: "confirmed", ref: "WM-SAV-2025-0241", ledgerRef: "LDG-2025-9811", note: "Scheduled monthly savings transfer." },
  { id: "wa-04", at: "24 Jan 2025 · 10:30 EAT", type: "withdrawal", title: "Withdrawal to Equity Bank", counterparty: "Equity Bank ••••4412", channel: "Bank EFT", amountKes: -12000, balanceAfterKes: 21722, status: "confirmed", ref: "WM-TXN-2025-1187", ledgerRef: "LDG-2025-9740", note: "February house rent transfer." },
  { id: "wa-05", at: "22 Jan 2025 · 17:15 EAT", type: "p2p-in", title: "Received from Faith Chebet", counterparty: "WM-WAL-0018 · Faith Chebet", channel: "Workmo Wallet", amountKes: 4500, balanceAfterKes: 33722, status: "confirmed", ref: "WM-P2P-2025-0412", ledgerRef: "LDG-2025-9690", note: "Shared transport contribution — Bungoma." },
  { id: "wa-06", at: "18 Jan 2025 · 16:12 EAT", type: "pay", title: "Merchant pay — King's Supermarket", counterparty: "Till 884122", channel: "Workmo Wallet", amountKes: -2450, balanceAfterKes: 29222, status: "confirmed", ref: "WM-TXN-2025-1161", ledgerRef: "LDG-2025-9618", note: "Household supplies." },
  { id: "wa-07", at: "15 Jan 2025 · 12:10 EAT", type: "virtual-in", title: "Moved from Equity Virtual ••4190", counterparty: "VA-2024-0081", channel: "Virtual Account", amountKes: 20000, balanceAfterKes: 31672, status: "confirmed", ref: "WM-VTX-2025-0351", ledgerRef: "LDG-2025-9580", note: "Funded wallet from December salary." },
  { id: "wa-08", at: "12 Jan 2025 · 09:15 EAT", type: "virtual-out", title: "Moved to Equity Virtual ••4190", counterparty: "VA-2024-0081", channel: "Virtual Account", amountKes: -8000, balanceAfterKes: 11672, status: "confirmed", ref: "WM-TXN-2025-1144", ledgerRef: "LDG-2025-9520", note: "Topped up virtual account before sweep." },
  { id: "wa-09", at: "10 Jan 2025 · 14:40 EAT", type: "p2p-out", title: "Sent to Rehema Milimo", counterparty: "WM-WAL-0104 · Rehema Milimo", channel: "Workmo Wallet", amountKes: -3000, balanceAfterKes: 19672, status: "confirmed", ref: "WM-P2P-2025-0389", ledgerRef: "LDG-2025-9482", note: "Port gear split — Mombasa." },
  { id: "wa-10", at: "04 Jan 2025 · 11:20 EAT", type: "refund", title: "Medical attestation fee refund", counterparty: "WORKMO Facilitation", channel: "Treasury", amountKes: 2800, balanceAfterKes: 22672, status: "confirmed", ref: "WM-REF-2025-0109", ledgerRef: "LDG-2025-9410", note: "Duplicate clinic charge reversed." },
  { id: "wa-11", at: "28 Dec 2024 · 14:25 EAT", type: "loan-disbursement", title: "3-Month Short Loan deposit", counterparty: "WM-ADV-2025-0462", channel: "Treasury", amountKes: 15000, balanceAfterKes: 19872, status: "confirmed", ref: "WM-ADV-2025-0462", ledgerRef: "LDG-2024-9508", note: "Split portion routed to wallet." },
  { id: "wa-12", at: "19 Dec 2024 · 10:05 EAT", type: "savings-out", title: "Withdrew from Emergency Buffer", counterparty: "Savings Goal · sg-02", channel: "Savings Vault", amountKes: 5000, balanceAfterKes: 4872, status: "confirmed", ref: "WM-SAV-2024-0190", ledgerRef: "LDG-2024-9320", note: "December school transport." },
];

export const workmoMembers: WorkmoMember[] = [
  { id: "wm-01", walletId: "WM-WAL-0018", name: "Faith Chebet", county: "Bungoma", role: "Ground recruiter", initials: "FC", verified: true, lastSentAt: "22 Jan 2025" },
  { id: "wm-02", walletId: "WM-WAL-0104", name: "Rehema Milimo", county: "Mombasa", role: "Port logistics", initials: "HH", verified: true, lastSentAt: "10 Jan 2025" },
  { id: "wm-03", walletId: "WM-WAL-0042", name: "Mercy Wanjiru", county: "Nairobi", role: "Care assistant", initials: "MW", verified: true },
  { id: "wm-04", walletId: "WM-WAL-0091", name: "Kelvin Mutua", county: "Machakos", role: "Warehouse lead", initials: "KM", verified: true },
  { id: "wm-05", walletId: "WM-WAL-0117", name: "Aisha Noor", county: "Nairobi", role: "Hospitality", initials: "AN", verified: true },
  { id: "wm-06", walletId: "WM-WAL-0063", name: "Dennis Kiprop", county: "Trans-Nzoia", role: "Farm supervisor", initials: "DK", verified: true },
  { id: "wm-07", walletId: "WM-WAL-0055", name: "Grace Njeri", county: "Nakuru", role: "Quality inspector", initials: "GN", verified: true },
  { id: "wm-08", walletId: "WM-WAL-0077", name: "Samuel Ochieng", county: "Kisumu", role: "Delivery rider", initials: "SO", verified: true },
  { id: "wm-09", walletId: "WM-WAL-0129", name: "Zainab Ali", county: "Mombasa", role: "Front desk agent", initials: "ZA", verified: true },
  { id: "wm-10", walletId: "WM-WAL-0038", name: "Esther Nafula", county: "Kakamega", role: "Nursing assistant", initials: "EN", verified: true },
];

export const scheduledTransfersSeed: ScheduledTransfer[] = [
  { id: "st-01", title: "Salary split → Bungoma Plot", kind: "savings-goal", destination: "Bungoma Plot Deposit", amountKes: 3500, cadence: "Monthly · 28th", nextRun: "28 Feb 2025 · 08:00 EAT", status: "active", runsCompleted: 6, ref: "WM-SCH-2024-011" },
  { id: "st-02", title: "Monthly Emergency Buffer", kind: "savings-goal", destination: "Emergency Family Buffer", amountKes: 2000, cadence: "Monthly · 28th", nextRun: "28 Feb 2025 · 08:05 EAT", status: "active", runsCompleted: 5, ref: "WM-SCH-2024-018" },
  { id: "st-03", title: "Japan Departure Gear save", kind: "savings-goal", destination: "Japan Departure Gear", amountKes: 1500, cadence: "Bi-weekly · Fri", nextRun: "07 Feb 2025 · 09:00 EAT", status: "active", runsCompleted: 3, ref: "WM-SCH-2025-004" },
  { id: "st-04", title: "General Savings Vault sweep", kind: "savings-vault", destination: "WORKMO Savings Vault", amountKes: 5000, cadence: "Monthly · 1st", nextRun: "01 Mar 2025 · 07:30 EAT", status: "active", runsCompleted: 8, ref: "WM-SCH-2024-007" },
  { id: "st-05", title: "Esther Otieno · Family upkeep", kind: "p2p", destination: "Esther Otieno (+254 733 ••• 176)", amountKes: 6000, cadence: "Monthly · 1st", nextRun: "01 Mar 2025 · 08:00 EAT", status: "active", runsCompleted: 11, ref: "WM-SCH-2024-002" },
  { id: "st-06", title: "Equity Virtual repayment buffer", kind: "virtual-account", destination: "Equity Virtual ••4190", amountKes: 8000, cadence: "Monthly · 28th", nextRun: "28 Feb 2025 · 07:00 EAT", status: "active", runsCompleted: 4, ref: "WM-SCH-2024-029" },
  { id: "st-07", title: "Equity Bank rent transfer", kind: "linked-bank", destination: "Equity Bank ••••4412", amountKes: 12000, cadence: "Monthly · 1st", nextRun: "01 Mar 2025 · 10:00 EAT", status: "active", runsCompleted: 9, ref: "WM-SCH-2024-005" },
  { id: "st-08", title: "Eldoret Delivery Boda save", kind: "savings-goal", destination: "Eldoret Delivery Boda", amountKes: 1500, cadence: "Weekly · Mon", nextRun: "Paused by member", status: "paused", runsCompleted: 1, ref: "WM-SCH-2025-009" },
  { id: "st-09", title: "KCB SACCO contribution", kind: "linked-bank", destination: "KCB Bank ••••9071", amountKes: 2500, cadence: "Monthly · 28th", nextRun: "28 Feb 2025 · 11:00 EAT", status: "active", runsCompleted: 7, ref: "WM-SCH-2024-015" },
  { id: "st-10", title: "Faith Chebet · Chama pool", kind: "p2p", destination: "WM-WAL-0018 · Faith Chebet", amountKes: 2000, cadence: "Bi-weekly · Fri", nextRun: "Paused by member", status: "paused", runsCompleted: 4, ref: "WM-SCH-2024-024" },
];

export const walletAuditSeed: WalletAuditItem[] = [
  { id: "wau-01", at: "01 Feb 2025 · 14:22 EAT", actor: "System", action: "Deposit pending", ref: "WM-TXN-2025-1204", detail: "M-Pesa STK +KES 6,500 awaiting settlement.", ip: "Daraja Webhook" },
  { id: "wau-02", at: "31 Jan 2025 · 09:00 EAT", actor: "Treasury", action: "Interest posted", ref: "WM-INT-2025-0131", detail: "KES 228 (6.5% p.a. mock) credited to savings.", ip: "Scheduler" },
  { id: "wau-03", at: "28 Jan 2025 · 08:00 EAT", actor: "Scheduler", action: "Auto-save sweep", ref: "WM-SAV-2025-0241", detail: "KES 3,500 moved to Bungoma Plot Deposit.", ip: "Scheduler" },
  { id: "wau-04", at: "24 Jan 2025 · 10:30 EAT", actor: "Oscar Kipkania", action: "Withdrawal confirmed", ref: "WM-TXN-2025-1187", detail: "KES 12,000 → Equity ••••4412 · PIN + 2FA verified.", ip: "197.176.42.18" },
  { id: "wau-05", at: "22 Jan 2025 · 17:15 EAT", actor: "Faith Chebet", action: "P2P credit received", ref: "WM-P2P-2025-0412", detail: "+KES 4,500 from WM-WAL-0018.", ip: "Internal" },
  { id: "wau-06", at: "14 Jan 2025 · 11:22 EAT", actor: "Oscar Kipkania", action: "Daily cap raised", ref: "WM-2024-0081", detail: "Admin approved daily transfer cap → KES 150,000.", ip: "Admin Co-sign" },
  { id: "wau-07", at: "10 Jan 2025 · 14:40 EAT", actor: "Oscar Kipkania", action: "Member P2P sent", ref: "WM-P2P-2025-0389", detail: "KES 3,000 → WM-WAL-0104 (Rehema Milimo) · PIN verified.", ip: "197.176.42.18" },
  { id: "wau-08", at: "04 Jan 2025 · 11:20 EAT", actor: "Treasury", action: "Fee refund posted", ref: "WM-REF-2025-0109", detail: "+KES 2,800 duplicate medical charge reversed.", ip: "Internal" },
  { id: "wau-09", at: "28 Dec 2024 · 14:25 EAT", actor: "Treasury", action: "Loan disbursed", ref: "WM-ADV-2025-0462", detail: "+KES 15,000 credited from 3-Month Short Loan.", ip: "Internal" },
  { id: "wau-10", at: "22 Jun 2024 · 09:30 EAT", actor: "Oscar Kipkania", action: "Wallet PIN & 2FA set", ref: "WM-WAL-0081", detail: "4-digit PIN enrolled + TOTP 2FA enabled.", ip: "41.90.64.203" },
];

export const walletFlow7d = [
  { day: "Mon", inKes: 0, outKes: 2450 },
  { day: "Tue", inKes: 4500, outKes: 0 },
  { day: "Wed", inKes: 0, outKes: 3500 },
  { day: "Thu", inKes: 228, outKes: 0 },
  { day: "Fri", inKes: 0, outKes: 12000 },
  { day: "Sat", inKes: 6500, outKes: 0 },
  { day: "Sun", inKes: 0, outKes: 0 },
];

export const savingsGrowthChart = [
  { month: "Sep", balanceKes: 19500 },
  { month: "Oct", balanceKes: 25200 },
  { month: "Nov", balanceKes: 31000 },
  { month: "Dec", balanceKes: 34800 },
  { month: "Jan", balanceKes: 38500 },
  { month: "Feb", balanceKes: 42000 },
];

export const linkedWalletTargets = [
  { id: "lt-01", label: "Equity Bank ••••4412", type: "bank", verified: true, defaultPayout: true },
  { id: "lt-02", label: "Primary M-Pesa ••••78", type: "mpesa", verified: true, defaultPayout: false },
  { id: "lt-03", label: "KCB Bank ••••9071", type: "bank", verified: true, defaultPayout: false },
  { id: "lt-04", label: "Equity Virtual ••4190", type: "virtual", verified: true, defaultPayout: false },
];
