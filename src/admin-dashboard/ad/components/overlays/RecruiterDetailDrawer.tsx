import { useAdminState } from "../../services/stateStore";
import { WmDrawer } from "../shared/OverlayPrimitives";
import { kes, fmtDate } from "../../utils/format";

interface RecruiterDetailDrawerProps {
  recruiterId: string;
  onClose: () => void;
}

export function RecruiterDetailDrawer({ recruiterId, onClose }: RecruiterDetailDrawerProps) {
  const { recruiters, can, addToast } = useAdminState();
  const r = recruiters.find((x) => x.id === recruiterId) || recruiters[0];
  if (!r) return null;

  return (
    <WmDrawer
      ariaLabel={`Recruiter ${r.name}`}
      onClose={onClose}
      header={
        <div>
          <div className="d-flex align-items-center gap-2 mb-1">
            <span className="wm-mono wm-fs-xs fw-bold wm-text-accent">{r.id}</span>
            <span className="wm-chip wm-chip--success">Active Recruiter</span>
          </div>
          <h3 className="wm-font-display fw-bold fs-6 m-0">{r.name}</h3>
          <div className="wm-fs-xs wm-text-secondary mt-1">{r.county} · {r.phone}</div>
        </div>
      }
      footer={
        <>
          {can("pay:commissions") && r.commissionsPayableKes > 0 ? (
            <button type="button" className="wm-btn wm-btn--success wm-btn--sm" onClick={() => { addToast("success", "Payout Queued (SIMULATED)", `${kes(r.commissionsPayableKes)} → ${r.accountNumber}`); onClose(); }}>
              Push Payout ({kes(r.commissionsPayableKes)})
            </button>
          ) : <span className="wm-fs-xs wm-text-tertiary">Settled</span>}
          <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={onClose}>Close</button>
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        <div className="row row-cols-2 g-2">
          <div className="col"><div className="wm-card--nested"><span className="wm-kv-label">Solid / Leads</span><span className="wm-kv-value wm-num">{r.solidCount} / {r.recruitsCount}</span></div></div>
          <div className="col"><div className="wm-card--nested"><span className="wm-kv-label">Payable</span><span className="wm-kv-value wm-mono wm-text-accent">{kes(r.commissionsPayableKes)}</span></div></div>
          <div className="col"><div className="wm-card--nested"><span className="wm-kv-label">Paid All-Time</span><span className="wm-kv-value wm-mono wm-text-success">{kes(r.commissionsPaidKes)}</span></div></div>
          <div className="col"><div className="wm-card--nested"><span className="wm-kv-label">Referrals</span><span className="wm-kv-value wm-num">{r.referralsActive} active</span></div></div>
        </div>
        <div className="wm-card--nested wm-kv-grid">
          <div><span className="wm-kv-label">Model</span><span className="wm-kv-value">{r.commissionModel === "per-head" ? "500 KES / head" : "Monthly recurring"}</span></div>
          <div><span className="wm-kv-label">Payout Rail</span><span className="wm-kv-value text-uppercase">{r.payoutMethod}</span></div>
          <div><span className="wm-kv-label">Destination (Locked)</span><span className="wm-kv-value wm-mono">{r.accountNumber}</span></div>
          <div><span className="wm-kv-label">Last Active</span><span className="wm-kv-value">{fmtDate(r.lastActive)}</span></div>
        </div>
      </div>
    </WmDrawer>
  );
}
