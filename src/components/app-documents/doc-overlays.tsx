"use client";

/* J-7 overlays — 17 modals, drawers and wizards for the document vault:
   detail (with Preview/Versions/E-sign/Audit tabs), upload wizard, e-sign
   studio, sign confirm, download-unsigned, upload-signed, replace, revoke,
   restore, renew, share, procure, OCR preview, versions compare, bulk export,
   vault security and FAQ. */

import { useState } from "react";
import Link from "@/components/ui/wm-link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import type { DocKind, DocSignature, VaultDoc } from "@/types/documents";
import { Modal } from "@/components/ui/modal";
import { Sheet } from "@/components/ui/sheet";
import { ConfirmDialog } from "@/components/ui/confirm";
import { Wizard, type WizardStep } from "@/components/ui/wizard";
import { SimulatedChip } from "@/components/ui/badges";
import { useToast } from "@/components/providers";
import { useCopyToClipboard, useDownloadText } from "@/components/ui/use-actions";
import { DOC_KIND_META, DOC_SOURCE_META, DOC_STATUS_META } from "@/data/app-documents";
import { fmtDate, fmtDateTime, kes } from "@/data/format";
import { SignaturePad } from "@/components/app-documents/signature-pad";
import type { useDocumentActions } from "@/services/hooks";

type DocActions = ReturnType<typeof useDocumentActions>;

const APPLICATIONS = [
  { id: "WM-APP-2026-00412", label: "Security Guard · Gulf Star Security" },
  { id: "WM-APP-2026-00388", label: "Farm Supervisor · Sunfield Farms" },
  { id: "WM-APP-2026-00329", label: "Factory Operator · Northgate Construction" },
];

/* ------------------------ 1 · detail drawer with tabs ---------------------- */

type DetailTab = "preview" | "versions" | "esign" | "audit";

