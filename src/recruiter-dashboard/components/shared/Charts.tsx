// src/components/shared/Charts.tsx — Pure-SVG charts (os-draw curve, bars, sparkline). No chart lib needed.
import { useId, useState } from "react";
import { kes } from "../../data/format";
import type { EarningsPoint } from "../../types/workmo";

interface EarningsCurveProps {
  points: EarningsPoint[];
  height?: number;
  showActual?: boolean;
  showProjected?: boolean;
  compact?: boolean;
  /** Optional inclusive index after which actual values are future/unposted (prevents drop-to-zero) */
  actualUntilIndex?: number;
}

export function EarningsCurve({
  points,
  height = 210,
  showActual = true,
  showProjected = true,
  compact = false,
  actualUntilIndex,
}: EarningsCurveProps) {
  const gradId = useId();
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const W = 640;
  const H = height;
  const padL = compact ? 8 : 48;
  const padR = 14;
  const padT = 16;
  const padB = compact ? 8 : 28;

  const maxVal = Math.max(1, ...points.map((p) => Math.max(p.projectedKes, p.actualKes)));
  const niceMax = Math.ceil(maxVal / 1000) * 1000 || 1000;
  const stepX = (W - padL - padR) / Math.max(1, points.length - 1);
  const yFor = (v: number) => padT + (H - padT - padB) * (1 - v / niceMax);
  const xFor = (i: number) => padL + i * stepX;

  const lastActualIdx =
    typeof actualUntilIndex === "number"
      ? Math.max(0, Math.min(points.length - 1, actualUntilIndex))
      : points.length - 1;

  const actualPoints = points.slice(0, lastActualIdx + 1);
  const actualLine = actualPoints
    .map((p, i) => `${i === 0 ? "M" : "L"}${xFor(i).toFixed(1)},${yFor(p.actualKes).toFixed(1)}`)
    .join(" ");
  const projectedLine = points
    .map((p, i) => `${i === 0 ? "M" : "L"}${xFor(i).toFixed(1)},${yFor(p.projectedKes).toFixed(1)}`)
    .join(" ");
  const area =
    actualPoints.length > 0
      ? `${actualLine} L${xFor(actualPoints.length - 1).toFixed(1)},${(H - padB).toFixed(1)} L${padL},${(H - padB).toFixed(1)} Z`
      : "";

  const gridValues = [0, 0.25, 0.5, 0.75, 1].map((f) => Math.round(niceMax * f));
  const labelEvery = points.length > 8 ? 2 : 1;
  const activePoint = hoverIdx !== null ? points[hoverIdx] : null;
  const activeHasActual = hoverIdx !== null && hoverIdx <= lastActualIdx;

  return (
    <div className="w-100">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        width="100%"
        role="img"
        aria-label="Projected versus actual recruiter earnings curve"
        style={{ display: "block", height: "auto", minHeight: compact ? 90 : undefined }}
        onMouseLeave={() => setHoverIdx(null)}
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--brand-accent)" stopOpacity="0.34" />
            <stop offset="100%" stopColor="var(--brand-accent)" stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {gridValues.map((v) => (
          <g key={v}>
            <line
              x1={padL}
              y1={yFor(v)}
              x2={W - padR}
              y2={yFor(v)}
              stroke="var(--border-subtle)"
              strokeWidth="1"
            />
            {!compact && (
              <text x={padL - 8} y={yFor(v) + 4} textAnchor="end" fontSize="10" fill="var(--text-tertiary)">
                {v >= 1000 ? `${(v / 1000).toFixed(v % 1000 === 0 ? 0 : 1)}k` : v}
              </text>
            )}
          </g>
        ))}

        {hoverIdx !== null && !compact && (
          <line
            x1={xFor(hoverIdx)}
            y1={padT}
            x2={xFor(hoverIdx)}
            y2={H - padB}
            stroke="var(--border-strong)"
            strokeWidth="1"
            strokeDasharray="3 3"
          />
        )}

        {showActual && area && <path d={area} fill={`url(#${gradId})`} />}

        {showProjected && projectedLine && (
          <path
            className="wm-curve-line"
            d={projectedLine}
            stroke="var(--brand-primary)"
            strokeWidth="2.2"
            strokeDasharray="6 5"
          />
        )}
        {showActual && actualLine && (
          <path className="wm-curve-line" d={actualLine} stroke="var(--brand-accent)" strokeWidth="2.6" />
        )}

        {points.map((p, i) => {
          const hasActual = i <= lastActualIdx;
          const isHovered = hoverIdx === i;
          return (
            <g key={p.month}>
              {showActual && hasActual && (
                <circle
                  className="wm-curve-dot"
                  style={{ animationDelay: `${i * 55}ms` }}
                  cx={xFor(i)}
                  cy={yFor(p.actualKes)}
                  r={isHovered ? 5 : 3.2}
                  fill="var(--brand-accent)"
                  stroke="var(--surface-1)"
                  strokeWidth="1.5"
                />
              )}
              {showProjected && (
                <circle
                  className="wm-curve-dot"
                  style={{ animationDelay: `${i * 55}ms` }}
                  cx={xFor(i)}
                  cy={yFor(p.projectedKes)}
                  r={isHovered ? 4.4 : 2.6}
                  fill="var(--surface-1)"
                  stroke="var(--brand-primary)"
                  strokeWidth="1.8"
                />
              )}
              {!compact && (
                <rect
                  x={xFor(i) - stepX / 2}
                  y={padT}
                  width={Math.max(16, stepX)}
                  height={H - padT - padB}
                  fill="transparent"
                  style={{ cursor: "crosshair" }}
                  onMouseEnter={() => setHoverIdx(i)}
                >
                  <title>
                    {p.month}: Actual {hasActual ? kes(p.actualKes) : "upcoming"} · Projected {kes(p.projectedKes)}
                  </title>
                </rect>
              )}
              {!compact && i % labelEvery === 0 && (
                <text
                  x={xFor(i)}
                  y={H - 8}
                  textAnchor="middle"
                  fontSize="10"
                  fill={isHovered ? "var(--text-primary)" : "var(--text-tertiary)"}
                  fontWeight={isHovered ? "700" : "400"}
                >
                  {p.month}
                </text>
              )}
            </g>
          );
        })}
      </svg>

      {!compact && activePoint && (
        <div
          className="d-flex align-items-center justify-content-between flex-wrap gap-2 mt-1 px-2 py-1 rounded small wm-tabular"
          style={{ background: "var(--surface-2)", fontSize: "0.75rem" }}
        >
          <strong>{activePoint.month}</strong>
          <div className="d-flex gap-3">
            <span>
              Actual:{" "}
              <strong style={{ color: "var(--brand-secondary)" }}>
                {activeHasActual ? kes(activePoint.actualKes) : "Upcoming"}
              </strong>
            </span>
            <span>
              Projected:{" "}
              <strong style={{ color: "var(--brand-primary)" }}>{kes(activePoint.projectedKes)}</strong>
            </span>
          </div>
        </div>
      )}
    </div>
  );
}

