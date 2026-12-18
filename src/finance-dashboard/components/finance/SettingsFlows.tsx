import { useEffect, useState } from "react";
import { Overlay } from "@/finance-dashboard/components/Overlay";
import { kes } from "@/finance-dashboard/data/format";
import type {
  ChangePinInput,
  IntegrationStatus,
  RepaymentDefaults,
  SecuritySettings,
  SetTwoFactorInput,
  SettingsChannelPref,
} from "@/finance-dashboard/types/finance";

function Stepper({ steps, current }: { steps: string[]; current: number }) {
  return (
    <div className={`wm-stepper ${steps.length === 4 ? "wm-stepper--four" : "wm-stepper--three"}`} aria-label={`Step ${current + 1} of ${steps.length}`}>
      {steps.map((label, idx) => (
        <span key={label} className={`wm-stepper__step ${idx === current ? "is-current" : ""} ${idx < current ? "is-done" : ""}`}>
          <span>{idx < current ? <i className="bi bi-check2" /> : idx + 1}</span>
          {label}
        </span>
      ))}
    </div>
  );
}

function ErrorText({ message }: { message: string }) {
  if (!message) return null;
  return <p className="wm-error"><i className="bi bi-exclamation-circle" aria-hidden="true" /> {message}</p>;
}

function OtpHint() {
  return <p className="wm-note"><i className="bi bi-info-circle" aria-hidden="true" /> SIMULATED · demo OTP is <strong>123456</strong>. No SMS is sent.</p>;
}

export function PinChangeWizard({
  open,
  onClose,
  onSubmit,
}: {
  open: boolean;
  onClose: () => void;
  onSubmit: (input: ChangePinInput) => Promise<void>;
}) {
  const [step, setStep] = useState(0);
  const [currentPin, setCurrentPin] = useState("");
  const [newPin, setNewPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [otp, setOtp] = useState("");
  const [coSign, setCoSign] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setStep(0);
    setCurrentPin("");
    setNewPin("");
    setConfirmPin("");
    setOtp("");
    setCoSign(true);
    setError("");
  }, [open]);

  const next = () => {
    setError("");
    if (step === 0) {
      if (!/^\d{4}$/.test(currentPin)) return setError("Enter your current 4-digit PIN.");
      if (!/^\d{4}$/.test(newPin)) return setError("New PIN must be 4 digits.");
      if (newPin === currentPin) return setError("New PIN must differ from the current PIN.");
      if (/^(\d)\1{3}$/.test(newPin)) return setError("Avoid four identical digits.");
      if (confirmPin !== newPin) return setError("PIN confirmation does not match.");
    }
    if (step === 2 && otp !== "123456") return setError("Use demo OTP 123456 in this simulated preview.");
    setStep((s) => s + 1);
  };

  const submit = async () => {
    setError("");
    setBusy(true);
    try {
      await onSubmit({ currentPin, newPin, otp, adminCoSign: coSign });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "PIN change failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Overlay open={open} title="Change wallet PIN" eyebrow="S1 · money security · 4 steps" description="PIN rotation is 2FA-gated and logged. Co-sign is simulated." size="md" onClose={onClose} className="page-fin-settings">
      <Stepper steps={["New PIN", "Co-sign", "Verify", "Confirm"]} current={step} />
      {step === 0 && (
        <div className="row g-3">
          <div className="col-12">
            <label className="wm-label-text" htmlFor="wm-pin-current">Current PIN</label>
            <input id="wm-pin-current" type="password" inputMode="numeric" maxLength={4} className="form-control wm-input wm-pin" value={currentPin} onChange={(e) => setCurrentPin(e.target.value.replace(/\D/g, ""))} placeholder="••••" />
          </div>
          <div className="col-md-6">
            <label className="wm-label-text" htmlFor="wm-pin-new">New PIN</label>
            <input id="wm-pin-new" type="password" inputMode="numeric" maxLength={4} className="form-control wm-input wm-pin" value={newPin} onChange={(e) => setNewPin(e.target.value.replace(/\D/g, ""))} placeholder="••••" />
          </div>
          <div className="col-md-6">
            <label className="wm-label-text" htmlFor="wm-pin-confirm">Repeat new PIN</label>
            <input id="wm-pin-confirm" type="password" inputMode="numeric" maxLength={4} className="form-control wm-input wm-pin" value={confirmPin} onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, ""))} placeholder="••••" />
          </div>
        </div>
      )}
      {step === 1 && (
        <label className="wm-switch-row">
          <span><strong>Require admin co-sign (4-eyes)</strong><small>Finance team approval is recorded for PIN rotation.</small></span>
          <input type="checkbox" className="form-check-input" checked={coSign} onChange={(e) => setCoSign(e.target.checked)} />
        </label>
      )}
      {step === 2 && (
        <div>
          <label className="wm-label-text" htmlFor="wm-pin-otp">6-digit verification code</label>
          <input id="wm-pin-otp" inputMode="numeric" maxLength={6} className="form-control wm-input wm-pin" value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))} placeholder="123456" />
          <OtpHint />
        </div>
      )}
      {step === 3 && (
        <div>
          <dl className="wm-review">
            <div><dt>PIN</dt><dd>•••• → •••• (4 digits)</dd></div>
            <div><dt>2FA</dt><dd>Verified with demo OTP</dd></div>
            <div><dt>Co-sign</dt><dd>{coSign ? "Requested (SIMULATED)" : "Not requested"}</dd></div>
          </dl>
          <p className="wm-note"><i className="bi bi-shield-lock" aria-hidden="true" /> SIMULATED · no real credential is stored. The audit log records this action.</p>
        </div>
      )}
      <ErrorText message={error} />
      <div className="wm-modal-actions">
        <button type="button" className="btn wm-btn wm-btn--ghost" onClick={() => (step === 0 ? onClose() : setStep(step - 1))}>{step === 0 ? "Cancel" : "Back"}</button>
        {step < 3 ? (
          <button type="button" className="btn wm-btn wm-btn--primary" onClick={next}>Continue <i className="bi bi-arrow-right" aria-hidden="true" /></button>
        ) : (
          <button type="button" className="btn wm-btn wm-btn--primary" disabled={busy} onClick={() => void submit()}>
            {busy ? <><span className="wm-spin" /> Saving</> : "Rotate PIN"}
          </button>
        )}
      </div>
    </Overlay>
  );
}

