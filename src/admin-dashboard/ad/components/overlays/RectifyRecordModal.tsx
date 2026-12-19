import { useState } from "react";
import { useAdminState } from "../../services/stateStore";
import { WmModal } from "../shared/OverlayPrimitives";

interface RectifyRecordModalProps {
  memberId: string;
  onClose: () => void;
}

export function RectifyRecordModal({ memberId, onClose }: RectifyRecordModalProps) {
  const { members, rectifyMemberField } = useAdminState();
  const m = members.find((x) => x.id === memberId) || members[0];
  const [field, setField] = useState<"name" | "nationalId" | "passportNo" | "walletBalanceKes" | "county">("nationalId");
  const [newVal, setNewVal] = useState("");
  const [reason, setReason] = useState("");
  const [pin, setPin] = useState("");

  if (!m) return null;

  const currentMap = {
    name: { label: "Full Legal Name", val: m.name },
    nationalId: { label: "National ID", val: m.nationalId },
    passportNo: { label: "Passport Number", val: m.passportNo || "Pending" },
    walletBalanceKes: { label: "Wallet Balance (KES)", val: String(m.walletBalanceKes) },
    county: { label: "Home County", val: m.county },
  };

  const cur = currentMap[field];

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newVal.trim() || !reason.trim() || pin.length < 4) return;
    const patch = field === "walletBalanceKes" ? { walletBalanceKes: Number(newVal) || 0 } : { [field]: newVal.trim() };
    rectifyMemberField(m.id, cur.label, cur.val, newVal.trim(), patch, reason);
    onClose();
  };

  return (
    <WmModal
      headTone="warning"
      title="Correct / Rectify Record"
      subtitle={`${m.name} (${m.id}) · Before/after stamped in audit trail`}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--outline" onClick={onClose}>Cancel</button>
          <button type="submit" form="wm-rectify-form" className="wm-btn wm-btn--warning">Commit Rectification</button>
        </>
      }
    >
      <form id="wm-rectify-form" onSubmit={submit} className="d-flex flex-column gap-3">
        <div>
          <label className="wm-label">Field to Rectify</label>
          <select className="wm-form-select" value={field} onChange={(e) => { setField(e.target.value as typeof field); setNewVal(""); }}>
            <option value="nationalId">National ID</option>
            <option value="passportNo">Passport Number</option>
            <option value="name">Full Legal Name</option>
            <option value="county">Home County</option>
            <option value="walletBalanceKes">Wallet Balance (KES)</option>
          </select>
        </div>
        <div className="wm-card--nested">
          <span className="wm-kv-label">Current Recorded Value</span>
          <span className="wm-kv-value wm-mono">{cur.val}</span>
        </div>
        <div>
          <label className="wm-label">Corrected Value *</label>
          <input
            type={field === "walletBalanceKes" ? "number" : "text"}
            className="wm-input wm-mono"
            required
            value={newVal}
            onChange={(e) => setNewVal(e.target.value)}
            placeholder={`Enter corrected ${cur.label.toLowerCase()}`}
          />
        </div>
        <div>
          <label className="wm-label">Reason &amp; Evidence Reference *</label>
          <textarea className="wm-textarea" rows={2} required value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Typo verified against original IPRS scan…" />
        </div>
        <div>
          <label className="wm-label">2FA PIN *</label>
          <input type="password" maxLength={6} required className="wm-input wm-input--pin" value={pin} onChange={(e) => setPin(e.target.value)} placeholder="••••••" />
        </div>
      </form>
    </WmModal>
  );
}