export function DocDetailSheet({
  doc, open, onClose, actions, onSign, onReplace, onRevoke, onRenew, onShare,
}: {
  doc: VaultDoc | null; open: boolean; onClose: () => void; actions: DocActions;
  onSign: () => void; onReplace: () => void; onRevoke: () => void; onRenew: () => void; onShare: () => void;
}) {
  const [tab, setTab] = useState<DetailTab>("preview");
  const copy = useCopyToClipboard();
  const download = useDownloadText();
  if (!doc) return null;
  const kind = DOC_KIND_META[doc.kind];
  const st = DOC_STATUS_META[doc.status];
  const src = DOC_SOURCE_META[doc.source];

  const downloadStub = () => download(
    `${doc.id}.txt`,
    `WORKMO document record\n${doc.id}\n${doc.name}\nType: ${kind.label}\nSource: ${src.label}\nStatus: ${st.label}\n${doc.expiry ? `Expires: ${fmtDate(doc.expiry)}\n` : ""}Versions: ${doc.versions.length}\nSignature: ${doc.signature ? `${doc.signature.signer} · ${fmtDateTime(doc.signature.signedAt)} · ${doc.signature.hash}` : "none"}\n\nPhase 1 record only — the file itself is not included.`,
    "Document record",
  );

  return (
    <Sheet open={open} onClose={onClose} title={doc.name} subtitle={`${doc.id} · ${kind.label} · ${st.label}`} width="lg"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost" onClick={onClose}>Close</button>
          <button type="button" className="wm-btn wm-btn--outline" onClick={downloadStub}><i className="bi bi-download" aria-hidden="true" /> Download record</button>
          {doc.needsSignature || doc.signature ? null : <button type="button" className="wm-btn wm-btn--outline" onClick={onReplace}>Replace</button>}
          {doc.needsSignature ? <button type="button" className="wm-btn wm-btn--accent" onClick={onSign}>E-sign now</button> : null}
        </>
      }>
      <div className="d-flex flex-wrap gap-1 mb-3">
        <span className={`wm-chip ${kind.chip}`}><i className={`bi ${kind.icon}`} aria-hidden="true" /> {kind.label}</span>
        <span className="wm-chip"><i className={`bi ${src.icon}`} aria-hidden="true" /> {src.label}</span>
        <span className={`wm-chip ${st.chip}`}>{st.label}</span>
        {doc.applicationId ? <span className="wm-chip wm-num">{doc.applicationId}</span> : null}
        {doc.expiry ? <span className="wm-chip wm-num">Expires {fmtDate(doc.expiry)}</span> : null}
      </div>

      <div className="wm-seg mb-3" role="tablist" aria-label="Document detail tabs">
        {([["preview", "Preview"], ["versions", `Versions (${doc.versions.length})`], ["esign", "E-sign"], ["audit", `Audit (${doc.audit.length})`]] as const).map(([id, label]) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} className={tab === id ? "is-active" : undefined} onClick={() => setTab(id as DetailTab)}>{label}</button>
        ))}
      </div>

      {tab === "preview" ? (
        <div>
          <div className="wm-docpreview" role="img" aria-label={`Preview of ${doc.name}`}>
            <i className={`bi ${kind.icon}`} aria-hidden="true" />
            <span className="wm-docpreview__name">{doc.name}</span>
            <span className="wm-docpreview__meta wm-num">{doc.sizeKb ? `${doc.sizeKb} KB · ${doc.pages ?? 1} page${(doc.pages ?? 1) === 1 ? "" : "s"}` : "No file"}</span>
          </div>
          <p className="text-secondary mt-2 mb-2">{doc.previewNote}</p>
          {doc.ocrFields?.length ? (
            <div className="wm-dococr">
              <span className="wm-label d-block mb-1">OCR extract (SIMULATED)</span>
              <ul className="list-unstyled mb-0">
                {doc.ocrFields.map((f) => (
                  <li key={f.label} className="d-flex justify-content-between gap-2">
                    <span className="text-secondary">{f.label}</span>
                    <span><strong>{f.value}</strong> <span className="wm-num text-secondary">{Math.round(f.confidence * 100)}%</span></span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
          {doc.signature ? (
            <div className="wm-docsig mt-2">
              <span className="wm-label d-block mb-1">Signature</span>
              <div className="fw-semibold">{doc.signature.signer} · {fmtDateTime(doc.signature.signedAt)}</div>
              <div className="wm-num text-secondary" style={{ fontSize: "var(--fs-sm)" }}>{doc.signature.hash}</div>
              <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm mt-1" onClick={() => void copy(doc.signature!.hash, "Signature hash")}>
                <i className="bi bi-clipboard" aria-hidden="true" /> Copy hash
              </button>
            </div>
          ) : null}
        </div>
      ) : null}

      {tab === "versions" ? (
        doc.versions.length ? (
          <ul className="list-unstyled d-flex flex-column gap-2 mb-0">
            {doc.versions.map((v) => (
              <li key={v.id} className="wm-docver">
                <div className="d-flex justify-content-between gap-2">
                  <span className="fw-semibold">v{v.v} · {v.note}</span>
                  <span className="wm-num text-secondary">{v.sizeKb} KB</span>
                </div>
                <div className="text-secondary wm-num" style={{ fontSize: "var(--fs-sm)" }}>{fmtDateTime(v.at)} · {v.by}</div>
              </li>
            ))}
          </ul>
        ) : <p className="text-secondary mb-0">No versions yet — this document has not been uploaded.</p>
      ) : null}

      {tab === "esign" ? (
        <div>
          <p className="text-secondary" style={{ fontSize: "var(--fs-sm)" }}>
            {doc.needsSignature ? "This document needs your signature before your application can advance." : doc.signature ? "This document is signed." : "This document does not require a signature."}
          </p>
          {doc.signature ? (
            <dl className="wm-docdl mb-0">
              <div><dt>Signer</dt><dd>{doc.signature.signer} ({doc.signature.signerId})</dd></div>
              <div><dt>Signed at</dt><dd className="wm-num">{fmtDateTime(doc.signature.signedAt)}</dd></div>
              <div><dt>Method</dt><dd className="text-capitalize">{doc.signature.method}</dd></div>
              <div><dt>Hash</dt><dd className="wm-num" style={{ overflowWrap: "anywhere" }}>{doc.signature.hash}</dd></div>
              <div><dt>Location</dt><dd className="wm-num">{doc.signature.ip}</dd></div>
            </dl>
          ) : doc.needsSignature ? (
            <button type="button" className="wm-btn wm-btn--accent" onClick={onSign}><i className="bi bi-pen" aria-hidden="true" /> Open e-sign studio</button>
          ) : null}
        </div>
      ) : null}

      {tab === "audit" ? (
        <ul className="list-unstyled d-flex flex-column gap-2 mb-0">
          {doc.audit.map((a) => (
            <li key={a.id} className="wm-docaudit">
              <div className="fw-semibold">{a.event}</div>
              <div className="text-secondary wm-num" style={{ fontSize: "var(--fs-sm)" }}>{fmtDateTime(a.at)} · {a.actor}</div>
            </li>
          ))}
        </ul>
      ) : null}

      <div className="d-flex flex-wrap gap-2 mt-3 pt-3 wm-docactions">
        <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={onShare}><i className="bi bi-share" aria-hidden="true" /> Share link</button>
        {doc.expiry ? <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={onRenew}><i className="bi bi-arrow-repeat" aria-hidden="true" /> Renew</button> : null}
        <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm text-danger" onClick={onRevoke}><i className="bi bi-slash-circle" aria-hidden="true" /> Revoke</button>
      </div>
      <div className="mt-2"><SimulatedChip>Preview is a designed placeholder — files stay on your device in Phase 1</SimulatedChip></div>
    </Sheet>
  );
}

/* --------------------------- 2 · upload wizard ---------------------------- */

const uploadSchema = z.object({
  kind: z.string().min(1, "Choose the document type"),
  name: z.string().min(3, "Give the document a name"),
  expiry: z.string().optional(),
  applicationId: z.string().optional(),
  note: z.string().optional(),
});
type UploadValues = z.infer<typeof uploadSchema>;

export function UploadWizard({ open, onClose, actions }: { open: boolean; onClose: () => void; actions: DocActions }) {
  const toast = useToast();
  const [fileName, setFileName] = useState<string | null>(null);
  const [sizeKb, setSizeKb] = useState(340);
  const [ocrOk, setOcrOk] = useState(false);
  const { register, getValues, watch, formState: { errors } } = useForm<UploadValues>({ resolver: zodResolver(uploadSchema), defaultValues: { kind: "passport", name: "", expiry: "", applicationId: "", note: "" } });
  const kind = watch("kind") as DocKind;

  const steps: WizardStep[] = [
    {
      id: "type", label: "Type", icon: "bi-tags",
      validate: () => Boolean(getValues("kind")),
      body: (
        <div>
          <label htmlFor="up-kind" className="form-label fw-semibold">What document is this?</label>
          <select id="up-kind" className="form-select" {...register("kind")}>
            {(Object.keys(DOC_KIND_META) as DocKind[]).map((k) => <option key={k} value={k}>{DOC_KIND_META[k].label}</option>)}
          </select>
          <label htmlFor="up-name" className="form-label fw-semibold mt-3">Document name</label>
          <input id="up-name" className={`form-control${errors.name ? " is-invalid" : ""}`} placeholder={`e.g. ${DOC_KIND_META[kind].label} — front page`} {...register("name")} />
          {errors.name ? <div className="invalid-feedback">{errors.name.message}</div> : null}
        </div>
      ),
    },
    {
      id: "file", label: "File", icon: "bi-cloud-arrow-up",
      validate: () => Boolean(fileName),
      body: (
        <label className="wm-docdrop" htmlFor="up-file">
          <input id="up-file" type="file" className="visually-hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) { setFileName(f.name); setSizeKb(Math.max(20, Math.round(f.size / 1024))); } else { setFileName("scan-medical-2026.jpg"); setSizeKb(340); } }} />
          <i className="bi bi-cloud-arrow-up" aria-hidden="true" />
          <span className="fw-semibold d-block">{fileName ?? "Choose a file or take a photo"}</span>
          <span className="text-secondary" style={{ fontSize: "var(--fs-sm)" }}>{fileName ? `${sizeKb} KB selected` : "PDF, JPG or PNG — up to 10 MB"}</span>
        </label>
      ),
      hint: "Nothing is uploaded in this build — the picker records the file name and size only.",
    },
    {
      id: "ocr", label: "OCR check", icon: "bi-textarea-t",
      validate: () => ocrOk,
      body: (
        <div>
          <p className="text-secondary" style={{ fontSize: "var(--fs-sm)" }}>We read the document so you don&apos;t retype it. Confirm the extracted fields:</p>
          <ul className="wm-dococr list-unstyled mb-3">
            <li className="d-flex justify-content-between"><span className="text-secondary">Document type</span><strong>{DOC_KIND_META[kind].label}</strong></li>
            <li className="d-flex justify-content-between"><span className="text-secondary">Holder name</span><strong>Oscar Kipkania Katch</strong></li>
            <li className="d-flex justify-content-between"><span className="text-secondary">Document no.</span><strong className="wm-num">BK4412876</strong></li>
            <li className="d-flex justify-content-between"><span className="text-secondary">Confidence</span><strong className="wm-num">97%</strong></li>
          </ul>
          <label className="wm-doccheck">
            <input type="checkbox" className="form-check-input" checked={ocrOk} onChange={(e) => setOcrOk(e.target.checked)} />
            <span>The extracted fields match my document.</span>
          </label>
        </div>
      ),
    },
    {
      id: "meta", label: "Expiry & link", icon: "bi-link-45deg",
      body: (
        <div className="d-flex flex-column gap-3">
          <div>
            <label htmlFor="up-expiry" className="form-label fw-semibold">Expiry date (if the document has one)</label>
            <input id="up-expiry" type="date" className="form-control" {...register("expiry")} />
          </div>
          <div>
            <label htmlFor="up-app" className="form-label fw-semibold">Link to an application</label>
            <select id="up-app" className="form-select" {...register("applicationId")}>
              <option value="">No application — general document</option>
              {APPLICATIONS.map((a) => <option key={a.id} value={a.id}>{a.id} · {a.label}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="up-note" className="form-label fw-semibold">Note for the verification desk (optional)</label>
            <textarea id="up-note" rows={2} className="form-control" {...register("note")} />
          </div>
        </div>
      ),
    },
  ];

  const submit = () => {
    const v = getValues();
    const app = APPLICATIONS.find((a) => a.id === v.applicationId);
    actions.upload.mutate({
      kind: v.kind as DocKind, name: v.name || DOC_KIND_META[v.kind as DocKind].label,
      fileName: fileName ?? "document.pdf", sizeKb,
      expiry: v.expiry ? `${v.expiry}T17:00:00+03:00` : undefined,
      applicationId: v.applicationId || undefined, applicationLabel: app?.label,
      ocrConfirmed: ocrOk, note: v.note,
    }, { onSuccess: (r) => { toast.push({ variant: "sim", title: `Uploaded — SIMULATED (${r.ref})`, body: r.note }); onClose(); } });
  };

  return <Wizard open={open} onClose={onClose} title="Upload a document" steps={steps} submitLabel="Upload to vault" onSubmit={submit} pending={actions.upload.isPending} />;
}

/* ---------------------------- 3 · e-sign studio --------------------------- */

export function ESignStudioSheet({ doc, open, onClose, actions }: { doc: VaultDoc | null; open: boolean; onClose: () => void; actions: DocActions }) {
  const toast = useToast();
  const [sig, setSig] = useState("");
  const [mode, setMode] = useState<"drawn" | "typed">("drawn");
  const [consent, setConsent] = useState(false);
  const [confirming, setConfirming] = useState(false);
  if (!doc) return null;

  const signerName = mode === "typed" && sig && sig !== "drawn" ? sig : "Oscar Kipkania";
  const ready = (mode === "drawn" ? sig === "drawn" : sig.trim().length >= 5) && consent;

  const doSign = () => {
    actions.sign.mutate({ docId: doc.id, signer: signerName, method: mode }, {
      onSuccess: (r) => {
        toast.push({ variant: "sim", title: `Signed — SIMULATED (${r.ref})`, body: r.note });
        setConfirming(false); setSig(""); setConsent(false); onClose();
      },
    });
  };

  return (
    <>
      <Sheet open={open} onClose={onClose} title="E-sign studio" subtitle={doc.name} width="lg"
        footer={
          <>
            <button type="button" className="wm-btn wm-btn--ghost" onClick={onClose}>Cancel</button>
            <button type="button" className="wm-btn wm-btn--primary" disabled={!ready} onClick={() => setConfirming(true)}>
              <i className="bi bi-pen" aria-hidden="true" /> Sign &amp; record
            </button>
          </>
        }>
        <div className="wm-docpreview wm-docpreview--contract mb-3">
          <i className="bi bi-file-earmark-text" aria-hidden="true" />
          <span className="wm-docpreview__name">{doc.name}</span>
          <span className="wm-docpreview__meta">{doc.previewNote}</span>
        </div>
        <p className="text-secondary" style={{ fontSize: "var(--fs-sm)" }}>
          Your signature, the timestamp, your member ID and a cryptographic hash are recorded and written to the audit trail.
        </p>
        <SignaturePad value={sig} onChange={setSig} signerName="Oscar Kipkania" onModeChange={setMode} />
        <label className="wm-doccheck mt-3">
          <input type="checkbox" className="form-check-input" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
          <span>I have read the document and agree that this electronic signature is binding under the Kenya Information and Communications Act.</span>
        </label>
        <div className="mt-3"><SimulatedChip>E-sign service SIMULATED in Phase 1</SimulatedChip></div>
      </Sheet>

      <ConfirmDialog open={confirming} onClose={() => setConfirming(false)} onConfirm={doSign}
        title="Record this signature?" body={`Sign “${doc.name}” as ${signerName}. A hash and timestamp are written to the audit trail; the signed copy replaces the unsigned draft.`}
        confirmLabel="Yes, sign now" icon="bi-pen" pending={actions.sign.isPending} />
    </>
  );
}

/* ---------------------- 4 · download unsigned contract ------------------- */

export function DownloadUnsignedModal({ doc, open, onClose }: { doc: VaultDoc | null; open: boolean; onClose: () => void }) {
  const download = useDownloadText();
  if (!doc) return null;
  const body = `WORKMO — ${doc.name}\n${doc.id}\n\nUNSIGNED COPY (Phase 1 placeholder)\n\n1. Worker identity and application\n2. Coverage and repayment schedule\n3. Passport retention and repatriation terms\n4. Signature: ______________________   Date: ____________\n\nPrint, sign and upload the scanned copy if you prefer not to sign digitally.`;
  return (
    <Modal open={open} onClose={onClose} title="Download unsigned copy" subtitle={doc.name}
      footer={<><button type="button" className="wm-btn wm-btn--ghost" onClick={onClose}>Close</button>
        <button type="button" className="wm-btn wm-btn--primary" onClick={() => { download(`${doc.id}-unsigned.txt`, body, "Unsigned copy"); onClose(); }}>
          <i className="bi bi-download" aria-hidden="true" /> Download .txt
        </button></>}>
      <p className="text-secondary">Print this copy, sign it by hand, then upload the scan from the vault. Downloaded copies are marked unsigned until a signed version is verified.</p>
      <SimulatedChip>Placeholder text — the real PDF is generated in Phase 2</SimulatedChip>
    </Modal>
  );
}

/* ------------------------- 5 · upload signed copy ------------------------ */

export function UploadSignedModal({ doc, open, onClose, actions }: { doc: VaultDoc | null; open: boolean; onClose: () => void; actions: DocActions }) {
  const toast = useToast();
  const [fileName, setFileName] = useState<string | null>(null);
  const [note, setNote] = useState("");
  if (!doc) return null;
  return (
    <Modal open={open} onClose={onClose} title="Upload signed copy" subtitle={doc.name}
      footer={<><button type="button" className="wm-btn wm-btn--ghost" onClick={onClose}>Cancel</button>
        <button type="button" className="wm-btn wm-btn--primary" disabled={!fileName || actions.replace.isPending}
          onClick={() => actions.replace.mutate({ docId: doc.id, fileName: fileName!, sizeKb: 420, note: note || "Hand-signed scan" }, { onSuccess: (r) => { toast.push({ variant: "sim", title: `Signed copy uploaded — SIMULATED (${r.ref})`, body: r.note }); onClose(); } })}>
          Upload &amp; re-verify
        </button></>}>
      <label className="wm-docdrop" htmlFor="signed-file">
        <input id="signed-file" type="file" className="visually-hidden" onChange={(e) => setFileName(e.target.files?.[0]?.name ?? "signed-contract-scan.pdf")} />
        <i className="bi bi-file-earmark-arrow-up" aria-hidden="true" />
        <span className="fw-semibold d-block">{fileName ?? "Choose the scanned signed copy"}</span>
        <span className="text-secondary" style={{ fontSize: "var(--fs-sm)" }}>PDF or JPG, all pages in order</span>
      </label>
      <label htmlFor="signed-note" className="form-label fw-semibold mt-3">Note (optional)</label>
      <input id="signed-note" className="form-control" value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. signed at the Kakamega hub on 4 Dec" />
      <p className="text-secondary mt-3 mb-0" style={{ fontSize: "var(--fs-sm)" }}>Uploading a hand-signed copy resets the document to verification.</p>
    </Modal>
  );
}

/* ---------------------------- 6 · replace modal -------------------------- */

export function ReplaceModal({ doc, open, onClose, actions }: { doc: VaultDoc | null; open: boolean; onClose: () => void; actions: DocActions }) {
  const toast = useToast();
  const [fileName, setFileName] = useState<string | null>(null);
  const [note, setNote] = useState("");
  if (!doc) return null;
  return (
    <Modal open={open} onClose={onClose} title="Replace document" subtitle={doc.name}
      footer={<><button type="button" className="wm-btn wm-btn--ghost" onClick={onClose}>Cancel</button>
        <button type="button" className="wm-btn wm-btn--primary" disabled={!fileName || actions.replace.isPending}
          onClick={() => actions.replace.mutate({ docId: doc.id, fileName: fileName!, sizeKb: 520, note }, { onSuccess: (r) => { toast.push({ variant: "sim", title: `Replaced — SIMULATED (${r.ref})`, body: r.note }); onClose(); } })}>
          Replace &amp; re-verify
        </button></>}>
      <label className="wm-docdrop" htmlFor="replace-file">
        <input id="replace-file" type="file" className="visually-hidden" onChange={(e) => setFileName(e.target.files?.[0]?.name ?? "replacement.pdf")} />
        <i className="bi bi-arrow-repeat" aria-hidden="true" />
        <span className="fw-semibold d-block">{fileName ?? "Choose the replacement file"}</span>
        <span className="text-secondary" style={{ fontSize: "var(--fs-sm)" }}>The previous versions stay in history</span>
      </label>
      <label htmlFor="replace-note" className="form-label fw-semibold mt-3">What changed?</label>
      <input id="replace-note" className="form-control" value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. rescan with all four corners visible" />
    </Modal>
  );
}

/* ------------------------- 7 · revoke / 8 · restore --------------------- */

export function RevokeDialog({ doc, open, onClose, actions }: { doc: VaultDoc | null; open: boolean; onClose: () => void; actions: DocActions }) {
  const toast = useToast();
  if (!doc) return null;
  return (
    <ConfirmDialog open={open} onClose={onClose} title="Revoke this document?" tone="danger" icon="bi-slash-circle"
      body={`“${doc.name}” will be hidden from your applications and marked revoked. The file is retained seven years for audit, as Kenyan and NEA rules require.`}
      confirmLabel="Revoke document" reason={{ label: "Why are you revoking it? (required)", placeholder: "e.g. uploaded the wrong person's certificate by mistake", required: true, min: 10 }}
      pending={actions.revoke.isPending}
      onConfirm={(reason) => actions.revoke.mutate({ docId: doc.id, reason }, { onSuccess: (r) => { toast.push({ variant: "ok", title: "Document revoked", body: r.note }); onClose(); } })} />
  );
}

/* --------------------------- 9 · renewal wizard ------------------------- */

export function RenewWizard({ doc, open, onClose, actions }: { doc: VaultDoc | null; open: boolean; onClose: () => void; actions: DocActions }) {
  const toast = useToast();
  const [service, setService] = useState("medical-bookings");
  const [note, setNote] = useState("");
  if (!doc) return null;
  const steps: WizardStep[] = [
    {
      id: "which", label: "What expires", icon: "bi-calendar-x",
      body: (
        <div>
          <dl className="wm-docdl mb-3">
            <div><dt>Document</dt><dd>{doc.name}</dd></div>
            <div><dt>Expiry</dt><dd className="wm-num">{doc.expiry ? fmtDate(doc.expiry) : "—"}</dd></div>
          </dl>
          <label htmlFor="renew-svc" className="form-label fw-semibold">Renew through which service?</label>
          <select id="renew-svc" className="form-select" value={service} onChange={(e) => setService(e.target.value)}>
            <option value="medical-bookings">Medical bookings</option>
            <option value="document-processing">Document processing</option>
            <option value="visa-permit">Visa &amp; permit support</option>
          </select>
        </div>
      ),
    },
    {
      id: "note", label: "Confirm", icon: "bi-check2-circle",
      body: (
        <div className="d-flex flex-column gap-3">
          <label htmlFor="renew-note" className="form-label fw-semibold">Anything to tell the agent? (optional)</label>
          <textarea id="renew-note" rows={3} className="form-control" value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. I can attend any morning slot before 15 Dec" />
          <div className="wm-docinline"><i className="bi bi-info-circle me-1" aria-hidden="true" />Renewal costs are covered by your contract where the line item applies; otherwise you are quoted before the booking.</div>
        </div>
      ),
    },
  ];
  return <Wizard open={open} onClose={onClose} title="Renew document" subtitle={doc.name} steps={steps} submitLabel="Request renewal"
    onSubmit={() => actions.renew.mutate({ docId: doc.id, service }, { onSuccess: (r) => { toast.push({ variant: "sim", title: `Renewal requested — SIMULATED (${r.ref})`, body: r.note }); onClose(); } })}
    pending={actions.renew.isPending} />;
}

/* ---------------------------- 10 · share modal -------------------------- */

export function ShareDocModal({ doc, open, onClose, actions }: { doc: VaultDoc | null; open: boolean; onClose: () => void; actions: DocActions }) {
  const toast = useToast();
  const [to, setTo] = useState("Gulf Star Security — HR");
  const [daysValid, setDaysValid] = useState(7);
  if (!doc) return null;
  return (
    <Modal open={open} onClose={onClose} title="Share a document link" subtitle={`${doc.name} · ${doc.id}`}
      footer={<><button type="button" className="wm-btn wm-btn--ghost" onClick={onClose}>Cancel</button>
        <button type="button" className="wm-btn wm-btn--primary" disabled={!to || actions.share.isPending}
          onClick={() => actions.share.mutate({ docId: doc.id, to, daysValid }, { onSuccess: (r) => { toast.push({ variant: "sim", title: `Link — SIMULATED (${r.ref})`, body: r.note }); onClose(); } })}>
          Create link
        </button></>}>
      <label htmlFor="share-to" className="form-label fw-semibold">Share with</label>
      <input id="share-to" className="form-control" value={to} onChange={(e) => setTo(e.target.value)} />
      <label htmlFor="share-days" className="form-label fw-semibold mt-3">Link expires after</label>
      <select id="share-days" className="form-select" value={daysValid} onChange={(e) => setDaysValid(Number(e.target.value))}>
        {[1, 3, 7, 14, 30].map((d) => <option key={d} value={d}>{d} day{d === 1 ? "" : "s"}</option>)}
      </select>
      <p className="text-secondary mt-3 mb-0" style={{ fontSize: "var(--fs-sm)" }}>Every open of a shared link is written to the document audit trail. Revoke the link any time.</p>
    </Modal>
  );
}

/* --------------------------- 11 · procure request ----------------------- */

export function ProcureModal({ open, onClose, actions }: { open: boolean; onClose: () => void; actions: DocActions }) {
  const toast = useToast();
  const [kind, setKind] = useState<DocKind>("visa");
  const [note, setNote] = useState("");
  return (
    <Modal open={open} onClose={onClose} title="Ask WORKMO to get a document" subtitle="For documents the desk files on your behalf"
      footer={<><button type="button" className="wm-btn wm-btn--ghost" onClick={onClose}>Cancel</button>
        <button type="button" className="wm-btn wm-btn--primary" disabled={actions.procure.isPending}
          onClick={() => actions.procure.mutate({ kind, note }, { onSuccess: (r) => { toast.push({ variant: "sim", title: `Procurement request — SIMULATED (${r.ref})`, body: r.note }); onClose(); } })}>
          Send to desk
        </button></>}>
      <label htmlFor="proc-kind" className="form-label fw-semibold">Which document?</label>
      <select id="proc-kind" className="form-select" value={kind} onChange={(e) => setKind(e.target.value as DocKind)}>
        {(["visa", "offer-letter", "clearance", "medical", "certificate"] as DocKind[]).map((k) => <option key={k} value={k}>{DOC_KIND_META[k].label}</option>)}
      </select>
      <label htmlFor="proc-note" className="form-label fw-semibold mt-3">Details</label>
      <textarea id="proc-note" rows={3} className="form-control" value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. please collect my Iqama once the employer files it" />
      <div className="mt-3"><SimulatedChip>Desk requests are SIMULATED in Phase 1</SimulatedChip></div>
    </Modal>
  );
}

/* --------------------------- 12 · OCR preview modal --------------------- */

export function OcrModal({ doc, open, onClose }: { doc: VaultDoc | null; open: boolean; onClose: () => void }) {
  if (!doc) return null;
  return (
    <Modal open={open} onClose={onClose} title="OCR extract" subtitle={doc.name}
      footer={<><button type="button" className="wm-btn wm-btn--ghost" onClick={onClose}>Close</button><Link href="/app/documents" className="wm-btn wm-btn--primary" onClick={onClose}>Back to vault</Link></>}>
      {doc.ocrFields?.length ? (
        <ul className="wm-dococr list-unstyled mb-0">
          {doc.ocrFields.map((f) => (
            <li key={f.label} className="d-flex justify-content-between gap-2 mb-1">
              <span className="text-secondary">{f.label}</span>
              <span><strong>{f.value}</strong> <span className="wm-num text-secondary">{Math.round(f.confidence * 100)}%</span></span>
            </li>
          ))}
        </ul>
      ) : <p className="text-secondary mb-0">No OCR extract for this document yet — it appears once a file is uploaded and processed.</p>}
      <p className="text-secondary mt-3 mb-0" style={{ fontSize: "var(--fs-sm)" }}>Fields are read into the form so you never retype them; you confirm before they are saved.</p>
    </Modal>
  );
}

/* ------------------------ 13 · versions compare modal ------------------ */

export function VersionsModal({ doc, open, onClose }: { doc: VaultDoc | null; open: boolean; onClose: () => void }) {
  if (!doc) return null;
  const latest = doc.versions[doc.versions.length - 1];
  const first = doc.versions[0];
  return (
    <Modal open={open} onClose={onClose} title="Version history" subtitle={`${doc.name} · ${doc.versions.length} version${doc.versions.length === 1 ? "" : "s"}`} wide
      footer={<button type="button" className="wm-btn wm-btn--primary" onClick={onClose}>Close</button>}>
      {doc.versions.length === 0 ? <p className="text-secondary mb-0">No versions yet.</p> : (
        <div className="table-responsive">
          <table className="table wm-doctable align-middle mb-0">
            <caption className="visually-hidden">Document versions</caption>
            <thead><tr><th scope="col">Version</th><th scope="col">When (EAT)</th><th scope="col">By</th><th scope="col">Size</th><th scope="col">Note</th></tr></thead>
            <tbody>
              {doc.versions.map((v) => (
                <tr key={v.id}>
                  <td className="fw-semibold wm-num">v{v.v}{v.id === latest?.id ? " · current" : ""}</td>
                  <td className="wm-num">{fmtDateTime(v.at)}</td>
                  <td>{v.by}</td>
                  <td className="wm-num">{v.sizeKb} KB</td>
                  <td className="text-secondary">{v.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {first && latest && first.id !== latest.id ? (
        <p className="text-secondary mt-3 mb-0" style={{ fontSize: "var(--fs-sm)" }}>
          Latest upload is {latest.sizeKb - first.sizeKb >= 0 ? `${latest.sizeKb - first.sizeKb} KB larger` : `${first.sizeKb - latest.sizeKb} KB smaller`} than v1 — larger files usually mean a clearer scan.
        </p>
      ) : null}
    </Modal>
  );
}

/* ------------------------ 14 · bulk export modal ---------------------- */

export function BulkExportModal({ docs, open, onClose }: { docs: VaultDoc[]; open: boolean; onClose: () => void }) {
  const [picked, setPicked] = useState<string[]>(docs.slice(0, 3).map((d) => d.id));
  const download = useDownloadText();
  const body = ["WORKMO — DOCUMENT INDEX", "", ...docs.filter((d) => picked.includes(d.id)).map((d) =>
    `${d.id} | ${d.name} | ${DOC_KIND_META[d.kind].label} | ${DOC_SOURCE_META[d.source].label} | ${DOC_STATUS_META[d.status].label} | ${d.expiry ? fmtDate(d.expiry) : "no expiry"}`)].join("\n");
  return (
    <Modal open={open} onClose={onClose} title="Export document index" subtitle="A record list — not the files themselves" wide
      footer={<><button type="button" className="wm-btn wm-btn--ghost" onClick={onClose}>Cancel</button>
        <button type="button" className="wm-btn wm-btn--primary" disabled={!picked.length}
          onClick={() => { download("WORKMO-document-index.txt", `${body}\n\nGenerated ${fmtDateTime(new Date().toISOString())}. Phase 1 record only.`, "Document index"); onClose(); }}>
          Download index
        </button></>}>
      <ul className="list-unstyled d-flex flex-column gap-2 mb-0">
        {docs.map((d) => (
          <li key={d.id}>
            <label className="wm-doccheck">
              <input type="checkbox" className="form-check-input" checked={picked.includes(d.id)} onChange={(e) => setPicked((p) => e.target.checked ? [...p, d.id] : p.filter((x) => x !== d.id))} />
              <span>{d.name} <span className="text-secondary wm-num" style={{ fontSize: "var(--fs-sm)" }}>· {DOC_KIND_META[d.kind].label}</span></span>
            </label>
          </li>
        ))}
      </ul>
    </Modal>
  );
}

/* ------------------------ 15 · vault security modal ------------------ */

export function VaultSecurityModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Modal open={open} onClose={onClose} title="Vault security" subtitle="How your files are handled"
      footer={<><button type="button" className="wm-btn wm-btn--ghost" onClick={onClose}>Close</button><Link href="/policies" className="wm-btn wm-btn--primary" onClick={onClose}>Privacy policy</Link></>}>
      <ul className="wm-checklist mb-3">
        <li><i className="bi bi-shield-lock" aria-hidden="true" />Encryption at rest (AES-256) and in transit (TLS 1.3) when Phase 2 storage is live</li>
        <li><i className="bi bi-person-badge" aria-hidden="true" />Only the desks working on your application can open a file — recruiters see status only</li>
        <li><i className="bi bi-clock-history" aria-hidden="true" />Every view, upload, signature and share is written to the audit trail</li>
        <li><i className="bi bi-archive" aria-hidden="true" />Retention of seven years for documents and audit entries, then destruction</li>
        <li><i className="bi bi-geo-alt" aria-hidden="true" />Data stored in Kenya; cross-border only with DPA 2019 safeguards</li>
      </ul>
      <SimulatedChip>Phase 1 keeps files on your device — nothing is uploaded</SimulatedChip>
    </Modal>
  );
}

/* ---------------------------- 16 · FAQ modal ------------------------- */

export function DocFaqModal({ faq, open, onClose }: { faq: { q: string; a: string }[]; open: boolean; onClose: () => void }) {
  return (
    <Modal open={open} onClose={onClose} title="Documents FAQ" subtitle="Who sees what, expiry and signatures" wide
      footer={<><button type="button" className="wm-btn wm-btn--ghost" onClick={onClose}>Close</button><Link href="/app/support" className="wm-btn wm-btn--primary" onClick={onClose}>Contact support</Link></>}>
      <div className="wm-accordion">
        {faq.map((f, i) => (
          <details key={f.q} className="wm-acc" open={i === 0}>
            <summary><span className="wm-acc__title">{f.q}</span><i className="bi bi-chevron-down wm-acc__chev" aria-hidden="true" /></summary>
            <div className="wm-acc__body"><p className="mb-0 text-secondary">{f.a}</p></div>
          </details>
        ))}
      </div>
    </Modal>
  );
}

/* --------------------------- 17 · filter drawer --------------------- */

export function DocFilterSheet({
  open, onClose, kinds, sources, statuses, value, onChange,
}: {
  open: boolean; onClose: () => void;
  kinds: DocKind[]; sources: ("worker" | "workmo")[]; statuses: string[];
  value: { kinds: DocKind[]; sources: string[]; statuses: string[] };
  onChange: (v: { kinds: DocKind[]; sources: string[]; statuses: string[] }) => void;
}) {
  const toggle = <T extends string>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  return (
    <Sheet open={open} onClose={onClose} title="Filter documents" subtitle="Combine type, source and status"
      footer={<><button type="button" className="wm-btn wm-btn--ghost" onClick={() => onChange({ kinds: [], sources: [], statuses: [] })}>Clear all</button>
        <button type="button" className="wm-btn wm-btn--primary" onClick={onClose}>Show results</button></>}>
      <div className="d-flex flex-column gap-4">
        <div>
          <span className="wm-label d-block mb-2">Type</span>
          <div className="wm-filter">
            {kinds.map((k) => <button key={k} type="button" className={`wm-filter__btn${value.kinds.includes(k) ? " is-active" : ""}`} aria-pressed={value.kinds.includes(k)} onClick={() => onChange({ ...value, kinds: toggle(value.kinds, k) })}>{DOC_KIND_META[k].label}</button>)}
          </div>
        </div>
        <div>
          <span className="wm-label d-block mb-2">Source</span>
          <div className="wm-filter">
            {sources.map((s) => <button key={s} type="button" className={`wm-filter__btn${value.sources.includes(s) ? " is-active" : ""}`} aria-pressed={value.sources.includes(s)} onClick={() => onChange({ ...value, sources: toggle(value.sources, s) })}>{DOC_SOURCE_META[s].label}</button>)}
          </div>
        </div>
        <div>
          <span className="wm-label d-block mb-2">Status</span>
          <div className="wm-filter">
            {statuses.map((s) => <button key={s} type="button" className={`wm-filter__btn${value.statuses.includes(s) ? " is-active" : ""}`} aria-pressed={value.statuses.includes(s)} onClick={() => onChange({ ...value, statuses: toggle(value.statuses, s) })}>{DOC_STATUS_META[s as keyof typeof DOC_STATUS_META]?.label ?? s}</button>)}
          </div>
        </div>
      </div>
    </Sheet>
  );
}

/* keep the signature type exported for the page */
export type { DocSignature };
export { kes };
