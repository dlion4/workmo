import { zodResolver } from "@hookform/resolvers/zod";
import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod/v3";
import { Overlay } from "@/finance-dashboard/components/Overlay";
import { kes } from "@/finance-dashboard/data/format";
import type {
  SaveSosMandateInput,
  SosCadence,
  SosClaimRecord,
  SosFundDashboardData,
  SosFundingSource,
  SosMandate,
  SosTierSpec,
  TopUpSosFundInput,
  TriggerSosClaimPreviewInput,
} from "@/finance-dashboard/types/finance";

const enrollSchema = z.object({
  amount: z
    .string()
    .regex(/^\d+$/, "Use whole KES amounts.")
    .refine((v) => Number(v) >= 200 && Number(v) <= 50_000, "Choose between KES 200 and KES 50,000."),
  cadence: z.enum(["monthly", "biweekly", "weekly"]),
  source: z.enum(["wallet", "virtual-account", "mpesa"]),
  startDate: z.string().min(1, "Select a start date."),
  emergencyContactName: z.string().trim().min(3, "Enter a full name."),
  emergencyContactPhone: z.string().trim().min(9, "Enter a valid +254 phone number."),
  emergencyContactRelation: z.string().trim().min(2, "Enter relationship."),
  pin: z.string().regex(/^\d{4}$/, "Enter your 4-digit wallet PIN."),
});

type EnrollForm = z.infer<typeof enrollSchema>;
const enrollSteps = ["Tier goal", "Contribution", "Source & start", "Next of kin", "PIN & confirm"];

interface EnrollWizardProps {
  open: boolean;
  mandate: SosMandate;
  balanceKes: number;
  sources: SosFundDashboardData["sources"];
  tiers: SosTierSpec[];
  initialAmount?: number;
  initialCadence?: SosCadence;
  onClose: () => void;
  onSubmit: (input: SaveSosMandateInput) => Promise<void>;
}

