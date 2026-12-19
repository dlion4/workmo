import { useState } from "react";
import { useAdminState } from "../../services/stateStore";
import { WmModal } from "../shared/OverlayPrimitives";
import { SimulatedBadge } from "../shared/Badges";
import { kes } from "../../utils/format";

interface ApproveLoanModalProps {
  initialLoanId?: string;
  onClose: () => void;
}

export function ApproveLoanModal({ initialLoanId, onClose }: ApproveLoanModalProps) {
  const { loans, approveLoan } = useAdminState();
  const [loanId, setLoanId] = useState(initialLoanId || loans[0]?.id || "");
  const [channel, setChannel] = useState<"mpesa" | "bank" | "virtual">("mpesa");
  const [coSigner, setCoSigner] = useState("Dr. Lilian Omolo (Finance Lead)");
  const [pin, setPin] = useState("");
  const [busy, setBusy] = useState(false);

  const loan = loans.find((l) => l.id === loanId) || loans[0];

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!loan || pin.length < 4) return;
    setBusy(true);
    setTimeout(() => {
      approveLoan(loan.id, channel, coSigner);
      setBusy(false);
      onClose();
    }, 450);
  };

  return (
    <WmModal
      title="Approve & Disburse Loan (4-Eyes)"
      subtitle="2FA + co-sign enforced on disbursements above KES 50,000"
      badge={<SimulatedBadge />}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--outline" onClick={onClose}>Cancel</button>
          <button type="submit" form="wm-loan-form" className="wm-btn wm-btn--success" disabled={busy}>
            {busy ? <span className="spinner-border spinner-border-sm" /> : <i className="bi bi-check2-circle" />}
            Co-Sign &amp; Release
          </button>
        </>
      }
    >
      <form id="wm-loan-form" onSubmit={submit} className="d-flex flex-column gap-3">
        <div>
          <label className="wm-label">Loan Account</label>
          <select className="wm-form-select wm-mono" value={loanId} onChange={(e) => setLoanId(e.target.value)}>
            {loans.map((l) => <option key={l.id} value={l.id}>{l.id} — {l.memberName} ({kes(l.principalKes)}) [{l.status}]</option>)}
          </select>
        </div>
        {loan && (
          <div className="wm-card--nested wm-kv-grid">
            <div><span className="wm-kv-label">Principal</span><span className="wm-kv-value wm-mono wm-text-success">{kes(loan.principalKes)}</span></div>
            <div><span className="wm-kv-label">Model / Term</span><span className="wm-kv-value text-uppercase">{loan.model} · {loan.termMonths}m</span></div>
          </div>
        )}
        <div>
          <label className="wm-label">Disbursement Rail</label>
          <div className="row row-cols-3 g-2">
            {([["mpesa", "M-Pesa B2C", "bi-phone"], ["bank", "Bank EFT", "bi-bank"], ["virtual", "Virtual Acct", "bi-wallet2"]] as const).map(([k, l, ic]) => (
              <div className="col" key={k}>
                <button type="button" className={`wm-option-card text-center ${channel === k ? "wm-option-card--selected-success" : ""}`} onClick={() => setChannel(k)}>
                  <i className={`bi ${ic} d-block fs-5 mb-1`} />
                  <strong className="wm-fs-xs">{l}</strong>
                </button>
              </div>
            ))}
          </div>
        </div>
        <div className="row g-2">
          <div className="col-6">
            <label className="wm-label">Co-Signer</label>
            <select className="wm-form-select" value={coSigner} onChange={(e) => setCoSigner(e.target.value)}>
              <option>Dr. Lilian Omolo (Finance Lead)</option>
              <option>Davis Mwamburi (Super Admin)</option>
            </select>
          </div>
          <div className="col-6">
            <label className="wm-label">2FA PIN *</label>
            <input type="password" maxLength={6} required className="wm-input wm-input--pin" value={pin} onChange={(e) => setPin(e.target.value)} placeholder="••••••" />
          </div>
        </div>
      </form>
    </WmModal>
  );
}
