/** AD-12 guarded workflows: template editor, e-sign, screening, evidence and reports. */
import { useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { COSIGNERS, DEMO_2FA } from "@/admin-dashboard/data/mock";
import type { DocumentTemplate, ReportRecord, SignatureRequest } from "@/admin-dashboard/data/compliance";
import { TEMPLATE_KIND_LABELS } from "@/admin-dashboard/data/compliance";
import { useCompliance, useComplianceNav, useComplianceSearch } from "@/admin-dashboard/state/compliance";
import { useData, useRole } from "@/admin-dashboard/state/store";
import { downloadEvidence, formatBytes, hmacManifest, sha256, toCsv } from "@/admin-dashboard/lib/compliance-utils";
import { fmtDate } from "@/admin-dashboard/lib/format";
import { Empty, Modal, Steps, useToast } from "@/admin-dashboard/components/ui";
import { useFlash } from "@/admin-dashboard/components/FlashProvider";
import { PaperPreview, SimpleBadge } from "./compliance-shared";

const signers = (actor: string) => COSIGNERS.filter((c) => c.name !== actor);
export default function ComplianceWorkflows() {
  return <><TemplateEditor /><BulkSend /><SignDialog /><ScreenDialog /><UploadDialog /><RequestSignDialog /><ConsentDialog /><ConsentLog /><RetentionDialog /><ReportWizard /><StandardDialog /></>;
}
function AuthFields({ code, setCode, signer, setSigner, actor, codeError, signerError }: { code: string; setCode: (v: string) => void; signer: string; setSigner: (v: string) => void; actor: string; codeError?: string; signerError?: string }) {
  return <div className="row g-3"><div className="col-12 col-md-6"><label className="wm-field-label" htmlFor="wm-auth-code">2FA authenticator</label><input id="wm-auth-code" className={`form-control wm-2fa-input ${codeError ? "is-invalid" : ""}`} inputMode="numeric" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} placeholder="000000" /><div className="wm-2fa-hint mt-1">Demo code <button type="button" onClick={() => setCode(DEMO_2FA)}>{DEMO_2FA}</button></div>{codeError && <div className="invalid-feedback d-block">{codeError}</div>}</div>
    <div className="col-12 col-md-6"><label className="wm-field-label" htmlFor="wm-auth-signer">Second approver</label><select id="wm-auth-signer" className={`form-select ${signerError ? "is-invalid" : ""}`} value={signer} onChange={(e) => setSigner(e.target.value)}><option value="">Select co-signer...</option>{signers(actor).map((c) => <option key={c.id} value={c.name}>{c.name} · {c.role}</option>)}</select>{signerError && <div className="invalid-feedback d-block">{signerError}</div>}</div></div>;
}

