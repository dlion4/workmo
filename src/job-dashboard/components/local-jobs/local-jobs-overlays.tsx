"use client";

import { useEffect, useState } from "react";
import Link from "@/compat/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Overlay } from "@/job-dashboard/components/ui/overlay";
import { useToast } from "@/job-dashboard/components/ui/toast";
import { chipStyle, kes } from "@/job-dashboard/lib/format";
import { coverLines, LOCAL_REPAY_MONTHS, type CoverFactor, type LocalApplication, type LocalJob, type LocalLoan } from "@/job-dashboard/data/local-jobs";

const factorLabels: Record<CoverFactor, { label: string; icon: string; detail: string }> = {
  identity: { label: "Identity", icon: "bi-person-vcard", detail: "National ID, selfie and phone ownership match." },
  references: { label: "References", icon: "bi-people", detail: "Two referees called on numbers held on file." },
  "expense-legitimacy": { label: "Expense legitimacy", icon: "bi-receipt", detail: "Rent, transport and food evidence matches your estimate." },
  "prior-defaults": { label: "Prior defaults", icon: "bi-clock-history", detail: "No missed instalment on any WORKMO loan." },
  "employer-confirmation": { label: "Employer confirmation", icon: "bi-building-check", detail: "Role, start date and salary confirmed in writing." },
};

/* ------------------------------------------------------------------ */
/* 1 — Apply wizard (5 steps)                                          */
/* ------------------------------------------------------------------ */

const applySchema = z.object({
  currentEmployment: z.string().min(2, "Tell us your current situation"),
  monthlyExpenses: z.number().min(1000, "Enter your monthly expenses").max(300000, "Check the amount"),
  reason: z.string().min(30, "Give at least 30 characters"),
  referenceOne: z.string().min(2, "Reference 1 name is required"),
  referenceOnePhone: z.string().min(9, "Reference 1 phone is required"),
  referenceTwo: z.string().min(2, "Reference 2 name is required"),
  referenceTwoPhone: z.string().min(9, "Reference 2 phone is required"),
  disbursementMethod: z.enum(["mpesa", "bank"]),
  accountName: z.string().min(3, "Account name is required"),
  accountNumber: z.string().min(6, "Account number is required"),
  bank: z.string().min(2, "Select a bank"),
  consent: z.boolean().refine((value) => value, "Accept the first-month cover terms to submit"),
});

type ApplyValues = z.infer<typeof applySchema>;

const stepFields: (keyof ApplyValues)[][] = [
  ["currentEmployment", "monthlyExpenses", "reason"],
  ["referenceOne", "referenceOnePhone", "referenceTwo", "referenceTwoPhone"],
  ["disbursementMethod", "accountName", "accountNumber", "bank"],
  ["consent"],
];

