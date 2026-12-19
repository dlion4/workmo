import { useState } from "react";
import { useAdminState } from "../../services/stateStore";
import { WmModal } from "../shared/OverlayPrimitives";
import { fmtDate } from "../../utils/format";

interface ChangeRequestModalProps {
  requestId: string;
  onClose: () => void;
}

export function ChangeRequestModal({ requestId, onClose }: ChangeRequestModalProps) {
  const { changeRequests, decideChangeRequest } = useAdminState();
  const cr = changeRequests.find((c) => c.id === requestId) || changeRequests[0];
  const [note, setNote] = useState(cr?.reviewNote || "");
  const [pin, setPin] = useState("");

  if (!cr) return null;
  const isPending = cr.status === "pending";

  const act = (decision: "approved" | "rejected") => {
    if (decision === "approved" && pin.length < 4) return;
    decideChangeRequest(cr.id, decision, note || `${decision} by admin`);
    onClose();
  };

  return (
    <WmModal
      title={`Change Request — ${cr.id}`}
      subtitle={`${cr.memberName} (${cr.memberId}) · Submitted from ${cr.sourcePage}`}
      badge={<span className={`wm-chip ${cr.status === "pending" ? "wm-chip--warning" : cr.status === "approved" ? "wm-chip--success" : "wm-chip--danger"}`}>{cr.status}</span>}
      onClose={onClose}
      footer={
        isPending ? (
          <>
            <button type="button" className="wm-btn wm-btn--outline-danger" onClick={() => act("rejected")}>Reject</button>
            <button type="button" className="wm-btn wm-btn--success" onClick={() => act("approved")}>
              <i className="bi bi-check2-circle" /> Approve &amp; Activate
            </button>
          </>
        ) : (
          <button type="button" className="wm-btn wm-btn--outline" onClick={onClose}>Close</button>
        )
      }
    >
      <div className="d-flex flex-column gap-3">
        <div className="wm-card--nested">
          <div className="wm-kv-label mb-1">{cr.fieldLabel}</div>
          <div className="wm-diff">
            <span className="wm-diff-before">− Active: {cr.oldValue}</span>
            <span className="wm-diff-after">+ Requested: {cr.newValue}</span>
          </div>
          <div className="wm-fs-xs wm-text-tertiary mt-2">Submitted {fmtDate(cr.submittedAt)}</div>
        </div>
        <div className={`wm-callout ${cr.otpVerified ? "wm-callout--success" : "wm-callout--danger"}`}>
          <i className={`bi ${cr.otpVerified ? "bi-shield-check" : "bi-exclamation-triangle-fill"}`} />
          {cr.otpVerified ? "Worker completed SMS OTP verification on the existing number." : "OTP NOT verified. High risk of silent payout redirect — confirm via callback before approving."}
        </div>
        <div>
          <span className="wm-kv-label">
            {/* eslint-disable-next-line react/no-unescaped-entities -- zip original text */}
            Worker's Stated Reason
          </span>
          <p className="wm-fs-sm wm-text-secondary m-0">{cr.reason}</p>
        </div>
        <div>
          <label className="wm-label">Reviewer Note</label>
          <textarea className="wm-textarea" rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Callback check, ID verification note…" readOnly={!isPending} />
        </div>
        {isPending && (
          <div>
            <label className="wm-label">2FA PIN (required to approve)</label>
            <input type="password" maxLength={6} className="wm-input wm-input--pin" value={pin} onChange={(e) => setPin(e.target.value)} placeholder="••••••" />
          </div>
        )}
      </div>
    </WmModal>
  );
}
