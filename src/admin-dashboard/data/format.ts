export function kes(value: number): string {
  return `KES ${new Intl.NumberFormat("en-KE", { maximumFractionDigits: 0 }).format(value)}`;
}

export function formatEAT(value: string, options?: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat("en-KE", {
    timeZone: "Africa/Nairobi",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    ...options,
  }).format(new Date(value));
}

export function shortEAT(value: string): string {
  return formatEAT(value, { day: "2-digit", month: "short", year: undefined, hour: undefined, minute: undefined });
}

export function feeFor(amountKes: number, rail: "mpesa" | "bank-eft" | "airtel" | "wallet-transfer"): number {
  if (rail === "mpesa") return Math.max(30, Math.round(amountKes * 0.015));
  if (rail === "bank-eft") return Math.max(50, Math.round(amountKes * 0.005));
  if (rail === "airtel") return Math.max(25, Math.round(amountKes * 0.01));
  return 0;
}

export function statusLabel(status: string): string {
  const labels: Record<string, string> = {
    requested: "Requested",
    "otp-verified": "OTP verified",
    submitted: "Submitted",
    processing: "Processing",
    settled: "Settled",
    rejected: "Rejected",
    reversed: "Reversed",
    active: "Active",
    cooling: "24h hold",
    "pending-review": "Review required",
    inactive: "Removed",
  };
  return labels[status] ?? status;
}