export function ApplyWizard({
  open,
  onClose,
  jobs,
  initialJobId,
  amount,
  onSubmitted,
}: {
  open: boolean;
  onClose: () => void;
  jobs: LocalJob[];
  initialJobId: string;
  amount: number;
  onSubmitted: (ref: string, jobTitle: string) => void;
}) {
  const toast = useToast();
  const [step, setStep] = useState(1);
  const [jobId, setJobId] = useState(initialJobId);
  const [coverAmount, setCoverAmount] = useState(amount);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{ ref: string; monthly: number } | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    trigger,
    formState: { errors },
    reset,
  } = useForm<ApplyValues>({
    resolver: zodResolver(applySchema),
    mode: "onTouched",
    defaultValues: {
      currentEmployment: "Employed part-time — boda delivery (3 days a week)",
      monthlyExpenses: 28000,
      reason: "I start this full-time role on 10 February and need help with transport, tools and food for the first month.",
      referenceOne: "Samuel Ochieng",
      referenceOnePhone: "+254 722 118 904",
      referenceTwo: "Mercy Wanjiru",
      referenceTwoPhone: "+254 733 240 176",
      disbursementMethod: "bank",
      accountName: "Oscar Kipkania",
      accountNumber: "4412098765",
      bank: "Equity Bank",
      consent: false,
    },
  });

  useEffect(() => {
    if (!open) return;
    setStep(1);
    setJobId(initialJobId || jobs[0]?.id || "");
    const job = jobs.find((item) => item.id === initialJobId);
    setCoverAmount(job ? job.coverCap : amount);
    setResult(null);
    reset({
      currentEmployment: "Employed part-time — boda delivery (3 days a week)",
      monthlyExpenses: 28000,
      reason: "I start this full-time role on 10 February and need help with transport, tools and food for the first month.",
      referenceOne: "Samuel Ochieng",
      referenceOnePhone: "+254 722 118 904",
      referenceTwo: "Mercy Wanjiru",
      referenceTwoPhone: "+254 733 240 176",
      disbursementMethod: "bank",
      accountName: "Oscar Kipkania",
      accountNumber: "4412098765",
      bank: "Equity Bank",
      consent: false,
    });
  }, [open, initialJobId, jobs, amount, reset]);

  const job = jobs.find((item) => item.id === jobId) ?? jobs[0];
  const method = watch("disbursementMethod");
  const monthly = Math.round(coverAmount / LOCAL_REPAY_MONTHS);

  const next = async () => {
    const fields = stepFields[step - 1] ?? [];
    const valid = await trigger(fields, { shouldFocus: true });
    if (!valid) return;
    setStep((current) => Math.min(5, current + 1));
  };

  const submit = handleSubmit(async (values) => {
    if (!job) return;
    setSubmitting(true);
    try {
      const response = await fetch("/api/local-jobs/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          jobId: job.id,
          jobTitle: job.title,
          employer: job.employer,
          amountCovered: coverAmount,
          currentEmployment: values.currentEmployment,
          monthlyExpenses: values.monthlyExpenses,
          reason: values.reason,
          referenceOne: values.referenceOne,
          referenceOnePhone: values.referenceOnePhone,
          referenceTwo: values.referenceTwo,
          referenceTwoPhone: values.referenceTwoPhone,
          disbursementMethod: values.disbursementMethod,
          accountName: values.accountName,
          accountNumber: values.accountNumber,
          bank: values.bank,
          consent: values.consent,
        }),
      });
      const payload = (await response.json()) as { ok: boolean; ref?: string; monthlyInstalment?: number };
      const ref = payload.ref ?? `WM-APP-${new Date().getFullYear()}-LOCAL`;
      const monthlyInstalment = payload.monthlyInstalment ?? monthly;
      setResult({ ref, monthly: monthlyInstalment });
      onSubmitted(ref, job.title);
      toast.push(`${ref} submitted — you are in the verification queue.`, "success");
    } catch {
      toast.push("Submission failed. Try again or use the 24/7 line.", "warn");
    } finally {
      setSubmitting(false);
    }
  });

  const errorFor = (field: keyof ApplyValues) =>
    errors[field]?.message ? <div className="wm-field-error">{String(errors[field]?.message)}</div> : null;

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title={result ? "Application submitted" : "Apply for first-month cover"}
      subtitle={result ? "Your case is in the WORKMO verification queue" : "Five steps · comprehensive details keep your approval fast"}
      eyebrow="Local First-Month Cover"
      size="lg"
      footer={
        result ? (
          <>
            <Link href="/app/status" className="wm-btn wm-btn--outline wm-btn--sm">
              Track in status
            </Link>
            <Link href="/app/timeline" className="wm-btn wm-btn--primary wm-btn--sm">
              View timeline
              <i className="bi bi-arrow-right" aria-hidden="true" />
            </Link>
          </>
        ) : (
          <>
            <span className="me-auto wm-muted" style={{ fontSize: "0.75rem" }}>
              Step {step} of 5 · cover {kes(coverAmount)} → {kes(monthly)}/month
            </span>
            {step > 1 ? (
              <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => setStep(step - 1)}>
                Back
              </button>
            ) : null}
            {step < 5 ? (
              <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={next}>
                Continue
                <i className="bi bi-arrow-right" aria-hidden="true" />
              </button>
            ) : (
              <button type="submit" form="wm-apply-form" className="wm-btn wm-btn--primary wm-btn--sm" disabled={submitting}>
                {submitting ? "Submitting…" : "Submit application"}
              </button>
            )}
          </>
        )
      }
    >
      {result ? (
        <div className="d-flex flex-column gap-3">
          <div className="wm-card p-3" style={{ background: "rgba(14,165,99,0.08)", borderColor: "rgba(14,165,99,0.3)" }}>
            <div className="wm-label">Application reference</div>
            <div className="wm-num" style={{ fontSize: "1.25rem", fontWeight: 700 }}>
              {result.ref}
            </div>
            <div className="wm-muted" style={{ fontSize: "0.75rem" }}>
              {job?.title} · {job?.employer}
            </div>
          </div>
          <div className="row g-2">
            <div className="col-6">
              <div className="wm-card p-2 px-3">
                <div className="wm-label">Cover requested</div>
                <div className="wm-num" style={{ fontWeight: 700 }}>
                  {kes(coverAmount)}
                </div>
              </div>
            </div>
            <div className="col-6">
              <div className="wm-card p-2 px-3">
                <div className="wm-label">Monthly instalment</div>
                <div className="wm-num" style={{ fontWeight: 700 }}>
                  {kes(result.monthly)} × 3
                </div>
              </div>
            </div>
          </div>
          <ul className="mb-0 ps-3" style={{ fontSize: "0.8125rem", color: "var(--text-secondary)" }}>
            <li>Next: WORKMO checks identity, references, expense legitimacy, prior defaults and employer confirmation.</li>
            <li>You will get a WhatsApp + SMS update at each stage (SIMULATED in this build).</li>
            <li>Approval to disbursement is usually under 24 hours once the employer confirms.</li>
          </ul>
        </div>
      ) : (
        <form id="wm-apply-form" onSubmit={submit} noValidate>
          <ol className="d-flex flex-wrap gap-2 list-unstyled mb-3">
            {["Pick job", "Your details", "References", "Disbursement", "Consent"].map((label, index) => (
              <li key={label} className="flex-grow-1">
                <div
                  className="d-flex align-items-center gap-2 p-2 px-3 h-100"
                  style={{
                    borderRadius: 10,
                    border: `1px solid ${step >= index + 1 ? "var(--contract-local-first)" : "var(--border-subtle)"}`,
                    background: step >= index + 1 ? "rgba(14,165,233,0.07)" : "var(--surface-1)",
                    fontSize: "0.8125rem",
                    fontWeight: 600,
                  }}
                >
                  <span
                    className="wm-num d-grid"
                    style={{
                      width: 20,
                      height: 20,
                      placeItems: "center",
                      borderRadius: 999,
                      fontSize: "0.6875rem",
                      background: step >= index + 1 ? "var(--contract-local-first)" : "var(--surface-3)",
                      color: step >= index + 1 ? "var(--text-on-primary)" : "var(--text-secondary)",
                    }}
                  >
                    {step > index + 1 ? "✓" : index + 1}
                  </span>
                  <span className="text-truncate">{label}</span>
                </div>
              </li>
            ))}
          </ol>

          {step === 1 ? (
            <div className="d-flex flex-column gap-3">
              <div>
                <label className="wm-label" htmlFor="apply-job">
                  Job
                </label>
                <select id="apply-job" className="form-select mt-1" value={jobId} onChange={(event) => {
                  setJobId(event.target.value);
                  const picked = jobs.find((item) => item.id === event.target.value);
                  if (picked) setCoverAmount(picked.coverCap);
                }}>
                  {jobs.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.title} — {item.employer} ({item.county})
                    </option>
                  ))}
                </select>
              </div>
              {job ? (
                <div className="wm-card p-3" style={{ background: "var(--surface-2)" }}>
                  <div className="d-flex flex-wrap gap-2 mb-2">
                    <span className="wm-chip" style={chipStyle("--sector-" + job.sector)}>
                      {job.sectorLabel}
                    </span>
                    <span className="wm-chip" style={chipStyle("--region-local")}>
                      {job.county}
                    </span>
                    <span className="wm-chip" style={chipStyle("--contract-local-first")}>
                      Cover up to {kes(job.coverCap)}
                    </span>
                  </div>
                  <p className="mb-0" style={{ fontSize: "0.8125rem" }}>
                    {job.title} · {job.town} · {job.workDays}. Salary {kes(job.salary)} – {kes(job.salaryMax)} per month.
                  </p>
                </div>
              ) : null}
              <div>
                <label className="wm-label" htmlFor="apply-amount">
                  Amount you want covered (max {kes(job?.coverCap ?? 0)})
                </label>
                <input
                  id="apply-amount"
                  type="range"
                  className="form-range"
                  min={5000}
                  max={job?.coverCap ?? 45000}
                  step={1000}
                  value={coverAmount}
                  onChange={(event) => setCoverAmount(Number(event.target.value))}
                />
                <div className="d-flex justify-content-between">
                  <span className="wm-muted" style={{ fontSize: "0.6875rem" }}>
                    KES 5,000
                  </span>
                  <span className="wm-num" style={{ fontWeight: 700, fontSize: "0.875rem" }}>
                    {kes(coverAmount)}
                  </span>
                  <span className="wm-muted" style={{ fontSize: "0.6875rem" }}>
                    {kes(job?.coverCap ?? 0)}
                  </span>
                </div>
              </div>
              <div className="wm-card p-3">
                <div className="wm-label mb-1">Repayment preview</div>
                <div className="d-flex flex-wrap gap-2">
                  <span className="wm-chip" style={chipStyle("--contract-local-first")}>
                    {kes(coverAmount)} now
                  </span>
                  <span className="wm-chip wm-chip--neutral">{kes(monthly)} × 3 from month 2</span>
                  <span className="wm-chip wm-chip--neutral">0% interest</span>
                </div>
              </div>
            </div>
          ) : null}

          {step === 2 ? (
            <div className="d-flex flex-column gap-3">
              <div>
                <label className="wm-label" htmlFor="apply-employment">
                  Current employment status
                </label>
                <select id="apply-employment" className="form-select mt-1" {...register("currentEmployment")}>
                  <option>Employed part-time — boda delivery (3 days a week)</option>
                  <option>Employed full-time</option>
                  <option>Self-employed (business or farm)</option>
                  <option>Seasonal / casual work</option>
                  <option>Not currently working</option>
                </select>
                {errorFor("currentEmployment")}
              </div>
              <div>
                <label className="wm-label" htmlFor="apply-expenses">
                  Estimated monthly expenses (KES)
                </label>
                <input id="apply-expenses" type="number" className="form-control mt-1" {...register("monthlyExpenses", { valueAsNumber: true })} />
                {errorFor("monthlyExpenses")}
              </div>
              <div>
                <label className="wm-label" htmlFor="apply-reason">
                  Why do you need first-month cover? (min 30 characters)
                </label>
                <textarea id="apply-reason" className="form-control mt-1" rows={4} {...register("reason")} />
                {errorFor("reason")}
              </div>
              <div className="wm-card p-3" style={{ background: "var(--surface-2)" }}>
                <div className="wm-label">Profile confirmed</div>
                <div style={{ fontSize: "0.8125rem" }}>
                  Oscar Kipkania · National ID 2947••••81 · +254 712 345 678 · Bungoma
                </div>
                <Link href="/app/account" className="wm-btn wm-btn--ghost wm-btn--sm px-0">
                  Update in account
                  <i className="bi bi-arrow-right" aria-hidden="true" />
                </Link>
              </div>
            </div>
          ) : null}

          {step === 3 ? (
            <div className="d-flex flex-column gap-3">
              <div className="row g-2">
                <div className="col-12 col-sm-6">
                  <label className="wm-label" htmlFor="ref-one">
                    Reference 1 name
                  </label>
                  <input id="ref-one" className="form-control mt-1" {...register("referenceOne")} />
                  {errorFor("referenceOne")}
                </div>
                <div className="col-12 col-sm-6">
                  <label className="wm-label" htmlFor="ref-one-phone">
                    Reference 1 phone
                  </label>
                  <input id="ref-one-phone" className="form-control mt-1" {...register("referenceOnePhone")} />
                  {errorFor("referenceOnePhone")}
                </div>
                <div className="col-12 col-sm-6">
                  <label className="wm-label" htmlFor="ref-two">
                    Reference 2 name
                  </label>
                  <input id="ref-two" className="form-control mt-1" {...register("referenceTwo")} />
                  {errorFor("referenceTwo")}
                </div>
                <div className="col-12 col-sm-6">
                  <label className="wm-label" htmlFor="ref-two-phone">
                    Reference 2 phone
                  </label>
                  <input id="ref-two-phone" className="form-control mt-1" {...register("referenceTwoPhone")} />
                  {errorFor("referenceTwoPhone")}
                </div>
              </div>
              <p className="mb-0" style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>
                <i className="bi bi-shield-check me-1" aria-hidden="true" />
                We call referees on numbers held on file — never numbers sent by an employer.
              </p>
              <button
                type="button"
                className="wm-btn wm-btn--outline wm-btn--sm align-self-start"
                onClick={() => {
                  setValue("referenceOne", "Samuel Ochieng");
                  setValue("referenceOnePhone", "+254 722 118 904");
                  setValue("referenceTwo", "Mercy Wanjiru");
                  setValue("referenceTwoPhone", "+254 733 240 176");
                }}
              >
                <i className="bi bi-magic" aria-hidden="true" />
                Fill demo references
              </button>
            </div>
          ) : null}

          {step === 4 ? (
            <div className="d-flex flex-column gap-3">
              <div>
                <span className="wm-label">Disbursement method</span>
                <div className="d-flex flex-wrap gap-2 mt-1">
                  {(["bank", "mpesa"] as const).map((option) => (
                    <button
                      key={option}
                      type="button"
                      className={`wm-btn wm-btn--sm ${method === option ? "wm-btn--primary" : "wm-btn--outline"}`}
                      onClick={() => setValue("disbursementMethod", option)}
                      aria-pressed={method === option}
                    >
                      <i className={`bi ${option === "bank" ? "bi-bank" : "bi-phone"}`} aria-hidden="true" />
                      {option === "bank" ? "Bank transfer" : "M-Pesa (STK)"}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="wm-label" htmlFor="apply-account-name">
                  Account name
                </label>
                <input id="apply-account-name" className="form-control mt-1" {...register("accountName")} />
                {errorFor("accountName")}
              </div>
              <div className="row g-2">
                <div className="col-12 col-sm-6">
                  <label className="wm-label" htmlFor="apply-account-number">
                    {method === "mpesa" ? "M-Pesa number" : "Account number"}
                  </label>
                  <input id="apply-account-number" className="form-control mt-1" {...register("accountNumber")} />
                  {errorFor("accountNumber")}
                </div>
                <div className="col-12 col-sm-6">
                  <label className="wm-label" htmlFor="apply-bank">
                    Bank / provider
                  </label>
                  <select id="apply-bank" className="form-select mt-1" {...register("bank")}>
                    {["Equity Bank", "KCB Bank", "Co-operative Bank", "SBM Bank", "M-Pesa", "Airtel Money"].map((bank) => (
                      <option key={bank}>{bank}</option>
                    ))}
                  </select>
                  {errorFor("bank")}
                </div>
              </div>
              <p className="mb-0">
                <span className="wm-sim-badge">SIMULATED DISBURSEMENT</span>{" "}
                <span className="wm-muted" style={{ fontSize: "0.75rem" }}>
                  No money moves in this build. The real flow calls M-Pesa STK or a bank transfer rail.
                </span>
              </p>
            </div>
          ) : null}

          {step === 5 ? (
            <div className="d-flex flex-column gap-3">
              <div className="wm-card p-3" style={{ background: "var(--surface-2)" }}>
                <div className="wm-label">Summary</div>
                <div style={{ fontSize: "0.8125rem" }}>
                  <strong>{job?.title}</strong> · {job?.employer} · {job?.county}
                </div>
                <div className="d-flex flex-wrap gap-1 mt-2">
                  <span className="wm-chip" style={chipStyle("--contract-local-first")}>
                    {kes(coverAmount)} covered
                  </span>
                  <span className="wm-chip wm-chip--neutral">{kes(monthly)} × 3 months</span>
                  <span className="wm-chip wm-chip--neutral">{method === "mpesa" ? "M-Pesa" : "Bank transfer"}</span>
                </div>
                <p className="mb-0 mt-2" style={{ fontSize: "0.8125rem", color: "var(--text-secondary)" }}>
                  {watch("reason")}
                </p>
              </div>
              <div>
                <span className="wm-label">What WORKMO verifies</span>
                <div className="d-flex flex-column gap-1 mt-1">
                  {Object.entries(factorLabels).map(([key, meta]) => (
                    <div key={key} className="d-flex align-items-start gap-2" style={{ fontSize: "0.8125rem" }}>
                      <i className={`bi ${meta.icon}`} aria-hidden="true" style={{ color: "var(--contract-local-first)" }} />
                      <span>
                        <strong>{meta.label}</strong> — {meta.detail}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
              <label className="d-flex align-items-start gap-2" style={{ fontSize: "0.8125rem" }}>
                <input type="checkbox" className="mt-1" {...register("consent")} />
                <span>
                  I confirm these details are true. I understand the cover is repaid in 3 equal monthly instalments from month 2, and
                  that false details can pause my account.
                </span>
              </label>
              {errorFor("consent")}
            </div>
          ) : null}
        </form>
      )}
    </Overlay>
  );
}

/* ------------------------------------------------------------------ */
/* 2 — Job quick preview                                               */
/* ------------------------------------------------------------------ */

export function JobPreviewModal({
  open,
  onClose,
  job,
  onApply,
  onFull,
}: {
  open: boolean;
  onClose: () => void;
  job: LocalJob | null;
  onApply: (job: LocalJob) => void;
  onFull: (job: LocalJob) => void;
}) {
  if (!job) return null;
  return (
    <Overlay
      open={open}
      onClose={onClose}
      title={job.title}
      subtitle={`${job.employer} · ${job.town}`}
      eyebrow="Quick preview"
      size="md"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => onFull(job)}>
            Full details
          </button>
          <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => onApply(job)}>
            Apply for cover
            <i className="bi bi-arrow-right" aria-hidden="true" />
          </button>
        </>
      }
    >
      <div className="d-flex flex-wrap gap-2 mb-3">
        <span className="wm-chip" style={chipStyle("--sector-" + job.sector)}>
          {job.sectorLabel}
        </span>
        <span className="wm-chip" style={chipStyle("--region-local")}>
          {job.county}
        </span>
        <span className="wm-chip" style={chipStyle("--contract-local-first")}>
          First-month cover eligible
        </span>
        <span className="wm-chip wm-chip--neutral">{job.openings} openings</span>
      </div>
      <div className="row g-2 mb-3">
        <div className="col-6">
          <div className="wm-card p-2 px-3 h-100">
            <div className="wm-label">Monthly salary</div>
            <div className="wm-num" style={{ fontWeight: 700 }}>
              {kes(job.salary)} – {kes(job.salaryMax)}
            </div>
          </div>
        </div>
        <div className="col-6">
          <div className="wm-card p-2 px-3 h-100">
            <div className="wm-label">Cover cap</div>
            <div className="wm-num" style={{ fontWeight: 700 }}>
              {kes(job.coverCap)}
            </div>
          </div>
        </div>
      </div>
      <ul className="mb-0 ps-3" style={{ fontSize: "0.8125rem", color: "var(--text-secondary)" }}>
        <li>{job.workDays} · {job.shift}</li>
        <li>{job.accommodationNote}</li>
        <li>Contract: {job.contractMonths} months, renewable on performance.</li>
      </ul>
    </Overlay>
  );
}