export function TwoFactorWizard({
  open,
  security,
  onClose,
  onSubmit,
}: {
  open: boolean;
  security: SecuritySettings;
  onClose: () => void;
  onSubmit: (input: SetTwoFactorInput) => Promise<void>;
}) {
  const [step, setStep] = useState(0);
  const [enabled, setEnabled] = useState(security.twoFactorEnabled);
  const [method, setMethod] = useState<"authenticator" | "sms">(security.twoFactorMethod === "sms" ? "sms" : "authenticator");
  const [otp, setOtp] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setStep(0);
    setEnabled(security.twoFactorEnabled);
    setMethod(security.twoFactorMethod === "sms" ? "sms" : "authenticator");
    setOtp("");
    setError("");
  }, [open, security]);

  const submit = async () => {
    setError("");
    if (otp !== "123456") {
      setError("Use demo OTP 123456 in this simulated preview.");
      return;
    }
    setBusy(true);
    try {
      await onSubmit({ enabled, method, otp });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update 2FA.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Overlay open={open} title="Two-factor authentication" eyebrow="S1 · 2-step verification" size="md" onClose={onClose} className="page-fin-settings">
      <Stepper steps={["Status", "Method", "Verify"]} current={step} />
      {step === 0 && (
        <div className="wm-option-grid">
          {([true, false] as const).map((value) => (
            <button key={String(value)} type="button" className={`wm-option ${enabled === value ? "is-selected" : ""}`} onClick={() => setEnabled(value)}>
              <span className="wm-icon-tile wm-tone-blue"><i className={`bi ${value ? "bi-shield-check" : "bi-shield"}`} aria-hidden="true" /></span>
              <span className="wm-option__copy"><strong>{value ? "Keep 2FA on" : "Turn 2FA off"}</strong><small>{value ? "Recommended for payouts" : "PIN still required"}</small></span>
              <span className="wm-radio" />
            </button>
          ))}
        </div>
      )}
      {step === 1 && enabled && (
        <div className="wm-option-grid">
          {(["authenticator", "sms"] as const).map((m) => (
            <button key={m} type="button" className={`wm-option ${method === m ? "is-selected" : ""}`} onClick={() => setMethod(m)}>
              <span className="wm-icon-tile wm-tone-green"><i className={`bi ${m === "authenticator" ? "bi-qr-code" : "bi-chat-dots"}`} aria-hidden="true" /></span>
              <span className="wm-option__copy"><strong>{m === "authenticator" ? "Authenticator app" : "SMS code"}</strong><small>{m === "authenticator" ? "TOTP on your handset" : "Africa's Talking · SIMULATED"}</small></span>
              <span className="wm-radio" />
            </button>
          ))}
        </div>
      )}
      {step === 1 && !enabled && <p className="wm-body-text">Money actions still need your wallet PIN and, where gated, an admin co-sign.</p>}
      {step === 2 && (
        <div>
          <label className="wm-label-text" htmlFor="wm-2fa-otp">6-digit code</label>
          <input id="wm-2fa-otp" inputMode="numeric" maxLength={6} className="form-control wm-input wm-pin" value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))} placeholder="123456" />
          <OtpHint />
        </div>
      )}
      <ErrorText message={error} />
      <div className="wm-modal-actions">
        <button type="button" className="btn wm-btn wm-btn--ghost" onClick={() => (step === 0 ? onClose() : setStep(step - 1))}>{step === 0 ? "Cancel" : "Back"}</button>
        {step < 2 ? (
          <button type="button" className="btn wm-btn wm-btn--primary" onClick={() => setStep(step + 1)}>Continue <i className="bi bi-arrow-right" aria-hidden="true" /></button>
        ) : (
          <button type="button" className="btn wm-btn wm-btn--primary" disabled={busy} onClick={() => void submit()}>
            {busy ? <><span className="wm-spin" /> Saving</> : enabled ? "Enable 2FA" : "Disable 2FA"}
          </button>
        )}
      </div>
    </Overlay>
  );
}

