/* F-09 · Shared status chip kit — one variant set for application, loan,
   claim, grievance and payslip states, so every dashboard speaks the same
   visual language. Usage: <StatusChip domain="loan" value="repaying" /> */

import "@/styles/status-chip.css";

export type StatusTone = "ok" | "warn" | "bad" | "info" | "muted";

export type StatusDomain = "application" | "loan" | "claim" | "grievance" | "payslip" | "generic";

const TONES: Record<StatusDomain, Record<string, { tone: StatusTone; label?: string }>> = {
  application: {
    submitted: { tone: "info" },
    verifying: { tone: "warn", label: "In verification" },
    approved: { tone: "ok", label: "Approved" },
    completed: { tone: "ok" },
    frozen: { tone: "muted" },
    rejected: { tone: "bad" },
  },
  loan: {
    "financing-approved": { tone: "info", label: "Financing approved" },
    repaying: { tone: "ok" },
    settled: { tone: "muted", label: "Settled" },
    overdue: { tone: "bad" },
  },
  claim: {
    submitted: { tone: "info" },
    "under-review": { tone: "warn", label: "Under review" },
    approved: { tone: "ok" },
    paid: { tone: "ok", label: "Paid out" },
    rejected: { tone: "bad" },
  },
  grievance: {
    "under-review": { tone: "warn", label: "Under review" },
    "with-employer": { tone: "info", label: "With employer" },
    escalated: { tone: "bad", label: "Escalated" },
    resolved: { tone: "ok", label: "Resolved" },
  },
  payslip: {
    paid: { tone: "ok" },
    projected: { tone: "info" },
    disputed: { tone: "warn" },
  },
  generic: {
    ok: { tone: "ok" },
    pending: { tone: "info" },
    warning: { tone: "warn" },
    failed: { tone: "bad" },
  },
};

export function StatusChip({
  domain,
  value,
  label,
  className = "",
}: {
  domain: StatusDomain;
  value: string;
  label?: string;
  className?: string;
}) {
  const entry = TONES[domain]?.[value] ?? { tone: "muted" as StatusTone };
  return (
    <span className={`wm-status wm-status--${entry.tone} ${className}`}>
      <span className="wm-status__dot" aria-hidden="true" />
      {label ?? entry.label ?? value}
    </span>
  );
}
