import { Region, Sector, ContractType, ApplicationState, MemberStatus, LoanStatus, JobStatus, VerificationState } from "../../types";
import { REGION_LABELS, SECTOR_LABELS, CONTRACT_LABELS, APP_STATE_LABELS } from "../../utils/format";

export function RegionBadge({ region }: { region: Region }) {
  return (
    <span className={`wm-chip wm-chip-region wm-chip-region--${region}`}>
      <i className="bi bi-geo-alt-fill" aria-hidden="true" />
      {REGION_LABELS[region] || region}
    </span>
  );
}

export function SectorBadge({ sector }: { sector: Sector }) {
  return (
    <span className={`wm-chip wm-chip--sq wm-chip-sector wm-chip-sector--${sector}`}>
      {SECTOR_LABELS[sector] || sector}
    </span>
  );
}

export function ContractBadge({ contract, compact = false }: { contract: ContractType; compact?: boolean }) {
  const tone: Record<ContractType, string> = {
    "total-cover": "wm-chip--accent",
    "half-half": "wm-chip--primary",
    customizable: "wm-chip--purple",
    "user-covers-all": "wm-chip--slate",
    sponsored: "wm-chip--secondary",
    endowment: "wm-chip--purple",
    "local-first": "wm-chip--info",
  };
  const full: Record<ContractType, string> = {
    "total-cover": "Total Cover",
    "half-half": "Half-Half",
    customizable: "Customizable",
    "user-covers-all": "Self-Funded",
    sponsored: "Sponsored",
    endowment: "Endowment",
    "local-first": "Local 1st-Mo",
  };
  return (
    <span className={`wm-chip wm-chip--sq ${tone[contract]}`}>
      {compact ? CONTRACT_LABELS[contract] : full[contract]}
    </span>
  );
}

export function AppStatusChip({ state }: { state: ApplicationState }) {
  const cfg: Record<ApplicationState, { tone: string; icon: string }> = {
    submitted: { tone: "wm-chip--info", icon: "bi-send" },
    verifying: { tone: "wm-chip--warning", icon: "bi-search" },
    approved: { tone: "wm-chip--success", icon: "bi-check-circle-fill" },
    contracted: { tone: "wm-chip--purple", icon: "bi-file-earmark-check" },
    secured: { tone: "wm-chip--primary", icon: "bi-shield-check" },
    abroad: { tone: "wm-chip--primary", icon: "bi-airplane-fill" },
    working: { tone: "wm-chip--secondary", icon: "bi-briefcase-fill" },
    repaying: { tone: "wm-chip--accent", icon: "bi-arrow-repeat" },
    completed: { tone: "wm-chip--success", icon: "bi-trophy-fill" },
    rejected: { tone: "wm-chip--danger", icon: "bi-x-circle-fill" },
    frozen: { tone: "wm-chip--slate", icon: "bi-snow" },
  };
  const c = cfg[state];
  return (
    <span className={`wm-chip ${c.tone}`}>
      <i className={`bi ${c.icon}`} aria-hidden="true" />
      {APP_STATE_LABELS[state]}
    </span>
  );
}

export function MemberStatusChip({ status }: { status: MemberStatus }) {
  const cfg: Record<MemberStatus, { label: string; tone: string; icon: string }> = {
    active: { label: "Active", tone: "wm-chip--success", icon: "bi-check-circle-fill" },
    locked: { label: "Locked", tone: "wm-chip--danger", icon: "bi-lock-fill" },
    frozen: { label: "Frozen", tone: "wm-chip--slate", icon: "bi-snow" },
    suspended: { label: "Suspended", tone: "wm-chip--warning", icon: "bi-pause-circle-fill" },
    completed: { label: "Completed", tone: "wm-chip--primary", icon: "bi-patch-check-fill" },
    "loan-free": { label: "Loan-Free", tone: "wm-chip--secondary", icon: "bi-award-fill" },
  };
  const c = cfg[status];
  return (
    <span className={`wm-chip ${c.tone}`}>
      <i className={`bi ${c.icon}`} aria-hidden="true" />
      {c.label}
    </span>
  );
}