export function LimitsModal({
  open,
  security,
  onClose,
  onSubmit,
}: {
  open: boolean;
  security: SecuritySettings;
  onClose: () => void;
  onSubmit: (input: {
    dailyLimitKes: number;
    perTxLimitKes: number;
    monthlyLimitKes: number;
    whitelistEnforced: boolean;
    newPayeeHoldHours: number;
    pin: string;
  }) => Promise<void>;
}) {
  const [daily, setDaily] = useState(security.dailyLimitKes);
  const [perTx, setPerTx] = useState(security.perTxLimitKes);
  const [monthly, setMonthly] = useState(security.monthlyLimitKes);
  const [whitelist, setWhitelist] = useState(security.whitelistEnforced);
  const [hold, setHold] = useState(security.newPayeeHoldHours);
  const [pin, setPin] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setDaily(security.dailyLimitKes);
    setPerTx(security.perTxLimitKes);
    setMonthly(security.monthlyLimitKes);
    setWhitelist(security.whitelistEnforced);
    setHold(security.newPayeeHoldHours);
    setPin("");
    setError("");
  }, [open, security]);

  const submit = async () => {
    setError("");
    setBusy(true);
    try {
      await onSubmit({ dailyLimitKes: daily, perTxLimitKes: perTx, monthlyLimitKes: monthly, whitelistEnforced: whitelist, newPayeeHoldHours: hold, pin });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save limits.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Overlay open={open} title="Transaction limits & whitelist" eyebrow="S1 · 2FA-gated money controls" size="lg" onClose={onClose} className="page-fin-settings">
      {([
        ["Daily cap", daily, setDaily, 200_000],
        ["Per transaction", perTx, setPerTx, 150_000],
        ["Monthly cap", monthly, setMonthly, 1_000_000],
      ] as const).map(([label, value, setter, max], idx) => (
        <div key={label} className="mb-3">
          <label className="wm-label-text" htmlFor={`wm-lim-${idx}`}>{label}: <strong className="wm-num">{kes(value)}</strong></label>
          <input id={`wm-lim-${idx}`} type="range" min={5_000} max={max} step={5_000} className="form-range" value={value} onChange={(e) => setter(Number(e.target.value))} />
        </div>
      ))}
      <label className="wm-switch-row">
        <span><strong>Enforce payout whitelist</strong><small>Only verified destinations can receive money.</small></span>
        <input type="checkbox" className="form-check-input" checked={whitelist} onChange={(e) => setWhitelist(e.target.checked)} />
      </label>
      <div className="mt-3">
        <span className="wm-label-text">New payee cooling period</span>
        <div className="wm-preset-row">
          {[24, 48, 72].map((hours) => (
            <button key={hours} type="button" className={hold === hours ? "is-active" : ""} onClick={() => setHold(hours)}>{hours} hours</button>
          ))}
        </div>
      </div>
      <label className="wm-label-text" htmlFor="wm-lim-pin">4-digit wallet PIN</label>
      <input id="wm-lim-pin" type="password" inputMode="numeric" maxLength={4} className="form-control wm-input wm-pin" value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))} placeholder="••••" />
      <ErrorText message={error} />
      <div className="wm-modal-actions">
        <button type="button" className="btn wm-btn wm-btn--ghost" onClick={onClose}>Cancel</button>
        <button type="button" className="btn wm-btn wm-btn--primary" disabled={busy} onClick={() => void submit()}>
          {busy ? <><span className="wm-spin" /> Saving</> : "Save limits"}
        </button>
      </div>
    </Overlay>
  );
}

