// src/pages/recruiter/onboard/Step3CommissionModel.tsx — S3 Commission Model Election
import { kes } from "../../../data/format";
import type { StepErrorMap } from "../../../schemas/onboardSchemas";
import type { OnboardingDraft } from "../../../types/workmo";
import { CommissionBreakdown } from "../../../components/shared/DataTable";

export function Step3CommissionModel({
  draft,
  errors,
  onChange,
  onOpenCalculator,
  onOpenTerms,
}: {
  draft: OnboardingDraft;
  errors: StepErrorMap;
  onChange: (patch: Partial<OnboardingDraft>) => void;
  onOpenCalculator: () => void;
  onOpenTerms: () => void;
}) {
  return (
    <div className="wm-reveal">
      <div className="d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3 mb-4">
        <div>
          <span className="wm-chip mb-2" style={{ background: "var(--brand-accent-soft)", color: "#8A5300" }}>
            Step 3 of 8 · Earnings Model
          </span>
          <h4 className="fw-bold mb-1">Choose Your Commission Model</h4>
          <p className="text-secondary small mb-0">
            Pick ONE primary earning structure. You always earn an extra <strong>{kes(50)}</strong> per active client brought by recruiters you refer.
          </p>
        </div>
        <div className="d-flex gap-2 flex-wrap">
          <button type="button" className="wm-btn wm-btn-secondary wm-btn-sm" onClick={onOpenCalculator}>
            <i className="bi bi-calculator" />
            Earnings Calculator
          </button>
          <button type="button" className="wm-btn wm-btn-ghost wm-btn-sm" onClick={onOpenTerms}>
            <i className="bi bi-file-earmark-text" />
            Terms (H-8)
          </button>
        </div>
      </div>

      <div className="row g-3 mb-4">
        {/* Per-Head Option */}
        <div className="col-12 col-md-6">
          <div
            role="radio"
            aria-checked={draft.commissionModel === "per-head"}
            tabIndex={0}
            className={`wm-model-card ${draft.commissionModel === "per-head" ? "is-selected" : ""}`}
            onClick={() => onChange({ commissionModel: "per-head" })}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onChange({ commissionModel: "per-head" });
              }
            }}
          >
            <div className="d-flex align-items-start justify-content-between gap-2 mb-3">
              <div
                className="rounded-3 d-inline-flex align-items-center justify-content-center"
                style={{ width: 42, height: 42, background: "var(--brand-primary)", color: "#FFFFFF" }}
              >
                <i className="bi bi-lightning-charge-fill fs-5" />
              </div>
              <span className="wm-chip" style={{ background: "var(--surface-1)", borderColor: "var(--brand-primary)", color: "var(--brand-primary)" }}>
                Fastest Payout
              </span>
            </div>

            <h5 className="fw-bold mb-1">Per-Head Placement</h5>
            <div className="d-flex align-items-baseline gap-1 mb-2">
              <span className="wm-font-display fw-bold wm-tabular fs-3" style={{ color: "var(--brand-primary)" }}>
                {kes(500)}
              </span>
              <span className="text-secondary small">/ solid client</span>
            </div>
            <p className="text-secondary small mb-3">
              Credited immediately (flash-received gold alert) the moment a recruit turns <strong>solid</strong> — meaning they officially acquired a verified job.
            </p>
            <ul className="list-unstyled small d-flex flex-column gap-2 mt-auto mb-3">
              <li><i className="bi bi-check-circle-fill text-success me-2" />Best for high-volume county field teams</li>
              <li><i className="bi bi-check-circle-fill text-success me-2" />Applies to local & abroad placements</li>
              <li><i className="bi bi-check-circle-fill text-success me-2" />Eligible for Instant-on-Solid M-Pesa payout</li>
            </ul>
            <div className="pt-2 border-top d-flex align-items-center justify-content-between small fw-semibold">
              <span>{draft.commissionModel === "per-head" ? "Selected Model" : "Select Per-Head"}</span>
              <i className={`bi ${draft.commissionModel === "per-head" ? "bi-check-circle-fill text-primary fs-5" : "bi-circle text-secondary fs-5"}`} />
            </div>
          </div>
        </div>

        {/* Monthly Recurring Option */}
        <div className="col-12 col-md-6">
          <div
            role="radio"
            aria-checked={draft.commissionModel === "recurring"}
            tabIndex={0}
            className={`wm-model-card ${draft.commissionModel === "recurring" ? "is-selected--gold" : ""}`}
            onClick={() => onChange({ commissionModel: "recurring" })}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onChange({ commissionModel: "recurring" });
              }
            }}
          >
            <div className="d-flex align-items-start justify-content-between gap-2 mb-3">
              <div
                className="rounded-3 d-inline-flex align-items-center justify-content-center"
                style={{ width: 42, height: 42, background: "var(--brand-accent)", color: "var(--text-on-accent)" }}
              >
                <i className="bi bi-arrow-repeat fs-5" />
              </div>
              <span className="wm-chip" style={{ background: "var(--surface-1)", borderColor: "#D97706", color: "#92400E" }}>
                Compounding
              </span>
            </div>

            <h5 className="fw-bold mb-1">Monthly Recurring (Abroad)</h5>
            <div className="d-flex align-items-baseline gap-1 mb-2">
              <span className="wm-font-display fw-bold wm-tabular fs-3" style={{ color: "#92400E" }}>
                {kes(350)}
              </span>
              <span className="text-secondary small">/ abroad client / month</span>
            </div>
            <p className="text-secondary small mb-3">
              Build steady monthly income for every successful client working abroad (Gulf, UK, Europe, Canada, Japan) while their account stays active.
            </p>
            <ul className="list-unstyled small d-flex flex-column gap-2 mt-auto mb-3">
              <li><i className="bi bi-check-circle-fill text-success me-2" />Earns 12× per year per active abroad worker</li>
              <li><i className="bi bi-check-circle-fill text-success me-2" />Break-even vs Per-Head in just 2 months</li>
              <li><i className="bi bi-check-circle-fill text-success me-2" />Settled on the monthly cycle (last Friday EAT)</li>
            </ul>
            <div className="pt-2 border-top d-flex align-items-center justify-content-between small fw-semibold">
              <span>{draft.commissionModel === "recurring" ? "Selected Model" : "Select Recurring"}</span>
              <i className={`bi ${draft.commissionModel === "recurring" ? "bi-check-circle-fill text-warning fs-5" : "bi-circle text-secondary fs-5"}`} />
            </div>
          </div>
        </div>
      </div>

      {/* Universal Referral Bonus Strip */}
      <div className="wm-card-muted p-3 mb-4 d-flex align-items-center justify-content-between flex-wrap gap-3">
        <div className="d-flex align-items-center gap-3">
          <div
            className="rounded-circle d-inline-flex align-items-center justify-content-center flex-shrink-0"
            style={{ width: 40, height: 40, background: "var(--brand-secondary-soft)", color: "var(--brand-secondary)" }}
          >
            <i className="bi bi-diagram-3-fill" />
          </div>
          <div>
            <div className="fw-bold small">Plus Universal Referral Bonus — Always Included</div>
            <div className="text-secondary" style={{ fontSize: "0.78rem" }}>
              Earn <strong>{kes(50)}</strong> per active client brought by any recruiter who joins with your <code>WM-REF-...</code> code.
            </div>
          </div>
        </div>
        <button type="button" className="wm-btn wm-btn-ghost wm-btn-sm" onClick={onOpenCalculator}>
          Simulate 12-month earnings →
        </button>
      </div>

      <div className="mb-4">
        <CommissionBreakdown
          selectedModel={draft.commissionModel}
          solidCount={3}
          abroadActiveCount={3}
          referralActiveClients={13}
        />
      </div>

      <div className={`p-3 rounded-3 border ${errors.modelAcknowledged ? "border-danger bg-danger bg-opacity-10" : "border-subtle"}`}>
        <div className="form-check">
          <input
            id="modelAck"
            type="checkbox"
            className="form-check-input"
            checked={draft.modelAcknowledged}
            onChange={(e) => onChange({ modelAcknowledged: e.target.checked })}
          />
          <label className="form-check-label small fw-medium" htmlFor="modelAck">
            I elect the <strong>{draft.commissionModel === "per-head" ? "Per-Head (KES 500 on solid)" : "Monthly Recurring (KES 350/mo abroad)"}</strong> model. I understand switching later requires a request through R-9 Settings.
          </label>
        </div>
        {errors.modelAcknowledged && (
          <div className="wm-form-error ms-4 mt-1">
            <i className="bi bi-exclamation-circle" />
            {errors.modelAcknowledged}
          </div>
        )}
      </div>
    </div>
  );
}
