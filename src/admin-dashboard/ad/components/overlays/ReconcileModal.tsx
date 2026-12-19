import { useState } from "react";
import { useAdminState } from "../../services/stateStore";
import { WmModal } from "../shared/OverlayPrimitives";
import { SimulatedBadge } from "../shared/Badges";
import { kes } from "../../utils/format";

export function ReconcileModal({ alertId, onClose }: { alertId?: string; onClose: () => void }) {
  const { resolveAlert, addToast } = useAdminState();
  const [busy, setBusy] = useState(false);

  const retry = () => {
    setBusy(true);
    setTimeout(() => {
      if (alertId) resolveAlert(alertId, "M-Pesa B2C retry verified (SIMULATED).");
      addToast("success", "Retry Confirmed (SIMULATED)", "Ref QK938DF109 · Ledger synced.");
      setBusy(false);
      onClose();
    }, 500);
  };

  return (
    <WmModal
      size="sm"
      headTone="warning"
      title="Failed Disbursement Reconciliation"
      subtitle="Daraja API Err-504 · Batch #2026-02A"
      badge={<SimulatedBadge />}
      onClose={onClose}
      footer={<button type="button" className="wm-btn wm-btn--outline" onClick={onClose}>Close</button>}
    >
      <div className="d-flex flex-column gap-3">
        <div className="wm-card--nested wm-kv-grid">
          <div><span className="wm-kv-label">Amount</span><span className="wm-kv-value wm-mono">{kes(14500)}</span></div>
          <div><span className="wm-kv-label">Ref</span><span className="wm-kv-value wm-mono">WM-DISB-9921</span></div>
        </div>
        <button type="button" className="wm-btn wm-btn--success w-100" onClick={retry} disabled={busy}>
          {busy ? <span className="spinner-border spinner-border-sm" /> : <i className="bi bi-arrow-repeat" />}
          Re-Transmit M-Pesa B2C (SIMULATED)
        </button>
        <button
          type="button"
          className="wm-btn wm-btn--outline w-100"
          onClick={() => {
            if (alertId) resolveAlert(alertId, "Reversed to operating treasury.");
            addToast("info", "Reversal Posted", "KES 14,500 returned to operating pool.");
            onClose();
          }}
        >
          Post Ledger Reversal
        </button>
      </div>
    </WmModal>
  );
}