export function RepayDefaultsModal({
  open,
  repayment,
  onClose,
  onSubmit,
}: {
  open: boolean;
  repayment: RepaymentDefaults;
  onClose: () => void;
  onSubmit: (input: RepaymentDefaults) => Promise<void>;
}) {
  const [model, setModel] = useState(repayment.model);
  const [grace, setGrace] = useState(repayment.graceDays);
  const [early, setEarly] = useState(repayment.earlyClearPreference);
  const [bonus, setBonus] = useState(repayment.earlyClearBonusPct);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setModel(repayment.model);
    setGrace(repayment.graceDays);
    setEarly(repayment.earlyClearPreference);
    setBonus(repayment.earlyClearBonusPct);
    setError("");
  }, [open, repayment]);

  const submit = async () => {
    setError("");
    setBusy(true);
    try {
      await onSubmit({ ...repayment, model, graceDays: grace, earlyClearPreference: early, earlyClearBonusPct: bonus });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save defaults.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Overlay open={open} title="Repayment defaults" eyebrow="S2 · model, grace and early-clear" size="md" onClose={onClose} className="page-fin-settings">
      <span className="wm-label-text">Default model</span>
      <div className="wm-option-grid">
        {([
          ["fixed", "Fixed instalments", "Same amount every cycle"],
          ["payg", "Pay as you go", "Percentage of salary"],
          ["lump", "Lump sum", "Clear in one payment"],
        ] as const).map(([id, label, note]) => (
          <button key={id} type="button" className={`wm-option ${model === id ? "is-selected" : ""}`} onClick={() => setModel(id)}>
            <span className="wm-option__copy"><strong>{label}</strong><small>{note}</small></span>
            <span className="wm-radio" />
          </button>
        ))}
      </div>
      <label className="wm-label-text mt-3" htmlFor="wm-grace">Grace period: <strong className="wm-num">{grace} days</strong></label>
      <input id="wm-grace" type="range" min={0} max={14} className="form-range" value={grace} onChange={(e) => setGrace(Number(e.target.value))} />
      <div className="wm-preset-row">
        {[0, 3, 5, 7, 14].map((days) => <button key={days} type="button" className={grace === days ? "is-active" : ""} onClick={() => setGrace(days)}>{days} days</button>)}
      </div>
      <span className="wm-label-text">Early-clear preference</span>
      <div className="wm-option-grid">
        {([
          ["keep-schedule", "Keep schedule", "No early settlement"],
          ["lump-sum", "Early clear", "Settle balance early"],
        ] as const).map(([id, label, note]) => (
          <button key={id} type="button" className={`wm-option ${early === id ? "is-selected" : ""}`} onClick={() => setEarly(id)}>
            <span className="wm-option__copy"><strong>{label}</strong><small>{note}</small></span>
            <span className="wm-radio" />
          </button>
        ))}
      </div>
      {early === "lump-sum" && (
        <>
          <label className="wm-label-text mt-3" htmlFor="wm-bonus">Early-clear bonus: <strong className="wm-num">{bonus}%</strong></label>
          <input id="wm-bonus" type="range" min={0} max={10} step={0.5} className="form-range" value={bonus} onChange={(e) => setBonus(Number(e.target.value))} />
        </>
      )}
      <ErrorText message={error} />
      <div className="wm-modal-actions">
        <button type="button" className="btn wm-btn wm-btn--ghost" onClick={onClose}>Cancel</button>
        <button type="button" className="btn wm-btn wm-btn--primary" disabled={busy} onClick={() => void submit()}>
          {busy ? <><span className="wm-spin" /> Saving</> : "Save defaults"}
        </button>
      </div>
    </Overlay>
  );
}

