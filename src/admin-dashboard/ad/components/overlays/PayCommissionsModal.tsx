import { useState } from "react";
import { useAdminState } from "../../services/stateStore";
import { WmModal } from "../shared/OverlayPrimitives";
import { SimulatedBadge } from "../shared/Badges";
import { kes } from "../../utils/format";

export function PayCommissionsModal({ onClose }: { onClose: () => void }) {
  const { recruiters, payRecruiterBatch } = useAdminState();
  const [channel, setChannel] = useState<"mpesa" | "bank">("mpesa");
  const [coSigner, setCoSigner] = useState("Dr. Lilian Omolo (Finance Lead)");
  const [pin, setPin] = useState("");
  const [busy, setBusy] = useState(false);

  const payable = recruiters.filter((r) => r.commissionsPayableKes > 0);
  const total = payable.reduce((s, r) => s + r.commissionsPayableKes, 0);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!payable.length || pin.length < 4) return;
    setBusy(true);
    setTimeout(() => {
      payRecruiterBatch(channel, coSigner);
      setBusy(false);
      onClose();
    }, 500);
  };

  return (
    <WmModal
      size="lg"
      title="Batch Settle Recruiter Commissions"
      subtitle="4-eyes disbursement to ground field agents"
      badge={<SimulatedBadge />}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--outline" onClick={onClose}>Cancel</button>
          <button type="submit" form="wm-pay-form" className="wm-btn wm-btn--success" disabled={busy || !payable.length}>
            {busy ? <span className="spinner-border spinner-border-sm" /> : <i className="bi bi-send-check" />}
            Disburse {kes(total)}
          </button>
        </>
      }
    >
      <form id="wm-pay-form" onSubmit={submit} className="d-flex flex-column gap-3">
        <div className="wm-callout wm-callout--success justify-content-between align-items-center">
          <span><strong>{payable.length}</strong> recruiters in batch</span>
          <strong className="wm-mono fs-6">{kes(total)}</strong>
        </div>
        <div className="wm-table-wrap" style={{ maxHeight: 200 }}>
          <table className="wm-table">
            <thead><tr><th>Recruiter</th><th>County</th><th className="text-end">Solid</th><th className="text-end">Payable</th></tr></thead>
            <tbody>
              {payable.map((r) => (
                <tr key={r.id}>
                  <td className="wm-fs-xs fw-medium">{r.name} <span className="wm-mono wm-text-tertiary">({r.id})</span></td>
                  <td className="wm-fs-xs wm-text-tertiary">{r.county}</td>
                  <td className="text-end wm-num wm-fs-xs">{r.solidCount}</td>
                  <td className="text-end wm-mono fw-bold wm-fs-xs">{kes(r.commissionsPayableKes)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="row g-2">
          <div className="col-6">
            <label className="wm-label">Rail</label>
            <select className="wm-form-select" value={channel} onChange={(e) => setChannel(e.target.value as "mpesa" | "bank")}>
              <option value="mpesa">M-Pesa B2C (Daraja)</option>
              <option value="bank">Bank EFT (KCB / Equity)</option>
            </select>
          </div>
          <div className="col-6">
            <label className="wm-label">Co-Signer</label>
            <select className="wm-form-select" value={coSigner} onChange={(e) => setCoSigner(e.target.value)}>
              <option>Dr. Lilian Omolo (Finance Lead)</option>
              <option>Davis Mwamburi (Super Admin)</option>
            </select>
          </div>
          <div className="col-12">
            <label className="wm-label">2FA Release PIN *</label>
            <input type="password" maxLength={6} required className="wm-input wm-input--pin" value={pin} onChange={(e) => setPin(e.target.value)} placeholder="••••••" />
          </div>
        </div>
      </form>
    </WmModal>
  );
}
