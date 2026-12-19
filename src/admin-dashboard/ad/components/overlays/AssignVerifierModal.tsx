import { useState } from "react";
import { useAdminState } from "../../services/stateStore";
import { verifierRoster } from "../../data/ad4MockData";
import { WmModal } from "../shared/OverlayPrimitives";
import { displayVerifier } from "../../utils/verification";

interface AssignVerifierModalProps {
  appId: string;
  onClose: () => void;
}

export function AssignVerifierModal({ appId, onClose }: AssignVerifierModalProps) {
  const { applications, can, assignVerifier } = useAdminState();
  const app = applications.find((a) => a.id === appId) || applications[0];
  const [name, setName] = useState(app ? verifierRoster.find((v) => v.name === displayVerifier(app))?.name || verifierRoster[0].name : verifierRoster[0].name);
  const [note, setNote] = useState("");

  if (!app) return null;

  const canVerify = can("verify:applications");
  const current = displayVerifier(app);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canVerify) return;
    assignVerifier(app.id, name, note.trim() || `Verifier assigned from AD-4 backlog (${current} → ${name})`);
    onClose();
  };

  return (
    <WmModal
      size="sm"
      title="Assign Verifier"
      subtitle={`${app.id} · ${app.memberName}`}
      onClose={onClose}
      footer={
        canVerify ? (
          <>
            <button type="button" className="wm-btn wm-btn--outline" onClick={onClose}>Cancel</button>
            <button type="submit" form="wm-assign-form" className="wm-btn wm-btn--primary">
              <i className="bi bi-person-check" /> Assign Verifier
            </button>
          </>
        ) : (
          <button type="button" className="wm-btn wm-btn--outline" onClick={onClose}>Close</button>
        )
      }
    >
      <form id="wm-assign-form" onSubmit={submit} className="d-flex flex-column gap-3">
        <div className="wm-card--nested">
          <span className="wm-kv-label">Current verifier on record</span>
          <span className="wm-kv-value">{current}</span>
        </div>
        {canVerify ? (
          <>
            <div>
              <label className="wm-label" htmlFor="wm-assign-name">Assign to</label>
              <select id="wm-assign-name" className="wm-form-select" value={name} onChange={(e) => setName(e.target.value)}>
                {verifierRoster.map((v) => (
                  <option key={v.name} value={v.name}>
                    {v.name} — {v.role} ({v.activeCases} active cases, {v.online ? "online" : "offline"})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="wm-label" htmlFor="wm-assign-note">Assignment note</label>
              <textarea
                id="wm-assign-note"
                className="wm-textarea"
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="e.g. Rebalancing GIS backlog; Omari to confirm GAMCA medical."
              />
            </div>
          </>
        ) : (
          <div className="wm-callout wm-callout--warning">
            <i className="bi bi-shield-lock flex-shrink-0" />
            <span>Only verification and super-admin scopes can reassign verifiers.</span>
          </div>
        )}
      </form>
    </WmModal>
  );
}
