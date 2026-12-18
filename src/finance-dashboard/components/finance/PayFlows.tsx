import { zodResolver } from "@hookform/resolvers/zod";
import { motion } from "framer-motion";
import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod/v3";
import { kes } from "@/finance-dashboard/data/format";
import { Overlay } from "@/finance-dashboard/components/Overlay";
import type {
  AddPayeeInput,
  CreatePayInput,
  CreateScheduledPaymentInput,
  CreateSplitPaymentInput,
  PayCategory,
  Payee,
  PaySource,
  PaySourceSummary,
} from "@/finance-dashboard/types/finance";

const categoryOptions: Array<{ id: PayCategory; label: string; icon: string; description: string; tone: string }> = [
  { id: "bill", label: "Pay bill", icon: "bi-receipt", description: "Utilities, bank and county bills", tone: "blue" },
  { id: "merchant", label: "Merchant", icon: "bi-shop", description: "Tills and checkout payments", tone: "green" },
  { id: "workmo-service", label: "WORKMO service", icon: "bi-mortarboard", description: "Training, docs and support", tone: "purple" },
  { id: "member", label: "Member", icon: "bi-people", description: "Send to a WORKMO member", tone: "gold" },
  { id: "airtime-data", label: "Airtime / data", icon: "bi-phone", description: "Safaricom or Airtel top-up", tone: "orange" },
];

const paySchema = z.object({
  category: z.enum(["bill", "merchant", "workmo-service", "member", "airtime-data"]),
  payeeId: z.string().min(1, "Choose a payee."),
  amount: z.string().regex(/^\d+$/, "Use whole KES only.").refine((value) => Number(value) >= 50, "Minimum payment is KES 50."),
  source: z.enum(["wallet", "virtual-account"]),
  pin: z.string().regex(/^\d{4}$/, "Enter the 4-digit wallet PIN."),
  accountRef: z.string().max(40),
  note: z.string().max(80),
});

type PayForm = z.infer<typeof paySchema>;
const paySteps = ["Category", "Recipient", "Amount", "Source", "Wallet PIN", "Review"];

interface PayWizardProps {
  open: boolean;
  sources: PaySourceSummary[];
  payees: Payee[];
  initialCategory?: PayCategory;
  initialPayeeId?: string;
  initialAmount?: number;
  initialNote?: string;
  onClose: () => void;
  onAddPayee: () => void;
  onSubmit: (values: CreatePayInput) => Promise<void>;
}

