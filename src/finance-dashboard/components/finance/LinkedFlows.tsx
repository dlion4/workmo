import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod/v3";
import { Overlay } from "@/finance-dashboard/components/Overlay";
import type { AddLinkedAccountInput, LinkedType, VerifyMethod } from "@/finance-dashboard/types/finance";

const typeOptions: Array<{ id: LinkedType; label: string; icon: string; hint: string }> = [
  { id: "bank", label: "Bank account", icon: "bi-bank", hint: "Equity, KCB, Co-op, NCBA & more" },
  { id: "mpesa", label: "M-Pesa", icon: "bi-phone", hint: "Safaricom line, till or paybill" },
  { id: "airtel", label: "Airtel Money", icon: "bi-sim", hint: "Airtel wallet · OTP verified" },
  { id: "wallet", label: "Other wallet", icon: "bi-wallet2", hint: "Internal ledger destinations" },
];

const bankProviders = ["Equity Bank Kenya", "KCB Bank Kenya", "Co-operative Bank of Kenya", "NCBA Bank Kenya", "Stanbic Bank Kenya", "I&M Bank"];

const schema = z.object({
  type: z.enum(["bank", "mpesa", "airtel", "wallet"]),
  provider: z.string().trim().min(2, "Choose a provider."),
  identifier: z.string().trim().min(4, "Enter account, phone or paybill number."),
  accountName: z.string().trim().min(3, "Enter the account-holder name exactly as on the account."),
  label: z.string().trim().min(2, "Give this account a label.").max(40, "Use 40 characters or fewer."),
  method: z.enum(["micro-deposit", "stk-push", "otp"]),
  setAsDefaultPayout: z.boolean(),
  pin: z.string().regex(/^\d{4}$/, "Enter your 4-digit wallet PIN."),
});

type AddForm = z.infer<typeof schema>;
const steps = ["Type", "Details", "Verify", "Defaults", "Confirm"];

interface AddWizardProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (input: AddLinkedAccountInput) => Promise<void>;
}