export function SosEnrollWizard({
  open,
  mandate,
  balanceKes,
  sources,
  tiers,
  initialAmount,
  initialCadence,
  onClose,
  onSubmit,
}: EnrollWizardProps) {
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const form = useForm<EnrollForm>({
    resolver: zodResolver(enrollSchema),
    mode: "onTouched",
    defaultValues: {
      amount: String(mandate.amountKes),
      cadence: mandate.cadence,
      source: mandate.source,
      startDate: "2027-01-01",
      emergencyContactName: mandate.emergencyContactName,
      emergencyContactPhone: mandate.emergencyContactPhone,
      emergencyContactRelation: mandate.emergencyContactRelation,
      pin: "",
    },
  });
  const values = form.watch();
  const resetForm = form.reset;

  useEffect(() => {
    if (!open) return;
    setStep(0);
    resetForm({
      amount: String(initialAmount ?? mandate.amountKes),
      cadence: initialCadence ?? mandate.cadence,
      source: mandate.source,
      startDate: "2027-01-01",
      emergencyContactName: mandate.emergencyContactName,
      emergencyContactPhone: mandate.emergencyContactPhone,
      emergencyContactRelation: mandate.emergencyContactRelation,
      pin: "",
    });
  }, [open, mandate, initialAmount, initialCadence, resetForm]);

  const amountKes = Number(values.amount || 0);
  const projected90d =
    balanceKes + amountKes * (values.cadence === "weekly" ? 12 : values.cadence === "biweekly" ? 6 : 3);

  const next = async () => {
    const stepFields: Array<Array<keyof EnrollForm>> = [
      [],
      ["amount", "cadence"],
      ["source", "startDate"],
      ["emergencyContactName", "emergencyContactPhone", "emergencyContactRelation"],
    ];
    const fields = stepFields[step];
    if (!fields.length || (await form.trigger(fields))) setStep((s) => s + 1);
  };

  const submit = form.handleSubmit(async (data) => {
    setBusy(true);
    try {
      await onSubmit({
        amountKes: Number(data.amount),
        cadence: data.cadence,
        source: data.source,
        startDate: data.startDate,
        emergencyContactName: data.emergencyContactName,
        emergencyContactPhone: data.emergencyContactPhone,
        emergencyContactRelation: data.emergencyContactRelation,
        pin: data.pin,
      });
    } catch {
      // Parent mutation handles toast feedback
    } finally {
      setBusy(false);
    }
  });

  return (
    <Overlay
      open={open}
      title="Self-enroll & contribution mandate"
      eyebrow="F-11 · 5-step SOS protection setup"
      description="Choose your contribution, cadence and funding rail. SIMULATED mandate — no real funds are debited."
      size="lg"
      onClose={onClose}
      className="page-fin-sos-fund"
    >
      <div className="wm-stepper wm-stepper--five" aria-label={`Step ${step + 1} of ${enrollSteps.length}`}>
        {enrollSteps.map((label, idx) => (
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
          <motion.div key="s0" initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} className="wm-option-grid wm-option-grid--three">
            {tiers.map((tier) => {
              const unlocked = balanceKes >= tier.minBalanceKes;
              return (
                <div key={tier.id} className={`wm-tier-pick ${unlocked ? "is-unlocked" : ""}`}>
                  <div className="wm-tier-pick__head">
                    <strong>{tier.name}</strong>
                    <span className={`wm-badge ${unlocked ? "wm-badge--ready" : "wm-badge--neutral"}`}>
                      {unlocked ? "Unlocked" : "Target"}
                    </span>
                  </div>
                  <div className="wm-tier-pick__range">{tier.maxBalanceLabel}</div>
                  <p>{tier.summary}</p>
                  <small>Cover cap {kes(tier.maxCoverKes)} · {tier.responseSla}</small>
                </div>
              );
            })}
          </motion.div>
        )}

        {step === 1 && (
          <motion.div key="s1" initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }}>
            <label className="wm-label-text" htmlFor="wm-sos-amt">Contribution per cycle (KES)</label>
            <input id="wm-sos-amt" inputMode="numeric" className="form-control wm-input wm-num" {...form.register("amount")} />
            {form.formState.errors.amount && <p className="wm-error"><i className="bi bi-exclamation-circle" /> {form.formState.errors.amount.message}</p>}
            <div className="wm-preset-row mt-2">
              {[500, 1_000, 1_500, 2_500, 5_000].map((amt) => (
                <button key={amt} type="button" className={amountKes === amt ? "is-active" : ""} onClick={() => form.setValue("amount", String(amt), { shouldValidate: true })}>
                  {kes(amt)}
                </button>
              ))}
            </div>
            <span className="wm-label-text mt-3">Cadence</span>
            <div className="wm-option-grid wm-option-grid--three">
              {([
                ["monthly", "Monthly", "12× / year · payroll aligned"],
                ["biweekly", "2-weekly", "26× / year · faster build"],
                ["weekly", "Weekly", "52× / year · rapid shield"],
              ] as const).map(([id, label, sub]) => (
                <button key={id} type="button" className={`wm-option ${values.cadence === id ? "is-selected" : ""}`} onClick={() => form.setValue("cadence", id, { shouldValidate: true })}>
                  <span className="wm-option__copy"><strong>{label}</strong><small>{sub}</small></span>
                  <span className="wm-radio" />
                </button>
              ))}
            </div>
            <p className="wm-hint"><i className="bi bi-graph-up-arrow" /> 90-day projected balance: <strong className="wm-num">{kes(projected90d)}</strong></p>
          </motion.div>
        )}

        {step === 2 && (
          <motion.div key="s2" initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }}>
            <span className="wm-label-text">Funding source</span>
            <div className="wm-option-grid">
              {sources.map((src) => (
                <button key={src.id} type="button" className={`wm-option ${values.source === src.id ? "is-selected" : ""}`} onClick={() => form.setValue("source", src.id as SosFundingSource, { shouldValidate: true })}>
                  <span className="wm-icon-tile wm-tone-sos"><i className={`bi ${src.id === "wallet" ? "bi-wallet2" : src.id === "virtual-account" ? "bi-bank" : "bi-phone"}`} /></span>
                  <span className="wm-option__copy"><strong>{src.label}</strong><small>{src.masked} · {src.eta}</small></span>
                  <span className="wm-radio" />
                </button>
              ))}
            </div>
            <label className="wm-label-text mt-3" htmlFor="wm-sos-start">Next debit date (EAT)</label>
            <input id="wm-sos-start" type="date" className="form-control wm-input" {...form.register("startDate")} />
            {form.formState.errors.startDate && <p className="wm-error"><i className="bi bi-exclamation-circle" /> {form.formState.errors.startDate.message}</p>}
          </motion.div>
        )}

        {step === 3 && (
          <motion.div key="s3" initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} className="row g-3">
            <div className="col-md-6">
              <label className="wm-label-text" htmlFor="wm-nok-name">Emergency contact in Kenya</label>
              <input id="wm-nok-name" className="form-control wm-input" {...form.register("emergencyContactName")} />
              {form.formState.errors.emergencyContactName && <p className="wm-error"><i className="bi bi-exclamation-circle" /> {form.formState.errors.emergencyContactName.message}</p>}
            </div>
            <div className="col-md-6">
              <label className="wm-label-text" htmlFor="wm-nok-phone">Phone (+254)</label>
              <input id="wm-nok-phone" className="form-control wm-input wm-num" {...form.register("emergencyContactPhone")} />
              {form.formState.errors.emergencyContactPhone && <p className="wm-error"><i className="bi bi-exclamation-circle" /> {form.formState.errors.emergencyContactPhone.message}</p>}
            </div>
            <div className="col-12">
              <label className="wm-label-text" htmlFor="wm-nok-rel">Relationship & role</label>
              <input id="wm-nok-rel" className="form-control wm-input" {...form.register("emergencyContactRelation")} />
              {form.formState.errors.emergencyContactRelation && <p className="wm-error"><i className="bi bi-exclamation-circle" /> {form.formState.errors.emergencyContactRelation.message}</p>}
            </div>
          </motion.div>
        )}

        {step === 4 && (
          <motion.div key="s4" initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }}>
            <dl className="wm-review">
              <div><dt>Contribution</dt><dd className="wm-num">{kes(amountKes)} · {values.cadence === "biweekly" ? "2-weekly" : values.cadence}</dd></div>
              <div><dt>Funding rail</dt><dd>{sources.find((s) => s.id === values.source)?.label}</dd></div>
              <div><dt>Next collection</dt><dd>{values.startDate} · 08:00 EAT</dd></div>
              <div><dt>Emergency contact</dt><dd>{values.emergencyContactName} ({values.emergencyContactPhone})</dd></div>
            </dl>
            <label className="wm-label-text mt-3" htmlFor="wm-sos-pin">4-digit wallet PIN (demo: any 4 digits)</label>
            <input id="wm-sos-pin" type="password" inputMode="numeric" maxLength={4} placeholder="••••" className="form-control wm-input wm-pin" {...form.register("pin")} />
            {form.formState.errors.pin && <p className="wm-error"><i className="bi bi-exclamation-circle" /> {form.formState.errors.pin.message}</p>}
            <p className="wm-note"><i className="bi bi-info-circle" /> SIMULATED mandate · updates your local SOS schedule and ledger preview only.</p>
          </motion.div>
        )}
      </form>

      <div className="wm-modal-actions">
        <button type="button" className="btn wm-btn wm-btn--ghost" onClick={() => (step === 0 ? onClose() : setStep(step - 1))}>
          {step === 0 ? "Cancel" : "Back"}
        </button>
        {step < 4 ? (
          <button type="button" className="btn wm-btn wm-btn--sos" onClick={() => void next()}>
            Continue <i className="bi bi-arrow-right" />
          </button>
        ) : (
          <button type="button" className="btn wm-btn wm-btn--sos" disabled={busy} onClick={() => void submit()}>
            {busy ? <><span className="wm-spin" /> Saving</> : <>Confirm mandate <i className="bi bi-check2" /></>}
          </button>
        )}
      </div>
    </Overlay>
  );
}

