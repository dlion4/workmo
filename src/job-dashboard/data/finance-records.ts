export type RecordType =
  | "repayment"
  | "disbursement"
  | "advance"
  | "deposit"
  | "withdrawal"
  | "pay"
  | "sos-contribution"
  | "transfer"
  | "commission"
  | "refund";

export type RecordStatus = "initiated" | "pending" | "confirmed" | "failed";
export type RecordChannel = "M-Pesa" | "bank" | "virtual" | "internal";
export type ReconcileState = "SYNCED" | "DRIFT" | "STALE";

export type FinanceRecord = {
  id: string;
  at: string;
  dateKey: string;
  type: RecordType;
  ref: string;
  counterparty: string;
  amountKes: number;
  channel: RecordChannel;
  channelRef: string;
  status: RecordStatus;
  balanceAfterKes: number;
  sourceLabel: string;
  sourceHref: string;
  attributionKind: "loan" | "advance" | "application" | "sos" | "wallet" | "commission";
  attributionRef: string;
  reconciled: ReconcileState;
  attachedDocs: number;
};

export type JournalNote = {
  id: string;
  txRef: string;
  body: string;
  tags: string[];
  at: string;
};

export type ReconciliationChannel = {
  id: string;
  name: string;
  kind: RecordChannel;
  state: ReconcileState;
  lastImport: string;
  statementBalanceKes: number;
  ledgerBalanceKes: number;
  differenceKes: number;
  importer: string;
};

export type ReconciliationException = {
  id: string;
  txRef: string;
  description: string;
  amountKes: number;
  kind: "missing-statement" | "amount-mismatch" | "duplicate" | "unmatched-credit";
  status: "open" | "resolved";
  detected: string;
  resolution?: string;
};

export const typeLabels: Record<RecordType, string> = {
  repayment: "Repayment",
  disbursement: "Disbursement",
  advance: "Advance",
  deposit: "Deposit",
  withdrawal: "Withdrawal",
  pay: "Pay",
  "sos-contribution": "SOS contribution",
  transfer: "Transfer",
  commission: "Commission",
  refund: "Refund",
};

export const typeTones: Record<RecordType, string> = {
  repayment: "--contract-local-first",
  disbursement: "--brand-primary",
  advance: "--brand-accent",
  deposit: "--brand-secondary",
  withdrawal: "--brand-purple",
  pay: "--brand-info",
  "sos-contribution": "--brand-sos",
  transfer: "--app-saved",
  commission: "--app-completed",
  refund: "--brand-warning",
};

export const channelTones: Record<RecordChannel, string> = {
  "M-Pesa": "--brand-secondary",
  bank: "--brand-primary",
  virtual: "--brand-info",
  internal: "--app-saved",
};

