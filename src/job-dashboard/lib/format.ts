import type { CSSProperties } from "react";
import type { ContractKey, RegionKey, SectorKey } from "@/job-dashboard/types/employers";

export function kes(amount: number): string {
  return `KES ${new Intl.NumberFormat("en-KE", { maximumFractionDigits: 0 }).format(amount)}`;
}

export function initials(name: string): string {
  return name
    .replace(/[^a-zA-Z\s]/g, "")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function chipStyle(token: string): CSSProperties {
  return { ["--chip-color" as string]: `var(${token})` } as CSSProperties;
}

export const regionToken = (region: RegionKey): string => `--region-${region}`;
export const sectorToken = (sector: SectorKey): string => `--sector-${sector}`;
export const contractToken = (contract: ContractKey): string => `--contract-${contract}`;
export const appStatusToken = (status: string): string => `--app-${status}`;

export function avatarTone(region: RegionKey): CSSProperties {
  return {
    background: `color-mix(in srgb, var(--region-${region}) 14%, var(--surface-1))`,
    color: `var(--region-${region})`,
    border: `1px solid color-mix(in srgb, var(--region-${region}) 28%, transparent)`,
  };
}

export function stars(rating: number): { full: number; half: boolean; empty: number } {
  const full = Math.floor(rating);
  const half = rating - full >= 0.25 && rating - full < 0.9;
  const empty = 5 - full - (half ? 1 : 0);
  return { full, half, empty };
}

export function serializeQuery(params: Record<string, string | undefined>): string {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value) search.set(key, value);
  });
  const value = search.toString();
  return value ? `?${value}` : "";
}
