import { useState } from "react";
import { useAdminState } from "../../services/stateStore";
import { WmModal } from "../shared/OverlayPrimitives";

interface ConfirmActionModalProps {
  kind: string;
  entityId: string;
  onClose: () => void;
}

export function ConfirmActionModal({ kind, entityId, onClose }: ConfirmActionModalProps) {
  const { members, jobs, updateMemberStatus, removeClient, setJobStatus, removeJob } = useAdminState();
  const [reason, setReason] = useState("");
  const [pin, setPin] = useState("");
  const [coSigner, setCoSigner] = useState("Dr. Lilian Omolo (Finance Lead)");

  const member = members.find((m) => m.id === entityId);
  const job = jobs.find((j) => j.id === entityId);

  const meta: Record<string, { title: string; desc: string; tone: "danger" | "warning" | "default"; btn: string; btnCls: string; need2fa: boolean; need4eyes?: boolean }> = {
    "member-locked": { title: "Lock Client Login", desc: `Immediately blocks authentication for ${member?.name || entityId}. Wallet balance remains intact.`, tone: "danger", btn: "Lock Login", btnCls: "wm-btn--danger", need2fa: true },
    "member-frozen": { title: "Freeze Wallet & Applications", desc: `Halts all wallet debits and active applications for ${member?.name || entityId}.`, tone: "warning", btn: "Freeze Account", btnCls: "wm-btn--warning", need2fa: true },
    "member-active": { title: "Reinstate Client Account", desc: `Restores normal login and wallet access for ${member?.name || entityId}.`, tone: "default", btn: "Reinstate", btnCls: "wm-btn--success", need2fa: false },
    "member-completed": { title: "Mark Client Completed", desc: `Marks ${member?.name || entityId}'s placement journey as completed.`, tone: "default", btn: "Mark Complete", btnCls: "wm-btn--primary", need2fa: false },
    "member-loan-free": { title: "Mark Client Loan-Free (4-Eyes)", desc: `Clears remaining loan obligations for ${member?.name || entityId} and issues clearance status. Requires 2FA + co-sign.`, tone: "warning", btn: "Co-Sign & Mark Loan-Free", btnCls: "wm-btn--success", need2fa: true, need4eyes: true },
    "member-remove": { title: "Remove Client Record", desc: `Permanently archives ${member?.name || entityId} from the active directory. Audit record is retained for 7 years (DPA 2019).`, tone: "danger", btn: "Confirm Remove", btnCls: "wm-btn--danger", need2fa: true },
    "job-close": { title: "Close Job Listing", desc: `Stops new applications for "${job?.title || entityId}" and removes it from the featured queue.`, tone: "warning", btn: "Close Job", btnCls: "wm-btn--warning", need2fa: false },
    "job-remove": { title: "Remove Job Listing", desc: `Permanently deletes "${job?.title || entityId}" (${entityId}) from the board.`, tone: "danger", btn: "Remove Job", btnCls: "wm-btn--danger", need2fa: true },
  };

  const cfg = meta[kind] || { title: "Confirm Action", desc: `Execute ${kind} on ${entityId}.`, tone: "default" as const, btn: "Confirm", btnCls: "wm-btn--primary", need2fa: false };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason.trim()) return;
    if (cfg.need2fa && pin.length < 4) return;

    if (kind === "member-locked") updateMemberStatus(entityId, "locked", reason);
    else if (kind === "member-frozen") updateMemberStatus(entityId, "frozen", reason);
    else if (kind === "member-active") updateMemberStatus(entityId, "active", reason);
    else if (kind === "member-completed") updateMemberStatus(entityId, "completed", reason);
    else if (kind === "member-loan-free") updateMemberStatus(entityId, "loan-free", reason, coSigner);
    else if (kind === "member-remove") removeClient(entityId, reason);
    else if (kind === "job-close") setJobStatus(entityId, "closed", reason);
    else if (kind === "job-remove") removeJob(entityId, reason);
    onClose();
  };

  return (
    <WmModal
      size="sm"
      headTone={cfg.tone}
      title={cfg.title}
      subtitle={`Entity: ${entityId}`}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--outline" onClick={onClose}>Cancel</button>
          <button type="submit" form="wm-confirm-form" className={`wm-btn ${cfg.btnCls}`}>{cfg.btn}</button>
        </>
      }
    >
      <form id="wm-confirm-form" onSubmit={submit} className="d-flex flex-column gap-3">
        <p className="wm-fs-sm wm-text-secondary m-0">{cfg.desc}</p>
        <div>
          <label className="wm-label">Audit Reason *</label>
          <textarea className="wm-textarea" rows={3} required value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Mandatory justification recorded in immutable HMAC log…" />
        </div>
        {cfg.need4eyes && (
          <div>
            <label className="wm-label">4-Eyes Co-Signer</label>
            <select className="wm-form-select" value={coSigner} onChange={(e) => setCoSigner(e.target.value)}>
              <option>Dr. Lilian Omolo (Finance Lead)</option>
              <option>Mercy Jepchumba (Compliance)</option>
              <option>Zainab Rashid (Ops Lead)</option>
            </select>
          </div>
        )}
        {cfg.need2fa && (
          <div>
            <label className="wm-label">2FA Authorization PIN (4–6 digits) *</label>
            <input type="password" maxLength={6} required className="wm-input wm-input--pin" value={pin} onChange={(e) => setPin(e.target.value)} placeholder="••••••" />
          </div>
        )}
      </form>
    </WmModal>
  );
}
