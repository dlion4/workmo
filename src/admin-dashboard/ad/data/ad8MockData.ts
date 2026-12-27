export type TreasuryMovementKind = "deposit" | "withdrawal" | "transfer";
export type TreasuryRail = "mpesa" | "bank" | "virtual" | "internal";

export interface TreasuryMovement {
  id: string; // WM-TRX-2026-0001
  kind: TreasuryMovementKind;
  memberName: string;
  memberId: string;
  counterparty: string;
  rail: TreasuryRail;
  amountKes: number;
  feeKes: number;
  status: "pending" | "settled" | "rejected" | "failed";
  simulatedOutcome: string;
  createdAt: string;
  settledAt?: string;
  decidedBy?: string;
  reason?: string;
}

export interface PartnerBankBalance {
  id: string; // WM-BNK-KCB
  bank: string;
  paybill: string;
  accountNo: string;
  statementBalanceKes: number;
  ledgerBalanceKes: number;
  syncStatus: "SYNCED" | "DRIFT" | "STALE";
  lastSyncedAt: string;
}

export interface ReconciliationBreak {
  id: string; // WM-REC-2026-001
  rail: string;
  description: string;
  amountKes: number;
  state: "open" | "resolved";
  detectedAt: string;
}

export interface FloatLine {
  id: string;
  label: string;
  rail: TreasuryRail;
  availableKes: number;
  committedKes: number;
  floorKes: number;
}

const now = Date.now();
const ago = (h: number) => new Date(now - h * 3600_000).toISOString();

export const initialTreasuryMovements: TreasuryMovement[] = [
  { id: "WM-TRX-2026-0001", kind: "deposit", memberName: "Oscar Kipkania", memberId: "WM-MBR-00101", counterparty: "Equity Bank Kenya · Paybill 247247", rail: "bank", amountKes: 25000, feeKes: 0, status: "pending", simulatedOutcome: "Awaiting bank credit notification (SIMULATED)", createdAt: ago(1.5) },
  { id: "WM-TRX-2026-0002", kind: "deposit", memberName: "Zawadi Mutua", memberId: "WM-MBR-00104", counterparty: "M-Pesa 0701 654 321", rail: "mpesa", amountKes: 42000, feeKes: 0, status: "settled", simulatedOutcome: "STK push confirmed · ResultCode 0 (SIMULATED)", createdAt: ago(4), settledAt: ago(3.9), decidedBy: "Dr. Lilian Omolo" },
  { id: "WM-TRX-2026-0003", kind: "withdrawal", memberName: "Faith Chebet", memberId: "WM-MBR-00102", counterparty: "Equity Bank · 0110 2938 4710", rail: "bank", amountKes: 60000, feeKes: 150, status: "pending", simulatedOutcome: "Queued for EFT batch (SIMULATED)", createdAt: ago(2) },
  { id: "WM-TRX-2026-0004", kind: "withdrawal", memberName: "Dennis Mwangi", memberId: "WM-MBR-00107", counterparty: "M-Pesa 0720 334 556", rail: "mpesa", amountKes: 18000, feeKes: 30, status: "rejected", simulatedOutcome: "Blocked — wallet frozen by compliance", createdAt: ago(9), decidedBy: "Mercy Jepchumba", reason: "Wallet frozen pending contract dispute" },
  { id: "WM-TRX-2026-0005", kind: "withdrawal", memberName: "Beatrice Akinyi", memberId: "WM-MBR-00110", counterparty: "M-Pesa 0729 445 667", rail: "mpesa", amountKes: 9500, feeKes: 25, status: "settled", simulatedOutcome: "B2C payout accepted (SIMULATED)", createdAt: ago(6), settledAt: ago(5.8), decidedBy: "Dr. Lilian Omolo" },
  { id: "WM-TRX-2026-0006", kind: "transfer", memberName: "Rehema Milimo", memberId: "WM-MBR-00103", counterparty: "Wallet → Virtual Account WM-VAC-000103", rail: "internal", amountKes: 15000, feeKes: 0, status: "pending", simulatedOutcome: "Internal ledger transfer ready", createdAt: ago(3) },
  { id: "WM-TRX-2026-0007", kind: "transfer", memberName: "Geoffrey Wafula", memberId: "WM-MBR-00109", counterparty: "Co-operative Bank · 0110 9283 7465", rail: "bank", amountKes: 40000, feeKes: 120, status: "pending", simulatedOutcome: "Awaiting dual authorisation (4-eyes)", createdAt: ago(0.5) },
  { id: "WM-TRX-2026-0008", kind: "deposit", memberName: "Sharon Nyambura", memberId: "WM-MBR-00108", counterparty: "Family Bank · Paybill 222111", rail: "bank", amountKes: 14500, feeKes: 0, status: "settled", simulatedOutcome: "Credited to virtual account (SIMULATED)", createdAt: ago(12), settledAt: ago(11.5), decidedBy: "System (auto-match)" },
  { id: "WM-TRX-2026-0009", kind: "withdrawal", memberName: "Kevin Kipkemboi", memberId: "WM-MBR-00106", counterparty: "KCB · 1200 9384 71", rail: "bank", amountKes: 22000, feeKes: 150, status: "failed", simulatedOutcome: "EFT rejected by KCB — account name mismatch", createdAt: ago(20), decidedBy: "Dr. Lilian Omolo", reason: "Account locked pending credential audit" },
  { id: "WM-TRX-2026-0010", kind: "transfer", memberName: "Amani Wanjiku", memberId: "WM-MBR-00105", counterparty: "Virtual → M-Pesa 0798 123 456", rail: "mpesa", amountKes: 8500, feeKes: 25, status: "pending", simulatedOutcome: "Awaiting STK confirmation (SIMULATED)", createdAt: ago(0.8) },
  { id: "WM-TRX-2026-0011", kind: "deposit", memberName: "Moses Kiptoo", memberId: "WM-MBR-00111", counterparty: "Stanbic Bank · EFT", rail: "bank", amountKes: 35000, feeKes: 0, status: "settled", simulatedOutcome: "EFT credit matched (SIMULATED)", createdAt: ago(30), settledAt: ago(29), decidedBy: "System (auto-match)" },
  { id: "WM-TRX-2026-0012", kind: "withdrawal", memberName: "Halima Abdi", memberId: "WM-MBR-00112", counterparty: "DTB Kenya · 0549 1827 36", rail: "bank", amountKes: 12000, feeKes: 120, status: "pending", simulatedOutcome: "Queued for EFT batch (SIMULATED)", createdAt: ago(5) },
];

