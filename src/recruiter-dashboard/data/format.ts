// src/data/format.ts — Formatting, identifier normalization & token color helpers
import type { DisplayCurrency, LeadStatus, Region, Sector } from "../types/workmo";

export function kes(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `KES ${safe.toLocaleString("en-KE")}`;
}

export function fmtDate(iso: string, includeTime = false): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  const options: Intl.DateTimeFormatOptions = {
    timeZone: "Africa/Nairobi",
    day: "2-digit",
    month: "short",
    year: "numeric",
    ...(includeTime ? { hour: "2-digit", minute: "2-digit", hour12: false } : {}),
  };
  return `${new Intl.DateTimeFormat("en-KE", options).format(d)}${includeTime ? " EAT" : ""}`;
}

export function relativeTime(iso: string): string {
  if (!iso) return "just now";
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 45) return "just now";
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return `${Math.floor(diffSec / 86400)}d ago`;
}

export function normalizeKenyanPhone(raw: string): string {
  const cleaned = raw.replace(/[^\d+]/g, "");
  if (/^\+254[17]\d{8}$/.test(cleaned)) return cleaned;
  if (/^254[17]\d{8}$/.test(cleaned)) return `+${cleaned}`;
  if (/^0[17]\d{8}$/.test(cleaned)) return `+254${cleaned.slice(1)}`;
  if (/^[17]\d{8}$/.test(cleaned)) return `+254${cleaned}`;
  return cleaned;
}

export function detectKenyanCarrier(phone: string): "Safaricom" | "Airtel" | "Telkom" | "Unknown" {
  const norm = normalizeKenyanPhone(phone);
  if (!norm.startsWith("+254") || norm.length < 7) return "Unknown";
  const prefix = norm.slice(4, 6);
  if (["70", "71", "72", "74", "79", "11"].includes(prefix)) return "Safaricom";
  if (["73", "75", "76", "78", "10"].includes(prefix)) return "Airtel";
  if (["77"].includes(prefix)) return "Telkom";
  return "Unknown";
}

export function maskPhone(phone: string): string {
  const norm = normalizeKenyanPhone(phone);
  if (norm.length < 10) return phone || "—";
  return `${norm.slice(0, 7)}•••${norm.slice(-3)}`;
}

export function maskAccount(acct: string): string {
  const clean = acct.replace(/\s+/g, "");
  if (clean.length <= 4) return clean || "—";
  return `${"•".repeat(Math.max(4, clean.length - 4))}${clean.slice(-4)}`;
}

export function memberInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "WR";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function generateRefCode(name: string, county: string): string {
  const initials = memberInitials(name).replace(/[^A-Z]/g, "W");
  const countyCode = (county || "KE").replace(/[^A-Za-z]/g, "").slice(0, 3).toUpperCase().padEnd(2, "K");
  const digits = String(Math.floor(1000 + Math.random() * 9000));
  return `WM-REF-${initials}${countyCode}-${digits}`;
}

export function generateSimulatedHash(seed: string): string {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  const partA = Math.abs(h).toString(16).padStart(8, "0");
  const partB = Math.abs(Math.imul(h, 2654435761)).toString(16).padStart(8, "0");
  return `sha256:sim-${partA}${partB}9e4c`;
}

export function leadStateColorVar(status: LeadStatus): string {
  const map: Record<LeadStatus, string> = {
    new: "var(--lead-new)",
    inactive: "var(--lead-inactive)",
    pending: "var(--lead-pending)",
    active: "var(--lead-active)",
    onboarded: "var(--lead-onboarded)",
    solid: "var(--lead-solid)",
  };
  return map[status];
}

export function regionColorVar(region: Region): string {
  const map: Record<Region, string> = {
    gulf: "var(--region-gulf)",
    europe: "var(--region-europe)",
    usa: "var(--region-usa)",
    japan: "var(--region-japan)",
    canada: "var(--region-canada)",
    uk: "var(--region-uk)",
    australia: "var(--region-australia)",
    local: "var(--region-local)",
    other: "var(--region-other)",
  };
  return map[region];
}

export function sectorColorVar(sector: Sector): string {
  const map: Record<Sector, string> = {
    domestic: "var(--sector-domestic)",
    construction: "var(--sector-construction)",
    hospitality: "var(--sector-hospitality)",
    healthcare: "var(--sector-healthcare)",
    driver: "var(--sector-driver)",
    security: "var(--sector-security)",
    factory: "var(--sector-factory)",
    agriculture: "var(--sector-agriculture)",
    it: "var(--sector-it)",
    engineering: "var(--sector-engineering)",
    sales: "var(--sector-sales)",
    teaching: "var(--sector-teaching)",
  };
  return map[sector];
}

export function buildInviteUrl(referralCode: string, leadId?: string): string {
  const base = `https://workmo.co.ke/apply?ref=${encodeURIComponent(referralCode)}`;
  return leadId ? `${base}&lead=${encodeURIComponent(leadId)}` : base;
}

export const DISPLAY_FX_RATES: Record<DisplayCurrency, { rate: number; symbol: string; label: string }> = {
  KES: { rate: 1, symbol: "KES", label: "KES · Kenyan Shilling" },
  USD: { rate: 1 / 129.2, symbol: "USD", label: "USD · US Dollar" },
  AED: { rate: 1 / 35.18, symbol: "AED", label: "AED · UAE Dirham" },
  SAR: { rate: 1 / 34.45, symbol: "SAR", label: "SAR · Saudi Riyal" },
  GBP: { rate: 1 / 163.5, symbol: "GBP", label: "GBP · British Pound" },
  EUR: { rate: 1 / 139.8, symbol: "EUR", label: "EUR · Euro" },
};

export function formatConverted(amountKes: number, currency: DisplayCurrency): string {
  if (currency === "KES") return kes(amountKes);
  const { rate, symbol } = DISPLAY_FX_RATES[currency];
  const converted = (Number.isFinite(amountKes) ? amountKes : 0) * rate;
  return `≈ ${symbol} ${converted.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}