const topUpSchema = z.object({
  amount: z.string().regex(/^\d+$/, "Use whole KES.").refine((v) => Number(v) >= 200, "Minimum top-up is KES 200."),
  source: z.enum(["wallet", "virtual-account", "mpesa"]),
  note: z.string().max(60),
  pin: z.string().regex(/^\d{4}$/, "Enter your 4-digit wallet PIN."),
});

type TopUpForm = z.infer<typeof topUpSchema>;

interface TopUpWizardProps {
  open: boolean;
  sources: SosFundDashboardData["sources"];
  onClose: () => void;
  onSubmit: (input: TopUpSosFundInput) => Promise<void>;
}

export function SosTopUpWizard({ open, sources, onClose, onSubmit }: TopUpWizardProps) {
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const form = useForm<TopUpForm>({
    resolver: zodResolver(topUpSchema),
    defaultValues: { amount: "1500", source: "wallet", note: "Extra SOS reserve boost", pin: "" },
  });
  const values = form.watch();
  const resetForm = form.reset;

  useEffect(() => {
    if (!open) return;
    setStep(0);
    resetForm({ amount: "1500", source: "wallet", note: "Extra SOS reserve boost", pin: "" });
  }, [open, resetForm]);

  const next = async () => {
    const map: Array<Array<keyof TopUpForm>> = [["amount"], ["source", "note"], ["pin"]];
    if (await form.trigger(map[step])) setStep((s) => s + 1);
  };

  const submit = form.handleSubmit(async (data) => {
    setBusy(true);
    try {
      await onSubmit({ amountKes: Number(data.amount), source: data.source, note: data.note, pin: data.pin });
      onClose();
    } catch {
      // Parent handles toast
    } finally {
      setBusy(false);
    }
  });

  return (
    <Overlay
      open={open}
      title="One-off SOS reserve boost"
      eyebrow="F-11 · 4-step instant contribution"
      description="Add an extra deposit to raise your SOS balance immediately (SIMULATED)."
      size="md"
      onClose={onClose}
      className="page-fin-sos-fund"
    >
      <div className="wm-stepper">
        {["Amount", "Source", "PIN", "Confirm"].map((label, idx) => (
          <span key={label} className={`wm-stepper__step ${idx === step ? "is-current" : ""} ${idx < step ? "is-done" : ""}`}>
            <span>{idx < step ? <i className="bi bi-check2" /> : idx + 1}</span>{label}
          </span>
        ))}
      </div>

      {step === 0 && (
        <div>
          <label className="wm-label-text" htmlFor="wm-topup-amt">Boost amount (KES)</label>
          <input id="wm-topup-amt" inputMode="numeric" className="form-control wm-input wm-num" {...form.register("amount")} />
          {form.formState.errors.amount && <p className="wm-error"><i className="bi bi-exclamation-circle" /> {form.formState.errors.amount.message}</p>}
          <div className="wm-preset-row mt-2">
            {[500, 1_500, 3_000, 5_000].map((amt) => (
              <button key={amt} type="button" className={Number(values.amount) === amt ? "is-active" : ""} onClick={() => form.setValue("amount", String(amt), { shouldValidate: true })}>
                {kes(amt)}
              </button>
            ))}
          </div>
        </div>
      )}

      {step === 1 && (
        <div>
          <div className="wm-option-grid">
            {sources.map((src) => (
              <button key={src.id} type="button" className={`wm-option ${values.source === src.id ? "is-selected" : ""}`} onClick={() => form.setValue("source", src.id as SosFundingSource)}>
                <span className="wm-option__copy"><strong>{src.label}</strong><small>Avail. {kes(src.availableKes)}</small></span>
                <span className="wm-radio" />
              </button>
            ))}
          </div>
          <label className="wm-label-text mt-3" htmlFor="wm-topup-note">Note</label>
          <input id="wm-topup-note" className="form-control wm-input" {...form.register("note")} />
        </div>
      )}

      {step === 2 && (
        <div>
          <label className="wm-label-text" htmlFor="wm-topup-pin">4-digit wallet PIN</label>
          <input id="wm-topup-pin" type="password" inputMode="numeric" maxLength={4} placeholder="••••" className="form-control wm-input wm-pin" {...form.register("pin")} />
          {form.formState.errors.pin && <p className="wm-error"><i className="bi bi-exclamation-circle" /> {form.formState.errors.pin.message}</p>}
        </div>
      )}

      {step === 3 && (
        <div>
          <dl className="wm-review">
            <div><dt>Boost amount</dt><dd className="wm-num">{kes(Number(values.amount || 0))}</dd></div>
            <div><dt>Source</dt><dd>{sources.find((s) => s.id === values.source)?.label}</dd></div>
            <div><dt>Note</dt><dd>{values.note || "SOS boost"}</dd></div>
          </dl>
          <p className="wm-note"><i className="bi bi-info-circle" /> SIMULATED · posts to the local ledger preview only.</p>
        </div>
      )}

      <div className="wm-modal-actions">
        <button type="button" className="btn wm-btn wm-btn--ghost" onClick={() => (step === 0 ? onClose() : setStep(step - 1))}>{step === 0 ? "Cancel" : "Back"}</button>
        {step < 3 ? (
          <button type="button" className="btn wm-btn wm-btn--sos" onClick={() => void next()}>Continue <i className="bi bi-arrow-right" /></button>
        ) : (
          <button type="button" className="btn wm-btn wm-btn--sos" disabled={busy} onClick={() => void submit()}>
            {busy ? <><span className="wm-spin" /> Posting</> : <>Confirm boost <i className="bi bi-check2" /></>}
          </button>
        )}
      </div>
    </Overlay>
  );
}

