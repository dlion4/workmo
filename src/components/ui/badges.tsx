/* Badge chips — thin wrappers over the §2.1 palette classes in wm.css. */

import type { ContractType, Region, Sector } from "@/types";
import { REGION_LABEL, SECTOR_LABEL, contractChipClass, regionChipClass, sectorChipClass } from "@/data/format";

export function RegionChip({ region, icon = true }: { region: Region; icon?: boolean }) {
  return (
    <span className={`wm-chip wm-chip--dot ${regionChipClass(region)}`}>
      {icon ? <i className="bi bi-geo-alt-fill" aria-hidden="true" /> : null}
      {REGION_LABEL[region]}
    </span>
  );
}

export function SectorChip({ sector }: { sector: Sector }) {
  return <span className={`wm-chip ${sectorChipClass(sector)}`}>{SECTOR_LABEL[sector]}</span>;
}

export function ContractChip({ type, label }: { type: ContractType; label: string }) {
  return <span className={`wm-chip wm-chip--dot ${contractChipClass(type)}`}>{label}</span>;
}

export function SimulatedChip({ children = "SIMULATED · backend Phase 2" }: { children?: string }) {
  return (
    <span className="wm-chip wm-chip--simulated">
      <i className="bi bi-stars" aria-hidden="true" />
      {children}
    </span>
  );
}

/** 0–5 rating with half stars; numeric value rendered tabular. */
export function RatingStars({ rating }: { rating: number }) {
  const icon = (i: number) => (rating >= i + 0.75 ? "bi-star-fill" : rating >= i + 0.25 ? "bi-star-half" : "bi-star");
  return (
    <span className="wm-stars" role="img" aria-label={`Rated ${rating.toFixed(1)} out of 5`}>
      {Array.from({ length: 5 }).map((_, i) => (
        <i key={i} className={`bi ${icon(i)}`} aria-hidden="true" />
      ))}
      <span className="wm-num ms-1" aria-hidden="true">
        {rating.toFixed(1)}
      </span>
    </span>
  );
}
