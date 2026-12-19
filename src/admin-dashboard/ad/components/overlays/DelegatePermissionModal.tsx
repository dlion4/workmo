import { useState } from "react";
import { useAdminState } from "../../services/stateStore";
import { teamRoster } from "../../data/mockData";
import { WmModal } from "../shared/OverlayPrimitives";

export function DelegatePermissionModal({ onClose }: { onClose: () => void }) {
  const { delegatePermission } = useAdminState();
  const [user, setUser] = useState(teamRoster[2]?.name || "");
  const [targetRole, setTargetRole] = useState("Verification & Local-Cover Admin");
  const [scopes, setScopes] = useState<string[]>(["verify-kyc", "approve-local-cover"]);
  const [reason, setReason] = useState("");
  const [pin, setPin] = useState("");

  const toggle = (k: string) => setScopes((s) => (s.includes(k) ? s.filter((x) => x !== k) : [...s, k]));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason.trim() || pin.length < 4) return;
    delegatePermission(user, targetRole, scopes, reason);
    onClose();
  };

  return (
    <WmModal
      title="Delegate RBAC Permissions"
      subtitle="Grant/revoke scoped authority (AD-11 Engine · 2FA required)"
      onClose={onClose}
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--outline" onClick={onClose}>Cancel</button>
          <button type="submit" form="wm-rbac-form" className="wm-btn wm-btn--teal">Apply Delegation</button>
        </>
      }
    >
      <form id="wm-rbac-form" onSubmit={submit} className="d-flex flex-column gap-3">
        <div>
          <label className="wm-label">Team Member</label>
          <select className="wm-form-select" value={user} onChange={(e) => setUser(e.target.value)}>
            {teamRoster.map((t) => <option key={t.id} value={t.name}>{t.name} — {t.role}</option>)}
          </select>
        </div>
        <div>
          <label className="wm-label">Scoped Role Label</label>
          <input className="wm-input" value={targetRole} onChange={(e) => setTargetRole(e.target.value)} />
        </div>
        <div className="wm-card--nested d-flex flex-column gap-2">
          {[
            ["post-jobs", "Post, edit & close jobs + employer feeds"],
            ["verify-kyc", "Verify applications, KYC & GAMCA medicals"],
            ["approve-local-cover", "Approve local first-month cover (≤ KES 50k)"],
            ["approve-loans", "Co-sign loan disbursements (4-eyes)"],
            ["dispatch-sos", "Dispatch SOS field agents & fund claims"],
            ["settle-commissions", "Batch settle recruiter commissions"],
            ["export-audit", "Export immutable HMAC audit trail"],
          ].map(([k, l]) => (
            <label key={k} className="d-flex align-items-center gap-2 wm-fs-xs" style={{ cursor: "pointer" }}>
              <input type="checkbox" className="form-check-input m-0" checked={scopes.includes(k)} onChange={() => toggle(k)} />
              <span>{l}</span>
            </label>
          ))}
        </div>
        <div>
          <label className="wm-label">Reason *</label>
          <textarea className="wm-textarea" rows={2} required value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Justification for audit log…" />
        </div>
        <div>
          <label className="wm-label">Super Admin 2FA PIN *</label>
          <input type="password" maxLength={6} required className="wm-input wm-input--pin" value={pin} onChange={(e) => setPin(e.target.value)} placeholder="••••••" />
        </div>
      </form>
    </WmModal>
  );
}
