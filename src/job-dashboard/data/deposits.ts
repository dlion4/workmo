export type DepositRail = "mpesa-stk" | "bank-eft" | "cash-agent" | "salary" | "wallet-p2p";
export type DepositDestination = "wallet" | "virtual";
export type DepositStatus = "initiated" | "pending" | "confirmed" | "failed";

export type DepositTimelineStep = {
  status: DepositStatus | "ledger-posted";
  at: string;
  note: string;
};

export type DepositRecord = {
  id: string;
  ref: string;
  ledgerRef: string;
  at: string;
  destination: DepositDestination;
  destinationLabel: string;
  rail: DepositRail;
  railLabel: string;
  amountKes: number;
  feeKes: number;
  netKes: number;
  status: DepositStatus;
  counterparty: string;
  channelRef: string;
  balanceAfterKes: number | null;
  phone?: string;
  bankName?: string;
  agentCode?: string;
  agentName?: string;
  note: string;
  failureReason?: string;
  failureAction?: string;
  canRetry: boolean;
  timeline: DepositTimelineStep[];
};

export type DepositRailSpec = {
  rail: DepositRail;
  label: string;
  icon: string;
  tone: string;
  eta: string;
  feeLabel: string;
  feeKind: "mpesa-tariff" | "flat" | "free";
  flatFeeKes?: number;
  minKes: number;
  maxKes: number;
  destinations: DepositDestination[];
  capability: "live" | "simulated";
  badge: string;
  summary: string;
  field: "phone" | "bank" | "agent" | "salary" | "member";
};

export function calcDepositFee(rail: DepositRail, amountKes: number): number {
  if (rail === "mpesa-stk") {
    if (amountKes <= 500) return 0;
    if (amountKes <= 2500) return 10;
    if (amountKes <= 5000) return 23;
    return 35;
  }
  if (rail === "cash-agent") return 20;
  return 0;
}

export type ScheduledDeposit = {
  id: string;
  title: string;
  destination: DepositDestination;
  destinationLabel: string;
  rail: DepositRail;
  railLabel: string;
  amountKes: number;
  cadence: "Monthly · 1st" | "Monthly · 28th" | "Bi-weekly · Fri" | "Weekly · Mon";
  nextRun: string;
  status: "active" | "paused";
  runsCompleted: number;
  ref: string;
  sourceLabel: string;
};

export type SalaryRedirectSummary = {
  employer: string;
  role: string;
  country: string;
  sharePct: number;
  expectedKes: number;
  payday: string;
  destinationLabel: string;
  status: "confirmed" | "awaiting-employer" | "paused";
  autoRepay: boolean;
  ref: string;
};

export const depositRailSpecs: DepositRailSpec[] = [
  {
    rail: "mpesa-stk",
    label: "M-Pesa STK Push",
    icon: "bi-phone",
    tone: "--brand-secondary",
    eta: "Under 60 seconds",
    feeLabel: "Standard M-Pesa tariff",
    feeKind: "mpesa-tariff",
    minKes: 50,
    maxKes: 150000,
    destinations: ["wallet", "virtual"],
    capability: "simulated",
    badge: "SIMULATED STK",
    summary: "Push an STK prompt to your Safaricom line and confirm with M-Pesa PIN.",
    field: "phone",
  },
  {
    rail: "bank-eft",
    label: "Bank EFT / PesaLink",
    icon: "bi-bank",
    tone: "--brand-primary",
    eta: "PesaLink instant · EFT 2–4 hrs",
    feeLabel: "KES 0 from WORKMO",
    feeKind: "free",
    minKes: 100,
    maxKes: 999999,
    destinations: ["wallet", "virtual"],
    capability: "simulated",
    badge: "SIMULATED BANK",
    summary: "Transfer from Equity, KCB, Co-op or any Kenyan bank using account details.",
    field: "bank",
  },
  {
    rail: "cash-agent",
    label: "Cash Agent",
    icon: "bi-shop",
    tone: "--brand-warning",
    eta: "5–15 minutes after agent posts",
    feeLabel: "KES 20 agent flat fee",
    feeKind: "flat",
    flatFeeKes: 20,
    minKes: 100,
    maxKes: 70000,
    destinations: ["wallet"],
    capability: "simulated",
    badge: "SIMULATED AGENT",
    summary: "Deposit cash at a WORKMO-approved agent; agent code posts to your wallet.",
    field: "agent",
  },
  {
    rail: "salary",
    label: "Salary Redirect",
    icon: "bi-building-check",
    tone: "--brand-accent",
    eta: "On payroll date",
    feeLabel: "Free",
    feeKind: "free",
    minKes: 1000,
    maxKes: 999999,
    destinations: ["virtual"],
    capability: "simulated",
    badge: "PAYROLL",
    summary: "Route employer payroll to your virtual account; can auto-sweep loan repayments.",
    field: "salary",
  },
  {
    rail: "wallet-p2p",
    label: "Member P2P (receive)",
    icon: "bi-people",
    tone: "--brand-purple",
    eta: "Instant internal ledger",
    feeLabel: "KES 0 internal fee",
    feeKind: "free",
    minKes: 50,
    maxKes: 70000,
    destinations: ["wallet"],
    capability: "simulated",
    badge: "INTERNAL",
    summary: "Request a WORKMO member to send funds directly into your wallet.",
    field: "member",
  },
];

