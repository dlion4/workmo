"use client";

/* OfficeMap — stylised, network-free SVG map of Kenya with clickable office pins
   (the "map embed stub" — the live embed activates in Phase 2). Shared by H-3 and H-7.
   Also exports the EAT open/closed status helper used beside it. */

import { useEffect, useState, type CSSProperties } from "react";
import type { Office } from "@/types";
import { SimulatedChip } from "@/components/ui/badges";

/* ---- equirectangular projection for the stylised map ---- */
const VIEW_W = 392;
const VIEW_H = 412;
const K = 40;
const LON0 = 32.5;
const LAT0 = 5.3;
const px = (lon: number) => (lon - LON0) * K;
const py = (lat: number) => (LAT0 - lat) * K;
const toPoints = (pts: [number, number][]) => pts.map(([lon, lat]) => `${px(lon).toFixed(1)},${py(lat).toFixed(1)}`).join(" ");

const KENYA: [number, number][] = [
  [33.95, -1.0], [34.07, -1.05], [37.6, -3.0], [37.72, -3.3], [37.75, -3.55], [39.2, -4.68], [39.55, -4.4],
  [39.7, -4.02], [39.9, -3.6], [40.15, -3.22], [40.22, -2.75], [40.65, -2.5], [40.9, -2.25], [41.55, -1.65],
  [41.0, -0.87], [41.0, 2.8], [41.9, 3.98], [40.78, 4.28], [39.85, 3.85], [39.05, 3.5], [38.1, 3.62],
  [36.9, 4.42], [35.95, 4.62], [35.6, 4.95], [34.4, 4.62], [33.99, 4.22], [34.4, 3.7], [34.85, 2.55],
  [34.98, 1.7], [34.55, 1.12], [34.1, 0.6], [34.05, 0.1], [33.95, -0.45],
];
const LAKE_VICTORIA: [number, number][] = [
  [32.55, -0.95], [32.6, -0.3], [33.2, 0.2], [33.9, 0.22], [34.05, 0.05], [34.45, -0.1], [34.72, -0.08],
  [34.6, -0.28], [34.25, -0.4], [34.05, -0.62], [33.95, -1.0], [33.3, -1.3], [32.7, -1.25],
];
const LAKE_TURKANA: [number, number][] = [
  [35.95, 4.45], [36.2, 4.4], [36.3, 3.9], [36.5, 3.3], [36.68, 2.65], [36.55, 2.45], [36.35, 2.9], [36.1, 3.5], [35.9, 4.1],
];

/* ---- EAT open/closed status ---- */
const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function eatClock(d: Date): { day: number; minutes: number } {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Africa/Nairobi", weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(d);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return { day: Math.max(0, DAY_NAMES.indexOf(get("weekday"))), minutes: Number(get("hour")) * 60 + Number(get("minute")) };
}

const toMin = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};

function statusOf(o: Office, now: Date): { open: boolean; label: string } {
  const { day, minutes } = eatClock(now);
  const today = o.hours.find((h) => h.days.includes(day));
  if (today && minutes >= toMin(today.open) && minutes < toMin(today.close)) {
    return { open: true, label: `Open now · closes ${today.close} EAT` };
  }
  for (let i = 0; i < 8; i += 1) {
    const d = (day + i) % 7;
    const slot = o.hours.find((h) => h.days.includes(d));
    if (!slot || (i === 0 && minutes >= toMin(slot.open))) continue;
    const when = i === 0 ? "today" : i === 1 ? "tomorrow" : DAY_NAMES[d];
    return { open: false, label: `Closed · opens ${when} ${slot.open} EAT` };
  }
  return { open: false, label: "Closed" };
}

interface OfficeMapProps {
  offices: Office[];
  activeId: string;
  onSelect: (id: string) => void;
}

export function OfficeMap({ offices, activeId, onSelect }: OfficeMapProps) {
  return (
    <div className="wm-map">
      <svg viewBox={`0 0 ${VIEW_W} ${VIEW_H}`} className="wm-map__svg" role="img" aria-label="Stylised map of Kenya showing WORKMO's five offices">
        <polygon className="wm-map__land" points={toPoints(KENYA)} />
        <polygon className="wm-map__water" points={toPoints(LAKE_VICTORIA)} />
        <polygon className="wm-map__water" points={toPoints(LAKE_TURKANA)} />
        <text className="wm-map__label wm-map__label--water" x={px(32.6)} y={py(-1.1)}>L. Victoria</text>
        <text className="wm-map__label" x={px(33.2)} y={py(1.9)}>UGANDA</text>
        <text className="wm-map__label" x={px(38.0)} y={py(4.75)}>ETHIOPIA</text>
        <text className="wm-map__label" x={px(41.7)} y={py(1.2)} textAnchor="middle">SOMALIA</text>
        <text className="wm-map__label" x={px(35.4)} y={py(-3.6)}>TANZANIA</text>
        <text className="wm-map__label wm-map__label--water" x={px(40.9)} y={py(-3.95)} textAnchor="middle">Indian Ocean</text>
      </svg>
      {offices.map((o, i) => {
        const p = o.pin ?? { lon: o.lon, lat: o.lat };
        const isActive = o.id === activeId;
        const style = {
          left: `${(px(p.lon) / VIEW_W) * 100}%`,
          top: `${(py(p.lat) / VIEW_H) * 100}%`,
          ["--wm-dy" as never]: `${o.label.dy}px`,
        } as CSSProperties;
        return (
          <button
            key={o.id}
            type="button"
            className={`wm-map__pin wm-map__pin--${o.label.side}${o.kind === "hq" ? " wm-map__pin--hq" : ""}${isActive ? " is-active" : ""}`}
            style={style}
            onClick={() => onSelect(o.id)}
            aria-pressed={isActive}
            aria-label={`${o.name}, ${o.county}`}
          >
            <span className="wm-map__dot" aria-hidden="true">
              {o.kind === "hq" ? <i className="bi bi-star-fill" /> : i}
            </span>
            <span className="wm-map__name" aria-hidden="true">{o.name.replace(" hub", "")}</span>
          </button>
        );
      })}
    </div>
  );
}

export function MapBadge() {
  return <SimulatedChip>Map embed · SIMULATED</SimulatedChip>;
}

export function useClientNow(intervalMs = 60_000): Date | null {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const t = window.setInterval(() => setNow(new Date()), intervalMs);
    return () => window.clearInterval(t);
  }, [intervalMs]);
  return now;
}

/** chip for an office: "Open now · closes 17:30 EAT" / "Closed · opens tomorrow 08:00 EAT",
 *  computed on the client in EAT (never during SSR — avoids hydration drift). */
export function OfficeStatusChip({ office, now }: { office: Office; now: Date | null }) {
  const st = now ? statusOf(office, now) : null;
  if (!st) return <span className="wm-chip"><i className="bi bi-clock" aria-hidden="true" /> Hours shown in EAT</span>;
  return (
    <span className={`wm-chip ${st.open ? "wm-chip--ok" : "wm-chip--warn"}`}>
      <span className={st.open ? "wm-pulse wm-office__pulse" : "wm-office__dot"} aria-hidden="true" /> {st.label}
    </span>
  );
}
