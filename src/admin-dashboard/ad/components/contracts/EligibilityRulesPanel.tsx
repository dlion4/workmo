import { useAdminState } from "../../services/stateStore";
import { contractColorVar } from "../../utils/format";

interface EligibilityRulesPanelProps {
  onOpenOverlay: (overlayKey: string, params?: Record<string, string>) => void;
}

const KYC_LABEL: Record<string, string> = {
  standard: "Standard KYC",
  enhanced: "Enhanced KYC",
  full: "Full KYC / AML",
};

const DEFAULT_LABEL: Record<string, string> = {
  none: "No prior defaults",
  review: "Manual review",
  allowed: "Allowed",
};

export function EligibilityRulesPanel({ onOpenOverlay }: EligibilityRulesPanelProps) {
  const { contractProducts, can } = useAdminState();
  const canManage = can("manage:contracts");

  return (
    <section className="wm-card mb-4 wm-reveal" aria-label="Eligibility rules">
      <div className="wm-section-head">
        <div>
          <h2 className="wm-section-title">
            <span className="wm-section-tag">S6</span>
            Eligibility Rules &amp; Award Criteria
            <span className="wm-chip wm-chip--purple">Sponsor / Endowment</span>
          </h2>
          <p className="wm-section-sub">
            KYC level, references, prior-default policy, expense legitimacy, employer confirmation, and sponsor/endowment criteria driving AD-4 factor checks.
          </p>
        </div>
      </div>

      <div className="row row-cols-1 row-cols-md-2 row-cols-xl-3 g-3">
        {contractProducts.map((c) => {
          const e = c.eligibility;
          return (
            <div className="col" key={c.id}>
              <div className="wm-elig-card" style={{ borderLeftColor: contractColorVar(c.id) }}>
                <div>
                  <div className="d-flex align-items-center justify-content-between gap-2 mb-2 flex-wrap">
                    <span className="fw-bold wm-fs-sm">{c.label}</span>
                    <span className={`wm-chip ${e.kycLevel === "full" ? "wm-chip--danger" : e.kycLevel === "enhanced" ? "wm-chip--warning" : "wm-chip--primary"}`}>
                      {KYC_LABEL[e.kycLevel]}
                    </span>
                  </div>

                  <div className="d-flex flex-wrap gap-1 mb-2">
                    <span className="wm-chip wm-chip--slate">{e.references} referees</span>
                    <span className="wm-chip wm-chip--slate">Defaults: {DEFAULT_LABEL[e.priorDefaults]}</span>
                    {e.expenseLegitimacy && <span className="wm-chip wm-chip--accent">Expense legitimacy</span>}
                    {e.employerConfirmation && <span className="wm-chip wm-chip--info">Employer confirm</span>}
                    {e.sponsorVerification && <span className="wm-chip wm-chip--secondary">Sponsor vetting</span>}
                    {e.endowmentCriteria && <span className="wm-chip wm-chip--purple">Need audit</span>}
                  </div>

                  <div className="wm-kv-label mb-1">Rules &amp; notes</div>
                  <div className="wm-elig-list">
                    {e.notes.map((n) => (
                      <div className="wm-elig-row" key={n}>
                        <i className="bi bi-check2 wm-text-success flex-shrink-0 mt-1" aria-hidden="true" />
                        <span>{n}</span>
                      </div>
                    ))}
                  </div>

                  {(e.sponsorVerification || e.endowmentCriteria) && (
                    <div className="mt-2 pt-2 border-top">
                      <div className="wm-kv-label mb-1">{e.sponsorVerification ? "Sponsor legitimacy" : "Endowment eligibility"} criteria</div>
                      <div className="d-flex flex-wrap gap-1">
                        {c.criteria.slice(0, 3).map((crit) => (
                          <span className="wm-chip wm-chip--sq wm-chip--slate" key={crit}>{crit}</span>
                        ))}
                        {c.criteria.length > 3 && <span className="wm-chip wm-chip--sq wm-chip--purple">+{c.criteria.length - 3}</span>}
                      </div>
                    </div>
                  )}
                </div>

                <div className="d-flex align-items-center justify-content-end gap-1 pt-2 border-top">
                  {canManage && (e.sponsorVerification || e.endowmentCriteria) && (
                    <button type="button" className="wm-btn wm-btn--outline wm-btn--xs" onClick={() => onOpenOverlay("criteria-editor", { id: c.id })}>
                      <i className="bi bi-list-check" /> Criteria
                    </button>
                  )}
                  {canManage ? (
                    <button type="button" className="wm-btn wm-btn--outline-primary wm-btn--xs" onClick={() => onOpenOverlay("eligibility-editor", { id: c.id })}>
                      Edit rules <i className="bi bi-arrow-right" />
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
