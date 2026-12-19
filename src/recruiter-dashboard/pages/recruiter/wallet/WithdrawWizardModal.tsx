// src/pages/recruiter/wallet/WithdrawWizardModal.tsx — 4-Step Withdraw Wizard (?withdraw=1&step=1..4)
import { useEffect, useState } from "react";
import { KENYA_BANKS } from "../../../data/mockRecruiter";
import { fmtDate, kes, maskAccount, maskPhone } from "../../../data/format";
import {
  makeWithdrawAmountSchema,
  walletOtpStepSchema,
  walletPinStepSchema,
  walletZodToMap,
  type WalletErrorMap,
} from "../../../schemas/walletSchemas";
import { recruiterService } from "../../../services/recruiterService";
import { useToast } from "../../../hooks/useToast";
import type { OnboardingDraft, PayoutEntry, WalletSummary } from "../../../types/workmo";
import { ModalShell } from "../../../components/shared/Overlays";
import { Stepper, type StepDefinition } from "../../../components/shared/Stepper";
import { OTPInput, WalletPinPad } from "../../../components/shared/SecurityInputs";
import { MoneyBadge, SimulatedBadge } from "../../../components/shared/ChipsAndBadges";

const WITHDRAW_STEPS: StepDefinition[] = [
  { number: 1, label: "Amount & Rail", shortLabel: "Amount", icon: "bi-cash-stack" },
  { number: 2, label: "Wallet PIN", shortLabel: "PIN", icon: "bi-grid-3x3-gap" },
  { number: 3, label: "2FA OTP", shortLabel: "2FA OTP", icon: "bi-shield-check" },
  { number: 4, label: "Review & Authorise", shortLabel: "Confirm", icon: "bi-patch-check" },
];

