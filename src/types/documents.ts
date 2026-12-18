/* J-7 Documents & Files types (workmoMO.md §6 J-7, §12 Document/§16 vault). */

export type DocKind =
  | "passport" | "medical" | "visa" | "offer-letter" | "employment-contract"
  | "repayment-contract" | "endowment-agreement" | "certificate" | "id" | "clearance" | "other";

export type DocStatus = "missing" | "draft" | "uploaded" | "verifying" | "verified" | "signed" | "expired";
export type DocSource = "worker" | "workmo";

export interface DocVersion {
  id: string;
  v: number;
  at: string;          // ISO EAT
  by: string;
  sizeKb: number;
  note: string;
}

export interface DocAuditEntry {
  id: string;
  at: string;
  actor: string;
  event: string;
}

export interface DocSignature {
  signer: string;
  signerId: string;
  signedAt: string;
  hash: string;         // SIMULATED hash
  method: "drawn" | "typed";
  ip: string;
}

export interface VaultDoc {
  id: string;                 // WM-DOC-2026-00412
  name: string;
  kind: DocKind;
  source: DocSource;
  status: DocStatus;
  applicationId?: string;
  applicationLabel?: string;
  issuedAt?: string;
  expiry?: string;
  sizeKb?: number;
  pages?: number;
  versions: DocVersion[];
  audit: DocAuditEntry[];
  signature?: DocSignature;
  needsSignature?: boolean;
  procuredBy?: string;        // WORKMO desk, for source=workmo
  previewNote: string;        // SIMULATED viewer description
  ocrFields?: { label: string; value: string; confidence: number }[];
  revokeReason?: string;
  uploadedVia?: "upload" | "esign" | "workmo" | "drive";
}

export interface ProcuredDoc {
  docId: string;
  desk: string;
  collectedAt: string;
  reference: string;
}
