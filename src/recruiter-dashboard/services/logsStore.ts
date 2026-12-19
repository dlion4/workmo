// src/services/logsStore.ts — Local persistence for R-6 log annotations, sync state & export history
import { generateSimulatedHash } from "../data/format";
import type { LogAnnotation, LogSyncState } from "../types/workmo";

const ANNOTATIONS_KEY = "workmo_r6_log_annotations_v1";
const SYNC_KEY = "workmo_r6_log_sync_v1";

const SEED_ANNOTATIONS: LogAnnotation[] = [
  {
    id: "LA-2026-0002",
    eventId: "ev-cm-WM-COM-2026-00102",
    ref: "WM-COM-SIM-902",
    type: "reviewed",
    body: "Cross-checked against Employer Feed confirmation for Leeds care placement — no action required.",
    actor: "Recruiter Portal",
    at: "2026-02-22T09:15:00+03:00",
    hmac: "sha256:sim-la02b7c4",
  },
  {
    id: "LA-2026-0001",
    eventId: "ev-st-WM-LEAD-0010-2026-01-30T00:00:00+03:00",
    ref: "WM-LEAD-0010",
    type: "discrepancy",
    body: "Two SMS follow-ups logged manually but the cron still flipped him to inactive — re-engagement call queued for the Nakuru drive.",
    actor: "Recruiter Portal",
    at: "2026-01-31T08:40:00+03:00",
    hmac: "sha256:sim-la01a3d9",
  },
];

export function loadLogAnnotations(): LogAnnotation[] {
  try {
    const raw = window.localStorage.getItem(ANNOTATIONS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as LogAnnotation[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return SEED_ANNOTATIONS.map((a) => ({ ...a }));
}

export function saveLogAnnotations(list: LogAnnotation[]): void {
  try {
    window.localStorage.setItem(ANNOTATIONS_KEY, JSON.stringify(list.slice(0, 100)));
  } catch {
    // ignore
  }
}

export function pushLogAnnotation(entry: Omit<LogAnnotation, "id" | "at" | "hmac">): LogAnnotation {
  const at = new Date().toISOString();
  const full: LogAnnotation = {
    ...entry,
    id: `LA-2026-${String(Math.floor(3000 + Math.random() * 6999))}`,
    at,
    hmac: generateSimulatedHash(`${entry.type}-${entry.eventId}-${entry.body}-${at}`),
  };
  saveLogAnnotations([full, ...loadLogAnnotations()]);
  return full;
}

export function loadLogSyncState(): LogSyncState {
  const base: LogSyncState = {
    refreshedAt: new Date().toISOString(),
    chainStatus: "SYNCED",
    checkedAt: new Date().toISOString(),
    checkedRef: "REC-SIM-10042",
  };
  try {
    const raw = window.localStorage.getItem(SYNC_KEY);
    if (raw) {
      return { ...base, ...(JSON.parse(raw) as Partial<LogSyncState>) };
    }
  } catch {
    // ignore
  }
  return base;
}

export function saveLogSyncState(state: LogSyncState): void {
  try {
    window.localStorage.setItem(SYNC_KEY, JSON.stringify(state));
  } catch {
    // ignore
  }
}

export function clearLogAnnotations(reason: string): LogAnnotation[] {
  const cleared: LogAnnotation[] = [
    {
      id: `LA-2026-${String(Math.floor(3000 + Math.random() * 6999))}`,
      eventId: "system:cache-clear",
      type: "note",
      body: `Local annotation cache cleared. Source logs are immutable and were preserved. Reason: ${reason}`,
      actor: "Recruiter Portal",
      at: new Date().toISOString(),
      hmac: generateSimulatedHash(`cache-clear-${reason}-${Date.now()}`),
    },
  ];
  saveLogAnnotations(cleared);
  return cleared;
}
