"use client";

/* J-2 overlay layer — 17 small/medium/large modals, drawers and wizards.
   Every overlay closes on Esc, backdrop and an explicit Cancel, traps focus,
   and its confirm action fires exactly one toast. */

import { useMemo, useState } from "react";
import Link from "@/components/ui/wm-link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import type { AppJobRow } from "@/types/app";
import type { ContractType } from "@/types";
import { Modal } from "@/components/ui/modal";
import { Sheet } from "@/components/ui/sheet";
import { ConfirmDialog } from "@/components/ui/confirm";
import { Wizard, type WizardStep } from "@/components/ui/wizard";
import { ContractChip, RegionChip, SectorChip, SimulatedChip } from "@/components/ui/badges";
import { useToast } from "@/components/providers";
import { useCopyToClipboard } from "@/components/ui/use-actions";
import { CONTRACTS, contractByType } from "@/data/contracts";
import { REQUIREMENT_LABEL, SECTOR_LABEL, fmtDate, kes, relativeTime } from "@/data/format";
import { REQUIREMENT_GROUPS } from "@/services/app-jobs.service";
import type { useJobActions } from "@/services/hooks";

type Actions = ReturnType<typeof useJobActions>;

/* ------------------------------ 1 · job sheet ------------------------------ */

export function JobDetailSheet({ row, onClose, onApply, onSave, onAlert, onMatch, onEmployer, onShare, onReport, onContract, saved }: {
  row: AppJobRow | null; onClose: () => void; onApply: () => void; onSave: () => void; onAlert: () => void;
  onMatch: () => void; onEmployer: () => void; onShare: () => void; onReport: () => void; onContract: () => void; saved: boolean;
}) {
  if (!row) return null;
  const { job } = row;
  const score = row.match.score;
  const tone = score >= 80 ? "wm-chip--ok" : score >= 60 ? "wm-chip--info" : "wm-chip--warn";
  return (
    <Sheet
      open
      onClose={onClose}
      width="lg"
      title={job.title}
      subtitle={<>{row.employerName}{row.employerVerified ? " · verified" : ""} · {job.city}, {job.country}</>}
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost" onClick={onClose}>Close</button>
          <button type="button" className="wm-btn wm-btn--outline" onClick={onShare}><i className="bi bi-share" aria-hidden="true" /> Share</button>
          <button type="button" className={`wm-btn ${saved ? "wm-btn--outline" : "wm-btn--outline"}`} onClick={onSave}>
            <i className={`bi ${saved ? "bi-bookmark-fill" : "bi-bookmark"}`} aria-hidden="true" /> {saved ? "Saved" : "Save"}
          </button>
          <button type="button" className="wm-btn wm-btn--accent" onClick={onApply}>Apply <i className="bi bi-arrow-right" aria-hidden="true" /></button>
        </>
      }
    >
      <div className="d-flex flex-wrap gap-1 mb-3">
        <RegionChip region={job.region} />
        <SectorChip sector={job.sector} />
        <span className={`wm-chip ${tone}`}><i className="bi bi-bullseye" aria-hidden="true" /> {score}% match</span>
        {row.newToday ? <span className="wm-chip wm-chip--ok"><i className="bi bi-lightning-charge-fill" aria-hidden="true" /> New today</span> : null}
        {row.appliedState ? <span className="wm-chip wm-chip--app-applied">Applied · {row.appliedState}</span> : null}
      </div>

      <p className="text-secondary">{job.blurb}</p>

      <div className="row row-cols-2 g-3 mb-4">
        <Fact label="Salary (KES)" value={kes(job.salaryKes)} sub={job.salaryNative} />
        <Fact label="Vacancies" value={String(job.vacancies)} sub={`${job.accommodation} accommodation`} />
        <Fact label="Closes (EAT)" value={fmtDate(job.closingDate)} sub={relativeTime(job.closingDate)} />
        <Fact label="Job ID" value={job.id} sub="Quote this to support" />
      </div>

      <div className="mb-3">
        <div className="wm-label mb-1">Contracts that can finance this job</div>
        <div className="d-flex flex-wrap gap-1">
          {job.contractEligible.map((c) => { const cc = contractByType(c); return cc ? <ContractChip key={c} type={c} label={cc.label} /> : null; })}
        </div>
        <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm mt-2" onClick={onContract}>
          <i className="bi bi-ui-checks-grid" aria-hidden="true" /> Pick a contract for this job
        </button>
      </div>

      <div className="mb-3">
        <div className="wm-label mb-1">Requirements ({job.requirements.length})</div>
        <ul className="list-unstyled d-flex flex-wrap gap-1 mb-0">
          {job.requirements.map((r) => <li key={r} className="wm-chip"><i className="bi bi-circle" aria-hidden="true" /> {REQUIREMENT_LABEL[r]}</li>)}
        </ul>
      </div>

      <div className="d-flex flex-wrap gap-2">
        <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={onMatch}><i className="bi bi-bullseye" aria-hidden="true" /> Why {score}%?</button>
        <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={onEmployer}><i className="bi bi-buildings" aria-hidden="true" /> Employer</button>
        <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={onAlert}><i className="bi bi-bell" aria-hidden="true" /> Deadline alert</button>
        <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onReport}><i className="bi bi-flag" aria-hidden="true" /> Report</button>
      </div>
      <div className="mt-3"><SimulatedChip>Phase 1 — nothing is sent to the employer</SimulatedChip></div>
    </Sheet>
  );
}

