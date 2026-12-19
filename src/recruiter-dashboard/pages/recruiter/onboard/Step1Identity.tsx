// src/pages/recruiter/onboard/Step1Identity.tsx — S1 Identity & Next-of-Kin
import React from "react";
import { memberInitials } from "../../../data/format";
import type { StepErrorMap } from "../../../schemas/onboardSchemas";
import type { OnboardingDraft } from "../../../types/workmo";
import { PhoneInput } from "../../../components/shared/SecurityInputs";

export function Step1Identity({
  draft,
  errors,
  onChange,
  onOpenKycScan,
}: {
  draft: OnboardingDraft;
  errors: StepErrorMap;
  onChange: (patch: Partial<OnboardingDraft>) => void;
  onOpenKycScan: () => void;
}) {
  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        onChange({ photoDataUrl: reader.result });
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="wm-reveal">
      <div className="d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3 mb-4">
        <div>
          <span className="wm-chip mb-2" style={{ background: "var(--brand-primary-soft)", color: "var(--brand-primary)" }}>
            Step 1 of 8 · KYC Identity
          </span>
          <h4 className="fw-bold mb-1">Personal Identity & Next-of-Kin</h4>
          <p className="text-secondary small mb-0">
            Enter your legal details matching your Kenyan National ID so commission payouts and compliance verification clear smoothly.
          </p>
        </div>
        <button type="button" className="wm-btn wm-btn-secondary wm-btn-sm align-self-start" onClick={onOpenKycScan}>
          <i className="bi bi-camera" />
          Scan National ID (OCR)
        </button>
      </div>

      {/* Photo & Quick Status Bar */}
      <div className="wm-card-muted p-3 mb-4 d-flex flex-column flex-sm-row align-items-sm-center gap-3">
        <div className="wm-avatar-preview">
          {draft.photoDataUrl ? (
            <img src={draft.photoDataUrl} alt={draft.fullName || "Recruiter portrait"} />
          ) : (
            memberInitials(draft.fullName || "New Recruiter")
          )}
        </div>
        <div className="flex-grow-1">
          <div className="fw-semibold d-flex align-items-center gap-2 flex-wrap">
            <span>Recruiter Profile Photo</span>
            {draft.idScanVerified && (
              <span className="badge rounded-pill text-bg-success" style={{ fontSize: "0.68rem" }}>
                <i className="bi bi-patch-check me-1" />
                OCR Matched (Sim)
              </span>
            )}
          </div>
          <p className="text-secondary small mb-2">
            Shown on your recruiter badge and digital referral flyer so prospective workers trust your identity.
          </p>
          <div className="d-flex gap-2 flex-wrap">
            <label className="wm-btn wm-btn-secondary wm-btn-sm mb-0">
              <i className="bi bi-upload" />
              Upload Portrait
              <input type="file" accept="image/*" className="d-none" onChange={handlePhotoUpload} />
            </label>
            {draft.photoDataUrl && (
              <button
                type="button"
                className="wm-btn wm-btn-ghost wm-btn-sm"
                onClick={() => onChange({ photoDataUrl: "" })}
              >
                Use Initials
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="row g-3">
        <div className="col-12 col-md-6">
          <label className="wm-form-label" htmlFor="fullName">
            Full Legal Name (per ID) <span className="text-danger">*</span>
          </label>
          <input
            id="fullName"
            type="text"
            className={`wm-input ${errors.fullName ? "is-invalid" : ""}`}
            placeholder="e.g. Nadia Wambui Kariuki"
            value={draft.fullName}
            onChange={(e) => onChange({ fullName: e.target.value })}
          />
          {errors.fullName && (
            <div className="wm-form-error">
              <i className="bi bi-exclamation-circle" />
              {errors.fullName}
            </div>
          )}
        </div>

        <div className="col-12 col-md-6">
          <label className="wm-form-label" htmlFor="nationalId">
            Kenyan National ID Number <span className="text-danger">*</span>
          </label>
          <input
            id="nationalId"
            type="text"
            inputMode="numeric"
            maxLength={8}
            className={`wm-input wm-tabular ${errors.nationalId ? "is-invalid" : ""}`}
            placeholder="8-digit ID e.g. 34819204"
            value={draft.nationalId}
            onChange={(e) => onChange({ nationalId: e.target.value.replace(/\D/g, "") })}
          />
          {errors.nationalId ? (
            <div className="wm-form-error">
              <i className="bi bi-exclamation-circle" />
              {errors.nationalId}
            </div>
          ) : (
            <div className="wm-form-hint">Used for KYC/AML screening and payout name matching.</div>
          )}
        </div>

        <div className="col-12 col-md-6">
          <label className="wm-form-label" htmlFor="dob">
            Date of Birth <span className="text-danger">*</span>
          </label>
          <input
            id="dob"
            type="date"
            className={`wm-input ${errors.dateOfBirth ? "is-invalid" : ""}`}
            value={draft.dateOfBirth}
            onChange={(e) => onChange({ dateOfBirth: e.target.value })}
          />
          {errors.dateOfBirth ? (
            <div className="wm-form-error">
              <i className="bi bi-exclamation-circle" />
              {errors.dateOfBirth}
            </div>
          ) : (
            <div className="wm-form-hint">Must be 18–75 years old to act as a field agent.</div>
          )}
        </div>

        <div className="col-12 col-md-6">
          <label className="wm-form-label" htmlFor="gender">
            Gender <span className="text-danger">*</span>
          </label>
          <select
            id="gender"
            className={`wm-select ${errors.gender ? "is-invalid" : ""}`}
            value={draft.gender}
            onChange={(e) => onChange({ gender: e.target.value as OnboardingDraft["gender"] })}
          >
            <option value="">Select…</option>
            <option value="female">Female</option>
            <option value="male">Male</option>
            <option value="other">Prefer not to say / Other</option>
          </select>
          {errors.gender && (
            <div className="wm-form-error">
              <i className="bi bi-exclamation-circle" />
              {errors.gender}
            </div>
          )}
        </div>
      </div>

      <hr className="my-4 opacity-25" />

      <div className="d-flex align-items-center gap-2 mb-3">
        <i className="bi bi-people text-primary fs-5" />
        <h6 className="fw-bold mb-0">Next-of-Kin / Emergency Contact</h6>
      </div>

      <div className="row g-3">
        <div className="col-12 col-md-4">
          <label className="wm-form-label" htmlFor="kinName">
            Full Name <span className="text-danger">*</span>
          </label>
          <input
            id="kinName"
            type="text"
            className={`wm-input ${errors.nextOfKinName ? "is-invalid" : ""}`}
            placeholder="e.g. Samuel Kariuki"
            value={draft.nextOfKinName}
            onChange={(e) => onChange({ nextOfKinName: e.target.value })}
          />
          {errors.nextOfKinName && (
            <div className="wm-form-error">
              <i className="bi bi-exclamation-circle" />
              {errors.nextOfKinName}
            </div>
          )}
        </div>

        <div className="col-12 col-md-4">
          <label className="wm-form-label" htmlFor="kinRelation">
            Relationship <span className="text-danger">*</span>
          </label>
          <input
            id="kinRelation"
            type="text"
            className={`wm-input ${errors.nextOfKinRelation ? "is-invalid" : ""}`}
            placeholder="Spouse, Brother, Parent…"
            value={draft.nextOfKinRelation}
            onChange={(e) => onChange({ nextOfKinRelation: e.target.value })}
          />
          {errors.nextOfKinRelation && (
            <div className="wm-form-error">
              <i className="bi bi-exclamation-circle" />
              {errors.nextOfKinRelation}
            </div>
          )}
        </div>

        <div className="col-12 col-md-4">
          <PhoneInput
            id="kinPhone"
            label="Phone (+254)"
            required
            value={draft.nextOfKinPhone}
            onChange={(val) => onChange({ nextOfKinPhone: val })}
            error={errors.nextOfKinPhone}
          />
        </div>
      </div>
    </div>
  );
}