/* ------------------------------------------------------------------ */
/* 3 — Job detail (tabs)                                               */
/* ------------------------------------------------------------------ */

export function JobDetailModal({
  open,
  onClose,
  job,
  onApply,
}: {
  open: boolean;
  onClose: () => void;
  job: LocalJob | null;
  onApply: (job: LocalJob) => void;
}) {
  const [tab, setTab] = useState<"role" | "requirements" | "coverage" | "employer">("role");

  useEffect(() => {
    if (open) setTab("role");
  }, [open, job?.id]);

  if (!job) return null;
  const tabs = [
    { key: "role" as const, label: "Role", icon: "bi-briefcase" },
    { key: "requirements" as const, label: "Requirements", icon: "bi-list-check" },
    { key: "coverage" as const, label: "Cover", icon: "bi-shield-check" },
    { key: "employer" as const, label: "Employer", icon: "bi-building" },
  ];

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title={job.title}
      subtitle={`${job.employer} · ${job.town} · posted ${job.posted}`}
      eyebrow="Local job detail"
      size="lg"
      footer={
        <>
          <Link href={`/app/employers?employer=${job.employer.replace(/\s+/g, "-").toLowerCase()}`} className="wm-btn wm-btn--ghost wm-btn--sm">
            Employer terms
          </Link>
          <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => onApply(job)}>
            Apply for cover
            <i className="bi bi-arrow-right" aria-hidden="true" />
          </button>
        </>
      }
    >
      <div className="d-flex flex-wrap gap-1 mb-3" role="tablist" aria-label="Job detail tabs">
        {tabs.map((item) => (
          <button
            key={item.key}
            type="button"
            role="tab"
            aria-selected={tab === item.key}
            className={`wm-btn wm-btn--sm ${tab === item.key ? "wm-btn--navy" : "wm-btn--ghost"}`}
            onClick={() => setTab(item.key)}
          >
            <i className={`bi ${item.icon}`} aria-hidden="true" />
            {item.label}
          </button>
        ))}
      </div>

      {tab === "role" ? (
        <div className="d-flex flex-column gap-3">
          <div className="row g-2">
            {[
              { label: "Salary", value: `${kes(job.salary)} – ${kes(job.salaryMax)}`, icon: "bi-cash-coin" },
              { label: "Work days", value: job.workDays, icon: "bi-calendar3" },
              { label: "Shift", value: job.shift, icon: "bi-clock" },
              { label: "Openings", value: `${job.openings} roles`, icon: "bi-people" },
              { label: "Contract", value: `${job.contractMonths} months`, icon: "bi-file-earmark-text" },
              { label: "Closes", value: job.closes, icon: "bi-hourglass-split" },
            ].map((item) => (
              <div className="col-6 col-md-4" key={item.label}>
                <div className="wm-card p-2 px-3 h-100">
                  <div className="d-flex align-items-center gap-1">
                    <i className={`bi ${item.icon}`} aria-hidden="true" style={{ color: "var(--contract-local-first)" }} />
                    <span className="wm-label">{item.label}</span>
                  </div>
                  <div className="wm-num" style={{ fontSize: "0.8125rem", fontWeight: 600 }}>
                    {item.value}
                  </div>
                </div>
              </div>
            ))}
          </div>
          <p className="mb-0" style={{ color: "var(--text-secondary)" }}>
            {job.accommodationNote} Salary is paid monthly in KES directly to your bank or M-Pesa account.
          </p>
        </div>
      ) : null}

      {tab === "requirements" ? (
        <div className="d-flex flex-column gap-2">
          {job.requirements.map((requirement) => (
            <div key={requirement} className="d-flex align-items-start gap-2" style={{ fontSize: "0.8125rem" }}>
              <i className="bi bi-check2-square" aria-hidden="true" style={{ color: "var(--brand-secondary)" }} />
              {requirement}
            </div>
          ))}
          <p className="mb-0 mt-2 wm-muted" style={{ fontSize: "0.75rem" }}>
            Missing a document? Request it from Facilitation services (J-4) — WORKMO procures medical, police and attestations.
          </p>
          <Link href="/app/services" className="wm-btn wm-btn--outline wm-btn--sm align-self-start">
            Request documents
          </Link>
        </div>
      ) : null}

      {tab === "coverage" ? (
        <div className="d-flex flex-column gap-2">
          <div className="wm-card p-3" style={{ background: "rgba(14,165,233,0.07)", borderColor: "rgba(14,165,233,0.3)" }}>
            <div className="wm-label">This role&rsquo;s cover cap</div>
            <div className="wm-num" style={{ fontSize: "1.5rem", fontWeight: 700 }}>
              {kes(job.coverCap)}
            </div>
            <div className="wm-muted" style={{ fontSize: "0.75rem" }}>
              Repaid in 3 equal instalments of {kes(Math.round(job.coverCap / LOCAL_REPAY_MONTHS))} from month 2 · 0% interest
            </div>
          </div>
          {coverLines.map((line) => (
            <div key={line.key} className="d-flex flex-wrap align-items-center gap-2 p-2 px-3" style={{ border: "1px solid var(--border-subtle)", borderRadius: 10 }}>
              <i className={`bi ${line.icon}`} aria-hidden="true" style={{ color: "var(--contract-local-first)" }} />
              <span style={{ fontWeight: 600, fontSize: "0.8125rem" }}>{line.label}</span>
              <span className="wm-muted" style={{ fontSize: "0.75rem" }}>
                {line.detail}
              </span>
              <span className="wm-chip wm-chip--neutral ms-auto">{line.note}</span>
            </div>
          ))}
        </div>
      ) : null}

      {tab === "employer" ? (
        <div className="d-flex flex-column gap-3">
          <div className="d-flex flex-wrap gap-2">
            <span className="wm-chip" style={chipStyle("--region-local")}>
              Employer since {job.employerSince}
            </span>
            <span className="wm-chip" style={chipStyle("--app-approved")}>
              Registered in Kenya
            </span>
          </div>
          <div className="row g-2">
            <div className="col-6 col-md-3">
              <div className="wm-label">Openings</div>
              <div className="wm-num" style={{ fontWeight: 700 }}>
                {job.openings}
              </div>
            </div>
            <div className="col-6 col-md-3">
              <div className="wm-label">Contract</div>
              <div className="wm-num" style={{ fontWeight: 700 }}>
                {job.contractMonths} mo
              </div>
            </div>
            <div className="col-6 col-md-3">
              <div className="wm-label">County</div>
              <div style={{ fontWeight: 700, fontSize: "0.875rem" }}>{job.county}</div>
            </div>
            <div className="col-6 col-md-3">
              <div className="wm-label">Status</div>
              <div style={{ fontWeight: 700, fontSize: "0.875rem" }}>{job.status.replace("-", " ")}</div>
            </div>
          </div>
          <p className="mb-0" style={{ fontSize: "0.8125rem", color: "var(--text-secondary)" }}>
            {job.employer} has been verified by WORKMO: business registration, tax compliance and a written offer for this role.
            Direct contact details stay hidden until a cover agreement is signed.
          </p>
          <Link href="/app/employers" className="wm-btn wm-btn--outline wm-btn--sm align-self-start">
            Open employer terms
            <i className="bi bi-arrow-right" aria-hidden="true" />
          </Link>
        </div>
      ) : null}
    </Overlay>
  );
}

