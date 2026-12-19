// src/pages/recruiter/settings/DeleteAccountWizardModal.tsx — S7/S8: 4-Step Delete Account Wizard (?delete=1&step=1..4)
import { useEffect, useState } from "react";
import { fmtDate, kes, maskPhone } from "../../../data/format";
import {
  deleteAccountStep2Schema,
  deleteAccountStep4Schema,
  settingsZodToMap,
  type SettingsErrorMap,
} from "../../../schemas/settingsSchemas";
import { recruiterService } from "../../../services/recruiterService";
import { useToast } from "../../../hooks/useToast";
import type { OnboardingDraft, RecruiterRoute, SecurityState } from "../../../types/workmo";
import { ModalShell } from "../../../components/shared/Overlays";
import { Stepper, type StepDefinition } from "../../../components/shared/Stepper";
import { OTPInput } from "../../../components/shared/SecurityInputs";
import { SimulatedBadge } from "../../../components/shared/ChipsAndBadges";

const DELETE_STEPS: StepDefinition[] = [
  { number: 1, label: "Impact Check", shortLabel: "Impact", icon: "bi-exclamation-triangle" },
  { number: 2, label: "Reason & Export", shortLabel: "Reason", icon: "bi-chat-text" },
  { number: 3, label: "Verify OTP", shortLabel: "OTP", icon: "bi-shield-check" },
  { number: 4, label: "Final Confirm", shortLabel: "Confirm", icon: "bi-trash" },
];