export const financeRecords: FinanceRecord[] = [
  { id: "fr-01", at: "02 Feb 2025 · 08:05 EAT", dateKey: "2025-02", type: "sos-contribution", ref: "WM-SOS-2025-0312", counterparty: "WORKMO SOS Fund", amountKes: -1500, channel: "M-Pesa", channelRef: "SOK2V4H8KL", status: "confirmed", balanceAfterKes: 18450, sourceLabel: "SOS fund", sourceHref: "/finance/sos-fund", attributionKind: "sos", attributionRef: "WM-SOS-2025-0312", reconciled: "SYNCED", attachedDocs: 1 },
  { id: "fr-02", at: "01 Feb 2025 · 14:22 EAT", dateKey: "2025-02", type: "deposit", ref: "WM-TXN-2025-1204", counterparty: "M-Pesa ••••072", amountKes: 6500, channel: "M-Pesa", channelRef: "SOK9R1M2QW", status: "pending", balanceAfterKes: 19950, sourceLabel: "Wallet deposit", sourceHref: "/finance/deposits", attributionKind: "wallet", attributionRef: "WM-TXN-2025-1204", reconciled: "STALE", attachedDocs: 0 },
  { id: "fr-03", at: "28 Jan 2025 · 07:45 EAT", dateKey: "2025-01", type: "repayment", ref: "WM-APP-2024-0881-LOCAL", counterparty: "Mombasa Port Logistics", amountKes: 15000, channel: "bank", channelRef: "EQBL0044120128", status: "confirmed", balanceAfterKes: 18450, sourceLabel: "Cover instalment 1 of 3", sourceHref: "/finance/repayment", attributionKind: "loan", attributionRef: "WM-LON-2025-00123", reconciled: "SYNCED", attachedDocs: 2 },
  { id: "fr-04", at: "24 Jan 2025 · 10:30 EAT", dateKey: "2025-01", type: "withdrawal", ref: "WM-TXN-2025-1187", counterparty: "Equity Bank ••••4412", amountKes: -12000, channel: "bank", channelRef: "EQBL0044120124", status: "confirmed", balanceAfterKes: 3450, sourceLabel: "Wallet withdrawal", sourceHref: "/finance/withdrawals", attributionKind: "wallet", attributionRef: "WM-TXN-2025-1187", reconciled: "DRIFT", attachedDocs: 1 },
  { id: "fr-05", at: "18 Jan 2025 · 16:12 EAT", dateKey: "2025-01", type: "pay", ref: "WM-TXN-2025-1161", counterparty: "King's Supermarket · Till 884122", amountKes: -2450, channel: "internal", channelRef: "INT-884122-0118", status: "confirmed", balanceAfterKes: 15450, sourceLabel: "Wallet pay", sourceHref: "/finance/pay", attributionKind: "wallet", attributionRef: "WM-TXN-2025-1161", reconciled: "SYNCED", attachedDocs: 0 },
  { id: "fr-06", at: "12 Jan 2025 · 09:15 EAT", dateKey: "2025-01", type: "transfer", ref: "WM-TXN-2025-1144", counterparty: "Equity Virtual ••4190", amountKes: -8000, channel: "virtual", channelRef: "EQV-4190-0112", status: "confirmed", balanceAfterKes: 17900, sourceLabel: "Virtual account transfer", sourceHref: "/finance/account", attributionKind: "wallet", attributionRef: "WM-TXN-2025-1144", reconciled: "SYNCED", attachedDocs: 0 },
  { id: "fr-07", at: "08 Jan 2025 · 11:40 EAT", dateKey: "2025-01", type: "commission", ref: "WM-COM-2025-0031", counterparty: "Ground recruiter · Faith Chebet", amountKes: 50, channel: "internal", channelRef: "INT-COM-0031", status: "confirmed", balanceAfterKes: 25900, sourceLabel: "Recruiter commission", sourceHref: "/recruiter/wallet", attributionKind: "commission", attributionRef: "WM-REF-2024-0071", reconciled: "SYNCED", attachedDocs: 0 },
  { id: "fr-08", at: "02 Jan 2025 · 08:05 EAT", dateKey: "2025-01", type: "sos-contribution", ref: "WM-SOS-2025-0301", counterparty: "WORKMO SOS Fund", amountKes: -1500, channel: "M-Pesa", channelRef: "SOK1D5X7RT", status: "confirmed", balanceAfterKes: 25850, sourceLabel: "SOS fund", sourceHref: "/finance/sos-fund", attributionKind: "sos", attributionRef: "WM-SOS-2025-0301", reconciled: "SYNCED", attachedDocs: 1 },
  { id: "fr-09", at: "28 Dec 2024 · 18:00 EAT", dateKey: "2024-12", type: "deposit", ref: "WM-TXN-2024-1894", counterparty: "Al Noor Facilities · salary", amountKes: 88000, channel: "virtual", channelRef: "EQV-4190-1228", status: "confirmed", balanceAfterKes: 27350, sourceLabel: "Salary credit", sourceHref: "/finance/account", attributionKind: "application", attributionRef: "WM-APP-2025-0412", reconciled: "SYNCED", attachedDocs: 1 },
  { id: "fr-10", at: "12 Dec 2024 · 14:02 EAT", dateKey: "2024-12", type: "disbursement", ref: "WM-APP-2024-0881-LOCAL", counterparty: "Mombasa Port Logistics", amountKes: 45000, channel: "bank", channelRef: "EQBL0044121212", status: "confirmed", balanceAfterKes: 45000, sourceLabel: "Local cover disbursement", sourceHref: "/finance/repayment", attributionKind: "loan", attributionRef: "WM-LON-2025-00123", reconciled: "SYNCED", attachedDocs: 3 },
  { id: "fr-11", at: "04 Dec 2024 · 10:35 EAT", dateKey: "2024-12", type: "advance", ref: "WM-ADV-2024-0455", counterparty: "WORKMO Treasury", amountKes: 20000, channel: "virtual", channelRef: "EQV-4190-1204", status: "confirmed", balanceAfterKes: 20000, sourceLabel: "Quick advance", sourceHref: "/finance/advances", attributionKind: "advance", attributionRef: "WM-ADV-2024-0455", reconciled: "SYNCED", attachedDocs: 1 },
  { id: "fr-12", at: "21 Nov 2024 · 13:20 EAT", dateKey: "2024-11", type: "refund", ref: "WM-SOS-2024-0312", counterparty: "SOS Fund claim settlement", amountKes: 84000, channel: "internal", channelRef: "INT-SOS-0312", status: "confirmed", balanceAfterKes: 0, sourceLabel: "SOS claim", sourceHref: "/finance/sos-fund", attributionKind: "sos", attributionRef: "WM-SOS-2024-0312", reconciled: "DRIFT", attachedDocs: 2 },
  { id: "fr-13", at: "14 Oct 2024 · 09:40 EAT", dateKey: "2024-10", type: "repayment", ref: "WM-APP-2024-0601-LOCAL", counterparty: "Kakamega Community Health", amountKes: 10000, channel: "bank", channelRef: "KCB0090711014", status: "confirmed", balanceAfterKes: 12800, sourceLabel: "Cover instalment 3 of 3", sourceHref: "/finance/repayment", attributionKind: "loan", attributionRef: "WM-LON-2024-00098", reconciled: "SYNCED", attachedDocs: 1 },
  { id: "fr-14", at: "02 Oct 2024 · 08:05 EAT", dateKey: "2024-10", type: "sos-contribution", ref: "WM-SOS-2024-0288", counterparty: "WORKMO SOS Fund", amountKes: -1500, channel: "M-Pesa", channelRef: "SOK7P3L9VC", status: "confirmed", balanceAfterKes: 22800, sourceLabel: "SOS fund", sourceHref: "/finance/sos-fund", attributionKind: "sos", attributionRef: "WM-SOS-2024-0288", reconciled: "SYNCED", attachedDocs: 0 },
  { id: "fr-15", at: "12 Sep 2024 · 08:50 EAT", dateKey: "2024-09", type: "disbursement", ref: "WM-APP-2024-0601-LOCAL", counterparty: "Kakamega Community Health", amountKes: 30000, channel: "bank", channelRef: "KCB0090710912", status: "confirmed", balanceAfterKes: 24300, sourceLabel: "Local cover disbursement", sourceHref: "/finance/repayment", attributionKind: "loan", attributionRef: "WM-LON-2024-00098", reconciled: "SYNCED", attachedDocs: 2 },
  { id: "fr-16", at: "22 Jul 2024 · 08:05 EAT", dateKey: "2024-07", type: "repayment", ref: "WM-APP-2023-0244-LOCAL", counterparty: "Lake Region Deliveries", amountKes: 8667, channel: "M-Pesa", channelRef: "SOK4T8B2NE", status: "confirmed", balanceAfterKes: 21400, sourceLabel: "Cover instalment 2 of 3", sourceHref: "/finance/repayment", attributionKind: "loan", attributionRef: "WM-LON-2023-00061", reconciled: "SYNCED", attachedDocs: 1 },
  { id: "fr-17", at: "05 Jun 2024 · 08:10 EAT", dateKey: "2024-06", type: "sos-contribution", ref: "WM-SOS-2024-0154", counterparty: "WORKMO SOS Fund", amountKes: -1500, channel: "M-Pesa", channelRef: "SOK6J2A5DF", status: "confirmed", balanceAfterKes: 19900, sourceLabel: "SOS fund", sourceHref: "/finance/sos-fund", attributionKind: "sos", attributionRef: "WM-SOS-2024-0154", reconciled: "SYNCED", attachedDocs: 0 },
  { id: "fr-18", at: "21 May 2024 · 12:05 EAT", dateKey: "2024-05", type: "deposit", ref: "WM-TXN-2024-1440", counterparty: "M-Pesa ••••072", amountKes: 12000, channel: "M-Pesa", channelRef: "SOK3F7G1XB", status: "confirmed", balanceAfterKes: 17400, sourceLabel: "Wallet deposit", sourceHref: "/finance/deposits", attributionKind: "wallet", attributionRef: "WM-TXN-2024-1440", reconciled: "SYNCED", attachedDocs: 0 },
  { id: "fr-19", at: "01 May 2024 · 09:30 EAT", dateKey: "2024-05", type: "withdrawal", ref: "WM-TXN-2024-1418", counterparty: "M-Pesa ••••072", amountKes: -9000, channel: "M-Pesa", channelRef: "SOK8N4C6YT", status: "failed", balanceAfterKes: 5400, sourceLabel: "Wallet withdrawal", sourceHref: "/finance/withdrawals", attributionKind: "wallet", attributionRef: "WM-TXN-2024-1418", reconciled: "DRIFT", attachedDocs: 0 },
  { id: "fr-20", at: "14 Apr 2024 · 11:12 EAT", dateKey: "2024-04", type: "pay", ref: "WM-TXN-2024-1311", counterparty: "KPLC Paybill 444400", amountKes: -3200, channel: "M-Pesa", channelRef: "SOK5W9E3QZ", status: "confirmed", balanceAfterKes: 14400, sourceLabel: "Wallet pay", sourceHref: "/finance/pay", attributionKind: "wallet", attributionRef: "WM-TXN-2024-1311", reconciled: "SYNCED", attachedDocs: 1 },
  { id: "fr-21", at: "02 Apr 2024 · 08:05 EAT", dateKey: "2024-04", type: "sos-contribution", ref: "WM-SOS-2024-0112", counterparty: "WORKMO SOS Fund", amountKes: -1500, channel: "M-Pesa", channelRef: "SOK2K6R8HP", status: "confirmed", balanceAfterKes: 17600, sourceLabel: "SOS fund", sourceHref: "/finance/sos-fund", attributionKind: "sos", attributionRef: "WM-SOS-2024-0112", reconciled: "SYNCED", attachedDocs: 0 },
  { id: "fr-22", at: "18 Mar 2024 · 15:45 EAT", dateKey: "2024-03", type: "transfer", ref: "WM-TXN-2024-1188", counterparty: "Wallet → SOS fund", amountKes: -5000, channel: "internal", channelRef: "INT-SOS-0318", status: "confirmed", balanceAfterKes: 19100, sourceLabel: "Wallet transfer", sourceHref: "/finance/transfers", attributionKind: "wallet", attributionRef: "WM-TXN-2024-1188", reconciled: "SYNCED", attachedDocs: 0 },
  { id: "fr-23", at: "02 Mar 2024 · 08:05 EAT", dateKey: "2024-03", type: "sos-contribution", ref: "WM-SOS-2024-0078", counterparty: "WORKMO SOS Fund", amountKes: -1500, channel: "M-Pesa", channelRef: "SOK9V1Z4MN", status: "confirmed", balanceAfterKes: 24100, sourceLabel: "SOS fund", sourceHref: "/finance/sos-fund", attributionKind: "sos", attributionRef: "WM-SOS-2024-0078", reconciled: "STALE", attachedDocs: 0 },
  { id: "fr-24", at: "12 Feb 2024 · 10:22 EAT", dateKey: "2024-02", type: "deposit", ref: "WM-TXN-2024-0987", counterparty: "Equity Bank ••••4412", amountKes: 40000, channel: "bank", channelRef: "EQBL0044120212", status: "confirmed", balanceAfterKes: 25600, sourceLabel: "Bank deposit", sourceHref: "/finance/deposits", attributionKind: "wallet", attributionRef: "WM-TXN-2024-0987", reconciled: "SYNCED", attachedDocs: 1 },
  { id: "fr-25", at: "01 Feb 2024 · 08:05 EAT", dateKey: "2024-02", type: "sos-contribution", ref: "WM-SOS-2024-0044", counterparty: "WORKMO SOS Fund", amountKes: -1500, channel: "M-Pesa", channelRef: "SOK7L3B5RK", status: "confirmed", balanceAfterKes: 12500, sourceLabel: "SOS fund", sourceHref: "/finance/sos-fund", attributionKind: "sos", attributionRef: "WM-SOS-2024-0044", reconciled: "SYNCED", attachedDocs: 0 },
];

