// src/pages/recruiter/onboard/Step4PaymentDetails.tsx — S4 Payment Details (LOCKED after submit) + Wallet PIN
import type { StepErrorMap } from "../../../schemas/onboardSchemas";
import type { OnboardingDraft } from "../../../types/workmo";
import { BankPicker, PhoneInput } from "../../../components/shared/SecurityInputs";
import { SimulatedBadge } from "../../../components/shared/ChipsAndBadges";

export function Step4PaymentDetails({
  draft,
  errors,
  onChange,
  onOpenPinSetup,
  onOpenChangeRequestPreview,
}: {
  draft: OnboardingDraft;
  errors: StepErrorMap;
  onChange: (patch: Partial<OnboardingDraft>) => void;
  onOpenPinSetup: () => void;
  onOpenChangeRequestPreview: () => void;
}) {
  const isLocked = Boolean(draft.submittedAt);

  return (
    <div className="wm-reveal">
      <div className="d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3 mb-4">
        <div>
          <div className="d-flex align-items-center gap-2 flex-wrap mb-2">
            <span className="wm-lock-badge">
              <i className="bi bi-lock-fill" />
              Locked on Submit
            </span>
            <SimulatedBadge label="M-Pesa B2C · SIMULATED" />
          </div>
          <h4 className="fw-bold mb-1">Payment Details & Wallet PIN</h4>
          <p className="text-secondary small mb-0">
            Protect your commissions from unauthorized redirection. These settlement fields lock permanently once onboarding submits.
          </p>
        </div>
      </div>

      {/* Lock Warning Banner */}
      <div className="wm-lock-banner mb-4 d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-3">
        <div className="d-flex align-items-start gap-2">
          <i className="bi bi-shield-lock-fill fs-5 mt-1" style={{ color: "#92400E" }} />
          <div>
            <div className="fw-bold small" style={{ color: "#78350F" }}>
              One-Time Submission Lock Policy
            </div>
            <div className="small" style={{ color: "#78350F" }}>
              Double-check your M-Pesa line and bank account number. After R-1 submission, changes are ONLY possible via the <strong>Admin Change Request</strong> wizard (reason + 6-digit OTP + admin review queue).
            </div>
          </div>
        </div>
        <button
          type="button"
          className="wm-btn wm-btn-navy wm-btn-sm flex-shrink-0"
          onClick={onOpenChangeRequestPreview}
        >
          <i className="bi bi-arrow-left-right" />
          Request Admin →
        </button>
      </div>

      <fieldset disabled={isLocked} className="border-0 p-0 m-0">
        <div className="row g-3 mb-4">
          <div className="col-12 col-md-6">
            <PhoneInput
              id="mpesaPhone"
              label="M-Pesa Payout Line (+254)"
              required
              value={draft.mpesaPhone}
              onChange={(val) => onChange({ mpesaPhone: val })}
              error={errors.mpesaPhone}
              hint="Primary B2C rail for instant-on-solid commissions."
            />
          </div>

          <div className="col-12 col-md-6">
            <BankPicker
              id="bankId"
              value={draft.bankId}
              onChange={(bankId) => onChange({ bankId })}
              error={errors.bankId}
            />
          </div>

          <div className="col-12 col-md-6">
            <label className="wm-form-label" htmlFor="bankAcct">
              Bank Account Number <span className="text-danger">*</span>
            </label>
            <input
              id="bankAcct"
              type="text"
              inputMode="numeric"
              className={`wm-input wm-tabular ${errors.bankAccountNumber ? "is-invalid" : ""}`}
              placeholder="e.g. 128492044821"
              value={draft.bankAccountNumber}
              onChange={(e) => onChange({ bankAccountNumber: e.target.value.replace(/\D/g, "") })}
            />
            {errors.bankAccountNumber && (
              <div className="wm-form-error">
                <i className="bi bi-exclamation-circle" />
                {errors.bankAccountNumber}
              </div>
            )}
          </div>

          <div className="col-12 col-md-6">
            <label className="wm-form-label" htmlFor="bankHolder">
              Account Holder Name (matches ID) <span className="text-danger">*</span>
            </label>
            <input
              id="bankHolder"
              type="text"
              className={`wm-input ${errors.bankAccountName ? "is-invalid" : ""}`}
              placeholder="Full name registered at bank"
              value={draft.bankAccountName}
              onChange={(e) => onChange({ bankAccountName: e.target.value })}
            />
            {errors.bankAccountName && (
              <div className="wm-form-error">
                <i className="bi bi-exclamation-circle" />
                {errors.bankAccountName}
              </div>
            )}
          </div>
        </div>

        {/* Payout Form Election */}
        <div className="mb-4">
          <label className="wm-form-label mb-2">
            Payout Schedule Form (Locked on Submit) <span className="text-danger">*</span>
          </label>
          <div className="row g-3">
            <div className="col-12 col-md-6">
              <button
                type="button"
                className={`w-100 text-start wm-model-card ${draft.payoutForm === "instant" ? "is-selected" : ""}`}
                onClick={() => onChange({ payoutForm: "instant" })}
              >
                <div className="d-flex justify-content-between align-items-center mb-1">
                  <span className="fw-bold"><i className="bi bi-zap-fill text-primary me-1" />Instant-on-Solid</span>
                  <i className={`bi ${draft.payoutForm === "instant" ? "bi-check-circle-fill text-primary" : "bi-circle text-secondary"}`} />
                </div>
                <span className="text-secondary small">
                  Disburses automatically to your M-Pesa / wallet as soon as each recruit acquires a job.
                </span>
              </button>
            </div>
            <div className="col-12 col-md-6">
              <button
                type="button"
                className={`w-100 text-start wm-model-card ${draft.payoutForm === "monthly" ? "is-selected" : ""}`}
                onClick={() => onChange({ payoutForm: "monthly" })}
              >
                <div className="d-flex justify-content-between align-items-center mb-1">
                  <span className="fw-bold"><i className="bi bi-calendar-check-fill text-success me-1" />Monthly Batch Cycle</span>
                  <i className={`bi ${draft.payoutForm === "monthly" ? "bi-check-circle-fill text-primary" : "bi-circle text-secondary"}`} />
                </div>
                <span className="text-secondary small">
                  Aggregated payout settled on the last Friday of each month (EAT) with consolidated tax stub.
                </span>
              </button>
            </div>
          </div>
        </div>
      </fieldset>

      {/* Wallet PIN Setup Card */}
      <div
        className={`wm-card p-3 p-md-4 d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-3 ${
          errors.walletPinSet ? "border-danger" : ""
        }`}
      >
        <div className="d-flex align-items-center gap-3">
          <div
            className="rounded-3 d-inline-flex align-items-center justify-content-center flex-shrink-0"
            style={{
              width: 48,
              height: 48,
              background: draft.walletPinSet ? "var(--brand-success-soft)" : "var(--brand-navy)",
              color: draft.walletPinSet ? "var(--brand-success)" : "var(--brand-accent)",
            }}
          >
            <i className={`bi ${draft.walletPinSet ? "bi-shield-check fs-4" : "bi-grid-3x3-gap-fill fs-5"}`} />
          </div>
          <div>
            <div className="fw-bold d-flex align-items-center gap-2 flex-wrap">
              <span>4-Digit Wallet PIN</span>
              {draft.walletPinSet ? (
                <span className="badge rounded-pill text-bg-success">Configured ••••</span>
              ) : (
                <span className="badge rounded-pill text-bg-warning text-dark">Required</span>
              )}
            </div>
            <div className="text-secondary small">
              Required before withdrawing commissions from R-4 Wallet (paired with 2FA OTP).
            </div>
            {errors.walletPinSet && (
              <div className="wm-form-error">
                <i className="bi bi-exclamation-circle" />
                {errors.walletPinSet}
              </div>
            )}
          </div>
        </div>
        <button
          type="button"
          className={`wm-btn ${draft.walletPinSet ? "wm-btn-secondary" : "wm-btn-primary"}`}
          onClick={onOpenPinSetup}
          disabled={isLocked}
        >
          <i className="bi bi-key-fill" />
          {draft.walletPinSet ? "Reset Wallet PIN" : "Set Wallet PIN Pad"}
        </button>
      </div>
    </div>
  );
}
