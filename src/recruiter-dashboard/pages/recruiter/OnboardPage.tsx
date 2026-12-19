// src/pages/recruiter/OnboardPage.tsx — Page R-1: Recruiter Onboarding (/recruiter/onboard)
import { useEffect, useState } from "react";
import {
  step1IdentitySchema,
  step2ContactSchema,
  step3CommissionSchema,
  step4PaymentSchema,
  step5KitSchema,
  step6ComplianceSchema,
  step7ReviewSchema,
  zodErrorsToMap,
  type StepErrorMap,
} from "../../schemas/onboardSchemas";
import { kes, relativeTime } from "../../data/format";
import { useToast } from "../../hooks/useToast";
import { recruiterService } from "../../services/recruiterService";
import type {
  ChangeRequestRecord,
  DraftSnapshot,
  KitMaterial,
  OnboardingDraft,
  RecruiterRoute,
} from "../../types/workmo";
import { Stepper, type StepDefinition } from "../../components/shared/Stepper";
import { ProgressRing, SimulatedBadge } from "../../components/shared/ChipsAndBadges";
import { CommissionBreakdown } from "../../components/shared/DataTable";
import { Step1Identity } from "./onboard/Step1Identity";
import { Step2ContactRegion } from "./onboard/Step2ContactRegion";
import { Step3CommissionModel } from "./onboard/Step3CommissionModel";
import { Step4PaymentDetails } from "./onboard/Step4PaymentDetails";
import { Step5RecruitmentKit } from "./onboard/Step5RecruitmentKit";
import { Step6Compliance } from "./onboard/Step6Compliance";
import { Step7ReviewFinish } from "./onboard/Step7ReviewFinish";
import { Step8Complete } from "./onboard/Step8Complete";
import { OnboardDrawers } from "./onboard/OnboardDrawers";
import { OnboardModals } from "./onboard/OnboardModals";

export const ONBOARD_STEPS: StepDefinition[] = [
  { number: 1, label: "Identity & Next-of-Kin", shortLabel: "Identity", icon: "bi-person-vcard" },
  { number: 2, label: "Contact & Region", shortLabel: "Region", icon: "bi-geo-alt" },
  { number: 3, label: "Commission Model", shortLabel: "Model", icon: "bi-cash-coin" },
  { number: 4, label: "Payment Details (Locked)", shortLabel: "Payment", icon: "bi-lock" },
  { number: 5, label: "Recruitment Kit", shortLabel: "Field Kit", icon: "bi-megaphone" },
  { number: 6, label: "Compliance & E-Sign", shortLabel: "Comply", icon: "bi-shield-check" },
  { number: 7, label: "Review & Finish", shortLabel: "Review", icon: "bi-clipboard-check" },
  { number: 8, label: "Welcome / Go to R-2", shortLabel: "Finish", icon: "bi-patch-check" },
];

