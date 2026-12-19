import { useState } from "react";
import { useAdminState } from "../../services/stateStore";
import { Application, VerificationFactor } from "../../types";
import { WmModal } from "../shared/OverlayPrimitives";
import { AppStatusChip, SimulatedBadge } from "../shared/Badges";
import { ProgressRing } from "../shared/ProgressRing";
import { buildChecklist, displayVerifier, factorCounts } from "../../utils/verification";
import { kes, fmtShortDate } from "../../utils/format";

type WizardDecision = "approved" | "rejected" | "info";
type DocKey = keyof Application["documentsStatus"];

const STEPS = ["Factor Checks", "Evidence Upload", "Decision", "Review & Confirm"];

const DOC_DEFS: { key: DocKey; label: string; target: "verified" | "signed"; icon: string }[] = [
  { key: "passport", label: "Passport bio-data page", target: "verified", icon: "bi-person-vcard" },
  { key: "medical", label: "Medical fitness / GAMCA", target: "verified", icon: "bi-heart-pulse" },
  { key: "policeClearance", label: "DCI police clearance", target: "verified", icon: "bi-shield-check" },
  { key: "visa", label: "Visa / work permit", target: "verified", icon: "bi-airplane" },
  { key: "contract", label: "Signed financing contract", target: "signed", icon: "bi-file-earmark-check" },
];

const DECISIONS: { value: WizardDecision; title: string; icon: string; desc: string }[] = [
  { value: "approved", title: "Approve", icon: "bi-check-circle", desc: "All mandatory factors pass → state advances to Approved." },
  { value: "rejected", title: "Reject", icon: "bi-x-circle", desc: "State advances to Rejected; requires an audit-logged reason." },
  { value: "info", title: "Request Information", icon: "bi-question-circle", desc: "Stays in Verifying and the client is notified (SIMULATED)." },
];

const STATUS_TONE: Record<string, string> = {
  verified: "wm-chip--success",
  signed: "wm-chip--success",
  pending: "wm-chip--warning",
  uploading: "wm-chip--warning",
  missing: "wm-chip--danger",
};

interface VerifyWizardModalProps {
  appId?: string;
  initialStep?: number;
  presetDecision?: WizardDecision;
  onClose: () => void;
}

