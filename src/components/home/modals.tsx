"use client";

/* H-1 modals (light, purposeful): job quick-preview · contract coverage
   preview · signup gate on Apply · contact form (RHF + Zod). All close via
   Esc / backdrop / explicit Cancel and trap focus (see ui/modal). */

import Link from "@/components/ui/wm-link";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import type { ContractInfo, Employer, Job } from "@/types";
import { Modal } from "@/components/ui/modal";
import { RegionChip, SectorChip, ContractChip, SimulatedChip } from "@/components/ui/badges";
import { useToast } from "@/components/providers";
import { useContactForm, useCoveragePreview } from "@/services/hooks";
import { REQUIREMENT_LABEL, fmtDate, fmtDateTime, kes, relativeTime, simRef } from "@/data/format";
import { contractByType } from "@/data/contracts";

/* ------------------------------ job preview ------------------------------ */

interface JobPreviewModalProps {
  open: boolean;
  job: Job | null;
  employer?: Employer;
  onClose: () => void;
  onApply: (job: Job) => void;
}

export function JobPreviewModal({ open, job, employer, onClose, onApply }: JobPreviewModalProps) {
  const toast = useToast();
  const [saved, setSaved] = useState(false);

  if (!job) return null;
  const handleClose = () => {
    setSaved(false);
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={job.title}
      subtitle={`${employer?.name ?? job.employerId} · ${job.city}, ${job.country}`}
      wide
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost" onClick={handleClose}>
            Cancel
          </button>
          <button
            type="button"
            className="wm-btn wm-btn--outline"
            onClick={() => {
              setSaved(true);
              toast.push({
                variant: "sim",
                title: `Saved to JobBag — SIMULATED (${simRef("BAG")})`,
                body: `${job.id} added locally. Sign in to sync your JobBag and pick a contract — nothing was sent.`,
              });
            }}
          >
            <i className={`bi ${saved ? "bi-bookmark-fill" : "bi-bookmark"}`} aria-hidden="true" /> {saved ? "Saved" : "Save job"}
          </button>
          <button type="button" className="wm-btn wm-btn--accent" onClick={() => onApply(job)}>
            Apply now <i className="bi bi-arrow-right" aria-hidden="true" />
          </button>
        </>
      }
    >
      <div className="d-flex flex-wrap gap-1 mb-3">
        <RegionChip region={job.region} />
        <SectorChip sector={job.sector} />
        <span className="wm-chip wm-num">{job.id}</span>
        {employer?.verified ? <span className="wm-chip wm-chip--ok"><i className="bi bi-patch-check-fill" aria-hidden="true" /> Employer verified</span> : null}
      </div>
      <p className="text-secondary">{job.blurb}</p>
      <div className="row g-3 mb-3">
        <div className="col-6 col-md-3">
          <div className="wm-label">Salary</div>
          <div className="wm-money fw-bold">{kes(job.salaryKes)}</div>
          <div className="text-secondary wm-num" style={{ fontSize: "var(--fs-sm)" }}>{job.salaryNative}</div>
        </div>
        <div className="col-6 col-md-3">
          <div className="wm-label">Vacancies</div>
          <div className="wm-num fw-bold">{job.vacancies}</div>
        </div>
        <div className="col-6 col-md-3">
          <div className="wm-label">Accommodation</div>
          <div className="fw-semibold text-capitalize">{job.accommodation}</div>
        </div>
        <div className="col-6 col-md-3">
          <div className="wm-label">Closes (EAT)</div>
          <div className="fw-semibold">{fmtDate(job.closingDate)}</div>
          <div className="text-secondary" style={{ fontSize: "var(--fs-sm)" }}>{relativeTime(job.closingDate)}</div>
        </div>
      </div>
      <div className="mb-3">
        <div className="wm-label mb-1">Contracts that can cover this job</div>
        <div className="d-flex flex-wrap gap-1">
          {job.contractEligible.map((ct) => {
            const c = contractByType(ct);
            return c ? <ContractChip key={ct} type={ct} label={c.label} /> : null;
          })}
        </div>
      </div>
      <div>
        <div className="wm-label mb-1">Requirements checklist ({job.requirements.length})</div>
        <ul className="list-unstyled d-flex flex-wrap gap-1 mb-0">
          {job.requirements.map((r) => (
            <li key={r} className="wm-chip">
              <i className="bi bi-circle" aria-hidden="true" /> {REQUIREMENT_LABEL[r]}
            </li>
          ))}
        </ul>
      </div>
    </Modal>
  );
}

