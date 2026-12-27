import { zodResolver } from "@hookform/resolvers/zod";
import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod/v3";
import { feeFor, kes } from "@/finance-dashboard/data/format";
import { verifySimulatedOtp } from "@/finance-dashboard/services/finance";
import type {
  AddDestinationInput,
  CreateWithdrawalInput,
  DestinationKind,
  SafetyControls,
  WithdrawalDestination,
  WithdrawalRailSummary,
  WithdrawalSourceSummary,
} from "@/finance-dashboard/types/finance";
import { Overlay } from "@/finance-dashboard/components/Overlay";

const withdrawalSchema = z.object({
  source: z.enum(["wallet", "virtual-account", "savings"]),
  rail: z.enum(["mpesa", "bank-eft", "airtel", "wallet-transfer"]),
  amount: z.string().min(1, "Enter an amount.").regex(/^\d+$/, "Use whole KES only.").refine((value) => Number(value) >= 100, "Minimum withdrawal is KES 100."),
  destinationId: z.string().min(1, "Choose a destination."),
  pin: z.string().regex(/^\d{4}$/, "Enter the 4-digit wallet PIN."),
  otp: z.string().regex(/^\d{6}$/, "Enter the 6-digit demo code."),
});

type WithdrawalForm = z.infer<typeof withdrawalSchema>;

const steps = ["Route", "Amount", "Destination", "Wallet PIN", "OTP check", "Review"];

interface WithdrawalWizardProps {
  open: boolean;
  sources: WithdrawalSourceSummary[];
  rails: WithdrawalRailSummary[];
  destinations: WithdrawalDestination[];
  onClose: () => void;
  onAddDestination: () => void;
  onOpenLoanGuard: () => void;
  onSubmit: (values: CreateWithdrawalInput) => Promise<void>;
}