export function OnboardPage({
  draft,
  completenessPct,
  snapshots,
  changeRequests,
  urlParams,
  setUrlParams,
  onNavigate,
  onUpdateDraft,
  onRecordSnapshot,
  onResetDraft,
  onAddChangeRequest,
}: {
  draft: OnboardingDraft;
  completenessPct: number;
  snapshots: DraftSnapshot[];
  changeRequests: ChangeRequestRecord[];
  urlParams: Record<string, string>;
  setUrlParams: (patch: Record<string, string | null | undefined>, replace?: boolean) => void;
  onNavigate: (route: RecruiterRoute) => void;
  onUpdateDraft: (patch: Partial<OnboardingDraft>) => void;
  onRecordSnapshot: (label: string, source: "autosave" | "manual", note?: string) => void;
  onResetDraft: (reason: string) => void;
  onAddChangeRequest: (req: ChangeRequestRecord) => void;
}) {
  const { pushToast } = useToast();
  const [errors, setErrors] = useState<StepErrorMap>({});
  const [errorStep, setErrorStep] = useState<number | null>(null);
  const [submitBusy, setSubmitBusy] = useState(false);

  // Respect deep-linked ?step=... from URL
  const stepFromUrl = Number(urlParams.step);
  const currentStep =
    Number.isFinite(stepFromUrl) && stepFromUrl >= 1 && stepFromUrl <= 8
      ? stepFromUrl
      : draft.currentStep;

  useEffect(() => {
    if (draft.currentStep !== currentStep && currentStep >= 1 && currentStep <= 8) {
      onUpdateDraft({ currentStep });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentStep]);

  const activeModal = urlParams.modal ?? "";
  const activeDrawer = urlParams.drawer ?? "";
  const activeKitId = urlParams.kit ?? "kit-wa-pitch";

  const openModal = (name: string) => setUrlParams({ modal: name, drawer: null });
  const openDrawer = (name: string, extra: Record<string, string> = {}) =>
    setUrlParams({ drawer: name, modal: null, ...extra });
  const closeOverlay = () => setUrlParams({ modal: null, drawer: null });

  const goToStep = (nextStep: number) => {
    setErrors({});
    setErrorStep(null);
    onUpdateDraft({ currentStep: nextStep });
    setUrlParams({ step: String(nextStep) });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const validateStep = (step: number): boolean => {
    let result: { success: boolean; error?: { issues: { path: PropertyKey[]; message: string }[] } } = {
      success: true,
    };
    if (step === 1) result = step1IdentitySchema.safeParse(draft);
    if (step === 2) result = step2ContactSchema.safeParse(draft);
    if (step === 3) result = step3CommissionSchema.safeParse(draft);
    if (step === 4) result = step4PaymentSchema.safeParse(draft);
    if (step === 5) result = step5KitSchema.safeParse(draft);
    if (step === 6) result = step6ComplianceSchema.safeParse(draft);
    if (step === 7) result = step7ReviewSchema.safeParse(draft);

    if (!result.success && result.error) {
      // Cast safe since ZodError has issues
      const map = zodErrorsToMap(result.error as Parameters<typeof zodErrorsToMap>[0]);
      setErrors(map);
      setErrorStep(step);
      pushToast(
        "warning",
        `Complete Step ${step} required fields`,
        Object.values(map)[0] ?? "Please check highlighted fields."
      );
      return false;
    }

    setErrors({});
    setErrorStep(null);
    return true;
  };

  const handleNext = () => {
    if (!validateStep(currentStep)) return;
    const completed = draft.completedSteps.includes(currentStep)
      ? draft.completedSteps
      : [...draft.completedSteps, currentStep];
    onUpdateDraft({ completedSteps: completed });
    onRecordSnapshot(`Completed Step ${currentStep}`, "autosave");

    if (currentStep === 7) {
      openModal("lock-warning");
      return;
    }
    goToStep(Math.min(8, currentStep + 1));
  };

  const handleBack = () => {
    if (currentStep > 1) {
      goToStep(currentStep - 1);
    }
  };

  const handleConfirmFinalSubmit = async () => {
    setSubmitBusy(true);
    const res = await recruiterService.submitOnboarding(draft);
    setSubmitBusy(false);
    closeOverlay();
    const completed = Array.from(new Set([...draft.completedSteps, 1, 2, 3, 4, 5, 6, 7, 8]));
    onUpdateDraft({
      submittedAt: res.submittedAt,
      recruiterId: res.recruiterId,
      completedSteps: completed,
      currentStep: 8,
    });
    onRecordSnapshot("Onboarding submitted & payment locked", "manual", `Ledger ref ${res.ledgerRef}`);
    setUrlParams({ step: "8", modal: null });
    pushToast(
      "success",
      `Welcome ${draft.fullName.split(" ")[0]}! Profile active`,
      `Recruiter ID ${res.recruiterId} · Code ${res.referralCode} issued (SIMULATED).`
    );
  };

  const handlePreviewKit = (kit: KitMaterial) => {
    openDrawer("kit-preview", { kit: kit.id });
  };

  return (
    <div className="page-recr-onboard">
      {/* Compact Navy Header Strip */}
      <section className="wm-hero-strip mb-4">
        <div className="row g-3 align-items-center">
          <div className="col-12 col-lg-8">
            <div className="d-flex align-items-center flex-wrap gap-2 mb-2">
              <span
                className="badge rounded-pill"
                style={{ background: "rgba(255,176,32,0.2)", color: "var(--brand-accent)" }}
              >
                R-1 · Ground Team Enrollment
              </span>
              <SimulatedBadge label="Phase-1 Local Mock · DraftStore" />
            </div>
            <h2 className="fw-bold mb-1 text-white" style={{ fontSize: "clamp(1.35rem, 2.2vw, 1.85rem)" }}>
              Recruiter Onboarding Wizard
            </h2>
            <p className="text-white-50 mb-0 small" style={{ maxWidth: 620 }}>
              Complete all 8 steps to elect your commission model (<strong>{kes(500)}/head</strong> or{" "}
              <strong>{kes(350)}/mo</strong> abroad), lock your settlement details safely, and unlock your{" "}
              <code>WM-REF-…</code> invite code.
            </p>
          </div>

          <div className="col-12 col-lg-4">
            <div className="d-flex align-items-center justify-content-lg-end gap-3">
              <ProgressRing
                value={draft.submittedAt ? 100 : completenessPct}
                size={68}
                stroke={6}
                color={draft.submittedAt ? "var(--brand-secondary)" : "var(--brand-accent)"}
              />
              <div>
                <div className="fw-bold text-white small">
                  {draft.submittedAt ? "Verified & Ready" : `Step ${currentStep} of 8`}
                </div>
                <div className="text-white-50" style={{ fontSize: "0.74rem" }}>
                  Saved {relativeTime(draft.lastSavedAt)}
                </div>
                <button
                  type="button"
                  className="btn btn-link p-0 text-decoration-none fw-semibold mt-1"
                  style={{ color: "var(--brand-accent)", fontSize: "0.75rem" }}
                  onClick={() => openDrawer("draft-history")}
                >
                  View snapshots ({snapshots.length}) →
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Quick Overlay Tools Bar (Deep-linkable R-1 helpers) */}
      <div className="d-flex align-items-center gap-2 flex-wrap mb-3">
        <button type="button" className="wm-tool-pill" onClick={() => openModal("simulate-compare")}>
          <i className="bi bi-calculator text-primary" />
          Earnings Calculator
        </button>
        <button type="button" className="wm-tool-pill" onClick={() => openDrawer("eligibility")}>
          <i className="bi bi-globe2 text-success" />
          Eligibility Guide
        </button>
        <button type="button" className="wm-tool-pill" onClick={() => openDrawer("sample-recruits")}>
          <i className="bi bi-people text-primary" />
          Sample Pipeline (12)
        </button>
        <button type="button" className="wm-tool-pill" onClick={() => openModal("terms")}>
          <i className="bi bi-file-earmark-text text-secondary" />
          Terms H-8
        </button>
        <button type="button" className="wm-tool-pill" onClick={() => openModal("change-request")}>
          <i className="bi bi-shield-lock text-warning" />
          Change Request Wizard
        </button>
        <div className="ms-auto d-flex gap-2">
          <button
            type="button"
            className="wm-tool-pill"
            onClick={() => openModal("save-draft")}
          >
            <i className="bi bi-bookmark-check text-primary" />
            Save & continue later
          </button>
          <button
            type="button"
            className="wm-tool-pill"
            onClick={() => openModal("reset-draft")}
          >
            <i className="bi bi-arrow-counterclockwise text-danger" />
            Clear draft
          </button>
        </div>
      </div>

      {/* Horizontal (md+) / Vertical (sm) 8-Step Stepper */}
      <div className="wm-stepper-card mb-4">
        <Stepper
          steps={ONBOARD_STEPS}
          currentStep={currentStep}
          completedSteps={draft.completedSteps}
          errorStep={errorStep}
          allowJumpAll
          onSelectStep={(step) => goToStep(step)}
        />
      </div>

      {/* Main Responsive Grid: Step Form + Summary Rail */}
      <div className="row g-4 align-items-start">
        <div className="col-12 col-xl-8">
          <div className="wm-step-card">
            {currentStep === 1 && (
              <Step1Identity
                draft={draft}
                errors={errors}
                onChange={onUpdateDraft}
                onOpenKycScan={() => openModal("kyc-camera")}
              />
            )}
            {currentStep === 2 && (
              <Step2ContactRegion
                draft={draft}
                errors={errors}
                onChange={onUpdateDraft}
                onOpenOtpModal={() => openModal("otp-verify")}
                onOpenEligibilityDrawer={() => openDrawer("eligibility")}
              />
            )}
            {currentStep === 3 && (
              <Step3CommissionModel
                draft={draft}
                errors={errors}
                onChange={onUpdateDraft}
                onOpenCalculator={() => openModal("simulate-compare")}
                onOpenTerms={() => openModal("terms")}
              />
            )}
            {currentStep === 4 && (
              <Step4PaymentDetails
                draft={draft}
                errors={errors}
                onChange={onUpdateDraft}
                onOpenPinSetup={() => openModal("pin-setup")}
                onOpenChangeRequestPreview={() => openModal("change-request")}
              />
            )}
            {currentStep === 5 && (
              <Step5RecruitmentKit
                draft={draft}
                errors={errors}
                onChange={onUpdateDraft}
                onPreviewKit={handlePreviewKit}
                onOpenQrModal={() => openModal("code-qr")}
                onOpenEligibilityDrawer={() => openDrawer("eligibility")}
                onOpenSampleRecruits={() => openDrawer("sample-recruits")}
              />
            )}
            {currentStep === 6 && (
              <Step6Compliance
                draft={draft}
                errors={errors}
                onChange={onUpdateDraft}
                onOpenTerms={() => openModal("terms")}
              />
            )}
            {currentStep === 7 && (
              <Step7ReviewFinish
                draft={draft}
                errors={errors}
                onChange={onUpdateDraft}
                onJumpToStep={goToStep}
                onOpenChangeRequestPreview={() => openModal("change-request")}
              />
            )}
            {currentStep === 8 && (
              <Step8Complete
                draft={draft}
                onNavigate={onNavigate}
                onOpenQrModal={() => openModal("code-qr")}
                onOpenChangeRequest={() => openModal("change-request")}
                onRestartDemo={() => openModal("reset-draft")}
              />
            )}

            {/* Persistent Bottom Action Bar for Steps 1–7 */}
            {currentStep < 8 && (
              <div className="wm-action-bar">
                <div className="d-flex align-items-center gap-2">
                  <button
                    type="button"
                    className="wm-btn wm-btn-secondary"
                    onClick={handleBack}
                    disabled={currentStep === 1}
                  >
                    <i className="bi bi-arrow-left" />
                    Back
                  </button>
                  <button
                    type="button"
                    className="wm-btn wm-btn-ghost d-none d-sm-inline-flex"
                    onClick={() => openModal("save-draft")}
                  >
                    Save & continue later
                  </button>
                </div>

                <div className="d-flex align-items-center gap-2">
                  <span className="small text-secondary d-none d-md-inline wm-tabular">
                    Step {currentStep} / 8
                  </span>
                  <button
                    type="button"
                    className={`wm-btn ${currentStep === 7 ? "wm-btn-accent" : "wm-btn-primary"}`}
                    onClick={handleNext}
                  >
                    {currentStep === 7 ? (
                      <>
                        <i className="bi bi-lock-fill" />
                        Submit & Lock Payment Details
                      </>
                    ) : (
                      <>
                        Continue to Step {currentStep + 1}
                        <i className="bi bi-arrow-right" />
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Summary Rail (xl+) */}
        <aside className="col-12 col-xl-4">
          <div className="wm-rail-sticky d-flex flex-column gap-3">
            <CommissionBreakdown
              selectedModel={draft.commissionModel}
              solidCount={3}
              abroadActiveCount={3}
              referralActiveClients={13}
            />

            <div className="wm-card p-3">
              <div className="d-flex justify-content-between align-items-center mb-2">
                <span className="fw-bold small text-uppercase text-secondary">Quick Status</span>
                <span className="wm-tabular small fw-bold text-primary">{completenessPct}%</span>
              </div>
              <div className="d-flex flex-column gap-2 small">
                <div className="d-flex justify-content-between">
                  <span className="text-secondary">OTP Phone</span>
                  <span className={draft.phoneOtpVerified ? "text-success fw-semibold" : "text-warning fw-semibold"}>
                    {draft.phoneOtpVerified ? "Verified ✓" : "Optional demo"}
                  </span>
                </div>
                <div className="d-flex justify-content-between">
                  <span className="text-secondary">Wallet PIN</span>
                  <span className={draft.walletPinSet ? "text-success fw-semibold" : "text-danger fw-semibold"}>
                    {draft.walletPinSet ? "Set ••••" : "Required (S4)"}
                  </span>
                </div>
                <div className="d-flex justify-content-between">
                  <span className="text-secondary">Invite Code</span>
                  <code className="fw-bold">{draft.referralCode.slice(0, 18)}</code>
                </div>
                <div className="d-flex justify-content-between">
                  <span className="text-secondary">Kit Previewed</span>
                  <span className="wm-tabular fw-semibold">{draft.reviewedKitIds.length} / 4</span>
                </div>
                <div className="d-flex justify-content-between">
                  <span className="text-secondary">E-Sign Pad</span>
                  <span className={draft.signatureDataUrl ? "text-success fw-semibold" : "text-secondary"}>
                    {draft.signatureDataUrl ? "Signed ✓" : "Pending (S6)"}
                  </span>
                </div>
              </div>
            </div>

            <div className="wm-card p-3 border-start border-4" style={{ borderLeftColor: "var(--brand-navy)" }}>
              <div className="fw-bold small mb-1 d-flex align-items-center gap-2">
                <i className="bi bi-shield-lock-fill text-warning" />
                Need Help With Onboarding?
              </div>
              <p className="text-secondary small mb-2">
                Every control on this page is live. Try previewing the 12 sample Kenyan recruits or launching the 3-step Admin Change Request wizard.
              </p>
              <div className="d-flex gap-2 flex-wrap">
                <button
                  type="button"
                  className="wm-btn wm-btn-secondary wm-btn-sm"
                  onClick={() => openDrawer("sample-recruits")}
                >
                  Open Pipeline
                </button>
                <button
                  type="button"
                  className="wm-btn wm-btn-ghost wm-btn-sm"
                  onClick={() => onNavigate("/recruiter")}
                >
                  Preview R-2 Stub →
                </button>
              </div>
            </div>
          </div>
        </aside>
      </div>

      {/* Deep-Linkable Drawers & Modals */}
      <OnboardDrawers
        activeDrawer={activeDrawer}
        activeKitId={activeKitId}
        onSelectKitId={(id) => setUrlParams({ kit: id }, true)}
        onClose={closeOverlay}
        draft={draft}
        onUpdateDraft={onUpdateDraft}
        snapshots={snapshots}
        changeRequests={changeRequests}
        onJumpToStep={goToStep}
        onOpenChangeRequest={() => openModal("change-request")}
      />

      <OnboardModals
        activeModal={activeModal}
        onClose={closeOverlay}
        draft={draft}
        onUpdateDraft={onUpdateDraft}
        onConfirmSubmit={handleConfirmFinalSubmit}
        submitBusy={submitBusy}
        onResetConfirmed={(reason) => {
          onResetDraft(reason);
          setUrlParams({ step: "1", modal: null });
          pushToast("warning", "Draft cleared & restarted", `Logged audit reason: ${reason}`);
        }}
        onSaveDraftNamed={(label, remindSms) => {
          onRecordSnapshot(label, "manual", remindSms ? "Simulated SMS resume link queued." : undefined);
          pushToast(
            "success",
            `Snapshot "${label}" saved`,
            remindSms ? "SIMULATED SMS reminder sent with resume URL." : "Safe to reload anytime."
          );
        }}
        onAddChangeRequest={onAddChangeRequest}
      />
    </div>
  );
}