export function MiniSparkline({
  values,
  color = "var(--brand-primary)",
  width = 96,
  height = 30,
}: {
  values: number[];
  color?: string;
  width?: number;
  height?: number;
}) {
  if (values.length === 0) return null;
  const max = Math.max(1, ...values);
  const step = values.length > 1 ? width / (values.length - 1) : width;
  const path = values
    .map((v, i) => `${i === 0 ? "M" : "L"}${(i * step).toFixed(1)},${(height - (v / max) * (height - 4) - 2).toFixed(1)}`)
    .join(" ");
  return (
    <svg width={width} height={height} aria-hidden="true" style={{ display: "block" }}>
      <path className="wm-curve-line" d={path} stroke={color} strokeWidth="1.8" fill="none" />
    </svg>
  );
}

export function StatusBarRow({
  label,
  count,
  total,
  amountKes,
  color,
}: {
  label: string;
  count: number;
  total: number;
  amountKes: number;
  color: string;
}) {
  const pct = total > 0 ? Math.round((count / total) * 100) : 0;
  return (
    <div>
      <div className="d-flex justify-content-between align-items-center mb-1" style={{ fontSize: "0.78rem" }}>
        <span className="text-secondary">
          {label} <strong className="text-primary wm-tabular">{count}</strong>
        </span>
        <span className="wm-tabular fw-semibold">{kes(amountKes)}</span>
      </div>
      <div className="progress" style={{ height: 7, background: "var(--surface-3)", borderRadius: 99 }}>
        <div
          className="progress-bar"
          role="progressbar"
          style={{ width: `${pct}%`, background: color, borderRadius: 99 }}
          aria-valuenow={pct}
          aria-valuemin={0}
          aria-valuemax={100}
        />
      </div>
    </div>
  );
}
