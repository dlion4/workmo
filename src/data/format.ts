/* WORKMO — format helpers (workmoMO.md §12 helpers).
   Money → kes() · dates → EAT (Africa/Nairobi) · phones/accounts masked. */

import type { ContractType, Region, Requirement, Sector } from "@/types";

const EAT_TZ = "Africa/Nairobi";

/** KES 1,250,000 — tabular, always prefixed. */
export function kes(n: number): string {
  const sign = n < 0 ? "-" : "";
  return `${sign}KES ${Math.abs(Math.round(n)).toLocaleString("en-KE")}`;
}

/** Compact money for big figures: KES 1.2B */
export function kesCompact(n: number): string {
  const abs = Math.abs(n);
  if (abs >= 1_000_000_000) return `KES ${(n / 1_000_000_000).toFixed(1).replace(/\.0$/, "")}B`;
  if (abs >= 1_000_000) return `KES ${(n / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  if (abs >= 1_000) return `KES ${(n / 1_000).toFixed(1).replace(/\.0$/, "")}K`;
  return kes(n);
}

/** "12 Mar 2026 · 14:30 EAT" */
export function fmtDateTime(iso: string): string {
  const d = new Date(iso);
  const date = new Intl.DateTimeFormat("en-GB", {
    day: "2-digit", month: "short", year: "numeric", timeZone: EAT_TZ,
  }).format(d);
  const time = new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit", minute: "2-digit", hour12: false, timeZone: EAT_TZ,
  }).format(d);
  return `${date} · ${time} EAT`;
}

/** "12 Mar 2026" (EAT) */
export function fmtDate(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit", month: "short", year: "numeric", timeZone: EAT_TZ,
  }).format(new Date(iso));
}

/** "in 6 days" / "3 days ago" (EAT-based) */
export function relativeTime(iso: string): string {
  const diffMs = new Date(iso).getTime() - Date.now();
  const days = Math.round(diffMs / 86_400_000);
  const abs = Math.abs(days);
  if (abs === 0) return "today";
  if (abs === 1) return days > 0 ? "tomorrow" : "yesterday";
  return days > 0 ? `in ${abs} days` : `${abs} days ago`;
}

/** +254 712 *** 890 */
export function maskPhone(e164: string): string {
  const digits = e164.replace(/\D/g, "");
  if (digits.length < 10) return e164;
  const tail = digits.slice(-3);
  const head = digits.slice(0, 4);
  return `${head} ••• ${tail}`;
}

/** 0123 **** 6789 */
export function maskAccount(no: string): string {
  const digits = no.replace(/\D/g, "");
  if (digits.length < 8) return no;
  return `${digits.slice(0, 4)} •••• ${digits.slice(-4)}`;
}

/** "Oscar Kipkania" → "OK" */
export function memberInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
}

/* ---- chip class helpers (palette per §2.1) ---- */
export function regionChipClass(r: Region): string {
  return `wm-chip--region-${r}`;
}
export function sectorChipClass(s: Sector): string {
  return `wm-chip--sector-${s}`;
}
export function contractChipClass(c: ContractType): string {
  return c === "user-covers-all" ? "wm-chip--contract-user-covers" : `wm-chip--contract-${c}`;
}

export const REGION_LABEL: Record<Region, string> = {
  gulf: "Gulf", europe: "Europe", usa: "USA", japan: "Japan", canada: "Canada",
  uk: "UK", australia: "Australia", local: "Kenya · Local", other: "Other",
};

export const SECTOR_LABEL: Record<Sector, string> = {
  domestic: "Domestic", construction: "Construction", hospitality: "Hospitality",
  healthcare: "Healthcare", driver: "Driving", security: "Security", factory: "Factory",
  agriculture: "Agriculture", it: "IT", engineering: "Engineering", sales: "Sales", teaching: "Teaching",
};

export const REQUIREMENT_LABEL: Record<Requirement, string> = {
  passport: "Valid passport", "police-clearance": "Police clearance (Good Conduct)",
  "medical-fitness": "Medical fitness certificate", "offer-letter": "Signed offer letter",
  "air-ticket": "Air ticket", iqama: "Iqama (residence permit)", "gulf-medical": "Gulf-standard medical",
  "arabic-biodata": "Arabic bio-data form", "ds-160": "DS-160 form", "visa-interview": "Visa interview",
  coe: "Certificate of Eligibility (Japan)", "schengen-visa": "Schengen visa", insurance: "Travel insurance",
  lmes: "LMES / skills assessment", "work-permit": "Work permit", training: "Pre-departure training",
};

export { normalizePhoneKE, PHONE_PATTERN } from "@/data/counties";

/** Random-ish stable id for simulated refs: WM-XXX-2026-00042 */
export function simRef(prefix: string): string {
  const n = 10000 + Math.floor(Math.random() * 89999);
  return `WM-${prefix}-2026-${n}`;
}

/** fake latency 300–800ms for service calls (skeletons stay visible) */
export function fakeLatency(): Promise<void> {
  const ms = 300 + Math.floor(Math.random() * 500);
  return new Promise((resolve) => setTimeout(resolve, ms));
}