export function WithdrawalWizard({ open, sources, rails, destinations, onClose, onAddDestination, onOpenLoanGuard, onSubmit }: WithdrawalWizardProps) {
  const [step, setStep] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [otpVerified, setOtpVerified] = useState(false);
  const form = useForm<WithdrawalForm>({
    resolver: zodResolver(withdrawalSchema),
    mode: "onTouched",
    defaultValues: { source: "wallet", rail: "mpesa", amount: "6500", destinationId: "dst-mpesa-brian", pin: "", otp: "" },
  });
  const values = form.watch();
  const source = sources.find((item) => item.id === values.source) ?? sources[0];
  const availableRails = rails;
  const rail = rails.find((item) => item.id === values.rail) ?? availableRails[0];
  const sourceSupportsRail = rail?.sourceSupport.includes(values.source) ?? false;
  const manualRoute = Boolean(rail && (rail.status === "manual-flow" || !sourceSupportsRail));
  const arrivalEstimate = manualRoute && rail?.status !== "manual-flow" ? "Manual review · up to 1 business day" : rail?.eta;
  const filteredDestinations = destinations.filter((item) => item.kind === rail?.kind && item.status !== "inactive");
  const selectedDestination = destinations.find((item) => item.id === values.destinationId);
  const amountKes = Number(values.amount || 0);
  const feeKes = feeFor(amountKes, rail?.id ?? "mpesa");
  const totalDebitKes = amountKes + feeKes;
  const amountError = form.formState.errors.amount?.message;

  const goNext = async () => {
    if (step === 0) {
      if (await form.trigger(["source", "rail"])) setStep(1);
      return;
    }
    if (step === 1) {
      const valid = await form.trigger("amount");
      if (!valid) return;
      if (amountKes + feeKes > source.availableKes) {
        form.setError("amount", { message: `Amount plus fee exceeds available funds after your ${kes(source.protectedKes)} loan guard.` });
        return;
      }
      if (amountKes > (rail?.capKes ?? 0)) {
        form.setError("amount", { message: `${rail?.label ?? "Selected rail"} limit is ${kes(rail?.capKes ?? 0)}.` });
        return;
      }
      setStep(2);
      return;
    }
    if (step === 2) {
      if (await form.trigger("destinationId")) setStep(3);
      return;
    }
    if (step === 3) {
      if (await form.trigger("pin")) setStep(4);
      return;
    }
    if (step === 4) {
      const valid = await form.trigger("otp");
      if (!valid) return;
      const result = await verifySimulatedOtp(values.otp);
      if (!result.ok) {
        form.setError("otp", { message: result.note });
        return;
      }
      setOtpVerified(true);
      setStep(5);
    }
  };

  const submit = form.handleSubmit(async (data) => {
    if (!otpVerified) {
      form.setError("otp", { message: "Verify the simulated OTP before confirming." });
      setStep(4);
      return;
    }
    setIsSubmitting(true);
    try {
      await onSubmit({
        source: data.source,
        rail: data.rail,
        amountKes: Number(data.amount),
        destinationId: data.destinationId,
        pin: data.pin,
        otp: data.otp,
      });
    } catch {
      // The parent mutation owns the single visible error toast.
    } finally {
      setIsSubmitting(false);
    }
  });

  const setRail = (nextRail: WithdrawalRailSummary) => {
    form.setValue("rail", nextRail.id, { shouldValidate: true, shouldTouch: true });
    form.setValue("destinationId", "", { shouldValidate: true });
  };

  return (
    <Overlay
      open={open}
      title="New withdrawal"
      eyebrow="F-8 · secure withdrawal wizard"
      description="Choose a source and payout destination. This is a local simulation; no money or messages are sent."
      size="xl"
      onClose={onClose}
      className="wm-wizard-dialog"
    >
      <div className="wm-wizard-layout">
        <div className="wm-wizard-main">
          <div className="wm-wizard-progress" aria-label={`Step ${step + 1} of ${steps.length}`}>
            {steps.map((label, index) => (
              <button
                key={label}
                type="button"
                className={`wm-wizard-step ${index === step ? "is-current" : ""} ${index < step ? "is-complete" : ""}`}
                aria-current={index === step ? "step" : undefined}
                onClick={() => index < step && setStep(index)}
                disabled={index > step}
              >
                <span className="wm-wizard-step__number">{index < step ? <i className="bi bi-check2" /> : index + 1}</span>
                <span>{label}</span>
              </button>
            ))}
          </div>

          <form onSubmit={(event) => event.preventDefault()}>
            {step === 0 && (
              <motion.div className="wm-wizard-stage" key="route" initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }}>
                <div className="wm-wizard-stage__heading"><span className="wm-label">Step 1 of 6</span><h3>Choose where funds start</h3><p>Loan-protected amounts stay reserved for your next instalment.</p></div>
                <input type="hidden" {...form.register("source")} />
                <div className="wm-source-options">
                  {sources.map((item) => (
                    <button key={item.id} type="button" className={`wm-source-option ${values.source === item.id ? "is-selected" : ""}`} onClick={() => form.setValue("source", item.id, { shouldValidate: true })}>
                      <span className="wm-option-radio" />
                      <span className="wm-source-option__icon"><i className={`bi ${item.id === "wallet" ? "bi-wallet2" : item.id === "savings" ? "bi-piggy-bank" : "bi-bank"}`} /></span>
                      <span className="wm-source-option__copy"><strong>{item.label}</strong><small>{item.description}</small><small>Balance {kes(item.balanceKes)} · available {kes(item.availableKes)}</small></span>
                      <span className="wm-source-option__value">{kes(item.availableKes)}</span>
                    </button>
                  ))}
                </div>
                <div className="wm-wizard-section-head mt-4"><div><span className="wm-label">Choose a payout rail</span><h4>How should it arrive?</h4></div><button type="button" className="wm-inline-action" onClick={() => onAddDestination()}>Manage destinations <i className="bi bi-arrow-up-right" /></button></div>
                <input type="hidden" {...form.register("rail")} />
                <div className="wm-rail-options">
                  {availableRails.map((item) => {
                    const supported = item.sourceSupport.includes(values.source);
                    const manual = item.status === "manual-flow" || !supported;
                    return (
                      <button key={item.id} type="button" className={`wm-rail-option ${values.rail === item.id ? "is-selected" : ""}`} onClick={() => setRail(item)}>
                        <span className={`wm-rail-option__icon wm-tone-${item.accent}`}><i className={`bi ${item.icon}`} /></span>
                        <span className="wm-rail-option__copy"><strong>{item.label}</strong><small>{item.feeDescription}</small><small>{manual && item.status !== "manual-flow" ? "Manual review · up to 1 business day" : item.eta}</small></span>
                        {manual && <span className="wm-mini-badge wm-mini-badge--warning">{supported ? "Manual flow" : "Manual route"}</span>}
                      </button>
                    );
                  })}
                </div>
              </motion.div>
            )}

            {step === 1 && (
              <motion.div className="wm-wizard-stage" key="amount" initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }}>
                <div className="wm-wizard-stage__heading"><span className="wm-label">Step 2 of 6</span><h3>Set the withdrawal amount</h3><p>Choose an amount up to your available balance and rail cap.</p></div>
                <label className="wm-label" htmlFor="wm-withdrawal-amount">Amount in KES</label>
                <div className="wm-amount-entry">
                  <span>KES</span>
                  <input id="wm-withdrawal-amount" inputMode="numeric" autoComplete="off" {...form.register("amount")} aria-invalid={Boolean(amountError)} />
                  <span className="wm-amount-entry__unit">KES</span>
                </div>
                {amountError && <div className="wm-form-error"><i className="bi bi-exclamation-circle" />{amountError}</div>}
                <div className="wm-quick-amounts" aria-label="Quick amounts">
                  {[1_000, 2_500, 5_000, 10_000, Math.min(source.availableKes, 25_000)].map((amount, index) => (
                    <button key={`${amount}-${index}`} type="button" onClick={() => form.setValue("amount", String(amount), { shouldValidate: true })}>{kes(amount)}</button>
                  ))}
                </div>
                <div className="wm-loan-guard-note">
                  <span className="wm-loan-guard-note__icon"><i className="bi bi-shield-lock" /></span>
                  <span><strong>{kes(source.protectedKes)} stays protected</strong><small>Your next repayment is not available for withdrawal. Available now: {kes(source.availableKes)}.</small></span>
                  <button type="button" aria-label="Why is part of my balance protected?" onClick={onOpenLoanGuard}>Why?</button>
                </div>
                <div className="wm-fee-preview-inline">
                  <span>Estimated fee</span><strong>{kes(feeKes)}</strong>
                  <span>Total debit</span><strong>{kes(totalDebitKes)}</strong>
                  <span>Arrival</span><strong>{arrivalEstimate ?? "Select a rail"}</strong>
                </div>
              </motion.div>
            )}

            {step === 2 && (
              <motion.div className="wm-wizard-stage" key="destination" initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }}>
                <div className="wm-wizard-stage__heading"><span className="wm-label">Step 3 of 6</span><h3>Pick a verified destination</h3><p>Only active, reviewed destinations can receive a payout.</p></div>
                <input type="hidden" {...form.register("destinationId")} />
                <div className="wm-destination-options">
                  {filteredDestinations.length === 0 && <div className="wm-empty-inline">No destination is linked to this rail yet. Add one to continue.</div>}
                  {filteredDestinations.map((destination) => {
                    const available = destination.status === "active" && destination.verified;
                    return (
                      <button key={destination.id} type="button" className={`wm-destination-option ${values.destinationId === destination.id ? "is-selected" : ""} ${!available ? "is-unavailable" : ""}`} disabled={!available} onClick={() => form.setValue("destinationId", destination.id, { shouldValidate: true })}>
                        <span className="wm-option-radio" />
                        <span className="wm-destination-option__icon"><i className={`bi ${destination.kind === "bank" ? "bi-bank" : destination.kind === "workmo-wallet" ? "bi-wallet2" : "bi-phone"}`} /></span>
                        <span className="wm-destination-option__copy"><strong>{destination.label}</strong><small>{destination.provider} · {destination.accountName}</small><small>{destination.maskedValue}</small></span>
                        <span className={`wm-mini-badge ${available ? "wm-mini-badge--success" : "wm-mini-badge--warning"}`}>{available ? "Verified" : destination.status === "cooling" ? "24h hold" : "Review"}</span>
                      </button>
                    );
                  })}
                </div>
                {form.formState.errors.destinationId && <div className="wm-form-error"><i className="bi bi-exclamation-circle" />{form.formState.errors.destinationId.message}</div>}
                <button type="button" className="wm-add-destination-link" onClick={() => onAddDestination()}><i className="bi bi-plus-circle" /> Add a new destination <span>24-hour hold + OTP + review</span></button>
              </motion.div>
            )}

            {step === 3 && (
              <motion.div className="wm-wizard-stage wm-security-stage" key="pin" initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }}>
                <div className="wm-wizard-stage__heading"><span className="wm-label">Step 4 of 6</span><h3>Confirm with your wallet PIN</h3><p>Your PIN is checked locally in this simulation and is never sent to a payment rail.</p></div>
                <div className="wm-security-symbol"><i className="bi bi-shield-lock" /></div>
                <label className="wm-label" htmlFor="wm-withdrawal-pin">4-digit wallet PIN</label>
                <input id="wm-withdrawal-pin" type="password" inputMode="numeric" autoComplete="off" maxLength={4} className="form-control wm-pin-input" placeholder="••••" {...form.register("pin")} aria-invalid={Boolean(form.formState.errors.pin)} />
                {form.formState.errors.pin && <div className="wm-form-error"><i className="bi bi-exclamation-circle" />{form.formState.errors.pin.message}</div>}
                <div className="wm-security-footnote"><i className="bi bi-lock-fill" /> Never share your PIN. WORKMO support will not ask for it.</div>
              </motion.div>
            )}

            {step === 4 && (
              <motion.div className="wm-wizard-stage wm-security-stage" key="otp" initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }}>
                <div className="wm-wizard-stage__heading"><span className="wm-label">Step 5 of 6</span><h3>Verify this request</h3><p>In a live account, this is a wallet OTP or authenticator approval.</p></div>
                <div className="wm-simulated-code"><span className="wm-simulated-badge">SIMULATED OTP</span><strong>123456</strong><small>Use this local demo code. No SMS or authenticator request was sent.</small></div>
                <label className="wm-label" htmlFor="wm-withdrawal-otp">6-digit verification code</label>
                <input id="wm-withdrawal-otp" inputMode="numeric" autoComplete="one-time-code" maxLength={6} className="form-control wm-otp-input" placeholder="000000" {...form.register("otp")} aria-invalid={Boolean(form.formState.errors.otp)} />
                {form.formState.errors.otp && <div className="wm-form-error"><i className="bi bi-exclamation-circle" />{form.formState.errors.otp.message}</div>}
                {otpVerified && <div className="wm-verified-note"><i className="bi bi-check-circle-fill" /> Local OTP check passed. This does not authorize a real payout.</div>}
              </motion.div>
            )}

            {step === 5 && (
              <motion.div className="wm-wizard-stage" key="review" initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }}>
                <div className="wm-wizard-stage__heading"><span className="wm-label">Step 6 of 6</span><h3>Review before submitting</h3><p>Confirm the local preview details. No money will move.</p></div>
                <div className="wm-review-list">
                  <div><span>From</span><strong>{source.label}</strong><small>{kes(source.balanceKes)} balance · {kes(source.protectedKes)} loan guard</small></div>
                  <div><span>To</span><strong>{selectedDestination?.provider} · {selectedDestination?.accountName}</strong><small>{selectedDestination?.maskedValue}</small></div>
                  <div><span>Withdrawal amount</span><strong>{kes(amountKes)}</strong><small>Requested amount</small></div>
                  <div><span>Rail fee</span><strong>{kes(feeKes)}</strong><small>{rail?.feeDescription}</small></div>
                  <div className="wm-review-list__total"><span>Total debit</span><strong>{kes(totalDebitKes)}</strong><small>{arrivalEstimate}</small></div>
                </div>
                <div className="wm-simulated-note"><i className="bi bi-info-circle" /> Confirming creates a local record with a SIM reference. It does not contact M-Pesa or a bank.</div>
              </motion.div>
            )}
          </form>

          <div className="wm-wizard-footer">
            <button type="button" className="btn btn-light wm-btn-light" onClick={() => step === 0 ? onClose() : setStep((current) => Math.max(0, current - 1))}>
              {step === 0 ? "Cancel" : <><i className="bi bi-arrow-left me-2" />Back</>}
            </button>
            {step < 5 ? (
              <button type="button" className="btn btn-primary wm-btn-primary" onClick={() => void goNext()}>
                {step === 4 ? "Verify code" : "Continue"}<i className="bi bi-arrow-right ms-2" />
              </button>
            ) : (
              <button type="button" className="btn btn-primary wm-btn-primary" onClick={() => void submit()} disabled={isSubmitting}>
                {isSubmitting ? <><span className="spinner-border spinner-border-sm me-2" />Creating preview</> : <>Confirm simulated request<i className="bi bi-arrow-right ms-2" /></>}
              </button>
            )}
          </div>
        </div>

        <aside className="wm-wizard-aside">
          <div className="wm-wizard-aside__icon"><i className="bi bi-shield-check" /></div>
          <span className="wm-label">Built-in protection</span>
          <h4>Safety before speed.</h4>
          <p>New destinations have a 24-hour hold. A first payout may require a one-time admin co-sign.</p>
          <div className="wm-wizard-aside__rule"><i className="bi bi-check2-circle" /> Loan guard applied automatically</div>
          <div className="wm-wizard-aside__rule"><i className="bi bi-check2-circle" /> Fees shown before confirmation</div>
          <div className="wm-wizard-aside__rule"><i className="bi bi-check2-circle" /> OTP and wallet PIN required</div>
          <div className="wm-wizard-aside__disclaimer">SIMULATED · Payment rails are not connected.</div>
        </aside>
      </div>
    </Overlay>
  );
}

