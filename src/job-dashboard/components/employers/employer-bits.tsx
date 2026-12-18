import type { ReactNode } from "react";
import { avatarTone, chipStyle, initials, regionToken, sectorToken, stars } from "@/job-dashboard/lib/format";
import { regionLabels } from "@/job-dashboard/data/employers";
import type { Employer, EngagementStatus } from "@/job-dashboard/types/employers";

export function EmployerAvatar({ employer, size = "lg" }: { employer: Employer; size?: "sm" | "lg" }) {
  return (
    <span
      className={`wm-avatar wm-avatar--${size}`}
      style={avatarTone(employer.region)}
      aria-hidden="true"
    >
      {initials(employer.name)}
    </span>
  );
}

export function RegionChip({ employer }: { employer: Employer }) {
  return (
    <span className="wm-chip" style={chipStyle(regionToken(employer.region))}>
      <i className="bi bi-geo-alt" aria-hidden="true" />
      {regionLabels[employer.region]}
    </span>
  );
}

export function SectorChip({ employer }: { employer: Employer }) {
  return (
    <span className="wm-chip" style={chipStyle(sectorToken(employer.sector))}>
      {employer.sectorLabel}
    </span>
  );
}

export function VerifiedTag({ verified }: { verified: boolean }) {
  if (!verified) {
    return (
      <span className="wm-chip wm-chip--dot" style={chipStyle("--brand-warning")}>
        Verification pending
      </span>
    );
  }
  return (
    <span className="wm-badge-verified">
      <i className="bi bi-patch-check-fill" aria-hidden="true" />
      Verified
    </span>
  );
}

export function Stars({ rating, count }: { rating: number; count?: number }) {
  const { full, half, empty } = stars(rating);
  return (
    <span className="d-inline-flex align-items-center gap-1">
      <span className="d-inline-flex" style={{ color: "var(--brand-accent)", fontSize: "0.75rem" }} aria-hidden="true">
        {Array.from({ length: full }).map((_, index) => (
          <i className="bi bi-star-fill" key={`f-${index}`} />
        ))}
        {half ? <i className="bi bi-star-half" /> : null}
        {Array.from({ length: empty }).map((_, index) => (
          <i className="bi bi-star" key={`e-${index}`} />
        ))}
      </span>
      <span className="wm-num" style={{ fontWeight: 600, fontSize: "0.8125rem" }}>
        {rating.toFixed(1)}
      </span>
      {typeof count === "number" ? (
        <span className="wm-muted" style={{ fontSize: "0.75rem" }}>
          ({count})
        </span>
      ) : null}
      <span className="visually-hidden">{`Rated ${rating.toFixed(1)} out of 5`}</span>
    </span>
  );
}

const statusTokens: Record<EngagementStatus, string> = {
  saved: "--app-saved",
  applied: "--app-applied",
  verifying: "--app-verifying",
  contracted: "--app-contracted",
  secured: "--app-secured",
  working: "--app-working",
};

export function EngagementChip({ status }: { status: EngagementStatus }) {
  return (
    <span className="wm-chip wm-chip--dot" style={chipStyle(statusTokens[status])}>
      {status === "working" ? "Working + repaying" : status.charAt(0).toUpperCase() + status.slice(1)}
    </span>
  );
}

export function Fact({ icon, label, children }: { icon: string; label: string; children: ReactNode }) {
  return (
    <div className="d-flex align-items-start gap-2">
      <i className={`bi ${icon}`} aria-hidden="true" style={{ color: "var(--brand-primary)", marginTop: 2 }} />
      <div>
        <div className="wm-label">{label}</div>
        <div style={{ fontSize: "0.8125rem" }}>{children}</div>
      </div>
    </div>
  );
}