export function DeleteAccountWizardModal({
  open,
  onClose,
  stepParam,
  onStepChange,
  draft,
  availableBalanceKes,
  pendingPayoutsKes,
  activeRecruitsCount,
  onOpenExport,
  onNavigate,
  onSubmitted,
}: {
  open: boolean;
  onClose: () => void;
  stepParam?: string;
  onStepChange: (step: number) => void;
  draft: OnboardingDraft;
  availableBalanceKes: number;
  pendingPayoutsKes: number;
  activeRecruitsCount: number;
  onOpenExport: () => void;
  onNavigate: (route: RecruiterRoute, params?: Record<string, string>) => void;
  onSubmitted: (nextSecurity: SecurityState) => void;
}) {
  const { pushToast } = useToast();
  const [reason, setReason] = useState("");
  const [otp, setOtp] = useState("");
  const [otpRef, setOtpRef] = useState("");
  const [otpSending, setOtpSending] = useState(false);
  const [confirmPhrase, setConfirmPhrase] = useState("");
  const [ackLoss, setAckLoss] = useState(false);
  const [completed, setCompleted] = useState<number[]>([]);
  const [errors, setErrors] = useState<SettingsErrorMap>({});
  const [errorStep, setErrorStep] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [receipt, setReceipt] = useState<{ ref: string; scheduledAt: string } | null>(null);

  const parsed = Number(stepParam);
  const step = Number.isFinite(parsed) && parsed >= 1 && parsed <= 4 ? parsed : 1;

  useEffect(() => {
    if (open) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- zip original pattern (workmo-recruiter-dashboard-build (2).zip)
      setReason("");
      setOtp("");
      setOtpRef("");
      setConfirmPhrase("");
      setAckLoss(false);
      setCompleted([]);
      setErrors({});
      setErrorStep(null);
      setReceipt(null);
    }
  }, [open]);

  const validate = (s: number): boolean => {
    if (s === 2) {
      const res = deleteAccountStep2Schema.safeParse({ reason });
      if (!res.success) {
        setErrors(settingsZodToMap(res.error));
        setErrorStep(2);
        return false;
      }
    }
    if (s === 3) {
      if (!/^\d{6}$/.test(otp)) {
        setErrors({ otp: "Enter the 6-digit SMS OTP code to continue" });
        setErrorStep(3);
        return false;
      }
    }
    if (s === 4) {
      const res = deleteAccountStep4Schema.safeParse({ confirmPhrase, ackLoss });
      if (!res.success) {
        setErrors(settingsZodToMap(res.error));
        setErrorStep(4);
        return false;
      }
    }
    setErrors({});
    setErrorStep(null);
    return true;
  };

  const handleNext = () => {
    if (!validate(step)) return;
    setCompleted((prev) => (prev.includes(step) ? prev : [...prev, step]));
    if (step < 4) onStepChange(step + 1);
  };

  const handleSubmit = async () => {
    for (const s of [2, 3, 4]) {
      if (!validate(s)) {
        onStepChange(s);
        return;
      }
    }
    setBusy(true);
    try {
      const nextSec = await recruiterService.requestAccountDeletionSimulated(reason);
      setReceipt({
        ref: nextSec.deleteRequestRef ?? "DEL-SIM-00001",
        scheduledAt: nextSec.deleteScheduledAt ?? new Date().toISOString(),
      });
      setCompleted([1, 2, 3, 4]);
      onSubmitted(nextSec);
      pushToast(
        "warning",
        `Deletion scheduled (${nextSec.deleteRequestRef})`,
        "14-day cooling-off grace period active. Cancel anytime in R-9 S8 (SIMULATED)."
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      size="lg"
      title={receipt ? "Deletion Request Queued (SIMULATED)" : "Close & Delete Recruiter Account"}
      subtitle={
        receipt
          ? "Nothing is permanently deleted immediately — you have a 14-day grace period to cancel."
          : "4-step DPA 2019 closure flow. Requires 6-digit SMS OTP and explicit phrase confirmation."
      }
      headerBadge={
        <SimulatedBadge label={receipt ? "14-Day Grace" : `Step ${step} of 4 · Danger`} />
      }
      footer={
        receipt ? (
          <button type="button" className="wm-btn wm-btn-primary" onClick={onClose}>
            Done &amp; Return to Settings
          </button>
        ) : (
          <div className="d-flex justify-content-between align-items-center w-100 flex-wrap gap-2">
            <button
              type="button"
              className="wm-btn wm-btn-ghost"
              disabled={busy}
              onClick={() => (step === 1 ? onClose() : onStepChange(step - 1))}
            >
              {step === 1 ? "Cancel" : "← Back"}
            </button>
            {step === 4 ? (
              <button type="button" className="wm-btn wm-btn-danger" disabled={busy} onClick={handleSubmit}>
                {busy && <span className="spinner-border spinner-border-sm" />}
                <i className="bi bi-trash3-fill" />
                Schedule Account Deletion (SIM)
              </button>
            ) : (
              <button type="button" className="wm-btn wm-btn-primary" onClick={handleNext}>
                Continue →
              </button>
            )}
          </div>
        )
      }
    >
      <div className="page-recr-settings">
        {receipt ? (
          <div className="text-center py-3">
            <i className="bi bi-hourglass-split text-warning display-5 d-block mb-2" />
            <h5 className="fw-bold mb-1">14-Day Cooling-Off Period Started</h5>
            <code className="d-inline-block px-3 py-1 rounded bg-light text-dark fw-bold mb-2">
              {receipt.ref}
            </code>
            <p className="small text-secondary mx-auto mb-0" style={{ maxWidth: 460 }}>
              Scheduled deletion date: <strong>{fmtDate(receipt.scheduledAt, true)}</strong>. Under Kenya DPA 2019 &amp; KRA tax law, double-entry ledger &amp; compliance audit records are retained in anonymised archive for 7 years.
            </p>
          </div>
        ) : (
          <>
            <div className="mb-4">
              <Stepper
                steps={DELETE_STEPS}
                currentStep={step}
                completedSteps={completed}
                errorStep={errorStep}
                onSelectStep={(s) => onStepChange(s)}
              />
            </div>

            {step === 1 && (
              <div className="d-flex flex-column gap-3 wm-reveal">
                <div className="p-3 rounded-3 border border-danger small">
                  <div className="fw-bold text-danger mb-1">
                    <i className="bi bi-exclamation-octagon-fill me-1" />
                    Before closing your account, review what happens:
                  </div>
                  <ul className="mb-0 ps-3 text-secondary">
                    <li>Your <code>{draft.referralCode}</code> code deactivates for new referrals after the 14-day grace period.</li>
                    <li>Recruits you already introduced remain safely supported by WORKMO — they do not lose applications.</li>
                    <li>Financial ledger &amp; KYC records stay locked for 7 years per Kenyan statutory tax &amp; AML rules.</li>
                  </ul>
                </div>

                <div className="row g-2 small text-center">
                  <div className="col-4">
                    <div className="wm-card-muted p-3 rounded-3">
                      <div className="text-secondary" style={{ fontSize: "0.7rem" }}>Wallet Balance</div>
                      <div className="fw-bold wm-font-display wm-tabular mt-1">{kes(availableBalanceKes)}</div>
                    </div>
                  </div>
                  <div className="col-4">
                    <div className="wm-card-muted p-3 rounded-3">
                      <div className="text-secondary" style={{ fontSize: "0.7rem" }}>Pending Payouts</div>
                      <div className="fw-bold wm-font-display wm-tabular mt-1">{kes(pendingPayoutsKes)}</div>
                    </div>
                  </div>
                  <div className="col-4">
                    <div className="wm-card-muted p-3 rounded-3">
                      <div className="text-secondary" style={{ fontSize: "0.7rem" }}>Active Recruits</div>
                      <div className="fw-bold wm-font-display wm-tabular mt-1">{activeRecruitsCount}</div>
                    </div>
                  </div>
                </div>

                {availableBalanceKes > 0 && (
                  <div className="wm-card-muted p-3 rounded-3 small d-flex justify-content-between align-items-center flex-wrap gap-2">
                    <span className="text-secondary">
                      Tip: withdraw your remaining <strong>{kes(availableBalanceKes)}</strong> to your locked M-Pesa line before deletion completes.
                    </span>
                    <button
                      type="button"
                      className="wm-btn wm-btn-secondary wm-btn-sm"
                      onClick={() => onNavigate("/recruiter/wallet", { withdraw: "1" })}
                    >
                      Withdraw in R-4 →
                    </button>
                  </div>
                )}
              </div>
            )}

            {step === 2 && (
              <div className="d-flex flex-column gap-3 wm-reveal">
                <div className="wm-card-muted p-3 rounded-3 small d-flex justify-content-between align-items-center flex-wrap gap-2">
                  <span>
                    <i className="bi bi-download text-primary me-1" />
                    <strong>Want a copy of your data first?</strong> Export your DPA 2019 archive (profile, recruits, payouts &amp; audit).
                  </span>
                  <button type="button" className="wm-btn wm-btn-secondary wm-btn-sm" onClick={onOpenExport}>
                    Export Data →
                  </button>
                </div>

                <div>
                  <label className="wm-form-label" htmlFor="del-reason">
                    Reason for closing account <span className="text-danger">*</span>
                  </label>
                  <textarea
                    id="del-reason"
                    rows={3}
                    className={`wm-textarea ${errors.reason ? "is-invalid" : ""}`}
                    placeholder="e.g. Stepping down from field recruitment due to relocation / full-time employment…"
                    value={reason}
                    onChange={(e) => {
                      setReason(e.target.value);
                      if (errors.reason) setErrors({});
                    }}
                  />
                  {errors.reason && <div className="wm-form-error">{errors.reason}</div>}
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="text-center py-2 wm-reveal">
                <p className="small text-secondary mb-2">
                  Confirm ownership of <strong>{maskPhone(draft.phone || "+254712849201")}</strong> with a 6-digit SMS OTP.
                </p>
                <button
                  type="button"
                  className="wm-btn wm-btn-secondary wm-btn-sm mb-3"
                  disabled={otpSending}
                  onClick={async () => {
                    setOtpSending(true);
                    try {
                      const res = await recruiterService.sendOtpSimulated(draft.phone || "+254712849201");
                      setOtpRef(res.ref);
                      pushToast("info", "SIMULATED OTP sent", res.note);
                    } finally {
                      setOtpSending(false);
                    }
                  }}
                >
                  {otpSending && <span className="spinner-border spinner-border-sm" />}
                  <i className="bi bi-send" />
                  {otpRef ? `Resend (${otpRef})` : "Send SIMULATED SMS OTP"}
                </button>
                <OTPInput
                  value={otp}
                  onChange={(v) => {
                    setOtp(v);
                    if (errors.otp) setErrors({});
                  }}
                />
                {errors.otp && <div className="wm-form-error justify-content-center mt-2">{errors.otp}</div>}
                <div className="text-secondary small mt-3">Enter <code>482910</code> or any 6 digits to simulate verification.</div>
              </div>
            )}

            {step === 4 && (
              <div className="d-flex flex-column gap-3 wm-reveal">
                <div className="wm-card-muted p-3 rounded-3 small">
                  <div><strong>Account:</strong> {draft.fullName} ({draft.recruiterId ?? "WM-RCT-0412"})</div>
                  <div><strong>Reason:</strong> {reason}</div>
                  <div><strong>OTP Status:</strong> Verified (SIMULATED)</div>
                </div>

                <div>
                  <label className="wm-form-label" htmlFor="del-phrase">
                    Type <code>DELETE MY ACCOUNT</code> to confirm <span className="text-danger">*</span>
                  </label>
                  <input
                    id="del-phrase"
                    type="text"
                    className={`wm-input ${errors.confirmPhrase ? "is-invalid" : ""}`}
                    placeholder="DELETE MY ACCOUNT"
                    value={confirmPhrase}
                    onChange={(e) => {
                      setConfirmPhrase(e.target.value);
                      if (errors.confirmPhrase) setErrors({});
                    }}
                  />
                  {errors.confirmPhrase && <div className="wm-form-error">{errors.confirmPhrase}</div>}
                </div>

                <div className={`p-3 rounded-3 border ${errors.ackLoss ? "border-danger" : ""}`}>
                  <div className="form-check">
                    <input
                      id="del-ack"
                      type="checkbox"
                      className="form-check-input"
                      checked={ackLoss}
                      onChange={(e) => setAckLoss(e.target.checked)}
                    />
                    <label className="form-check-label small fw-medium" htmlFor="del-ack">
                      I understand this starts a 14-day SIMULATED grace period after which my recruiter access closes while statutory ledger records stay retained for 7 years.
                    </label>
                  </div>
                  {errors.ackLoss && <div className="wm-form-error ms-4 mt-1">{errors.ackLoss}</div>}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </ModalShell>
  );
}
