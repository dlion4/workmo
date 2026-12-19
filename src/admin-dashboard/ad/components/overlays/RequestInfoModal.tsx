import { useState } from "react";
import { useAdminState } from "../../services/stateStore";
import { WmModal } from "../shared/OverlayPrimitives";
import { AppStatusChip, SimulatedBadge } from "../shared/Badges";
import { buildChecklist } from "../../utils/verification";

interface RequestInfoModalProps {
  appId: string;
  onClose: () => void;
}

const PRESETS = [
  "Passport bio-data page is not legible — please re-upload.",
  "GAMCA medical certificate missing — upload the fit certificate.",
  "DCI police clearance is expired — submit a fresh certificate.",
  "Employer offer letter is unsigned — get it signed by the sponsor.",
  "Second referee could not be reached — provide an alternative.",
  "Sponsor commitment letter / bank guarantee is outstanding.",
];

export function RequestInfoModal({ appId, onClose }: RequestInfoModalProps) {
  const { applications, localCoverRequests, sponsorCases, can, verifyApplication, addToast } = useAdminState();
  const [reason, setReason] = useState("");

  const app = applications.find((a) => a.id === appId) || applications[0];
  if (!app) return null;

  const canVerify = can("verify:applications");

  const send = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canVerify) return;
    if (reason.trim().length < 6) {
      addToast("warning", "Information Request Reason Required", "Describe what the client must supply.");
      return;
    }
    verifyApplication(app.id, "info", {
      reason: reason.trim(),
      factors: buildChecklist(app, {
        localCover: localCoverRequests.find((l) => l.applicationId === app.id),
        sponsorCase: sponsorCases.find((s) => s.applicationId === app.id),
      }),
    });
    onClose();
  };

  return (
    <WmModal
      size="sm"
      title="Request Information"
      subtitle={`${app.id} · ${app.memberName}`}
      badge={<><AppStatusChip state={app.state} /><SimulatedBadge /></>}
      onClose={onClose}
      footer={
        canVerify ? (
          <>
            <button type="button" className="wm-btn wm-btn--outline" onClick={onClose}>Cancel</button>
            <button type="submit" form="wm-info-form" className="wm-btn wm-btn--warning">
              <i className="bi bi-question-circle" /> Send Request (SIMULATED)
            </button>
          </>
        ) : (
          <button type="button" className="wm-btn wm-btn--outline" onClick={onClose}>Close</button>
        )
      }
    >
      <form id="wm-info-form" onSubmit={send} className="d-flex flex-column gap-3">
        <div className="wm-callout wm-callout--info">
          <i className="bi bi-info-circle-fill wm-text-brand flex-shrink-0" />
          <span>
            The application stays in <strong>Verifying</strong> (a Submitted application moves to Verifying), is flagged for follow-up, and the client is notified in-app + SMS (SIMULATED).
          </span>
        </div>

        {canVerify ? (
          <>
            <div>
              <span className="wm-label">Quick reasons</span>
              <div className="d-flex flex-wrap gap-1">
                {PRESETS.map((p) => (
                  <button key={p} type="button" className="wm-btn wm-btn--soft wm-btn--xs" onClick={() => setReason(p)}>
                    {p.split(" — ")[0]}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="wm-label" htmlFor="wm-info-reason">Message to client *</label>
              <textarea
                id="wm-info-reason"
                className="wm-textarea"
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Describe the missing information or document…"
              />
            </div>
          </>
        ) : (
          <div className="wm-callout wm-callout--warning">
            <i className="bi bi-shield-lock flex-shrink-0" />
            <span>Your RBAC scope cannot request information on applications.</span>
          </div>
        )}
      </form>
    </WmModal>
  );
}
