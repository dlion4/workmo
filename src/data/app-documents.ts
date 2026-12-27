/* J-7 Documents — the worker's vault: worker-uploaded files, WORKMO-procured
   documents, the contracts needing e-signature, and expiries. Dates EAT. */

import type { DocKind, DocSource, DocStatus, VaultDoc } from "@/types/documents";

export const DOC_KIND_META: Record<DocKind, { label: string; icon: string; chip: string }> = {
  passport: { label: "Passport", icon: "bi-file-earmark-person", chip: "wm-chip--info" },
  medical: { label: "Medical", icon: "bi-heart-pulse", chip: "wm-chip--region-japan" },
  visa: { label: "Visa", icon: "bi-stamp", chip: "wm-chip--region-europe" },
  "offer-letter": { label: "Offer letter", icon: "bi-file-earmark-text", chip: "wm-chip--ok" },
  "employment-contract": { label: "Employment contract", icon: "bi-briefcase", chip: "wm-chip--contract-half-half" },
  "repayment-contract": { label: "Repayment contract", icon: "bi-cash-stack", chip: "wm-chip--contract-total-cover" },
  "endowment-agreement": { label: "Endowment agreement", icon: "bi-mortarboard", chip: "wm-chip--contract-endowment" },
  certificate: { label: "Certificate", icon: "bi-award", chip: "wm-chip--sector-teaching" },
  id: { label: "ID", icon: "bi-person-vcard", chip: "wm-chip--info" },
  clearance: { label: "Police clearance", icon: "bi-shield-check", chip: "wm-chip--region-canada" },
  other: { label: "Other", icon: "bi-file-earmark", chip: "" },
};

export const DOC_STATUS_META: Record<DocStatus, { label: string; chip: string }> = {
  missing: { label: "Missing", chip: "wm-chip--bad" },
  draft: { label: "Draft", chip: "" },
  uploaded: { label: "Uploaded", chip: "wm-chip--info" },
  verifying: { label: "Verifying", chip: "wm-chip--warn" },
  verified: { label: "Verified", chip: "wm-chip--ok" },
  signed: { label: "Signed", chip: "wm-chip--ok" },
  expired: { label: "Expired", chip: "wm-chip--bad" },
};

export const DOC_SOURCE_META: Record<DocSource, { label: string; icon: string }> = {
  worker: { label: "Worker-uploaded", icon: "bi-person-up" },
  workmo: { label: "WORKMO-procured", icon: "bi-patch-check" },
};

/** deterministic SIMULATED signature hash (FNV-1a over the payload, hex) */
export function simulatedHash(payload: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < payload.length; i += 1) {
    h1 ^= payload.charCodeAt(i);
    h1 = Math.imul(h1, 0x01000193) >>> 0;
    h2 = (h2 + payload.charCodeAt(i) * (i + 7)) >>> 0;
  }
  const part = (n: number) => n.toString(16).padStart(8, "0");
  return `sha256:${part(h1)}${part(h2)}${part(h1 ^ h2)}${part((h1 + h2) >>> 0)}`;
}

const A412 = { applicationId: "WM-APP-2026-00412", applicationLabel: "Security Guard · Gulf Star Security" };
const A388 = { applicationId: "WM-APP-2026-00388", applicationLabel: "Farm Supervisor · Sunfield Farms" };

