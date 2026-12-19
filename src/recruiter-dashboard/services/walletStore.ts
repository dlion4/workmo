// src/services/walletStore.ts — LocalStorage persistence for R-4 Payment Wallet
import {
  MOCK_COMMISSIONS,
  MOCK_PAYOUTS,
  MOCK_WALLET_LEDGER,
  MOCK_WALLET_SUMMARY,
} from "../data/mockRecruiter";
import type {
  CommissionEntry,
  PayoutEntry,
  WalletLedgerEntry,
  WalletSummary,
} from "../types/workmo";

const SUMMARY_KEY = "workmo_r4_wallet_summary_v1";
const PAYOUTS_KEY = "workmo_r4_wallet_payouts_v1";
const COMMISSIONS_KEY = "workmo_r4_wallet_commissions_v1";
const LEDGER_KEY = "workmo_r4_wallet_ledger_v1";

export function loadWalletSummary(): WalletSummary {
  try {
    const raw = window.localStorage.getItem(SUMMARY_KEY);
    if (raw) {
      return { ...MOCK_WALLET_SUMMARY, ...(JSON.parse(raw) as Partial<WalletSummary>) };
    }
  } catch {
    // ignore storage errors
  }
  return { ...MOCK_WALLET_SUMMARY };
}

export function saveWalletSummary(summary: WalletSummary): void {
  try {
    window.localStorage.setItem(SUMMARY_KEY, JSON.stringify(summary));
  } catch {
    // ignore
  }
}

export function loadWalletPayouts(): PayoutEntry[] {
  try {
    const raw = window.localStorage.getItem(PAYOUTS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PayoutEntry[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // ignore
  }
  return MOCK_PAYOUTS.map((p) => ({ ...p }));
}

export function saveWalletPayouts(payouts: PayoutEntry[]): void {
  try {
    window.localStorage.setItem(PAYOUTS_KEY, JSON.stringify(payouts));
  } catch {
    // ignore
  }
}

export function loadWalletCommissions(): CommissionEntry[] {
  try {
    const raw = window.localStorage.getItem(COMMISSIONS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as CommissionEntry[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // ignore
  }
  return MOCK_COMMISSIONS.map((c) => ({ ...c }));
}

export function saveWalletCommissions(items: CommissionEntry[]): void {
  try {
    window.localStorage.setItem(COMMISSIONS_KEY, JSON.stringify(items));
  } catch {
    // ignore
  }
}

export function loadWalletLedger(): WalletLedgerEntry[] {
  try {
    const raw = window.localStorage.getItem(LEDGER_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as WalletLedgerEntry[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // ignore
  }
  return MOCK_WALLET_LEDGER.map((e) => ({ ...e }));
}

export function saveWalletLedger(items: WalletLedgerEntry[]): void {
  try {
    window.localStorage.setItem(LEDGER_KEY, JSON.stringify(items.slice(0, 100)));
  } catch {
    // ignore
  }
}

export function resetWalletStore(): void {
  try {
    window.localStorage.removeItem(SUMMARY_KEY);
    window.localStorage.removeItem(PAYOUTS_KEY);
    window.localStorage.removeItem(COMMISSIONS_KEY);
    window.localStorage.removeItem(LEDGER_KEY);
  } catch {
    // ignore
  }
}