export function ChannelChangeModal({
  open,
  currentLabel,
  options,
  onClose,
  onSubmit,
}: {
  open: boolean;
  currentLabel: string;
  options: Array<{ id: string; label: string }>;
  onClose: () => void;
  onSubmit: (input: { channelId: string; channelLabel: string; pin: string; otp: string; reason: string }) => Promise<void>;
}) {
  const [channelId, setChannelId] = useState(options[0]?.id ?? "");
  const [reason, setReason] = useState("I want instalments collected from my salary account instead.");
  const [pin, setPin] = useState("");
  const [otp, setOtp] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setChannelId(options[0]?.id ?? "");
    setPin("");
    setOtp("");
    setError("");
  }, [open, options]);

  const submit = async () => {
    setError("");
    setBusy(true);
    try {
      const label = options.find((o) => o.id === channelId)?.label ?? currentLabel;
      await onSubmit({ channelId, channelLabel: label, pin, otp, reason });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Request could not be logged.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Overlay open={open} title="Request repayment channel change" eyebrow="S2 · admin-gated · 4-eyes" description="Nothing changes until a finance admin co-signs." size="md" onClose={onClose} className="page-fin-settings">
      <p className="wm-note wm-note--gold"><i className="bi bi-shield-lock" aria-hidden="true" /> Current: <strong>{currentLabel}</strong>. Locked to protect scheduled collections.</p>
      <label className="wm-label-text" htmlFor="wm-rch-channel">New channel</label>
      <select id="wm-rch-channel" className="form-select wm-input" value={channelId} onChange={(e) => setChannelId(e.target.value)}>
        {options.map((option) => <option key={option.id} value={option.id}>{option.label}</option>)}
      </select>
      <label className="wm-label-text mt-3" htmlFor="wm-rch-reason">Reason</label>
      <textarea id="wm-rch-reason" rows={3} className="form-control wm-input" value={reason} onChange={(e) => setReason(e.target.value)} />
      <div className="row g-3 mt-1">
        <div className="col-6">
          <label className="wm-label-text" htmlFor="wm-rch-pin">Wallet PIN</label>
          <input id="wm-rch-pin" type="password" inputMode="numeric" maxLength={4} className="form-control wm-input wm-pin" value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))} placeholder="••••" />
        </div>
        <div className="col-6">
          <label className="wm-label-text" htmlFor="wm-rch-otp">OTP</label>
          <input id="wm-rch-otp" inputMode="numeric" maxLength={6} className="form-control wm-input wm-pin" value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))} placeholder="123456" />
        </div>
      </div>
      <OtpHint />
      <ErrorText message={error} />
      <div className="wm-modal-actions">
        <button type="button" className="btn wm-btn wm-btn--ghost" onClick={onClose}>Cancel</button>
        <button type="button" className="btn wm-btn wm-btn--primary" disabled={busy} onClick={() => void submit()}>
          {busy ? <><span className="wm-spin" /> Logging</> : "Log admin request"}
        </button>
      </div>
    </Overlay>
  );
}

