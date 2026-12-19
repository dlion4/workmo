import { useState } from "react";
import { useAdminState } from "../../services/stateStore";
import { WmModal } from "../shared/OverlayPrimitives";
import { SimulatedBadge } from "../shared/Badges";
import { ConfigGate, useGateValidation } from "../contracts/ConfigGate";
import { kes, fmtDate } from "../../utils/format";
import type { TreasuryRail, TreasuryMovementKind } from "../../data/ad8MockData";

/* ─── 1) TreasuryDecisionModal (?modal=treasury-decision&id=WM-TRX-...&decision=settle|reject) ─── */
interface TreasuryDecisionModalProps {
  movementId?: string;
  presetDecision?: "settle" | "reject";
  onClose: () => void;
}

export function TreasuryDecisionModal({ movementId, presetDecision, onClose }: TreasuryDecisionModalProps) {
  const { treasuryMovements, can, decideTreasuryMovement } = useAdminState();
  const validateGate = useGateValidation();
  const pending = treasuryMovements.filter((t) => t.status === "pending");
  const mv = treasuryMovements.find((t) => t.id === movementId) || pending[0] || treasuryMovements[0];
  const [decision, setDecision] = useState<"settle" | "reject">(presetDecision || "settle");
  const [gate, setGate] = useState({ pin: "", coSigner: "Dr. Lilian Omolo (Finance Lead)", reason: "" });

  if (!mv) return null;
  const canDecide = can("approve:loans");
  const isPending = mv.status === "pending";

  if (!canDecide || !isPending) {
    return (
      <WmModal size="sm" title="Settlement Decision" subtitle={mv.id} onClose={onClose} footer={<button type="button" className="wm-btn wm-btn--outline" onClick={onClose}>Close</button>}>
        <div className="wm-callout wm-callout--warning">
          <i className="bi bi-shield-lock flex-shrink-0" />
          <span>
            {!isPending
              ? `${mv.id} is already ${mv.status}. Only pending movements can be settled or rejected.`
              : "Settling or rejecting treasury movements requires approve:loans (Finance Admin / Super Admin). The controls are not rendered for your role."}
          </span>
        </div>
      </WmModal>
    );
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateGate(gate)) return;
    decideTreasuryMovement(mv.id, decision, gate.coSigner, gate.reason);
    onClose();
  };

  return (
    <WmModal
      size="lg"
      headTone={decision === "reject" ? "danger" : "default"}
      title="Settle or Reject Treasury Movement"
      subtitle={`${mv.id} · ${mv.memberName} · ${mv.kind}`}
      badge={<SimulatedBadge note="AD-8 S3" />}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--outline" onClick={onClose}>Cancel</button>
          <button type="submit" form="wm-treasury-decision" className={`wm-btn ${decision === "settle" ? "wm-btn--success" : "wm-btn--danger"}`}>
            <i className="bi bi-shield-lock-fill" /> {decision === "settle" ? `Co-Sign & Settle ${kes(mv.amountKes)}` : "Confirm Rejection"}
          </button>
        </>
      }
    >
      <form id="wm-treasury-decision" onSubmit={submit} className="d-flex flex-column gap-3">
        <div className="wm-card--nested wm-kv-grid">
          <div><span className="wm-kv-label">Counterparty</span><span className="wm-kv-value">{mv.counterparty}</span></div>
          <div><span className="wm-kv-label">Rail · Fee</span><span className="wm-kv-value text-uppercase">{mv.rail} · {kes(mv.feeKes)}</span></div>
          <div><span className="wm-kv-label">Amount</span><span className="wm-kv-value wm-mono wm-text-brand">{kes(mv.amountKes)}</span></div>
          <div><span className="wm-kv-label">Requested</span><span className="wm-kv-value">{fmtDate(mv.createdAt)}</span></div>
        </div>

        <div className="wm-editor-grid">
          <button type="button" className={`wm-option-card ${decision === "settle" ? "wm-option-card--selected-success" : ""}`} onClick={() => setDecision("settle")} aria-pressed={decision === "settle"}>
            <strong className="wm-fs-sm"><i className="bi bi-check-circle me-2" />Settle on rail (SIMULATED)</strong>
            <div className="wm-fs-xs wm-text-tertiary mt-1">Posts a double-entry ledger line and moves the float on {mv.rail.toUpperCase()}.</div>
          </button>
          <button type="button" className={`wm-option-card ${decision === "reject" ? "wm-option-card--selected" : ""}`} onClick={() => setDecision("reject")} aria-pressed={decision === "reject"}>
            <strong className="wm-fs-sm"><i className="bi bi-x-circle me-2" />Reject movement</strong>
            <div className="wm-fs-xs wm-text-tertiary mt-1">No ledger entry. The reason is written to the audit trail and the member is notified (SIMULATED).</div>
          </button>
        </div>

        {mv.amountKes >= 50000 && (
          <div className="wm-callout wm-callout--danger">
            <i className="bi bi-people-fill flex-shrink-0" />
            <span>At or above KES 50,000 the 4-eyes co-sign is mandatory and recorded against this movement.</span>
          </div>
        )}

        <ConfigGate value={gate} onChange={setGate} reasonLabel={decision === "settle" ? "Settlement justification *" : "Rejection reason (shared with member) *"} />
      </form>
    </WmModal>
  );
}

