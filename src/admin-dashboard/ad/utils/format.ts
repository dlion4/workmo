import { Region, Sector, ContractType, ApplicationState, JobRequirement } from "../types";

export function kes(amount: number): string {
  if (!Number.isFinite(amount)) return "KES 0";
  return `KES ${Math.round(amount).toLocaleString("en-KE")}`;
}

export function kesCompact(amount: number): string {
  if (!Number.isFinite(amount)) return "KES 0";
  if (Math.abs(amount) >= 1_000_000) return `KES ${(amount / 1_000_000).toFixed(2)}M`;
  if (Math.abs(amount) >= 1_000) return `KES ${(amount / 1_000).toFixed(0)}K`;
  return kes(amount);
}

export function fmtDate(iso: string): string {
  try {
    const d = new Date(iso);
    const date = d.toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      timeZone: "Africa/Nairobi",
    });
    const time = d.toLocaleTimeString("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
      timeZone: "Africa/Nairobi",
    });
    return `${date}, ${time} EAT`;
  } catch {
    return iso;
  }
}

export function fmtShortDate(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      timeZone: "Africa/Nairobi",
    });
  } catch {
    return iso;
  }
}

export function relativeTime(iso: string): string {
  try {
    const diff = Math.max(0, Date.now() - new Date(iso).getTime());
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return "Just now";
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    if (days < 30) return `${days}d ago`;
    return fmtShortDate(iso);
  } catch {
    return "Recently";
  }
}

