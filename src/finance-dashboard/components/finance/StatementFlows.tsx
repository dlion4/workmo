import { zodResolver } from "@hookform/resolvers/zod";
import { motion } from "framer-motion";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod/v3";
import { Overlay } from "@/finance-dashboard/components/Overlay";
import { kes } from "@/finance-dashboard/data/format";
import { accountLabels } from "@/finance-dashboard/data/statements";
import type { GenerateStatementInput, StatementAccount, TaxYearSummary } from "@/finance-dashboard/types/finance";

const accountOptions: Array<{ id: StatementAccount; icon: string; tone: string; note: string }> = [
  { id: "wallet", icon: "bi-wallet2", tone: "blue", note: "Daily payments and transfers" },
  { id: "virtual-account", icon: "bi-bank", tone: "green", note: "Salary credits · F-4" },
  { id: "loan", icon: "bi-cash-stack", tone: "gold", note: "Disbursement to settlement" },
  { id: "sos-fund", icon: "bi-heart-pulse", tone: "red", note: "Contributions and claims" },
];

const periodPresets = [
  { label: "Last month", from: "2026-11-01", to: "2026-11-30" },
  { label: "This month", from: "2026-12-01", to: "2026-12-11" },
  { label: "Last quarter", from: "2026-07-01", to: "2026-09-30" },
  { label: "Year to date", from: "2026-01-01", to: "2026-12-11" },
];

const schema = z
  .object({
    account: z.enum(["wallet", "virtual-account", "loan", "sos-fund"]),
    from: z.string().min(1, "Choose a start date."),
    to: z.string().min(1, "Choose an end date."),
    format: z.enum(["pdf", "xlsx"]),
    includeVerification: z.boolean(),
  })
  .refine((values) => values.from <= values.to, { message: "Start date must be before the end date.", path: ["to"] });

type FormValues = z.infer<typeof schema>;
const steps = ["Account", "Period", "Format", "Review"];

interface GeneratorProps {
  open: boolean;
  initialAccount?: StatementAccount;
  onClose: () => void;
  onSubmit: (input: GenerateStatementInput) => Promise<void>;
}