export function WithdrawWizardModal({
  open,
  onClose,
  stepParam,
  onStepChange,
  initialAmount,
  initialRail,
  draft,
  summary,
  onUpdateDraft,
  onOpenChangeRequest,
  onSuccess,
  onOpenPayoutDrawer,
}: {
  open: boolean;
  onClose: () => void;
  stepParam?: string;
  onStepChange: (step: number) => void;
  initialAmount: string;
  initialRail: "mpesa" | "bank";
  draft: OnboardingDraft;
  summary: WalletSummary;
  onUpdateDraft: (patch: Partial<OnboardingDraft>) => void;
  onOpenChangeRequest: () => void;
  onSuccess: (result: { summary: WalletSummary; payout: PayoutEntry }) => void;
  onOpenPayoutDrawer: (payoutId: string) => void;
}) {
  const { pushToast } = useToast();
  const [rail, setRail] = useState<"mpesa" | "bank">(initialRail);
  const [amountStr, setAmountStr] = useState(initialAmount);
  const [note, setNote] = useState("");
  const [pin, setPin] = useState("");
  const [otp, setOtp] = useState("");
  const [otpRef, setOtpRef] = useState("");
  const [otpSending, setOtpSending] = useState(false);
  const [completedSteps, setCompletedSteps] = useState<number[]>([]);
  const [errors, setErrors] = useState<WalletErrorMap>({});
  const [errorStep, setErrorStep] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [receipt, setReceipt] = useState<PayoutEntry | null>(null);

  const parsedStep = Number(stepParam);
  const step = Number.isFinite(parsedStep) && parsedStep >= 1 && parsedStep <= 4 ? parsedStep : 1;

  useEffect(() => {
    if (open) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- zip original pattern (workmo-recruiter-dashboard-build (2).zip)
      setRail(initialRail);
      setAmountStr(initialAmount || "1500");
      setNote("");
      setPin("");
      setOtp("");
      setOtpRef("");
      setCompletedSteps([]);
      setErrors({});
      setErrorStep(null);
      setReceipt(null);
    }
  }, [open, initialAmount, initialRail]);

  const bank = KENYA_BANKS.find((b) => b.id === draft.bankId) ?? KENYA_BANKS[0];
  const mpesaMasked = maskPhone(draft.mpesaPhone || "+254712849201");
  const bankMasked = `${bank.name} · ${maskAccount(draft.bankAccountNumber || "128492044821")}`;
  const dailyRemaining = Math.max(0, summary.dailyLimitKes - summary.dailyUsedKes);
  const ceiling = Math.max(0, Math.min(summary.availableBalanceKes, dailyRemaining));
  const minKes = rail === "bank" ? 1000 : 500;
  const amountNum = Number(amountStr);
  const feeKes = rail === "bank" ? 50 : 0;
  const netKes = Number.isFinite(amountNum) && amountNum > feeKes ? amountNum - feeKes : 0;

  const validateStep = (s: number): boolean => {
    if (s === 1) {
      const schema = makeWithdrawAmountSchema(summary.availableBalanceKes, dailyRemaining, rail);
      const res = schema.safeParse({
        amountKes: Number(amountStr),
        rail,
        note,
      });
      if (!res.success) {
        setErrors(walletZodToMap(res.error));
        setErrorStep(1);
        return false;
      }
    }
    if (s === 2) {
      const res = walletPinStepSchema.safeParse({ pin });
      if (!res.success) {
        setErrors(walletZodToMap(res.error));
        setErrorStep(2);
        return false;
      }
    }
    if (s === 3) {
      const res = walletOtpStepSchema.safeParse({ otp });
      if (!res.success) {
        setErrors(walletZodToMap(res.error));
        setErrorStep(3);
        return false;
      }
    }
    setErrors({});
    setErrorStep(null);
    return true;
  };

  const handleNext = () => {
    if (!validateStep(step)) return;
    if (step === 2 && !draft.walletPinSet) {
      onUpdateDraft({ walletPinSet: true, walletPinMasked: "••••" });
    }
    setCompletedSteps((prev) => (prev.includes(step) ? prev : [...prev, step]));
    if (step < 4) onStepChange(step + 1);
  };

  const handleSendOtp = async () => {
    setOtpSending(true);
    try {
      const res = await recruiterService.sendOtpSimulated(draft.phone || "+254712849201");
      setOtpRef(res.ref);
      pushToast("info", "SIMULATED 2FA OTP issued", res.note);
    } finally {
      setOtpSending(false);
    }
  };

  const handleAuthorise = async () => {
    if (!validateStep(1)) { onStepChange(1); return; }
    if (!validateStep(2)) { onStepChange(2); return; }
    if (!validateStep(3)) { onStepChange(3); return; }

    setBusy(true);
    try {
      const res = await recruiterService.submitWithdrawalSimulated({
        amountKes: amountNum,
        rail,
        draft,
        note,
      });
      setReceipt(res.payout);
      setCompletedSteps([1, 2, 3, 4]);
      onSuccess({ summary: res.summary, payout: res.payout });
      pushToast(
        "info",
        `SIMULATED withdrawal queued (${res.payout.ref})`,
        `${kes(res.payout.amountKes)} held for ${res.payout.destination}. Not transmitted to live rails.`
      );
    } catch (err) {
      pushToast("danger", "Withdrawal blocked", err instanceof Error ? err.message : "Unable to submit");
    } finally {
      setBusy(false);
    }
  };

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      size="lg"
      title={receipt ? "Withdrawal Recorded (SIMULATED)" : "Withdraw Commissions"}
      subtitle={
        receipt
          ? "Double-entry ledger hold posted. Ready to wire Safaricom Daraja B2C / Bank EFT in Phase 2."
          : `Disburses strictly to your LOCKED settlement account · Wallet ${summary.walletId}`
      }
      headerBadge={
        <SimulatedBadge label={receipt ? "SIMULATED · Queued" : `Step ${step} of 4 · PIN + 2FA`} />
      }
      footer={
        receipt ? (
          <>
            <button
              type="button"
              className="wm-btn wm-btn-secondary"
              onClick={() => {
                navigator.clipboard?.writeText(`${receipt.ref} · ${kes(receipt.amountKes)}`).catch(() => {});
                pushToast("success", "Reference copied", receipt.ref);
              }}
            >
              <i className="bi bi-clipboard" />
              Copy Ref
            </button>
            <button
              type="button"
              className="wm-btn wm-btn-secondary"
              onClick={() => {
                const id = receipt.id;
                onClose();
                onOpenPayoutDrawer(id);
              }}
            >
              <i className="bi bi-receipt" />
              Open Receipt Drawer
            </button>
            <button type="button" className="wm-btn wm-btn-primary" onClick={onClose}>
              Done
            </button>
          </>
        ) : (
          <div className="d-flex align-items-center justify-content-between w-100 flex-wrap gap-2">
            <button
              type="button"
              className="wm-btn wm-btn-ghost"
              onClick={() => (step === 1 ? onClose() : onStepChange(step - 1))}
              disabled={busy}
            >
              {step === 1 ? "Cancel" : "← Back"}
            </button>
            <div className="d-flex align-items-center gap-2">
              {step === 4 ? (
                <button
                  type="button"
                  className="wm-btn wm-btn-accent"
                  onClick={handleAuthorise}
                  disabled={busy}
                >
                  {busy && <span className="spinner-border spinner-border-sm" aria-hidden="true" />}
                  <i className="bi bi-shield-lock-fill" />
                  Authorise Withdrawal (SIM)
                </button>
              ) : (
                <button
                  type="button"
                  className="wm-btn wm-btn-primary"
                  onClick={handleNext}
                  disabled={step === 1 && ceiling < minKes}
                >
                  Continue →
                </button>
              )}
            </div>
          </div>
        )
      }
    >
      <div className="page-recr-wallet">
        {receipt ? (
          <div className="wm-receipt-sheet wm-flash-received">
            <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 pb-3 mb-3 border-bottom">
              <div className="d-flex align-items-center gap-2">
                <i className="bi bi-cpu-fill fs-3 text-warning" />
                <div>
                  <div className="fw-bold">SIMULATED Disbursement Hold</div>
                  <div className="text-secondary small wm-tabular">
                    {fmtDate(receipt.date, true)}
                  </div>
                </div>
              </div>
              <span className="wm-st-chip wm-st-chip--sim">
                <i className="bi bi-hourglass-split" />
                SIMULATED · Pending
              </span>
            </div>

            <div className="row g-2 small mb-3">
              <div className="col-6 col-md-4">
                <div className="text-secondary" style={{ fontSize: "0.7rem" }}>Reference</div>
                <div className="fw-bold wm-tabular"><code>{receipt.ref}</code></div>
              </div>
              <div className="col-6 col-md-4">
                <div className="text-secondary" style={{ fontSize: "0.7rem" }}>Ledger Entry</div>
                <div className="fw-bold wm-tabular"><code>{receipt.ledgerRef}</code></div>
              </div>
              <div className="col-12 col-md-4">
                <div className="text-secondary" style={{ fontSize: "0.7rem" }}>Destination (Locked)</div>
                <div className="fw-bold wm-tabular">{receipt.destination}</div>
              </div>
              <div className="col-4">
                <div className="text-secondary" style={{ fontSize: "0.7rem" }}>Gross Amount</div>
                <div className="mt-1"><MoneyBadge amount={receipt.amountKes} /></div>
              </div>
              <div className="col-4">
                <div className="text-secondary" style={{ fontSize: "0.7rem" }}>Rail Fee</div>
                <div className="mt-1"><MoneyBadge amount={receipt.feeKes ?? 0} tone="neutral" /></div>
              </div>
              <div className="col-4">
                <div className="text-secondary" style={{ fontSize: "0.7rem" }}>Net Expected</div>
                <div className="mt-1"><MoneyBadge amount={receipt.netAmountKes ?? receipt.amountKes} tone="positive" /></div>
              </div>
            </div>

            <div className="wm-card-muted p-3 rounded-3 small text-secondary">
              <i className="bi bi-info-circle text-primary me-1" />
              <strong>Phase-1 preview notice:</strong> No real money moved to M-Pesa or {bank.name}. Your available balance has been reduced to reflect the hold, and you can test settlement from the row&apos;s <em>Actions</em> menu in S5 Payouts.
            </div>
          </div>
        ) : (
          <>
            <div className="mb-4">
              <Stepper
                steps={WITHDRAW_STEPS}
                currentStep={step}
                completedSteps={completedSteps}
                errorStep={errorStep}
                onSelectStep={(s) => onStepChange(s)}
              />
            </div>

            {step === 1 && (
              <div className="d-flex flex-column gap-3 wm-reveal">
                <div className="wm-lock-notice d-flex align-items-center justify-content-between flex-wrap gap-2">
                  <span>
                    <i className="bi bi-lock-fill me-1" />
                    Destinations are locked from R-1 onboarding to stop silent payout redirection.
                  </span>
                  <button
                    type="button"
                    className="btn btn-link btn-sm p-0 fw-bold text-decoration-none"
                    style={{ color: "inherit" }}
                    onClick={onOpenChangeRequest}
                  >
                    Request admin to change →
                  </button>
                </div>

                <div>
                  <label className="wm-form-label">Select Locked Settlement Rail</label>
                  <div className="row g-2">
                    <div className="col-12 col-md-6">
                      <button
                        type="button"
                        className={`wm-rail-tile ${rail === "mpesa" ? "is-selected" : ""}`}
                        onClick={() => {
                          setRail("mpesa");
                          setErrors({});
                        }}
                      >
                        <div className="d-flex justify-content-between align-items-center mb-1">
                          <span className="fw-bold small">
                            <i className="bi bi-phone-fill text-success me-1" />
                            M-Pesa Daraja B2C
                          </span>
                          <i className={`bi ${rail === "mpesa" ? "bi-check-circle-fill text-primary" : "bi-circle text-secondary"}`} />
                        </div>
                        <div className="fw-semibold wm-tabular small">{mpesaMasked}</div>
                        <div className="text-secondary" style={{ fontSize: "0.72rem" }}>
                          Fee: <strong>KES 0</strong> · Min KES 500 · Instant (SIM)
                        </div>
                      </button>
                    </div>
                    <div className="col-12 col-md-6">
                      <button
                        type="button"
                        className={`wm-rail-tile ${rail === "bank" ? "is-selected" : ""}`}
                        onClick={() => {
                          setRail("bank");
                          setErrors({});
                        }}
                      >
                        <div className="d-flex justify-content-between align-items-center mb-1">
                          <span className="fw-bold small">
                            <i className="bi bi-bank2 text-primary me-1" />
                            Bank EFT / PesaLink
                          </span>
                          <i className={`bi ${rail === "bank" ? "bi-check-circle-fill text-primary" : "bi-circle text-secondary"}`} />
                        </div>
                        <div className="fw-semibold wm-tabular small text-truncate">{bankMasked}</div>
                        <div className="text-secondary" style={{ fontSize: "0.72rem" }}>
                          Paybill {bank.paybill} · Fee: <strong>KES 50</strong> · Min KES 1,000
                        </div>
                      </button>
                    </div>
                  </div>
                </div>

                <div>
                  <div className="d-flex justify-content-between align-items-center mb-1 flex-wrap gap-1">
                    <label className="wm-form-label mb-0" htmlFor="wz-amount">
                      Withdrawal Amount (KES) <span className="text-danger">*</span>
                    </label>
                    <span className="small text-secondary wm-tabular">
                      Available: <strong>{kes(summary.availableBalanceKes)}</strong> · Daily left: <strong>{kes(dailyRemaining)}</strong>
                    </span>
                  </div>
                  <input
                    id="wz-amount"
                    type="number"
                    min={minKes}
                    step={50}
                    className={`wm-input wm-tabular fs-5 fw-bold ${errors.amountKes ? "is-invalid" : ""}`}
                    value={amountStr}
                    onChange={(e) => {
                      setAmountStr(e.target.value);
                      if (errors.amountKes) setErrors({});
                    }}
                  />
                  {errors.amountKes && (
                    <div className="wm-form-error">
                      <i className="bi bi-exclamation-circle" />
                      {errors.amountKes}
                    </div>
                  )}
                  <div className="d-flex flex-wrap gap-2 mt-2">
                    {[500, 1000, 2000, 3000].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        className="wm-preset-btn"
                        disabled={preset < minKes || preset > ceiling}
                        onClick={() => {
                          setAmountStr(String(preset));
                          setErrors({});
                        }}
                      >
                        {kes(preset)}
                      </button>
                    ))}
                    <button
                      type="button"
                      className="wm-preset-btn"
                      disabled={ceiling < minKes}
                      onClick={() => {
                        setAmountStr(String(ceiling));
                        setErrors({});
                      }}
                    >
                      Max ({kes(ceiling)})
                    </button>
                  </div>
                </div>

                <div>
                  <label className="wm-form-label" htmlFor="wz-note">Personal Reference Note (optional)</label>
                  <input
                    id="wz-note"
                    type="text"
                    className="wm-input"
                    placeholder="e.g. Field transport float — Eldoret drive"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                  />
                </div>

                <div className="wm-card-muted p-3 rounded-3 small d-flex flex-column gap-1">
                  <div className="d-flex justify-content-between">
                    <span className="text-secondary">Gross withdrawal</span>
                    <MoneyBadge amount={Number.isFinite(amountNum) ? Math.max(0, amountNum) : 0} />
                  </div>
                  <div className="d-flex justify-content-between">
                    <span className="text-secondary">Settlement fee ({rail === "mpesa" ? "subsidised" : "EFT flat"})</span>
                    <MoneyBadge amount={feeKes} />
                  </div>
                  <hr className="my-1 opacity-25" />
                  <div className="d-flex justify-content-between fw-bold">
                    <span>Net received at {rail === "mpesa" ? mpesaMasked : bank.name}</span>
                    <MoneyBadge amount={netKes} tone="positive" />
                  </div>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="wm-reveal py-2">
                {!draft.walletPinSet && (
                  <div className="wm-card-muted p-3 rounded-3 small text-secondary mb-3 text-center">
                    <i className="bi bi-key text-primary me-1" />
                    No 4-digit Wallet PIN was saved during R-1 onboarding yet. Tap any 4 digits below to set and verify your simulated PIN.
                  </div>
                )}
                <WalletPinPad
                  value={pin}
                  onChange={(val) => {
                    setPin(val);
                    if (errors.pin) setErrors({});
                  }}
                  label={`Enter 4-digit Wallet PIN to authorise ${kes(amountNum || 0)}`}
                  onComplete={() => {
                    if (!draft.walletPinSet) {
                      onUpdateDraft({ walletPinSet: true, walletPinMasked: "••••" });
                    }
                    setCompletedSteps((prev) => (prev.includes(2) ? prev : [...prev, 2]));
                    setErrors({});
                    onStepChange(3);
                  }}
                />
                {errors.pin && (
                  <div className="wm-form-error justify-content-center mt-3">
                    <i className="bi bi-exclamation-circle" />
                    {errors.pin}
                  </div>
                )}
              </div>
            )}

            {step === 3 && (
              <div className="wm-reveal text-center py-2">
                <p className="small text-secondary mb-3">
                  2FA verification required for every money-out movement. Request a simulated Africa&apos;s Talking SMS code to{" "}
                  <strong className="wm-tabular">{maskPhone(draft.phone || "+254712849201")}</strong>.
                </p>
                <button
                  type="button"
                  className="wm-btn wm-btn-secondary wm-btn-sm mb-3"
                  disabled={otpSending}
                  onClick={handleSendOtp}
                >
                  {otpSending && <span className="spinner-border spinner-border-sm" />}
                  <i className="bi bi-send" />
                  {otpRef ? `Resend OTP (${otpRef})` : "Send SIMULATED SMS OTP"}
                </button>
                <OTPInput
                  value={otp}
                  onChange={(val) => {
                    setOtp(val);
                    if (errors.otp) setErrors({});
                  }}
                />
                {errors.otp && (
                  <div className="wm-form-error justify-content-center mt-3">
                    <i className="bi bi-exclamation-circle" />
                    {errors.otp}
                  </div>
                )}
                <div className="text-secondary small mt-3">
                  Tip: enter <code>482910</code> or any 6 digits to simulate 2FA verification.
                </div>
              </div>
            )}

            {step === 4 && (
              <div className="wm-reveal d-flex flex-column gap-3">
                <div className="wm-receipt-sheet">
                  <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
                    <span className="fw-bold">Final Withdrawal Review</span>
                    <span className="wm-lock-badge">
                      <i className="bi bi-shield-check" />
                      PIN + 2FA Verified
                    </span>
                  </div>
                  <div className="row g-2 small">
                    <div className="col-6">
                      <div className="text-secondary">Source Wallet</div>
                      <div className="fw-bold wm-tabular">{summary.walletId}</div>
                    </div>
                    <div className="col-6">
                      <div className="text-secondary">Locked Destination</div>
                      <div className="fw-bold wm-tabular">{rail === "mpesa" ? mpesaMasked : bankMasked}</div>
                    </div>
                    <div className="col-6">
                      <div className="text-secondary">Account Holder</div>
                      <div className="fw-bold">{draft.bankAccountName || draft.fullName}</div>
                    </div>
                    <div className="col-6">
                      <div className="text-secondary">Rail &amp; ETA</div>
                      <div className="fw-bold">{rail === "mpesa" ? "M-Pesa B2C (Instant · SIM)" : "Bank EFT (Same day · SIM)"}</div>
                    </div>
                    <div className="col-4">
                      <div className="text-secondary">Gross</div>
                      <MoneyBadge amount={amountNum} />
                    </div>
                    <div className="col-4">
                      <div className="text-secondary">Fee</div>
                      <MoneyBadge amount={feeKes} />
                    </div>
                    <div className="col-4">
                      <div className="text-secondary">Net Payout</div>
                      <MoneyBadge amount={netKes} tone="positive" />
                    </div>
                  </div>
                </div>

                <div className="wm-card-muted p-3 rounded-3 small">
                  <div className="fw-bold text-uppercase text-secondary mb-1" style={{ fontSize: "0.7rem" }}>
                    Double-Entry Ledger Preview
                  </div>
                  <div className="wm-tabular text-secondary">
                    DR <code>WAL:{summary.walletId}</code> — {kes(amountNum)}
                    <br />
                    CR <code>{rail === "mpesa" ? "ESCROW:MPESA-B2C" : `ESCROW:EFT-${bank.paybill}`}</code> — {kes(amountNum)}
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </ModalShell>
  );
}