export function ChannelPrefModal({
  open,
  pref,
  onClose,
  onSubmit,
}: {
  open: boolean;
  pref?: SettingsChannelPref;
  onClose: () => void;
  onSubmit: (input: SettingsChannelPref) => Promise<void>;
}) {
  const channels = ["inapp", "sms", "whatsapp", "email"] as const;
  const [primary, setPrimary] = useState(pref?.primary ?? "inapp");
  const [fallback, setFallback] = useState(pref?.fallback ?? "sms");
  const [quiet, setQuiet] = useState(pref?.quiet ?? false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open || !pref) return;
    setPrimary(pref.primary);
    setFallback(pref.fallback);
    setQuiet(pref.quiet);
    setError("");
  }, [open, pref]);

  const submit = async () => {
    if (!pref) return;
    setError("");
    setBusy(true);
    try {
      await onSubmit({ ...pref, primary, fallback, quiet });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save preference.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Overlay open={open} title={pref?.topic ?? "Channel preference"} eyebrow="S3 · finance class delivery" size="md" onClose={onClose} className="page-fin-settings">
      <span className="wm-label-text">Primary</span>
      <div className="wm-preset-row">
        {channels.map((channel) => (
          <button key={channel} type="button" className={primary === channel ? "is-active" : ""} onClick={() => setPrimary(channel)}>{channel}</button>
        ))}
      </div>
      <span className="wm-label-text">Fallback</span>
      <div className="wm-preset-row">
        {channels.map((channel) => (
          <button key={channel} type="button" className={fallback === channel ? "is-active" : ""} onClick={() => setFallback(channel)}>{channel}</button>
        ))}
      </div>
      <label className="wm-switch-row">
        <span><strong>Respect quiet hours</strong><small>Non-critical messages wait until morning (EAT).</small></span>
        <input type="checkbox" className="form-check-input" checked={quiet} onChange={(e) => setQuiet(e.target.checked)} />
      </label>
      <ErrorText message={error} />
      <div className="wm-modal-actions">
        <button type="button" className="btn wm-btn wm-btn--ghost" onClick={onClose}>Cancel</button>
        <button type="button" className="btn wm-btn wm-btn--primary" disabled={busy} onClick={() => void submit()}>
          {busy ? <><span className="wm-spin" /> Saving</> : "Save preference"}
        </button>
      </div>
    </Overlay>
  );
}

export function IntegrationConfigModal({
  open,
  integration,
  onClose,
  onSubmit,
}: {
  open: boolean;
  integration?: IntegrationStatus;
  onClose: () => void;
  onSubmit: (reference: string) => Promise<void>;
}) {
  const [reference, setReference] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setReference("");
    setError("");
  }, [open, integration]);

  const submit = async () => {
    setError("");
    setBusy(true);
    try {
      await onSubmit(reference);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save configuration.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Overlay open={open} title={`Configure ${integration?.label ?? "integration"}`} eyebrow="S6 · SIMULATED configuration" description="Store a sandbox reference locally. No credentials are provisioned or sent." size="sm" onClose={onClose} className="page-fin-settings">
      <label className="wm-label-text" htmlFor="wm-int-ref">Sandbox reference</label>
      <input id="wm-int-ref" className="form-control wm-input" value={reference} onChange={(e) => setReference(e.target.value)} placeholder="e.g. sandbox-workmo-01" />
      <ErrorText message={error} />
      <div className="wm-modal-actions">
        <button type="button" className="btn wm-btn wm-btn--ghost" onClick={onClose}>Cancel</button>
        <button type="button" className="btn wm-btn wm-btn--primary" disabled={busy} onClick={() => void submit()}>
          {busy ? <><span className="wm-spin" /> Saving</> : "Save sandbox config"}
        </button>
      </div>
    </Overlay>
  );
}