export function PayWizard({ open, sources, payees, initialCategory, initialPayeeId, initialAmount, initialNote, onClose, onAddPayee, onSubmit }: PayWizardProps) {
  const [step, setStep] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [search, setSearch] = useState("");
  const form = useForm<PayForm>({
    resolver: zodResolver(paySchema),
    mode: "onTouched",
    defaultValues: { category: "bill", payeeId: "", amount: "1000", source: "wallet", pin: "", accountRef: "", note: "" },
  });
  const values = form.watch();
  const source = sources.find((item) => item.id === values.source) ?? sources[0];
  const amountKes = Number(values.amount || 0);
  const selectedPayee = payees.find((item) => item.id === values.payeeId);
  const filteredPayees = useMemo(() => {
    const normalized = search.trim().toLowerCase();
    return payees.filter((payee) => {
      const categoryMatches = payee.category === values.category || values.category === "bill" && payee.kind === "paybill";
      const searchMatches = !normalized || [payee.name, payee.provider, payee.identifier, payee.maskedIdentifier].some((value) => value.toLowerCase().includes(normalized));
      return categoryMatches && searchMatches;
    });
  }, [payees, search, values.category]);

  useEffect(() => {
    if (!open) return;
    setStep(0);
    setSearch("");
    form.reset({
      category: initialCategory ?? "bill",
      payeeId: initialPayeeId ?? "",
      amount: String(initialAmount ?? 1000),
      source: "wallet",
      pin: "",
      accountRef: "",
      note: initialNote ?? "",
    });
  }, [open, initialCategory, initialPayeeId, initialAmount, initialNote, form]);

  const goNext = async () => {
    if (step === 0) {
      if (await form.trigger("category")) setStep(1);
      return;
    }
    if (step === 1) {
      if (await form.trigger("payeeId")) setStep(2);
      return;
    }
    if (step === 2) {
      const valid = await form.trigger("amount");
      if (!valid) return;
      if (amountKes > source.availableKes) {
        form.setError("amount", { message: `Amount exceeds available balance of ${kes(source.availableKes)}.` });
        return;
      }
      if (selectedPayee && amountKes > selectedPayee.monthlyLimitKes) {
        form.setError("amount", { message: `This payee limit is ${kes(selectedPayee.monthlyLimitKes)}.` });
        return;
      }
      setStep(3);
      return;
    }
    if (step === 3) {
      if (await form.trigger("source")) setStep(4);
      return;
    }
    if (step === 4) {
      if (await form.trigger("pin")) setStep(5);
    }
  };

  const submit = form.handleSubmit(async (data) => {
    setIsSubmitting(true);
    try {
      await onSubmit({
        category: data.category,
        payeeId: data.payeeId,
        amountKes: Number(data.amount),
        source: data.source,
        pin: data.pin,
        accountRef: data.accountRef || undefined,
        note: data.note || undefined,
      });
    } catch {
      // Parent mutation shows the single error toast.
    } finally {
      setIsSubmitting(false);
    }
  });

  const chooseCategory = (category: PayCategory) => {
    form.setValue("category", category, { shouldValidate: true, shouldTouch: true });
    form.setValue("payeeId", "", { shouldValidate: true });
  };

  return (
    <Overlay open={open} title="New payment" eyebrow="F-9 · pay wizard" description="Pay a bill, merchant, WORKMO service, member or airtime. This is a local simulation; no funds move." size="xl" onClose={onClose} className="wm-pay-wizard-dialog">
      <div className="wm-pay-wizard-layout">
        <div className="wm-pay-wizard-main">
          <div className="wm-pay-progress" aria-label={`Step ${step + 1} of ${paySteps.length}`}>
            {paySteps.map((label, index) => (
              <button key={label} type="button" className={`wm-pay-step ${index === step ? "is-current" : ""} ${index < step ? "is-complete" : ""}`} aria-current={index === step ? "step" : undefined} disabled={index > step} onClick={() => index < step && setStep(index)}>
                <span className="wm-pay-step__number">{index < step ? <i className="bi bi-check2" /> : index + 1}</span>
                <span>{label}</span>
              </button>
            ))}
          </div>

          <form onSubmit={(event) => event.preventDefault()}>
            {step === 0 && (
              <motion.div className="wm-pay-stage" key="category" initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }}>
                <div className="wm-pay-stage__heading"><span className="wm-label">Step 1 of 6</span><h3>What are you paying for?</h3><p>Choose a payment category. The recipient list updates to match.</p></div>
                <input type="hidden" {...form.register("category")} />
                <div className="wm-category-grid">
                  {categoryOptions.map((option) => (
                    <button key={option.id} type="button" className={`wm-category-card ${values.category === option.id ? "is-selected" : ""}`} onClick={() => chooseCategory(option.id)}>
                      <span className={`wm-category-card__icon wm-tone-${option.tone}`}><i className={`bi ${option.icon}`} /></span>
                      <span className="wm-category-card__copy"><strong>{option.label}</strong><small>{option.description}</small></span>
                      <span className="wm-option-radio" />
                    </button>
                  ))}
                </div>
              </motion.div>
            )}

            {step === 1 && (
              <motion.div className="wm-pay-stage" key="recipient" initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }}>
                <div className="wm-pay-stage__heading"><span className="wm-label">Step 2 of 6</span><h3>Choose a recipient</h3><p>Search saved paybills, tills, members, merchants and services.</p></div>
                <label className="wm-pay-search"><i className="bi bi-search" aria-hidden="true" /><input aria-label="Search payees" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search payee, paybill or till" />{search && <button type="button" aria-label="Clear payee search" onClick={() => setSearch("")}><i className="bi bi-x" /></button>}</label>
                <input type="hidden" {...form.register("payeeId")} />
                <div className="wm-payee-options">
                  {filteredPayees.length === 0 && <div className="wm-empty-inline">No saved payee matches. Add one to continue.</div>}
                  {filteredPayees.map((payee) => {
                    const available = payee.status === "active" && payee.verified;
                    return (
                      <button key={payee.id} type="button" className={`wm-payee-option ${values.payeeId === payee.id ? "is-selected" : ""} ${!available ? "is-unavailable" : ""}`} disabled={!available} onClick={() => form.setValue("payeeId", payee.id, { shouldValidate: true })}>
                        <span className="wm-option-radio" />
                        <span className="wm-payee-option__icon"><i className={`bi ${payee.kind === "paybill" ? "bi-receipt" : payee.kind === "till" ? "bi-shop" : payee.kind === "member" ? "bi-people" : payee.kind === "service" ? "bi-mortarboard" : "bi-phone"}`} /></span>
                        <span className="wm-payee-option__copy"><strong>{payee.name}</strong><small>{payee.provider} · {payee.maskedIdentifier}</small><small>{payee.note}</small></span>
                        <span className={`wm-mini-badge ${available ? "wm-mini-badge--success" : "wm-mini-badge--warning"}`}>{available ? "Verified" : "Review"}</span>
                      </button>
                    );
                  })}
                </div>
                {form.formState.errors.payeeId && <div className="wm-form-error"><i className="bi bi-exclamation-circle" />{form.formState.errors.payeeId.message}</div>}
                <button type="button" className="wm-add-payee-link" onClick={onAddPayee}><i className="bi bi-plus-circle" /> Add a new payee <span>First-use review required</span></button>
              </motion.div>
            )}

            {step === 2 && (
              <motion.div className="wm-pay-stage" key="amount" initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }}>
                <div className="wm-pay-stage__heading"><span className="wm-label">Step 3 of 6</span><h3>Set the payment amount</h3><p>Fees are shown before confirmation. Available balance is protected by your loan guard.</p></div>
                <label className="wm-label" htmlFor="wm-pay-amount">Amount in KES</label>
                <div className="wm-amount-entry"><span>KES</span><input id="wm-pay-amount" inputMode="numeric" autoComplete="off" {...form.register("amount")} aria-invalid={Boolean(form.formState.errors.amount)} /><span className="wm-amount-entry__unit">KES</span></div>
                {form.formState.errors.amount && <div className="wm-form-error"><i className="bi bi-exclamation-circle" />{form.formState.errors.amount.message}</div>}
                <div className="wm-quick-amounts" aria-label="Quick amounts">
                  {[500, 1000, 2500, 5000, 10000].map((amount) => <button key={amount} type="button" onClick={() => form.setValue("amount", String(amount), { shouldValidate: true })}>{kes(amount)}</button>)}
                </div>
                <div className="wm-pay-amount-grid">
                  <div className="row g-3">
                    <div className="col-md-6"><label className="form-label wm-form-label" htmlFor="wm-pay-account-ref">Account / till reference</label><input id="wm-pay-account-ref" className="form-control" placeholder="Optional" {...form.register("accountRef")} /></div>
                    <div className="col-md-6"><label className="form-label wm-form-label" htmlFor="wm-pay-note">Payment note</label><input id="wm-pay-note" className="form-control" placeholder="e.g. December token" {...form.register("note")} /></div>
                  </div>
                </div>
                <div className="wm-fee-preview-inline"><span>Wallet fee</span><strong>{kes(0)}</strong><span>Total debit</span><strong>{kes(amountKes)}</strong><span>Recipient</span><strong>{selectedPayee?.name ?? "Select a payee"}</strong></div>
              </motion.div>
            )}

            {step === 3 && (
              <motion.div className="wm-pay-stage" key="source" initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }}>
                <div className="wm-pay-stage__heading"><span className="wm-label">Step 4 of 6</span><h3>Choose the funding source</h3><p>Pay from your Workmo Wallet or Equity Virtual Account.</p></div>
                <input type="hidden" {...form.register("source")} />
                <div className="wm-source-options">
                  {sources.map((item) => (
                    <button key={item.id} type="button" className={`wm-source-option ${values.source === item.id ? "is-selected" : ""}`} onClick={() => form.setValue("source", item.id, { shouldValidate: true })}>
                      <span className="wm-option-radio" />
                      <span className="wm-source-option__icon"><i className={`bi ${item.id === "wallet" ? "bi-wallet2" : "bi-bank"}`} /></span>
                      <span className="wm-source-option__copy"><strong>{item.label}</strong><small>{item.description}</small><small>Balance {kes(item.balanceKes)} · available {kes(item.availableKes)}</small></span>
                      <span className="wm-source-option__value">{kes(item.availableKes)}</span>
                    </button>
                  ))}
                </div>
                <div className="wm-loan-guard-note"><span className="wm-loan-guard-note__icon"><i className="bi bi-shield-lock" /></span><span><strong>{kes(source.protectedKes)} stays protected</strong><small>Your next repayment is not available for payment. Available now: {kes(source.availableKes)}.</small></span></div>
              </motion.div>
            )}

            {step === 4 && (
              <motion.div className="wm-pay-stage wm-security-stage" key="pin" initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }}>
                <div className="wm-pay-stage__heading"><span className="wm-label">Step 5 of 6</span><h3>Confirm with your wallet PIN</h3><p>Your PIN is checked locally in this simulation and is never sent to a payment rail.</p></div>
                <div className="wm-security-symbol"><i className="bi bi-shield-lock" /></div>
                <label className="wm-label" htmlFor="wm-pay-pin">4-digit wallet PIN</label>
                <input id="wm-pay-pin" type="password" inputMode="numeric" autoComplete="off" maxLength={4} className="form-control wm-pin-input" placeholder="••••" {...form.register("pin")} aria-invalid={Boolean(form.formState.errors.pin)} />
                {form.formState.errors.pin && <div className="wm-form-error"><i className="bi bi-exclamation-circle" />{form.formState.errors.pin.message}</div>}
                <div className="wm-security-footnote"><i className="bi bi-lock-fill" /> Never share your PIN. WORKMO support will not ask for it.</div>
              </motion.div>
            )}

            {step === 5 && (
              <motion.div className="wm-pay-stage" key="review" initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }}>
                <div className="wm-pay-stage__heading"><span className="wm-label">Step 6 of 6</span><h3>Review before paying</h3><p>Confirm the local preview details. No money will move.</p></div>
                <div className="wm-review-list">
                  <div><span>Payee</span><strong>{selectedPayee?.name}</strong><small>{selectedPayee?.provider} · {selectedPayee?.maskedIdentifier}</small></div>
                  <div><span>Category</span><strong>{categoryOptions.find((item) => item.id === values.category)?.label}</strong><small>{selectedPayee?.note}</small></div>
                  <div><span>From</span><strong>{source.label}</strong><small>{kes(source.availableKes)} available</small></div>
                  <div><span>Amount</span><strong>{kes(amountKes)}</strong><small>{values.accountRef || selectedPayee?.maskedIdentifier}</small></div>
                  <div className="wm-review-list__total"><span>Total debit</span><strong>{kes(amountKes)}</strong><small>Wallet fee {kes(0)}</small></div>
                </div>
                <div className="wm-simulated-note"><i className="bi bi-info-circle" /> Confirming creates a local record with a SIM reference. It does not contact M-Pesa, a bank or a merchant.</div>
              </motion.div>
            )}
          </form>

          <div className="wm-pay-footer">
            <button type="button" className="btn btn-light wm-btn-light" onClick={() => step === 0 ? onClose() : setStep((current) => Math.max(0, current - 1))}>{step === 0 ? "Cancel" : <><i className="bi bi-arrow-left me-2" />Back</>}</button>
            {step < 5 ? (
              <button type="button" className="btn btn-primary wm-btn-primary" onClick={() => void goNext()}>Continue<i className="bi bi-arrow-right ms-2" /></button>
            ) : (
              <button type="button" className="btn btn-primary wm-btn-primary" onClick={() => void submit()} disabled={isSubmitting}>{isSubmitting ? <><span className="spinner-border spinner-border-sm me-2" />Creating preview</> : <>Confirm simulated payment<i className="bi bi-arrow-right ms-2" /></>}</button>
            )}
          </div>
        </div>

        <aside className="wm-pay-aside">
          <div className="wm-pay-aside__icon"><i className="bi bi-shield-check" /></div>
          <span className="wm-label">Built-in protection</span>
          <h4>Clear before you pay.</h4>
          <p>New payees need review. Fees and limits are shown before confirmation.</p>
          <div className="wm-pay-aside__rule"><i className="bi bi-check2-circle" /> Loan guard applied automatically</div>
          <div className="wm-pay-aside__rule"><i className="bi bi-check2-circle" /> Wallet PIN required</div>
          <div className="wm-pay-aside__rule"><i className="bi bi-check2-circle" /> Receipt and audit trail created</div>
          <div className="wm-pay-aside__disclaimer">SIMULATED · Payment rails are not connected.</div>
        </aside>
      </div>
    </Overlay>
  );
}

