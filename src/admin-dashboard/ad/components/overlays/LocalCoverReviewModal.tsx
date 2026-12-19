import { useState } from "react";
import { useAdminState } from "../../services/stateStore";
import { WmModal } from "../shared/OverlayPrimitives";
import { AppStatusChip, SimulatedBadge } from "../shared/Badges";
import { ProgressRing } from "../shared/ProgressRing";
import { kes, fmtDate } from "../../utils/format";

interface LocalCoverReviewModalProps {
  requestId: string;
  onClose: () => void;
  onOpenOverlay: (overlayKey: string, params?: Record<string, string>) => void;
}

const STATUS_TONE: Record<string, string> = {
  verified: "wm-chip--success",
  pending: "wm-chip--warning",
  rejected: "wm-chip--danger",
};

const COVER_TONE: Record<string, string> = {
  pending: "wm-chip--warning",
  disbursed: "wm-chip--success",
  rejected: "wm-chip--danger",
};

export function LocalCoverReviewModal({ requestId, onClose, onOpenOverlay }: LocalCoverReviewModalProps) {
  const { localCoverRequests, applications, can, decideLocalCover, addToast } = useAdminState();
  const [note, setNote] = useState("");
  const [pin, setPin] = useState("");
  const [coSigner, setCoSigner] = useState("Dr. Lilian Omolo (Finance Lead)");

  const lc = localCoverRequests.find((c) => c.id === requestId) || localCoverRequests[0];
  if (!lc) return null;

  const canVerify = can("verify:applications");
  const linkedApp = applications.find((a) => a.id === lc.applicationId);
  const isPending = lc.status === "pending";
  const verified = lc.factors.filter((f) => f.status === "verified").length;
  const rejected = lc.factors.filter((f) => f.status === "rejected").length;
  const pct = lc.factors.length ? (verified / lc.factors.length) * 100 : 0;

  const approve = () => {
    if (pin.length < 4) {
      addToast("warning", "2FA PIN Required", "Enter at least 4 digits to co-sign the first-month disbursement.");
      return;
    }
    decideLocalCover(lc.id, "disburse", note.trim() || "First-month cover approved after factor verification", coSigner);
    onClose();
  };

  const reject = () => {
    if (note.trim().length < 6) {
      addToast("warning", "Rejection Reason Required", "Provide a short reason; it is written to the audit trail and shared with the client.");
      return;
    }
    decideLocalCover(lc.id, "reject", note.trim());
    onClose();
  };

  return (
    <WmModal
      size="lg"
      title="Local First-Month-Cover Review"
      subtitle={`${lc.id} · ${lc.memberName} · ${lc.county}`}
      badge={<><span className={`wm-chip text-capitalize ${COVER_TONE[lc.status] || "wm-chip--slate"}`}>{lc.status}</span><SimulatedBadge note="AD-4 S6" /></>}
      onClose={onClose}
      footer={
        isPending && canVerify ? (
          <>
            <button type="button" className="wm-btn wm-btn--outline-danger" onClick={reject}>
              <i className="bi bi-x-circle" /> Reject Cover
            </button>
            <button type="button" className="wm-btn wm-btn--success" onClick={approve}>
              <i className="bi bi-cash-coin" /> Approve &amp; Disburse {kes(lc.requestedKes)}
            </button>
          </>
        ) : (
          <button type="button" className="wm-btn wm-btn--outline" onClick={onClose}>Close</button>
        )
      }
    >
      <div className="d-flex flex-column gap-3">
        <div className="row row-cols-2 row-cols-sm-3 g-2">
          <div className="col">
            <div className="wm-card--nested h-100">
              <span className="wm-kv-label">Requested</span>
              <span className="wm-kv-value wm-mono">{kes(lc.requestedKes)}</span>
            </div>
          </div>
          <div className="col">
            <div className="wm-card--nested h-100">
              <span className="wm-kv-label">Submitted</span>
              <span className="wm-kv-value">{fmtDate(lc.submittedAt)}</span>
            </div>
          </div>
          <div className="col">
            <div className="wm-card--nested h-100">
              <span className="wm-kv-label">Factor coverage</span>
              <div className="d-flex align-items-center gap-2">
                <ProgressRing percentage={pct} size={38} strokeWidth={3.5} color={rejected ? "var(--brand-danger)" : verified === lc.factors.length ? "var(--brand-success)" : "var(--brand-accent)"} />
                <span className="wm-fs-xs wm-text-secondary">{verified}/{lc.factors.length} verified</span>
              </div>
            </div>
          </div>
        </div>

        <div className="wm-card--nested">
          <div className="wm-fs-label wm-text-tertiary mb-2">Comprehensive details submitted by client</div>
          <div className="wm-kv-grid">
            <div><span className="wm-kv-label">Member</span><span className="wm-kv-value wm-mono">{lc.memberId}</span></div>
            {lc.comprehensiveDetails.map((d) => (
              <div key={d.label}>
                <span className="wm-kv-label">{d.label}</span>
                <span className="wm-kv-value">{d.value}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="wm-card--nested">
          <div className="wm-fs-label wm-text-tertiary mb-2">First-month cost breakdown</div>
          <div className="d-flex flex-column gap-1">
            {lc.breakdown.map((b) => (
              <div key={b.item} className="d-flex justify-content-between gap-2 wm-fs-xs">
                <span className="wm-text-secondary">{b.item}</span>
                <span className="wm-mono fw-semibold">{kes(b.amountKes)}</span>
              </div>
            ))}
            <div className="d-flex justify-content-between gap-2 wm-fs-sm fw-bold pt-2 mt-1 border-top">
              <span>Total first-month cover</span>
              <span className="wm-mono">{kes(lc.requestedKes)}</span>
            </div>
          </div>
        </div>

        <div>
          <div className="wm-fs-label wm-text-tertiary mb-2">Legitimacy factors</div>
          <div className="d-flex flex-column gap-2">
            {lc.factors.map((f) => (
              <div
                key={f.factor}
                className="wm-card--nested"
                style={{ borderLeft: `3px solid ${f.status === "verified" ? "var(--brand-success)" : f.status === "rejected" ? "var(--brand-danger)" : "var(--brand-warning)"}` }}
              >
                <div className="d-flex align-items-start justify-content-between gap-2">
                  <div>
                    <div className="fw-semibold wm-fs-sm">{f.factor}</div>
                    <div className="wm-fs-xs wm-text-secondary mt-1">{f.evidence}</div>
                  </div>
                  <span className={`wm-chip text-capitalize flex-shrink-0 ${STATUS_TONE[f.status] || "wm-chip--slate"}`}>{f.status}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {linkedApp && (
          <div className="wm-card--nested d-flex align-items-center justify-content-between gap-2 flex-wrap">
            <div>
              <div className="d-flex align-items-center gap-2 mb-1">
                <span className="wm-mono wm-fs-xs fw-bold wm-text-brand">{linkedApp.id}</span>
                <AppStatusChip state={linkedApp.state} />
              </div>
              <div className="wm-fs-xs wm-text-secondary">{linkedApp.jobTitle} · {linkedApp.country}</div>
            </div>
            <button type="button" className="wm-btn wm-btn--outline-primary wm-btn--xs" onClick={() => onOpenOverlay("app-detail", { id: linkedApp.id })}>
              Open Application
            </button>
          </div>
        )}

        <div className="wm-fs-xs wm-text-tertiary">
          A 2FA + 4-eyes gate applies because this action disburses money. Approving releases {kes(lc.requestedKes)} from the WORKMO first-month pool to {lc.employerName} / the member&apos;s landing costs, and advances the linked application to <strong>Approved</strong>.
        </div>

        {isPending && canVerify ? (
          <div className="wm-card--nested d-flex flex-column gap-2">
            <div className="wm-fs-label wm-text-tertiary">Decision gate</div>
            <div>
              <label className="wm-label" htmlFor="wm-cover-note">Reviewer note {isPending ? "(reason required to reject)" : ""}</label>
              <textarea
                id="wm-cover-note"
                className="wm-textarea"
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="e.g. Landlord confirmed tenancy by call; rent within Kisumu market band."
              />
            </div>
            <div className="row g-2">
              <div className="col-12 col-md-6">
                <label className="wm-label" htmlFor="wm-cover-cosigner">4-Eyes co-signer</label>
                <select id="wm-cover-cosigner" className="wm-form-select" value={coSigner} onChange={(e) => setCoSigner(e.target.value)}>
                  <option>Dr. Lilian Omolo (Finance Lead)</option>
                  <option>Mercy Jepchumba (Compliance Admin)</option>
                  <option>Zainab Rashid (SOS Ops Lead)</option>
                </select>
              </div>
              <div className="col-12 col-md-6">
                <label className="wm-label" htmlFor="wm-cover-pin">2FA PIN (required to approve) *</label>
                <input
                  id="wm-cover-pin"
                  type="password"
                  maxLength={6}
                  className="wm-input wm-input--pin"
                  value={pin}
                  onChange={(e) => setPin(e.target.value)}
                  placeholder="••••••"
                />
              </div>
            </div>
          </div>
        ) : (
          <div className="wm-callout wm-callout--info">
            <i className="bi bi-info-circle-fill wm-text-brand flex-shrink-0" />
            <span>
              {lc.status === "pending"
                ? "Your RBAC scope can view this request but cannot approve or reject first-month cover disbursements."
                : `${lc.status === "disbursed" ? "Disbursed" : "Rejected"}${lc.reviewedBy ? ` by ${lc.reviewedBy}` : ""}${lc.note ? ` — ${lc.note}` : ""}.`}
            </span>
          </div>
        )}
      </div>
    </WmModal>
  );
}