export function AddLinkedAccountWizard({ open, onClose, onSubmit }: AddWizardProps) {
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const form = useForm<AddForm>({
    resolver: zodResolver(schema),
    mode: "onTouched",
    defaultValues: {
      type: "bank",
      provider: "Equity Bank Kenya",
      identifier: "",
      accountName: "Oscar Kipkania",
      label: "",
      method: "micro-deposit",
      setAsDefaultPayout: false,
      pin: "",
    },
  });
  const values = form.watch();
  const resetForm = form.reset;

  useEffect(() => {
    if (!open) return;
    setStep(0);
    resetForm({
      type: "bank",
      provider: "Equity Bank Kenya",
      identifier: "",
      accountName: "Oscar Kipkania",
      label: "",
      method: "micro-deposit",
      setAsDefaultPayout: false,
      pin: "",
    });
  }, [open, resetForm]);

  const chooseType = (type: LinkedType) => {
    const provider = type === "bank" ? "Equity Bank Kenya" : type === "mpesa" ? "Safaricom M-Pesa" : type === "airtel" ? "Airtel Money" : "WORKMO Wallet";
    const method: VerifyMethod = type === "bank" ? "micro-deposit" : type === "mpesa" ? "stk-push" : "otp";
    form.setValue("type", type, { shouldValidate: true });
    form.setValue("provider", provider, { shouldValidate: true });
    form.setValue("method", method);
  };

  const next = async () => {
    const fields: Array<Array<keyof AddForm>> = [["type"], ["provider", "identifier", "accountName", "label"], ["method"], ["setAsDefaultPayout"]];
    if (await form.trigger(fields[step])) setStep((s) => s + 1);
  };

  const submit = form.handleSubmit(async (data) => {
    setBusy(true);
    try {
      await onSubmit({
        type: data.type,
        provider: data.provider,
        identifier: data.identifier,
        accountName: data.accountName,
        label: data.label,
        method: data.method,
        setAsDefaultPayout: data.setAsDefaultPayout,
        pin: data.pin,
      });
      onClose();
    } catch {
      // Parent mutation shows the toast
    } finally {
      setBusy(false);
    }
  });

  return (
    <Overlay
      open={open}
      title="Link an account"
      eyebrow="F-12 · 5-step linking wizard"
      description="Verify ownership first. Payout-default changes can require Finance co-sign (SIMULATED)."
      size="lg"
      onClose={onClose}
      className="page-fin-linked"
    >
      <div className="wm-stepper wm-stepper--five" aria-label={`Step ${step + 1} of ${steps.length}`}>
        {steps.map((label, idx) => (
          <button
            key={label}
            type="button"
            className={`wm-stepper__step ${idx === step ? "is-current" : ""} ${idx < step ? "is-done" : ""}`}
            disabled={idx > step}
            onClick={() => idx < step && setStep(idx)}
          >
            <span>{idx < step ? <i className="bi bi-check2" /> : idx + 1}</span>
            {label}
          </button>
        ))}
      </div>

      <form onSubmit={(e) => e.preventDefault()}>
        {step === 0 && (
          <div className="wm-option-grid">
            {typeOptions.map((opt) => (
              <button key={opt.id} type="button" className={`wm-option ${values.type === opt.id ? "is-selected" : ""}`} onClick={() => chooseType(opt.id)}>
                <span className="wm-icon-tile wm-tone-blue"><i className={`bi ${opt.icon}`} /></span>
                <span className="wm-option__copy"><strong>{opt.label}</strong><small>{opt.hint}</small></span>
                <span className="wm-radio" />
              </button>
            ))}
          </div>
        )}

        {step === 1 && (
          <div className="row g-3">
            <div className="col-md-6">
              <label className="wm-label-text" htmlFor="wm-lk-provider">Provider</label>
              {values.type === "bank" ? (
                <select id="wm-lk-provider" className="form-select wm-input" {...form.register("provider")}>
                  {bankProviders.map((bank) => <option key={bank} value={bank}>{bank}</option>)}
                </select>
              ) : (
                <input id="wm-lk-provider" className="form-control wm-input" {...form.register("provider")} />
              )}
              {form.formState.errors.provider && <p className="wm-error"><i className="bi bi-exclamation-circle" /> {form.formState.errors.provider.message}</p>}
            </div>
            <div className="col-md-6">
              <label className="wm-label-text" htmlFor="wm-lk-id">{values.type === "bank" ? "Account number" : "Phone / paybill"}</label>
              <input id="wm-lk-id" inputMode="numeric" className="form-control wm-input wm-num" placeholder={values.type === "bank" ? "e.g. 0123456789012" : "+254 7XX XXX XXX"} {...form.register("identifier")} />
              {form.formState.errors.identifier && <p className="wm-error"><i className="bi bi-exclamation-circle" /> {form.formState.errors.identifier.message}</p>}
            </div>
            <div className="col-md-6">
              <label className="wm-label-text" htmlFor="wm-lk-name">Account-holder name</label>
              <input id="wm-lk-name" className="form-control wm-input" {...form.register("accountName")} />
              {form.formState.errors.accountName && <p className="wm-error"><i className="bi bi-exclamation-circle" /> {form.formState.errors.accountName.message}</p>}
            </div>
            <div className="col-md-6">
              <label className="wm-label-text" htmlFor="wm-lk-label">Label you will recognise</label>
              <input id="wm-lk-label" className="form-control wm-input" placeholder="e.g. Westlands savings" {...form.register("label")} />
              {form.formState.errors.label && <p className="wm-error"><i className="bi bi-exclamation-circle" /> {form.formState.errors.label.message}</p>}
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="wm-option-grid">
            {([
              ["micro-deposit", "Micro-deposits", "bi-coin", "Two tiny deposits · enter both amounts"],
              ["stk-push", "M-Pesa STK consent", "bi-phone-vibrate", "KES 1 consent prompt on handset"],
              ["otp", "One-time code", "bi-chat-square-dots", "6-digit code (demo: 123456)"],
            ] as const).map(([id, label, icon, sub]) => (
              <button key={id} type="button" className={`wm-option ${values.method === id ? "is-selected" : ""}`} onClick={() => form.setValue("method", id)}>
                <span className="wm-icon-tile wm-tone-gold"><i className={`bi ${icon}`} /></span>
                <span className="wm-option__copy"><strong>{label}</strong><small>{sub}</small></span>
                <span className="wm-radio" />
              </button>
            ))}
            <p className="wm-note wm-span-2"><i className="bi bi-info-circle" /> SIMULATED · no real deposit, STK or SMS is sent in this preview.</p>
          </div>
        )}

        {step === 3 && (
          <div>
            <label className="wm-switch-row">
              <span>
                <strong>Set as default payout account</strong>
                <small>Loan disbursements and withdrawals route here after verification.</small>
              </span>
              <input type="checkbox" className="form-check-input" {...form.register("setAsDefaultPayout")} />
            </label>
            {values.setAsDefaultPayout && (
              <p className="wm-note wm-note--gold"><i className="bi bi-shield-lock" /> Payout defaults on a new account need Finance co-sign (4-eyes). It stays on hold until approved.</p>
            )}
          </div>
        )}

        {step === 4 && (
          <div>
            <dl className="wm-review">
              <div><dt>Type</dt><dd>{typeOptions.find((t) => t.id === values.type)?.label}</dd></div>
              <div><dt>Provider</dt><dd>{values.provider}</dd></div>
              <div><dt>Account</dt><dd className="wm-mono">{values.identifier}</dd></div>
              <div><dt>Holder</dt><dd>{values.accountName}</dd></div>
              <div><dt>Verification</dt><dd>{values.method === "micro-deposit" ? "Micro-deposits" : values.method === "stk-push" ? "M-Pesa STK consent" : "One-time code"}</dd></div>
              <div><dt>Default payout</dt><dd>{values.setAsDefaultPayout ? "Yes · co-sign required" : "No"}</dd></div>
            </dl>
            <label className="wm-label-text mt-3" htmlFor="wm-lk-pin">4-digit wallet PIN</label>
            <input id="wm-lk-pin" type="password" inputMode="numeric" maxLength={4} placeholder="••••" className="form-control wm-input wm-pin" {...form.register("pin")} />
            {form.formState.errors.pin && <p className="wm-error"><i className="bi bi-exclamation-circle" /> {form.formState.errors.pin.message}</p>}
          </div>
        )}
      </form>

      <div className="wm-modal-actions">
        <button type="button" className="btn wm-btn wm-btn--ghost" onClick={() => (step === 0 ? onClose() : setStep(step - 1))}>{step === 0 ? "Cancel" : "Back"}</button>
        {step < 4 ? (
          <button type="button" className="btn wm-btn wm-btn--primary" onClick={() => void next()}>Continue <i className="bi bi-arrow-right" /></button>
        ) : (
          <button type="button" className="btn wm-btn wm-btn--primary" disabled={busy} onClick={() => void submit()}>
            {busy ? <><span className="wm-spin" /> Linking</> : <>Link account <i className="bi bi-check2" /></>}
          </button>
        )}
      </div>
    </Overlay>
  );
}

