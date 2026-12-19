// src/components/shared/ChipsAndBadges.tsx — LeadStatusChip, RegionBadge, MoneyBadge, SimulatedBadge, ProgressRing, EmptyState
import React from "react";
import { kes, leadStateColorVar, regionColorVar, sectorColorVar } from "../../data/format";
import type { LeadStatus, Region, Sector } from "../../types/workmo";

const LEAD_LABELS: Record<LeadStatus, { label: string; icon: string }> = {
  new: { label: "New", icon: "bi-stars" },
  inactive: { label: "Inactive", icon: "bi-pause-circle" },
  pending: { label: "Pending", icon: "bi-hourglass-split" },
  active: { label: "Active", icon: "bi-person-check" },
  onboarded: { label: "Onboarded", icon: "bi-patch-check" },
  solid: { label: "Solid (Job)", icon: "bi-award-fill" },
};

export function LeadStatusChip({ status }: { status: LeadStatus }) {
  const meta = LEAD_LABELS[status];
  const colorVar = leadStateColorVar(status);
  return (
    <span
      className="wm-chip"
      style={{
        color: colorVar,
        borderColor: colorVar,
        backgroundColor: "var(--surface-1)",
      }}
    >
      <i className={`bi ${meta.icon}`} />
      {meta.label}
    </span>
  );
}

const REGION_LABELS: Record<Region, string> = {
  gulf: "Gulf",
  europe: "Europe",
  usa: "USA",
  japan: "Japan",
  canada: "Canada",
  uk: "UK",
  australia: "Australia",
  local: "Local (KE)",
  other: "Other",
};

export function RegionBadge({ region }: { region: Region }) {
  const colorVar = regionColorVar(region);
  return (
    <span
      className="wm-chip"
      style={{
        color: colorVar,
        borderColor: colorVar,
        backgroundColor: "var(--surface-1)",
      }}
    >
      <i className="bi bi-globe2" />
      {REGION_LABELS[region]}
    </span>
  );
}

export const SECTOR_LABELS: Record<Sector, { label: string; icon: string }> = {
  domestic: { label: "Domestic", icon: "bi-house-heart" },
  construction: { label: "Construction", icon: "bi-hammer" },
  hospitality: { label: "Hospitality", icon: "bi-cup-hot" },
  healthcare: { label: "Healthcare", icon: "bi-heart-pulse" },
  driver: { label: "Driver", icon: "bi-truck" },
  security: { label: "Security", icon: "bi-shield-check" },
  factory: { label: "Factory", icon: "bi-gear" },
  agriculture: { label: "Agriculture", icon: "bi-tree" },
  it: { label: "IT & Tech", icon: "bi-laptop" },
  engineering: { label: "Engineering", icon: "bi-wrench-adjustable" },
  sales: { label: "Sales & Retail", icon: "bi-bag-check" },
  teaching: { label: "Teaching", icon: "bi-mortarboard" },
};

export function SectorBadge({ sector }: { sector?: Sector }) {
  if (!sector) return null;
  const meta = SECTOR_LABELS[sector];
  const colorVar = sectorColorVar(sector);
  return (
    <span
      className="wm-chip"
      style={{
        color: colorVar,
        borderColor: "var(--border-subtle)",
        backgroundColor: "var(--surface-2)",
        fontSize: "0.7rem",
      }}
    >
      <span
        className="rounded-circle flex-shrink-0"
        style={{ width: 6, height: 6, backgroundColor: colorVar }}
        aria-hidden="true"
      />
      {meta.label}
    </span>
  );
}

export function MoneyBadge({
  amount,
  tone = "neutral",
  suffix = "",
  className = "",
}: {
  amount: number;
  tone?: "neutral" | "positive" | "accent" | "projected" | "danger";
  suffix?: string;
  className?: string;
}) {
  const styleMap: Record<string, React.CSSProperties> = {
    neutral: { color: "var(--text-primary)" },
    positive: { color: "var(--brand-secondary)" },
    accent: { color: "#A16207" },
    projected: { color: "var(--brand-primary)" },
    danger: { color: "var(--brand-danger)" },
  };
  return (
    <span className={`wm-money wm-tabular ${className}`} style={styleMap[tone]}>
      {kes(amount)}
      {suffix && <span className="fw-normal text-secondary ms-1">{suffix}</span>}
    </span>
  );
}

export function SimulatedBadge({ label = "SIMULATED · Phase 2 API" }: { label?: string }) {
  return (
    <span className="wm-simulated-badge" title="No live network call is executed in this frontend preview">
      <i className="bi bi-cpu" />
      {label}
    </span>
  );
}

export function ProgressRing({
  value,
  size = 56,
  stroke = 5,
  color = "var(--brand-accent)",
  trackColor = "rgba(255,255,255,0.18)",
  label,
}: {
  value: number;
  size?: number;
  stroke?: number;
  color?: string;
  trackColor?: string;
  label?: string;
}) {
  const clamped = Math.max(0, Math.min(100, value));
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ - (clamped / 100) * circ;

  return (
    <div
      className="wm-ring position-relative d-inline-flex align-items-center justify-content-center flex-shrink-0"
      style={{ width: size, height: size }}
      aria-label={`${clamped}% complete`}
    >
      <svg width={size} height={size}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={trackColor} strokeWidth={stroke} />
        <circle
          className="wm-ring-progress"
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={offset}
        />
      </svg>
      <span
        className="position-absolute fw-bold wm-tabular"
        style={{ fontSize: size >= 64 ? "0.9rem" : "0.72rem" }}
      >
        {label ?? `${clamped}%`}
      </span>
    </div>
  );
}

export function EmptyState({
  icon = "bi-inbox",
  title,
  description,
  actionLabel,
  onAction,
}: {
  icon?: string;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <div className="wm-card-muted p-4 text-center">
      <div
        className="rounded-circle mx-auto mb-3 d-inline-flex align-items-center justify-content-center"
        style={{
          width: 52,
          height: 52,
          background: "var(--brand-primary-soft)",
          color: "var(--brand-primary)",
        }}
      >
        <i className={`bi ${icon} fs-4`} />
      </div>
      <h6 className="fw-bold mb-1">{title}</h6>
      <p className="text-secondary small mb-3 mx-auto" style={{ maxWidth: 380 }}>
        {description}
      </p>
      {actionLabel && onAction && (
        <button type="button" className="wm-btn wm-btn-primary wm-btn-sm" onClick={onAction}>
          {actionLabel}
        </button>
      )}
    </div>
  );
}
