// src/pages/recruiter/onboard/OnboardModals.tsx — 11 interactive modals & multi-step wizards for R-1
import { useEffect, useState } from "react";
import { generateRefCode, kes, maskAccount, maskPhone } from "../../../data/format";
import { KENYA_BANKS } from "../../../data/mockRecruiter";
import { useToast } from "../../../hooks/useToast";
import { changeRequestSchema } from "../../../schemas/onboardSchemas";
import { recruiterService } from "../../../services/recruiterService";
import type { ChangeRequestRecord, OnboardingDraft } from "../../../types/workmo";
import { ConfirmDialog, ModalShell } from "../../../components/shared/Overlays";
import { OTPInput, WalletPinPad } from "../../../components/shared/SecurityInputs";
import { MoneyBadge, SimulatedBadge } from "../../../components/shared/ChipsAndBadges";

export function OnboardModals({
  activeModal,
  onClose,
  draft,
  onUpdateDraft,
  onConfirmSubmit,
  submitBusy,
  onResetConfirmed,
  onSaveDraftNamed,
  onAddChangeRequest,
}: {
  activeModal: string;
  onClose: () => void;
  draft: OnboardingDraft;
  onUpdateDraft: (patch: Partial<OnboardingDraft>) => void;
  onConfirmSubmit: () => void;
  submitBusy: boolean;
  onResetConfirmed: (reason: string) => void;
  onSaveDraftNamed: (label: string, remindSms: boolean) => void;
  onAddChangeRequest: (req: ChangeRequestRecord) => void;
}) {
  const { pushToast } = useToast();

  // Terms tabs
  const [termsTab, setTermsTab] = useState<"per-head" | "recurring" | "clawback" | "dpa">("per-head");

  // Earnings Calculator state
  const [calcMonthlyRecruits, setCalcMonthlyRecruits] = useState(8);
  const [calcAbroadShare, setCalcAbroadShare] = useState(65);
  const [calcReferrals, setCalcReferrals] = useState(4);

  // OTP Modal state
  const [otpCode, setOtpCode] = useState("");
  const [otpSending, setOtpSending] = useState(false);
  const [otpRef, setOtpRef] = useState("");

  // Wallet PIN Setup state
  const [pinStage, setPinStage] = useState<"enter" | "confirm">("enter");
  const [pinFirst, setPinFirst] = useState("");
  const [pinConfirm, setPinConfirm] = useState("");
  const [pinError, setPinError] = useState("");

  // 3-step Change Request Wizard state
  const [crStep, setCrStep] = useState<1 | 2 | 3>(1);
  const [crField, setCrField] = useState<ChangeRequestRecord["field"]>("mpesaPhone");
  const [crValue, setCrValue] = useState("");
  const [crReason, setCrReason] = useState("");
  const [crError, setCrError] = useState("");
  const [crOtp, setCrOtp] = useState("");
  const [crBusy, setCrBusy] = useState(false);
  const [crReceipt, setCrReceipt] = useState<ChangeRequestRecord | null>(null);

  // Save draft modal state
  const [draftLabel, setDraftLabel] = useState("Evening continuation checkpoint");
  const [remindSms, setRemindSms] = useState(true);

  // OCR camera modal state
  const [ocrBusy, setOcrBusy] = useState(false);
  const [ocrResult, setOcrResult] = useState<{ fullName: string; nationalId: string; dob: string; confidence: number } | null>(null);

  useEffect(() => {
    if (activeModal === "pin-setup") {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- zip original pattern (workmo-recruiter-dashboard-build (2).zip)
      setPinStage("enter");
      setPinFirst("");
      setPinConfirm("");
      setPinError("");
    }
    if (activeModal === "change-request") {
      setCrStep(1);
      setCrError("");
      setCrOtp("");
      setCrReceipt(null);
    }
    if (activeModal === "otp-verify") {
      setOtpCode("");
    }
  }, [activeModal]);

  const sendOtpNow = async () => {
    setOtpSending(true);
    const res = await recruiterService.sendOtpSimulated(draft.phone || "+254712000000");
    setOtpSending(false);
    setOtpRef(res.ref);
    pushToast("info", "SIMULATED SMS OTP issued", res.note);
  };

  // Calculator math
  const annualSolid = calcMonthlyRecruits * 12;
  const perHeadYear = annualSolid * 500;
  const abroadPerMonth = calcMonthlyRecruits * (calcAbroadShare / 100);
  // Cumulative recurring months over a 12-month ramp: m1=1x, m2=2x... sum(1..12)=78
  const recurringYear = Math.round(abroadPerMonth * 78 * 350);
  const referralYear = Math.round(calcReferrals * 2 * 50 * 12);

  const bank = KENYA_BANKS.find((b) => b.id === draft.bankId);

  return (
    <>
      {/* Modal 1: Terms H-8 Preview (Large Modal w/ Tabs) */}
      <ModalShell
        open={activeModal === "terms"}
        onClose={onClose}
        size="lg"
        title="WORKMO Recruiter Terms & Commission Disclosure (H-8)"
        subtitle="Plain-language summary of payout triggers, clawbacks, and DPA 2019 privacy duties."
        footer={
          <button type="button" className="wm-btn wm-btn-primary" onClick={onClose}>
            Understood & Close
          </button>
        }
      >
        <div className="wm-tabs mb-3">
          {[
            { id: "per-head", label: "Per-Head (500 KES)" },
            { id: "recurring", label: "Monthly Recurring" },
            { id: "clawback", label: "Clawback & Fraud" },
            { id: "dpa", label: "DPA 2019 Kenya" },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              className={`wm-tab-btn ${termsTab === t.id ? "is-active" : ""}`}
              onClick={() => setTermsTab(t.id as typeof termsTab)}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="small text-secondary" style={{ lineHeight: 1.7 }}>
          {termsTab === "per-head" && (
            <>
              <h6 className="fw-bold text-dark">Per-Head Placement Trigger ({kes(500)})</h6>
              <p>
                A recruit lead earns {kes(500)} once their status reaches <strong>solid</strong> — meaning the employer feed or verification team confirms the worker officially acquired a job. Simply registering or signing up does not trigger a payout.
              </p>
              <p>
                Recruiters on <strong>Instant-on-Solid</strong> receive simulated B2C settlement alerts right after verification; monthly-cycle recruiters receive aggregated batches on the last Friday of each month (EAT).
              </p>
            </>
          )}
          {termsTab === "recurring" && (
            <>
              <h6 className="fw-bold text-dark">Monthly Recurring Model ({kes(350)}/mo Abroad)</h6>
              <p>
                Recruiters electing the recurring model earn {kes(350)} per calendar month for every placed client who remains actively employed abroad (Gulf, Europe, UK, Canada, USA, Japan, Australia). Local Kenya placements earn a one-time {kes(500)} equivalence or bonus adjustment as published in R-4 Wallet.
              </p>
            </>
          )}
          {termsTab === "clawback" && (
            <>
              <h6 className="fw-bold text-dark">Zero-Bribe, Duplicate Leads & Clawbacks</h6>
              <p>
                WORKMO prohibits collecting cash fees from candidates. Submitting falsified IDs, duplicate accounts, or misrepresenting contract repayment obligations results in immediate commission clawback, account lock, and escalation to Compliance.
              </p>
            </>
          )}
          {termsTab === "dpa" && (
            <>
              <h6 className="fw-bold text-dark">Data Protection Act (DPA 2019 Kenya)</h6>
              <p>
                Recruiters act as authorized data intake agents. Personal details gathered in the field (phone numbers, county, ID scans) must never be traded or stored on unsecured public groups. Retain zero raw copies once uploaded into WORKMO.
              </p>
            </>
          )}
        </div>
      </ModalShell>

      {/* Modal 2: Earnings Calculator (Large Modal) */}
      <ModalShell
        open={activeModal === "simulate-compare"}
        onClose={onClose}
        size="lg"
        title="Commission Earnings Calculator (12-Month Forecast)"
        subtitle="Compare Per-Head (500 KES) vs Monthly Recurring (350 KES/mo abroad) side by side."
        headerBadge={<SimulatedBadge label="Illustrative Projection" />}
        footer={
          <>
            <button
              type="button"
              className="wm-btn wm-btn-secondary"
              onClick={() => {
                const winner = recurringYear > perHeadYear ? "recurring" : "per-head";
                onUpdateDraft({ commissionModel: winner });
                pushToast(
                  "success",
                  `Applied ${winner === "per-head" ? "Per-Head" : "Recurring"} model`,
                  "Updated your Step 3 election based on your forecast."
                );
                onClose();
              }}
            >
              Use Higher-Earning Model
            </button>
            <button type="button" className="wm-btn wm-btn-primary" onClick={onClose}>
              Done
            </button>
          </>
        }
      >
        <div className="row g-3 mb-4">
          <div className="col-12 col-md-4">
            <label className="wm-form-label d-flex justify-content-between">
              <span>Solid recruits / month</span>
              <strong className="wm-tabular text-primary">{calcMonthlyRecruits}</strong>
            </label>
            <input
              type="range"
              className="form-range"
              min={1}
              max={30}
              value={calcMonthlyRecruits}
              onChange={(e) => setCalcMonthlyRecruits(Number(e.target.value))}
            />
          </div>
          <div className="col-12 col-md-4">
            <label className="wm-form-label d-flex justify-content-between">
              <span>Abroad placement share</span>
              <strong className="wm-tabular text-primary">{calcAbroadShare}%</strong>
            </label>
            <input
              type="range"
              className="form-range"
              min={10}
              max={100}
              step={5}
              value={calcAbroadShare}
              onChange={(e) => setCalcAbroadShare(Number(e.target.value))}
            />
          </div>
          <div className="col-12 col-md-4">
            <label className="wm-form-label d-flex justify-content-between">
              <span>Referred recruiters</span>
              <strong className="wm-tabular text-primary">{calcReferrals}</strong>
            </label>
            <input
              type="range"
              className="form-range"
              min={0}
              max={20}
              value={calcReferrals}
              onChange={(e) => setCalcReferrals(Number(e.target.value))}
            />
          </div>
        </div>

        <div className="row g-3">
          <div className="col-12 col-md-6">
            <div className="wm-card-muted p-4 h-100 border">
              <div className="small fw-bold text-uppercase text-secondary mb-1">
                Per-Head (500 KES/solid)
              </div>
              <div className="wm-font-display fs-3 fw-bold wm-tabular text-primary mb-2">
                {kes(perHeadYear + referralYear)}
              </div>
              <div className="small text-secondary d-flex flex-column gap-1">
                <div className="d-flex justify-content-between">
                  <span>{annualSolid} solid placements</span>
                  <MoneyBadge amount={perHeadYear} />
                </div>
                <div className="d-flex justify-content-between">
                  <span>Referral bonus ({calcReferrals} agents)</span>
                  <MoneyBadge amount={referralYear} tone="projected" />
                </div>
              </div>
            </div>
          </div>

          <div className="col-12 col-md-6">
            <div
              className="wm-card-muted p-4 h-100 border"
              style={{ borderColor: "var(--brand-accent)", background: "var(--brand-accent-soft)" }}
            >
              <div className="small fw-bold text-uppercase mb-1" style={{ color: "#8A5300" }}>
                Monthly Recurring (350 KES/mo)
              </div>
              <div className="wm-font-display fs-3 fw-bold wm-tabular mb-2" style={{ color: "#78350F" }}>
                {kes(recurringYear + referralYear)}
              </div>
              <div className="small d-flex flex-column gap-1" style={{ color: "#78350F" }}>
                <div className="d-flex justify-content-between">
                  <span>Compounding abroad clients</span>
                  <MoneyBadge amount={recurringYear} tone="accent" />
                </div>
                <div className="d-flex justify-content-between">
                  <span>Referral bonus ({calcReferrals} agents)</span>
                  <MoneyBadge amount={referralYear} tone="projected" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </ModalShell>

      {/* Modal 3: Phone OTP Verification (Small Modal) */}
      <ModalShell
        open={activeModal === "otp-verify"}
        onClose={onClose}
        size="sm"
        title="Verify Mobile Number (OTP)"
        subtitle={`Simulated Africa's Talking SMS to ${draft.phone || "+254..."}`}
        headerBadge={<SimulatedBadge label="SMS OTP · SIM" />}
        footer={
          <>
            <button type="button" className="wm-btn wm-btn-ghost" onClick={onClose}>
              Cancel
            </button>
            <button
              type="button"
              className="wm-btn wm-btn-primary"
              disabled={otpCode.length < 6}
              onClick={() => {
                onUpdateDraft({ phoneOtpVerified: true });
                pushToast("success", "Phone verified (SIMULATED)", `${draft.phone} confirmed via OTP ${otpCode}.`);
                onClose();
              }}
            >
              Verify Code
            </button>
          </>
        }
      >
        <div className="text-center mb-3">
          <button
            type="button"
            className="wm-btn wm-btn-secondary wm-btn-sm"
            onClick={sendOtpNow}
            disabled={otpSending}
          >
            {otpSending && <span className="spinner-border spinner-border-sm" />}
            <i className="bi bi-send" />
            {otpRef ? `Resend (${otpRef})` : "Send Simulated OTP"}
          </button>
          <div className="text-secondary small mt-2">
            Tip: enter <code>482910</code> or any 6 digits to simulate instant match.
          </div>
        </div>
        <OTPInput value={otpCode} onChange={setOtpCode} />
      </ModalShell>

      {/* Modal 4: Wallet PIN Pad Setup (Small Modal) */}
      <ModalShell
        open={activeModal === "pin-setup"}
        onClose={onClose}
        size="sm"
        title={pinStage === "enter" ? "Create 4-Digit Wallet PIN" : "Confirm Wallet PIN"}
        subtitle="Used inside R-4 Wallet before withdrawing commissions."
        footer={
          <button type="button" className="wm-btn wm-btn-ghost" onClick={onClose}>
            Cancel
          </button>
        }
      >
        {pinStage === "enter" ? (
          <WalletPinPad
            value={pinFirst}
            onChange={(val) => {
              setPinFirst(val);
              setPinError("");
            }}
            label="Tap 4 digits for your new Wallet PIN"
            onComplete={() => {
              setPinStage("confirm");
            }}
          />
        ) : (
          <WalletPinPad
            value={pinConfirm}
            onChange={(val) => {
              setPinConfirm(val);
              setPinError("");
            }}
            label="Re-enter the same 4 digits to confirm"
            onComplete={(confirmed) => {
              if (confirmed !== pinFirst) {
                setPinError("PINs did not match. Try again.");
                setPinConfirm("");
                return;
              }
              onUpdateDraft({ walletPinSet: true, walletPinMasked: "••••" });
              pushToast("success", "Wallet PIN secured", "4-digit PIN hashed locally (simulated vault).");
              onClose();
            }}
          />
        )}
        {pinError && (
          <div className="wm-form-error justify-content-center mt-3">
            <i className="bi bi-exclamation-circle" />
            {pinError}
          </div>
        )}
      </ModalShell>

      {/* Modal 5: 3-Step Admin Payment Change Request Wizard (Large Modal) */}
      <ModalShell
        open={activeModal === "change-request"}
        onClose={onClose}
        size="lg"
        title="Admin Payment-Details Change Request"
        subtitle="Locked-field workflow preview: Reason → 6-Digit OTP → Admin Review Queue."
        headerBadge={<SimulatedBadge label="3-Step Wizard" />}
        footer={
          crStep === 3 ? (
            <button type="button" className="wm-btn wm-btn-primary" onClick={onClose}>
              Done & Return
            </button>
          ) : (
            <>
              <button
                type="button"
                className="wm-btn wm-btn-ghost"
                onClick={() => (crStep === 1 ? onClose() : setCrStep(1))}
              >
                {crStep === 1 ? "Cancel" : "← Back"}
              </button>
              {crStep === 1 ? (
                <button
                  type="button"
                  className="wm-btn wm-btn-primary"
                  onClick={() => {
                    const parsed = changeRequestSchema.safeParse({
                      field: crField,
                      requestedValue: crValue,
                      reason: crReason,
                    });
                    if (!parsed.success) {
                      setCrError(parsed.error.issues[0]?.message ?? "Check inputs");
                      return;
                    }
                    setCrError("");
                    setCrStep(2);
                  }}
                >
                  Next: Verify OTP →
                </button>
              ) : (
                <button
                  type="button"
                  className="wm-btn wm-btn-navy"
                  disabled={crOtp.length < 6 || crBusy}
                  onClick={async () => {
                    setCrBusy(true);
                    const currentMasked =
                      crField === "mpesaPhone"
                        ? maskPhone(draft.mpesaPhone)
                        : crField === "bankAccount"
                        ? `${bank?.name ?? "Bank"} ${maskAccount(draft.bankAccountNumber)}`
                        : crField === "payoutForm"
                        ? draft.payoutForm
                        : "••••";
                    const receipt = await recruiterService.submitChangeRequest({
                      field: crField,
                      currentValueMasked: currentMasked,
                      requestedValue: crValue,
                      reason: crReason,
                      otpVerified: true,
                    });
                    setCrBusy(false);
                    setCrReceipt(receipt);
                    onAddChangeRequest(receipt);
                    setCrStep(3);
                    pushToast("success", `Change Request ${receipt.id} queued`, "Old payment details stay active until Admin approves.");
                  }}
                >
                  {crBusy && <span className="spinner-border spinner-border-sm" />}
                  Submit Request
                </button>
              )}
            </>
          )
        }
      >
        <div className="d-flex gap-2 mb-4">
          {["1. Field & Reason", "2. OTP Verify", "3. Receipt"].map((lbl, idx) => (
            <span
              key={lbl}
              className="wm-chip"
              style={{
                background: crStep === idx + 1 ? "var(--brand-primary)" : "var(--surface-2)",
                color: crStep === idx + 1 ? "#FFFFFF" : "var(--text-secondary)",
              }}
            >
              {lbl}
            </span>
          ))}
        </div>

        {crStep === 1 && (
          <div className="row g-3">
            <div className="col-12 col-md-5">
              <label className="wm-form-label" htmlFor="crField">Locked Field to Change</label>
              <select
                id="crField"
                className="wm-select"
                value={crField}
                onChange={(e) => setCrField(e.target.value as ChangeRequestRecord["field"])}
              >
                <option value="mpesaPhone">M-Pesa B2C Phone Line</option>
                <option value="bankAccount">Settlement Bank Account</option>
                <option value="payoutForm">Payout Schedule Form</option>
                <option value="walletPin">Wallet PIN Reset</option>
              </select>
            </div>
            <div className="col-12 col-md-7">
              <label className="wm-form-label" htmlFor="crVal">Proposed New Value</label>
              <input
                id="crVal"
                type="text"
                className="wm-input"
                placeholder="e.g. +254799112233 or Equity 01234567890"
                value={crValue}
                onChange={(e) => setCrValue(e.target.value)}
              />
            </div>
            <div className="col-12">
              <label className="wm-form-label" htmlFor="crReason">Reason for Change (Admin Audited)</label>
              <textarea
                id="crReason"
                rows={3}
                className="wm-textarea"
                placeholder="e.g. SIM line replaced after losing phone; Safaricom replacement letter attached in R-8."
                value={crReason}
                onChange={(e) => setCrReason(e.target.value)}
              />
            </div>
            {crError && (
              <div className="col-12 wm-form-error">
                <i className="bi bi-exclamation-circle" />
                {crError}
              </div>
            )}
          </div>
        )}

        {crStep === 2 && (
          <div className="text-center py-2">
            <p className="small text-secondary mb-3">
              Confirm ownership of your active line ({maskPhone(draft.phone)}) before routing <strong>{crValue}</strong> to the Admin approval queue.
            </p>
            <OTPInput value={crOtp} onChange={setCrOtp} />
            <div className="text-secondary small mt-3">
              Old payout account remains active until Admin approves. (Any 6 digits simulate OTP.)
            </div>
          </div>
        )}

        {crStep === 3 && crReceipt && (
          <div className="text-center py-3">
            <i className="bi bi-check-circle-fill text-success display-5 d-block mb-2" />
            <h5 className="fw-bold mb-1">Queued in Admin Review (Simulated)</h5>
            <code className="d-inline-block px-3 py-1 rounded bg-light text-dark fw-bold mb-2">
              {crReceipt.id}
            </code>
            <p className="small text-secondary mx-auto mb-0" style={{ maxWidth: 420 }}>
              Request recorded in your local Draft & Audit drawer. Zero money routing changes take effect until Compliance / Admin co-signs.
            </p>
          </div>
        )}
      </ModalShell>

      {/* Modal 6: Referral Code & QR Poster */}
      <ModalShell
        open={activeModal === "code-qr"}
        onClose={onClose}
        size="md"
        title="Shareable Invite Code & QR Poster"
        subtitle="Prospective recruits scan this code to attach automatically to your pipeline."
        footer={
          <>
            <button
              type="button"
              className="wm-btn wm-btn-secondary"
              onClick={() => {
                const next = generateRefCode(draft.fullName, draft.homeCounty);
                onUpdateDraft({ referralCode: next });
                pushToast("info", "Regenerated invite code", next);
              }}
            >
              Regenerate
            </button>
            <button
              type="button"
              className="wm-btn wm-btn-primary"
              onClick={() => {
                navigator.clipboard?.writeText(draft.referralCode).catch(() => {});
                pushToast("success", "Invite code copied", draft.referralCode);
              }}
            >
              Copy {draft.referralCode}
            </button>
          </>
        }
      >
        <div className="text-center p-3 wm-card-muted rounded-4">
          <div
            className="mx-auto mb-3 p-3 bg-white rounded-3 d-inline-block shadow-sm border"
            aria-label={`QR code for ${draft.referralCode}`}
          >
            {/* Deterministic crisp SVG QR-style vector */}
            <svg width="152" height="152" viewBox="0 0 21 21" fill="#0A2540">
              <rect x="0" y="0" width="7" height="7" />
              <rect x="1" y="1" width="5" height="5" fill="#fff" />
              <rect x="2" y="2" width="3" height="3" />
              <rect x="14" y="0" width="7" height="7" />
              <rect x="15" y="1" width="5" height="5" fill="#fff" />
              <rect x="16" y="2" width="3" height="3" />
              <rect x="0" y="14" width="7" height="7" />
              <rect x="1" y="15" width="5" height="5" fill="#fff" />
              <rect x="2" y="16" width="3" height="3" />
              <rect x="9" y="1" width="2" height="2" />
              <rect x="9" y="5" width="3" height="2" />
              <rect x="8" y="9" width="2" height="2" />
              <rect x="11" y="9" width="3" height="2" />
              <rect x="16" y="9" width="2" height="3" />
              <rect x="2" y="9" width="3" height="2" />
              <rect x="9" y="13" width="2" height="3" />
              <rect x="13" y="13" width="3" height="2" />
              <rect x="17" y="15" width="3" height="3" fill="#FFB020" />
              <rect x="13" y="17" width="2" height="3" />
              <rect x="9" y="18" width="3" height="2" />
            </svg>
          </div>
          <div className="wm-font-display fw-bold fs-4 text-primary wm-tabular">
            {draft.referralCode}
          </div>
          <div className="small text-secondary mt-1">
            workmo.co.ke/apply?ref={draft.referralCode}
          </div>
        </div>
      </ModalShell>

      {/* Modal 7: KYC ID OCR Scan Preview */}
      <ModalShell
        open={activeModal === "kyc-camera"}
        onClose={onClose}
        size="md"
        title="Kenyan National ID OCR Scanner"
        subtitle="Extract legal name, 8-digit ID, and date of birth cleanly."
        headerBadge={<SimulatedBadge label="OCR · Phase 2" />}
        footer={
          <>
            <button type="button" className="wm-btn wm-btn-ghost" onClick={onClose}>
              Cancel
            </button>
            <button
              type="button"
              className="wm-btn wm-btn-primary"
              disabled={ocrBusy}
              onClick={async () => {
                setOcrBusy(true);
                const res = await recruiterService.scanIdOcrSimulated("kenya-id-front.jpg");
                setOcrBusy(false);
                setOcrResult({
                  fullName: res.fullName,
                  nationalId: res.nationalId,
                  dob: res.dateOfBirth,
                  confidence: res.confidence,
                });
                onUpdateDraft({
                  fullName: res.fullName,
                  nationalId: res.nationalId,
                  dateOfBirth: res.dateOfBirth,
                  idScanVerified: true,
                });
                pushToast("success", "ID OCR simulated (97.4% match)", "Identity fields synced to Step 1.");
              }}
            >
              {ocrBusy && <span className="spinner-border spinner-border-sm" />}
              Run Simulated Scan
            </button>
          </>
        }
      >
        <div
          className="p-4 rounded-3 text-center mb-3 border border-dashed"
          style={{ background: "var(--surface-2)", borderColor: "var(--border-strong)" }}
        >
          <i className="bi bi-person-vcard display-4 text-primary d-block mb-2" />
          <div className="fw-semibold small">Align front of Kenyan National ID</div>
          <div className="text-secondary" style={{ fontSize: "0.75rem" }}>
            No image leaves your browser in Phase 1. Click &quot;Run Simulated Scan&quot; to test OCR autofill.
          </div>
        </div>
        {ocrResult && (
          <div className="wm-card-muted p-3 rounded-3 small">
            <div className="fw-bold text-success mb-1">
              <i className="bi bi-patch-check-fill me-1" />
              Extracted ({ocrResult.confidence}% confidence)
            </div>
            <div>Name: <strong>{ocrResult.fullName}</strong></div>
            <div>ID Number: <strong className="wm-tabular">{ocrResult.nationalId}</strong></div>
            <div>Date of Birth: <strong>{ocrResult.dob}</strong></div>
          </div>
        )}
      </ModalShell>

      {/* Modal 8: Save & Continue Later */}
      <ConfirmDialog
        open={activeModal === "save-draft"}
        onClose={onClose}
        title="Save Draft & Continue Later"
        description="Your progress across all 8 steps is saved in localStorage draftStore and tied to your current URL step."
        confirmLabel="Save Snapshot"
        confirmTone="primary"
        onConfirm={() => {
          onSaveDraftNamed(draftLabel.trim() || "Manual checkpoint", remindSms);
          onClose();
        }}
      >
        <div className="mb-3">
          <label className="wm-form-label" htmlFor="snapLabel">Checkpoint label</label>
          <input
            id="snapLabel"
            type="text"
            className="wm-input"
            value={draftLabel}
            onChange={(e) => setDraftLabel(e.target.value)}
          />
        </div>
        <div className="form-check">
          <input
            id="remindSms"
            type="checkbox"
            className="form-check-input"
            checked={remindSms}
            onChange={(e) => setRemindSms(e.target.checked)}
          />
          <label className="form-check-label small" htmlFor="remindSms">
            Send SIMULATED SMS resume link to {maskPhone(draft.phone)}
          </label>
        </div>
      </ConfirmDialog>

      {/* Modal 9: Reset Draft (Requires Reason!) */}
      <ConfirmDialog
        open={activeModal === "reset-draft"}
        onClose={onClose}
        title="Clear Draft & Restart Onboarding?"
        description="This wipes all entered values across Steps 1–7 and logs a reset snapshot in your audit drawer."
        confirmLabel="Clear Draft"
        confirmTone="danger"
        requireReason
        reasonLabel="Audit reason for clearing draft"
        reasonPlaceholder="e.g. Testing blank onboarding flow or correcting wrong ID profile…"
        onConfirm={(reason) => {
          onResetConfirmed(reason);
          onClose();
        }}
      />

      {/* Modal 10: Final Payment Lock Warning Confirmation */}
      <ConfirmDialog
        open={activeModal === "lock-warning"}
        onClose={onClose}
        title="Lock Payment Details & Finish?"
        description="Once you confirm, your M-Pesa payout line, settlement bank account, and payout schedule lock permanently."
        confirmLabel="Confirm & Submit R-1"
        confirmTone="navy"
        busy={submitBusy}
        onConfirm={onConfirmSubmit}
      >
        <div className="wm-card-muted p-3 rounded-3 small">
          <div><strong>M-Pesa:</strong> <span className="wm-tabular">{draft.mpesaPhone}</span></div>
          <div><strong>Bank:</strong> {bank?.name} · <span className="wm-tabular">{maskAccount(draft.bankAccountNumber)}</span></div>
          <div><strong>Schedule:</strong> {draft.payoutForm === "instant" ? "Instant-on-Solid" : "Monthly Cycle"}</div>
          <div><strong>Invite Code:</strong> <code>{draft.referralCode}</code></div>
        </div>
      </ConfirmDialog>

      {/* Modal 11: Emergency SOS Protocol Modal */}
      <ModalShell
        open={activeModal === "sos-info"}
        onClose={onClose}
        size="md"
        title="WORKMO Emergency & SOS Protocol"
        subtitle="Always reachable across every worker and recruiter dashboard."
        headerBadge={
          <span className="badge rounded-pill" style={{ background: "var(--brand-sos)", color: "#fff" }}>
            24/7 SOS
          </span>
        }
        footer={
          <>
            <button type="button" className="wm-btn wm-btn-ghost" onClick={onClose}>
              Close
            </button>
            <button
              type="button"
              className="wm-btn wm-btn-danger"
              onClick={() => {
                pushToast(
                  "warning",
                  "SIMULATED SOS test logged",
                  "Real emergency dispatch notifies SOS Ops, agent & consulate in Phase 2."
                );
                onClose();
              }}
            >
              <i className="bi bi-broadcast" />
              Test Dispatch Alert (Sim)
            </button>
          </>
        }
      >
        <div className="p-3 rounded-3 mb-3 border border-danger bg-danger bg-opacity-10 small">
          <strong>If a placed worker is in danger abroad:</strong> Tell them to press the crimson SOS button in their Jobs/Finance dashboard immediately. WORKMO dispatches local agent coordination, emergency contact alerts, and embassy reference.
        </div>
        <div className="row g-2 small">
          <div className="col-6">
            <div className="wm-card-muted p-2 rounded">
              <div className="text-secondary">Kenya Emergency Line</div>
              <div className="fw-bold wm-tabular">+254 800 721 911 (Sim)</div>
            </div>
          </div>
          <div className="col-6">
            <div className="wm-card-muted p-2 rounded">
              <div className="text-secondary">Gulf Desk WhatsApp</div>
              <div className="fw-bold wm-tabular">+966 50 000 0911 (Sim)</div>
            </div>
          </div>
        </div>
      </ModalShell>
    </>
  );
}