const payeeSchema = z.object({
  name: z.string().trim().min(2, "Enter the payee name."),
  kind: z.enum(["paybill", "till", "member", "merchant", "airtime", "service"]),
  category: z.enum(["bill", "merchant", "workmo-service", "member", "airtime-data"]),
  provider: z.string().trim().min(2, "Enter the provider."),
  identifier: z.string().trim().min(3, "Enter a paybill, till, phone or account number."),
  note: z.string().trim().max(60, "Use 60 characters or fewer."),
  monthlyLimit: z.string().regex(/^\d+$/, "Enter a whole KES amount.").refine((value) => Number(value) >= 100, "Minimum limit is KES 100."),
});

type PayeeForm = z.infer<typeof payeeSchema>;

interface AddPayeeWizardProps {
  open: boolean;
  onClose: () => void;
  onAdd: (input: AddPayeeInput) => Promise<void>;
}

export function AddPayeeWizard({ open, onClose, onAdd }: AddPayeeWizardProps) {
  const [step, setStep] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const form = useForm<PayeeForm>({
    resolver: zodResolver(payeeSchema),
    defaultValues: { name: "", kind: "paybill", category: "bill", provider: "M-Pesa Paybill", identifier: "", note: "", monthlyLimit: "10000" },
  });

  useEffect(() => {
    if (!open) return;
    setStep(0);
    form.reset({ name: "", kind: "paybill", category: "bill", provider: "M-Pesa Paybill", identifier: "", note: "", monthlyLimit: "10000" });
  }, [open, form]);

  const submit = form.handleSubmit(async (data) => {
    setIsSubmitting(true);
    try {
      await onAdd({ name: data.name, kind: data.kind, category: data.category, provider: data.provider, identifier: data.identifier, note: data.note, monthlyLimitKes: Number(data.monthlyLimit) });
      setStep(2);
    } catch {
      // Parent mutation shows the single error toast.
    } finally {
      setIsSubmitting(false);
    }
  });

  const selectKind = (kind: PayeeForm["kind"]) => {
    form.setValue("kind", kind, { shouldValidate: true });
    const category = kind === "paybill" ? "bill" : kind === "member" ? "member" : kind === "airtime" ? "airtime-data" : kind === "service" ? "workmo-service" : "merchant";
    form.setValue("category", category, { shouldValidate: true });
    form.setValue("provider", kind === "paybill" ? "M-Pesa Paybill" : kind === "till" ? "M-Pesa Till" : kind === "member" ? "M-Pesa" : kind === "airtime" ? "Safaricom" : kind === "service" ? "WORKMO" : "Merchant till", { shouldValidate: true });
  };

  return (
    <Overlay open={open} title="Add payee" eyebrow="Payee directory · 3-step setup" description="New payees enter review before they can receive a payment." size="lg" onClose={onClose} className="wm-pay-wizard-dialog">
      <div className="wm-compact-stepper">
        {["Payee details", "Limits", "Review hold"].map((label, index) => <div key={label} className={`wm-compact-step ${index === step ? "is-current" : ""} ${index < step ? "is-complete" : ""}`}><span>{index < step ? <i className="bi bi-check2" /> : index + 1}</span>{label}</div>)}
      </div>
      {step === 0 && (
        <div className="wm-payee-form">
          <div className="wm-payee-kind-tabs" role="tablist" aria-label="Payee type">
            {([["paybill", "Paybill", "bi-receipt"], ["till", "Till", "bi-shop"], ["member", "Member", "bi-people"], ["airtime", "Airtime", "bi-phone"], ["service", "Service", "bi-mortarboard"]] as const).map(([value, label, icon]) => (
              <button key={value} type="button" role="tab" aria-selected={form.watch("kind") === value} className={form.watch("kind") === value ? "is-active" : ""} onClick={() => selectKind(value)}><i className={`bi ${icon}`} />{label}</button>
            ))}
          </div>
          <div className="row g-3">
            <div className="col-md-6"><label className="form-label wm-form-label" htmlFor="wm-payee-name">Payee name</label><input id="wm-payee-name" className="form-control" placeholder="e.g. Kenya Power" {...form.register("name")} /><FieldError message={form.formState.errors.name?.message} /></div>
            <div className="col-md-6"><label className="form-label wm-form-label" htmlFor="wm-payee-provider">Provider</label><input id="wm-payee-provider" className="form-control" {...form.register("provider")} /><FieldError message={form.formState.errors.provider?.message} /></div>
            <div className="col-12"><label className="form-label wm-form-label" htmlFor="wm-payee-identifier">Paybill, till, phone or account number</label><input id="wm-payee-identifier" className="form-control" inputMode="text" autoComplete="off" {...form.register("identifier")} /><FieldError message={form.formState.errors.identifier?.message} /></div>
            <div className="col-12"><label className="form-label wm-form-label" htmlFor="wm-payee-note">A label you will recognize</label><input id="wm-payee-note" className="form-control" placeholder="e.g. Home electricity" {...form.register("note")} /><FieldError message={form.formState.errors.note?.message} /></div>
          </div>
          <div className="wm-simulated-note mt-3"><i className="bi bi-info-circle" /> Ownership checks are simulated. Use a Kenyan paybill, till or phone number for this preview.</div>
          <div className="wm-pay-footer px-0 pb-0"><button type="button" className="btn btn-light wm-btn-light" onClick={onClose}>Cancel</button><button type="button" className="btn btn-primary wm-btn-primary" onClick={async () => { if (await form.trigger(["kind", "category", "name", "provider", "identifier", "note"])) setStep(1); }}>Continue to limits<i className="bi bi-arrow-right ms-2" /></button></div>
        </div>
      )}
      {step === 1 && (
        <div className="wm-payee-form">
          <label className="form-label wm-form-label" htmlFor="wm-payee-limit">Monthly payment limit</label>
          <div className="wm-input-prefix"><span>KES</span><input id="wm-payee-limit" inputMode="numeric" {...form.register("monthlyLimit")} /></div>
          <FieldError message={form.formState.errors.monthlyLimit?.message} />
          <div className="wm-payee-review-summary"><span>Payee</span><strong>{form.getValues("name") || "Not set"}</strong><span>Identifier</span><strong>{form.getValues("identifier") || "Not set"}</strong><span>Limit</span><strong>{kes(Number(form.getValues("monthlyLimit") || 0))} / month</strong></div>
          <div className="wm-pay-footer px-0 pb-0"><button type="button" className="btn btn-light wm-btn-light" onClick={() => setStep(0)}><i className="bi bi-arrow-left me-2" />Back</button><button type="button" className="btn btn-primary wm-btn-primary" onClick={() => void submit()} disabled={isSubmitting}>{isSubmitting ? "Saving preview" : "Add payee"}<i className="bi bi-arrow-right ms-2" /></button></div>
        </div>
      )}
      {step === 2 && (
        <div className="wm-payee-added"><span className="wm-payee-added__icon"><i className="bi bi-shield-check" /></span><h3>Added with a review hold</h3><p>{form.getValues("name")} cannot receive a payment until the first-use review is complete.</p><div className="wm-simulated-note"><i className="bi bi-info-circle" /> SIMULATED · no payee ownership check or payment request was made.</div><button type="button" className="btn btn-primary wm-btn-primary w-100 mt-3" onClick={onClose}>Return to Pay</button></div>
      )}
    </Overlay>
  );
}