/* --------------------------- coverage preview ---------------------------- */

interface CoverageModalProps {
  open: boolean;
  contract: ContractInfo | null;
  onClose: () => void;
}

const COVERED_BY_LABEL: Record<string, { label: string; cls: string }> = {
  workmo: { label: "WORKMO", cls: "wm-chip--ok" },
  worker: { label: "You", cls: "wm-chip--warn" },
  sponsor: { label: "Sponsor", cls: "wm-chip--info" },
  split: { label: "50/50 split", cls: "wm-chip--info" },
  none: { label: "Not applicable", cls: "" },
};

export function CoverageModal({ open, contract, onClose }: CoverageModalProps) {
  const { data, isLoading } = useCoveragePreview(open && contract ? contract.type : null);
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={contract ? `${contract.label} — coverage preview` : "Coverage preview"}
      subtitle={contract ? contract.tagline : undefined}
      wide
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost" onClick={onClose}>
            Cancel
          </button>
          <Link href="/contracts" className="wm-btn wm-btn--outline" onClick={onClose}>
            All contracts
          </Link>
          <Link href="/auth/signup" className="wm-btn wm-btn--primary">
            Start with {contract?.label ?? "a contract"} <i className="bi bi-arrow-right" aria-hidden="true" />
          </Link>
        </>
      }
    >
      <div className="d-flex flex-wrap align-items-center gap-2 mb-3">
        <SimulatedChip>Coverage preview · SIMULATED from sample costs</SimulatedChip>
        {data ? <span className="wm-chip wm-num">Sample: {data.sampleJobTitle} (WM-JOB-0001)</span> : null}
      </div>
      {isLoading || !data ? (
        <div className="d-flex flex-column gap-2" aria-busy="true" aria-label="Computing coverage">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="wm-skeleton" style={{ height: 34 }} />
          ))}
        </div>
      ) : (
        <>
          <div className="table-responsive">
            <table className="table table-sm align-middle mb-2">
              <thead>
                <tr>
                  <th>Line item</th>
                  <th className="text-end">Cost</th>
                  <th>Covered by</th>
                  <th className="text-end">You pay now</th>
                </tr>
              </thead>
              <tbody>
                {data.rows.map((r) => {
                  const cb = COVERED_BY_LABEL[r.coveredBy];
                  return (
                    <tr key={r.item}>
                      <td>{r.label}</td>
                      <td className="text-end wm-money">{kes(r.costKes)}</td>
                      <td><span className={`wm-chip ${cb.cls}`}>{cb.label}</span></td>
                      <td className="text-end wm-money fw-semibold">{r.workerOwesKes ? kes(r.workerOwesKes) : "—"}</td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="fw-bold">
                  <td>Total upfront</td>
                  <td className="text-end wm-money">{kes(data.totalCostKes)}</td>
                  <td colSpan={2} className="text-end wm-money">
                    WORKMO finances {kes(data.workmoFinancedKes)}
                    {data.sponsorCoveredKes ? ` · sponsor ${kes(data.sponsorCoveredKes)}` : ""}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
          <div className="wm-card" style={{ background: "var(--surface-2)", padding: "var(--space-4)" }}>
            <div className="row g-2 text-center">
              <div className="col-6 col-md-4">
                <div className="wm-label">You pay now</div>
                <div className="wm-money fw-bold" style={{ color: "var(--brand-warning)" }}>{kes(data.workerUpfrontKes)}</div>
              </div>
              <div className="col-6 col-md-4">
                <div className="wm-label">WORKMO finances</div>
                <div className="wm-money fw-bold" style={{ color: "var(--brand-primary)" }}>{kes(data.workmoFinancedKes)}</div>
              </div>
              <div className="col-12 col-md-4">
                <div className="wm-label">Repayment</div>
                <div style={{ fontSize: "var(--fs-sm)" }}>{contract?.repaymentDefault}</div>
              </div>
            </div>
          </div>
          <p className="text-secondary mt-2 mb-0" style={{ fontSize: "var(--fs-sm)" }}>
            <i className="bi bi-info-circle me-1" aria-hidden="true" />
            Real coverage is computed per job at application time (§15). This preview uses sample Gulf line-item costs —
            Phase 1 simulation, no application was created.
          </p>
        </>
      )}
    </Modal>
  );
}

/* ------------------------------ signup gate ------------------------------ */

interface SignupGateProps {
  open: boolean;
  job: Job | null;
  onClose: () => void;
}

export function SignupGateModal({ open, job, onClose }: SignupGateProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Create your free account to apply"
      subtitle={job ? `You're applying to ${job.title} (${job.id}) — applications need a WORKMO account so we can verify you and track your placement.` : undefined}
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost" onClick={onClose}>
            Cancel
          </button>
          <Link href="/auth/signin" className="wm-btn wm-btn--outline" onClick={onClose}>
            Sign in
          </Link>
          <Link href="/auth/signup" className="wm-btn wm-btn--primary">
            Sign up free <i className="bi bi-arrow-right" aria-hidden="true" />
          </Link>
        </>
      }
    >
      <ul className="list-unstyled mb-0 d-flex flex-column gap-2">
        <li><i className="bi bi-check-circle-fill me-2" style={{ color: "var(--brand-success)" }} aria-hidden="true" /> 2-minute sign-up — national ID, phone, next of kin. No card, no fee.</li>
        <li><i className="bi bi-check-circle-fill me-2" style={{ color: "var(--brand-success)" }} aria-hidden="true" /> Save jobs to your JobBag, then pick a financing contract with a full coverage breakdown.</li>
        <li><i className="bi bi-check-circle-fill me-2" style={{ color: "var(--brand-success)" }} aria-hidden="true" /> Get a wallet, virtual account and 24/7 SOS once placed.</li>
      </ul>
    </Modal>
  );
}