export const initialPartnerBanks: PartnerBankBalance[] = [
  { id: "WM-BNK-KCB", bank: "KCB Bank Kenya", paybill: "522522", accountNo: "1100 0293 8841", statementBalanceKes: 3120000, ledgerBalanceKes: 3120000, syncStatus: "SYNCED", lastSyncedAt: ago(0.2) },
  { id: "WM-BNK-EQT", bank: "Equity Bank Kenya", paybill: "247247", accountNo: "0110 2938 4710", statementBalanceKes: 2415000, ledgerBalanceKes: 2415000, syncStatus: "SYNCED", lastSyncedAt: ago(0.3) },
  { id: "WM-BNK-COOP", bank: "Co-operative Bank", paybill: "400200", accountNo: "0119 2837 4650", statementBalanceKes: 1186000, ledgerBalanceKes: 1200500, syncStatus: "DRIFT", lastSyncedAt: ago(1.1) },
  { id: "WM-BNK-NCBA", bank: "NCBA Bank Kenya", paybill: "885100", accountNo: "4482 0193 84", statementBalanceKes: 890000, ledgerBalanceKes: 890000, syncStatus: "SYNCED", lastSyncedAt: ago(0.4) },
  { id: "WM-BNK-ABSA", bank: "ABSA Bank Kenya", paybill: "303030", accountNo: "2039 4810 22", statementBalanceKes: 402000, ledgerBalanceKes: 402000, syncStatus: "STALE", lastSyncedAt: ago(26) },
];

export const initialReconBreaks: ReconciliationBreak[] = [
  { id: "WM-REC-2026-001", rail: "Co-operative Bank", description: "Statement credit KES 14,500 not matched to ledger (timeout retry)", amountKes: 14500, state: "open", detectedAt: ago(1.1) },
  { id: "WM-REC-2026-002", rail: "M-Pesa Daraja", description: "B2C Err-504 timeout on Batch #2026-02A — pending confirmation", amountKes: 14500, state: "open", detectedAt: ago(14) },
  { id: "WM-REC-2026-003", rail: "ABSA Bank", description: "Statement older than 24h — balance STALE, re-pull required", amountKes: 0, state: "open", detectedAt: ago(26) },
  { id: "WM-REC-2026-004", rail: "Virtual Custody", description: "Auto-sweep matched 8 of 8 accounts", amountKes: 0, state: "resolved", detectedAt: ago(36) },
];

export const initialFloatLines: FloatLine[] = [
  { id: "FLT-MPESA", label: "M-Pesa B2C Float · Paybill 522522", rail: "mpesa", availableKes: 1180000, committedKes: 286500, floorKes: 300000 },
  { id: "FLT-BANK", label: "Bank EFT Operating Pool", rail: "bank", availableKes: 4220000, committedKes: 1020000, floorKes: 1500000 },
  { id: "FLT-VIRT", label: "Virtual Custody (Member Wallets)", rail: "virtual", availableKes: 2575000, committedKes: 1640000, floorKes: 800000 },
];

/** Daily treasury flow, Mon–Sun (EAT). */
export const treasuryFlowSeed: { day: string; deposits: number; withdrawals: number; transfers: number }[] = [
  { day: "Mon", deposits: 412000, withdrawals: 288000, transfers: 196000 },
  { day: "Tue", deposits: 538000, withdrawals: 301000, transfers: 214000 },
  { day: "Wed", deposits: 476000, withdrawals: 322000, transfers: 188000 },
  { day: "Thu", deposits: 614000, withdrawals: 356000, transfers: 232000 },
  { day: "Fri", deposits: 702000, withdrawals: 411000, transfers: 265000 },
  { day: "Sat", deposits: 288000, withdrawals: 174000, transfers: 92000 },
  { day: "Sun", deposits: 164000, withdrawals: 96000, transfers: 61000 },
];