export const monthlyFlow = [
  { month: "Feb", inKes: 40000, outKes: 1500 },
  { month: "Mar", inKes: 0, outKes: 6500 },
  { month: "Apr", inKes: 0, outKes: 4700 },
  { month: "May", inKes: 12000, outKes: 9000 },
  { month: "Jun", inKes: 0, outKes: 1500 },
  { month: "Jul", inKes: 0, outKes: 8667 },
  { month: "Aug", inKes: 0, outKes: 0 },
  { month: "Sep", inKes: 30000, outKes: 0 },
  { month: "Oct", inKes: 0, outKes: 11500 },
  { month: "Nov", inKes: 84000, outKes: 0 },
  { month: "Dec", inKes: 153000, outKes: 8000 },
  { month: "Jan", inKes: 5050, outKes: 24150 },
].map((row) => ({ ...row, netKes: row.inKes - row.outKes }));

export const byTypeTotals: { type: RecordType; count: number; netKes: number }[] = [
  { type: "deposit", count: 5, netKes: 146500 },
  { type: "disbursement", count: 2, netKes: 75000 },
  { type: "sos-contribution", count: 7, netKes: -10500 },
  { type: "repayment", count: 3, netKes: 33667 },
  { type: "withdrawal", count: 2, netKes: -21000 },
  { type: "pay", count: 2, netKes: -5650 },
  { type: "advance", count: 1, netKes: 20000 },
  { type: "transfer", count: 2, netKes: -13000 },
  { type: "commission", count: 1, netKes: 50 },
  { type: "refund", count: 1, netKes: 84000 },
];