/* ------------------------------ contact form ----------------------------- */

const contactSchema = z.object({
  name: z.string().min(2, "Enter your full name"),
  phone: z
    .string()
    .regex(/^(\+254|0)(7\d|1\d)\d{7}$/, "Enter a valid Kenyan number, e.g. 0712 345 678 or +254 712 345 678"),
  email: z.string().email("Enter a valid email").optional().or(z.literal("")),
  topic: z.string().min(1, "Choose a topic"),
  message: z.string().min(10, "Tell us a little more (10+ characters)"),
});

export type ContactValues = z.infer<typeof contactSchema>;

const TOPICS = [
  "Job application help",
  "Financing contract question",
  "Repayment / wallet / virtual account",
  "SOS & safety",
  "Recruiter program",
  "Employer partnership",
  "Careers at WORKMO",
  "Press & media",
  "Compliance concern",
  "Other",
];

const EMPTY_CONTACT: ContactValues = { name: "", phone: "", email: "", topic: "", message: "" };

interface ContactModalProps {
  open: boolean;
  onClose: () => void;
  /** optional prefill (topic / message) — pass a stable object (state or memo) */
  defaults?: Partial<ContactValues>;
  title?: string;
  /** render the form in-flow (a page panel) instead of as a dialog */
  inline?: boolean;
}