/* ─── 2) NewTreasuryMovementModal (?modal=treasury-new&kind=deposit|withdrawal|transfer) ─── */
interface NewTreasuryMovementModalProps {
  initialKind?: TreasuryMovementKind;
  onClose: () => void;
}

export function NewTreasuryMovementModal({ initialKind, onClose }: NewTreasuryMovementModalProps) {
  const { members, can, createTreasuryMovement } = useAdminState();
  const validateGate = useGateValidation();
  const [kind, setKind] = useState<TreasuryMovementKind>(initialKind || "deposit");
  const [memberId, setMemberId] = useState(members[0]?.id || "");
  const [rail, setRail] = useState<TreasuryRail>("mpesa");
  const [amountKes, setAmountKes] = useState(10000);
  const [counterparty, setCounterparty] = useState("");
  const [gate, setGate] = useState({ pin: "", coSigner: "Dr. Lilian Omolo (Finance Lead)", reason: "" });
  const canCreate = can("approve:loans");

  if (!canCreate) {
    return (
      <WmModal size="sm" title="New Treasury Movement" onClose={onClose} footer={<button type="button" className="wm-btn wm-btn--outline" onClick={onClose}>Close</button>}>
        <div className="wm-callout wm-callout--warning">
          <i className="bi bi-shield-lock flex-shrink-0" />
          <span>Creating treasury movements requires approve:loans (Finance Admin / Super Admin scope).</span>
        </div>
      </WmModal>
    );
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateGate(gate)) return;
    if (!(Number(amountKes) > 0)) return;
    createTreasuryMovement(
      { kind, memberId, rail, amountKes: Number(amountKes), counterparty: counterparty.trim() || `${rail.toUpperCase()} · ${kind}` },
      gate.reason
    );
    onClose();
  };

  return (
    <WmModal
      size="lg"
      title="New Treasury Movement"
      subtitle="Queues a deposit, withdrawal or transfer for the settlement queue (SIMULATED rail)"
      badge={<SimulatedBadge note="AD-8 S3" />}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--outline" onClick={onClose}>Cancel</button>
          <button type="submit" form="wm-new-treasury" className="wm-btn wm-btn--primary">
            <i className="bi bi-plus-circle" /> Queue Movement
          </button>
        </>
      }
    >
      <form id="wm-new-treasury" onSubmit={submit} className="d-flex flex-column gap-3">
        <div className="row row-cols-3 g-2">
          {(["deposit", "withdrawal", "transfer"] as const).map((k) => (
            <div className="col" key={k}>
              <button type="button" className={`wm-option-card text-center ${kind === k ? "wm-option-card--selected" : ""}`} onClick={() => setKind(k)} aria-pressed={kind === k}>
                <strong className="wm-fs-xs text-capitalize">{k}</strong>
              </button>
            </div>
          ))}
        </div>
        <div className="wm-editor-grid">
          <div>
            <label className="wm-label" htmlFor="wm-trx-member">Member wallet</label>
            <select id="wm-trx-member" className="wm-form-select" value={memberId} onChange={(e) => setMemberId(e.target.value)}>
              {members.map((m) => <option key={m.id} value={m.id}>{m.name} ({m.id})</option>)}
            </select>
          </div>
          <div>
            <label className="wm-label" htmlFor="wm-trx-rail">Rail</label>
            <select id="wm-trx-rail" className="wm-form-select" value={rail} onChange={(e) => setRail(e.target.value as TreasuryRail)}>
              <option value="mpesa">M-Pesa (Paybill 522522)</option>
              <option value="bank">Bank EFT / RTGS</option>
              <option value="virtual">Virtual Custody</option>
              <option value="internal">Internal ledger transfer</option>
            </select>
          </div>
          <div>
            <label className="wm-label" htmlFor="wm-trx-amt">Amount (KES)</label>
            <input id="wm-trx-amt" type="number" min={100} className="wm-input wm-mono" value={amountKes} onChange={(e) => setAmountKes(Number(e.target.value))} />
          </div>
          <div>
            <label className="wm-label" htmlFor="wm-trx-cp">Counterparty / account</label>
            <input id="wm-trx-cp" className="wm-input" value={counterparty} onChange={(e) => setCounterparty(e.target.value)} placeholder="e.g. M-Pesa 0701 654 321" />
          </div>
        </div>
        <ConfigGate value={gate} onChange={setGate} reasonLabel="Movement justification *" />
      </form>
    </WmModal>
  );
}