export function StatementGeneratorWizard({ open, initialAccount, onClose, onSubmit }: GeneratorProps) {
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { account: "wallet", from: "2026-11-01", to: "2026-11-30", format: "pdf", includeVerification: true },
  });
  const values = form.watch();
  const resetForm = form.reset;

  useEffect(() => {
    if (!open) return;
    setStep(0);
    resetForm({ account: initialAccount ?? "wallet", from: "2026-11-01", to: "2026-11-30", format: "pdf", includeVerification: true });
  }, [open, initialAccount, resetForm]);

  const next = async () => {
    const fields: Array<keyof FormValues>[] = [["account"], ["from", "to"], ["format", "includeVerification"]];
    if (await form.trigger(fields[step])) setStep((current) => current + 1);
  };

  const submit = form.handleSubmit(async (data) => {
    setBusy(true);
    try {
      await onSubmit(data);
    } catch {
      // Parent mutation shows the single error toast.
    } finally {
      setBusy(false);
    }
  });

  return (
    <Overlay open={open} title="Generate statement" eyebrow="F-10 · statement generator" description="Pick an account and period. Generation is queued locally (SIMULATED)." size="lg" onClose={onClose}>
      <div className="wm-stepper" aria-label={`Step ${step + 1} of ${steps.length}`}>
        {steps.map((label, index) => (
          <button key={label} type="button" className={`wm-stepper__step ${index === step ? "is-current" : ""} ${index < step ? "is-done" : ""}`} disabled={index > step} onClick={() => index < step && setStep(index)}>
            <span>{index < step ? <i className="bi bi-check2" /> : index + 1}</span>
            {label}
          </button>
        ))}
      </div>

      <form onSubmit={(event) => event.preventDefault()}>
        {step === 0 && (
          <motion.div key="account" initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} className="wm-option-grid">
            {accountOptions.map((option) => (
              <button key={option.id} type="button" className={`wm-option ${values.account === option.id ? "is-selected" : ""}`} onClick={() => form.setValue("account", option.id, { shouldValidate: true })}>
                <span className={`wm-icon-tile wm-tone-${option.tone}`}><i className={`bi ${option.icon}`} /></span>
                <span className="wm-option__copy"><strong>{accountLabels[option.id]}</strong><small>{option.note}</small></span>
                <span className="wm-radio" />
              </button>
            ))}
          </motion.div>
        )}

        {step === 1 && (
          <motion.div key="period" initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }}>
            <div className="wm-preset-row">
              {periodPresets.map((preset) => (
                <button key={preset.label} type="button" className={values.from === preset.from && values.to === preset.to ? "is-active" : ""} onClick={() => { form.setValue("from", preset.from); form.setValue("to", preset.to, { shouldValidate: true }); }}>
                  {preset.label}
                </button>
              ))}
            </div>
            <div className="row g-3">
              <div className="col-sm-6"><label className="form-label wm-label-text" htmlFor="wm-stm-from">From</label><input id="wm-stm-from" type="date" className="form-control wm-input" {...form.register("from")} /></div>
              <div className="col-sm-6"><label className="form-label wm-label-text" htmlFor="wm-stm-to">To</label><input id="wm-stm-to" type="date" className="form-control wm-input" {...form.register("to")} /></div>
            </div>
            {form.formState.errors.to && <p className="wm-error"><i className="bi bi-exclamation-circle" /> {form.formState.errors.to.message}</p>}
            <p className="wm-hint"><i className="bi bi-clock" /> All dates use East Africa Time (EAT).</p>
          </motion.div>
        )}

        {step === 2 && (
          <motion.div key="format" initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }}>
            <div className="wm-option-grid wm-option-grid--two">
              {([["pdf", "PDF summary", "bi-filetype-pdf", "Signed, print-ready"], ["xlsx", "XLSX ledger", "bi-filetype-xlsx", "Every transaction row"]] as const).map(([id, label, icon, note]) => (
                <button key={id} type="button" className={`wm-option ${values.format === id ? "is-selected" : ""}`} onClick={() => form.setValue("format", id)}>
                  <span className="wm-icon-tile wm-tone-blue"><i className={`bi ${icon}`} /></span>
                  <span className="wm-option__copy"><strong>{label}</strong><small>{note}</small></span>
                  <span className="wm-radio" />
                </button>
              ))}
            </div>
            <label className="wm-switch-row">
              <span><strong>Broker verification</strong><small>Match lines to M-Pesa / bank history where available.</small></span>
              <input type="checkbox" className="form-check-input" {...form.register("includeVerification")} />
            </label>
          </motion.div>
        )}

        {step === 3 && (
          <motion.div key="review" initial={{ opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }}>
            <dl className="wm-review">
              <div><dt>Account</dt><dd>{accountLabels[values.account]}</dd></div>
              <div><dt>Period</dt><dd>{values.from} → {values.to}</dd></div>
              <div><dt>Format</dt><dd>{values.format.toUpperCase()}</dd></div>
              <div><dt>Verification</dt><dd>{values.includeVerification ? "Broker-verified where possible" : "Ledger only"}</dd></div>
            </dl>
            <p className="wm-note"><i className="bi bi-info-circle" /> SIMULATED · builds from local mock data. No bank or M-Pesa request is made.</p>
          </motion.div>
        )}
      </form>

      <div className="wm-modal-actions">
        <button type="button" className="btn wm-btn wm-btn--ghost" onClick={() => (step === 0 ? onClose() : setStep(step - 1))}>{step === 0 ? "Cancel" : "Back"}</button>
        {step < 3 ? (
          <button type="button" className="btn wm-btn wm-btn--primary" onClick={() => void next()}>Continue <i className="bi bi-arrow-right" /></button>
        ) : (
          <button type="button" className="btn wm-btn wm-btn--primary" disabled={busy} onClick={() => void submit()}>
            {busy ? <><span className="wm-spin" /> Queuing</> : <>Generate statement <i className="bi bi-arrow-right" /></>}
          </button>
        )}
      </div>
    </Overlay>
  );
}