/* Controlled template editor + live signature-field builder. */
const editorSchema = z.object({
  name: z.string().trim().min(4, "Template name is required."), kind: z.enum(["employment", "repayment", "endowment", "sponsor", "recruiter", "local-cover", "consent", "addendum"]),
  description: z.string().trim().min(10, "Describe the purpose of this template."), body: z.string().trim().min(80, "Add the agreement clauses (at least 80 characters)."),
  version: z.string().regex(/^\d+\.\d+(-draft)?$/, "Use a version such as 2.5 or 1.0-draft."),
  language: z.string().min(2), jurisdiction: z.string().min(2), status: z.enum(["active", "draft", "archived"]),
  reason: z.string().trim().min(8, "Explain why this version is being saved."), code: z.string().refine((v): boolean => v === DEMO_2FA, "Enter demo code 493021."), signer: z.string().min(1, "A second approver is required."),
});
type EditorForm = z.infer<typeof editorSchema>;
function TemplateEditor() {
  const s = useComplianceSearch(); const nav = useComplianceNav(); const { cd, can, actions } = useCompliance(); const { account } = useRole(); const toast = useToast(); const { emit } = useFlash();
  const open = s.dialog === "editor" && can.editTemplates; const old = cd.templates.find((t) => t.id === s.subject);
  const [step, setStep] = useState(0); const [chosenSigners, setChosenSigners] = useState<string[]>(["Worker"]); const [x, setX] = useState(12); const [y, setY] = useState(78); const [w, setW] = useState(34); const [busy, setBusy] = useState(false); const [signerError, setSignerError] = useState("");
  const form = useForm<EditorForm>({ resolver: zodResolver(editorSchema), mode: "onBlur", defaultValues: { name: "", kind: "employment", description: "", body: "", version: "1.0", language: "English", jurisdiction: "Kenya", status: "draft", reason: "", code: "", signer: "" } });
  const { register, watch, reset, trigger, handleSubmit, setValue, formState: { errors } } = form;
  useEffect(() => {
    if (!open) return;
    setStep(s.tab === "signatures" ? 1 : 0); setSignerError("");
    if (old) {
      const nextVersion = old.status === "draft" ? old.version : `${(Math.floor(parseFloat(old.version) * 10 + 1) / 10).toFixed(1)}`;
      reset({ name: old.name, kind: old.kind, description: old.description, body: old.body, version: nextVersion, language: old.language, jurisdiction: old.jurisdiction, status: old.status === "archived" ? "draft" : old.status, reason: "", code: "", signer: "" });
      setChosenSigners(old.signers); setX(old.signatureX); setY(old.signatureY); setW(old.signatureWidth);
    } else { reset({ name: "", kind: "employment", description: "", body: "1. PARTIES AND PURPOSE\nThis agreement records the verified placement and the obligations of each party.\n\n2. WORKER RIGHTS\nThe worker retains identity documents, receives transparent wages and has access to emergency support.\n\n3. EVIDENCE\nWORKMO retains the signed version, signer identity and timestamp for seven years.", version: "1.0", language: "English", jurisdiction: "Kenya", status: "draft", reason: "", code: "", signer: "" }); setChosenSigners(["Worker"]); setX(12); setY(78); setW(34); }
  }, [open, s.subject]);
  if (!open) return null;
  const draft: DocumentTemplate = { id: old?.id ?? "WM-TPL-NEW", name: watch("name") || "Untitled agreement", kind: watch("kind"), description: watch("description"), body: watch("body"), version: watch("version"), language: watch("language"), jurisdiction: watch("jurisdiction"), status: watch("status"), owner: account.name, updatedAt: new Date().toISOString(), pages: old?.pages ?? 3, used: old?.used ?? 0, fields: [...new Set((watch("body").match(/\{\{(\w+)\}\}/g) ?? []).map((m) => m.slice(2, -2)))], signers: chosenSigners, signatureX: x, signatureY: y, signatureWidth: w, hash: old?.hash ?? "SIM-NEW" };
  const next = async () => { if (step === 0) { if (await trigger(["name", "kind", "description", "body", "version", "language", "jurisdiction"])) setStep(1); } else { if (!chosenSigners.length) { setSignerError("Choose at least one signer."); return; } setSignerError(""); setStep(2); } };
  const submit = async (v: EditorForm) => {
    setBusy(true);
    try {
      const hash = `SHA256-${await sha256(JSON.stringify({ body: v.body, version: v.version, signers: chosenSigners, x, y, w }))}`;
      const id = old?.id ?? `WM-TPL-${String(Math.max(0, ...cd.templates.map((t) => Number(t.id.replace("WM-TPL-", ""))).filter(Number.isFinite)) + 1).padStart(3, "0")}`;
      const saved = actions.saveTemplate({ ...draft, id, hash }, v.reason, v.signer);
      if (saved) { emit(saved.id, "wm-flash-approved"); toast.push({ tone: "success", title: old ? "New controlled version saved" : "Template created", msg: `${saved.name} · ${saved.version} · 4-eyes recorded`, action: { label: "Open template", onClick: () => nav.open({ template: saved.id }) } }); nav.close(); }
      else toast.push({ tone: "danger", title: "Template not saved", msg: "Check the reason and distinct co-signer." });
    } catch { toast.push({ tone: "danger", title: "Hashing unavailable", msg: "Use HTTPS or localhost for Web Crypto." }); }
    finally { setBusy(false); }
  };
  return <Modal open onClose={nav.close} title={old ? `Edit template · ${old.name}` : "New document template"} subtitle="Controlled versioning, merge fields and signature placement." icon="bi-file-earmark-plus" tone="navy" size="lg"
    footer={<><button className="btn wm-btn-ghost btn-sm" onClick={nav.close}>Cancel</button>{step > 0 && <button className="btn wm-btn-ghost btn-sm" onClick={() => setStep(step - 1)}>Back</button>}{step < 2 ? <button className="btn wm-btn-primary btn-sm" onClick={() => void next()}>Continue <i className="bi bi-arrow-right ms-1" /></button> : <button className="btn wm-btn-primary btn-sm" disabled={busy} onClick={() => void handleSubmit(submit)()}><i className="bi bi-shield-lock me-1" /> {busy ? "Hashing..." : "Save controlled version"}</button>}</>}>
    <Steps current={step} labels={["Content", "Signature builder", "Authorize"]} />
    {step === 0 ? <div className="row g-3">
      <div className="col-12 col-md-8"><label className="wm-field-label">Template name</label><input className={`form-control ${errors.name ? "is-invalid" : ""}`} {...register("name")} placeholder="e.g. Employment contract · abroad" />{errors.name && <div className="invalid-feedback d-block">{errors.name.message}</div>}</div>
      <div className="col-12 col-md-4"><label className="wm-field-label">Type</label><select className="form-select" {...register("kind")}>{Object.entries(TEMPLATE_KIND_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
      <div className="col-12"><label className="wm-field-label">Purpose</label><input className={`form-control ${errors.description ? "is-invalid" : ""}`} {...register("description")} />{errors.description && <div className="invalid-feedback d-block">{errors.description.message}</div>}</div>
      <div className="col-12"><label className="wm-field-label">Agreement clauses · use {"{{worker_name}}"} merge fields</label><textarea rows={9} className={`form-control wm-template-textarea ${errors.body ? "is-invalid" : ""}`} {...register("body")} />{errors.body && <div className="invalid-feedback d-block">{errors.body.message}</div>}</div>
      <div className="col-6 col-md-3"><label className="wm-field-label">Version</label><input className="form-control" {...register("version")} /></div>
      <div className="col-6 col-md-3"><label className="wm-field-label">Status</label><select className="form-select" {...register("status")}><option value="draft">Draft</option><option value="active">Active</option><option value="archived">Archived</option></select></div>
      <div className="col-12 col-md-3"><label className="wm-field-label">Language</label><select className="form-select" {...register("language")}><option>English</option><option>Kiswahili</option><option>English / Kiswahili</option></select></div>
      <div className="col-12 col-md-3"><label className="wm-field-label">Jurisdiction</label><input className="form-control" {...register("jurisdiction")} /></div>
    </div> : step === 1 ? <div className="row g-3"><div className="col-12 col-md-7"><div className="wm-builder-paper"><PaperPreview template={draft} /><div className="wm-signature-field" style={{ left: `${x}%`, top: `${y}%`, width: `${w}%` }}><i className="bi bi-vector-pen" /> Signature · {chosenSigners[0] ?? "Worker"}</div></div></div>
      <div className="col-12 col-md-5"><h3 className="wm-drawer-subtitle">Signature field</h3><label className="wm-field-label">Horizontal position · {x}%</label><input type="range" className="form-range" min={5} max={65} value={x} onChange={(e) => setX(Number(e.target.value))} aria-label="Signature horizontal position" />
        <label className="wm-field-label">Vertical position · {y}%</label><input type="range" className="form-range" min={10} max={90} value={y} onChange={(e) => setY(Number(e.target.value))} aria-label="Signature vertical position" />
        <label className="wm-field-label">Field width · {w}%</label><input type="range" className="form-range" min={15} max={60} value={w} onChange={(e) => setW(Number(e.target.value))} aria-label="Signature field width" />
        <h3 className="wm-drawer-subtitle mt-3">Required signers</h3>{["Worker", "Employer", "Finance Admin", "Compliance Admin", "Recruiter", "Sponsor", "WORKMO witness", "Endowment trustee", "Recruitment Admin", "SOS Ops"].map((name) => <label className="form-check wm-signer-check" key={name}><input type="checkbox" className="form-check-input" checked={chosenSigners.includes(name)} onChange={() => setChosenSigners((v) => v.includes(name) ? v.filter((n) => n !== name) : [...v, name])} /><span>{name}</span></label>)}
        {signerError && <div className="text-danger wm-form-error">{signerError}</div>}<div className="wm-context-note mt-3"><i className="bi bi-info-circle" />Fields apply live to the preview. The saved version records coordinates and signer order.</div></div></div>
      : <div className="wm-form-stack"><div className="wm-review-list"><div><span>Template</span><strong>{draft.name}</strong></div><div><span>Version / status</span><strong>{draft.version} · {draft.status}</strong></div><div><span>Merge fields</span><strong>{draft.fields.length}</strong></div><div><span>Signers</span><strong>{chosenSigners.join(", ")}</strong></div></div>
        <div><label className="wm-field-label">Reason for this version</label><textarea rows={2} className={`form-control ${errors.reason ? "is-invalid" : ""}`} {...register("reason")} placeholder="e.g. Clarify destination wage disclosure before signature" />{errors.reason && <div className="invalid-feedback d-block">{errors.reason.message}</div>}</div>
        <AuthFields code={watch("code")} setCode={(v) => setValue("code", v, { shouldValidate: true })} signer={watch("signer")} setSigner={(v) => setValue("signer", v, { shouldValidate: true })} actor={account.name} codeError={errors.code?.message} signerError={errors.signer?.message} />
        <div className="wm-context-note"><i className="bi bi-lock-fill" />Publishing a template is a controlled configuration change. Reason, 2FA and a second approver are recorded.</div></div>}
  </Modal>;
}

function BulkSend() {
  const s = useComplianceSearch(); const nav = useComplianceNav(); const { cd, can, actions } = useCompliance(); const toast = useToast(); const { emit } = useFlash();
  const open = s.dialog === "bulk" && can.esign; const [channel, setChannel] = useState<SignatureRequest["channel"]>("whatsapp"); const [reason, setReason] = useState(""); const [ack, setAck] = useState(false); const [error, setError] = useState("");
  useEffect(() => { if (open) { setChannel("whatsapp"); setReason(""); setAck(false); setError(""); } }, [open]);
  if (!open) return null;
  const ids = s.sel ? s.sel.split(",") : cd.signatures.filter((r) => r.status !== "signed").map((r) => r.id);
  const items = cd.signatures.filter((r) => ids.includes(r.id) && r.status !== "signed");
  const submit = () => { if (reason.trim().length < 6) { setError("Add a reason for the delivery batch."); return; } if (!ack) { setError("Acknowledge that delivery is simulated."); return; } const n = actions.sendSignatures(items.map((i) => i.id), channel, reason); if (n) { items.forEach((i) => emit(i.id, "wm-flash-posted")); toast.push({ tone: "success", title: `${n} signature requests queued`, msg: `${channel} delivery is SIMULATED; no external message was sent.` }); nav.close(); } };
  return <Modal open onClose={nav.close} title="Send signature requests" subtitle="Bulk delivery with a recorded reason and channel." icon="bi-send" tone="blue" size="md" footer={<><button className="btn wm-btn-ghost btn-sm" onClick={nav.close}>Cancel</button><button className="btn wm-btn-primary btn-sm" disabled={!items.length} onClick={submit}><i className="bi bi-send me-1" /> Queue {items.length} requests</button></>}>
    {!items.length ? <Empty icon="bi-check2-all" title="Nothing to send" sub="The selected requests are already signed." /> : <div className="wm-form-stack"><div className="wm-review-list"><div><span>Requests</span><strong>{items.length}</strong></div><div><span>Recipients</span><strong>{items.map((i) => i.name).join(", ")}</strong></div></div>
      <div><label className="wm-field-label">Delivery channel</label><div className="wm-channel-options">{(["whatsapp", "sms", "inapp"] as const).map((c) => <button key={c} className={channel === c ? "is-active" : ""} onClick={() => setChannel(c)}><i className={`bi ${c === "whatsapp" ? "bi-whatsapp" : c === "sms" ? "bi-chat-dots" : "bi-bell"}`} />{c === "inapp" ? "In-app" : c.toUpperCase()}</button>)}</div></div>
      <div><label className="wm-field-label">Reason / message</label><textarea className="form-control" rows={2} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Please review and sign the verified placement agreement" /></div>
      <label className="form-check"><input type="checkbox" className="form-check-input" checked={ack} onChange={(e) => setAck(e.target.checked)} /><span>I understand this is a simulated delivery queue; no SMS or WhatsApp is sent.</span></label>{error && <div className="text-danger wm-form-error">{error}</div>}</div>}
  </Modal>;
}

function SignDialog() {
  const s = useComplianceSearch(); const nav = useComplianceNav(); const { cd, can, actions } = useCompliance(); const toast = useToast(); const { emit } = useFlash();
  const open = s.dialog === "sign" && can.esign; const r = cd.signatures.find((x) => x.id === s.subject); const t = cd.templates.find((x) => x.id === r?.templateId);
  const [mode, setMode] = useState<"draw" | "type">("type"); const [name, setName] = useState(""); const [reason, setReason] = useState(""); const [ack, setAck] = useState(false); const [ink, setInk] = useState(false); const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null); const drawing = useRef(false);
  useEffect(() => { if (open) { setMode("type"); setName(""); setReason(""); setAck(false); setInk(false); setError(""); } }, [open, s.subject]);
  useEffect(() => { if (open && mode === "draw") { const c = canvas.current; if (c) { const ctx = c.getContext("2d"); ctx?.clearRect(0, 0, c.width, c.height); setInk(false); } } }, [mode, open]);
  if (!open || !r || !t) return null;
  const point = (e: React.PointerEvent<HTMLCanvasElement>) => { const c = canvas.current!; const b = c.getBoundingClientRect(); return { x: (e.clientX - b.left) * c.width / b.width, y: (e.clientY - b.top) * c.height / b.height }; };
  const clear = () => { const c = canvas.current; c?.getContext("2d")?.clearRect(0, 0, c.width, c.height); setInk(false); };
  const submit = async () => {
    if (name.trim() !== r.name) { setError(`Type the signer's full name exactly: ${r.name}`); return; }
    if (!ack) { setError("Confirm the signer's intent to sign this version."); return; }
    if (reason.trim().length < 6) { setError("Add a short signature note."); return; }
    if (mode === "draw" && !ink) { setError("Draw a signature or switch to typed signature."); return; }
    setBusy(true);
    try { const hash = await sha256(JSON.stringify({ template: t.id, version: t.version, body: t.body, signer: name, reason, at: new Date().toISOString(), ink: mode === "draw" ? canvas.current?.toDataURL() : "typed" }));
      if (actions.signRequest(r.id, name.trim(), hash, reason)) { emit(r.id, "wm-flash-approved"); toast.push({ tone: "success", title: "Signature recorded", msg: `${r.name} · SHA-256 evidence hash stored (SIMULATED)` }); nav.close(); }
    } catch { setError("Web Crypto requires HTTPS or localhost."); } finally { setBusy(false); }
  };
  return <Modal open onClose={nav.close} title="Demo signature" subtitle={`${r.name} · ${t.name} · ${t.version}`} icon="bi-vector-pen" tone="navy" size="md" footer={<><button className="btn wm-btn-ghost btn-sm" onClick={nav.close}>Cancel</button><button className="btn wm-btn-primary btn-sm" disabled={busy} onClick={() => void submit()}><i className="bi bi-patch-check me-1" /> {busy ? "Hashing..." : "Sign this version"}</button></>}>
    <div className="wm-form-stack"><div className="wm-pill-tabs"><button className={mode === "type" ? "is-active" : ""} onClick={() => setMode("type")}>Type signature</button><button className={mode === "draw" ? "is-active" : ""} onClick={() => setMode("draw")}>Draw signature</button></div>
      {mode === "type" ? <div className="wm-typed-signature">{name || r.name}</div> : <div className="wm-sign-canvas-wrap"><canvas ref={canvas} width={600} height={160} aria-label="Draw signature" onPointerDown={(e) => { drawing.current = true; e.currentTarget.setPointerCapture(e.pointerId); const p = point(e); const ctx = e.currentTarget.getContext("2d")!; ctx.beginPath(); ctx.moveTo(p.x, p.y); }} onPointerMove={(e) => { if (!drawing.current) return; const p = point(e); const ctx = e.currentTarget.getContext("2d")!; ctx.lineTo(p.x, p.y); ctx.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue("--brand-navy"); ctx.lineWidth = 2.5; ctx.lineCap = "round"; ctx.stroke(); setInk(true); }} onPointerUp={() => { drawing.current = false; }} onPointerCancel={() => { drawing.current = false; }} /><button className="wm-text-action" onClick={clear}>Clear drawing</button></div>}
      <div><label className="wm-field-label">Signer full name</label><input className="form-control" value={name} onChange={(e) => setName(e.target.value)} placeholder={r.name} /></div>
      <div><label className="wm-field-label">Signature note</label><input className="form-control" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Reviewed and accepted the verified placement terms" /></div>
      <label className="form-check"><input type="checkbox" className="form-check-input" checked={ack} onChange={(e) => setAck(e.target.checked)} /><span>I confirm the named signer intends to sign this controlled version. This is a simulated e-signature.</span></label>{error && <div className="text-danger wm-form-error">{error}</div>}</div>
  </Modal>;
}

function ScreenDialog() {
  const s = useComplianceSearch(); const nav = useComplianceNav(); const { cd, can, actions } = useCompliance(); const toast = useToast();
  const open = s.dialog === "screen" && can.reviewKyc; const k = cd.kyc.find((x) => x.id === s.subject); const [step, setStep] = useState(0); const [running, setRunning] = useState(false); const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  useEffect(() => { if (open) { setStep(0); setRunning(false); } }, [open, s.subject]);
  if (!open || !k) return null;
  const start = async () => { setRunning(true); for (let i = 1; i <= 4; i++) { await new Promise((r) => setTimeout(r, 380)); if (!alive.current) return; setStep(i); } if (actions.screenKyc(k.id)) { toast.push({ tone: "success", title: "Screening complete", msg: `${k.name} · watchlist adapter clear (SIMULATED)` }); } setRunning(false); };
  const labels = ["Identity format", "Watchlist adapter", "Clearance register", "Decision summary"];
  return <Modal open onClose={nav.close} title="Run KYC / AML screening" subtitle={`${k.name} · ${k.id} · ${k.risk} risk`} icon="bi-radar" tone="blue" size="md" footer={<><button className="btn wm-btn-ghost btn-sm" onClick={nav.close}>{step === 4 ? "Close" : "Cancel"}</button>{step < 4 && <button className="btn wm-btn-primary btn-sm" disabled={running} onClick={() => void start()}><i className={`bi bi-radar me-1 ${running ? "wm-spin" : ""}`} />{running ? "Screening..." : "Start screening"}</button>}{step === 4 && <button className="btn wm-btn-primary btn-sm" onClick={() => nav.open({ kyc: k.id, tab: "checks" })}>Open case checks</button>}</>}>
    <div className="wm-screen-progress"><span style={{ width: `${step / 4 * 100}%` }} /></div><div className="wm-screen-steps">{labels.map((l, i) => <div key={l} className={step > i ? "is-done" : step === i && running ? "is-running" : ""}><i className={`bi ${step > i ? "bi-check-circle-fill" : step === i && running ? "bi-arrow-repeat wm-spin" : "bi-circle"}`} /><span>{l}</span><small>{step > i ? i === 1 ? "SIMULATED clear" : "Checked" : step === i && running ? "Running..." : "Queued"}</small></div>)}</div>
    {step === 4 && <div className="wm-context-note"><i className="bi bi-shield-check" />Watchlist simulation is clear. {k.identity !== "passed" || k.clearance !== "passed" ? "Identity or clearance evidence still needs review before verification." : "All automated checks passed; a reviewer can record the final decision."} {k.risk === "high" && "High-risk verification requires a second approver."}</div>}
  </Modal>;
}

function UploadDialog() {
  const s = useComplianceSearch(); const nav = useComplianceNav(); const { cd, can, actions } = useCompliance(); const toast = useToast();
  const open = s.dialog === "upload" && can.reviewKyc; const k = cd.kyc.find((x) => x.id === s.subject);
  const [file, setFile] = useState<File | null>(null); const [hash, setHash] = useState(""); const [reason, setReason] = useState(""); const [error, setError] = useState(""); const [busy, setBusy] = useState(false);
  useEffect(() => { if (open) { setFile(null); setHash(""); setReason(""); setError(""); } }, [open, s.subject]);
  if (!open || !k) return null;
  const read = async (f: File) => { setError(""); if (!/\.(pdf|png|jpe?g)$/i.test(f.name)) { setError("Use a PDF, PNG or JPEG certificate."); return; } if (f.size > 5 * 1024 * 1024) { setError("Maximum file size is 5 MB."); return; } setBusy(true); try { const buf = await f.arrayBuffer(); const h = await crypto.subtle.digest("SHA-256", buf); setHash(Array.from(new Uint8Array(h)).map((b) => b.toString(16).padStart(2, "0")).join("")); setFile(f); } catch { setError("Could not hash this file. Try again on HTTPS or localhost."); } finally { setBusy(false); } };
  const submit = () => { if (!file || !hash) { setError("Choose a certificate file first."); return; } if (reason.trim().length < 6) { setError("Add a verification note."); return; } if (actions.updateKycCheck(k.id, "clearance", "passed", `${reason} · ${file.name} · SHA256 ${hash.slice(0, 16)}`)) { toast.push({ tone: "success", title: "Clearance evidence recorded", msg: `${k.name} · ${file.name} · hashed locally (SIMULATED vault)` }); nav.close(); } };
  return <Modal open onClose={nav.close} title="Upload police clearance" subtitle={`${k.name} · ${k.id}`} icon="bi-upload" tone="blue" size="md" footer={<><button className="btn wm-btn-ghost btn-sm" onClick={nav.close}>Cancel</button><button className="btn wm-btn-primary btn-sm" disabled={busy || !file} onClick={submit}><i className="bi bi-shield-check me-1" /> Record evidence</button></>}>
    <div className="wm-form-stack"><label className="wm-upload-zone" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) void read(f); }}><i className="bi bi-file-earmark-arrow-up" /><strong>{busy ? "Hashing evidence..." : file ? file.name : "Drop certificate here or choose a file"}</strong><small>PDF, PNG or JPEG · up to 5 MB · hashed locally, not uploaded</small><input type="file" accept=".pdf,.png,.jpg,.jpeg" onChange={(e) => { const f = e.target.files?.[0]; if (f) void read(f); }} /></label>
      {hash && <div className="wm-hash-box"><i className="bi bi-patch-check" /><span><strong>SHA-256 · {formatBytes(file!.size)}</strong><code>{hash}</code></span></div>}
      <div><label className="wm-field-label">Verification note</label><textarea className="form-control" rows={2} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Certificate number and expiry checked against the member record" /></div>{error && <div className="text-danger wm-form-error">{error}</div>}</div>
  </Modal>;
}