/* ------------------------------------------------------------------ */
/* 4 — Verification detail                                             */
/* ------------------------------------------------------------------ */

export function VerificationModal({
  open,
  onClose,
  application,
  onUpload,
  onAsk,
}: {
  open: boolean;
  onClose: () => void;
  application: LocalApplication | null;
  onUpload: () => void;
  onAsk: () => void;
}) {
  if (!application) return null;
  const statusTone =
    application.status === "approved" || application.status === "disbursed"
      ? "--app-approved"
      : application.status === "rejected"
        ? "--app-rejected"
        : application.status === "verifying"
          ? "--app-verifying"
          : "--app-submitted";

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title={application.jobTitle}
      subtitle={`${application.employer} · ${application.ref}`}
      eyebrow="Verification status"
      size="lg"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onAsk}>
            <i className="bi bi-chat-left-text" aria-hidden="true" />
            Ask WORKMO
          </button>
          <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={onUpload}>
            <i className="bi bi-upload" aria-hidden="true" />
            Add evidence
          </button>
          <Link href="/app/timeline" className="wm-btn wm-btn--primary wm-btn--sm">
            Full timeline
          </Link>
        </>
      }
    >
      <div className="d-flex flex-wrap align-items-center gap-2 mb-3">
        <span className="wm-chip wm-chip--dot" style={chipStyle(statusTone)}>
          {application.status}
        </span>
        <span className="wm-chip" style={chipStyle("--contract-local-first")}>
          Cover {kes(application.amountCovered)}
        </span>
        <span className="wm-chip wm-chip--neutral">{kes(application.monthlyInstalment)} × 3 months</span>
        <span className="wm-muted ms-auto" style={{ fontSize: "0.75rem" }}>
          Submitted {application.submitted}
        </span>
      </div>

      <div className="wm-label mb-1">Factors being checked</div>
      <div className="d-flex flex-column gap-2 mb-3">
        {Object.entries(factorLabels).map(([key, meta]) => {
          const state = application.factors[key as CoverFactor];
          return (
            <div key={key} className="d-flex align-items-start gap-2 p-2 px-3" style={{ border: "1px solid var(--border-subtle)", borderRadius: 10 }}>
              <i
                className={`bi ${state === "pass" ? "bi-check-circle-fill" : state === "fail" ? "bi-x-circle-fill" : "bi-hourglass-split"}`}
                aria-hidden="true"
                style={{
                  color: state === "pass" ? "var(--brand-success)" : state === "fail" ? "var(--brand-danger)" : "var(--brand-warning)",
                }}
              />
              <div>
                <div style={{ fontWeight: 600, fontSize: "0.8125rem" }}>{meta.label}</div>
                <div className="wm-muted" style={{ fontSize: "0.75rem" }}>
                  {meta.detail}
                </div>
              </div>
              <span className="wm-chip ms-auto" style={chipStyle(state === "pass" ? "--brand-success" : state === "fail" ? "--brand-danger" : "--brand-warning")}>
                {state}
              </span>
            </div>
          );
        })}
      </div>

      <div className="wm-label mb-1">Case timeline</div>
      <div className="d-flex flex-column gap-2 mb-3">
        {application.timeline.map((entry, index) => (
          <div key={`${entry.at}-${index}`} className="d-flex align-items-start gap-2">
            <span
              className="d-grid"
              style={{
                width: 22,
                height: 22,
                borderRadius: 999,
                placeItems: "center",
                background: entry.done ? "var(--brand-success)" : "var(--surface-3)",
                color: entry.done ? "var(--text-on-primary)" : "var(--text-tertiary)",
                fontSize: "0.625rem",
                flex: "0 0 auto",
              }}
            >
              <i className={`bi ${entry.done ? "bi-check-lg" : "bi-hourglass"}`} aria-hidden="true" />
            </span>
            <div>
              <div style={{ fontWeight: 600, fontSize: "0.8125rem" }}>{entry.label}</div>
              <div className="wm-muted" style={{ fontSize: "0.75rem" }}>
                {entry.detail}
              </div>
              <div className="wm-muted wm-num" style={{ fontSize: "0.6875rem" }}>
                {entry.at}
              </div>
            </div>
          </div>
        ))}
      </div>

      {application.adminNotes.length > 0 ? (
        <>
          <div className="wm-label mb-1">Verifier notes</div>
          <ul className="mb-0 ps-3" style={{ fontSize: "0.8125rem", color: "var(--text-secondary)" }}>
            {application.adminNotes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        </>
      ) : (
        <p className="mb-0 wm-muted" style={{ fontSize: "0.8125rem" }}>
          No verifier notes yet. Notes appear here as the case moves forward.
        </p>
      )}
    </Overlay>
  );
}