const verifySchema = z.object({
  code: z.string().trim().min(2, "Enter the code or amounts."),
});

type VerifyForm = z.infer<typeof verifySchema>;

interface VerifyWizardProps {
  open: boolean;
  label: string;
  method: VerifyMethod;
  onClose: () => void;
  onVerify: (code: string) => Promise<void>;
}

export function VerifyLinkedAccountWizard({ open, label, method, onClose, onVerify }: VerifyWizardProps) {
  const [busy, setBusy] = useState(false);
  const form = useForm<VerifyForm>({ resolver: zodResolver(verifySchema), defaultValues: { code: "" } });
  const resetForm = form.reset;

  useEffect(() => {
    if (open) resetForm({ code: "" });
  }, [open, resetForm]);

  const submit = form.handleSubmit(async (data) => {
    setBusy(true);
    try {
      await onVerify(data.code);
      onClose();
    } catch {
      // Parent mutation shows the toast
    } finally {
      setBusy(false);
    }
  });

  const helper = method === "micro-deposit"
    ? "Enter both micro-deposit amounts, comma separated (demo: 0.37,0.52)."
    : method === "stk-push"
      ? "Enter the consent code shown on the handset (demo: 123456)."
      : "Enter the 6-digit one-time code (demo: 123456).";

  return (
    <Overlay
      open={open}
      title={`Verify ${label}`}
      eyebrow="F-12 · verification queue"
      description={helper}
      size="sm"
      onClose={onClose}
      className="page-fin-linked"
    >
      <form onSubmit={(e) => void submit(e)}>
        <label className="wm-label-text" htmlFor="wm-verify-code">{method === "micro-deposit" ? "Deposit amounts" : "Verification code"}</label>
        <input id="wm-verify-code" className="form-control wm-input wm-num" autoComplete="one-time-code" {...form.register("code")} />
        {form.formState.errors.code && <p className="wm-error"><i className="bi bi-exclamation-circle" /> {form.formState.errors.code.message}</p>}
        <p className="wm-note"><i className="bi bi-info-circle" /> SIMULATED · the check runs locally. Nothing is sent to a bank or handset.</p>
        <div className="wm-modal-actions">
          <button type="button" className="btn wm-btn wm-btn--ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn wm-btn wm-btn--primary" disabled={busy}>
            {busy ? <><span className="wm-spin" /> Checking</> : <>Verify <i className="bi bi-patch-check" /></>}
          </button>
        </div>
      </form>
    </Overlay>
  );
}