function RequestSignDialog() {
  const s = useComplianceSearch(); const nav = useComplianceNav(); const { cd, can, actions } = useCompliance(); const toast = useToast();
  const open = s.dialog === "request-sign" && can.editTemplates; const t = cd.templates.find((x) => x.id === s.subject);
  const [member, setMember] = useState(""); const [channel, setChannel] = useState<SignatureRequest["channel"]>("whatsapp"); const [reason, setReason] = useState(""); const [error, setError] = useState("");
  useEffect(() => { if (open) { setMember(cd.kyc[0]?.id ?? ""); setChannel("whatsapp"); setReason(""); setError(""); } }, [open]);
  if (!open || !t) return null;
  const submit = () => { const k = cd.kyc.find((x) => x.id === member); if (!k) { setError("Choose a member."); return; } if (reason.trim().length < 6) { setError("Add a reason."); return; } const r = actions.createSignatureRequest(t.id, k.id, channel, reason); if (r) { toast.push({ tone: "success", title: "Signature request created", msg: `${k.name} · ${t.name}`, action: { label: "Open request", onClick: () => nav.open({ document: r.id }) } }); nav.close(); } };
  return <Modal open onClose={nav.close} title="Request a signature" subtitle={t.name} icon="bi-send" tone="blue" size="md" footer={<><button className="btn wm-btn-ghost btn-sm" onClick={nav.close}>Cancel</button><button className="btn wm-btn-primary btn-sm" onClick={submit}>Create request</button></>}>
    <div className="wm-form-stack"><div><label className="wm-field-label">Member</label><select className="form-select" value={member} onChange={(e) => setMember(e.target.value)}>{cd.kyc.map((k) => <option key={k.id} value={k.id}>{k.name} · {k.county}</option>)}</select></div><div><label className="wm-field-label">Channel</label><select className="form-select" value={channel} onChange={(e) => setChannel(e.target.value as SignatureRequest["channel"])}><option value="whatsapp">WhatsApp (SIMULATED)</option><option value="sms">SMS (SIMULATED)</option><option value="inapp">In-app</option></select></div><div><label className="wm-field-label">Reason</label><textarea className="form-control" rows={2} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Verified placement ready for worker signature" /></div>{error && <div className="text-danger wm-form-error">{error}</div>}</div>
  </Modal>;
}

