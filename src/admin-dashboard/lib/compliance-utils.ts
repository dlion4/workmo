/** Local-only evidence helpers. Production signing keys belong on the server. */
export async function sha256(text: string): Promise<string> {
  const bytes = new TextEncoder().encode(text);
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(hash)).map((b) => b.toString(16).padStart(2, "0")).join("");
}
export async function hmacManifest(payload: string) {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", encoder.encode("WORKMO_PHASE1_HMAC_DEMO_KEY_ONLY"), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const signed = await crypto.subtle.sign("HMAC", key, encoder.encode(payload));
  return Array.from(new Uint8Array(signed)).map((b) => b.toString(16).padStart(2, "0")).join("");
}
export function downloadEvidence(filename: string, content: string, type = "application/json") {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement("a"); a.href = url; a.download = filename; a.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
}
export function csvCell(value: unknown): string { return `"${String(value ?? "").replace(/"/g, '""')}"`; }
export function toCsv(rows: Record<string, unknown>[]): string {
  if (!rows.length) return "No records";
  const keys = Object.keys(rows[0]!);
  return [keys.join(","), ...rows.map((r) => keys.map((k) => csvCell(r[k])).join(","))].join("\n");
}
export const SAMPLE_FIELDS: Record<string, string> = {
  worker_name: "Oscar Kipkania", employer_name: "Al Noor Facilities LLC", salary_kes: "85,000",
  job_country: "Saudi Arabia", principal_kes: "180,000", instalment_kes: "15,000", term_months: "12",
  endowment_ref: "WM-END-2026-014", covered_amount_kes: "220,000", sponsor_name: "Mombasa Education Trust",
  sponsor_amount_kes: "150,000", recruiter_name: "Faith Chebet", commission_model: "per-head", rate_kes: "500",
  first_month_kes: "35,000", county: "Kisumu", worker_share_kes: "90,000", workmo_share_kes: "90,000",
  processing_purpose: "placement verification", retention_years: "7", emergency_contact: "+254 712 440 109",
  coverage_tier: "Gold", job_ref: "WM-JOB-2026-031", start_date: "01 Mar 2026",
};
export function fillTemplate(body: string) { return body.replace(/\{\{(\w+)\}\}/g, (_, key: string) => SAMPLE_FIELDS[key] ?? `[${key}]`); }
export function formatBytes(bytes: number) { return bytes > 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`; }
