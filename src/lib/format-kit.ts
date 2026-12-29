/* F-09 · Shared currency & date helpers — one place for the whole prototype.
   Pure formatting + module-level demo clock (matches src/lib/demo-clock.ts
   and the placement/completion pages: render stays pure, values computed
   once per module load). */

const DAY_MS = 86_400_000;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Demo clock — fixed at module load so a render never re-reads the clock. */
export const TODAY_MS = Date.now();

/** KES 246,000 — full grouping, no decimals (whole-shilling prototype). */
export function fmtKes(amount: number): string {
  return `KES ${Math.round(amount).toLocaleString("en-KE")}`;
}

/** 246.0K for tight tiles. */
export function fmtKesCompact(amount: number): string {
  if (amount >= 1_000_000) return `KES ${(amount / 1_000_000).toFixed(1)}M`;
  if (amount >= 1_000) return `KES ${(amount / 1_000).toFixed(0)}K`;
  return `KES ${amount}`;
}

/** "15 Jan 2027" */
export function fmtDay(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

/** "15 Jan 2027 · 09:00 EAT" */
export function fmtDayTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${fmtDay(iso)} · ${hh}:${mm} EAT`;
}

/** Whole days from the demo clock to an ISO date (0 if past). */
export function daysUntil(iso: string, nowMs: number = TODAY_MS): number {
  return Math.max(0, Math.ceil((new Date(iso).getTime() - nowMs) / DAY_MS));
}

/** 0–100 % of the span [startIso → endIso] elapsed at the demo clock. */
export function spanProgress(startIso: string, endIso: string, nowMs: number = TODAY_MS): number {
  const start = new Date(startIso).getTime();
  const end = new Date(endIso).getTime();
  if (end <= start) return 100;
  return Math.min(100, Math.max(0, ((nowMs - start) / (end - start)) * 100));
}