const consentSchema = z.object({ name: z.string().trim().min(3, "Member name required."), purpose: z.string().min(6), channel: z.string().min(2), reason: z.string().trim().min(8, "Record how consent was confirmed.") });
type ConsentForm = z.infer<typeof consentSchema>;
function ConsentDialog() {
  const s = useComplianceSearch(); const nav = useComplianceNav(); const { can, actions } = useCompliance(); const toast = useToast(); const open = s.dialog === "consent" && can.regulatory;
  const form = useForm<ConsentForm>({ resolver: zodResolver(consentSchema), defaultValues: { name: "", purpose: "Placement verification", channel: "Web form", reason: "" } });
  const { register, reset, handleSubmit, formState: { errors } } = form;
  useEffect(() => { if (!open) reset(); }, [open, reset]); if (!open) return null;
  const submit = (v: ConsentForm) => { const c = actions.addConsent(v.name, v.purpose, v.channel, v.reason); if (c) { toast.push({ tone: "success", title: "Consent recorded", msg: `${c.name} · ${c.purpose}` }); nav.close(); } };
  return <Modal open onClose={nav.close} title="Record consent" subtitle="Purpose-specific consent under Kenya DPA 2019." icon="bi-shield-check" tone="green" size="md" footer={<><button className="btn wm-btn-ghost btn-sm" onClick={nav.close}>Cancel</button><button className="btn wm-btn-primary btn-sm" onClick={() => void handleSubmit(submit)()}>Record grant</button></>}>
    <div className="row g-3"><div className="col-12"><label className="wm-field-label">Member name</label><input className={`form-control ${errors.name ? "is-invalid" : ""}`} {...register("name")} placeholder="e.g. Oscar Kipkania" />{errors.name && <div className="invalid-feedback d-block">{errors.name.message}</div>}</div><div className="col-12 col-md-6"><label className="wm-field-label">Purpose</label><select className="form-select" {...register("purpose")}><option>Placement verification</option><option>Employer document sharing</option><option>WhatsApp service updates</option><option>Financial record processing</option><option>Emergency contact sharing</option></select></div><div className="col-12 col-md-6"><label className="wm-field-label">Channel</label><select className="form-select" {...register("channel")}><option>Web form</option><option>WhatsApp</option><option>SMS OTP</option><option>Signed consent form</option></select></div><div className="col-12"><label className="wm-field-label">How was consent confirmed?</label><textarea rows={2} className={`form-control ${errors.reason ? "is-invalid" : ""}`} {...register("reason")} />{errors.reason && <div className="invalid-feedback d-block">{errors.reason.message}</div>}</div></div>
  </Modal>;
}
function ConsentLog() {
  const s = useComplianceSearch(); const nav = useComplianceNav(); const { cd, can } = useCompliance(); if (s.dialog !== "consent-log" || !can.regulatory) return null;
  return <Modal open onClose={nav.close} title="Consent & data-subject log" subtitle={`${cd.consents.length} purpose-specific records`} icon="bi-journal-text" tone="navy" size="lg" footer={<button className="btn wm-btn-ghost btn-sm" onClick={nav.close}>Close</button>}>
    <div className="wm-consent-log">{cd.consents.map((c) => <button key={c.id} onClick={() => nav.open({ consent: c.id })}><span><strong>{c.name}</strong><small>{c.purpose} · {c.channel} · {fmtDate(c.at)}</small></span><SimpleBadge status={c.status} /><i className="bi bi-chevron-right" /></button>)}</div>
  </Modal>;
}

