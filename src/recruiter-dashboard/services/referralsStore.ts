// src/services/referralsStore.ts — LocalStorage persistence for R-5 Referrals, 50 KES Ledger, Sweeps & Audit
import {
  MOCK_REFERRALS,
  MOCK_REFERRAL_AUDIT,
  MOCK_REFERRAL_LEDGER,
  MOCK_REFERRAL_SWEEPS,
} from "../data/mockRecruiter";
import { generateSimulatedHash } from "../data/format";
import type {
  ReferralAuditEntry,
  ReferralEntry,
  ReferralLedgerEntry,
  ReferralPayoutSweep,
} from "../types/workmo";

const REFERRALS_KEY = "workmo_r5_referrals_v1";
const LEDGER_KEY = "workmo_r5_ref_ledger_v1";
const SWEEPS_KEY = "workmo_r5_ref_sweeps_v1";
const AUDIT_KEY = "workmo_r5_ref_audit_v1";

export function loadReferrals(): ReferralEntry[] {
  try {
    const raw = window.localStorage.getItem(REFERRALS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as ReferralEntry[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return MOCK_REFERRALS.map((r) => ({ ...r }));
}

export function saveReferrals(list: ReferralEntry[]): void {
  try {
    window.localStorage.setItem(REFERRALS_KEY, JSON.stringify(list));
  } catch {
    // ignore
  }
}

export function loadReferralLedger(): ReferralLedgerEntry[] {
  try {
    const raw = window.localStorage.getItem(LEDGER_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as ReferralLedgerEntry[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // ignore
  }
  return MOCK_REFERRAL_LEDGER.map((e) => ({ ...e }));
}

export function saveReferralLedger(list: ReferralLedgerEntry[]): void {
  try {
    window.localStorage.setItem(LEDGER_KEY, JSON.stringify(list));
  } catch {
    // ignore
  }
}

export function loadReferralSweeps(): ReferralPayoutSweep[] {
  try {
    const raw = window.localStorage.getItem(SWEEPS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as ReferralPayoutSweep[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // ignore
  }
  return MOCK_REFERRAL_SWEEPS.map((s) => ({ ...s }));
}

export function saveReferralSweeps(list: ReferralPayoutSweep[]): void {
  try {
    window.localStorage.setItem(SWEEPS_KEY, JSON.stringify(list));
  } catch {
    // ignore
  }
}

export function loadReferralAudit(): ReferralAuditEntry[] {
  try {
    const raw = window.localStorage.getItem(AUDIT_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as ReferralAuditEntry[];
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore
  }
  return MOCK_REFERRAL_AUDIT.map((a) => ({ ...a }));
}

export function saveReferralAudit(list: ReferralAuditEntry[]): void {
  try {
    window.localStorage.setItem(AUDIT_KEY, JSON.stringify(list.slice(0, 80)));
  } catch {
    // ignore
  }
}

export function pushReferralAudit(
  entry: Omit<ReferralAuditEntry, "id" | "at" | "hmac">
): ReferralAuditEntry {
  const at = new Date().toISOString();
  const full: ReferralAuditEntry = {
    ...entry,
    id: `RAUD-${Math.floor(4100 + Math.random() * 5899)}`,
    at,
    hmac: generateSimulatedHash(`${entry.action}-${entry.referralId ?? "all"}-${at}`),
  };
  saveReferralAudit([full, ...loadReferralAudit()]);
  return full;
}

export function resetReferralsStore(): void {
  try {
    window.localStorage.removeItem(REFERRALS_KEY);
    window.localStorage.removeItem(LEDGER_KEY);
    window.localStorage.removeItem(SWEEPS_KEY);
    window.localStorage.removeItem(AUDIT_KEY);
  } catch {
    // ignore
  }
}