export function VerifyWizardModal({ appId, initialStep, presetDecision, onClose }: VerifyWizardModalProps) {
  const { applications, localCoverRequests, sponsorCases, roleMeta, can, verifyApplication, addToast } = useAdminState();

  const app =
    applications.find((a) => a.id === appId) ||
    applications.find((a) => a.state === "verifying") ||
    applications[0];

  const initialChecklist = app
    ? buildChecklist(app, {
        localCover: localCoverRequests.find((l) => l.applicationId === app.id),
        sponsorCase: sponsorCases.find((s) => s.applicationId === app.id),
      })
    : [];

  const [step, setStep] = useState<number>(Math.min(4, Math.max(1, initialStep || 1)));
  const [decision, setDecision] = useState<WizardDecision>(presetDecision || "approved");
  const [factors, setFactors] = useState<VerificationFactor[]>(initialChecklist);
  const [docs, setDocs] = useState<Partial<Application["documentsStatus"]>>({});
  const [uploads, setUploads] = useState<{ key: DocKey; label: string; ref: string }[]>([]);
  const [note, setNote] = useState("");
  const [reason, setReason] = useState("");

  const canVerify = can("verify:applications");

  if (!app) return null;

  if (!canVerify) {
    return (
      <WmModal title="Verification Wizard" subtitle={app.id} onClose={onClose} footer={<button type="button" className="wm-btn wm-btn--outline" onClick={onClose}>Close</button>}>
        <div className="wm-callout wm-callout--warning">
          <i className="bi bi-shield-lock" />
          <span>Your current RBAC scope does not include verification decisions. Switch to Verification Admin or Super Admin to run the wizard.</span>
        </div>
      </WmModal>
    );
  }

  const fc = factorCounts(factors);
  const openState = app.state === "submitted" || app.state === "verifying";

  const setFactorStatus = (index: number, status: VerificationFactor["status"]) => {
    setFactors((prev) =>
      prev.map((f, i) =>
        i === index
          ? {
              ...f,
              status,
              evidence:
                /awaiting|not yet checked|not yet completed|no local-cover|not on record|not yet submitted/i.test(f.evidence) && status !== "pending"
                  ? status === "verified"
                    ? `Verified by ${roleMeta.actor}`
                    : `Rejected by ${roleMeta.actor}`
                  : f.evidence,
            }
          : f
      )
    );
  };

  const setEvidence = (index: number, evidence: string) => {
    setFactors((prev) => prev.map((f, i) => (i === index ? { ...f, evidence } : f)));
  };

  const attachEvidence = (def: (typeof DOC_DEFS)[number]) => {
    // eslint-disable-next-line react-hooks/purity -- Math.random() ref generator (zip original)
    const ref = `WM-DOC-${Math.floor(10000 + Math.random() * 89999)}`;
    setDocs((prev) => ({ ...prev, [def.key]: def.target } as Partial<Application["documentsStatus"]>));
    setUploads((prev) => [{ key: def.key, label: def.label, ref }, ...prev]);
    addToast("info", "Evidence Attached (SIMULATED)", `${def.label} marked ${def.target} for ${app.id}. Ref ${ref}.`);
  };

  const currentStatus = (key: DocKey): string => docs[key] ?? app.documentsStatus[key];

  const defaultReason = "All mandatory verification factors passed";
  const finalReason = (decision === "approved" ? reason.trim() || defaultReason : reason.trim()) + (note.trim() ? ` · Notes: ${note.trim()}` : "");

  const validateStep = (target: number): boolean => {
    if (target === 4) {
      if (decision === "approved") {
        if (fc.pending > 0 || fc.rejected > 0) {
          addToast("warning", "Factor Checks Incomplete", `${fc.pending} pending / ${fc.rejected} rejected factor(s). Every factor must be Verified before approval.`);
          setStep(1);
          return false;
        }
      } else if (reason.trim().length < 6) {
        addToast("warning", "Reason Required", decision === "rejected" ? "Provide the rejection reason for the audit trail." : "Describe the information the client must supply.");
        return false;
      }
    }
    return true;
  };

  const next = () => {
    if (step === 4) return;
    if (!validateStep(step + 1)) return;
    setStep(step + 1);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!openState) {
      addToast("warning", "Application Already Decided", `${app.id} is ${app.state}. Open the drawer to view its record.`);
      onClose();
      return;
    }
    if (!validateStep(4)) return;
    verifyApplication(app.id, decision, { reason: finalReason, factors, docs });
    onClose();
  };

  const resultingState = decision === "approved" ? "approved" : decision === "rejected" ? "rejected" : app.state === "submitted" ? "verifying" : app.state;

  return (
    <WmModal
      size="xl"
      title="Verification Wizard"
      subtitle={`${app.id} · ${app.memberName} · ${app.jobTitle} (${app.country})`}
      badge={<><AppStatusChip state={app.state} /><SimulatedBadge note="AD-4 S5" /></>}
      onClose={onClose}
      stepper={
        <div className="wm-stepper">
          {STEPS.map((s, i) => {
            const n = i + 1;
            const cls = n === step ? "wm-step--active" : n < step ? "wm-step--done" : "";
            return (
              <div key={s} className="d-inline-flex align-items-center gap-2">
                <span className={`wm-step ${cls}`}>
                  <span className="wm-step-num">{n < step ? <i className="bi bi-check" /> : n}</span>
                  <span className="d-none d-sm-inline">{s}</span>
                </span>
                {i < STEPS.length - 1 && <span className="wm-step-line" />}
              </div>
            );
          })}
        </div>
      }
      footerBetween
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--outline" onClick={() => (step > 1 ? setStep(step - 1) : onClose())}>
            {step > 1 ? "Back" : "Cancel"}
          </button>
          {step < 4 ? (
            <button type="button" className="wm-btn wm-btn--primary" onClick={next}>
              Next <i className="bi bi-arrow-right" />
            </button>
          ) : (
            <button type="submit" form="wm-verify-form" className="wm-btn wm-btn--success">
              <i className="bi bi-check2-circle" /> Confirm &amp; Notify Client
            </button>
          )}
        </>
      }
    >
      <form id="wm-verify-form" onSubmit={submit} className="d-flex flex-column gap-3">
        <div className="wm-callout wm-callout--info">
          <i className="bi bi-info-circle-fill wm-text-brand flex-shrink-0" />
          <span>
            Verifier: <strong>{roleMeta.actor}</strong> · Verifier on record: <strong>{displayVerifier(app)}</strong> · SLA stage{" "}
            <strong className="text-capitalize">{app.state}</strong>. SLA targets: Submitted ≤ 24h, Verifying ≤ 48h.
          </span>
        </div>

        {step === 1 && (
          <>
            <div className="d-flex align-items-center justify-content-between gap-2 flex-wrap">
              <div className="d-flex align-items-center gap-2">
                <ProgressRing
                  percentage={fc.total ? (fc.verified / fc.total) * 100 : 0}
                  size={44}
                  strokeWidth={4}
                  color={fc.rejected ? "var(--brand-danger)" : fc.pending ? "var(--brand-accent)" : "var(--brand-success)"}
                />
                <div>
                  <div className="fw-bold wm-fs-sm">{fc.verified} of {fc.total} factors verified</div>
                  <div className="wm-fs-xs wm-text-tertiary">{fc.pending} pending · {fc.rejected} rejected. Approval requires all factors verified.</div>
                </div>
              </div>
              <span className="wm-chip wm-chip--slate">Step 1 · Run factor checks</span>
            </div>

            <div className="d-flex flex-column gap-2">
              {factors.map((f, i) => (
                <div key={`${f.factor}-${i}`} className="wm-card--nested">
                  <div className="d-flex align-items-start justify-content-between gap-2 flex-wrap">
                    <div className="fw-semibold wm-fs-sm" style={{ maxWidth: "100%" }}>{f.factor}</div>
                    <div className="d-inline-flex gap-1 flex-wrap">
                      {(["verified", "pending", "rejected"] as const).map((st) => (
                        <button
                          key={st}
                          type="button"
                          className={`wm-btn wm-btn--xs ${f.status === st ? (st === "verified" ? "wm-btn--success" : st === "pending" ? "wm-btn--warning" : "wm-btn--danger") : "wm-btn--outline"}`}
                          onClick={() => setFactorStatus(i, st)}
                          aria-pressed={f.status === st}
                        >
                          {st[0].toUpperCase() + st.slice(1)}
                        </button>
                      ))}
                    </div>
                  </div>
                  <input
                    className="wm-input wm-mono"
                    style={{ marginTop: 8, fontSize: "0.75rem", padding: "6px 9px" }}
                    value={f.evidence}
                    onChange={(e) => setEvidence(i, e.target.value)}
                    placeholder="Evidence reference / document number…"
                    aria-label={`Evidence for ${f.factor}`}
                  />
                </div>
              ))}
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <div className="row row-cols-2 row-cols-md-3 g-2">
              <div className="col"><div className="wm-card--nested h-100"><span className="wm-kv-label">Financed</span><span className="wm-kv-value wm-mono">{kes(app.workmoFinancedKes)}</span></div></div>
              <div className="col"><div className="wm-card--nested h-100"><span className="wm-kv-label">Worker Upfront</span><span className="wm-kv-value wm-mono">{kes(app.workerPaidUpfrontKes)}</span></div></div>
              <div className="col"><div className="wm-card--nested h-100"><span className="wm-kv-label">Contract</span><span className="wm-kv-value text-capitalize">{app.contractType.replace("-", " ")}</span></div></div>
            </div>

            <div className="wm-fs-label wm-text-tertiary">Checklist documents — attach &amp; verify evidence</div>
            <div className="d-flex flex-column gap-2">
              {DOC_DEFS.map((d) => {
                const st = currentStatus(d.key);
                const done = st === "verified" || st === "signed";
                return (
                  <div key={d.key} className="wm-card--nested d-flex align-items-center justify-content-between gap-2 flex-wrap">
                    <div className="d-flex align-items-center gap-2">
                      <i className={`bi ${d.icon} wm-text-brand fs-5`} aria-hidden="true" />
                      <div>
                        <div className="fw-semibold wm-fs-sm">{d.label}</div>
                        <div className="wm-fs-xs wm-text-tertiary">Current: <span className="text-capitalize">{st}</span></div>
                      </div>
                    </div>
                    {done ? (
                      <span className={`wm-chip ${STATUS_TONE[st] || "wm-chip--success"} text-capitalize`}>
                        <i className="bi bi-check-circle-fill" /> {st}
                      </span>
                    ) : (
                      <button type="button" className="wm-btn wm-btn--outline-primary wm-btn--xs" onClick={() => attachEvidence(d)}>
                        <i className="bi bi-paperclip" /> Attach &amp; verify
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            {uploads.length > 0 && (
              <div className="wm-card--nested">
                <div className="wm-fs-label wm-text-tertiary mb-2">Attached evidence (SIMULATED)</div>
                {uploads.map((u) => (
                  <div key={u.ref} className="d-flex align-items-center justify-content-between gap-2 wm-fs-xs">
                    <span><i className="bi bi-file-earmark-check wm-text-success me-1" />{u.label}</span>
                    <span className="wm-mono wm-text-tertiary">{u.ref}</span>
                  </div>
                ))}
              </div>
            )}

            <div>
              <label className="wm-label" htmlFor="wm-verify-note">Additional verification notes / evidence summary</label>
              <textarea
                id="wm-verify-note"
                className="wm-textarea"
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="e.g. GAMCA fit certificate #GM-441 sighted and matched to passport bio-data."
              />
            </div>
          </>
        )}

        {step === 3 && (
          <>
            <div className="row row-cols-1 row-cols-md-3 g-2">
              {DECISIONS.map((d) => {
                const active = decision === d.value;
                return (
                  <div className="col" key={d.value}>
                    <button
                      type="button"
                      className={`wm-option-card h-100 w-100 ${active ? (d.value === "approved" ? "wm-option-card--selected-success" : "wm-option-card--selected") : ""}`}
                      onClick={() => setDecision(d.value)}
                      aria-pressed={active}
                    >
                      <div className="d-flex align-items-center justify-content-between gap-2">
                        <span className="d-flex align-items-center gap-2 fw-bold wm-fs-sm">
                          <i className={`bi ${d.icon}`} aria-hidden="true" /> {d.title}
                        </span>
                        {active && <i className="bi bi-check-circle-fill wm-text-brand" />}
                      </div>
                      <div className="wm-fs-xs wm-text-tertiary mt-1">{d.desc}</div>
                    </button>
                  </div>
                );
              })}
            </div>

            {decision === "approved" && (fc.pending > 0 || fc.rejected > 0) && (
              <div className="wm-callout wm-callout--warning">
                <i className="bi bi-exclamation-triangle-fill flex-shrink-0" />
                <span>Approval is blocked until every factor is Verified ({fc.pending} pending, {fc.rejected} rejected). Go back to Step 1 or choose another decision.</span>
              </div>
            )}

            <div>
              <label className="wm-label" htmlFor="wm-verify-reason">
                {decision === "approved" ? "Approval note (optional)" : decision === "rejected" ? "Rejection reason *" : "Information requested *"}
              </label>
              <textarea
                id="wm-verify-reason"
                className="wm-textarea"
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder={
                  decision === "approved"
                    ? "Defaults to “All mandatory verification factors passed”"
                    : decision === "rejected"
                    ? "State the factual reason; this is written to the immutable audit trail and shared with the client."
                    : "e.g. Upload a legible GAMCA medical certificate and confirm the DCI clearance reference."
                }
              />
              <div className="wm-fs-xs wm-text-tertiary mt-1">
                {decision === "info"
                  ? "Requesting information keeps the application in Verifying, flags it for follow-up, and restarts client notification (SIMULATED)."
                  : "Your decision is stamped with actor, verifier, timestamp and IP, and the client is notified via in-app + SMS (SIMULATED)."}
              </div>
            </div>
          </>
        )}

        {step === 4 && (
          <>
            <div className="wm-card--nested">
              <div className="wm-kv-grid">
                <div><span className="wm-kv-label">Application</span><span className="wm-kv-value wm-mono">{app.id} · {app.memberName}</span></div>
                <div><span className="wm-kv-label">Placement</span><span className="wm-kv-value">{app.jobTitle} · {app.country}</span></div>
                <div><span className="wm-kv-label">State Transition</span><span className="wm-kv-value text-capitalize">{app.state} → {resultingState}</span></div>
                <div><span className="wm-kv-label">Verifier (actor)</span><span className="wm-kv-value">{roleMeta.actor}</span></div>
                <div><span className="wm-kv-label">Factors</span><span className="wm-kv-value">{fc.verified} verified · {fc.pending} pending · {fc.rejected} rejected</span></div>
                <div><span className="wm-kv-label">Evidence attached</span><span className="wm-kv-value">{uploads.length} document(s) this session</span></div>
                <div><span className="wm-kv-label">Opening state date</span><span className="wm-kv-value">{fmtShortDate(app.createdAt)}</span></div>
                <div><span className="wm-kv-label">Decision</span><span className="wm-kv-value"><span className={`wm-chip ${decision === "approved" ? "wm-chip--success" : decision === "rejected" ? "wm-chip--danger" : "wm-chip--warning"}`}>{decision === "approved" ? "Approve" : decision === "rejected" ? "Reject" : "Request info"}</span></span></div>
              </div>
              <div className="pt-2 mt-2 border-top wm-fs-xs">
                <span className="wm-kv-label">Audit reason</span>
                <span className="wm-text-secondary">{finalReason}</span>
              </div>
            </div>
            <div className={`wm-callout ${decision === "rejected" ? "wm-callout--danger" : decision === "info" ? "wm-callout--warning" : "wm-callout--success"}`}>
              <i className={`bi ${decision === "rejected" ? "bi-x-circle-fill" : decision === "info" ? "bi-question-circle-fill" : "bi-shield-check"} flex-shrink-0`} />
              <span>
                {decision === "approved"
                  ? "Approval advances the application to Approved, updates the client record, and clears the verification backlog."
                  : decision === "rejected"
                  ? "Rejection flags the application and client KYC record for follow-up. This is reversible in AD-2/AD-4 by Super Admin."
                  : "The application stays in Verifying, is flagged for follow-up, and a request-information notice is queued for the client."}
              </span>
            </div>
          </>
        )}
      </form>
    </WmModal>
  );
}