const destinationSchema = z.object({
  kind: z.enum(["mpesa", "airtel", "bank"]),
  provider: z.string().trim().min(2, "Choose a provider."),
  accountName: z.string().trim().min(2, "Enter the account holder's name."),
  value: z.string().trim().min(7, "Enter a valid phone or account number."),
  note: z.string().trim().max(48, "Use 48 characters or fewer."),
});

type DestinationForm = z.infer<typeof destinationSchema>;

interface AddDestinationWizardProps {
  open: boolean;
  onClose: () => void;
  onAdd: (input: AddDestinationInput, otp: string) => Promise<void>;
}

export function AddDestinationWizard({ open, onClose, onAdd }: AddDestinationWizardProps) {
  const [step, setStep] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [otp, setOtp] = useState("");
  const [otpError, setOtpError] = useState("");
  const form = useForm<DestinationForm>({
    resolver: zodResolver(destinationSchema),
    defaultValues: { kind: "mpesa", provider: "Safaricom M-Pesa", accountName: "Oscar Kipkania", value: "+254712364980", note: "My Safaricom line" },
  });
  const kind = form.watch("kind");
  const resetDestinationForm = form.reset;

  useEffect(() => {
    if (!open) return;
    setStep(0);
    setOtp("");
    setOtpError("");
    resetDestinationForm({ kind: "mpesa", provider: "Safaricom M-Pesa", accountName: "Oscar Kipkania", value: "+254712364980", note: "My Safaricom line" });
  }, [open, resetDestinationForm]);

  const verifyAndAdd = async () => {
    const result = await verifySimulatedOtp(otp);
    if (!result.ok) {
      setOtpError(result.note);
      return;
    }
    setOtpError("");
    const valid = await form.trigger(["kind", "provider", "accountName", "value", "note"]);
    if (!valid) {
      setStep(0);
      return;
    }
    setIsSubmitting(true);
    try {
      await onAdd(form.getValues(), otp);
      setStep(2);
    } catch {
      // The parent mutation owns the single visible error toast.
    } finally {
      setIsSubmitting(false);
    }
  };

  const selectKind = (nextKind: DestinationKind) => {
    if (nextKind === "workmo-wallet") return;
    form.setValue("kind", nextKind, { shouldValidate: true });
    const provider = nextKind === "mpesa" ? "Safaricom M-Pesa" : nextKind === "airtel" ? "Airtel Money" : "Equity Bank";
    form.setValue("provider", provider, { shouldValidate: true });
  };

  return (
    <Overlay
      open={open}
      title="Add withdrawal destination"
      eyebrow="Whitelist manager · 3-step setup"
      description="A new destination stays on a 24-hour hold and may require first-use admin co-sign."
      size="lg"
      onClose={onClose}
      className="wm-wizard-dialog"
    >
      <div className="wm-compact-stepper">
        {["Destination details", "OTP check", "Protection hold"].map((label, index) => (
          <div key={label} className={`wm-compact-step ${index === step ? "is-current" : ""} ${index < step ? "is-complete" : ""}`}><span>{index < step ? <i className="bi bi-check2" /> : index + 1}</span>{label}</div>
        ))}
      </div>

      {step === 0 && (
        <div className="wm-destination-form">
          <div className="wm-destination-kind-tabs" role="tablist" aria-label="Destination type">
            {([
              ["mpesa", "M-Pesa", "bi-phone"],
              ["airtel", "Airtel Money", "bi-sim"],
              ["bank", "Bank account", "bi-bank"],
            ] as const).map(([value, label, icon]) => (
              <button key={value} type="button" role="tab" aria-selected={kind === value} className={kind === value ? "is-active" : ""} onClick={() => selectKind(value)}><i className={`bi ${icon}`} />{label}</button>
            ))}
          </div>
          <div className="row g-3">
            <div className="col-md-6"><label className="form-label wm-form-label" htmlFor="wm-destination-provider">Provider</label><input id="wm-destination-provider" className="form-control" {...form.register("provider")} /><FieldError message={form.formState.errors.provider?.message} /></div>
            <div className="col-md-6"><label className="form-label wm-form-label" htmlFor="wm-destination-name">Account holder</label><input id="wm-destination-name" className="form-control" autoComplete="name" {...form.register("accountName")} /><FieldError message={form.formState.errors.accountName?.message} /></div>
            <div className="col-12"><label className="form-label wm-form-label" htmlFor="wm-destination-number">{kind === "bank" ? "Account number" : "Mobile number"}</label><input id="wm-destination-number" className="form-control" inputMode={kind === "bank" ? "numeric" : "tel"} autoComplete="off" {...form.register("value")} /><FieldError message={form.formState.errors.value?.message} /></div>
            <div className="col-12"><label className="form-label wm-form-label" htmlFor="wm-destination-label">A label you will recognize</label><input id="wm-destination-label" className="form-control" {...form.register("note")} /><FieldError message={form.formState.errors.note?.message} /></div>
          </div>
          <div className="wm-simulated-note mt-3"><i className="bi bi-info-circle" /> Account ownership checks are simulated. Use a Kenyan phone number or bank account for this preview.</div>
          <div className="wm-wizard-footer px-0 pb-0">
            <button type="button" className="btn btn-light wm-btn-light" onClick={onClose}>Cancel</button>
            <button type="button" className="btn btn-primary wm-btn-primary" onClick={async () => { if (await form.trigger(["kind", "provider", "accountName", "value", "note"])) setStep(1); }}>Continue to OTP <i className="bi bi-arrow-right ms-2" /></button>
          </div>
        </div>
      )}

      {step === 1 && (
        <div className="wm-security-stage">
          <div className="wm-simulated-code"><span className="wm-simulated-badge">SIMULATED OTP</span><strong>123456</strong><small>This is a local check only; no SMS or call was made.</small></div>
          <label className="wm-label" htmlFor="wm-destination-otp">6-digit code</label>
          <input id="wm-destination-otp" className="form-control wm-otp-input" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={otp} onChange={(event) => { setOtp(event.target.value.replace(/\D/g, "")); setOtpError(""); }} />
          {otpError && <div className="wm-form-error"><i className="bi bi-exclamation-circle" />{otpError}</div>}
          <div className="wm-wizard-footer px-0 pb-0">
            <button type="button" className="btn btn-light wm-btn-light" onClick={() => setStep(0)}><i className="bi bi-arrow-left me-2" />Back</button>
            <button type="button" className="btn btn-primary wm-btn-primary" onClick={() => void verifyAndAdd()} disabled={isSubmitting}>{isSubmitting ? "Saving preview" : "Verify and add"}<i className="bi bi-arrow-right ms-2" /></button>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="wm-destination-added">
          <span className="wm-destination-added__icon"><i className="bi bi-shield-check" /></span>
          <h3>Added with a safety hold</h3>
          <p>{form.getValues("provider")} {form.getValues("value")} passed the local OTP check. It cannot receive a payout until the 24-hour hold and first-use co-sign are complete.</p>
          <div className="wm-simulated-note"><i className="bi bi-info-circle" /> SIMULATED · no account ownership check or bank request was made.</div>
          <button type="button" className="btn btn-primary wm-btn-primary w-100 mt-3" onClick={onClose}>Return to withdrawals</button>
        </div>
      )}
    </Overlay>
  );
}