const scheduledSchema = z.object({
  payeeId: z.string().min(1, "Choose a payee."),
  amount: z.string().regex(/^\d+$/, "Use whole KES only.").refine((value) => Number(value) >= 50, "Minimum payment is KES 50."),
  source: z.enum(["wallet", "virtual-account"]),
  cadence: z.enum(["monthly", "weekly", "quarterly"]),
  nextDueAt: z.string().min(1, "Choose the next due date."),
  note: z.string().max(80),
});

type ScheduledForm = z.infer<typeof scheduledSchema>;

interface ScheduledPaymentWizardProps {
  open: boolean;
  sources: PaySourceSummary[];
  payees: Payee[];
  onClose: () => void;
  onSave: (input: CreateScheduledPaymentInput) => Promise<void>;
}

export function ScheduledPaymentWizard({ open, sources, payees, onClose, onSave }: ScheduledPaymentWizardProps) {
  const [isSaving, setIsSaving] = useState(false);
  const form = useForm<ScheduledForm>({
    resolver: zodResolver(scheduledSchema),
    defaultValues: { payeeId: "", amount: "1000", source: "wallet", cadence: "monthly", nextDueAt: "2026-12-14", note: "" },
  });

  useEffect(() => {
    if (!open) return;
    form.reset({ payeeId: "", amount: "1000", source: "wallet", cadence: "monthly", nextDueAt: "2026-12-14", note: "" });
  }, [open, form]);

  const submit = form.handleSubmit(async (data) => {
    setIsSaving(true);
    try {
      await onSave({ payeeId: data.payeeId, amountKes: Number(data.amount), source: data.source, cadence: data.cadence, nextDueAt: `${data.nextDueAt}T09:00:00+03:00`, note: data.note });
      onClose();
    } catch {
      // Parent mutation shows the single error toast.
    } finally {
      setIsSaving(false);
    }
  });

  return (
    <Overlay open={open} title="Schedule payment" eyebrow="Recurring bills · local preview" description="Set a recurring wallet payment. It stays in this preview until the live scheduler is connected." size="lg" onClose={onClose} className="wm-pay-wizard-dialog">
      <form className="wm-scheduled-form" onSubmit={(event) => void submit(event)}>
        <div className="row g-3">
          <div className="col-12"><label className="form-label wm-form-label" htmlFor="wm-scheduled-payee">Payee</label><select id="wm-scheduled-payee" className="form-select" {...form.register("payeeId")}><option value="">Choose a payee</option>{payees.map((payee) => <option key={payee.id} value={payee.id}>{payee.name} · {payee.maskedIdentifier}</option>)}</select><FieldError message={form.formState.errors.payeeId?.message} /></div>
          <div className="col-md-6"><label className="form-label wm-form-label" htmlFor="wm-scheduled-amount">Amount</label><div className="wm-input-prefix"><span>KES</span><input id="wm-scheduled-amount" inputMode="numeric" {...form.register("amount")} /></div><FieldError message={form.formState.errors.amount?.message} /></div>
          <div className="col-md-6"><label className="form-label wm-form-label" htmlFor="wm-scheduled-source">Source</label><select id="wm-scheduled-source" className="form-select" {...form.register("source")}>{sources.map((source) => <option key={source.id} value={source.id}>{source.label}</option>)}</select></div>
          <div className="col-md-6"><label className="form-label wm-form-label" htmlFor="wm-scheduled-cadence">Frequency</label><select id="wm-scheduled-cadence" className="form-select" {...form.register("cadence")}><option value="weekly">Weekly</option><option value="monthly">Monthly</option><option value="quarterly">Quarterly</option></select></div>
          <div className="col-md-6"><label className="form-label wm-form-label" htmlFor="wm-scheduled-due">Next due date</label><input id="wm-scheduled-due" type="date" className="form-control" {...form.register("nextDueAt")} /><FieldError message={form.formState.errors.nextDueAt?.message} /></div>
          <div className="col-12"><label className="form-label wm-form-label" htmlFor="wm-scheduled-note">Note</label><input id="wm-scheduled-note" className="form-control" placeholder="e.g. Home electricity" {...form.register("note")} /></div>
        </div>
        <div className="wm-simulated-note mt-3"><i className="bi bi-info-circle" /> SIMULATED · no recurring payment is created with a bank or merchant.</div>
        <div className="wm-pay-footer px-0 pb-0"><button type="button" className="btn btn-light wm-btn-light" onClick={onClose}>Cancel</button><button type="submit" className="btn btn-primary wm-btn-primary" disabled={isSaving}>{isSaving ? "Saving preview" : "Save schedule"}<i className="bi bi-arrow-right ms-2" /></button></div>
      </form>
    </Overlay>
  );
}

