/* Shared display maps for the Jobs & Services dashboard. Chip classes come from
   the --app-* / status palettes in components/wm.css (no raw colours here). */

import { employerById } from "@/data/employers";
import { jobById } from "@/data/jobs";
import type { AlertTone, AppState, DocStatus } from "@/types/app";

export const STATE_META: Record<AppState, { label: string; icon: string; chip: string }> = {
  saved: { label: "Saved", icon: "bi-bookmark", chip: "wm-chip--app-saved" },
  contracted: { label: "Contract chosen", icon: "bi-ui-checks-grid", chip: "wm-chip--app-contracted" },
  applied: { label: "Applied", icon: "bi-send", chip: "wm-chip--app-applied" },
  verifying: { label: "Verifying", icon: "bi-shield-check", chip: "wm-chip--app-verifying" },
  approved: { label: "Approved", icon: "bi-patch-check", chip: "wm-chip--app-approved" },
  secured: { label: "Job secured", icon: "bi-lock", chip: "wm-chip--app-secured" },
  abroad: { label: "Abroad", icon: "bi-airplane", chip: "wm-chip--app-abroad" },
  working: { label: "Working", icon: "bi-briefcase", chip: "wm-chip--app-working" },
  repaying: { label: "Repaying", icon: "bi-cash-stack", chip: "wm-chip--app-repaying" },
  completed: { label: "Completed", icon: "bi-flag", chip: "wm-chip--app-completed" },
  rejected: { label: "Rejected", icon: "bi-x-octagon", chip: "wm-chip--app-rejected" },
  frozen: { label: "Frozen", icon: "bi-snow", chip: "wm-chip--app-frozen" },
};

/** where each state's node in the tracker deep-links (J-3/J-5/J-6/J-7) */
export const NODE_HREF: Record<AppState, string> = {
  saved: "/app/jobs",
  contracted: "/app/contracts",
  applied: "/app/status",
  verifying: "/app/status",
  approved: "/app/status",
  secured: "/app/documents",
  abroad: "/app/status",
  working: "/app/status",
  repaying: "/app/status",
  completed: "/app/status",
  rejected: "/app/status",
  frozen: "/app/status",
};

export const DOC_STATUS: Record<DocStatus, { label: string; chip: string }> = {
  missing: { label: "Missing", chip: "wm-chip--bad" },
  verifying: { label: "Verifying", chip: "wm-chip--warn" },
  uploaded: { label: "Uploaded", chip: "wm-chip--info" },
  signed: { label: "Signed", chip: "wm-chip--ok" },
};

export const TONE: Record<AlertTone, { icon: string; label: string }> = {
  critical: { icon: "bi-exclamation-octagon-fill", label: "Critical" },
  warn: { icon: "bi-exclamation-triangle-fill", label: "Action needed" },
  info: { icon: "bi-info-circle-fill", label: "Update" },
  ok: { icon: "bi-check-circle-fill", label: "Good news" },
};

/** a saved/applied job with its employer name, or null if the job is unknown */
export function jobWithEmployer(jobId: string) {
  const job = jobById(jobId);
  if (!job) return null;
  return { job, employerName: employerById(job.employerId)?.name ?? job.employerId };
}

const EAT_DAY = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Nairobi", year: "numeric", month: "2-digit", day: "2-digit" });

/** yyyy-mm-dd in East Africa Time — used to match items to calendar days */
export const eatDay = (iso: string): string => EAT_DAY.format(new Date(iso));

/** whole days from `nowMs` until `iso` (negative when past) */
export const daysFromNow = (iso: string, nowMs: number): number =>
  Math.ceil((new Date(iso).getTime() - nowMs) / 86_400_000);
