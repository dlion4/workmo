"use client";

/* My Placement (/app/placement) — the page a worker lives in during the
   24 months abroad: contract, documents, contacts, money bridge, timeline.
   Design follows the Jobs & Services pages (bootstrap utilities + wm-plc kit). */

import { useState } from "react";
import Link from "@/compat/link";
import { Overlay } from "@/job-dashboard/components/ui/overlay";
import { useToast } from "@/components/providers";
import { SimulatedChip } from "@/components/ui/badges";
import { CrossLinkChip } from "@/components/shared/cross-link-chip";
import { kes } from "@/data/format";
import {
  CONTRACT_END_ISO,
  CONTRACT_TERMS,
  PLACEMENT_CONTACTS,
  PLACEMENT_DOCS,
  PLACEMENT_MILESTONES,
  PLACEMENT_MONEY,
  PLACEMENT_PHASE,
  PLACEMENT_TIMELINE,
  daysToDeparture,
  monthOfContract,
} from "@/data/placement";
import { PLACEMENT } from "@/data/app-status";

const fmtDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

const docTone: Record<string, string> = {
  ready: "success",
  "in-progress": "warning",
  pending: "info",
  missing: "danger",
};

/** "You are here" position on the contract track, computed once at load. */
const TRACK_FROM = new Date(PLACEMENT.startDate).getTime() - 90 * 86_400_000;
const TRACK_TO = new Date(CONTRACT_END_ISO).getTime();
const TODAY_PCT = Math.min(100, Math.max(0, ((Date.now() - TRACK_FROM) / (TRACK_TO - TRACK_FROM)) * 100));