/* ------------------------------------------------------------------ */
/* 5 — Loan schedule                                                   */
/* ------------------------------------------------------------------ */

export function LoanScheduleModal({
  open,
  onClose,
  loan,
  onPay,
  onExtend,
}: {
  open: boolean;
  onClose: () => void;
  loan: LocalLoan | null;
  onPay: () => void;
  onExtend: () => void;
}) {
  if (!loan) return null;
  const rows = [0, 1, 2].map((index) => ({
    month: `Month ${index + 1}`,
    due: ["Cover disbursed", loan.nextDue, `Month 3 instalment`][index],
    amount: index === 0 ? loan.amountDisbursed : loan.monthly,
    state: index === 0 ? "covered" : index <= loan.instalmentsPaid ? "paid" : "due",
  }));

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title={`Repayment schedule · ${loan.jobTitle}`}
      subtitle={`${loan.employer} · ${loan.applicationRef}`}
      eyebrow="Local cover loan"
      size="md"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={onExtend}>
            Request extension
          </button>
          <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={onPay}>
            Pay instalment
          </button>
        </>
      }
    >
      <div className="row g-2 mb-3">
        <div className="col-4">
          <div className="wm-card p-2 px-3">
            <div className="wm-label">Disbursed</div>
            <div className="wm-num" style={{ fontWeight: 700 }}>
              {kes(loan.amountDisbursed)}
            </div>
          </div>
        </div>
        <div className="col-4">
          <div className="wm-card p-2 px-3">
            <div className="wm-label">Monthly</div>
            <div className="wm-num" style={{ fontWeight: 700 }}>
              {kes(loan.monthly)}
            </div>
          </div>
        </div>
        <div className="col-4">
          <div className="wm-card p-2 px-3">
            <div className="wm-label">Paid</div>
            <div className="wm-num" style={{ fontWeight: 700 }}>
              {loan.instalmentsPaid}/3
            </div>
          </div>
        </div>
      </div>
      <div className="table-responsive">
        <table className="wm-table">
          <thead>
            <tr>
              <th scope="col">Month</th>
              <th scope="col">Event</th>
              <th scope="col">Amount</th>
              <th scope="col">State</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.month}>
                <td data-label="Month" className="wm-num">
                  {row.month}
                </td>
                <td data-label="Event">{row.due}</td>
                <td data-label="Amount" className="wm-num">
                  {kes(row.amount)}
                </td>
                <td data-label="State">
                  <span
                    className="wm-chip wm-chip--dot"
                    style={chipStyle(row.state === "paid" || row.state === "covered" ? "--brand-success" : "--brand-warning")}
                  >
                    {row.state === "covered" ? "Covered by WORKMO" : row.state}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="wm-label mt-3 mb-1">How the cover was used</div>
      <div className="d-flex flex-column gap-1">
        {Object.entries(loan.composition).map(([key, value]) => (
          <div key={key} className="d-flex align-items-center gap-2" style={{ fontSize: "0.8125rem" }}>
            <span style={{ width: 120, textTransform: "capitalize" }}>{key}</span>
            <span className="flex-grow-1" style={{ height: 8, background: "var(--surface-2)", borderRadius: 4, overflow: "hidden" }}>
              <span
                style={{
                  display: "block",
                  height: "100%",
                  width: `${Math.round((value / loan.amountDisbursed) * 100)}%`,
                  background: "var(--contract-local-first)",
                  borderRadius: 4,
                }}
              />
            </span>
            <span className="wm-num" style={{ width: 76, textAlign: "right" }}>
              {kes(value)}
            </span>
          </div>
        ))}
      </div>
    </Overlay>
  );
}
