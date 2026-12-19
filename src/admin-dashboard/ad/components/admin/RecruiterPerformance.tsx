import { useAdminState } from "../../services/stateStore";
import { kes, relativeTime } from "../../utils/format";

interface RecruiterPerformanceProps {
  onOpenOverlay: (overlayKey: string, params?: Record<string, string>) => void;
  onNavigate: (path: string) => void;
}

export function RecruiterPerformance({ onOpenOverlay, onNavigate }: RecruiterPerformanceProps) {
  const { recruiters, can } = useAdminState();
  const totalPayable = recruiters.reduce((s, r) => s + r.commissionsPayableKes, 0);
  const top = [...recruiters].sort((a, b) => b.solidCount - a.solidCount).slice(0, 6);

  return (
    <section className="wm-card mb-4 wm-reveal">
      <div className="wm-section-head">
        <div>
          <h2 className="wm-section-title">
            <span className="wm-section-tag">S6</span>
            Recruiter Performance &amp; Commissions
            <span className="wm-chip wm-chip--accent">{recruiters.length} active</span>
          </h2>
          <p className="wm-section-sub">500 KES per solid placement or monthly recurring · +50 KES/active referral.</p>
        </div>
        <div className="d-flex align-items-center gap-2 flex-wrap">
          {can("pay:commissions") && totalPayable > 0 && (
            <button type="button" className="wm-btn wm-btn--success wm-btn--sm" onClick={() => onOpenOverlay("pay-commissions")}>
              <i className="bi bi-wallet2" /> Settle Batch ({kes(totalPayable)})
            </button>
          )}
          <button type="button" className="wm-link-btn" onClick={() => onNavigate("/admin/recruiters")}>
            Open AD-10 <i className="bi bi-arrow-right" />
          </button>
        </div>
      </div>

      <div className="wm-table-wrap wm-table-wrap--stack">
        <table className="wm-table wm-table--stack">
          <thead>
            <tr>
              <th>Recruiter / County</th>
              <th>Model</th>
              <th>Solid / Leads</th>
              <th>Payable</th>
              <th>Paid All-Time</th>
              <th>Referrals</th>
              <th className="text-end">Action</th>
            </tr>
          </thead>
          <tbody>
            {top.map((r) => {
              const rate = Math.round((r.solidCount / r.recruitsCount) * 100);
              return (
                <tr key={r.id} className="wm-row-clickable" onClick={() => onOpenOverlay("recruiter-detail", { id: r.id })}>
                  <td className="wm-td-head" data-label="Recruiter">
                    <div>
                      <div className="fw-semibold wm-fs-sm">{r.name}</div>
                      <div className="wm-fs-xs wm-text-tertiary">
                        <span className="wm-mono">{r.id}</span> · {r.county}
                      </div>
                    </div>
                  </td>
                  <td data-label="Model">
                    <span className={`wm-chip wm-chip--sq ${r.commissionModel === "per-head" ? "wm-chip--primary" : "wm-chip--purple"}`}>
                      {r.commissionModel === "per-head" ? "500 KES/Head" : "Recurring"}
                    </span>
                  </td>
                  <td data-label="Solid / Leads">
                    <span className="wm-num fw-bold">{r.solidCount}</span>
                    <span className="wm-text-tertiary"> / {r.recruitsCount}</span>{" "}
                    <span className="wm-chip wm-chip--success">{rate}%</span>
                  </td>
                  <td data-label="Payable">
                    <span className={`wm-mono fw-bold wm-fs-xs ${r.commissionsPayableKes > 0 ? "wm-text-accent" : "wm-text-muted"}`}>
                      {kes(r.commissionsPayableKes)}
                    </span>
                  </td>
                  <td data-label="Paid">
                    <div>
                      <div className="wm-mono fw-semibold wm-fs-xs">{kes(r.commissionsPaidKes)}</div>
                      <div className="wm-fs-xs wm-text-tertiary">{relativeTime(r.lastActive)}</div>
                    </div>
                  </td>
                  <td data-label="Referrals">
                    <span className="wm-num fw-medium wm-fs-xs">{r.referralsActive} active</span>
                  </td>
                  <td className="text-end" data-label="Action" onClick={(e) => e.stopPropagation()}>
                    <button type="button" className="wm-btn wm-btn--soft wm-btn--xs" onClick={() => onOpenOverlay("recruiter-detail", { id: r.id })}>
                      Inspect <i className="bi bi-arrow-right" />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