const splitItemSchema = z.object({
  payeeId: z.string().min(1, "Choose a payee."),
  amount: z.string().regex(/^\d+$/, "Use whole KES only.").refine((value) => Number(value) >= 50, "Minimum item is KES 50."),
  note: z.string().max(50),
});

type SplitItemForm = z.infer<typeof splitItemSchema>;

interface SplitPaymentWizardProps {
  open: boolean;
  sources: PaySourceSummary[];
  payees: Payee[];
  onClose: () => void;
  onSubmit: (input: CreateSplitPaymentInput) => Promise<void>;
}

export function SplitPaymentWizard({ open, sources, payees, onClose, onSubmit }: SplitPaymentWizardProps) {
  const [step, setStep] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [source, setSource] = useState<PaySource>("wallet");
  const [pin, setPin] = useState("");
  const [pinError, setPinError] = useState("");
  const [items, setItems] = useState<SplitItemForm[]>([
    { payeeId: "", amount: "1000", note: "" },
    { payeeId: "", amount: "500", note: "" },
  ]);
  const [itemErrors, setItemErrors] = useState<string[]>([]);

  useEffect(() => {
    if (!open) return;
    setStep(0);
    setSource("wallet");
    setPin("");
    setPinError("");
    setItems([{ payeeId: "", amount: "1000", note: "" }, { payeeId: "", amount: "500", note: "" }]);
    setItemErrors([]);
  }, [open]);

  const totalKes = items.reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const selectedSource = sources.find((item) => item.id === source) ?? sources[0];

  const updateItem = (index: number, patch: Partial<SplitItemForm>) => {
    setItems((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, ...patch } : item));
  };

  const validateItems = () => {
    const errors = items.map((item) => {
      const parsed = splitItemSchema.safeParse(item);
      if (!parsed.success) return parsed.error.issues[0]?.message ?? "Check this item.";
      const payee = payees.find((candidate) => candidate.id === item.payeeId);
      if (!payee || payee.status !== "active" || !payee.verified) return "Choose an active verified payee.";
      return "";
    });
    setItemErrors(errors);
    return errors.every((error) => !error);
  };

  const submit = async () => {
    if (!/^\d{4}$/.test(pin)) {
      setPinError("Enter the 4-digit wallet PIN.");
      return;
    }
    setPinError("");
    setIsSubmitting(true);
    try {
      await onSubmit({
        source,
        pin,
        items: items.map((item) => ({ id: `split-${item.payeeId}-${item.amount}`, payeeId: item.payeeId, payeeName: payees.find((payee) => payee.id === item.payeeId)?.name ?? "", category: payees.find((payee) => payee.id === item.payeeId)?.category ?? "bill", amountKes: Number(item.amount), note: item.note })),
      });
    } catch {
      // Parent mutation shows the single error toast.
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Overlay open={open} title="Split payment" eyebrow="One batch · multiple payees" description="Build a local batch, check the total and confirm with your wallet PIN." size="xl" onClose={onClose} className="wm-pay-wizard-dialog">
      <div className="wm-compact-stepper">
        {["Payees and amounts", "Wallet PIN", "Review batch"].map((label, index) => <div key={label} className={`wm-compact-step ${index === step ? "is-current" : ""} ${index < step ? "is-complete" : ""}`}><span>{index < step ? <i className="bi bi-check2" /> : index + 1}</span>{label}</div>)}
      </div>
      {step === 0 && (
        <div className="wm-split-form">
          <div className="wm-split-source-row">
            <label className="form-label wm-form-label" htmlFor="wm-split-source">Funding source</label>
            <select id="wm-split-source" className="form-select" value={source} onChange={(event) => setSource(event.target.value as PaySource)}>{sources.map((item) => <option key={item.id} value={item.id}>{item.label} · {kes(item.availableKes)} available</option>)}</select>
          </div>
          <div className="wm-split-items">
            {items.map((item, index) => (
              <div className="wm-split-item" key={index}>
                <div className="wm-split-item__head"><span className="wm-label">Payee {index + 1}</span>{items.length > 2 && <button type="button" aria-label={`Remove split item ${index + 1}`} onClick={() => setItems((current) => current.filter((_, itemIndex) => itemIndex !== index))}><i className="bi bi-trash3" /></button>}</div>
                <div className="row g-2">
                  <div className="col-md-5"><label className="form-label wm-form-label" htmlFor={`wm-split-payee-${index}`}>Payee</label><select id={`wm-split-payee-${index}`} className="form-select" value={item.payeeId} onChange={(event) => updateItem(index, { payeeId: event.target.value })}><option value="">Choose payee</option>{payees.map((payee) => <option key={payee.id} value={payee.id} disabled={payee.status !== "active" || !payee.verified}>{payee.name} · {payee.maskedIdentifier}</option>)}</select></div>
                  <div className="col-md-3"><label className="form-label wm-form-label" htmlFor={`wm-split-amount-${index}`}>Amount</label><div className="wm-input-prefix"><span>KES</span><input id={`wm-split-amount-${index}`} inputMode="numeric" value={item.amount} onChange={(event) => updateItem(index, { amount: event.target.value.replace(/\D/g, "") })} /></div></div>
                  <div className="col-md-4"><label className="form-label wm-form-label" htmlFor={`wm-split-note-${index}`}>Note</label><input id={`wm-split-note-${index}`} className="form-control" value={item.note} onChange={(event) => updateItem(index, { note: event.target.value })} placeholder="Optional" /></div>
                </div>
                {itemErrors[index] && <div className="wm-form-error"><i className="bi bi-exclamation-circle" />{itemErrors[index]}</div>}
              </div>
            ))}
          </div>
          <button type="button" className="wm-add-split-item" onClick={() => setItems((current) => [...current, { payeeId: "", amount: "500", note: "" }])}><i className="bi bi-plus-circle" /> Add another payee</button>
          <div className="wm-split-total"><span>Batch total</span><strong>{kes(totalKes)}</strong><small>{items.length} payees · {selectedSource?.label}</small></div>
          {totalKes > (selectedSource?.availableKes ?? 0) && <div className="wm-form-error"><i className="bi bi-exclamation-circle" />Batch total exceeds available balance.</div>}
          <div className="wm-pay-footer px-0 pb-0"><button type="button" className="btn btn-light wm-btn-light" onClick={onClose}>Cancel</button><button type="button" className="btn btn-primary wm-btn-primary" onClick={() => { if (validateItems() && totalKes <= (selectedSource?.availableKes ?? 0)) setStep(1); }}>Continue to PIN<i className="bi bi-arrow-right ms-2" /></button></div>
        </div>
      )}
      {step === 1 && (
        <div className="wm-security-stage">
          <div className="wm-security-symbol"><i className="bi bi-shield-lock" /></div>
          <label className="wm-label" htmlFor="wm-split-pin">4-digit wallet PIN</label>
          <input id="wm-split-pin" type="password" inputMode="numeric" autoComplete="off" maxLength={4} className="form-control wm-pin-input" placeholder="••••" value={pin} onChange={(event) => { setPin(event.target.value.replace(/\D/g, "")); setPinError(""); }} />
          {pinError && <div className="wm-form-error"><i className="bi bi-exclamation-circle" />{pinError}</div>}
          <div className="wm-security-footnote"><i className="bi bi-lock-fill" /> Checked locally. No credential is stored or sent.</div>
          <div className="wm-pay-footer px-0 pb-0"><button type="button" className="btn btn-light wm-btn-light" onClick={() => setStep(0)}><i className="bi bi-arrow-left me-2" />Back</button><button type="button" className="btn btn-primary wm-btn-primary" onClick={() => { if (/^\d{4}$/.test(pin)) { setPinError(""); setStep(2); } else setPinError("Enter the 4-digit wallet PIN."); }}>Continue to review<i className="bi bi-arrow-right ms-2" /></button></div>
        </div>
      )}
      {step === 2 && (
        <div className="wm-split-review">
          <div className="wm-review-list">
            {items.map((item, index) => {
              const payee = payees.find((candidate) => candidate.id === item.payeeId);
              return <div key={index}><span>Payee {index + 1}</span><strong>{payee?.name}</strong><small>{kes(Number(item.amount))} · {item.note || payee?.maskedIdentifier}</small></div>;
            })}
            <div className="wm-review-list__total"><span>Batch total</span><strong>{kes(totalKes)}</strong><small>{selectedSource?.label} · fee {kes(0)}</small></div>
          </div>
          <div className="wm-simulated-note"><i className="bi bi-info-circle" /> Confirming creates local batch and transaction records. No payment rail is contacted.</div>
          <div className="wm-pay-footer px-0 pb-0"><button type="button" className="btn btn-light wm-btn-light" onClick={() => setStep(1)}><i className="bi bi-arrow-left me-2" />Back</button><button type="button" className="btn btn-primary wm-btn-primary" onClick={() => void submit()} disabled={isSubmitting}>{isSubmitting ? "Creating batch" : "Confirm simulated batch"}<i className="bi bi-arrow-right ms-2" /></button></div>
        </div>
      )}
    </Overlay>
  );
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <div className="wm-form-error"><i className="bi bi-exclamation-circle" />{message}</div>;
}
