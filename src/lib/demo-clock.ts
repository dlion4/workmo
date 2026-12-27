/* S-8 · Demo clock — derived dates so nothing looks stuck in the past.
   Historical rows keep their original dates; only "next due"-style fields are
   computed from the live month. Time is displayed in EAT (Africa/Nairobi). */

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Next occurrence of a monthly due day, e.g. day 14 on 18 Dec 2026 -> "14 Jan 2027". */
export function nextMonthlyDate(dayOfMonth: number, now: Date = new Date()): string {
  const due = new Date(now.getFullYear(), now.getMonth(), dayOfMonth, 12);
  if (due.getTime() <= now.getTime()) due.setMonth(due.getMonth() + 1);
  return `${due.getDate()} ${MONTHS[due.getMonth()]} ${due.getFullYear()}`;
}

/** Same, with a time/plan label appended: "14 Jan 2027 · 07:00 EAT". */
export function nextMonthlyDue(dayOfMonth: number, timeLabel = "07:00 EAT", now: Date = new Date()): string {
  return `${nextMonthlyDate(dayOfMonth, now)} · ${timeLabel}`;
}

/** Whole days from now to the next monthly due day (for "in N days" notes). */
export function daysToNextMonthly(dayOfMonth: number, now: Date = new Date()): number {
  const due = new Date(now.getFullYear(), now.getMonth(), dayOfMonth, 12);
  if (due.getTime() <= now.getTime()) due.setMonth(due.getMonth() + 1);
  return Math.ceil((due.getTime() - now.getTime()) / 86_400_000);
}