export const channelStats: { channel: RecordChannel; count: number; volumeKes: number; synced: number; total: number; state: ReconcileState }[] = [
  { channel: "M-Pesa", count: 12, volumeKes: 48750, synced: 11, total: 12, state: "DRIFT" },
  { channel: "bank", count: 6, volumeKes: 180000, synced: 5, total: 6, state: "SYNCED" },
  { channel: "virtual", count: 4, volumeKes: 116000, synced: 4, total: 4, state: "SYNCED" },
  { channel: "internal", count: 4, volumeKes: 103550, synced: 3, total: 4, state: "STALE" },
];

export const reconciliationChannels: ReconciliationChannel[] = [
  { id: "rc-01", name: "M-Pesa Daraja", kind: "M-Pesa", state: "DRIFT", lastImport: "01 Feb 2025 · 23:10 EAT", statementBalanceKes: 19950, ledgerBalanceKes: 18450, differenceKes: 1500, importer: "Daraja statement importer" },
  { id: "rc-02", name: "Equity Bank EFT", kind: "bank", state: "SYNCED", lastImport: "02 Feb 2025 · 05:00 EAT", statementBalanceKes: 32700, ledgerBalanceKes: 32700, differenceKes: 0, importer: "Partner bank API" },
  { id: "rc-03", name: "KCB Bank EFT", kind: "bank", state: "STALE", lastImport: "24 Jan 2025 · 05:00 EAT", statementBalanceKes: 12800, ledgerBalanceKes: 12800, differenceKes: 0, importer: "Partner bank API" },
  { id: "rc-04", name: "WORKMO virtual account", kind: "virtual", state: "SYNCED", lastImport: "02 Feb 2025 · 05:30 EAT", statementBalanceKes: 32700, ledgerBalanceKes: 32700, differenceKes: 0, importer: "Partner bank API" },
  { id: "rc-05", name: "SOS fund ledger", kind: "internal", state: "SYNCED", lastImport: "02 Feb 2025 · 08:10 EAT", statementBalanceKes: 84600, ledgerBalanceKes: 84600, differenceKes: 0, importer: "Internal double-entry" },
  { id: "rc-06", name: "Merchant wallet", kind: "internal", state: "STALE", lastImport: "28 Jan 2025 · 12:00 EAT", statementBalanceKes: 0, ledgerBalanceKes: 15450, differenceKes: 15450, importer: "Internal double-entry" },
];

