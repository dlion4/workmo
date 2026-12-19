import { useState } from "react";
import { useAdminState } from "../../services/stateStore";
import { WmModal } from "../shared/OverlayPrimitives";
import { AppStatusChip, SimulatedBadge } from "../shared/Badges";
import { ProgressRing } from "../shared/ProgressRing";
import { kes, fmtDate } from "../../utils/format";

interface SponsorEndowmentModalProps {
  caseId: string;
  onClose: () => void;
  onOpenOverlay: (overlayKey: string, params?: Record<string, string>) => void;
}

const STATUS_TONE: Record<string, string> = {
  pending: "wm-chip--warning",
  approved: "wm-chip--success",
  rejected: "wm-chip--danger",
};

export function SponsorEndowmentModal({ caseId, onClose, onOpenOverlay }: SponsorEndowmentModalProps) {
  const { sponsorCases, applications, can, decideSponsorCase, addToast } = useAdminState();
  const [note, setNote] = useState("");
  const [pin, setPin] = useState("");
  const [coSigner, setCoSigner] = useState("Dr. Lilian Omolo (Finance Lead)");

  const sc = sponsorCases.find((c) => c.id === caseId) || sponsorCases[0];
  if (!sc) return null;

  const canVerify = can("verify:applications");
  const linkedApp = applications.find((a) => a.id === sc.applicationId);
  const isPending = sc.status === "pending";
  const isEndowment = sc.kind === "endowment";
  const crit = sc.endowmentCriteria || [];
  const met = crit.filter((c) => c.met === true).length;
  const failed = crit.some((c) => c.met === false);
  const pct = crit.length ? (met / crit.length) * 100 : 0;

  const approve = () => {
    if (pin.length < 4) {
      addToast("warning", "2FA PIN Required", "Enter at least 4 digits to co-sign the approval.");
      return;
    }
    decideSponsorCase(
      sc.id,
      "approved",
      note.trim() || (isEndowment ? "Endowment eligibility criteria verified; free placement approved" : "Sponsor legitimacy & commitment verified"),
      coSigner
    );
    onClose();
  };

  const reject = () => {
    if (note.trim().length < 6) {
      addToast("warning", "Rejection Reason Required", isEndowment ? "State which criteria failed." : "State why the sponsor could not be verified.");
      return;
    }
    decideSponsorCase(sc.id, "rejected", note.trim());
    onClose();
  };

  const label = isEndowment ? "Endowment" : "Sponsor";

  return (
    <WmModal
      size="lg"
      title={`${label} Review`}
      subtitle={`${sc.id} · ${sc.memberName} · ${sc.applicationId}`}
      badge={
        <>
          <span className={`wm-chip ${isEndowment ? "wm-chip--purple" : "wm-chip--secondary"}`}>{isEndowment ? "Endowment" : "Sponsored"}</span>
          <span className={`wm-chip text-capitalize ${STATUS_TONE[sc.status] || "wm-chip--slate"}`}>{sc.status}</span>
          <SimulatedBadge note="AD-4 S7" />
        </>
      }
      onClose={onClose}
      footer={
        isPending && canVerify ? (
          <>
            <button type="button" className="wm-btn wm-btn--outline-danger" onClick={reject}>
              <i className="bi bi-x-circle" /> Reject {label}
            </button>
            <button type="button" className="wm-btn wm-btn--success" onClick={approve}>
              <i className="bi bi-check2-circle" /> Approve {label}
            </button>
          </>
        ) : (
          <button type="button" className="wm-btn wm-btn--outline" onClick={onClose}>Close</button>
        )
      }
    >
      <div className="d-flex flex-column gap-3">
        <div className="wm-card--nested">
          <div className="wm-kv-grid">
            <div><span className="wm-kv-label">Member</span><span className="wm-kv-value">{sc.memberName} <span className="wm-mono wm-text-tertiary">({sc.memberId})</span></span></div>
            <div><span className="wm-kv-label">Submitted</span><span className="wm-kv-value">{fmtDate(sc.submittedAt)}</span></div>
            <div><span className="wm-kv-label">Contract type</span><span className="wm-kv-value text-capitalize">{isEndowment ? "Endowment (free placement)" : "Sponsored (third-party pays)"}</span></div>
            <div><span className="wm-kv-label">Assigned reviewer</span><span className="wm-kv-value">{sc.reviewedBy || "Unassigned"}</span></div>
          </div>
        </div>

        {isEndowment ? (
          <>
            <div className="row row-cols-2 row-cols-sm-3 g-2">
              <div className="col">
                <div className="wm-card--nested h-100">
                  <span className="wm-kv-label">Household income</span>
                  <span className="wm-kv-value wm-mono">{kes(sc.householdIncomeKes || 0)}/mo</span>
                </div>
              </div>
              <div className="col">
                <div className="wm-card--nested h-100">
                  <span className="wm-kv-label">Vulnerability score</span>
                  <span className="wm-kv-value wm-mono wm-text-purple">{sc.vulnerabilityScore ?? "—"}/100</span>
                </div>
              </div>
              <div className="col">
                <div className="wm-card--nested h-100">
                  <span className="wm-kv-label">Criteria met</span>
                  <div className="d-flex align-items-center gap-2">
                    <ProgressRing percentage={pct} size={38} strokeWidth={3.5} color={failed ? "var(--brand-danger)" : met === crit.length ? "var(--brand-success)" : "var(--brand-accent)"} />
                    <span className="wm-fs-xs wm-text-secondary">{met}/{crit.length}</span>
                  </div>
                </div>
              </div>
            </div>

            <div>
              <div className="wm-fs-label wm-text-tertiary mb-2">Endowment eligibility criteria</div>
              <div className="d-flex flex-column gap-2">
                {crit.map((c) => (
                  <div
                    key={c.criterion}
                    className="wm-card--nested"
                    style={{ borderLeft: `3px solid ${c.met === true ? "var(--brand-success)" : c.met === false ? "var(--brand-danger)" : "var(--brand-warning)"}` }}
                  >
                    <div className="d-flex align-items-start justify-content-between gap-2">
                      <div>
                        <div className="fw-semibold wm-fs-sm">{c.criterion}</div>
                        <div className="wm-fs-xs wm-text-secondary mt-1">{c.note}</div>
                      </div>
                      <span className={`wm-chip flex-shrink-0 ${c.met === true ? "wm-chip--success" : c.met === false ? "wm-chip--danger" : "wm-chip--warning"}`}>
                        {c.met === true ? "Met" : c.met === false ? "Not met" : "Pending"}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </>
        ) : (
          <div className="wm-card--nested">
            <div className="wm-fs-label wm-text-tertiary mb-2">Sponsor legitimacy &amp; commitment</div>
            <div className="wm-kv-grid">
              <div><span className="wm-kv-label">Sponsor</span><span className="wm-kv-value">{sc.sponsorName || "—"}</span></div>
              <div><span className="wm-kv-label">Type</span><span className="wm-kv-value">{sc.sponsorType || "Third-party"}</span></div>
              <div><span className="wm-kv-label">Registration / ID</span><span className="wm-kv-value wm-mono">{sc.sponsorRegNo || "Not on file"}</span></div>
              <div><span className="wm-kv-label">Commitment</span><span className="wm-kv-value wm-mono">{kes(sc.sponsorCommitmentKes || 0)}</span></div>
            </div>
            <div className="d-flex align-items-center gap-2 flex-wrap mt-3">
              <span className={`wm-chip ${sc.sponsorVerified ? "wm-chip--success" : "wm-chip--warning"}`}>
                <i className={`bi ${sc.sponsorVerified ? "bi-patch-check-fill" : "bi-hourglass-split"}`} />
                {sc.sponsorVerified ? "Sponsor verified" : "Verification pending"}
              </span>
              {sc.sponsorEvidence && <span className="wm-fs-xs wm-text-secondary"><i className="bi bi-paperclip me-1" />{sc.sponsorEvidence}</span>}
            </div>
            <div className="wm-fs-xs wm-text-tertiary mt-2">
              Checks: sponsor identity &amp; registration · commitment letter / bank guarantee · relationship to worker · source-of-funds attestation (AML).
            </div>
          </div>
        )}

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
          Approval requires 2FA + 4-eyes co-sign, is stamped into the immutable HMAC audit trail, and advances the linked application to <strong>Approved</strong>.
          {isEndowment ? " Endowment covers the placement free of repayment obligation." : " The sponsor commitment is recorded against the placement."}
        </div>

        {isPending && canVerify ? (
          <div className="wm-card--nested d-flex flex-column gap-2">
            <div className="wm-fs-label wm-text-tertiary">Decision gate</div>
            <div>
              <label className="wm-label" htmlFor="wm-case-note">Reviewer note (reason required to reject)</label>
              <textarea
                id="wm-case-note"
                className="wm-textarea"
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={isEndowment ? "e.g. Chief's letter & ward recommendation verified." : "e.g. Board resolution and bank guarantee sighted."}
              />
            </div>
            <div className="row g-2">
              <div className="col-12 col-md-6">
                <label className="wm-label" htmlFor="wm-case-cosigner">4-Eyes co-signer</label>
                <select id="wm-case-cosigner" className="wm-form-select" value={coSigner} onChange={(e) => setCoSigner(e.target.value)}>
                  <option>Dr. Lilian Omolo (Finance Lead)</option>
                  <option>Mercy Jepchumba (Compliance Admin)</option>
                  <option>Zainab Rashid (SOS Ops Lead)</option>
                </select>
              </div>
              <div className="col-12 col-md-6">
                <label className="wm-label" htmlFor="wm-case-pin">2FA PIN (required to approve) *</label>
                <input
                  id="wm-case-pin"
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
              {sc.status === "pending"
                ? "Your RBAC scope can view this case but cannot approve or reject sponsor / endowment placements."
                : `${sc.status === "approved" ? "Approved" : "Rejected"}${sc.reviewedBy ? ` by ${sc.reviewedBy}` : ""}${sc.note ? ` — ${sc.note}` : ""}.`}
            </span>
          </div>
        )}
      </div>
    </WmModal>
  );
}