export function ContactModal({ open, onClose, defaults, title = "Contact WORKMO", inline = false }: ContactModalProps) {
  const toast = useToast();
  const mutation = useContactForm();
  const [ticket, setTicket] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ContactValues>({
    resolver: zodResolver(contactSchema),
    defaultValues: EMPTY_CONTACT,
  });

  // every opening starts clean (plus any prefill from the trigger)
  useEffect(() => {
    if (open) reset({ ...EMPTY_CONTACT, ...defaults });
  }, [open, defaults, reset]);

  const handleClose = () => {
    reset();
    setTicket(null);
    onClose();
  };

  const onSubmit = handleSubmit((values) => {
    mutation.mutate(values, {
      onSuccess: (r) => {
        setTicket(r.ref);
        toast.push({ variant: "sim", title: `Contact ticket — SIMULATED (${r.ref})`, body: r.note });
      },
    });
  });

  const body = (
    <>
      {ticket ? (
        <div className="text-center py-3">
          <span className="wm-avatar wm-avatar--primary mx-auto mb-3 d-flex" style={{ width: 56, height: 56, fontSize: "1.4rem" }} aria-hidden="true">
            <i className="bi bi-stars" />
          </span>
          <h3 className="h5">Ticket drafted — SIMULATED</h3>
          <p className="text-secondary mb-2">
            Reference <span className="wm-chip wm-num">{ticket}</span>
          </p>
          <p className="text-secondary mb-0" style={{ fontSize: "var(--fs-sm)" }}>
            Phase 1 stores nothing and sends nothing. In Phase 2 this emails hello@workmo.co.ke and opens a WhatsApp thread.
          </p>
        </div>
      ) : (
        <form id="wm-contact-form" onSubmit={onSubmit} noValidate className="d-flex flex-column gap-3">
          <div className="row g-3">
            <div className="col-12 col-md-6">
              <label htmlFor="ct-name" className="form-label fw-semibold">Full name</label>
              <input id="ct-name" className={`form-control${errors.name ? " is-invalid" : ""}`} placeholder="e.g. Oscar Kipkania" {...register("name")} />
              {errors.name ? <div className="invalid-feedback">{errors.name.message}</div> : null}
            </div>
            <div className="col-12 col-md-6">
              <label htmlFor="ct-phone" className="form-label fw-semibold">Phone (M-Pesa number)</label>
              <input id="ct-phone" className={`form-control${errors.phone ? " is-invalid" : ""}`} placeholder="0712 345 678" {...register("phone")} />
              {errors.phone ? <div className="invalid-feedback">{errors.phone.message}</div> : null}
            </div>
          </div>
          <div className="row g-3">
            <div className="col-12 col-md-6">
              <label htmlFor="ct-email" className="form-label fw-semibold">Email <span className="text-tertiary fw-normal">(optional)</span></label>
              <input id="ct-email" type="email" className={`form-control${errors.email ? " is-invalid" : ""}`} placeholder="you@example.co.ke" {...register("email")} />
              {errors.email ? <div className="invalid-feedback">{errors.email.message}</div> : null}
            </div>
            <div className="col-12 col-md-6">
              <label htmlFor="ct-topic" className="form-label fw-semibold">Topic</label>
              <select id="ct-topic" className={`form-select${errors.topic ? " is-invalid" : ""}`} {...register("topic")}>
                <option value="">Choose a topic…</option>
                {TOPICS.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
              {errors.topic ? <div className="invalid-feedback">{errors.topic.message}</div> : null}
            </div>
          </div>
          <div>
            <label htmlFor="ct-message" className="form-label fw-semibold">Message</label>
            <textarea id="ct-message" rows={4} className={`form-control${errors.message ? " is-invalid" : ""}`} placeholder="Tell us about the job you're eyeing, or your question…" {...register("message")} />
            {errors.message ? <div className="invalid-feedback">{errors.message.message}</div> : null}
          </div>
          <div className="d-flex align-items-center gap-2">
            <SimulatedChip />
            <span className="text-secondary" style={{ fontSize: "var(--fs-sm)" }}>
              Submits {fmtDateTime(new Date().toISOString())} — stored locally only in Phase 1.
            </span>
          </div>
        </form>
      )}
    </>
  );

  const foot = ticket ? (
    <button type="button" className="wm-btn wm-btn--primary" onClick={handleClose}>
      Done <i className="bi bi-check-lg" aria-hidden="true" />
    </button>
  ) : (
    <>
      <button type="button" className="wm-btn wm-btn--ghost" onClick={handleClose} disabled={mutation.isPending}>
        Cancel
      </button>
      <button type="submit" form="wm-contact-form" className="wm-btn wm-btn--primary" disabled={mutation.isPending}>
        {mutation.isPending ? "Drafting ticket…" : "Send message"} <i className="bi bi-send" aria-hidden="true" />
      </button>
    </>
  );

  if (inline) {
    return (
      <>
        <div className="wm-modal__head">
          <div>
            <h2 className="h4 mb-1">{title}</h2>
            <div className="text-secondary" style={{ fontSize: "var(--fs-sm)" }}>
              We reply within one business day (EAT). Phase 1: the ticket is drafted locally — SIMULATED.
            </div>
          </div>
        </div>
        <div className="wm-modal__body">{body}</div>
        <div className="wm-modal__foot wm-modal__foot--inline">{foot}</div>
      </>
    );
  }

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={title}
      subtitle="We reply within one business day (EAT). Phase 1: ticket is drafted locally — SIMULATED."
      footer={
        ticket ? (
          <button type="button" className="wm-btn wm-btn--primary" onClick={handleClose}>
            Done <i className="bi bi-check-lg" aria-hidden="true" />
          </button>
        ) : (
          <>
            <button type="button" className="wm-btn wm-btn--ghost" onClick={handleClose} disabled={mutation.isPending}>
              Cancel
            </button>
            <button type="submit" form="wm-contact-form" className="wm-btn wm-btn--primary" disabled={mutation.isPending}>
              {mutation.isPending ? "Drafting ticket…" : "Send message"} <i className="bi bi-send" aria-hidden="true" />
            </button>
          </>
        )
      }
    >
      {body}
      {foot}
    </Modal>
  );
}