export const reconciliationExceptions: ReconciliationException[] = [
  { id: "re-01", txRef: "WM-TXN-2025-1204", description: "M-Pesa credit pending settlement — statement shows value date 02 Feb, ledger holds pending.", amountKes: 6500, kind: "missing-statement", status: "open", detected: "02 Feb 2025 · 23:10 EAT" },
  { id: "re-02", txRef: "WM-TXN-2025-1187", description: "Withdrawal amount differs by KES 1,500 from the bank statement (fee not included in ledger).", amountKes: 1500, kind: "amount-mismatch", status: "open", detected: "02 Feb 2025 · 05:00 EAT" },
  { id: "re-03", txRef: "WM-SOS-2024-0312", description: "SOS claim settlement posted twice — one entry is a duplicate of the ledger credit.", amountKes: 84000, kind: "duplicate", status: "open", detected: "22 Nov 2024 · 09:00 EAT" },
  { id: "re-04", txRef: "WM-TXN-2024-1418", description: "Failed withdrawal still present on the M-Pesa statement with no ledger match.", amountKes: 9000, kind: "unmatched-credit", status: "open", detected: "02 May 2024 · 06:00 EAT" },
  { id: "re-05", txRef: "WM-TXN-2024-1188", description: "Merchant wallet last import is 5 days old — statement may be incomplete.", amountKes: 0, kind: "missing-statement", status: "open", detected: "29 Jan 2025 · 12:00 EAT" },
  { id: "re-06", txRef: "WM-ADV-2024-0455", description: "Advance disbursement matched against treasury statement.", amountKes: 20000, kind: "missing-statement", status: "resolved", detected: "05 Dec 2024 · 05:00 EAT", resolution: "Matched by treasury statement 04 Dec 2024" },
  { id: "re-07", txRef: "WM-TXN-2024-0987", description: "Bank deposit matched against Equity statement line.", amountKes: 40000, kind: "amount-mismatch", status: "resolved", detected: "13 Feb 2024 · 05:00 EAT", resolution: "Matched after fee exclusion" },
  { id: "re-08", txRef: "WM-SOS-2024-0154", description: "SOS contribution matched against M-Pesa statement.", amountKes: 1500, kind: "unmatched-credit", status: "resolved", detected: "06 Jun 2024 · 23:10 EAT", resolution: "Statement import completed" },
  { id: "re-09", txRef: "WM-TXN-2024-1311", description: "Utility payment matched against KPLC receipt.", amountKes: 3200, kind: "amount-mismatch", status: "resolved", detected: "15 Apr 2024 · 23:10 EAT", resolution: "Receipt attached and matched" },
  { id: "re-10", txRef: "WM-APP-2024-0601-LOCAL", description: "Cover disbursement matched against KCB statement.", amountKes: 30000, kind: "missing-statement", status: "resolved", detected: "13 Sep 2024 · 05:00 EAT", resolution: "Matched by bank statement" },
  { id: "re-11", txRef: "WM-TXN-2024-1440", description: "Deposit matched against M-Pesa statement.", amountKes: 12000, kind: "amount-mismatch", status: "resolved", detected: "22 May 2024 · 23:10 EAT", resolution: "Matched after fee exclusion" },
  { id: "re-12", txRef: "WM-COM-2025-0031", description: "Commission credit matched against internal ledger.", amountKes: 50, kind: "unmatched-credit", status: "resolved", detected: "09 Jan 2025 · 05:00 EAT", resolution: "Internal ledger matched" },
];

