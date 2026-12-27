/* WORKMO — J-7 Documents & Files (Phase-1 mutable store).
   Phase-2 signatures:
   GET  /api/app/documents?kind=&source=&status=&application=
   POST /api/app/documents               → uploadDocument(input)
   POST /api/app/documents/:id/sign      → signDocument({ signer, method, hash })
   POST /api/app/documents/:id/replace   → replaceDocument(file)
   POST /api/app/documents/:id/revoke    → revokeDocument(reason)
   POST /api/app/documents/:id/renew     → requestRenewal(service)
   POST /api/app/documents/:id/share     → shareDocument({ to, days })   */

import type { SimResult } from "@/types";
import type { DocKind, DocSignature, DocStatus, VaultDoc } from "@/types/documents";
import { DOC_FAQ, PROCURED, VAULT_DOCS, simulatedHash } from "@/data/app-documents";
import { fakeLatency, simRef } from "@/data/format";

let docs: VaultDoc[] = VAULT_DOCS.map((d) => ({ ...d }));
const revoked: string[] = [];

export interface DocumentsData {
  docs: VaultDoc[];
  procured: typeof PROCURED;
  faq: typeof DOC_FAQ;
  counts: Record<"all" | "needsSignature" | "expiring" | "missing" | "procured", number>;
}

const DAY = 86_400_000;
const days = (iso: string | undefined, now = Date.now()) => (iso ? Math.ceil((new Date(iso).getTime() - now) / DAY) : null);

export async function getDocumentsData(): Promise<DocumentsData> {
  await fakeLatency();
  const now = Date.now();
  return {
    docs: docs.filter((d) => !revoked.includes(d.id)),
    procured: PROCURED,
    faq: DOC_FAQ,
    counts: {
      all: docs.length,
      needsSignature: docs.filter((d) => d.needsSignature && d.status !== "signed").length,
      expiring: docs.filter((d) => { const x = days(d.expiry, now); return x !== null && x <= 90; }).length,
      missing: docs.filter((d) => d.status === "missing").length,
      procured: docs.filter((d) => d.source === "workmo").length,
    },
  };
}

const ok = (p: string, note: string): SimResult => ({ ok: true, mode: "simulated", ref: simRef(p), note });

export interface UploadInput {
  kind: DocKind;
  name: string;
  fileName: string;
  sizeKb: number;
  expiry?: string;
  applicationId?: string;
  applicationLabel?: string;
  ocrConfirmed: boolean;
  note?: string;
}

export async function uploadDocument(input: UploadInput): Promise<SimResult & { docId: string }> {
  await fakeLatency();
  const docId = simRef("DOC").replace("WM-DOC-", "WM-DOC-2026-");
  const now = new Date().toISOString();
  docs = [{
    id: docId, name: input.name, kind: input.kind, source: "worker", status: "uploaded",
    applicationId: input.applicationId, applicationLabel: input.applicationLabel,
    expiry: input.expiry, sizeKb: input.sizeKb, pages: 1,
    versions: [{ id: "V-1", v: 1, at: now, by: "Oscar Kipkania", sizeKb: input.sizeKb, note: input.fileName }],
    audit: [
      { id: simRef("AU"), at: now, actor: "Oscar Kipkania", event: `Uploaded ${input.fileName}${input.ocrConfirmed ? " · OCR fields confirmed" : ""}` },
      { id: simRef("AU"), at: now, actor: "Verification queue", event: "Queued for verification" },
    ],
    previewNote: `1-page file · ${input.sizeKb} KB · uploaded from your device${input.note ? ` · ${input.note}` : ""}.`,
    uploadedVia: "upload",
  }, ...docs];
  return { ...ok("DOC", `${input.name} uploaded (${input.fileName}). Queued for verification under ${docId}. Phase 2 stores the file in the encrypted vault; nothing left your device here.`), docId };
}

export async function signDocument(docId: string, signer: string, method: "drawn" | "typed"): Promise<SimResult & { signature: DocSignature }> {
  await fakeLatency();
  const at = new Date().toISOString();
  const hash = simulatedHash(`${docId}|${signer}|${at}|${method}`);
  const signature: DocSignature = { signer, signerId: "WM-MBR-00123", signedAt: at, hash, method, ip: "197.248.x.x (Nairobi)" };
  docs = docs.map((d) => d.id === docId
    ? { ...d, status: "signed" as DocStatus, needsSignature: false, signature, versions: [...d.versions, { id: simRef("V"), v: d.versions.length + 1, at, by: signer, sizeKb: d.sizeKb ?? 0, note: `Signed copy (${method})` }], audit: [...d.audit, { id: simRef("AU"), at, actor: signer, event: `E-signed (${method}) · hash ${hash.slice(0, 20)}…` }] }
    : d);
  return { ...ok("SIG", `${docId} signed by ${signer} (${method}). Signature hash ${hash}. The signed copy is in your vault and the employer is notified in Phase 2.`), signature };
}

export async function replaceDocument(docId: string, fileName: string, sizeKb: number, note: string): Promise<SimResult> {
  await fakeLatency();
  const at = new Date().toISOString();
  docs = docs.map((d) => d.id === docId
    ? { ...d, status: "uploaded" as DocStatus, sizeKb, versions: [...d.versions, { id: simRef("V"), v: d.versions.length + 1, at, by: "Oscar Kipkania", sizeKb, note: note || fileName }], audit: [...d.audit, { id: simRef("AU"), at, actor: "Oscar Kipkania", event: `Replaced with ${fileName} · back to verification` }] }
    : d);
  return ok("DOC", `Replacement ${fileName} filed for ${docId}. The previous version stays in the version history.`);
}

export async function revokeDocument(docId: string, reason: string): Promise<SimResult> {
  await fakeLatency();
  if (!revoked.includes(docId)) revoked.push(docId);
  return ok("DVR", `${docId} revoked: “${reason}”. It is hidden from your applications; the file is retained 7 years for audit.`);
}

export async function restoreDocument(docId: string): Promise<SimResult> {
  await fakeLatency();
  const i = revoked.indexOf(docId);
  if (i >= 0) revoked.splice(i, 1);
  return ok("DVR", `${docId} restored to your vault.`);
}

export async function requestRenewal(docId: string, service: string): Promise<SimResult> {
  await fakeLatency();
  return ok("REN", `Renewal requested for ${docId} through the ${service} service. The desk assigns an agent within one business day; nothing was sent in this build.`);
}

export async function shareDocument(docId: string, to: string, daysValid: number): Promise<SimResult> {
  await fakeLatency();
  return ok("SHR", `Expiring link for ${docId} would be shared with ${to} for ${daysValid} days. SIMULATED — no link was created.`);
}

export async function procureDocument(kind: DocKind, note: string): Promise<SimResult> {
  await fakeLatency();
  return ok("PRC", `Request sent to the WORKMO desk to procure a ${kind.replace("-", " ")} document${note ? ` — “${note.slice(0, 60)}”` : ""}. SIMULATED; the desk replies in Messages.`);
}