export const VAULT_DOCS: VaultDoc[] = [
  {
    id: "WM-DOC-2026-0412-01", name: "Medical fitness certificate (Wafid)", kind: "medical", source: "worker", status: "missing", ...A412,
    expiry: "2027-06-04T17:00:00+03:00", versions: [], audit: [
      { id: "AU-1", at: "2026-11-28T10:20:00+03:00", actor: "System", event: "Slot created by medical booking SR-2026-0041" },
      { id: "AU-2", at: "2026-11-29T08:05:00+03:00", actor: "Grace Njeri", event: "Reminder sent — due 4 Dec 2026" },
    ],
    previewNote: "No file yet. Upload the clinic certificate after your 3 Dec appointment at Kakamega Level 5.",
  },
  {
    id: "WM-DOC-2026-0412-02", name: "Police clearance (DCI)", kind: "clearance", source: "worker", status: "verifying", ...A412,
    issuedAt: "2026-11-24T11:00:00+03:00", expiry: "2027-05-24T11:00:00+03:00", sizeKb: 412, pages: 1,
    versions: [{ id: "V-1", v: 1, at: "2026-11-24T11:04:00+03:00", by: "Oscar Kipkania", sizeKb: 412, note: "Original scan from DCI Nairobi" }],
    audit: [
      { id: "AU-3", at: "2026-11-24T11:04:00+03:00", actor: "Oscar Kipkania", event: "Uploaded v1" },
      { id: "AU-4", at: "2026-11-24T11:30:00+03:00", actor: "Verification queue", event: "Queued for verification" },
    ],
    previewNote: "1-page PDF · 412 KB · awaiting verification against the DCI register.",
    ocrFields: [
      { label: "Certificate no.", value: "DCI/GC/2026/88412", confidence: 0.97 },
      { label: "Issued", value: "24 Nov 2026", confidence: 0.99 },
      { label: "Name", value: "Oscar Kipkania Omondi", confidence: 0.96 },
    ],
  },
  {
    id: "WM-DOC-2026-0412-03", name: "Offer letter — Gulf Star Security", kind: "offer-letter", source: "workmo", status: "missing", ...A412,
    procuredBy: "Jobs desk · Mombasa hub", expiry: "2027-01-15T17:00:00+03:00", needsSignature: true, versions: [],
    audit: [{ id: "AU-5", at: "2026-11-26T15:40:00+03:00", actor: "Rehema Milimo", event: "Offer letter received from employer and filed" }],
    previewNote: "3-page PDF from the employer. Review the salary, hours and housing clauses, then e-sign.",
    ocrFields: [
      { label: "Monthly salary", value: "SAR 2,800", confidence: 0.98 },
      { label: "Contract", value: "24 months, renewable once", confidence: 0.95 },
      { label: "Accommodation", value: "Provided on compound", confidence: 0.93 },
    ],
  },
  {
    id: "WM-DOC-2026-0412-04", name: "Employment contract (e-sign)", kind: "employment-contract", source: "workmo", status: "missing", ...A412,
    procuredBy: "Legal & compliance", needsSignature: true, versions: [],
    audit: [{ id: "AU-6", at: "2026-11-26T15:45:00+03:00", actor: "Legal & compliance", event: "Contract template populated for signature" }],
    previewNote: "5-page contract. Read the passport-retention and repatriation clauses before signing.",
  },
  {
    id: "WM-DOC-2026-0412-05", name: "Repayment contract (Total Cover)", kind: "repayment-contract", source: "workmo", status: "missing", ...A412,
    procuredBy: "Finance desk", needsSignature: true, versions: [],
    audit: [{ id: "AU-7", at: "2026-11-27T09:10:00+03:00", actor: "Finance desk", event: "Repayment schedule KES 246,000 over 18 months attached" }],
    previewNote: "4-page repayment agreement: KES 246,000 financed, 12% reducing, 18 instalments after first salary.",
  },
  {
    id: "WM-DOC-2026-0412-06", name: "Arabic bio-data form", kind: "other", source: "worker", status: "missing", ...A412,
    expiry: "2027-02-15T17:00:00+03:00", versions: [],
    audit: [{ id: "AU-8", at: "2026-11-27T10:00:00+03:00", actor: "System", event: "Gulf requirement added to vault" }],
    previewNote: "Blank bio-data form. Fill it in, sign, and upload a clear photo.",
  },
  {
    id: "WM-DOC-2026-0000-01", name: "Passport (bio page)", kind: "passport", source: "worker", status: "verified",
    issuedAt: "2021-02-02T10:00:00+03:00", expiry: "2031-02-01T10:00:00+03:00", sizeKb: 780, pages: 1,
    versions: [
      { id: "V-1", v: 1, at: "2026-11-21T10:00:00+03:00", by: "Oscar Kipkania", sizeKb: 640, note: "First upload" },
      { id: "V-2", v: 2, at: "2027-01-08T09:12:00+03:00", by: "Oscar Kipkania", sizeKb: 780, note: "Rescanned all four corners visible" },
    ],
    audit: [
      { id: "AU-9", at: "2026-11-21T10:00:00+03:00", actor: "Oscar Kipkania", event: "Uploaded v1" },
      { id: "AU-10", at: "2026-11-21T14:22:00+03:00", actor: "Grace Njeri", event: "Verified against the passport register" },
      { id: "AU-11", at: "2027-01-08T09:12:00+03:00", actor: "Oscar Kipkania", event: "Replaced with v2 (higher resolution)" },
    ],
    previewNote: "1-page JPG · 780 KB · bio page, all four corners visible and glare-free.",
    ocrFields: [
      { label: "Document no.", value: "BK4412876", confidence: 0.99 },
      { label: "Surname", value: "OMONDI", confidence: 0.99 },
      { label: "Given names", value: "BRIAN OTIENO", confidence: 0.98 },
      { label: "Date of expiry", value: "01 Feb 2031", confidence: 0.97 },
    ],
  },
  {
    id: "WM-DOC-2026-0000-02", name: "KRA PIN certificate", kind: "id", source: "worker", status: "verified",
    issuedAt: "2022-04-14T10:00:00+03:00", sizeKb: 210, pages: 1,
    versions: [{ id: "V-1", v: 1, at: "2026-11-22T09:00:00+03:00", by: "Oscar Kipkania", sizeKb: 210, note: "iTax download" }],
    audit: [
      { id: "AU-12", at: "2026-11-22T09:00:00+03:00", actor: "Oscar Kipkania", event: "Uploaded v1" },
      { id: "AU-13", at: "2026-11-22T16:40:00+03:00", actor: "Verification queue", event: "Verified against iTax" },
    ],
    previewNote: "1-page PDF · 210 KB · PIN matches the name on your national ID.",
    ocrFields: [{ label: "KRA PIN", value: "A012345678Z", confidence: 0.99 }, { label: "Name", value: "Oscar Kipkania Omondi", confidence: 0.97 }],
  },
  {
    id: "WM-DOC-2026-0000-03", name: "Certificate of good conduct (2025)", kind: "clearance", source: "worker", status: "expired",
    issuedAt: "2025-11-02T10:00:00+03:00", expiry: "2026-05-02T10:00:00+03:00", sizeKb: 395, pages: 1,
    versions: [{ id: "V-1", v: 1, at: "2026-02-26T12:00:00+03:00", by: "Oscar Kipkania", sizeKb: 395, note: "2025 DCI certificate" }],
    audit: [
      { id: "AU-14", at: "2026-02-26T12:00:00+03:00", actor: "Oscar Kipkania", event: "Uploaded v1" },
      { id: "AU-15", at: "2026-05-03T00:05:00+03:00", actor: "System", event: "Marked expired (validity 6 months)" },
    ],
    previewNote: "Expired 2 May 2026 — replaces the current police clearance requirement until renewed.",
  },
  {
    id: "WM-DOC-2026-0000-04", name: "Next-of-kin consent form", kind: "other", source: "worker", status: "signed",
    sizeKb: 148, pages: 2,
    versions: [{ id: "V-1", v: 1, at: "2026-11-23T10:00:00+03:00", by: "Oscar Kipkania", sizeKb: 148, note: "Signed digitally" }],
    audit: [
      { id: "AU-16", at: "2026-11-23T10:00:00+03:00", actor: "Oscar Kipkania", event: "Signed with e-sign (drawn)" },
      { id: "AU-17", at: "2026-11-23T10:01:00+03:00", actor: "System", event: "Signature hash recorded" },
    ],
    signature: { signer: "Oscar Kipkania", signerId: "WM-MBR-00123", signedAt: "2026-11-23T10:00:00+03:00", hash: "sha256:4f1c9ab27e0d8c11223344556677889a", method: "drawn", ip: "197.248.x.x (Nairobi)" },
    previewNote: "2-page PDF · 148 KB · signed by you, countersigned copy in the vault.",
  },
  {
    id: "WM-DOC-2026-0388-01", name: "Local offer letter — Sunfield Farms", kind: "offer-letter", source: "workmo", status: "verified", ...A388,
    procuredBy: "Jobs desk · Nairobi HQ", issuedAt: "2026-11-24T08:00:00+03:00", sizeKb: 260, pages: 2,
    versions: [{ id: "V-1", v: 1, at: "2026-11-24T08:00:00+03:00", by: "Jobs desk", sizeKb: 260, note: "Employer-issued offer letter" }],
    audit: [{ id: "AU-18", at: "2026-11-24T08:10:00+03:00", actor: "Grace Njeri", event: "Verified against the employer register" }],
    previewNote: "2-page PDF · 260 KB · KES 48,000/month with on-site housing.",
  },
  {
    id: "WM-DOC-2026-0388-02", name: "Repayment contract (Local First-Month-Cover)", kind: "repayment-contract", source: "workmo", status: "missing", ...A388,
    procuredBy: "Finance desk", needsSignature: true, versions: [],
    audit: [{ id: "AU-19", at: "2026-11-24T09:30:00+03:00", actor: "Finance desk", event: "Local cover KES 24,000 over 3 months attached" }],
    previewNote: "3-page agreement: first month covered, repaid over 3 instalments of KES 8,400.",
  },
  {
    id: "WM-DOC-2026-0019-01", name: "English test result (IELTS Academic)", kind: "certificate", source: "worker", status: "verified",
    issuedAt: "2026-08-19T10:00:00+03:00", expiry: "2028-08-19T10:00:00+03:00", sizeKb: 320, pages: 1,
    versions: [{ id: "V-1", v: 1, at: "2026-09-02T10:00:00+03:00", by: "Oscar Kipkania", sizeKb: 320, note: "British Council e-TRF" }],
    audit: [{ id: "AU-20", at: "2026-09-02T11:00:00+03:00", actor: "Verification queue", event: "Verified against the British Council TRF number" }],
    previewNote: "1-page PDF · 320 KB · overall band 6.0 (reading 6.5, speaking 6.0).",
    ocrFields: [{ label: "Overall band", value: "6.0", confidence: 0.98 }, { label: "TRF no.", value: "26KE0041288OMO001A", confidence: 0.96 }],
  },
  {
    id: "WM-DOC-2026-0019-02", name: "Training certificate — construction safety", kind: "certificate", source: "worker", status: "verified",
    issuedAt: "2026-06-21T16:00:00+03:00", sizeKb: 190, pages: 1,
    versions: [{ id: "V-1", v: 1, at: "2026-06-22T09:00:00+03:00", by: "Oscar Kipkania", sizeKb: 190, note: "WORKMO Mombasa hub certificate" }],
    audit: [{ id: "AU-21", at: "2026-06-22T09:20:00+03:00", actor: "Training desk", event: "Certificate matched to attendance record" }],
    previewNote: "1-page PDF · 190 KB · Construction site safety, 5 days, Mombasa hub.",
  },
  {
    id: "WM-DOC-2026-0412-07", name: "Visa stamp — Saudi work visa", kind: "visa", source: "workmo", status: "missing", ...A412,
    procuredBy: "Visa desk · Nairobi", expiry: "2027-04-15T17:00:00+03:00", versions: [],
    audit: [{ id: "AU-22", at: "2026-11-26T15:50:00+03:00", actor: "Visa desk", event: "Visa file prepared; stamp follows the medical clearance" }],
    previewNote: "Not issued yet. The visa desk files once your Wafid medical clears.",
  },
  {
    id: "WM-DOC-2026-0412-08", name: "Air ticket e-receipt (NBO → RUH)", kind: "other", source: "workmo", status: "missing", ...A412,
    procuredBy: "Travel desk", versions: [],
    audit: [{ id: "AU-23", at: "2026-11-29T08:05:00+03:00", actor: "Travel desk", event: "Ticket held with Saudia, issued after the visa stamp" }],
    previewNote: "Held booking, not issued. The e-receipt lands in the vault the day the ticket is issued.",
  },
  {
    id: "WM-DOC-2026-0100-01", name: "Endowment agreement (draft)", kind: "endowment-agreement", source: "workmo", status: "draft",
    procuredBy: "Endowment committee", needsSignature: true, versions: [],
    audit: [{ id: "AU-24", at: "2026-11-12T10:00:00+03:00", actor: "Endowment committee", event: "Draft agreement prepared for merit candidates" }],
    previewNote: "Draft: 10% salary give-back instead of fixed instalments. Sign only if your endowment application is approved.",
  },
];