export function VerificationChip({ state }: { state: VerificationState }) {
  const cfg: Record<VerificationState, { label: string; tone: string }> = {
    verified: { label: "KYC Verified", tone: "wm-chip--success" },
    pending: { label: "KYC Pending", tone: "wm-chip--warning" },
    flagged: { label: "Flagged", tone: "wm-chip--danger" },
    unverified: { label: "Unverified", tone: "wm-chip--slate" },
  };
  const c = cfg[state];
  return <span className={`wm-chip ${c.tone}`}>{c.label}</span>;
}

export function LoanStatusChip({ status }: { status: LoanStatus }) {
  const cfg: Record<LoanStatus, { label: string; tone: string }> = {
    none: { label: "No Loan", tone: "wm-chip--slate" },
    applied: { label: "Applied", tone: "wm-chip--info" },
    approved: { label: "Approved", tone: "wm-chip--primary" },
    disbursed: { label: "Disbursed", tone: "wm-chip--primary" },
    repaying: { label: "Repaying", tone: "wm-chip--accent" },
    settled: { label: "Settled", tone: "wm-chip--success" },
    overdue: { label: "Overdue", tone: "wm-chip--danger" },
    "written-off": { label: "Written Off", tone: "wm-chip--slate" },
    declined: { label: "Declined", tone: "wm-chip--danger" },
  };
  const c = cfg[status];
  return <span className={`wm-chip ${c.tone}`}>{c.label}</span>;
}

export function JobStatusChip({ status }: { status: JobStatus }) {
  const cfg: Record<JobStatus, { label: string; tone: string; icon: string }> = {
    published: { label: "Published", tone: "wm-chip--success", icon: "bi-broadcast" },
    draft: { label: "Draft", tone: "wm-chip--warning", icon: "bi-pencil-square" },
    closed: { label: "Closed", tone: "wm-chip--slate", icon: "bi-archive" },
  };
  const c = cfg[status];
  return (
    <span className={`wm-chip ${c.tone}`}>
      <i className={`bi ${c.icon}`} aria-hidden="true" />
      {c.label}
    </span>
  );
}

export function SeverityBadge({ severity }: { severity: "critical" | "high" | "medium" | "warning" | "info" }) {
  if (severity === "critical") {
    return (
      <span className="wm-chip wm-chip--sos">
        <span className="wm-live-dot wm-live-dot--sos wm-pulse" />
        CRITICAL
      </span>
    );
  }
  if (severity === "high" || severity === "warning") {
    return <span className="wm-chip wm-chip--warning">{severity.toUpperCase()}</span>;
  }
  if (severity === "info") {
    return <span className="wm-chip wm-chip--info">INFO</span>;
  }
  return <span className="wm-chip wm-chip--slate">MEDIUM</span>;
}

export function SimulatedBadge({ note = "SIMULATED · Phase 1" }: { note?: string }) {
  return (
    <span
      className="wm-simulated-badge"
      title="Local simulator active. Connects to live backend integration in Phase 2."
    >
      <i className="bi bi-cpu" aria-hidden="true" />
      {note}
    </span>
  );
}

export function MemberAvatar({
  initials,
  size = "md",
  tone = "navy",
  online,
}: {
  initials: string;
  size?: "sm" | "md" | "lg";
  tone?: "navy" | "primary" | "success" | "accent" | "danger";
  online?: boolean;
}) {
  const sz = size === "sm" ? "wm-avatar--sm" : size === "lg" ? "wm-avatar--lg" : "";
  const tn = tone === "navy" ? "" : `wm-avatar--${tone}`;
  return (
    <span className={`wm-avatar ${sz} ${tn}`}>
      {initials}
      {online && <span className="wm-avatar-dot" aria-label="Online" />}
    </span>
  );
}