export const depositDestinationMeta: Record<DepositDestination, { label: string; account: string; icon: string }> = {
  wallet: { label: "Workmo Wallet", account: "WM-WAL-0081", icon: "bi-wallet2" },
  virtual: { label: "Equity Virtual Account", account: "2201 •••• •••• 4190", icon: "bi-bank" },
};

export const depositStatusMeta: Record<DepositStatus, { label: string; tone: string }> = {
  initiated: { label: "Initiated", tone: "--brand-info" },
  pending: { label: "Pending", tone: "--brand-warning" },
  confirmed: { label: "Confirmed", tone: "--brand-secondary" },
  failed: { label: "Failed", tone: "--brand-danger" },
};

export const depositRecordsSeed: DepositRecord[] = [
  {
    id: "dep-001",
    ref: "WM-TXN-2025-1301",
    ledgerRef: "LDG-2025-9971",
    at: "02 Feb 2025 · 14:22 EAT",
    destination: "wallet",
    destinationLabel: "Workmo Wallet · WM-WAL-0081",
    rail: "mpesa-stk",
    railLabel: "M-Pesa STK Push",
    amountKes: 6500,
    feeKes: 35,
    netKes: 6465,
    status: "pending",
    counterparty: "Safaricom M-Pesa",
    channelRef: "SOK9R1M2QW",
    balanceAfterKes: null,
    phone: "+254 712 345 678",
    note: "STK prompt sent; awaiting M-Pesa callback.",
    canRetry: false,
    timeline: [
      { status: "initiated", at: "02 Feb 2025 · 14:21 EAT", note: "STK prompt triggered to +254 712 345 678." },
      { status: "pending", at: "02 Feb 2025 · 14:22 EAT", note: "Awaiting customer M-Pesa PIN confirmation." },
    ],
  },
  {
    id: "dep-002",
    ref: "WM-TXN-2025-1288",
    ledgerRef: "LDG-2025-9940",
    at: "01 Feb 2025 · 09:10 EAT",
    destination: "virtual",
    destinationLabel: "Equity Virtual ••4190",
    rail: "mpesa-stk",
    railLabel: "M-Pesa STK Push",
    amountKes: 12000,
    feeKes: 35,
    netKes: 11965,
    status: "confirmed",
    counterparty: "Safaricom M-Pesa",
    channelRef: "SOK8A4B9TT",
    balanceAfterKes: 44700,
    phone: "+254 712 345 678",
    note: "M-Pesa Paybill deposit confirmed by Daraja callback.",
    canRetry: false,
    timeline: [
      { status: "initiated", at: "01 Feb 2025 · 09:09 EAT", note: "STK prompt triggered." },
      { status: "pending", at: "01 Feb 2025 · 09:09 EAT", note: "Customer confirmed M-Pesa PIN." },
      { status: "confirmed", at: "01 Feb 2025 · 09:10 EAT", note: "M-Pesa callback confirmed payment." },
      { status: "ledger-posted", at: "01 Feb 2025 · 09:10 EAT", note: "Ledger posted · balance KES 44,700." },
    ],
  },
  {
    id: "dep-003",
    ref: "WM-TXN-2025-1261",
    ledgerRef: "LDG-2025-9892",
    at: "28 Jan 2025 · 16:40 EAT",
    destination: "wallet",
    destinationLabel: "Workmo Wallet · WM-WAL-0081",
    rail: "bank-eft",
    railLabel: "Bank EFT / PesaLink",
    amountKes: 25000,
    feeKes: 0,
    netKes: 25000,
    status: "confirmed",
    counterparty: "Equity Bank ••••4412",
    channelRef: "EQBL-FT-88012",
    balanceAfterKes: 18450,
    bankName: "Equity Bank",
    note: "PesaLink credit received from linked Equity account.",
    canRetry: false,
    timeline: [
      { status: "initiated", at: "28 Jan 2025 · 16:35 EAT", note: "Bank transfer instruction created." },
      { status: "pending", at: "28 Jan 2025 · 16:38 EAT", note: "PesaLink settlement in progress." },
      { status: "confirmed", at: "28 Jan 2025 · 16:40 EAT", note: "Bank credit confirmed." },
      { status: "ledger-posted", at: "28 Jan 2025 · 16:40 EAT", note: "Ledger posted · balance KES 18,450." },
    ],
  },
  {
    id: "dep-004",
    ref: "WM-TXN-2025-1244",
    ledgerRef: "LDG-2025-9850",
    at: "26 Jan 2025 · 11:05 EAT",
    destination: "wallet",
    destinationLabel: "Workmo Wallet · WM-WAL-0081",
    rail: "cash-agent",
    railLabel: "Cash Agent",
    amountKes: 3000,
    feeKes: 20,
    netKes: 2980,
    status: "confirmed",
    counterparty: "Agent Mercy Wanjiru · Bungoma Town",
    channelRef: "AG-KE-BGM-014",
    balanceAfterKes: 18450,
    agentCode: "AG-KE-BGM-014",
    agentName: "Mercy Wanjiru",
    note: "Cash deposit posted by approved WORKMO agent.",
    canRetry: false,
    timeline: [
      { status: "initiated", at: "26 Jan 2025 · 10:58 EAT", note: "Agent collected cash and opened deposit." },
      { status: "pending", at: "26 Jan 2025 · 11:00 EAT", note: "Agent receipt captured." },
      { status: "confirmed", at: "26 Jan 2025 · 11:05 EAT", note: "Agent float reconciled and deposit confirmed." },
      { status: "ledger-posted", at: "26 Jan 2025 · 11:05 EAT", note: "Ledger posted." },
    ],
  },
  {
    id: "dep-005",
    ref: "WM-TXN-2025-1220",
    ledgerRef: "LDG-2025-9811",
    at: "24 Jan 2025 · 08:30 EAT",
    destination: "virtual",
    destinationLabel: "Equity Virtual ••4190",
    rail: "salary",
    railLabel: "Salary Redirect",
    amountKes: 44000,
    feeKes: 0,
    netKes: 44000,
    status: "confirmed",
    counterparty: "Al Noor Facilities Co.",
    channelRef: "PAY-KSA-AN-2025-01",
    balanceAfterKes: 32700,
    note: "Salary credit (portion routed to virtual account per mandate).",
    canRetry: false,
    timeline: [
      { status: "initiated", at: "24 Jan 2025 · 08:00 EAT", note: "Payroll batch received from employer." },
      { status: "pending", at: "24 Jan 2025 · 08:15 EAT", note: "Payroll split applied by mandate." },
      { status: "confirmed", at: "24 Jan 2025 · 08:30 EAT", note: "Salary credit confirmed." },
      { status: "ledger-posted", at: "24 Jan 2025 · 08:30 EAT", note: "Ledger posted · balance KES 32,700." },
    ],
  },
  {
    id: "dep-006",
    ref: "WM-TXN-2025-1209",
    ledgerRef: "LDG-2025-9788",
    at: "22 Jan 2025 · 17:15 EAT",
    destination: "wallet",
    destinationLabel: "Workmo Wallet · WM-WAL-0081",
    rail: "wallet-p2p",
    railLabel: "Member P2P (receive)",
    amountKes: 4500,
    feeKes: 0,
    netKes: 4500,
    status: "confirmed",
    counterparty: "Faith Chebet · WM-WAL-0018",
    channelRef: "P2P-2025-0412",
    balanceAfterKes: 33722,
    note: "Member transfer received for shared transport contribution.",
    canRetry: false,
    timeline: [
      { status: "initiated", at: "22 Jan 2025 · 17:14 EAT", note: "P2P transfer initiated by Faith Chebet." },
      { status: "confirmed", at: "22 Jan 2025 · 17:15 EAT", note: "Internal ledger credited instantly." },
      { status: "ledger-posted", at: "22 Jan 2025 · 17:15 EAT", note: "Ledger posted." },
    ],
  },
  {
    id: "dep-007",
    ref: "WM-TXN-2025-1198",
    ledgerRef: "—",
    at: "21 Jan 2025 · 13:42 EAT",
    destination: "wallet",
    destinationLabel: "Workmo Wallet · WM-WAL-0081",
    rail: "mpesa-stk",
    railLabel: "M-Pesa STK Push",
    amountKes: 2000,
    feeKes: 10,
    netKes: 1990,
    status: "failed",
    counterparty: "Safaricom M-Pesa",
    channelRef: "SOK7M1Q9PL",
    balanceAfterKes: null,
    phone: "+254 712 345 678",
    note: "STK prompt timed out before PIN confirmation.",
    failureReason: "Customer did not enter M-Pesa PIN within 60 seconds.",
    failureAction: "Retry the STK push and confirm the prompt on your phone.",
    canRetry: true,
    timeline: [
      { status: "initiated", at: "21 Jan 2025 · 13:41 EAT", note: "STK prompt triggered." },
      { status: "pending", at: "21 Jan 2025 · 13:41 EAT", note: "Awaiting M-Pesa PIN." },
      { status: "failed", at: "21 Jan 2025 · 13:42 EAT", note: "Timed out — no PIN confirmation received." },
    ],
  },
  {
    id: "dep-008",
    ref: "WM-TXN-2025-1181",
    ledgerRef: "—",
    at: "19 Jan 2025 · 10:20 EAT",
    destination: "virtual",
    destinationLabel: "Equity Virtual ••4190",
    rail: "bank-eft",
    railLabel: "Bank EFT / PesaLink",
    amountKes: 15000,
    feeKes: 0,
    netKes: 15000,
    status: "failed",
    counterparty: "KCB Bank ••••9071",
    channelRef: "KCB-FT-55201",
    balanceAfterKes: null,
    bankName: "KCB Bank",
    note: "Bank transfer returned by sender bank.",
    failureReason: "Name mismatch: sender account name did not match WORKMO member profile.",
    failureAction: "Use a bank account in your name (Oscar Kipkania) or deposit via M-Pesa STK.",
    canRetry: true,
    timeline: [
      { status: "initiated", at: "19 Jan 2025 · 10:05 EAT", note: "EFT instruction received." },
      { status: "pending", at: "19 Jan 2025 · 10:12 EAT", note: "Compliance name-check in progress." },
      { status: "failed", at: "19 Jan 2025 · 10:20 EAT", note: "Returned — sender name mismatch." },
    ],
  },
  {
    id: "dep-009",
    ref: "WM-TXN-2025-1165",
    ledgerRef: "—",
    at: "17 Jan 2025 · 15:55 EAT",
    destination: "wallet",
    destinationLabel: "Workmo Wallet · WM-WAL-0081",
    rail: "cash-agent",
    railLabel: "Cash Agent",
    amountKes: 5000,
    feeKes: 20,
    netKes: 4980,
    status: "pending",
    counterparty: "Agent Kelvin Mutua · Eldoret",
    channelRef: "AG-KE-ELD-003",
    balanceAfterKes: null,
    agentCode: "AG-KE-ELD-003",
    agentName: "Kelvin Mutua",
    note: "Agent posted cash receipt; awaiting float reconciliation.",
    canRetry: false,
    timeline: [
      { status: "initiated", at: "17 Jan 2025 · 15:50 EAT", note: "Cash collected by agent." },
      { status: "pending", at: "17 Jan 2025 · 15:55 EAT", note: "Receipt uploaded; reconciliation pending." },
    ],
  },
  {
    id: "dep-010",
    ref: "WM-TXN-2025-1140",
    ledgerRef: "LDG-2025-9702",
    at: "15 Jan 2025 · 12:10 EAT",
    destination: "virtual",
    destinationLabel: "Equity Virtual ••4190",
    rail: "mpesa-stk",
    railLabel: "M-Pesa STK Push",
    amountKes: 8000,
    feeKes: 35,
    netKes: 7965,
    status: "confirmed",
    counterparty: "Safaricom M-Pesa",
    channelRef: "SOK6C2D1MM",
    balanceAfterKes: 24700,
    phone: "+254 712 345 678",
    note: "Top-up ahead of scheduled repayment sweep.",
    canRetry: false,
    timeline: [
      { status: "initiated", at: "15 Jan 2025 · 12:09 EAT", note: "STK prompt triggered." },
      { status: "pending", at: "15 Jan 2025 · 12:09 EAT", note: "PIN confirmed." },
      { status: "confirmed", at: "15 Jan 2025 · 12:10 EAT", note: "M-Pesa confirmed." },
      { status: "ledger-posted", at: "15 Jan 2025 · 12:10 EAT", note: "Ledger posted." },
    ],
  },
  {
    id: "dep-011",
    ref: "WM-TXN-2024-1894",
    ledgerRef: "LDG-2024-9501",
    at: "28 Dec 2024 · 18:00 EAT",
    destination: "virtual",
    destinationLabel: "Equity Virtual ••4190",
    rail: "salary",
    railLabel: "Salary Redirect",
    amountKes: 88000,
    feeKes: 0,
    netKes: 88000,
    status: "confirmed",
    counterparty: "Al Noor Facilities Co.",
    channelRef: "PAY-KSA-AN-2024-12",
    balanceAfterKes: 88000,
    note: "December payroll (full redirect) credited.",
    canRetry: false,
    timeline: [
      { status: "initiated", at: "28 Dec 2024 · 17:40 EAT", note: "Payroll batch received." },
      { status: "pending", at: "28 Dec 2024 · 17:55 EAT", note: "Mandate match confirmed." },
      { status: "confirmed", at: "28 Dec 2024 · 18:00 EAT", note: "Salary credited." },
      { status: "ledger-posted", at: "28 Dec 2024 · 18:00 EAT", note: "Ledger posted · balance KES 88,000." },
    ],
  },
  {
    id: "dep-012",
    ref: "WM-TXN-2024-1840",
    ledgerRef: "LDG-2024-9440",
    at: "22 Dec 2024 · 09:45 EAT",
    destination: "wallet",
    destinationLabel: "Workmo Wallet · WM-WAL-0081",
    rail: "wallet-p2p",
    railLabel: "Member P2P (receive)",
    amountKes: 1500,
    feeKes: 0,
    netKes: 1500,
    status: "confirmed",
    counterparty: "Rehema Milimo · WM-WAL-0104",
    channelRef: "P2P-2024-1190",
    balanceAfterKes: 6500,
    note: "Shared airtime/data contribution refund.",
    canRetry: false,
    timeline: [
      { status: "initiated", at: "22 Dec 2024 · 09:45 EAT", note: "P2P transfer initiated by Rehema Milimo." },
      { status: "confirmed", at: "22 Dec 2024 · 09:45 EAT", note: "Internal ledger credited instantly." },
      { status: "ledger-posted", at: "22 Dec 2024 · 09:45 EAT", note: "Ledger posted." },
    ],
  },
];