function Fact({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="col">
      <div className="wm-label">{label}</div>
      <div className="wm-money fw-bold" style={{ fontSize: "var(--fs-body)" }}>{value}</div>
      {sub ? <div className="text-secondary" style={{ fontSize: "var(--fs-label)" }}>{sub}</div> : null}
    </div>
  );
}

/* ------------------------------ 2 · apply wizard --------------------------- */

export function ApplyWizard({ row, open, onClose, actions }: { row: AppJobRow | null; open: boolean; onClose: () => void; actions: Actions }) {
  const toast = useToast();
  const [have, setHave] = useState<string[]>([]);
  const [plan, setPlan] = useState<string[]>([]);
  const [contract, setContract] = useState<ContractType | "">(row?.contract ?? "");
  if (!row) return null;

  const ready = row.job.requirements.filter((r) => have.includes(r)).length;

  const steps: WizardStep[] = [
    {
      id: "docs", label: "Requirements", icon: "bi-file-earmark-check",
      validate: () => row.job.requirements.every((r) => have.includes(r) || plan.includes(r)),
      body: (
        <div>
          <p className="text-secondary" style={{ fontSize: "var(--fs-sm)" }}>Tick what you already have, or mark it to upload later. Nothing blocks your application — missing items are flagged in Documents.</p>
          <ul className="list-unstyled d-flex flex-column gap-2 mb-0">
            {row.job.requirements.map((r) => {
              const isHave = have.includes(r);
              const isPlan = plan.includes(r);
              return (
                <li key={r} className={`wm-reqrow${isHave ? " is-have" : isPlan ? " is-plan" : ""}`}>
                  <span className="flex-grow-1">{REQUIREMENT_LABEL[r]}</span>
                  <div className="btn-group btn-group-sm" role="group" aria-label={REQUIREMENT_LABEL[r]}>
                    <button type="button" className={`btn ${isHave ? "btn-success" : "btn-outline-secondary"}`} aria-pressed={isHave} onClick={() => { setHave((v) => isHave ? v.filter((x) => x !== r) : [...v, r]); setPlan((v) => v.filter((x) => x !== r)); }}>I have it</button>
                    <button type="button" className={`btn ${isPlan ? "btn-warning" : "btn-outline-secondary"}`} aria-pressed={isPlan} onClick={() => { setPlan((v) => isPlan ? v.filter((x) => x !== r) : [...v, r]); setHave((v) => v.filter((x) => x !== r)); }}>Upload later</button>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      ),
      hint: `${ready} of ${row.job.requirements.length} already in hand.`,
    },
    {
      id: "contract", label: "Contract", icon: "bi-ui-checks-grid",
      validate: () => contract !== "",
      body: (
        <div>
          <p className="text-secondary" style={{ fontSize: "var(--fs-sm)" }}>Choose how the upfront costs are covered. The coverage breakdown is shown before you sign.</p>
          <div className="row row-cols-1 g-2" role="radiogroup" aria-label="Contract">
            {row.job.contractEligible.map((t) => {
              const c = contractByType(t);
              if (!c) return null;
              const on = contract === t;
              return (
                <div className="col" key={t}>
                  <label className={`wm-opt${on ? " is-on" : ""}`}>
                    <input type="radio" className="visually-hidden" name="apply-contract" value={t} checked={on} onChange={() => setContract(t)} />
                    <span className="wm-opt__icon" aria-hidden="true"><i className={`bi ${c.icon}`} /></span>
                    <span className="min-w-0">
                      <span className="fw-semibold d-block">{c.label}</span>
                      <span className="text-secondary d-block" style={{ fontSize: "var(--fs-label)" }}>{c.tagline}</span>
                    </span>
                  </label>
                </div>
              );
            })}
          </div>
        </div>
      ),
    },
    {
      id: "review", label: "Review", icon: "bi-check2-square",
      body: (
        <dl className="wm-review-dl mb-0">
          <div><dt>Job</dt><dd>{row.job.title} · {row.job.id}</dd></div>
          <div><dt>Employer</dt><dd>{row.employerName}</dd></div>
          <div><dt>Destination</dt><dd>{row.job.city}, {row.job.country}</dd></div>
          <div><dt>Contract</dt><dd>{contract ? contractByType(contract)?.label : "—"}</dd></div>
          <div><dt>Documents in hand</dt><dd>{ready} of {row.job.requirements.length}</dd></div>
          <div><dt>To upload later</dt><dd>{plan.length}</dd></div>
        </dl>
      ),
      hint: "Applying does not commit you to the loan — the contract is signed only after verification.",
    },
  ];

  const submit = () => actions.apply.mutate(
    { jobId: row.job.id, contract: contract || undefined, jobTitle: row.job.title },
    { onSuccess: (r) => { toast.push({ variant: "sim", title: `Application drafted — SIMULATED (${r.ref})`, body: r.note }); onClose(); } },
  );

  return <Wizard open={open} onClose={onClose} title="Apply for this job" subtitle={`${row.job.title} · ${row.employerName}`} steps={steps} submitLabel="Submit application" onSubmit={submit} pending={actions.apply.isPending} />;
}

/* ---------------------------- 3 · contract picker --------------------------- */

export function ContractPickerModal({ row, open, onClose, actions }: { row: AppJobRow | null; open: boolean; onClose: () => void; actions: Actions }) {
  const toast = useToast();
  const [pick, setPick] = useState<ContractType | "">(row?.contract ?? "");
  if (!row) return null;
  const chosen = pick ? contractByType(pick) : undefined;
  return (
    <Modal open={open} onClose={onClose} title="Pick a contract" subtitle={`${row.job.title} · ${row.job.id}`} wide
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost" onClick={onClose}>Cancel</button>
          <Link href={`/app/contracts?job=${row.job.id}${pick ? `&contract=${pick}` : ""}`} className="wm-btn wm-btn--outline" onClick={onClose}>Full coverage view</Link>
          <button type="button" className="wm-btn wm-btn--primary" disabled={!pick || actions.contract.isPending}
            onClick={() => pick && actions.contract.mutate({ jobId: row.job.id, contract: pick }, { onSuccess: (r) => { toast.push({ variant: "sim", title: `Contract attached — SIMULATED (${r.ref})`, body: r.note }); onClose(); } })}>
            Attach contract <i className="bi bi-check2" aria-hidden="true" />
          </button>
        </>
      }>
      <div className="row row-cols-1 row-cols-md-2 g-2" role="radiogroup" aria-label="Contract">
        {CONTRACTS.map((c) => {
          const eligible = row.job.contractEligible.includes(c.type);
          const on = pick === c.type;
          return (
            <div className="col" key={c.type}>
              <label className={`wm-opt h-100${on ? " is-on" : ""}${eligible ? "" : " is-dim"}`}>
                <input type="radio" className="visually-hidden" name="pick-contract" value={c.type} checked={on} disabled={!eligible} onChange={() => setPick(c.type)} />
                <span className="wm-opt__icon" aria-hidden="true"><i className={`bi ${c.icon}`} /></span>
                <span className="min-w-0">
                  <span className="fw-semibold d-block">{c.label}</span>
                  <span className="text-secondary d-block" style={{ fontSize: "var(--fs-label)" }}>{eligible ? c.repaymentDefault : "Not available for this job"}</span>
                </span>
              </label>
            </div>
          );
        })}
      </div>
      {chosen ? (
        <div className="wm-card mt-3" style={{ background: "var(--surface-2)" }}>
          <div className="wm-label mb-1">What changes</div>
          <p className="mb-0" style={{ fontSize: "var(--fs-sm)" }}>{chosen.tagline} {chosen.ratePct ? `${chosen.ratePct}% interest` : chosen.feesKes ? `${kes(chosen.feesKes)} fee` : "no interest"}.</p>
        </div>
      ) : null}
    </Modal>
  );
}

/* ---------------------------- 4 · match breakdown -------------------------- */

export function MatchModal({ row, open, onClose }: { row: AppJobRow | null; open: boolean; onClose: () => void }) {
  if (!row) return null;
  return (
    <Modal open={open} onClose={onClose} title={`${row.match.score}% match`} subtitle={`${row.job.title} · how we scored it`} wide
      footer={<><button type="button" className="wm-btn wm-btn--ghost" onClick={onClose}>Close</button><Link href="/auth/onboard" className="wm-btn wm-btn--primary" onClick={onClose}>Refine my profile <i className="bi bi-arrow-right" aria-hidden="true" /></Link></>}>
      <div className="wm-match__ring" aria-hidden="true">
        <svg viewBox="0 0 84 84" width="84" height="84">
          <circle cx="42" cy="42" r="34" fill="none" stroke="var(--surface-3)" strokeWidth="8" />
          <circle cx="42" cy="42" r="34" fill="none" stroke="var(--brand-primary)" strokeWidth="8" strokeLinecap="round"
            strokeDasharray={`${(row.match.score / 100) * 2 * Math.PI * 34} ${2 * Math.PI * 34}`} transform="rotate(-90 42 42)" />
        </svg>
        <span className="wm-num">{row.match.score}%</span>
      </div>
      <ul className="list-unstyled d-flex flex-column gap-2 mb-3">
        {row.match.factors.map((f) => (
          <li key={f.id} className={`wm-factor${f.hit ? " is-hit" : ""}`}>
            <span className="wm-factor__icon" aria-hidden="true"><i className={`bi ${f.hit ? "bi-check-lg" : "bi-dash-lg"}`} /></span>
            <span className="flex-grow-1 min-w-0">
              <span className="fw-semibold">{f.label} <span className="wm-num text-secondary">+{f.hit ? f.weight : 0}/{f.weight}</span></span>
              <span className="d-block text-secondary" style={{ fontSize: "var(--fs-sm)" }}>{f.note}</span>
            </span>
          </li>
        ))}
      </ul>
      {row.match.gaps.length ? (
        <div className="wm-match__gaps">
          <span className="wm-label">Gaps to close</span>
          <ul className="mb-0 mt-1">{row.match.gaps.map((g) => <li key={g}>{g}</li>)}</ul>
        </div>
      ) : <p className="mb-0 text-secondary">No gaps — you meet every preference for this job.</p>}
    </Modal>
  );
}

/* ------------------------- 5 · requirements modal -------------------------- */

export function RequirementsModal({ open, onClose, region }: { open: boolean; onClose: () => void; region?: string }) {
  const [tab, setTab] = useState(region && REQUIREMENT_GROUPS.some((g) => g.region === region) ? region : "gulf");
  const group = REQUIREMENT_GROUPS.find((g) => g.region === tab) ?? REQUIREMENT_GROUPS[0];
  return (
    <Modal open={open} onClose={onClose} title="What abroad jobs need" subtitle="Requirements by destination — all documents live in your vault." wide
      footer={<><button type="button" className="wm-btn wm-btn--ghost" onClick={onClose}>Close</button><Link href="/app/documents" className="wm-btn wm-btn--primary" onClick={onClose}>Open document vault</Link></>}>
      <div className="wm-seg mb-3" role="tablist" aria-label="Destination">
        {REQUIREMENT_GROUPS.map((g) => (
          <button key={g.region} type="button" role="tab" aria-selected={tab === g.region} className={tab === g.region ? "is-active" : undefined} onClick={() => setTab(g.region)}>{g.label}</button>
        ))}
      </div>
      <ul className="wm-checklist">
        {group.items.map((i) => <li key={i}><i className="bi bi-check2" aria-hidden="true" />{i}</li>)}
      </ul>
      <p className="text-secondary mt-3 mb-0" style={{ fontSize: "var(--fs-sm)" }}>Missing documents never block applying — they are flagged with due dates in Documents (J-7).</p>
    </Modal>
  );
}

/* ---------------------------- 6 · employer modal --------------------------- */

export function EmployerModal({ row, open, onClose }: { row: AppJobRow | null; open: boolean; onClose: () => void }) {
  if (!row) return null;
  return (
    <Modal open={open} onClose={onClose} title={row.employerName} subtitle={`${row.job.city}, ${row.job.country}`}
      footer={<><button type="button" className="wm-btn wm-btn--ghost" onClick={onClose}>Close</button><Link href={`/app/employers?employer=${row.employerId}`} className="wm-btn wm-btn--primary" onClick={onClose}>Open employer page</Link></>}>
      <div className="d-flex flex-wrap gap-1 mb-3">
        <RegionChip region={row.job.region} />
        <SectorChip sector={row.job.sector} />
        {row.employerVerified ? <span className="wm-chip wm-chip--ok"><i className="bi bi-patch-check-fill" aria-hidden="true" /> Vetted</span> : null}
      </div>
      <p className="text-secondary">{row.employerName} is a WORKMO partner employer. Licences and references are checked before any placement, and accommodation is inspected on site.</p>
      <ul className="list-unstyled mb-0 d-flex flex-column gap-2">
        <li><i className="bi bi-shield-check me-2 text-success" aria-hidden="true" />Licence verified by the verification team</li>
        <li><i className="bi bi-house-check me-2 text-success" aria-hidden="true" />Accommodation inspected before placement</li>
        <li><i className="bi bi-cash-coin me-2 text-success" aria-hidden="true" />Wages paid directly by the employer</li>
      </ul>
    </Modal>
  );
}

/* ------------------------------ 7 · share modal ---------------------------- */

export function ShareModal({ row, open, onClose }: { row: AppJobRow | null; open: boolean; onClose: () => void }) {
  const copy = useCopyToClipboard();
  if (!row) return null;
  const link = `https://workmo.co.ke/jobs?job=${row.job.id}`;
  return (
    <Modal open={open} onClose={onClose} title="Share this job" subtitle={row.job.title}
      footer={<><button type="button" className="wm-btn wm-btn--ghost" onClick={onClose}>Close</button><button type="button" className="wm-btn wm-btn--primary" onClick={() => void copy(link, "Job link")}><i className="bi bi-clipboard" aria-hidden="true" /> Copy link</button></>}>
      <div className="wm-share__link wm-num">{link}</div>
      <p className="text-secondary mt-2 mb-0" style={{ fontSize: "var(--fs-sm)" }}>Public board link — anyone can open it. WhatsApp and SMS sharing is SIMULATED in Phase 1.</p>
    </Modal>
  );
}

/* ----------------------------- 8 · report modal ---------------------------- */

const reportSchema = z.object({
  reason: z.string().min(1, "Choose a reason"),
  detail: z.string().min(10, "Add at least 10 characters so we can investigate"),
});
type ReportValues = z.infer<typeof reportSchema>;

const REPORT_REASONS = ["Suspected scam or fee request", "Wrong salary or conditions", "Employer already filled it", "Discriminatory wording", "Other"];

export function ReportModal({ row, open, onClose, actions }: { row: AppJobRow | null; open: boolean; onClose: () => void; actions: Actions }) {
  const toast = useToast();
  const { register, handleSubmit, reset, formState: { errors } } = useForm<ReportValues>({ resolver: zodResolver(reportSchema), defaultValues: { reason: "", detail: "" } });
  if (!row) return null;
  const close = () => { reset(); onClose(); };
  const submit = handleSubmit((v) => actions.report.mutate({ jobId: row.job.id, reason: v.reason, detail: v.detail }, {
    onSuccess: (r) => { toast.push({ variant: "sim", title: `Report drafted — SIMULATED (${r.ref})`, body: r.note }); close(); },
  }));
  return (
    <Modal open={open} onClose={close} title="Report this job" subtitle={`${row.job.title} · ${row.job.id}`}
      footer={<><button type="button" className="wm-btn wm-btn--ghost" onClick={close}>Cancel</button><button type="submit" form="report-form" className="wm-btn wm-btn--sos" disabled={actions.report.isPending}>{actions.report.isPending ? "Sending…" : "Submit report"}</button></>}>
      <form id="report-form" onSubmit={submit} noValidate className="d-flex flex-column gap-3">
        <div>
          <label htmlFor="rp-reason" className="form-label fw-semibold">What&apos;s wrong?</label>
          <select id="rp-reason" className={`form-select${errors.reason ? " is-invalid" : ""}`} {...register("reason")}>
            <option value="">Choose a reason…</option>
            {REPORT_REASONS.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
          {errors.reason ? <div className="invalid-feedback">{errors.reason.message}</div> : null}
        </div>
        <div>
          <label htmlFor="rp-detail" className="form-label fw-semibold">What happened?</label>
          <textarea id="rp-detail" rows={4} className={`form-control${errors.detail ? " is-invalid" : ""}`} placeholder="Tell us what you saw…" {...register("detail")} />
          {errors.detail ? <div className="invalid-feedback">{errors.detail.message}</div> : null}
        </div>
        <p className="text-secondary mb-0" style={{ fontSize: "var(--fs-sm)" }}>Reports go to verification, not to the employer. Your name is never shared.</p>
      </form>
    </Modal>
  );
}

/* ----------------------------- 9 · alert wizard ---------------------------- */

export function AlertWizard({ row, open, onClose, actions }: { row: AppJobRow | null; open: boolean; onClose: () => void; actions: Actions }) {
  const toast = useToast();
  const [sms, setSms] = useState(true);
  const [wa, setWa] = useState(true);
  const [email, setEmail] = useState(false);
  const [lead, setLead] = useState("48");
  if (!row) return null;
  const steps: WizardStep[] = [
    {
      id: "channels", label: "Where", icon: "bi-chat-dots",
      validate: () => sms || wa || email,
      body: (
        <div className="d-flex flex-column gap-2">
          <p className="text-secondary" style={{ fontSize: "var(--fs-sm)" }}>We only contact you about this job&apos;s deadline.</p>
          <label className="wm-opt"><input type="checkbox" className="form-check-input" checked={sms} onChange={(e) => setSms(e.target.checked)} /><span className="fw-semibold">SMS to your M-Pesa number</span></label>
          <label className="wm-opt"><input type="checkbox" className="form-check-input" checked={wa} onChange={(e) => setWa(e.target.checked)} /><span className="fw-semibold">WhatsApp</span></label>
          <label className="wm-opt"><input type="checkbox" className="form-check-input" checked={email} onChange={(e) => setEmail(e.target.checked)} /><span className="fw-semibold">Email</span></label>
        </div>
      ),
    },
    {
      id: "when", label: "When", icon: "bi-clock",
      body: (
        <div>
          <span className="form-label fw-semibold d-block">How early?</span>
          <div className="d-flex flex-wrap gap-2" role="radiogroup" aria-label="How early">
            {["72", "48", "24"].map((h) => (
              <label key={h} className={`wm-opt${lead === h ? " is-on" : ""}`}>
                <input type="radio" className="visually-hidden" name="lead" value={h} checked={lead === h} onChange={() => setLead(h)} />
                <span className="fw-semibold">{h} hours before closing</span>
              </label>
            ))}
          </div>
          <p className="text-secondary mt-3 mb-0" style={{ fontSize: "var(--fs-sm)" }}>We also remind you the day before. Closes {fmtDate(row.job.closingDate)}.</p>
        </div>
      ),
    },
    {
      id: "confirm", label: "Confirm", icon: "bi-check2-square",
      body: <dl className="wm-review-dl mb-0"><div><dt>Job</dt><dd>{row.job.title}</dd></div><div><dt>Channels</dt><dd>{[sms && "SMS", wa && "WhatsApp", email && "Email"].filter(Boolean).join(", ")}</dd></div><div><dt>Lead time</dt><dd>{lead} hours</dd></div></dl>,
    },
  ];
  return <Wizard open={open} onClose={onClose} title="Deadline alert" subtitle={row.job.title} steps={steps} submitLabel="Set alert"
    onSubmit={() => actions.alert.mutate({ jobId: row.job.id, channels: { sms, whatsapp: wa, email } }, { onSuccess: (r) => { toast.push({ variant: "sim", title: `Alert set — SIMULATED (${r.ref})`, body: r.note }); onClose(); } })}
    pending={actions.alert.isPending} />;
}

/* ------------------------- 10 · saved filters modal ------------------------ */

export function SavedFiltersModal({ open, onClose, sets, query, onApply, actions }: {
  open: boolean; onClose: () => void; sets: { id: string; name: string; query: string; savedAt: string }[];
  query: string; onApply: (q: string) => void; actions: Actions;
}) {
  const toast = useToast();
  const [name, setName] = useState("");
  const [confirmId, setConfirmId] = useState<string | null>(null);
  return (
    <>
      <Modal open={open} onClose={onClose} title="Saved filters" subtitle="Reuse a view or save the one you have now."
        footer={<><button type="button" className="wm-btn wm-btn--ghost" onClick={onClose}>Close</button><button type="button" className="wm-btn wm-btn--primary" disabled={name.trim().length < 3 || actions.saveFilter.isPending}
          onClick={() => actions.saveFilter.mutate({ name: name.trim(), query }, { onSuccess: () => { toast.push({ variant: "ok", title: "Filter saved", body: `“${name.trim()}” is available next time.` }); setName(""); } })}>
          <i className="bi bi-bookmark-plus" aria-hidden="true" /> Save current view
        </button></>}>
        <div className="mb-3">
          <label htmlFor="sf-name" className="form-label fw-semibold">Name this view</label>
          <input id="sf-name" className="form-control" placeholder="e.g. Gulf security, 90k+" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <ul className="list-unstyled d-flex flex-column gap-2 mb-0">
          {sets.map((s) => (
            <li key={s.id} className="wm-savedfilter">
              <div className="min-w-0 flex-grow-1">
                <div className="fw-semibold">{s.name}</div>
                <div className="text-secondary wm-num" style={{ fontSize: "var(--fs-label)" }}>{s.query}</div>
              </div>
              <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => { onApply(s.query); onClose(); toast.push({ variant: "ok", title: `Applied “${s.name}”`, body: "Filters restored from your saved view." }); }}>Apply</button>
              <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => setConfirmId(s.id)} aria-label={`Delete ${s.name}`}><i className="bi bi-trash" aria-hidden="true" /></button>
            </li>
          ))}
          {sets.length === 0 ? <li className="text-secondary">No saved views yet — save one above.</li> : null}
        </ul>
      </Modal>
      <ConfirmDialog
        open={confirmId !== null}
        onClose={() => setConfirmId(null)}
        onConfirm={() => { if (confirmId) actions.deleteFilter.mutate(confirmId, { onSuccess: () => { toast.push({ variant: "ok", title: "Saved filter removed", body: "It is gone from this device." }); setConfirmId(null); } }); }}
        title="Delete this saved filter?"
        body="You can save it again later, but the current view is not affected."
        confirmLabel="Delete filter"
        tone="danger"
        icon="bi-trash"
        pending={actions.deleteFilter.isPending}
      />
    </>
  );
}

/* ----------------------------- 11 · bulk save ------------------------------ */

export function BulkSaveDialog({ ids, open, onClose, actions }: { ids: string[]; open: boolean; onClose: () => void; actions: Actions }) {
  const toast = useToast();
  return (
    <ConfirmDialog
      open={open}
      onClose={onClose}
      title={`Save ${ids.length} job${ids.length === 1 ? "" : "s"}?`}
      body={`They are added to your JobBag so you can pick a contract and apply later. ${ids.length ? `Selected: ${ids.join(", ")}.` : ""}`}
      confirmLabel="Save all"
      icon="bi-bookmark-plus"
      pending={actions.bulkSave.isPending}
      onConfirm={() => actions.bulkSave.mutate(ids, { onSuccess: (r) => { toast.push({ variant: "sim", title: `Saved ${ids.length} jobs — SIMULATED (${r.ref})`, body: r.note }); onClose(); } })}
    />
  );
}

/* --------------------------- 12 · unsave / withdraw ------------------------ */

export function UnsaveDialog({ row, open, onClose, actions }: { row: AppJobRow | null; open: boolean; onClose: () => void; actions: Actions }) {
  const toast = useToast();
  if (!row) return null;
  return (
    <ConfirmDialog open={open} onClose={onClose} title="Remove from JobBag?" body={`“${row.job.title}” will be removed from your saved jobs. Any contract you picked for it is cleared.`} confirmLabel="Remove" tone="danger" icon="bi-bookmark-dash"
      pending={actions.unsave.isPending}
      onConfirm={() => actions.unsave.mutate(row.job.id, { onSuccess: (r) => { toast.push({ variant: "ok", title: "Removed from JobBag", body: r.note }); onClose(); } })} />
  );
}

export function WithdrawDialog({ row, open, onClose, actions }: { row: AppJobRow | null; open: boolean; onClose: () => void; actions: Actions }) {
  const toast = useToast();
  if (!row) return null;
  return (
    <ConfirmDialog open={open} onClose={onClose} title="Withdraw this application?" body={`Your application for “${row.job.title}” will be withdrawn. Your recruiter is told why, so they can help.`} confirmLabel="Withdraw application" tone="danger" icon="bi-x-octagon"
      reason={{ label: "Why are you withdrawing? (required)", placeholder: "e.g. I accepted a local job", required: true, min: 10 }}
      pending={actions.withdraw.isPending}
      onConfirm={() => actions.withdraw.mutate({ jobId: row.job.id, jobTitle: row.job.title }, { onSuccess: (r) => { toast.push({ variant: "ok", title: "Application withdrawn", body: r.note }); onClose(); } })} />
  );
}

/* ----------------------------- 13 · job bag sheet --------------------------- */

export function JobBagSheet({ open, onClose, rows, onOpenJob, onContract, onRemove, onApply }: {
  open: boolean; onClose: () => void; rows: AppJobRow[];
  onOpenJob: (r: AppJobRow) => void; onContract: (r: AppJobRow) => void; onRemove: (r: AppJobRow) => void; onApply: (r: AppJobRow) => void;
}) {
  return (
    <Sheet open={open} onClose={onClose} title="Your JobBag" subtitle={`${rows.length} saved job${rows.length === 1 ? "" : "s"} · pick a contract to start financing`}
      footer={<><button type="button" className="wm-btn wm-btn--ghost" onClick={onClose}>Close</button><Link href="/app/contracts" className="wm-btn wm-btn--primary" onClick={onClose}>Open contracts <i className="bi bi-arrow-right" aria-hidden="true" /></Link></>}>
      {rows.length === 0 ? (
        <p className="text-secondary mb-0">Nothing saved yet. Save a job from the list and it appears here, ready for a contract.</p>
      ) : (
        <ul className="list-unstyled d-flex flex-column gap-2 mb-0">
          {rows.map((r) => (
            <li key={r.job.id} className="wm-bagitem">
              <div className="d-flex flex-wrap gap-1 mb-1">
                <RegionChip region={r.job.region} />
                <SectorChip sector={r.job.sector} />
                {r.contract ? <span className="wm-chip wm-chip--ok">{contractByType(r.contract)?.label}</span> : <span className="wm-chip wm-chip--warn">No contract yet</span>}
              </div>
              <div className="fw-semibold">{r.job.title}</div>
              <div className="text-secondary wm-num" style={{ fontSize: "var(--fs-sm)" }}>{kes(r.job.salaryKes)} · {r.employerName}</div>
              <div className="d-flex flex-wrap gap-2 mt-2">
                <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => onOpenJob(r)}>View</button>
                <button type="button" className="wm-btn wm-btn--accent wm-btn--sm" onClick={() => onContract(r)}><i className="bi bi-ui-checks-grid" aria-hidden="true" /> Pick contract</button>
                <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => onApply(r)}>Apply</button>
                <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => onRemove(r)} aria-label={`Remove ${r.job.title}`}><i className="bi bi-trash" aria-hidden="true" /></button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Sheet>
  );
}

/* -------------------------- 14 · filter drawer ---------------------------- */

export function FiltersSheet({ open, onClose, facets, query, onApply, onOpenSaved }: {
  open: boolean; onClose: () => void;
  facets: { regions: { value: string; label: string; count: number }[]; sectors: { value: string; label: string; count: number }[]; contracts: { value: ContractType; label: string; count: number }[] };
  query: import("@/types/app").AppJobQuery;
  onApply: (patch: Partial<import("@/types/app").AppJobQuery>) => void;
  onOpenSaved: () => void;
}) {
  const toggle = <T extends string>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  return (
    <Sheet open={open} onClose={onClose} title="Filters" subtitle="Everything is deep-linkable — reload keeps this view."
      footer={<><button type="button" className="wm-btn wm-btn--ghost" onClick={onOpenSaved}><i className="bi bi-bookmark" aria-hidden="true" /> Saved views</button><button type="button" className="wm-btn wm-btn--primary" onClick={onClose}>Show results</button></>}>
      <div className="d-flex flex-column gap-4">
        <div>
          <span className="wm-label d-block mb-2">Where</span>
          <div className="wm-filter" role="group" aria-label="Destination">
            {facets.regions.map((f) => (
              <button key={f.value} type="button" className={`wm-filter__btn${query.regions.includes(f.value) ? " is-active" : ""}`} aria-pressed={query.regions.includes(f.value)} onClick={() => onApply({ regions: toggle(query.regions, f.value) })}>
                {f.label}<span className="wm-filter__count wm-num">{f.count}</span>
              </button>
            ))}
          </div>
        </div>
        <div>
          <span className="wm-label d-block mb-2">Sector</span>
          <div className="wm-filter" role="group" aria-label="Sector">
            {facets.sectors.map((f) => (
              <button key={f.value} type="button" className={`wm-filter__btn${query.sectors.includes(f.value) ? " is-active" : ""}`} aria-pressed={query.sectors.includes(f.value)} onClick={() => onApply({ sectors: toggle(query.sectors, f.value) })}>
                {f.label}<span className="wm-filter__count wm-num">{f.count}</span>
              </button>
            ))}
          </div>
        </div>
        <div>
          <span className="wm-label d-block mb-2">Contract can cover it</span>
          <div className="wm-filter" role="group" aria-label="Contract">
            {facets.contracts.map((f) => (
              <button key={f.value} type="button" className={`wm-filter__btn${query.contracts.includes(f.value) ? " is-active" : ""}`} aria-pressed={query.contracts.includes(f.value)} onClick={() => onApply({ contracts: toggle(query.contracts, f.value) })}>
                {f.label}<span className="wm-filter__count wm-num">{f.count}</span>
              </button>
            ))}
          </div>
        </div>
        <div>
          <label htmlFor="fs-min" className="wm-label d-block mb-2">Minimum monthly salary (KES)</label>
          <input id="fs-min" type="range" className="form-range" min={0} max={500000} step={10000} value={query.minSalaryKes}
            onChange={(e) => onApply({ minSalaryKes: Number(e.target.value) })} />
          <div className="wm-num text-secondary" style={{ fontSize: "var(--fs-sm)" }}>from {kes(query.minSalaryKes)}</div>
          <label className="wm-opt mt-3">
            <input type="checkbox" className="form-check-input" checked={query.matchesOnly} onChange={(e) => onApply({ matchesOnly: e.target.checked })} />
            <span className="fw-semibold">Only jobs that match my profile (60%+)</span>
          </label>
        </div>
        <button type="button" className="wm-btn wm-btn--outline" onClick={() => onApply({ regions: [], sectors: [], contracts: [], minSalaryKes: 0, maxSalaryKes: Number.MAX_SAFE_INTEGER, matchesOnly: false })}>
          <i className="bi bi-arrow-counterclockwise" aria-hidden="true" /> Clear all filters
        </button>
      </div>
    </Sheet>
  );
}

/* --------------------------- 15 · salary compare --------------------------- */

export function SalaryModal({ row, open, onClose }: { row: AppJobRow | null; open: boolean; onClose: () => void }) {
  if (!row) return null;
  const yearly = row.job.salaryKes * 12;
  const band = row.job.salaryKes >= 200000 ? "200k+" : row.job.salaryKes >= 100000 ? "100–200k" : row.job.salaryKes >= 50000 ? "50–100k" : "under 50k";
  return (
    <Modal open={open} onClose={onClose} title="Salary in context" subtitle={`${row.job.title} · ${row.job.salaryNative}`}
      footer={<><button type="button" className="wm-btn wm-btn--ghost" onClick={onClose}>Close</button><Link href="/app/contracts" className="wm-btn wm-btn--primary" onClick={onClose}>See repayment estimate</Link></>}>
      <dl className="wm-review-dl mb-3">
        <div><dt>Monthly (KES)</dt><dd className="wm-num">{kes(row.job.salaryKes)}</dd></div>
        <div><dt>Yearly (approx.)</dt><dd className="wm-num">{kes(yearly)}</dd></div>
        <div><dt>Band</dt><dd className="wm-num">{band}</dd></div>
        <div><dt>Native currency</dt><dd>{row.job.salaryNative}</dd></div>
      </dl>
      <div className="wm-salary__bar" aria-hidden="true">
        <span style={{ width: `${Math.min(100, (row.job.salaryKes / 540000) * 100)}%` }} />
      </div>
      <p className="text-secondary mt-2 mb-0" style={{ fontSize: "var(--fs-sm)" }}>Compared with the highest salary on the board ({kes(540000)}). KES figures are indicative and convert at the daily rate in Phase 2.</p>
    </Modal>
  );
}

/* --------------------------- 16 · profile gaps ---------------------------- */

export function ProfileModal({ open, onClose, profile }: { open: boolean; onClose: () => void; profile: { regions: string[]; sectors: string[]; minSalaryKes: number; languages: string[]; licences: string[]; localOnly: boolean; county: string } }) {
  const items = useMemo(() => [
    { icon: "bi-globe2", label: "Regions", value: profile.regions.join(", ") || "None set" },
    { icon: "bi-diagram-3", label: "Sectors", value: profile.sectors.map((s) => SECTOR_LABEL[s as keyof typeof SECTOR_LABEL] ?? s).join(", ") || "None set" },
    { icon: "bi-cash-coin", label: "Minimum salary", value: kes(profile.minSalaryKes) },
    { icon: "bi-translate", label: "Languages", value: profile.languages.join(", ") },
    { icon: "bi-award", label: "Licences", value: profile.licences.join(", ") || "None listed" },
    { icon: "bi-geo-alt", label: "Home county", value: profile.county },
    { icon: "bi-sliders", label: "Local only", value: profile.localOnly ? "Yes" : "No — local and abroad" },
  ], [profile]);
  return (
    <Modal open={open} onClose={onClose} title="What we match against" subtitle="From your onboarding profile (A-3)."
      footer={<><button type="button" className="wm-btn wm-btn--ghost" onClick={onClose}>Close</button><Link href="/auth/onboard" className="wm-btn wm-btn--primary" onClick={onClose}>Refine my profile</Link></>}>
      <ul className="list-unstyled d-flex flex-column gap-2 mb-0">
        {items.map((i) => (
          <li key={i.label} className="d-flex align-items-start gap-2">
            <i className={`bi ${i.icon} text-primary mt-1`} aria-hidden="true" />
            <span><span className="wm-label d-block">{i.label}</span><span className="fw-semibold">{i.value}</span></span>
          </li>
        ))}
      </ul>
    </Modal>
  );
}

/* -------------------------- 17 · closing countdown ------------------------ */

export function ClosingModal({ open, onClose, rows }: { open: boolean; onClose: () => void; rows: AppJobRow[] }) {
  const soon = [...rows].sort((a, b) => +new Date(a.job.closingDate) - +new Date(b.job.closingDate)).slice(0, 5);
  return (
    <Modal open={open} onClose={onClose} title="Closing soon" subtitle="The next five deadlines on your board" wide
      footer={<><button type="button" className="wm-btn wm-btn--ghost" onClick={onClose}>Close</button><Link href="/app/jobs?mode=closing" className="wm-btn wm-btn--primary" onClick={onClose}>Show closing soon</Link></>}>
      <ul className="list-unstyled d-flex flex-column gap-2 mb-0">
        {soon.map((r) => (
          <li key={r.job.id} className="wm-soonrow">
            <span className="flex-grow-1 min-w-0"><span className="fw-semibold d-block">{r.job.title}</span><span className="text-secondary" style={{ fontSize: "var(--fs-sm)" }}>{r.employerName} · {r.job.country}</span></span>
            <span className="wm-chip wm-chip--warn wm-num">{fmtDate(r.job.closingDate)}</span>
          </li>
        ))}
      </ul>
    </Modal>
  );
}
