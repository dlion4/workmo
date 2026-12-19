// src/pages/recruiter/onboard/Step2ContactRegion.tsx — S2 Contact & Operating Regions
import { KENYA_COUNTIES, REGION_OPTIONS } from "../../../data/mockRecruiter";
import { generateRefCode, regionColorVar } from "../../../data/format";
import type { StepErrorMap } from "../../../schemas/onboardSchemas";
import type { OnboardingDraft, Region } from "../../../types/workmo";
import { PhoneInput } from "../../../components/shared/SecurityInputs";

export function Step2ContactRegion({
  draft,
  errors,
  onChange,
  onOpenOtpModal,
  onOpenEligibilityDrawer,
}: {
  draft: OnboardingDraft;
  errors: StepErrorMap;
  onChange: (patch: Partial<OnboardingDraft>) => void;
  onOpenOtpModal: () => void;
  onOpenEligibilityDrawer: () => void;
}) {
  const toggleCounty = (county: string) => {
    const exists = draft.operatingCounties.includes(county);
    const next = exists
      ? draft.operatingCounties.filter((c) => c !== county)
      : [...draft.operatingCounties, county];
    onChange({ operatingCounties: next });
  };

  const toggleRegion = (region: Region) => {
    const exists = draft.targetRegions.includes(region);
    const next = exists
      ? draft.targetRegions.filter((r) => r !== region)
      : [...draft.targetRegions, region];
    onChange({ targetRegions: next });
  };

  return (
    <div className="wm-reveal">
      <div className="d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3 mb-4">
        <div>
          <span className="wm-chip mb-2" style={{ background: "var(--brand-primary-soft)", color: "var(--brand-primary)" }}>
            Step 2 of 8 · Contact & Territory
          </span>
          <h4 className="fw-bold mb-1">Contact Channels & Operating Region</h4>
          <p className="text-secondary small mb-0">
            Configure your primary Kenyan contact lines, home county, and recruitment coverage areas.
          </p>
        </div>
        <button type="button" className="wm-btn wm-btn-secondary wm-btn-sm align-self-start" onClick={onOpenEligibilityDrawer}>
          <i className="bi bi-globe2" />
          Destination Eligibility Guide
        </button>
      </div>

      <div className="row g-3 mb-4">
        <div className="col-12 col-md-6">
          <PhoneInput
            id="primaryPhone"
            label="Primary Mobile (+254)"
            required
            value={draft.phone}
            onChange={(val) =>
              onChange({
                phone: val,
                phoneOtpVerified: false,
                ...(draft.whatsappSameAsPhone ? { whatsappPhone: val } : {}),
              })
            }
            error={errors.phone}
            hint={
              draft.phoneOtpVerified
                ? "Verified via simulated Africa's Talking SMS OTP."
                : "Used for OTP alerts, payout receipts, and urgent recruit updates."
            }
            rightSlot={
              <button
                type="button"
                className={`wm-btn wm-btn-sm ${draft.phoneOtpVerified ? "wm-btn-success" : "wm-btn-navy"}`}
                onClick={onOpenOtpModal}
              >
                <i className={`bi ${draft.phoneOtpVerified ? "bi-patch-check-fill" : "bi-shield-check"}`} />
                {draft.phoneOtpVerified ? "Verified" : "Verify OTP"}
              </button>
            }
          />
        </div>

        <div className="col-12 col-md-6">
          <label className="wm-form-label" htmlFor="email">
            Email Address <span className="text-danger">*</span>
          </label>
          <input
            id="email"
            type="email"
            className={`wm-input ${errors.email ? "is-invalid" : ""}`}
            placeholder="name@example.co.ke"
            value={draft.email}
            onChange={(e) => onChange({ email: e.target.value })}
          />
          {errors.email ? (
            <div className="wm-form-error">
              <i className="bi bi-exclamation-circle" />
              {errors.email}
            </div>
          ) : (
            <div className="wm-form-hint">Monthly commission statements & tax stubs arrive here.</div>
          )}
        </div>

        <div className="col-12 col-md-6">
          <div className="form-check form-switch mb-2">
            <input
              id="waSame"
              className="form-check-input"
              type="checkbox"
              checked={draft.whatsappSameAsPhone}
              onChange={(e) =>
                onChange({
                  whatsappSameAsPhone: e.target.checked,
                  ...(e.target.checked ? { whatsappPhone: draft.phone } : {}),
                })
              }
            />
            <label className="form-check-label small fw-semibold" htmlFor="waSame">
              WhatsApp line is same as primary mobile
            </label>
          </div>
          {!draft.whatsappSameAsPhone && (
            <PhoneInput
              id="waPhone"
              label="WhatsApp Business / Field Number"
              required
              value={draft.whatsappPhone}
              onChange={(val) => onChange({ whatsappPhone: val })}
              error={errors.whatsappPhone}
            />
          )}
        </div>

        <div className="col-12 col-md-6">
          <label className="wm-form-label" htmlFor="homeCounty">
            Home County <span className="text-danger">*</span>
          </label>
          <select
            id="homeCounty"
            className={`wm-select ${errors.homeCounty ? "is-invalid" : ""}`}
            value={draft.homeCounty}
            onChange={(e) => {
              const county = e.target.value;
              onChange({
                homeCounty: county,
                operatingCounties:
                  county && !draft.operatingCounties.includes(county)
                    ? [county, ...draft.operatingCounties]
                    : draft.operatingCounties,
                referralCode: county ? generateRefCode(draft.fullName, county) : draft.referralCode,
              });
            }}
          >
            <option value="">Select county…</option>
            {KENYA_COUNTIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          {errors.homeCounty && (
            <div className="wm-form-error">
              <i className="bi bi-exclamation-circle" />
              {errors.homeCounty}
            </div>
          )}
        </div>
      </div>

      {/* Operating counties chips */}
      <div className="mb-4">
        <div className="d-flex align-items-center justify-content-between mb-2">
          <label className="wm-form-label mb-0">
            Operating Field Counties <span className="text-danger">*</span>
          </label>
          <span className="small text-secondary wm-tabular">
            {draft.operatingCounties.length} selected
          </span>
        </div>
        <div className="d-flex flex-wrap gap-2">
          {KENYA_COUNTIES.map((county) => {
            const active = draft.operatingCounties.includes(county);
            return (
              <button
                key={county}
                type="button"
                className={`wm-county-chip ${active ? "is-selected" : ""}`}
                onClick={() => toggleCounty(county)}
              >
                {active && <i className="bi bi-check2 me-1" />}
                {county}
              </button>
            );
          })}
        </div>
        {errors.operatingCounties && (
          <div className="wm-form-error mt-2">
            <i className="bi bi-exclamation-circle" />
            {errors.operatingCounties}
          </div>
        )}
      </div>

      {/* Target Job Regions */}
      <div>
        <div className="d-flex align-items-center justify-content-between mb-2">
          <label className="wm-form-label mb-0">
            Target Placement Regions <span className="text-danger">*</span>
          </label>
          <span className="small text-secondary">Determines tailored pitch kit</span>
        </div>
        <div className="row g-2">
          {REGION_OPTIONS.map((reg) => {
            const selected = draft.targetRegions.includes(reg.id);
            const color = regionColorVar(reg.id);
            return (
              <div key={reg.id} className="col-12 col-sm-6 col-lg-3">
                <button
                  type="button"
                  onClick={() => toggleRegion(reg.id)}
                  className="w-100 text-start p-3 rounded-3 border bg-transparent"
                  style={{
                    borderColor: selected ? color : "var(--border-subtle)",
                    backgroundColor: selected ? "var(--surface-2)" : "var(--surface-1)",
                    boxShadow: selected ? "var(--shadow-1)" : "none",
                    cursor: "pointer",
                  }}
                >
                  <div className="d-flex align-items-center justify-content-between mb-1">
                    <span className="rounded-circle" style={{ width: 9, height: 9, background: color }} />
                    {selected && <i className="bi bi-check-circle-fill" style={{ color }} />}
                  </div>
                  <div className="fw-semibold small">{reg.label}</div>
                  <div className="text-secondary" style={{ fontSize: "0.7rem" }}>
                    {reg.highlight}
                  </div>
                </button>
              </div>
            );
          })}
        </div>
        {errors.targetRegions && (
          <div className="wm-form-error mt-2">
            <i className="bi bi-exclamation-circle" />
            {errors.targetRegions}
          </div>
        )}
      </div>
    </div>
  );
}