/* ─── 3) FloatFloorModal (?modal=float-floor&id=FLT-...) ─── */
interface FloatFloorModalProps {
  floatId: string;
  onClose: () => void;
}

export function FloatFloorModal({ floatId, onClose }: FloatFloorModalProps) {
  const { floatLines, can, adjustFloatFloor } = useAdminState();
  const validateGate = useGateValidation();
  const line = floatLines.find((f) => f.id === floatId) || floatLines[0];
  const [floor, setFloor] = useState(line?.floorKes || 0);
  const [gate, setGate] = useState({ pin: "", coSigner: "Dr. Lilian Omolo (Finance Lead)", reason: "" });
  if (!line) return null;
  const canEdit = can("approve:loans");

  if (!canEdit) {
    return (
      <WmModal size="sm" title="Float Floor" subtitle={line.label} onClose={onClose} footer={<button type="button" className="wm-btn wm-btn--outline" onClick={onClose}>Close</button>}>
        <div className="wm-callout wm-callout--warning">
          <i className="bi bi-shield-lock flex-shrink-0" />
          <span>Changing a float floor is a cap change and requires approve:loans with 4-eyes co-sign.</span>
        </div>
      </WmModal>
    );
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateGate(gate)) return;
    adjustFloatFloor(line.id, Math.max(0, Number(floor) || 0), gate.coSigner, gate.reason);
    onClose();
  };

  return (
    <WmModal
      size="md"
      headTone="warning"
      title="Adjust Liquidity Floor"
      subtitle={line.label}
      badge={<SimulatedBadge note="Cap Change · 4-Eyes" />}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--outline" onClick={onClose}>Cancel</button>
          <button type="submit" form="wm-float-floor" className="wm-btn wm-btn--warning">
            <i className="bi bi-shield-lock-fill" /> Co-Sign Floor Change
          </button>
        </>
      }
    >
      <form id="wm-float-floor" onSubmit={submit} className="d-flex flex-column gap-3">
        <div className="wm-card--nested wm-kv-grid">
          <div><span className="wm-kv-label">Available</span><span className="wm-kv-value wm-mono">{kes(line.availableKes)}</span></div>
          <div><span className="wm-kv-label">Committed</span><span className="wm-kv-value wm-mono">{kes(line.committedKes)}</span></div>
          <div><span className="wm-kv-label">Current floor</span><span className="wm-kv-value wm-mono">{kes(line.floorKes)}</span></div>
          <div><span className="wm-kv-label">Headroom now</span><span className="wm-kv-value wm-mono">{kes(line.availableKes - line.committedKes - line.floorKes)}</span></div>
        </div>
        <div>
          <label className="wm-label" htmlFor="wm-float-new">New floor (KES)</label>
          <input id="wm-float-new" type="number" min={0} className="wm-input wm-mono" value={floor} onChange={(e) => setFloor(Number(e.target.value))} />
        </div>
        <ConfigGate value={gate} onChange={setGate} reasonLabel="Reason for changing the floor (cap change) *" />
      </form>
    </WmModal>
  );
}