interface TaxWizardProps {
  open: boolean;
  years: TaxYearSummary[];
  onClose: () => void;
  onExport: (year: number) => Promise<void>;
}

export function TaxExportWizard({ open, years, onClose, onExport }: TaxWizardProps) {
  const [step, setStep] = useState(0);
  const [year, setYear] = useState(2026);
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const selected = years.find((item) => item.year === year) ?? years[0];

  useEffect(() => {
    if (!open) return;
    setStep(0);
    setYear(2026);
    setConfirmed(false);
  }, [open]);

  const run = async () => {
    setBusy(true);
    try {
      await onExport(year);
      onClose();
    } catch {
      // Parent mutation shows the single error toast.
    } finally {
      setBusy(false);
    }
  };

  return (
    <Overlay open={open} title="KRA tax summary" eyebrow="S7 · tax export" description="Interest, fees and savings income per year. A summary only — not a KRA filing." size="md" onClose={onClose}>
      <div className="wm-stepper wm-stepper--three">
        {["Year", "Check figures", "Export"].map((label, index) => (
          <span key={label} className={`wm-stepper__step ${index === step ? "is-current" : ""} ${index < step ? "is-done" : ""}`}><span>{index < step ? <i className="bi bi-check2" /> : index + 1}</span>{label}</span>
        ))}
      </div>
      {step === 0 && (
        <div className="wm-option-grid wm-option-grid--two">
          {years.map((item) => (
            <button key={item.year} type="button" className={`wm-option ${year === item.year ? "is-selected" : ""}`} onClick={() => setYear(item.year)}>
              <span className="wm-icon-tile wm-tone-purple"><i className="bi bi-calendar3" /></span>
              <span className="wm-option__copy"><strong>{item.year}</strong><small>{item.status === "ready" ? "Year closed" : "Year to date"}</small></span>
              <span className="wm-radio" />
            </button>
          ))}
        </div>
      )}
      {step === 1 && selected && (
        <>
          <dl className="wm-review">
            <div><dt>Loan interest paid</dt><dd>{kes(selected.interestPaidKes)}</dd></div>
            <div><dt>Fees paid</dt><dd>{kes(selected.feesPaidKes)}</dd></div>
            <div><dt>Savings interest earned</dt><dd>{kes(selected.savingsInterestKes)}</dd></div>
            <div className="is-total"><dt>Net realized</dt><dd>{kes(selected.realizedKes)}</dd></div>
          </dl>
          <label className="wm-check-row"><input type="checkbox" className="form-check-input" checked={confirmed} onChange={(event) => setConfirmed(event.target.checked)} /> I understand this is a summary, not tax advice.</label>
        </>
      )}
      {step === 2 && <p className="wm-note"><i className="bi bi-info-circle" /> SIMULATED · a CSV is generated on this device. Nothing is sent to KRA iTax.</p>}
      <div className="wm-modal-actions">
        <button type="button" className="btn wm-btn wm-btn--ghost" onClick={() => (step === 0 ? onClose() : setStep(step - 1))}>{step === 0 ? "Cancel" : "Back"}</button>
        {step < 2 ? (
          <button type="button" className="btn wm-btn wm-btn--primary" disabled={step === 1 && !confirmed} onClick={() => setStep(step + 1)}>Continue <i className="bi bi-arrow-right" /></button>
        ) : (
          <button type="button" className="btn wm-btn wm-btn--primary" disabled={busy} onClick={() => void run()}>{busy ? <><span className="wm-spin" /> Exporting</> : <>Download CSV <i className="bi bi-download" /></>}</button>
        )}
      </div>
    </Overlay>
  );
}
