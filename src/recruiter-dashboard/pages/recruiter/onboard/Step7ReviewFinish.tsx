// src/pages/recruiter/onboard/Step7ReviewFinish.tsx — S7 Complete Review & Lock Acknowledgement
import { KENYA_BANKS } from "../../../data/mockRecruiter";
import { kes, maskAccount, maskPhone } from "../../../data/format";
import type { StepErrorMap } from "../../../schemas/onboardSchemas";
import type { OnboardingDraft } from "../../../types/workmo";
import { SimulatedBadge } from "../../../components/shared/ChipsAndBadges";

export function Step7ReviewFinish({
  draft,
  errors,
  onChange,
  onJumpToStep,
  onOpenChangeRequestPreview,
}: {
  draft: OnboardingDraft;
  errors: StepErrorMap;
  onChange: (patch: Partial<OnboardingDraft>) => void;
  onJumpToStep: (step: number) => void;
  onOpenChangeRequestPreview: () => void;
}) {
  const bank = KENYA_BANKS.find((b) => b.id === draft.bankId);

  return (
    <div className="wm-reveal">
      <div className="d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3 mb-4">
        <div>
          <span className="wm-chip mb-2" style={{ background: "var(--brand-accent-soft)", color: "#8A5300" }}>
            Step 7 of 8 · Final Review
          </span>
          <h4 className="fw-bold mb-1">Review & Confirm Your Recruiter Profile</h4>
          <p className="text-secondary small mb-0">
            Verify every field carefully. Clicking <strong>Submit & Lock Payment Details</strong> activates your recruiter profile.
          </p>
        </div>
        <SimulatedBadge label="Local Submit · No Live API" />
      </div>

      <div className="row g-3 mb-4">
        {/* Identity */}
        <div className="col-12 col-md-6">
          <div className="wm-summary-section h-100">
            <div className="d-flex justify-content-between align-items-center mb-2">
              <span className="fw-bold small text-uppercase text-secondary">1. Identity & Next-of-Kin</span>
              <button type="button" className="btn btn-link btn-sm p-0 text-decoration-none" onClick={() => onJumpToStep(1)}>
                Edit
              </button>
            </div>
            <div className="small d-flex flex-column gap-1">
              <div><strong>Name:</strong> {draft.fullName || "—"}</div>
              <div><strong>National ID:</strong> <span className="wm-tabular">{draft.nationalId || "—"}</span></div>
              <div><strong>DOB:</strong> {draft.dateOfBirth || "—"}</div>
              <div><strong>Next of Kin:</strong> {draft.nextOfKinName} ({draft.nextOfKinRelation}) · {maskPhone(draft.nextOfKinPhone)}</div>
            </div>
          </div>
        </div>

        {/* Contact & Region */}
        <div className="col-12 col-md-6">
          <div className="wm-summary-section h-100">
            <div className="d-flex justify-content-between align-items-center mb-2">
              <span className="fw-bold small text-uppercase text-secondary">2. Contact & Territory</span>
              <button type="button" className="btn btn-link btn-sm p-0 text-decoration-none" onClick={() => onJumpToStep(2)}>
                Edit
              </button>
            </div>
            <div className="small d-flex flex-column gap-1">
              <div>
                <strong>Phone:</strong> {draft.phone}{" "}
                {draft.phoneOtpVerified && <span className="badge text-bg-success ms-1">OTP ✓</span>}
              </div>
              <div><strong>Email:</strong> {draft.email}</div>
              <div><strong>Home County:</strong> {draft.homeCounty}</div>
              <div><strong>Coverage:</strong> {draft.operatingCounties.join(", ")}</div>
            </div>
          </div>
        </div>

        {/* Commission Model */}
        <div className="col-12 col-md-6">
          <div className="wm-summary-section h-100">
            <div className="d-flex justify-content-between align-items-center mb-2">
              <span className="fw-bold small text-uppercase text-secondary">3. Commission Election</span>
              <button type="button" className="btn btn-link btn-sm p-0 text-decoration-none" onClick={() => onJumpToStep(3)}>
                Edit
              </button>
            </div>
            <div className="small d-flex flex-column gap-1">
              <div className="fw-bold" style={{ color: "var(--brand-primary)" }}>
                {draft.commissionModel === "per-head"
                  ? `Per-Head (${kes(500)} on client solid)`
                  : `Monthly Recurring (${kes(350)}/mo per active abroad client)`}
              </div>
              <div><strong>Referral Bonus:</strong> {kes(50)} / active client from referred recruiters</div>
              <div><strong>Terms Status:</strong> Acknowledged</div>
            </div>
          </div>
        </div>

        {/* Recruitment Kit & Compliance */}
        <div className="col-12 col-md-6">
          <div className="wm-summary-section h-100">
            <div className="d-flex justify-content-between align-items-center mb-2">
              <span className="fw-bold small text-uppercase text-secondary">5 & 6. Kit & E-Sign</span>
              <button type="button" className="btn btn-link btn-sm p-0 text-decoration-none" onClick={() => onJumpToStep(6)}>
                Edit
              </button>
            </div>
            <div className="small d-flex flex-column gap-1">
              <div><strong>Invite Code:</strong> <code className="fw-bold">{draft.referralCode}</code></div>
              <div><strong>Kit Assets Previewed:</strong> {draft.reviewedKitIds.length} asset(s)</div>
              <div><strong>Consents Accepted:</strong> 4 of 4 (Code, AML, DPA 2019, Commission)</div>
              <div><strong>E-Sign Hash:</strong> <code>{draft.signatureHash || "Pending signature"}</code></div>
            </div>
          </div>
        </div>

        {/* LOCKED Payment Details Card */}
        <div className="col-12">
          <div className="wm-summary-section wm-summary-section--locked">
            <div className="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-2">
              <div className="d-flex align-items-center gap-2">
                <span className="wm-lock-badge">
                  <i className="bi bi-lock-fill" />
                  Locks Permanently on Submit
                </span>
                <span className="fw-bold small text-uppercase">4. Settlement Details</span>
              </div>
              <div className="d-flex gap-3">
                <button type="button" className="btn btn-link btn-sm p-0 text-decoration-none" onClick={() => onJumpToStep(4)}>
                  Edit before submit
                </button>
                <button
                  type="button"
                  className="btn btn-link btn-sm p-0 text-decoration-none text-warning"
                  onClick={onOpenChangeRequestPreview}
                >
                  Change Request Preview →
                </button>
              </div>
            </div>
            <div className="row g-2 small">
              <div className="col-12 col-sm-6 col-lg-3">
                <div className="text-secondary">M-Pesa B2C Line</div>
                <div className="fw-bold wm-tabular">{draft.mpesaPhone || "—"}</div>
              </div>
              <div className="col-12 col-sm-6 col-lg-3">
                <div className="text-secondary">Bank Settlement</div>
                <div className="fw-bold">{bank?.name ?? "—"} ({bank?.paybill})</div>
              </div>
              <div className="col-12 col-sm-6 col-lg-3">
                <div className="text-secondary">Account Number</div>
                <div className="fw-bold wm-tabular">{maskAccount(draft.bankAccountNumber)}</div>
              </div>
              <div className="col-12 col-sm-6 col-lg-3">
                <div className="text-secondary">Payout Form & PIN</div>
                <div className="fw-bold">
                  {draft.payoutForm === "instant" ? "Instant-on-Solid" : "Monthly Batch"} · {draft.walletPinSet ? "PIN ••••" : "No PIN"}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Final Lock Acknowledgement */}
      <div className={`p-3 rounded-3 border ${errors.lockAcknowledged ? "border-danger bg-danger bg-opacity-10" : "border-warning bg-warning bg-opacity-10"}`}>
        <div className="form-check">
          <input
            id="lockAck"
            type="checkbox"
            className="form-check-input"
            checked={draft.lockAcknowledged}
            onChange={(e) => onChange({ lockAcknowledged: e.target.checked })}
          />
          <label className="form-check-label small fw-semibold" htmlFor="lockAck">
            I confirm that all information is accurate and understand my payment details lock immediately on submit. Any future edits require an Admin Change Request (reason + 6-digit OTP + approval).
          </label>
        </div>
        {errors.lockAcknowledged && (
          <div className="wm-form-error ms-4 mt-1">
            <i className="bi bi-exclamation-circle" />
            {errors.lockAcknowledged}
          </div>
        )}
      </div>
    </div>
  );
}
