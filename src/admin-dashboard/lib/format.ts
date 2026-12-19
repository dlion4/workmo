/** WORKMO format helpers — KES money, EAT dates, masks, initials. */

/** Platform "now" anchor — keeps mock data consistent regardless of runtime clock. */
export const NOW_EAT = new Date("2026-02-18T09:42:00+03:00");

const nf = new Intl.NumberFormat("en-KE", { maximumFractionDigits: 0 });

/** kes(12500) → "KES 12,500" */
export function kes(n: number): string {
  return `KES ${nf.format(Math.round(n))}`;
}

/** Compact axis money: 12500 → "12.5K", 1400000 → "1.4M" */
export function kesShort(n: number): string {
  if (Math.abs(n) >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (Math.abs(n) >= 1_000) return `${(n / 1_000).toFixed(n % 1000 === 0 ? 0 : 1)}K`;
  return String(Math.round(n));
}

export function fmtDate(iso: string): string {
  return new Intl.DateTimeFormat("en-KE", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Africa/Nairobi",
  }).format(new Date(iso));
}

export function fmtDateTime(iso: string): string {
  return new Intl.DateTimeFormat("en-KE", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
    timeZone: "Africa/Nairobi",
  }).format(new Date(iso));
}

export function relativeTime(iso: string): string {
  const then = new Date(iso).getTime();
  const mins = Math.max(1, Math.round((NOW_EAT.getTime() - then) / 60000));
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.round(hrs / 24);
  if (days < 30) return `${days}d ago`;
  const months = Math.round(days / 30);
  return `${months}mo ago`;
}

export function maskPhone(p: string): string {
  // +254 7XX ••• ••1 — keep first network digits + last digit
  const d = p.replace(/\D/g, "");
  return `+254 ${d.slice(3, 6)} ••• ••${d.slice(-1)}`;
}

export function maskAccount(a: string): string {
  return `•••• ${a.replace(/\D/g, "").slice(-4)}`;
}

export function initials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");
}

const AVATAR_TONES = ["blue", "gold", "green", "purple", "red", "navy"] as const;
export type AvatarTone = (typeof AVATAR_TONES)[number];

export function avatarTone(seed: string): AvatarTone {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) % 997;
  return AVATAR_TONES[h % AVATAR_TONES.length];
}

/** Read a CSS custom property from :root — keeps raw hex out of .tsx (charts too). */
const cssVarCache = new Map<string, string>();
export function cssVar(name: string): string {
  const hit = cssVarCache.get(name);
  if (hit) return hit;
  // Server render has no DOM — fall back to the neutral default (client
  // re-render hydrates the real token value; charts paint client-side anyway).
  const v =
    typeof document === "undefined"
      ? ""
      : getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  cssVarCache.set(name, v);
  return v || "#94a3b8";
}

/** Deterministic pseudo-random from a string seed (stable mock series). */
export function seeded(seed: string): () => number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h += h << 13;
    h ^= h >>> 7;
    h += h << 3;
    h ^= h >>> 17;
    h += h << 5;
    return ((h >>> 0) % 1000) / 1000;
  };
}