const claimSchema = z.object({
  category: z.enum(["conflict", "repatriation", "legal", "safe-house", "medical"]),
  severity: z.enum(["moderate", "high", "critical"]),
  country: z.string().trim().min(2, "Enter host country."),
  city: z.string().trim().min(2, "Enter city or district."),
  estimated: z.string().regex(/^\d+$/, "Use whole KES.").refine((v) => Number(v) >= 1_000, "Minimum estimate is KES 1,000."),
  summary: z.string().trim().min(8, "Describe what assistance is needed (min 8 characters).").max(160),
});

type ClaimForm = z.infer<typeof claimSchema>;

interface ClaimWizardProps {
  open: boolean;
  tier: SosTierSpec;
  onClose: () => void;
  onSubmit: (input: TriggerSosClaimPreviewInput) => Promise<void>;
}

export function SosClaimPreviewWizard({ open, tier, onClose, onSubmit }: ClaimWizardProps) {
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const form = useForm<ClaimForm>({
    resolver: zodResolver(claimSchema),
    defaultValues: {
      category: "repatriation",
      severity: "high",
      country: "Saudi Arabia",
      city: "Riyadh · Al Olaya",
      estimated: "48000",
      summary: "Requesting safe-house escort and exit-permit check.",
    },
  });
  const values = form.watch();
  const resetForm = form.reset;

  useEffect(() => {
    if (!open) return;
    setStep(0);
    resetForm({
      category: "repatriation",
      severity: "high",
      country: "Saudi Arabia",
      city: "Riyadh · Al Olaya",
      estimated: "48000",
      summary: "Requesting safe-house escort and exit-permit check.",
    });
  }, [open, resetForm]);

  const next = async () => {
    const map: Array<Array<keyof ClaimForm>> = [["category", "severity"], ["country", "city", "summary"], ["estimated"]];
    if (await form.trigger(map[step])) setStep((s) => s + 1);
  };

  const submit = form.handleSubmit(async (data) => {
    setBusy(true);
    try {
      await onSubmit({
        category: data.category as SosClaimRecord["category"],
        severity: data.severity,
        country: data.country,
        city: data.city,
        estimatedKes: Number(data.estimated),
        summary: data.summary,
      });
      onClose();
    } catch {
      // Parent handles toast
    } finally {
      setBusy(false);
    }
  });

  return (
    <Overlay
      open={open}
      title="Preview SOS incident & fund claim"
      eyebrow="S8 · SIMULATED emergency dispatch"
      description="If you are in real danger, call local emergency services or the nearest Kenyan embassy immediately. This wizard is a SIMULATED preview."
      size="lg"
      onClose={onClose}
      className="page-fin-sos-fund"
    >
      <div className="wm-stepper">
        {["Crisis type", "Location", "Cover check", "Log preview"].map((label, idx) => (
          <span key={label} className={`wm-stepper__step ${idx === step ? "is-current" : ""} ${idx < step ? "is-done" : ""}`}>
            <span>{idx < step ? <i className="bi bi-check2" /> : idx + 1}</span>{label}
          </span>
        ))}
      </div>

      {step === 0 && (
        <div>
          <span className="wm-label-text">Emergency category</span>
          <div className="wm-option-grid">
            {([
              ["repatriation", "Repatriation extraction", "Flight + airport escort home"],
              ["conflict", "Violence / conflict", "Immediate relocation & consular alert"],
              ["legal", "Court order / passport held", "Local labour & exit-visa lawyer"],
              ["safe-house", "Temporary safe house", "Vetted shelter, meals & SIM"],
              ["medical", "Medical emergency", "Partner hospital admission"],
            ] as const).map(([id, title, sub]) => (
              <button key={id} type="button" className={`wm-option ${values.category === id ? "is-selected" : ""}`} onClick={() => form.setValue("category", id)}>
                <span className="wm-option__copy"><strong>{title}</strong><small>{sub}</small></span>
                <span className="wm-radio" />
              </button>
            ))}
          </div>
          <span className="wm-label-text mt-3">Severity</span>
          <div className="wm-preset-row">
            {(["moderate", "high", "critical"] as const).map((sev) => (
              <button key={sev} type="button" className={values.severity === sev ? "is-active" : ""} onClick={() => form.setValue("severity", sev)}>
                {sev[0].toUpperCase() + sev.slice(1)}
              </button>
            ))}
          </div>
        </div>
      )}

      {step === 1 && (
        <div className="row g-3">
          <div className="col-md-6">
            <label className="wm-label-text" htmlFor="wm-clm-country">Country</label>
            <input id="wm-clm-country" className="form-control wm-input" {...form.register("country")} />
          </div>
          <div className="col-md-6">
            <label className="wm-label-text" htmlFor="wm-clm-city">City / landmark</label>
            <input id="wm-clm-city" className="form-control wm-input" {...form.register("city")} />
          </div>
          <div className="col-12">
            <label className="wm-label-text" htmlFor="wm-clm-sum">Situation summary</label>
            <textarea id="wm-clm-sum" rows={3} className="form-control wm-input" {...form.register("summary")} />
            {form.formState.errors.summary && <p className="wm-error"><i className="bi bi-exclamation-circle" /> {form.formState.errors.summary.message}</p>}
          </div>
        </div>
      )}

      {step === 2 && (
        <div>
          <label className="wm-label-text" htmlFor="wm-clm-est">Estimated claim allocation (KES)</label>
          <input id="wm-clm-est" inputMode="numeric" className="form-control wm-input wm-num" {...form.register("estimated")} />
          <dl className="wm-review mt-3">
            <div><dt>Active tier</dt><dd>{tier.name}</dd></div>
            <div><dt>Tier coverage cap</dt><dd className="wm-num">{kes(tier.maxCoverKes)}</dd></div>
            <div><dt>Target SLA</dt><dd>{tier.responseSla}</dd></div>
          </dl>
        </div>
      )}

      {step === 3 && (
        <div>
          <dl className="wm-review">
            <div><dt>Category</dt><dd>{values.category} · {values.severity}</dd></div>
            <div><dt>Location</dt><dd>{values.city}, {values.country}</dd></div>
            <div><dt>Estimated draw</dt><dd className="wm-num">{kes(Number(values.estimated || 0))}</dd></div>
          </dl>
          <p className="wm-note wm-note--sos"><i className="bi bi-shield-exclamation" /> SIMULATED · logs a local claim preview (`WM-SOS-2026-…`) and broadcasts across open tabs. No real agent, SMS or embassy alert is sent.</p>
        </div>
      )}

      <div className="wm-modal-actions">
        <button type="button" className="btn wm-btn wm-btn--ghost" onClick={() => (step === 0 ? onClose() : setStep(step - 1))}>{step === 0 ? "Cancel" : "Back"}</button>
        {step < 3 ? (
          <button type="button" className="btn wm-btn wm-btn--sos" onClick={() => void next()}>Continue <i className="bi bi-arrow-right" /></button>
        ) : (
          <button type="button" className="btn wm-btn wm-btn--sos" disabled={busy} onClick={() => void submit()}>
            {busy ? <><span className="wm-spin" /> Logging</> : <>Log simulated SOS claim <i className="bi bi-arrow-right" /></>}
          </button>
        )}
      </div>
    </Overlay>
  );
}