const safetySchema = z.object({
  dailyCap: z.string().regex(/^\d+$/, "Enter a whole KES amount."),
  perTransactionCap: z.string().regex(/^\d+$/, "Enter a whole KES amount."),
  newDestinationHoldHours: z.string().regex(/^\d+$/, "Choose a hold period."),
  pauseDuringSos: z.boolean(),
  pin: z.string().regex(/^\d{4}$/, "Enter your 4-digit wallet PIN."),
  otp: z.string().regex(/^\d{6}$/, "Enter the 6-digit demo code."),
}).refine((values) => Number(values.perTransactionCap) <= Number(values.dailyCap), {
  message: "Per-transaction limit cannot exceed the daily limit.",
  path: ["perTransactionCap"],
});

type SafetyForm = z.infer<typeof safetySchema>;

interface SafetyControlsWizardProps {
  open: boolean;
  safety: SafetyControls;
  onClose: () => void;
  onSave: (safety: SafetyControls, pin: string, otp: string) => Promise<void>;
}

export function SafetyControlsWizard({ open, safety, onClose, onSave }: SafetyControlsWizardProps) {
  const [step, setStep] = useState(0);
  const [isSaving, setIsSaving] = useState(false);
  const [otpError, setOtpError] = useState("");
  const form = useForm<SafetyForm>({
    resolver: zodResolver(safetySchema),
    defaultValues: {
      dailyCap: String(safety.dailyCapKes),
      perTransactionCap: String(safety.perTransactionCapKes),
      newDestinationHoldHours: String(safety.newDestinationHoldHours),
      pauseDuringSos: safety.pauseDuringSos,
      pin: "",
      otp: "",
    },
  });
  const pauseDuringSos = form.watch("pauseDuringSos");
  const resetSafetyForm = form.reset;

  useEffect(() => {
    if (!open) return;
    setStep(0);
    setOtpError("");
    resetSafetyForm({
      dailyCap: String(safety.dailyCapKes),
      perTransactionCap: String(safety.perTransactionCapKes),
      newDestinationHoldHours: String(safety.newDestinationHoldHours),
      pauseDuringSos: safety.pauseDuringSos,
      pin: "",
      otp: "",
    });
  }, [open, resetSafetyForm]);

  const save = form.handleSubmit(async (values) => {
    const result = await verifySimulatedOtp(values.otp);
    if (!result.ok) {
      setOtpError(result.note);
      setStep(1);
      return;
    }
    setOtpError("");
    setIsSaving(true);
    try {
      await onSave({
        dailyCapKes: Number(values.dailyCap),
        perTransactionCapKes: Number(values.perTransactionCap),
        newDestinationHoldHours: Number(values.newDestinationHoldHours),
        pauseDuringSos: values.pauseDuringSos,
        twoFactorEnabled: true,
      }, values.pin, values.otp);
      setStep(2);
    } catch {
      // The parent mutation owns the single visible error toast.
    } finally {
      setIsSaving(false);
    }
  });

  return (
    <Overlay
      open={open}
      title="Safety controls"
      eyebrow="Money-touching settings · 2-step verification"
      description="Payout limits and SOS protection require wallet PIN and a simulated OTP check."
      size="lg"
      onClose={onClose}
      className="wm-wizard-dialog"
    >
      <div className="wm-compact-stepper">
        {["Limits", "Verify", "Saved preview"].map((label, index) => <div key={label} className={`wm-compact-step ${index === step ? "is-current" : ""} ${index < step ? "is-complete" : ""}`}><span>{index < step ? <i className="bi bi-check2" /> : index + 1}</span>{label}</div>)}
      </div>
      {step === 0 && (
        <div className="wm-safety-form">
          <div className="row g-3">
            <div className="col-md-6"><label className="form-label wm-form-label" htmlFor="wm-daily-cap">Per 24-hour cap</label><div className="wm-input-prefix"><span>KES</span><input id="wm-daily-cap" inputMode="numeric" {...form.register("dailyCap")} /></div><FieldError message={form.formState.errors.dailyCap?.message} /></div>
            <div className="col-md-6"><label className="form-label wm-form-label" htmlFor="wm-per-tx-cap">Per-transaction cap</label><div className="wm-input-prefix"><span>KES</span><input id="wm-per-tx-cap" inputMode="numeric" {...form.register("perTransactionCap")} /></div><FieldError message={form.formState.errors.perTransactionCap?.message} /></div>
            <div className="col-12"><label className="form-label wm-form-label" htmlFor="wm-hold-hours">New destination cooling period</label><select id="wm-hold-hours" className="form-select" {...form.register("newDestinationHoldHours")}><option value="24">24 hours · standard</option><option value="48">48 hours · extra protection</option><option value="72">72 hours · maximum</option></select><FieldError message={form.formState.errors.newDestinationHoldHours?.message} /></div>
            <div className="col-12"><label className={`wm-sos-toggle ${pauseDuringSos ? "is-on" : ""}`}><span className="wm-sos-toggle__copy"><strong>Pause withdrawals while SOS is active</strong><small>Prevents money-out actions during an active emergency incident.</small></span><input type="checkbox" {...form.register("pauseDuringSos")} /><span className="wm-switch-track" /></label></div>
          </div>
          <div className="wm-wizard-footer px-0 pb-0"><button type="button" className="btn btn-light wm-btn-light" onClick={onClose}>Cancel</button><button type="button" className="btn btn-primary wm-btn-primary" onClick={async () => { if (await form.trigger(["dailyCap", "perTransactionCap", "newDestinationHoldHours"])) setStep(1); }}>Continue to verification <i className="bi bi-arrow-right ms-2" /></button></div>
        </div>
      )}
      {step === 1 && (
        <form className="wm-safety-form wm-security-stage" onSubmit={(event) => { event.preventDefault(); void save(); }}>
          <div className="wm-simulated-code"><span className="wm-simulated-badge">SIMULATED OTP</span><strong>123456</strong><small>No text message or authenticator prompt was sent.</small></div>
          <div className="wm-row-form"><label className="form-label wm-form-label" htmlFor="wm-safety-pin">Wallet PIN</label><input id="wm-safety-pin" type="password" inputMode="numeric" autoComplete="off" maxLength={4} className="form-control wm-pin-input" {...form.register("pin")} /><FieldError message={form.formState.errors.pin?.message} /></div>
          <div className="wm-row-form"><label className="form-label wm-form-label" htmlFor="wm-safety-otp">Verification code</label><input id="wm-safety-otp" inputMode="numeric" autoComplete="one-time-code" maxLength={6} className="form-control wm-otp-input" {...form.register("otp")} /><FieldError message={otpError || form.formState.errors.otp?.message} /></div>
          <div className="wm-wizard-footer px-0 pb-0"><button type="button" className="btn btn-light wm-btn-light" onClick={() => setStep(0)}><i className="bi bi-arrow-left me-2" />Back</button><button type="submit" className="btn btn-primary wm-btn-primary" disabled={isSaving}>{isSaving ? "Saving preview" : "Verify and save"}<i className="bi bi-arrow-right ms-2" /></button></div>
        </form>
      )}
      {step === 2 && (
        <div className="wm-destination-added"><span className="wm-destination-added__icon"><i className="bi bi-shield-check" /></span><h3>Controls saved locally</h3><p>Daily cap {kes(Number(form.getValues("dailyCap")))} · Per request {kes(Number(form.getValues("perTransactionCap")))} · {form.getValues("newDestinationHoldHours")}h destination hold.</p><div className="wm-simulated-note"><i className="bi bi-info-circle" /> SIMULATED · changes are stored in this page preview only.</div><button type="button" className="btn btn-primary wm-btn-primary w-100 mt-3" onClick={onClose}>Close safety controls</button></div>
      )}
    </Overlay>
  );
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <div className="wm-form-error"><i className="bi bi-exclamation-circle" />{message}</div>;
}