/** WORKMO-procured summary (§S6) */
export const PROCURED = [
  { docId: "WM-DOC-2026-0412-03", desk: "Jobs desk · Mombasa hub", collectedAt: "2026-11-26T15:40:00+03:00", reference: "GSS/OL/2026/114" },
  { docId: "WM-DOC-2026-0388-01", desk: "Jobs desk · Nairobi HQ", collectedAt: "2026-11-24T08:00:00+03:00", reference: "SFF/OL/2026/088" },
  { docId: "WM-DOC-2026-0412-04", desk: "Legal & compliance", collectedAt: "2026-11-26T15:45:00+03:00", reference: "WM-CTR-EMPL-0412" },
];

export const DOC_FAQ = [
  { q: "Who can see my documents?", a: "Only the WORKMO desks that need them for your application — verification, the visa desk and finance for repayment contracts. Your recruiter sees status only, never file contents. Every view is logged in the audit tab of the document." },
  { q: "What happens if a document expires?", a: "Anything expiring within 90 days is flagged in Expiry & renewals. Renewals can be requested through Services (J-4); until a replacement is verified the document shows as expired." },
  { q: "Can I delete a document?", a: "You can revoke a document, which hides it from your application and records the reason. The file itself is retained for seven years because Kenyan and NEA rules require an audit trail." },
  { q: "Is my signature legally binding?", a: "Yes, in this build the flow mirrors the Phase 2 e-sign service: the signature, timestamp, signer identity and a cryptographic hash are recorded. Real certificates are issued by the e-sign provider in Phase 2." },
  { q: "Why do some documents say WORKMO-procured?", a: "Where WORKMO applied on your behalf — visa stamps, offer letters, Iqama, air ticket receipts — the desk files the document for you and it appears as WORKMO-procured with a verified badge." },
];