export function daysUntil(iso: string): number {
  const diff = new Date(iso).getTime() - Date.now();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

export function maskPhone(phone: string): string {
  if (!phone) return "—";
  const cleaned = phone.replace(/\s+/g, "");
  if (cleaned.length >= 10) {
    return `${cleaned.slice(0, 7)} ••• ${cleaned.slice(-3)}`;
  }
  return phone;
}

export function maskAccount(acct: string): string {
  if (!acct) return "—";
  if (acct.length <= 4) return acct;
  return `•••• ${acct.slice(-4)}`;
}

export function memberInitials(name: string): string {
  if (!name) return "WM";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export const REGION_LABELS: Record<Region, string> = {
  gulf: "Gulf",
  europe: "Europe",
  usa: "USA",
  japan: "Japan",
  canada: "Canada",
  uk: "UK",
  australia: "Australia",
  local: "Kenya / Local",
  other: "Other",
};

export const SECTOR_LABELS: Record<Sector, string> = {
  domestic: "Domestic",
  construction: "Construction",
  hospitality: "Hospitality",
  healthcare: "Healthcare",
  driver: "Driver & Logistics",
  security: "Security",
  factory: "Factory",
  agriculture: "Agriculture",
  it: "IT & Tech",
  engineering: "Engineering",
  sales: "Sales",
  teaching: "Teaching",
};

export const CONTRACT_LABELS: Record<ContractType, string> = {
  "total-cover": "Total Cover",
  "half-half": "Half-Half",
  customizable: "Customizable",
  "user-covers-all": "Self-Funded",
  sponsored: "Sponsored",
  endowment: "Endowment",
  "local-first": "Local 1st-Mo",
};

export const APP_STATE_LABELS: Record<ApplicationState, string> = {
  submitted: "Submitted",
  verifying: "Verifying",
  approved: "Approved",
  contracted: "Contracted",
  secured: "Secured",
  abroad: "Abroad",
  working: "Working",
  repaying: "Repaying",
  completed: "Completed",
  rejected: "Rejected",
  frozen: "Frozen",
};

export function regionColorVar(region: Region): string {
  return `var(--region-${region})`;
}

export function sectorColorVar(sector: Sector): string {
  return `var(--sector-${sector})`;
}

export function contractColorVar(contract: ContractType): string {
  const key = contract === "user-covers-all" ? "user-covers" : contract;
  return `var(--contract-${key})`;
}

/** Contrast-safe ink derived from a contract palette token (for small text on light surfaces). */
export function contractInkVar(contract: ContractType): string {
  return `color-mix(in srgb, ${contractColorVar(contract)} 62%, black)`;
}

export function appStateColorVar(state: ApplicationState): string {
  const key = state === "submitted" ? "applied" : state;
  return `var(--app-${key})`;
}

/**
 * Region-aware abroad requirements checklist (workmoMO.md §13)
 */
export function defaultRequirementsForRegion(region: Region): JobRequirement[] {
  const base: JobRequirement[] = [
    { key: "national-id", label: "Kenyan National ID (8-digit IPRS)", mandatory: true },
    { key: "police-clearance", label: "DCI Certificate of Good Conduct", mandatory: true },
    { key: "medical", label: "Medical Fitness Certificate", mandatory: true },
    { key: "offer-letter", label: "Signed Employer Offer Letter", mandatory: true },
  ];
  if (region === "local") {
    return [
      ...base,
      { key: "kra-pin", label: "KRA PIN & NSSF/SHA Registration", mandatory: true, regionSpecific: true },
      { key: "local-ref", label: "2 Local Character References", mandatory: true, regionSpecific: true },
    ];
  }
  const abroad: JobRequirement[] = [
    { key: "passport", label: "Valid Passport (>18 months validity)", mandatory: true },
    ...base,
    { key: "air-ticket", label: "Confirmed Departure Air Ticket", mandatory: true },
  ];
  switch (region) {
    case "gulf":
      return [
        ...abroad,
        { key: "gamca", label: "GAMCA / WAFID Gulf Medical", mandatory: true, regionSpecific: true },
        { key: "iqama", label: "IQAMA / GCC Work Visa Stamp", mandatory: true, regionSpecific: true },
        { key: "arabic-bio", label: "Arabic Bio-Data & NITA Pre-Departure", mandatory: true, regionSpecific: true },
      ];
    case "europe":
      return [
        ...abroad,
        { key: "schengen", label: "National D / Schengen Work Visa", mandatory: true, regionSpecific: true },
        { key: "eu-insurance", label: "EU Travel & Health Insurance", mandatory: true, regionSpecific: true },
        { key: "lang-cert", label: "Language Certificate (A2/B1)", mandatory: false, regionSpecific: true },
      ];
    case "usa":
      return [
        ...abroad,
        { key: "ds-160", label: "DS-160 Confirmation & SEVIS/Petition", mandatory: true, regionSpecific: true },
        { key: "us-interview", label: "US Embassy Visa Interview Clearance", mandatory: true, regionSpecific: true },
      ];
    case "japan":
      return [
        ...abroad,
        { key: "coe", label: "Certificate of Eligibility (COE)", mandatory: true, regionSpecific: true },
        { key: "jlpt", label: "JLPT N4 / JFT-Basic Certificate", mandatory: true, regionSpecific: true },
      ];
    case "canada":
      return [
        ...abroad,
        { key: "lmia", label: "LMIA / Canadian Work Permit", mandatory: true, regionSpecific: true },
        { key: "biometrics", label: "IRCC Biometrics & Panel Medical", mandatory: true, regionSpecific: true },
      ];
    case "uk":
      return [
        ...abroad,
        { key: "cos", label: "Certificate of Sponsorship (CoS)", mandatory: true, regionSpecific: true },
        { key: "ielts", label: "IELTS UKVI & TB Test (IOM Nairobi)", mandatory: true, regionSpecific: true },
      ];
    case "australia":
      return [
        ...abroad,
        { key: "subclass-482", label: "Subclass 482/403 Visa & Skills Assessment", mandatory: true, regionSpecific: true },
        { key: "ielts-au", label: "English Proficiency (IELTS/PTE)", mandatory: true, regionSpecific: true },
      ];
    default:
      return abroad;
  }
}

/**
 * Real client-side file download helper (zero network calls)
 */
export function triggerDownload(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function toCsv(rows: Record<string, unknown>[]): string {
  if (!rows.length) return "";
  const headers = Object.keys(rows[0]);
  const esc = (v: unknown) => {
    const s = String(v ?? "").replace(/"/g, '""');
    return /[",\n]/.test(s) ? `"${s}"` : s;
  };
  return [headers.join(","), ...rows.map((r) => headers.map((h) => esc(r[h])).join(","))].join("\n");
}
