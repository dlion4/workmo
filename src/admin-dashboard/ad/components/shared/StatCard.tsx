import { useEffect, useState } from "react";

interface StatCardProps {
  label: string;
  value: number;
  prefix?: string;
  suffix?: string;
  formatter?: (val: number) => string;
  delta?: string;
  deltaType?: "positive" | "negative" | "neutral" | "urgent";
  icon: string;
  tone?: "primary" | "accent" | "success" | "secondary" | "warning" | "danger" | "sos" | "info" | "purple" | "teal";
  flashClass?: string;
  pulse?: boolean;
  subtext?: string;
  onClick?: () => void;
}

export function StatCard({
  label,
  value,
  prefix = "",
  suffix = "",
  formatter,
  delta,
  deltaType = "positive",
  icon,
  tone = "primary",
  flashClass,
  pulse = false,
  subtext,
  onClick,
}: StatCardProps) {
  const [displayVal, setDisplayVal] = useState(0);

  useEffect(() => {
    const reduced = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- feature-detect effect (zip original)
      setDisplayVal(value);
      return;
    }
    const duration = 900;
    const startTime = performance.now();
    let raf = 0;
    const step = (t: number) => {
      const p = Math.min(1, (t - startTime) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setDisplayVal(value * eased);
      if (p < 1) raf = requestAnimationFrame(step);
      else setDisplayVal(value);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value]);

  const formatted = formatter
    ? formatter(displayVal)
    : `${prefix}${Math.round(displayVal).toLocaleString("en-KE")}${suffix}`;

  return (
    <div
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      onClick={onClick}
      onKeyDown={onClick ? (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onClick(); } } : undefined}
      className={`wm-stat-card ${onClick ? "wm-stat-card--clickable" : ""} ${flashClass || ""}`}
    >
      <div className="wm-stat-top">
        <div className="min-w-0 flex-grow-1">
          <span className="wm-stat-label text-truncate">{label}</span>
          <div className="d-flex align-items-center gap-2">
            <span className="wm-stat-value">{formatted}</span>
            {pulse && <span className="wm-live-dot wm-live-dot--sos wm-pulse" title="Live alert" />}
          </div>
        </div>
        <span className={`wm-stat-icon wm-tile--${tone}`}>
          <i className={`bi ${icon}`} aria-hidden="true" />
        </span>
      </div>

      {(delta || subtext) && (
        <div className="wm-stat-foot">
          {delta && <span className={`wm-delta wm-delta--${deltaType}`}>{delta}</span>}
          {subtext && <span className="wm-text-tertiary ms-auto text-end">{subtext}</span>}
        </div>
      )}
    </div>
  );
}