export const scheduledDepositsSeed: ScheduledDeposit[] = [
  {
    id: "sd-01",
    title: "Monthly M-Pesa top-up",
    destination: "wallet",
    destinationLabel: "Workmo Wallet · WM-WAL-0081",
    rail: "mpesa-stk",
    railLabel: "M-Pesa STK Push",
    amountKes: 5000,
    cadence: "Monthly · 1st",
    nextRun: "01 Mar 2025 · 08:00 EAT",
    status: "active",
    runsCompleted: 6,
    ref: "WM-SCH-DEP-001",
    sourceLabel: "M-Pesa ••••78",
  },
  {
    id: "sd-02",
    title: "Bi-weekly virtual account top-up",
    destination: "virtual",
    destinationLabel: "Equity Virtual ••4190",
    rail: "mpesa-stk",
    railLabel: "M-Pesa STK Push",
    amountKes: 3000,
    cadence: "Bi-weekly · Fri",
    nextRun: "07 Feb 2025 · 09:00 EAT",
    status: "active",
    runsCompleted: 4,
    ref: "WM-SCH-DEP-002",
    sourceLabel: "M-Pesa ••••78",
  },
  {
    id: "sd-03",
    title: "Salary redirect · Al Noor",
    destination: "virtual",
    destinationLabel: "Equity Virtual ••4190",
    rail: "salary",
    railLabel: "Salary Redirect",
    amountKes: 88000,
    cadence: "Monthly · 28th",
    nextRun: "28 Feb 2025 · 18:00 EAT",
    status: "active",
    runsCompleted: 3,
    ref: "WM-SCH-DEP-003",
    sourceLabel: "Al Noor Facilities Co.",
  },
  {
    id: "sd-04",
    title: "Weekly cash agent deposit",
    destination: "wallet",
    destinationLabel: "Workmo Wallet · WM-WAL-0081",
    rail: "cash-agent",
    railLabel: "Cash Agent",
    amountKes: 1500,
    cadence: "Weekly · Mon",
    nextRun: "Paused by member",
    status: "paused",
    runsCompleted: 2,
    ref: "WM-SCH-DEP-004",
    sourceLabel: "Agent · Bungoma Town",
  },
];

export const salaryRedirectSummary: SalaryRedirectSummary = {
  employer: "Al Noor Facilities Co.",
  role: "Facilities Technician",
  country: "Saudi Arabia",
  sharePct: 100,
  expectedKes: 88000,
  payday: "28th monthly",
  destinationLabel: "Equity Virtual ••4190",
  status: "confirmed",
  autoRepay: true,
  ref: "WM-PAY-2024-0081",
};
