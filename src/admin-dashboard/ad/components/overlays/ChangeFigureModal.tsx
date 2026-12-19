import { useState } from "react";
import { useAdminState } from "../../services/stateStore";
import { WmModal } from "../shared/OverlayPrimitives";
import { kes } from "../../utils/format";

interface ChangeFigureModalProps {
  initialLoanId?: string;
  initialMemberId?: string;
  onClose: () => void;
}

export function ChangeFigureModal({ initialLoanId, initialMemberId, onClose }: ChangeFigureModalProps) {
  const { loans, changeLoanFigure } = useAdminState();
  const defaultLoan = (initialLoanId && loans.find((l) => l.id === initialLoanId))
    || (initialMemberId && loans.find((l) => l.memberId === initialMemberId))
    || loans[0];

  const [loanId, setLoanId] = useState(defaultLoan?.id || "");
  const loan = loans.find((l) => l.id === loanId) || defaultLoan;
  const [principal, setPrincipal] = useState(loan?.principalKes || 150000);
  const [instalment, setInstalment] = useState(loan?.instalmentKes || 12500);
  const [reason, setReason] = useState("");
  const [pin, setPin] = useState("");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!loan || !reason.trim() || pin.length < 4) return;
    changeLoanFigure(loan.id, Number(principal), Number(instalment), reason);
    onClose();
  };

  return (
    <WmModal
      headTone="purple"
      title="Change Figure (Record Authority)"
      subtitle="Adjust loan principal, instalment, or balance · 2FA + immutable audit"
      onClose={onClose}
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--outline" onClick={onClose}>Cancel</button>
          <button type="submit" form="wm-fig-form" className="wm-btn wm-btn--purple">Commit Adjustment</button>
        </>
      }
    >
      <form id="wm-fig-form" onSubmit={submit} className="d-flex flex-column gap-3">
        <div>
          <label className="wm-label">Loan Account</label>
          <select
            className="wm-form-select wm-mono"
            value={loanId}
            onChange={(e) => {
              const id = e.target.value;
              setLoanId(id);
              const l = loans.find((x) => x.id === id);
              if (l) { setPrincipal(l.principalKes); setInstalment(l.instalmentKes); }
            }}
          >
            {loans.map((l) => <option key={l.id} value={l.id}>{l.id} — {l.memberName} ({kes(l.principalKes)})</option>)}
          </select>
        </div>
        {loan && (
          <div className="wm-card--nested wm-kv-grid">
            <div><span className="wm-kv-label">Current Principal</span><span className="wm-kv-value wm-mono">{kes(loan.principalKes)}</span></div>
            <div><span className="wm-kv-label">Current Balance</span><span className="wm-kv-value wm-mono">{kes(loan.balanceKes)}</span></div>
          </div>
        )}
        <div className="row g-2">
          <div className="col-6"><label className="wm-label">New Principal (KES)</label><input type="number" className="wm-input wm-mono" required value={principal} onChange={(e) => setPrincipal(Number(e.target.value))} /></div>
          <div className="col-6"><label className="wm-label">New Instalment (KES)</label><input type="number" className="wm-input wm-mono" required value={instalment} onChange={(e) => setInstalment(Number(e.target.value))} /></div>
        </div>
        <div>
          <label className="wm-label">Justification *</label>
          <textarea className="wm-textarea" rows={2} required value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Worker pre-paid medical & exam fees directly…" />
        </div>
        <div>
          <label className="wm-label">2FA PIN *</label>
          <input type="password" maxLength={6} required className="wm-input wm-input--pin" value={pin} onChange={(e) => setPin(e.target.value)} placeholder="••••••" />
        </div>
      </form>
    </WmModal>
  );
}