const retentionSchema = z.object({ years: z.number().min(7, "Minimum is 7 years.").max(10, "Maximum is 10 years."), legalHold: z.boolean(), holdReason: z.string(), reason: z.string().trim().min(8), code: z.string().refine((v): boolean => v === DEMO_2FA, "Enter demo code 493021."), signer: z.string().min(1) }).refine((v) => !v.legalHold || v.holdReason.trim().length >= 6, { message: "Describe the legal hold authority.", path: ["holdReason"] });
type RetentionForm = z.infer<typeof retentionSchema>;
function RetentionDialog() {
  const s = useComplianceSearch(); const nav = useComplianceNav(); const { cd, can, actions } = useCompliance(); const { account } = useRole(); const toast = useToast(); const open = s.dialog === "retention" && can.regulatory;
  const form = useForm<RetentionForm>({ resolver: zodResolver(retentionSchema), defaultValues: { years: cd.retention.years, legalHold: cd.retention.legalHold, holdReason: cd.retention.holdReason, reason: "", code: "", signer: "" } });
  const { register, watch, reset, handleSubmit, setValue, formState: { errors } } = form;
  useEffect(() => { if (open) reset({ years: cd.retention.years, legalHold: cd.retention.legalHold, holdReason: cd.retention.holdReason, reason: "", code: "", signer: "" }); }, [open]);
  if (!open) return null;
  const submit = (v: RetentionForm) => { if (actions.setRetention(v.years, v.legalHold, v.holdReason, v.reason, v.signer)) { toast.push({ tone: "success", title: "Retention policy updated", msg: `${v.years} years · legal hold ${v.legalHold ? "active" : "inactive"} · 4-eyes recorded` }); nav.close(); } };
  return <Modal open onClose={nav.close} title="Retention & legal hold" subtitle="Statutory minimum 7 years. Legal hold suspends disposal." icon="bi-journal-lock" tone="navy" size="md" footer={<><button className="btn wm-btn-ghost btn-sm" onClick={nav.close}>Cancel</button><button className="btn wm-btn-primary btn-sm" onClick={() => void handleSubmit(submit)()}><i className="bi bi-shield-lock me-1" /> Save policy</button></>}>
    <div className="wm-form-stack"><div className="row g-3"><div className="col-12 col-md-6"><label className="wm-field-label">Retention period (years)</label><input type="number" min={7} max={10} className={`form-control ${errors.years ? "is-invalid" : ""}`} {...register("years", { valueAsNumber: true })} />{errors.years && <div className="invalid-feedback d-block">{errors.years.message}</div>}</div><div className="col-12 col-md-6"><label className="wm-field-label">Data residency</label><input className="form-control" value={cd.retention.region} readOnly /></div></div>
      <label className="form-check"><input type="checkbox" className="form-check-input" {...register("legalHold")} /><span>Place documents and audit records under legal hold</span></label>
      {watch("legalHold") && <div><label className="wm-field-label">Legal hold authority / case</label><input className={`form-control ${errors.holdReason ? "is-invalid" : ""}`} {...register("holdReason")} placeholder="e.g. ODPC inquiry WM-LEG-2026-004" />{errors.holdReason && <div className="invalid-feedback d-block">{errors.holdReason.message}</div>}</div>}
      <div><label className="wm-field-label">Reason for policy change</label><textarea rows={2} className={`form-control ${errors.reason ? "is-invalid" : ""}`} {...register("reason")} />{errors.reason && <div className="invalid-feedback d-block">{errors.reason.message}</div>}</div>
      <AuthFields code={watch("code")} setCode={(v) => setValue("code", v, { shouldValidate: true })} signer={watch("signer")} setSigner={(v) => setValue("signer", v, { shouldValidate: true })} actor={account.name} codeError={errors.code?.message} signerError={errors.signer?.message} /></div>
  </Modal>;
}