export function PlacementPage() {
  const toast = useToast();
  const [leaveOpen, setLeaveOpen] = useState(false);
  const [problemOpen, setProblemOpen] = useState(false);
  const [leave, setLeave] = useState({ from: "", days: "14", reason: "Family" });
  const [problem, setProblem] = useState({ type: "Salary delay", detail: "" });

  const days = daysToDeparture();
  const month = monthOfContract();
  const todayPct = TODAY_PCT;

  const pushToast = (title: string, body: string, variant: "ok" | "info" | "warn" = "ok") =>
    toast.push({ variant, title, body });

  return (
    <div className="container-xl p-3 p-lg-4 d-flex flex-column gap-3">
      {/* 1 · PLACEMENT HERO */}
      <section className="bg-white p-4 rounded-3 border shadow-sm wm-plc-hero">
        <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-2">
          <div>
            <h1 className="h4 fw-bold mb-1">My Placement</h1>
            <p className="text-secondary small mb-0">
              {PLACEMENT.jobTitle} · {PLACEMENT.employerName} · {PLACEMENT.city}, {PLACEMENT.country}
            </p>
          </div>
          <div className="wm-plc-statuschips">
            <SimulatedChip>DEMO · placement data</SimulatedChip>
            <span className="badge bg-primary-subtle text-primary">Approved · awaiting departure</span>
            <span className="badge bg-secondary-subtle text-secondary">Application {PLACEMENT.applicationId}</span>
          </div>
        </div>

        <div className="d-flex flex-wrap gap-2 mb-3">
          <div className="wm-plc-count"><strong>{days}</strong><small>days to departure ({fmtDate(PLACEMENT.startDate)})</small></div>
          <div className="wm-plc-count"><strong>{month} of 24</strong><small>{month === 0 ? "months · pre-departure" : "months of contract"}</small></div>
          <div className="wm-plc-count"><strong>{fmtDate(CONTRACT_END_ISO)}</strong><small>contract ends · renewable once</small></div>
          <div className="wm-plc-count"><strong>{fmtDate("2027-04-15T09:00:00+03:00")}</strong><small>90-day probation ends</small></div>
        </div>

        {/* Month X of 24 track */}
        <div aria-label="Contract timeline">
          <div className="wm-plc-track" role="img" aria-description={`Contract track from departure ${fmtDate(PLACEMENT.startDate)} to contract end ${fmtDate(CONTRACT_END_ISO)}`}>
            <div className="wm-plc-track__fill" style={{ width: `${todayPct}%` }} />
            <span className="wm-plc-track__now" style={{ left: `${todayPct}%` }}>{PLACEMENT_PHASE === "approved-awaiting-departure" ? "You are here · pre-departure" : "You are here"}</span>
            {PLACEMENT_MILESTONES.map((milestone) => (
              <span key={milestone.id} className={`wm-plc-track__tick${milestone.pct === 0 ? " is-done" : ""}`} style={{ left: `${milestone.pct}%` }}>
                <span className="wm-plc-track__label">
                  <strong>{milestone.label}</strong>
                  {fmtDate(milestone.date)}
                </span>
              </span>
            ))}
          </div>
        </div>
      </section>

      <div className="row g-3">
        {/* 2 · CONTRACT CARD */}
        <div className="col-12 col-lg-7">
          <section className="bg-white p-4 rounded-3 border shadow-sm h-100">
            <div className="d-flex justify-content-between align-items-center mb-2">
              <h2 className="h6 fw-bold mb-0">Contract card</h2>
              <span className="badge bg-secondary-subtle text-secondary wm-num">{CONTRACT_TERMS.contractRef}</span>
            </div>
            <div className="row g-2 small">
              {[
                ["Monthly salary", `${kes(CONTRACT_TERMS.monthlySalaryKes)} · SAR ${CONTRACT_TERMS.monthlySalarySar.toLocaleString("en-KE")}`, CONTRACT_TERMS.fxNote],
                ["Hours", `${CONTRACT_TERMS.hoursPerDay} h/day · ${CONTRACT_TERMS.daysPerWeek} days/week`, `Weekly rest: ${CONTRACT_TERMS.weeklyRestDay}`],
                ["Annual leave", `${CONTRACT_TERMS.annualLeaveDays} days`, CONTRACT_TERMS.leaveNote],
                ["Overtime", CONTRACT_TERMS.overtimeRule, "Logged by employer, paid monthly"],
                ["Accommodation", CONTRACT_TERMS.accommodation, CONTRACT_TERMS.meals],
                ["Probation", `${CONTRACT_TERMS.probationDays} days`, `Notice period: ${CONTRACT_TERMS.noticePeriodDays} days`],
              ].map(([label, value, note]) => (
                <div className="col-12 col-md-6" key={label}>
                  <div className="p-2 bg-light rounded border h-100">
                    <div className="text-muted">{label}</div>
                    <div className="fw-bold text-dark">{value}</div>
                    <div className="text-muted" style={{ fontSize: "0.7rem" }}>{note}</div>
                  </div>
                </div>
              ))}
              <div className="col-12">
                <div className="p-2 bg-light rounded border text-muted" style={{ fontSize: "0.75rem" }}>
                  <i className="bi bi-arrow-repeat me-1" />{CONTRACT_TERMS.renewable}
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* 5 · MONEY ON THIS JOB (sync bridge) */}
        <div className="col-12 col-lg-5">
          <section className="bg-white p-4 rounded-3 border shadow-sm h-100 d-flex flex-column">
            <div className="d-flex justify-content-between align-items-center mb-2">
              <h2 className="h6 fw-bold mb-0">Money on this job</h2>
              <CrossLinkChip href="/finance" icon="bi-bank2" label="Open in Finance →" title="Salary, instalments and statements live on the Finance dashboard" solid />
            </div>
            <div className="row g-2 small mb-2">
              <div className="col-6"><div className="p-2 bg-light rounded border"><div className="text-muted">Monthly salary</div><div className="fw-bold text-primary">{kes(PLACEMENT_MONEY.upcomingSalaryKes)}</div><div className="text-muted" style={{ fontSize: "0.7rem" }}>First pay: {PLACEMENT_MONEY.firstPayday}</div></div></div>
              <div className="col-6"><div className="p-2 bg-light rounded border"><div className="text-muted">Loan {PLACEMENT_MONEY.loanRef}</div><div className="fw-bold text-dark">{kes(PLACEMENT_MONEY.loanBalanceKes)} left</div><div className="text-muted" style={{ fontSize: "0.7rem" }}>of {kes(PLACEMENT_MONEY.loanTotalRepayableKes)} repayable</div></div></div>
              <div className="col-12"><div className="p-2 bg-light rounded border"><div className="text-muted">Instalment</div><div className="fw-bold">{kes(PLACEMENT_MONEY.loanInstalmentKes)}/mo · starts after first remittance (~28 Feb 2027)</div></div></div>
            </div>
            <p className="text-muted small mb-0 mt-auto">
              <i className="bi bi-lock me-1" />Read-only mirror — money is edited on the Finance dashboard only.
            </p>
          </section>
        </div>
      </div>

      {/* 3 · DOCUMENTS & COMPLIANCE */}
      <section className="bg-white p-4 rounded-3 border shadow-sm">
        <div className="d-flex justify-content-between align-items-center mb-1">
          <h2 className="h6 fw-bold mb-0">Documents & compliance</h2>
          <Link className="btn btn-sm btn-outline-primary" to="/app/documents">Open documents <i className="bi bi-arrow-up-right" /></Link>
        </div>
        <p className="text-secondary small mb-2">Expiry reminders are raised 90 / 60 / 30 days ahead. Employer files the Iqama in month 1.</p>
        <div>
          {PLACEMENT_DOCS.map((doc) => (
            <div className="wm-plc-docrow" key={doc.id}>
              <div className="min-w-0">
                <div className="fw-semibold text-dark">{doc.name} <span className="text-muted wm-num" style={{ fontSize: "0.68rem" }}>{doc.id}</span></div>
                <div className="text-muted" style={{ fontSize: "0.72rem" }}>
                  {doc.detail}{doc.expires ? ` · expires ${fmtDate(doc.expires)}` : ""}
                </div>
              </div>
              <div className="d-flex align-items-center gap-2 flex-shrink-0">
                {doc.expires ? <span className="badge bg-warning-subtle text-warning-emphasis d-none d-md-inline-flex">renewal reminder set</span> : null}
                <span className={`badge bg-${docTone[doc.status]}-subtle text-${docTone[doc.status]}-emphasis`}>{doc.status}</span>
                <Link className="btn btn-sm btn-outline-secondary" to={doc.href}>{doc.action}</Link>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 4 · EMPLOYER & CONTACTS */}
      <section className="bg-white p-4 rounded-3 border shadow-sm">
        <h2 className="h6 fw-bold mb-2">Employer & contacts</h2>
        <div className="row g-2">
          {PLACEMENT_CONTACTS.map((contact) => (
            <div className="col-12 col-md-6 col-xl-3" key={contact.id}>
              <div className="wm-plc-contact">
                <div className="fw-semibold text-dark"><i className="bi bi-person-badge me-1" />{contact.name}</div>
                <div style={{ fontSize: "0.72rem" }} className="text-muted">{contact.role} · {contact.org}</div>
                <div className="wm-num" style={{ fontSize: "0.75rem" }}>{contact.phone}</div>
                {contact.href ? (
                  <Link className="btn btn-sm btn-outline-primary mt-1" to={contact.href}>Message in app</Link>
                ) : (
                  <a className="btn btn-sm btn-outline-secondary mt-1" href={`tel:${contact.phone.replace(/\s/g, "")}`}>Call / WhatsApp</a>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 6 · TIMELINE */}
      <section className="bg-white p-4 rounded-3 border shadow-sm">
        <div className="d-flex justify-content-between align-items-center mb-2">
          <h2 className="h6 fw-bold mb-0">Placement timeline</h2>
          <Link className="btn btn-sm btn-outline-secondary" to="/app/timeline">Full history <i className="bi bi-arrow-up-right" /></Link>
        </div>
        <ol className="wm-plc-timeline">
          {PLACEMENT_TIMELINE.map((event) => (
            <li key={event.id} className={`${event.done ? "is-done" : "is-future"} is-${event.kind}`}>
              <span className="wm-plc-timeline__dot" />
              <div className="d-flex flex-wrap justify-content-between gap-1">
                <div>
                  <strong style={{ fontSize: "0.84rem" }}>{event.title}</strong>
                  <div className="text-muted" style={{ fontSize: "0.74rem" }}>{event.detail}</div>
                </div>
                <span className="text-muted wm-num" style={{ fontSize: "0.72rem" }}>{fmtDate(event.date)}{event.done ? " · done" : ""}</span>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* 7 · QUICK ACTIONS */}
      <section className="bg-white p-4 rounded-3 border shadow-sm wm-plc-actions">
        <h2 className="h6 fw-bold mb-2">Quick actions</h2>
        <div className="d-flex flex-wrap gap-2">
          <button type="button" className="btn btn-outline-primary" onClick={() => setLeaveOpen(true)}><i className="bi bi-calendar2-week me-1" />Request leave</button>
          <button type="button" className="btn btn-outline-warning" onClick={() => setProblemOpen(true)}><i className="bi bi-exclamation-triangle me-1" />Report a problem</button>
          <Link className="btn btn-outline-secondary" to="/app/documents"><i className="bi bi-folder2-open me-1" />Upload a document</Link>
          <Link className="btn btn-outline-secondary" to="/app/completion"><i className="bi bi-flag me-1" />End-of-contract preview</Link>
          <Link className="btn btn-danger" to="/app/sos"><i className="bi bi-life-preserver me-1" />SOS</Link>
        </div>
      </section>

      {/* Leave request modal */}
      <Overlay
        open={leaveOpen}
        onClose={() => setLeaveOpen(false)}
        title="Request leave"
        eyebrow="My placement"
        subtitle={`${CONTRACT_TERMS.annualLeaveDays} days per completed year · employer consent required`}
        footer={
          <>
            <button type="button" className="btn btn-outline-secondary" onClick={() => setLeaveOpen(false)}>Cancel</button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                setLeaveOpen(false);
                pushToast("Leave request sent", `Request routed to ${PLACEMENT.employerName} and your Workmo officer for approval.`);
              }}
            >
              Send request
            </button>
          </>
        }
      >
        <div className="d-flex flex-column gap-2">
          <label className="form-label small mb-0" htmlFor="wm-leave-from">From (after probation)</label>
          <input id="wm-leave-from" className="form-control" type="date" min={PLACEMENT.startDate.slice(0, 10)} value={leave.from} onChange={(event) => setLeave({ ...leave, from: event.target.value })} />
          <label className="form-label small mb-0" htmlFor="wm-leave-days">Days</label>
          <select id="wm-leave-days" className="form-select" value={leave.days} onChange={(event) => setLeave({ ...leave, days: event.target.value })}>
            {["7", "14", "21"].map((option) => <option key={option} value={option}>{option} days</option>)}
          </select>
          <label className="form-label small mb-0" htmlFor="wm-leave-reason">Reason</label>
          <select id="wm-leave-reason" className="form-select" value={leave.reason} onChange={(event) => setLeave({ ...leave, reason: event.target.value })}>
            {["Family", "Emergency", "Eid holiday", "Other"].map((option) => <option key={option}>{option}</option>)}
          </select>
          <p className="text-muted small mb-0"><i className="bi bi-info-circle me-1" />DEMO — requests are simulated; no employer notification is sent.</p>
        </div>
      </Overlay>

      {/* Report a problem modal */}
      <Overlay
        open={problemOpen}
        onClose={() => setProblemOpen(false)}
        title="Report a problem"
        eyebrow="My placement · grievance"
        subtitle="Your Workmo officer sees it first — the employer only after you choose"
        footer={
          <>
            <button type="button" className="btn btn-outline-secondary" onClick={() => setProblemOpen(false)}>Cancel</button>
            <Link className="btn btn-outline-primary" to="/app/support">Open Support instead</Link>
            <button
              type="button"
              className="btn btn-warning"
              onClick={() => {
                setProblemOpen(false);
                pushToast("Grievance filed", "Case WM-GRV-2026-0077 opened · Workmo officer assigned within 24h. Employer is not notified while you choose 'anonymous'.");
              }}
            >
              File grievance
            </button>
          </>
        }
      >
        <div className="d-flex flex-column gap-2">
          <label className="form-label small mb-0" htmlFor="wm-problem-type">Type</label>
          <select id="wm-problem-type" className="form-select" value={problem.type} onChange={(event) => setProblem({ ...problem, type: event.target.value })}>
            {["Salary delay", "Passport retention", "Safety concern", "Harassment", "Accommodation", "Other"].map((option) => <option key={option}>{option}</option>)}
          </select>
          <label className="form-label small mb-0" htmlFor="wm-problem-detail">What happened?</label>
          <textarea id="wm-problem-detail" className="form-control" rows={4} placeholder="Describe the issue — dates, places, people involved." value={problem.detail} onChange={(event) => setProblem({ ...problem, detail: event.target.value })} />
          <div className="form-check">
            <input className="form-check-input" type="checkbox" id="wm-problem-anon" defaultChecked />
            <label className="form-check-label small" htmlFor="wm-problem-anon">Anonymous to employer</label>
          </div>
        </div>
      </Overlay>
    </div>
  );
}