export function FreezeModal({
  open,
  frozen,
  onClose,
  onSubmit,
}: {
  open: boolean;
  frozen: boolean;
  onClose: () => void;
  onSubmit: (input: { freeze: boolean; reason: string; pin: string; otp: string }) => Promise<void>;
}) {
  const [reason, setReason] = useState("Temporary hold while I verify a suspicious transaction.");
  const [pin, setPin] = useState("");
  const [otp, setOtp] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setPin("");
    setOtp("");
    setError("");
  }, [open]);

  const submit = async () => {
    setError("");
    setBusy(true);
    try {
      await onSubmit({ freeze: !frozen, reason, pin, otp });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Request could not be logged.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Overlay open={open} title={frozen ? "Request wallet unfreeze" : "Request wallet freeze"} eyebrow="S8 · danger zone" size="sm" onClose={onClose} className="page-fin-settings">
      <p className="wm-body-text">{frozen ? "Unfreezing restores payouts and transfers after admin review." : "Freezing blocks every money-out action immediately in this preview."}</p>
      <label className="wm-label-text" htmlFor="wm-frz-reason">Reason</label>
      <textarea id="wm-frz-reason" rows={3} className="form-control wm-input" value={reason} onChange={(e) => setReason(e.target.value)} />
      <div className="row g-3 mt-1">
        <div className="col-6">
          <label className="wm-label-text" htmlFor="wm-frz-pin">Wallet PIN</label>
          <input id="wm-frz-pin" type="password" inputMode="numeric" maxLength={4} className="form-control wm-input wm-pin" value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))} placeholder="••••" />
        </div>
        <div className="col-6">
          <label className="wm-label-text" htmlFor="wm-frz-otp">OTP</label>
          <input id="wm-frz-otp" inputMode="numeric" maxLength={6} className="form-control wm-input wm-pin" value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))} placeholder="123456" />
        </div>
      </div>
      <OtpHint />
      <ErrorText message={error} />
      <div className="wm-modal-actions">
        <button type="button" className="btn wm-btn wm-btn--ghost" onClick={onClose}>Cancel</button>
        <button type="button" className={`btn wm-btn ${frozen ? "wm-btn--primary" : "wm-btn--danger"}`} disabled={busy} onClick={() => void submit()}>
          {busy ? <><span className="wm-spin" /> Logging</> : frozen ? "Request unfreeze" : "Request freeze"}
        </button>
      </div>
    </Overlay>
  );
}

export function CloseAccountModal({
  open,
  onClose,
  onSubmit,
}: {
  open: boolean;
  onClose: () => void;
  onSubmit: (input: { confirmText: string; reason: string; otp: string }) => Promise<void>;
}) {
  const [confirmText, setConfirmText] = useState("");
  const [reason, setReason] = useState("");
  const [otp, setOtp] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setConfirmText("");
    setReason("");
    setOtp("");
    setError("");
  }, [open]);

  const submit = async () => {
    setError("");
    setBusy(true);
    try {
      await onSubmit({ confirmText, reason, otp });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Closure request failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Overlay open={open} title="Close finance account" eyebrow="S8 · admin-reviewed closure" description="An admin reviews closure. Your records stay for 7 years and nothing is deleted in this preview." size="sm" onClose={onClose} className="page-fin-settings">
      <label className="wm-label-text" htmlFor="wm-cls-reason">Reason</label>
      <textarea id="wm-cls-reason" rows={3} className="form-control wm-input" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Tell us why you want to close (12+ characters)" />
      <label className="wm-label-text mt-3" htmlFor="wm-cls-text">Type CLOSE to confirm</label>
      <input id="wm-cls-text" className="form-control wm-input" value={confirmText} onChange={(e) => setConfirmText(e.target.value.toUpperCase())} placeholder="CLOSE" />
      <label className="wm-label-text mt-3" htmlFor="wm-cls-otp">OTP</label>
      <input id="wm-cls-otp" inputMode="numeric" maxLength={6} className="form-control wm-input wm-pin" value={otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))} placeholder="123456" />
      <OtpHint />
      <ErrorText message={error} />
      <div className="wm-modal-actions">
        <button type="button" className="btn wm-btn wm-btn--ghost" onClick={onClose}>Cancel</button>
        <button type="button" className="btn wm-btn wm-btn--danger" disabled={busy || confirmText !== "CLOSE"} onClick={() => void submit()}>
          {busy ? <><span className="wm-spin" /> Logging</> : "Request closure"}
        </button>
      </div>
    </Overlay>
  );
}