const reportSchema = z.object({ kind: z.enum(["kyc", "employers", "signatures", "consent", "retention", "audit"]), format: z.enum(["JSON", "CSV"]), range: z.enum(["all", "30", "90"]), reason: z.string().trim().min(8), code: z.string().refine((v): boolean => v === DEMO_2FA, "Enter demo code 493021.") });
type ReportForm = z.infer<typeof reportSchema>;
function ReportWizard() {
  const s = useComplianceSearch(); const nav = useComplianceNav(); const { cd, can, actions } = useCompliance(); const { db } = useData(); const toast = useToast(); const open = s.dialog === "report" && can.export;
  const [step, setStep] = useState(0); const [busy, setBusy] = useState(false); const [digest, setDigest] = useState("");
  const form = useForm<ReportForm>({ resolver: zodResolver(reportSchema), defaultValues: { kind: "kyc", format: "CSV", range: "all", reason: "", code: "" } });
  const { register, watch, reset, trigger, handleSubmit, setValue, formState: { errors } } = form;
  useEffect(() => { if (open) { const kind = (s.subject as ReportRecord["kind"]) || "kyc"; reset({ kind, format: cd.reports.find((r) => r.kind === kind)?.format ?? "JSON", range: "all", reason: "", code: "" }); setStep(0); setDigest(""); } }, [open, s.subject]);
  if (!open) return null;
  const kind = watch("kind"); const report = cd.reports.find((r) => r.kind === kind)!;
  const records = (): Record<string, unknown>[] => {
    const raw: unknown[] = kind === "kyc" ? cd.kyc : kind === "employers" ? cd.employers : kind === "signatures" ? cd.signatures : kind === "consent" ? cd.consents : kind === "retention" ? [{ ...cd.retention, policies: cd.policies }] : db.audit.filter((a) => /^(template\.|esign\.|kyc\.|employer\.|consent\.|policy\.|retention\.|report\.|document\.)/.test(a.action));
    const range = watch("range");
    const dateOf = (row: unknown) => {
      const r = row as Record<string, unknown>;
      return String(r.submittedAt ?? r.at ?? r.updatedAt ?? r.signedAt ?? r.reviewedAt ?? "");
    };
    const latest = Math.max(0, ...raw.map((row) => new Date(dateOf(row)).getTime()).filter(Number.isFinite));
    const cutoff = range === "all" ? 0 : latest - Number(range) * 86400000;
    return raw.filter((row) => {
      if (range === "all" || kind === "retention") return true;
      const date = dateOf(row);
      return !date || new Date(date).getTime() >= cutoff;
    }) as Record<string, unknown>[];
  };
  const submit = async (v: ReportForm) => {
    setBusy(true);
    try { const rows = records(); const payload = JSON.stringify(rows); const hmac = await hmacManifest(payload);
      const manifest = { algorithm: "HMAC-SHA256", keyId: "WM-DEMO-01", mode: "SIMULATED / CLIENT-SIDE", signedAt: new Date().toISOString(), records: rows.length, digest: hmac };
      const content = v.format === "JSON" ? JSON.stringify({ manifest, records: rows }, null, 2) : [`# WORKMO HMAC-SHA256 SIMULATED key WM-DEMO-01`, `# digest,${hmac}`, toCsv(rows.map((r) => Object.fromEntries(Object.entries(r).map(([k, val]) => [k, typeof val === "object" ? JSON.stringify(val) : val]))))].join("\n");
      downloadEvidence(`workmo-${kind}-${Date.now()}.${v.format.toLowerCase()}`, content, v.format === "JSON" ? "application/json" : "text/csv");
      actions.recordReport(kind, rows.length, hmac, v.reason); setDigest(hmac);
      toast.push({ tone: "success", title: "Evidence report downloaded", msg: `${report.name} · ${rows.length} records · demo HMAC manifest` });
    } catch { toast.push({ tone: "danger", title: "Export could not be signed", msg: "Web Crypto requires HTTPS or localhost." }); } finally { setBusy(false); }
  };
  return <Modal open onClose={nav.close} title="Build compliance report" subtitle="Regulator-ready evidence with a signed manifest." icon="bi-file-earmark-bar-graph" tone="navy" size="lg" footer={<><button className="btn wm-btn-ghost btn-sm" onClick={nav.close}>{digest ? "Done" : "Cancel"}</button>{step === 1 && !digest && <button className="btn wm-btn-ghost btn-sm" onClick={() => setStep(0)}>Back</button>}{step === 0 ? <button className="btn wm-btn-primary btn-sm" onClick={async () => { if (await trigger(["kind", "format", "range"])) setStep(1); }}>Review export <i className="bi bi-arrow-right ms-1" /></button> : !digest ? <button className="btn wm-btn-primary btn-sm" disabled={busy} onClick={() => void handleSubmit(submit)()}><i className="bi bi-download me-1" />{busy ? "Signing..." : "Sign & download"}</button> : null}</>}>
    <Steps current={step} labels={["Configure", "Authorize & export"]} />
    {step === 0 ? <div className="row g-3"><div className="col-12"><label className="wm-field-label">Report</label><select className="form-select" {...register("kind")}>{cd.reports.map((r) => <option key={r.kind} value={r.kind}>{r.name}</option>)}</select></div><div className="col-12 col-md-6"><label className="wm-field-label">Format</label><select className="form-select" {...register("format")}><option>JSON</option><option>CSV</option></select></div><div className="col-12 col-md-6"><label className="wm-field-label">Window</label><select className="form-select" {...register("range")}><option value="all">Full register</option><option value="30">Last 30 days</option><option value="90">Last 90 days</option></select></div><div className="col-12"><div className="wm-context-note"><i className="bi bi-info-circle" />{report.description} The export includes the current local evidence snapshot.</div></div></div>
      : <div className="wm-form-stack"><div className="wm-review-list"><div><span>Report</span><strong>{report.name}</strong></div><div><span>Records</span><strong>{records().length}</strong></div><div><span>Format</span><strong>{watch("format")}</strong></div><div><span>Signing</span><strong>HMAC-SHA256 · demo key</strong></div></div><div><label className="wm-field-label">Export purpose</label><textarea rows={2} className={`form-control ${errors.reason ? "is-invalid" : ""}`} {...register("reason")} placeholder="e.g. Monthly ODPC evidence pack for the compliance committee" />{errors.reason && <div className="invalid-feedback d-block">{errors.reason.message}</div>}</div><div><label className="wm-field-label">2FA code</label><input className={`form-control wm-2fa-input ${errors.code ? "is-invalid" : ""}`} inputMode="numeric" maxLength={6} {...register("code")} placeholder="000000" /><div className="wm-2fa-hint mt-1">Demo code <button type="button" onClick={() => setValue("code", DEMO_2FA, { shouldValidate: true })}>{DEMO_2FA}</button></div>{errors.code && <div className="invalid-feedback d-block">{errors.code.message}</div>}</div>{digest && <div className="wm-hash-box"><i className="bi bi-patch-check-fill" /><span><strong>Manifest digest</strong><code>{digest}</code></span></div>}<div className="wm-context-note"><i className="bi bi-lock-fill" />This client-side demo uses a public key. Production regulator exports require a server-held signing key.</div></div>}
  </Modal>;
}
function StandardDialog() {
  const s = useComplianceSearch(); const nav = useComplianceNav(); const { can } = useCompliance(); if (s.dialog !== "standard" || !can.reviewKyc) return null;
  const title = s.subject ?? "Verification standard";
  return <Modal open onClose={nav.close} title={title} subtitle="Verification standard · controlled review" icon="bi-clipboard-check" tone="blue" size="md" footer={<><button className="btn wm-btn-ghost btn-sm" onClick={nav.close}>Close</button><button className="btn wm-btn-primary btn-sm" onClick={() => nav.open({ policy: "WM-POL-01" })}>Open governing policy</button></>}>
    <div className="wm-context-note"><i className="bi bi-shield-check" />{title === "Watchlist screening" ? "The Phase 1 adapter returns a simulated clear result. Production must connect a licensed provider and record the provider reference." : title === "Enhanced due diligence" ? "High-risk cases require source-of-funds evidence, a documented reviewer reason and a distinct second approver before verification." : title === "Police clearance" ? "A current certificate of good conduct is required. The file is hashed locally in this demo; production stores it in the encrypted vault with expiry tracking." : "The document number, name and expiry must match the member record. A mismatch blocks verification until corrected evidence is reviewed."}</div>
  </Modal>;
}
