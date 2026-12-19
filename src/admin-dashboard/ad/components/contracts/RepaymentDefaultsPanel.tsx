import { useAdminState } from "../../services/stateStore";
import { kes, contractInkVar } from "../../utils/format";

interface RepaymentDefaultsPanelProps {
  onOpenOverlay: (overlayKey: string, params?: Record<string, string>) => void;
}

const MODEL_LABEL: Record<string, string> = {
  fixed: "Fixed reducing balance",
  payg: "Pay-as-you-go (% of salary)",
  lump: "Lump-sum / no facility",
};

export function RepaymentDefaultsPanel({ onOpenOverlay }: RepaymentDefaultsPanelProps) {
  const { contractProducts, can } = useAdminState();
  const canManage = can("manage:contracts");

  return (
    <section className="wm-card mb-4 wm-reveal" aria-label="Repayment defaults">
      <div className="wm-section-head">
        <div>
          <h2 className="wm-section-title">
            <span className="wm-section-tag">S5</span>
            Repayment Defaults per Contract
          </h2>
          <p className="wm-section-sub">
            Default model, term range, facility charge, instalment cap, and processing fee applied to new applications (A-1 → J-5).
          </p>
        </div>
      </div>

      <div className="row row-cols-1 row-cols-md-2 row-cols-xl-3 row-cols-xxl-4 g-3">
        {contractProducts.map((c) => {
          const cap = Math.min(100, c.instalmentCapPct * 3);
          return (
            <div className="col" key={c.id}>
              <div className="wm-repay-card">
                <div>
                  <div className="d-flex align-items-center justify-content-between gap-2 mb-2">
                    <span className="fw-bold wm-fs-sm d-flex align-items-center gap-2">
                      <span className="wm-chip wm-chip--sq" style={{ color: contractInkVar(c.id) }}>
                        <i className={`bi ${c.icon}`} /> {c.shortLabel}
                      </span>
                    </span>
                    <span className="wm-chip wm-chip--slate text-uppercase">{c.defaultModel}</span>
                  </div>

                  <div className="wm-kv-grid mb-2">
                    <div>
                      <span className="wm-kv-label">Facility charge</span>
                      <span className="wm-kv-value wm-mono">{c.ratePct}% p.a.</span>
                    </div>
                    <div>
                      <span className="wm-kv-label">Processing fee</span>
                      <span className="wm-kv-value wm-mono">{kes(c.processingFeeKes)}</span>
                    </div>
                    <div>
                      <span className="wm-kv-label">Term range</span>
                      <span className="wm-kv-value wm-num">
                        {c.termMonthsMin === 0 ? "No term" : `${c.termMonthsMin}–${c.termMonthsMax} months`}
                      </span>
                    </div>
                    <div>
                      <span className="wm-kv-label">Instalment cap</span>
                      <span className="wm-kv-value wm-num">{c.instalmentCapPct}% of net salary</span>
                    </div>
                  </div>

                  <div className="wm-fs-xs wm-text-tertiary mb-1">{MODEL_LABEL[c.defaultModel]}</div>
                  <div
                    className="wm-repay-meter"
                    role="progressbar"
                    aria-label="Instalment cap indicator"
                    aria-valuenow={Math.round(cap)}
                    aria-valuemin={0}
                    aria-valuemax={100}
                  >
                    <span style={{ width: `${cap}%` }} />
                  </div>
                </div>

                <div className="d-flex align-items-center justify-content-between gap-2 pt-2 border-top">
                  <span className="wm-fs-xs wm-text-tertiary">Config {c.version}</span>
                  {canManage ? (
                    <button
                      type="button"
                      className="wm-btn wm-btn--outline-primary wm-btn--xs"
                      onClick={() => onOpenOverlay("repayment-editor", { id: c.id })}
                    >
                      Edit defaults <i className="bi bi-arrow-right" />
                    </button>
                  ) : (
                    <button type="button" className="wm-btn wm-btn--outline wm-btn--xs" onClick={() => onOpenOverlay("contract-detail", { id: c.id })}>
                      View
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
