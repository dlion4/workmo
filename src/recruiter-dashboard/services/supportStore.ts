// src/services/supportStore.ts — LocalStorage persistence for R-8 Support tickets, FAQ votes, guide progress & audit
import { MOCK_SUPPORT_AUDIT, MOCK_SUPPORT_TICKETS } from "../data/mockSupport";
import { generateSimulatedHash } from "../data/format";
import type { SupportAuditEntry, SupportTicket } from "../types/workmo";

const TICKETS_KEY = "workmo_r8_tickets_v1";
const FAQ_VOTES_KEY = "workmo_r8_faq_votes_v1";
const GUIDE_PROGRESS_KEY = "workmo_r8_guide_checks_v1";
const AUDIT_KEY = "workmo_r8_support_audit_v1";

function read<T>(key: string): T | null {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function write(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
}

export function loadSupportTickets(): SupportTicket[] {
  const stored = read<SupportTicket[]>(TICKETS_KEY);
  if (Array.isArray(stored) && stored.length > 0) return stored;
  return MOCK_SUPPORT_TICKETS.map((t) => ({ ...t, messages: t.messages.map((m) => ({ ...m })) }));
}

export const saveSupportTickets = (list: SupportTicket[]) => write(TICKETS_KEY, list);

export function loadFaqVotes(): Record<string, "up" | "down"> {
  return read<Record<string, "up" | "down">>(FAQ_VOTES_KEY) ?? {};
}

export const saveFaqVotes = (votes: Record<string, "up" | "down">) => write(FAQ_VOTES_KEY, votes);

export function loadGuideChecks(): Record<string, number[]> {
  return read<Record<string, number[]>>(GUIDE_PROGRESS_KEY) ?? {};
}

export const saveGuideChecks = (checks: Record<string, number[]>) => write(GUIDE_PROGRESS_KEY, checks);

export function loadSupportAudit(): SupportAuditEntry[] {
  const stored = read<SupportAuditEntry[]>(AUDIT_KEY);
  if (Array.isArray(stored) && stored.length > 0) return stored;
  return MOCK_SUPPORT_AUDIT.map((a) => ({ ...a }));
}

export function pushSupportAudit(
  entry: Omit<SupportAuditEntry, "id" | "at" | "hmac">
): SupportAuditEntry {
  const at = new Date().toISOString();
  const full: SupportAuditEntry = {
    ...entry,
    id: `SAUD-${Math.floor(5100 + Math.random() * 4899)}`,
    at,
    hmac: generateSimulatedHash(`${entry.action}-${entry.ticketId ?? "all"}-${at}`),
  };
  write(AUDIT_KEY, [full, ...loadSupportAudit()].slice(0, 80));
  return full;
}

export function resetSupportStore(): void {
  try {
    [TICKETS_KEY, FAQ_VOTES_KEY, GUIDE_PROGRESS_KEY, AUDIT_KEY].forEach((k) =>
      window.localStorage.removeItem(k)
    );
  } catch {
    // ignore
  }
}