export const journalNotesSeed: JournalNote[] = [
  { id: "jn-01", txRef: "WM-APP-2024-0881-LOCAL", body: "Instalment 1 collected on the 5th as agreed with the finance officer.", tags: ["repayment", "on-time"], at: "28 Jan 2025 · 07:50 EAT" },
  { id: "jn-02", txRef: "WM-TXN-2025-1204", body: "M-Pesa deposit still pending — confirm value date before spending.", tags: ["deposit", "pending"], at: "01 Feb 2025 · 14:30 EAT" },
  { id: "jn-03", txRef: "WM-SOS-2025-0312", body: "Contribution keeps full-repatriation coverage active.", tags: ["sos", "coverage"], at: "02 Feb 2025 · 08:10 EAT" },
  { id: "jn-04", txRef: "WM-TXN-2025-1187", body: "Withdrawal used for February rent — keep the receipt for the statement.", tags: ["withdrawal", "rent"], at: "24 Jan 2025 · 10:45 EAT" },
  { id: "jn-05", txRef: "WM-ADV-2024-0455", body: "Advance cleared early after the salary landed — no penalty applied.", tags: ["advance", "early-clear"], at: "04 Jan 2025 · 09:00 EAT" },
  { id: "jn-06", txRef: "WM-SOS-2024-0312", body: "Claim covered the Berlin hospital bill — insurance refunded WORKMO directly.", tags: ["sos", "claim"], at: "22 Nov 2024 · 13:30 EAT" },
  { id: "jn-07", txRef: "WM-TXN-2024-1418", body: "Withdrawal failed because the M-Pesa line was locked — retried after PIN reset.", tags: ["withdrawal", "failed"], at: "02 May 2024 · 12:20 EAT" },
  { id: "jn-08", txRef: "WM-APP-2024-0601-LOCAL", body: "Third and final instalment for the Kakamega cover loan.", tags: ["repayment", "final"], at: "14 Oct 2024 · 09:50 EAT" },
  { id: "jn-09", txRef: "WM-COM-2025-0031", body: "Referral commission credited automatically on Rehema's first transaction.", tags: ["commission", "referral"], at: "08 Jan 2025 · 11:45 EAT" },
  { id: "jn-10", txRef: "WM-TXN-2024-1894", body: "Salary redirected to the virtual account — repayments collect from there.", tags: ["salary", "virtual"], at: "28 Dec 2024 · 18:10 EAT" },
  { id: "jn-11", txRef: "WM-TXN-2024-1188", body: "Moved KES 5,000 to the SOS fund before the January contribution.", tags: ["transfer", "sos"], at: "18 Mar 2024 · 15:50 EAT" },
  { id: "jn-12", txRef: "WM-TXN-2024-1311", body: "KPLC token purchase for the Bungoma house.", tags: ["pay", "utilities"], at: "14 Apr 2024 · 11:20 EAT" },
];

export const availableTags = ["repayment", "deposit", "sos", "claim", "advance", "withdrawal", "pay", "transfer", "commission", "salary", "rent", "utilities", "failed", "pending", "on-time", "final", "early-clear", "coverage", "virtual", "referral", "duplicate", "review"];
