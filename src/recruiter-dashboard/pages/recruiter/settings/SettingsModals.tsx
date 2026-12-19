// src/pages/recruiter/settings/SettingsModals.tsx — 10 deep-linkable modals & wizards for R-9 Settings
import { useEffect, useState } from "react";
import { KENYA_BANKS } from "../../../data/mockRecruiter";
import { kes, maskAccount, maskPhone } from "../../../data/format";
import {
  changePasswordSchema,
  dataExportSchema,
  modelChangeSchema,
  settingsPaymentChangeSchema,
  settingsZodToMap,
  type SettingsErrorMap,
} from "../../../schemas/settingsSchemas";
import { recruiterService } from "../../../services/recruiterService";
import { useToast } from "../../../hooks/useToast";
import type {
  ChangeRequestRecord,
  CommissionModel,
  CommissionModelChangeRequest,
  OnboardingDraft,
  SecurityState,
} from "../../../types/workmo";
import { ConfirmDialog, ModalShell } from "../../../components/shared/Overlays";
import { OTPInput, WalletPinPad } from "../../../components/shared/SecurityInputs";
import { SimulatedBadge } from "../../../components/shared/ChipsAndBadges";

export function SettingsModals({
  activeModal,
  draft,
  security,
  onClose,
  onUpdateDraft,
  onAddChangeRequest,
  onChanged,
}: {
  activeModal: string;
  draft: OnboardingDraft;
  security: SecurityState;
  onClose: () => void;
  onUpdateDraft: (patch: Partial<OnboardingDraft>) => void;
  onAddChangeRequest: (req: ChangeRequestRecord) => void;
  onChanged: () => void;
}) {
  const { pushToast } = useToast();
  const [busy, setBusy] = useState(false);

  const bank = KENYA_BANKS.find((b) => b.id === draft.bankId) ?? KENYA_BANKS[0];

  /* 1. Payment Change Request (3 steps) */
  const [crStep, setCrStep] = useState<1 | 2 | 3>(1);
  const [crField, setCrField] = useState<ChangeRequestRecord["field"]>("mpesaPhone");
  const [crValue, setCrValue] = useState("");
  const [crReason, setCrReason] = useState("");
  const [crOtp, setCrOtp] = useState("");
  const [crOtpRef, setCrOtpRef] = useState("");
  const [crErrors, setCrErrors] = useState<SettingsErrorMap>({});
  const [crReceipt, setCrReceipt] = useState<ChangeRequestRecord | null>(null);

  /* 2. Commission Model Change Request (3 steps) */
  const [mcStep, setMcStep] = useState<1 | 2 | 3>(1);
  const [mcModel, setMcModel] = useState<CommissionModel>(draft.commissionModel === "per-head" ? "recurring" : "per-head");
  const [mcReason, setMcReason] = useState("");
  const [mcAck, setMcAck] = useState(false);
  const [mcOtp, setMcOtp] = useState("");
  const [mcErrors, setMcErrors] = useState<SettingsErrorMap>({});
  const [mcReceipt, setMcReceipt] = useState<CommissionModelChangeRequest | null>(null);

  /* 3. Change Password */
  const [pwCur, setPwCur] = useState("");
  const [pwNew, setPwNew] = useState("");
  const [pwConf, setPwConf] = useState("");
  const [pwErrors, setPwErrors] = useState<SettingsErrorMap>({});

  /* 4. 2FA Wizard */
  const [tfStep, setTfStep] = useState<1 | 2>(1);
  const [tfEnabled, setTfEnabled] = useState(security.twoFactorEnabled);
  const [tfMethod, setTfMethod] = useState<"sms" | "authenticator">(security.twoFactorMethod);
  const [tfOtp, setTfOtp] = useState("");

  /* 5. Backup Codes */
  const [codesRevealed, setCodesRevealed] = useState(false);

  /* 6. Wallet PIN */
  const [pinStage, setPinStage] = useState<"enter" | "confirm">("enter");
  const [pinFirst, setPinFirst] = useState("");
  const [pinConfirm, setPinConfirm] = useState("");
  const [pinError, setPinError] = useState("");

  /* 7. Export Data */
  const [exFormat, setExFormat] = useState<"JSON" | "CSV" | "ZIP-SIM">("JSON");
  const [exMask, setExMask] = useState(true);
  const [exReason, setExReason] = useState("");
  const [exErrors, setExErrors] = useState<SettingsErrorMap>({});
  const [exReceipt, setExReceipt] = useState<{ ref: string; preview: string; recordsCount: number } | null>(null);

  /* 8. Model Compare */
  const [calcSolid, setCalcSolid] = useState(7);
  const [calcAbroadPct, setCalcAbroadPct] = useState(65);
  const [calcRefs, setCalcRefs] = useState(4);

  useEffect(() => {
    if (activeModal === "change-request") {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- zip original pattern (workmo-recruiter-dashboard-build (2).zip)
      setCrStep(1); setCrValue(""); setCrReason(""); setCrOtp(""); setCrOtpRef(""); setCrErrors({}); setCrReceipt(null);
    }
    if (activeModal === "model-change") {
      setMcStep(1); setMcModel(draft.commissionModel === "per-head" ? "recurring" : "per-head"); setMcReason(""); setMcAck(false); setMcOtp(""); setMcErrors({}); setMcReceipt(null);
    }
    if (activeModal === "change-password") {
      setPwCur(""); setPwNew(""); setPwConf(""); setPwErrors({});
    }
    if (activeModal === "two-factor") {
      setTfStep(1); setTfEnabled(security.twoFactorEnabled); setTfMethod(security.twoFactorMethod); setTfOtp("");
    }
    if (activeModal === "backup-codes") setCodesRevealed(false);
    if (activeModal === "wallet-pin") {
      setPinStage("enter"); setPinFirst(""); setPinConfirm(""); setPinError("");
    }
    if (activeModal === "export-data") {
      setExFormat("JSON"); setExMask(true); setExReason(""); setExErrors({}); setExReceipt(null);
    }
  }, [activeModal, draft.commissionModel, security.twoFactorEnabled, security.twoFactorMethod]);

  const pwStrength = [
    pwNew.length >= 8,
    /[A-Z]/.test(pwNew),
    /[a-z]/.test(pwNew),
    /\d/.test(pwNew),
    /[^A-Za-z0-9]/.test(pwNew),
  ].filter(Boolean).length;

  const perHeadYear = calcSolid * 12 * 500;
  const recurringYear = Math.round(calcSolid * (calcAbroadPct / 100) * 78 * 350);
  const refYear = calcRefs * 2 * 50 * 12;

  return (
    <div className="page-recr-settings">
      {/* 1. Payment Details Change Request (3 steps) */}
      <ModalShell
        open={activeModal === "change-request"}
        onClose={onClose}
        size="lg"
        title="Request Admin Payment-Details Change"
        subtitle="Locked since R-1: Reason → 6-Digit SMS OTP → Admin Review Queue (shared with R-1/R-4/R-8)."
        headerBadge={<SimulatedBadge label={`Step ${crStep} of 3`} />}
        footer={
          crStep === 3 ? (
            <button type="button" className="wm-btn wm-btn-primary" onClick={onClose}>Done</button>
          ) : (
            <>
              <button type="button" className="wm-btn wm-btn-ghost" disabled={busy} onClick={() => (crStep === 1 ? onClose() : setCrStep(1))}>
                {crStep === 1 ? "Cancel" : "← Back"}
              </button>
              {crStep === 1 ? (
                <button
                  type="button"
                  className="wm-btn wm-btn-primary"
                  onClick={() => {
                    const parsed = settingsPaymentChangeSchema.safeParse({ field: crField, requestedValue: crValue, reason: crReason });
                    if (!parsed.success) { setCrErrors(settingsZodToMap(parsed.error)); return; }
                    setCrErrors({}); setCrStep(2);
                  }}
                >
                  Next: Verify OTP →
                </button>
              ) : (
                <button
                  type="button"
                  className="wm-btn wm-btn-navy"
                  disabled={crOtp.length < 6 || busy}
                  onClick={async () => {
                    setBusy(true);
                    try {
                      const currentMasked =
                        crField === "mpesaPhone" ? maskPhone(draft.mpesaPhone || "+254712849201")
                          : crField === "bankAccount" ? `${bank.name} ${maskAccount(draft.bankAccountNumber || "128492044821")}`
                          : crField === "payoutForm" ? draft.payoutForm
                          : "••••";
                      const receipt = await recruiterService.submitChangeRequest({
                        field: crField,
                        currentValueMasked: currentMasked,
                        requestedValue: crValue.trim(),
                        reason: crReason.trim(),
                        otpVerified: true,
                      });
                      setCrReceipt(receipt);
                      onAddChangeRequest(receipt);
                      recruiterService.logSettingsPaymentChangeRequest(receipt.id, crField, crReason);
                      onChanged();
                      setCrStep(3);
                      pushToast("success", `Change Request ${receipt.id} queued`, "Existing details stay active until Admin approves.");
                    } finally {
                      setBusy(false);
                    }
                  }}
                >
                  {busy && <span className="spinner-border spinner-border-sm" />}
                  Submit to Admin Queue
                </button>
              )}
            </>
          )
        }
      >
        <div className="d-flex gap-2 mb-4 flex-wrap">
          {["1. Field & Reason", "2. 6-Digit OTP", "3. Receipt"].map((lbl, i) => (
            <span key={lbl} className="wm-chip" style={{ background: crStep === i + 1 ? "var(--brand-primary)" : "var(--surface-2)", color: crStep === i + 1 ? "var(--text-on-primary)" : "var(--text-secondary)" }}>{lbl}</span>
          ))}
        </div>
        {crStep === 1 && (
          <div className="row g-3">
            <div className="col-12 col-md-5">
              <label className="wm-form-label" htmlFor="rcr-f">Locked Field</label>
              <select id="rcr-f" className="wm-select" value={crField} onChange={(e) => setCrField(e.target.value as ChangeRequestRecord["field"])}>
                <option value="mpesaPhone">M-Pesa B2C Phone Line</option>
                <option value="bankAccount">Settlement Bank Account</option>
                <option value="payoutForm">Payout Form (Instant / Monthly)</option>
                <option value="walletPin">Wallet PIN Reset</option>
              </select>
            </div>
            <div className="col-12 col-md-7">
              <label className="wm-form-label" htmlFor="rcr-v">Proposed New Value</label>
              <input id="rcr-v" type="text" className={`wm-input ${crErrors.requestedValue ? "is-invalid" : ""}`} placeholder="e.g. +254799112233 or Equity 01234567890" value={crValue} onChange={(e) => setCrValue(e.target.value)} />
              {crErrors.requestedValue && <div className="wm-form-error">{crErrors.requestedValue}</div>}
            </div>
            <div className="col-12">
              <label className="wm-form-label" htmlFor="rcr-r">Reason for Change (Admin Audited)</label>
              <textarea id="rcr-r" rows={3} className={`wm-textarea ${crErrors.reason ? "is-invalid" : ""}`} placeholder="e.g. Replaced Safaricom SIM or changed settlement bank account…" value={crReason} onChange={(e) => setCrReason(e.target.value)} />
              {crErrors.reason && <div className="wm-form-error">{crErrors.reason}</div>}
            </div>
          </div>
        )}
        {crStep === 2 && (
          <div className="text-center py-2">
            <p className="small text-secondary mb-2">Verify ownership of <strong>{maskPhone(draft.phone || "+254712849201")}</strong>.</p>
            <button type="button" className="wm-btn wm-btn-secondary wm-btn-sm mb-3" onClick={async () => { const r = await recruiterService.sendOtpSimulated(draft.phone || "+254712849201"); setCrOtpRef(r.ref); pushToast("info", "SIMULATED OTP sent", r.note); }}>
              <i className="bi bi-send" /> {crOtpRef ? `Resend (${crOtpRef})` : "Send SIMULATED SMS OTP"}
            </button>
            <OTPInput value={crOtp} onChange={setCrOtp} />
            <div className="text-secondary small mt-3">Enter any 6 digits to simulate verification.</div>
          </div>
        )}
        {crStep === 3 && crReceipt && (
          <div className="text-center py-3">
            <i className="bi bi-check-circle-fill text-success display-5 d-block mb-2" />
            <h5 className="fw-bold mb-1">Queued in Admin Queue (SIMULATED)</h5>
            <code className="d-inline-block px-3 py-1 rounded bg-light text-dark fw-bold mb-2">{crReceipt.id}</code>
            <p className="small text-secondary mb-0">Old payment details stay active until Compliance (AD-12) approves.</p>
          </div>
        )}
      </ModalShell>

      {/* 2. Commission Model Change Request (3 steps) */}
      <ModalShell
        open={activeModal === "model-change"}
        onClose={onClose}
        size="lg"
        title="Request Commission Model Change"
        subtitle={`Current model: ${draft.commissionModel === "per-head" ? "Per-Head (KES 500/solid)" : "Monthly Recurring (KES 350/mo abroad)"}`}
        headerBadge={<SimulatedBadge label={`Step ${mcStep} of 3`} />}
        footer={
          mcStep === 3 ? (
            <button type="button" className="wm-btn wm-btn-primary" onClick={onClose}>Done</button>
          ) : (
            <>
              <button type="button" className="wm-btn wm-btn-ghost" disabled={busy} onClick={() => (mcStep === 1 ? onClose() : setMcStep(1))}>
                {mcStep === 1 ? "Cancel" : "← Back"}
              </button>
              {mcStep === 1 ? (
                <button
                  type="button"
                  className="wm-btn wm-btn-primary"
                  onClick={() => {
                    if (mcModel === draft.commissionModel) {
                      setMcErrors({ toModel: "Pick the alternate model to request a switch" });
                      return;
                    }
                    const parsed = modelChangeSchema.safeParse({ toModel: mcModel, reason: mcReason, acknowledged: mcAck });
                    if (!parsed.success) { setMcErrors(settingsZodToMap(parsed.error)); return; }
                    setMcErrors({}); setMcStep(2);
                  }}
                >
                  Next: Verify OTP →
                </button>
              ) : (
                <button
                  type="button"
                  className="wm-btn wm-btn-navy"
                  disabled={mcOtp.length < 6 || busy}
                  onClick={async () => {
                    setBusy(true);
                    try {
                      const req = await recruiterService.submitModelChangeRequestSimulated({
                        fromModel: draft.commissionModel,
                        toModel: mcModel,
                        reason: mcReason,
                      });
                      setMcReceipt(req);
                      onChanged();
                      setMcStep(3);
                      pushToast("success", `Model change ${req.id} queued`, `Takes effect ${req.effectiveCycle} if approved.`);
                    } finally {
                      setBusy(false);
                    }
                  }}
                >
                  {busy && <span className="spinner-border spinner-border-sm" />}
                  Submit Request
                </button>
              )}
            </>
          )
        }
      >
        {mcStep === 1 && (
          <div className="d-flex flex-column gap-3">
            <div className="row g-2">
              <div className="col-12 col-sm-6">
                <button type="button" className={`wm-pick-tile ${mcModel === "per-head" ? "is-selected" : ""}`} onClick={() => setMcModel("per-head")}>
                  <div className="fw-bold small">Per-Head ({kes(500)} / solid)</div>
                  <div className="text-secondary" style={{ fontSize: "0.72rem" }}>One-time credit immediately when a recruit acquires a job.</div>
                </button>
              </div>
              <div className="col-12 col-sm-6">
                <button type="button" className={`wm-pick-tile ${mcModel === "recurring" ? "is-selected" : ""}`} onClick={() => setMcModel("recurring")}>
                  <div className="fw-bold small">Monthly Recurring ({kes(350)} / mo)</div>
                  <div className="text-secondary" style={{ fontSize: "0.72rem" }}>Recurring monthly for every active abroad placement.</div>
                </button>
              </div>
            </div>
            {mcErrors.toModel && <div className="wm-form-error">{mcErrors.toModel}</div>}
            <div>
              <label className="wm-form-label" htmlFor="mc-reason">Reason for switching</label>
              <textarea id="mc-reason" rows={3} className={`wm-textarea ${mcErrors.reason ? "is-invalid" : ""}`} placeholder="e.g. Most of my pipeline now targets UK care & Gulf 2-year contracts…" value={mcReason} onChange={(e) => setMcReason(e.target.value)} />
              {mcErrors.reason && <div className="wm-form-error">{mcErrors.reason}</div>}
            </div>
            <div className={`p-3 rounded-3 border ${mcErrors.acknowledged ? "border-danger" : ""}`}>
              <div className="form-check">
                <input id="mc-ack" type="checkbox" className="form-check-input" checked={mcAck} onChange={(e) => setMcAck(e.target.checked)} />
                <label className="form-check-label small" htmlFor="mc-ack">
                  I understand model changes require Admin approval and apply starting the <strong>next monthly cycle (April 2026)</strong>. Existing vested credits remain unchanged.
                </label>
              </div>
              {mcErrors.acknowledged && <div className="wm-form-error ms-4 mt-1">{mcErrors.acknowledged}</div>}
            </div>
          </div>
        )}
        {mcStep === 2 && (
          <div className="text-center py-2">
            <p className="small text-secondary mb-3">Confirm switch request ({draft.commissionModel} → {mcModel}) with a 6-digit SMS OTP.</p>
            <OTPInput value={mcOtp} onChange={setMcOtp} />
            <div className="text-secondary small mt-3">Enter any 6 digits to simulate verification.</div>
          </div>
        )}
        {mcStep === 3 && mcReceipt && (
          <div className="text-center py-3">
            <i className="bi bi-check-circle-fill text-success display-5 d-block mb-2" />
            <h5 className="fw-bold mb-1">Request Queued (SIMULATED)</h5>
            <code className="d-inline-block px-3 py-1 rounded bg-light text-dark fw-bold mb-2">{mcReceipt.id}</code>
            <p className="small text-secondary mb-0">Effective cycle upon approval: {mcReceipt.effectiveCycle}.</p>
          </div>
        )}
      </ModalShell>

      {/* 3. Change Password Modal */}
      <ModalShell
        open={activeModal === "change-password"}
        onClose={onClose}
        size="sm"
        title="Change Account Password"
        subtitle="Minimum 8 chars with at least 1 uppercase letter and 1 digit."
        footer={
          <>
            <button type="button" className="wm-btn wm-btn-ghost" onClick={onClose} disabled={busy}>Cancel</button>
            <button
              type="button"
              className="wm-btn wm-btn-primary"
              disabled={busy}
              onClick={async () => {
                const parsed = changePasswordSchema.safeParse({ currentPassword: pwCur, newPassword: pwNew, confirmPassword: pwConf });
                if (!parsed.success) { setPwErrors(settingsZodToMap(parsed.error)); return; }
                setPwErrors({}); setBusy(true);
                try {
                  await recruiterService.changePasswordSimulated();
                  onChanged();
                  pushToast("success", "Password updated (SIMULATED)", "Logged to security audit trail.");
                  onClose();
                } finally {
                  setBusy(false);
                }
              }}
            >
              {busy && <span className="spinner-border spinner-border-sm" />}
              Update Password
            </button>
          </>
        }
      >
        <div className="d-flex flex-column gap-3">
          <div>
            <label className="wm-form-label" htmlFor="pw-cur">Current Password</label>
            <input id="pw-cur" type="password" className={`wm-input ${pwErrors.currentPassword ? "is-invalid" : ""}`} value={pwCur} onChange={(e) => setPwCur(e.target.value)} />
            {pwErrors.currentPassword && <div className="wm-form-error">{pwErrors.currentPassword}</div>}
          </div>
          <div>
            <label className="wm-form-label" htmlFor="pw-new">New Password</label>
            <input id="pw-new" type="password" className={`wm-input ${pwErrors.newPassword ? "is-invalid" : ""}`} value={pwNew} onChange={(e) => setPwNew(e.target.value)} />
            <div className="progress mt-2" style={{ height: 5, background: "var(--surface-3)" }}>
              <div
                className="progress-bar"
                style={{
                  width: `${(pwStrength / 5) * 100}%`,
                  background: pwStrength <= 2 ? "var(--brand-danger)" : pwStrength === 3 ? "var(--brand-warning)" : "var(--brand-secondary)",
                }}
              />
            </div>
            {pwErrors.newPassword && <div className="wm-form-error">{pwErrors.newPassword}</div>}
          </div>
          <div>
            <label className="wm-form-label" htmlFor="pw-conf">Confirm New Password</label>
            <input id="pw-conf" type="password" className={`wm-input ${pwErrors.confirmPassword ? "is-invalid" : ""}`} value={pwConf} onChange={(e) => setPwConf(e.target.value)} />
            {pwErrors.confirmPassword && <div className="wm-form-error">{pwErrors.confirmPassword}</div>}
          </div>
        </div>
      </ModalShell>

      {/* 4. Two-Factor Auth (2FA) 2-Step Wizard */}
      <ModalShell
        open={activeModal === "two-factor"}
        onClose={onClose}
        size="sm"
        title="Two-Factor Authentication (2FA)"
        subtitle="Required for withdrawals & locked field change requests."
        headerBadge={<SimulatedBadge label={`Step ${tfStep} of 2`} />}
        footer={
          <>
            <button type="button" className="wm-btn wm-btn-ghost" onClick={() => (tfStep === 1 ? onClose() : setTfStep(1))} disabled={busy}>
              {tfStep === 1 ? "Cancel" : "← Back"}
            </button>
            {tfStep === 1 ? (
              <button type="button" className="wm-btn wm-btn-primary" onClick={() => setTfStep(2)}>Next: Verify OTP →</button>
            ) : (
              <button
                type="button"
                className="wm-btn wm-btn-primary"
                disabled={tfOtp.length < 6 || busy}
                onClick={async () => {
                  setBusy(true);
                  try {
                    await recruiterService.updateTwoFactorSimulated(tfEnabled, tfMethod);
                    onChanged();
                    pushToast("success", tfEnabled ? `2FA enabled (${tfMethod.toUpperCase()})` : "2FA disabled", "Security score recalculated.");
                    onClose();
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                {busy && <span className="spinner-border spinner-border-sm" />}
                Save 2FA
              </button>
            )}
          </>
        }
      >
        {tfStep === 1 ? (
          <div className="d-flex flex-column gap-3">
            <div className="form-check form-switch">
              <input id="tf-en" type="checkbox" className="form-check-input" checked={tfEnabled} onChange={(e) => setTfEnabled(e.target.checked)} />
              <label className="form-check-label fw-semibold small" htmlFor="tf-en">Enable 2FA on sign-in &amp; money actions</label>
            </div>
            {tfEnabled && (
              <div className="d-flex flex-column gap-2">
                <button type="button" className={`wm-pick-tile ${tfMethod === "sms" ? "is-selected" : ""}`} onClick={() => setTfMethod("sms")}>
                  <div className="fw-bold small"><i className="bi bi-chat-dots me-1" />SMS OTP (Africa&apos;s Talking · SIM)</div>
                  <div className="text-secondary" style={{ fontSize: "0.72rem" }}>Sent to {maskPhone(draft.phone || "+254712849201")}</div>
                </button>
                <button type="button" className={`wm-pick-tile ${tfMethod === "authenticator" ? "is-selected" : ""}`} onClick={() => setTfMethod("authenticator")}>
                  <div className="fw-bold small"><i className="bi bi-shield-lock me-1" />Authenticator App (TOTP · SIM)</div>
                  <div className="text-secondary" style={{ fontSize: "0.72rem" }}>Google / Microsoft Authenticator</div>
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="text-center py-2">
            <p className="small text-secondary mb-3">Enter any 6 digits to simulate 2FA confirmation.</p>
            <OTPInput value={tfOtp} onChange={setTfOtp} />
          </div>
        )}
      </ModalShell>

      {/* 5. Backup Recovery Codes Modal */}
      <ModalShell
        open={activeModal === "backup-codes"}
        onClose={onClose}
        size="sm"
        title="One-Time Recovery Codes"
        subtitle="Use any code once if you lose access to your SIM or authenticator."
        footer={
          <>
            <button
              type="button"
              className="wm-btn wm-btn-secondary wm-btn-sm"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  await recruiterService.regenerateBackupCodesSimulated();
                  onChanged();
                  setCodesRevealed(true);
                  pushToast("warning", "Backup codes regenerated", "Previous 10 codes invalidated (SIMULATED).");
                } finally {
                  setBusy(false);
                }
              }}
            >
              Regenerate
            </button>
            <button
              type="button"
              className="wm-btn wm-btn-primary wm-btn-sm"
              onClick={() => {
                navigator.clipboard?.writeText(security.backupCodes.join("\n")).catch(() => {});
                pushToast("success", "10 backup codes copied", "Store offline in a safe place.");
              }}
            >
              Copy All
            </button>
          </>
        }
      >
        <div className="d-flex justify-content-end mb-2">
          <button type="button" className="btn btn-link btn-sm p-0 text-decoration-none" onClick={() => setCodesRevealed((v) => !v)}>
            <i className={`bi ${codesRevealed ? "bi-eye-slash" : "bi-eye"} me-1`} />
            {codesRevealed ? "Mask codes" : "Reveal codes"}
          </button>
        </div>
        <div className="wm-code-grid">
          {security.backupCodes.map((code) => (
            <div key={code} className="wm-backup-code">
              {codesRevealed ? code : "••••-••••"}
            </div>
          ))}
        </div>
      </ModalShell>

      {/* 6. Wallet PIN Setup / Reset */}
      <ModalShell
        open={activeModal === "wallet-pin"}
        onClose={onClose}
        size="sm"
        title={pinStage === "enter" ? "Set 4-Digit Wallet PIN" : "Confirm Wallet PIN"}
        subtitle="Required inside R-4 Payment Wallet alongside 2FA OTP."
        footer={<button type="button" className="wm-btn wm-btn-ghost" onClick={onClose}>Cancel</button>}
      >
        {pinStage === "enter" ? (
          <WalletPinPad value={pinFirst} onChange={(v) => { setPinFirst(v); setPinError(""); }} label="Tap 4 digits" onComplete={() => setPinStage("confirm")} />
        ) : (
          <WalletPinPad
            value={pinConfirm}
            onChange={(v) => { setPinConfirm(v); setPinError(""); }}
            label="Re-enter the same 4 digits"
            onComplete={(confirmed) => {
              if (confirmed !== pinFirst) { setPinError("PINs did not match. Try again."); setPinConfirm(""); return; }
              onUpdateDraft({ walletPinSet: true, walletPinMasked: "••••" });
              recruiterService.logWalletPinChanged();
              onChanged();
              pushToast("success", "Wallet PIN updated", "Hashed in simulated local vault.");
              onClose();
            }}
          />
        )}
        {pinError && <div className="wm-form-error justify-content-center mt-3">{pinError}</div>}
      </ModalShell>

      {/* 7. Revoke All Other Sessions Confirm */}
      <ConfirmDialog
        open={activeModal === "revoke-all"}
        onClose={onClose}
        title="Sign Out of All Other Devices?"
        description="Ends every active session except this browser. You'll need to re-verify with 2FA on those devices."
        confirmLabel="Sign Out Others"
        confirmTone="danger"
        requireReason
        busy={busy}
        reasonLabel="Security audit reason"
        reasonPlaceholder="e.g. Logged in briefly on a shared cyber laptop in Machakos…"
        onConfirm={async (reason) => {
          setBusy(true);
          try {
            const res = await recruiterService.revokeAllOtherSessionsSimulated(reason);
            onChanged();
            pushToast("warning", `Revoked ${res.count} session${res.count === 1 ? "" : "s"}`, "Only this device remains active.");
            onClose();
          } finally {
            setBusy(false);
          }
        }}
      />

      {/* 8. DPA 2019 Personal Data Export Modal */}
      <ModalShell
        open={activeModal === "export-data"}
        onClose={onClose}
        size="lg"
        title={exReceipt ? `Archive Ready (${exReceipt.ref})` : "Export Personal Data (DPA 2019)"}
        subtitle="Includes profile, recruits summary, payouts, referrals & audit metadata."
        headerBadge={<SimulatedBadge label={`${exFormat} · SIMULATED`} />}
        footer={
          exReceipt ? (
            <>
              <button type="button" className="wm-btn wm-btn-secondary" onClick={() => { navigator.clipboard?.writeText(exReceipt.preview).catch(() => {}); pushToast("success", "Archive copied", exReceipt.ref); }}>
                <i className="bi bi-clipboard" /> Copy Output
              </button>
              <button type="button" className="wm-btn wm-btn-primary" onClick={onClose}>Done</button>
            </>
          ) : (
            <>
              <button type="button" className="wm-btn wm-btn-ghost" onClick={onClose} disabled={busy}>Cancel</button>
              <button
                type="button"
                className="wm-btn wm-btn-primary"
                disabled={busy}
                onClick={async () => {
                  const parsed = dataExportSchema.safeParse({ format: exFormat, maskPhones: exMask, reason: exReason });
                  if (!parsed.success) { setExErrors(settingsZodToMap(parsed.error)); return; }
                  setExErrors({}); setBusy(true);
                  try {
                    const res = await recruiterService.exportPersonalDataSimulated({ draft, format: exFormat, maskPhones: exMask, reason: exReason });
                    setExReceipt(res);
                    onChanged();
                    pushToast("success", `SIMULATED archive ${res.ref}`, `${res.recordsCount} records indexed.`);
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                {busy && <span className="spinner-border spinner-border-sm" />}
                Generate Archive (SIM)
              </button>
            </>
          )
        }
      >
        {exReceipt ? (
          <div className="wm-code-preview">{exReceipt.preview}</div>
        ) : (
          <div className="row g-3">
            <div className="col-12 col-sm-6">
              <label className="wm-form-label" htmlFor="de-fmt">Format</label>
              <select id="de-fmt" className="wm-select" value={exFormat} onChange={(e) => setExFormat(e.target.value as typeof exFormat)}>
                <option value="JSON">JSON (machine-readable)</option>
                <option value="CSV">CSV Summary</option>
                <option value="ZIP-SIM">ZIP Bundle (preview JSON · SIM)</option>
              </select>
            </div>
            <div className="col-12 col-sm-6 d-flex align-items-end">
              <div className="form-check form-switch mb-2">
                <input id="de-mask" type="checkbox" className="form-check-input" checked={exMask} onChange={(e) => setExMask(e.target.checked)} />
                <label className="form-check-label small" htmlFor="de-mask">Mask phone numbers (recommended)</label>
              </div>
            </div>
            <div className="col-12">
              <label className="wm-form-label" htmlFor="de-reason">Audit Reason</label>
              <input id="de-reason" type="text" className={`wm-input ${exErrors.reason ? "is-invalid" : ""}`} placeholder="e.g. Personal DPA 2019 backup / annual KRA records" value={exReason} onChange={(e) => setExReason(e.target.value)} />
              {exErrors.reason && <div className="wm-form-error">{exErrors.reason}</div>}
            </div>
          </div>
        )}
      </ModalShell>

      {/* 9. Freeze / Unfreeze Account Confirm */}
      <ConfirmDialog
        open={activeModal === "freeze-account"}
        onClose={onClose}
        title={security.accountFrozen ? "Withdraw Account Freeze?" : "Request Account Freeze?"}
        description={
          security.accountFrozen
            ? "Removes your SIMULATED freeze hold and resumes normal access & payout availability."
            : "Temporarily pauses outgoing withdrawals and new logins while keeping your recruits and vested balance safe."
        }
        confirmLabel={security.accountFrozen ? "Unfreeze Account (SIM)" : "Submit Freeze Request (SIM)"}
        confirmTone={security.accountFrozen ? "success" : "danger"}
        requireReason={!security.accountFrozen}
        busy={busy}
        reasonLabel="Reason for freezing account"
        reasonPlaceholder="e.g. Lost field phone — pausing payouts until SIM replacement finishes…"
        onConfirm={async (reason) => {
          setBusy(true);
          try {
            if (security.accountFrozen) {
              await recruiterService.requestAccountUnfreezeSimulated();
              pushToast("success", "Account unfrozen (SIMULATED)", "Withdrawals & alerts restored.");
            } else {
              const res = await recruiterService.requestAccountFreezeSimulated(reason);
              pushToast("warning", `Freeze request ${res.freezeRef} queued`, "Withdrawals paused (SIMULATED).");
            }
            onChanged();
            onClose();
          } finally {
            setBusy(false);
          }
        }}
      />

      {/* 10. Commission Model Compare Calculator */}
      <ModalShell
        open={activeModal === "model-compare"}
        onClose={onClose}
        size="lg"
        title="Compare Commission Models (12-Month Forecast)"
        subtitle="Preview Per-Head (KES 500/solid) vs Monthly Recurring (KES 350/mo abroad) before submitting a change request."
        headerBadge={<SimulatedBadge label="Illustrative" />}
        footer={<button type="button" className="wm-btn wm-btn-primary" onClick={onClose}>Close</button>}
      >
        <div className="row g-3 mb-3 small">
          <div className="col-12 col-md-4">
            <label className="wm-form-label d-flex justify-content-between"><span>Solid / month</span><strong className="wm-tabular text-primary">{calcSolid}</strong></label>
            <input type="range" className="form-range" min={1} max={25} value={calcSolid} onChange={(e) => setCalcSolid(Number(e.target.value))} />
          </div>
          <div className="col-12 col-md-4">
            <label className="wm-form-label d-flex justify-content-between"><span>Abroad share</span><strong className="wm-tabular text-primary">{calcAbroadPct}%</strong></label>
            <input type="range" className="form-range" min={10} max={100} step={5} value={calcAbroadPct} onChange={(e) => setCalcAbroadPct(Number(e.target.value))} />
          </div>
          <div className="col-12 col-md-4">
            <label className="wm-form-label d-flex justify-content-between"><span>Referred agents</span><strong className="wm-tabular text-primary">{calcRefs}</strong></label>
            <input type="range" className="form-range" min={0} max={20} value={calcRefs} onChange={(e) => setCalcRefs(Number(e.target.value))} />
          </div>
        </div>
        <div className="row g-3">
          <div className="col-12 col-md-6">
            <div className="wm-model-box">
              <div className="small fw-bold text-uppercase text-secondary">Per-Head + Referrals</div>
              <div className="wm-font-display fs-3 fw-bold text-primary wm-tabular mt-1">{kes(perHeadYear + refYear)}</div>
              <div className="small text-secondary">Base {kes(perHeadYear)} · Refs {kes(refYear)}</div>
            </div>
          </div>
          <div className="col-12 col-md-6">
            <div className="wm-model-box wm-model-box--active">
              <div className="small fw-bold text-uppercase text-secondary">Monthly Recurring + Referrals</div>
              <div className="wm-font-display fs-3 fw-bold wm-tabular mt-1">{kes(recurringYear + refYear)}</div>
              <div className="small text-secondary">Base {kes(recurringYear)} · Refs {kes(refYear)}</div>
            </div>
          </div>
        </div>
      </ModalShell>
    </div>
  );
}
