"use client";

/* J-4 overlays — 17 modals, drawers and wizards for service requests, training,
   the document pipeline, accommodation, history and the FAQ. */

import { useState } from "react";
import Link from "@/components/ui/wm-link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import type { ContractType } from "@/types";
import type { Accommodation, PipelineStage, ServiceHistoryItem, ServiceRequest, ServicesData, TrainingAssignment, WorkerService } from "@/types/app";
import { Modal } from "@/components/ui/modal";
import { Sheet } from "@/components/ui/sheet";
import { ConfirmDialog } from "@/components/ui/confirm";
import { Wizard, type WizardStep } from "@/components/ui/wizard";
import { ContractChip, SimulatedChip } from "@/components/ui/badges";
import { useToast } from "@/components/providers";
import { contractByType } from "@/data/contracts";
import { fmtDate, fmtDateTime, kes } from "@/data/format";

type Actions = ReturnType<typeof import("@/services/hooks").useServiceActions>;

const STATE_CHIP: Record<WorkerService["state"], string> = {
  eligible: "wm-chip--ok", "in-progress": "wm-chip--warn", done: "wm-chip--info", "not-eligible": "",
};
const STATE_LABEL: Record<WorkerService["state"], string> = {
  eligible: "Eligible", "in-progress": "In progress", done: "Done", "not-eligible": "Later",
};
const REQ_CHIP: Record<ServiceRequest["status"], string> = {
  requested: "wm-chip--info", scheduled: "wm-chip--ok", "in-progress": "wm-chip--warn", completed: "wm-chip--ok", cancelled: "",
};

/* ------------------ 1 · request a service wizard (4 steps) ------------------ */

const LEVELS = [
  { id: "standard", label: "Standard", note: "Included · one business day", fee: 0 },
  { id: "priority", label: "Priority", note: "+KES 3,000 · within 24–48h", fee: 3000 },
  { id: "express", label: "Express", note: "+KES 8,000 · same day", fee: 8000 },
] as const;

export function RequestWizard({ service, open, onClose, actions }: { service: WorkerService | null; open: boolean; onClose: () => void; actions: Actions }) {
  const toast = useToast();
  const [date, setDate] = useState("2026-12-03");
  const [location, setLocation] = useState("Kakamega hub");
  const [level, setLevel] = useState<(typeof LEVELS)[number]["id"]>("standard");
  const [coveredBy, setCoveredBy] = useState<ContractType | "self">("total-cover");
  const [phone, setPhone] = useState("+254722118402");
  const [note, setNote] = useState("");
  if (!service) return null;

  const fee = LEVELS.find((l) => l.id === level)!.fee;
  const total = service.priceKes + fee;

  const steps: WizardStep[] = [
    {
      id: "what", label: "Service", icon: service.icon,
      body: (
        <div>
          <p className="text-secondary" style={{ fontSize: "var(--fs-sm)" }}>{service.blurb}</p>
          <dl className="wm-s4-dl mb-0">
            <div><dt>Price</dt><dd className="wm-num">{service.priceKes ? `${kes(service.priceKes)} ${service.unit}` : "Claim-based — no upfront fee"}</dd></div>
            <div><dt>Covered by</dt><dd>{service.coveredBy.map((c) => contractByType(c)?.label).filter(Boolean).join(", ") || "Paid by you"}</dd></div>
            <div><dt>Typical ETA</dt><dd>{service.eta}</dd></div>
          </dl>
        </div>
      ),
    },
    {
      id: "when", label: "When & where", icon: "bi-calendar-event",
      validate: () => Boolean(date) && location.trim().length > 2,
      body: (
        <div className="d-flex flex-column gap-3">
          <div>
            <label htmlFor="rq-date" className="form-label fw-semibold">Preferred date</label>
            <input id="rq-date" type="date" className="form-control" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div>
            <label htmlFor="rq-loc" className="form-label fw-semibold">Location / pickup</label>
            <select id="rq-loc" className="form-select" value={location} onChange={(e) => setLocation(e.target.value)}>
              {["Kakamega hub", "Nairobi HQ", "Mombasa hub", "Eldoret hub", "JKIA, Nairobi", "Other — note below"].map((l) => <option key={l} value={l}>{l}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="rq-note" className="form-label fw-semibold">Anything the agent should know? (optional)</label>
            <textarea id="rq-note" rows={2} className="form-control" value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. I use a wheelchair and need step-free access" />
          </div>
        </div>
      ),
    },
    {
      id: "level", label: "Service level", icon: "bi-speedometer2",
      body: (
        <div className="d-flex flex-column gap-2" role="radiogroup" aria-label="Service level">
          {LEVELS.map((l) => (
            <label key={l.id} className={`wm-s4-opt${level === l.id ? " is-on" : ""}`}>
              <input type="radio" className="visually-hidden" name="rq-level" value={l.id} checked={level === l.id} onChange={() => setLevel(l.id)} />
              <span className="min-w-0"><span className="fw-semibold d-block">{l.label}</span><span className="text-secondary d-block" style={{ fontSize: "var(--fs-label)" }}>{l.note}</span></span>
              <span className="wm-num ms-auto">{l.fee ? `+${kes(l.fee)}` : "Included"}</span>
            </label>
          ))}
        </div>
      ),
    },
    {
      id: "pay", label: "Cover & confirm", icon: "bi-shield-check",
      body: (
        <div className="d-flex flex-column gap-3">
          <div>
            <span className="form-label fw-semibold d-block">Who pays?</span>
            <div className="d-flex flex-wrap gap-2" role="radiogroup" aria-label="Who pays">
              {service.coveredBy.map((c) => (
                <label key={c} className={`wm-s4-pill${coveredBy === c ? " is-on" : ""}`}>
                  <input type="radio" className="visually-hidden" name="rq-cover" value={c} checked={coveredBy === c} onChange={() => setCoveredBy(c)} />
                  {contractByType(c)?.label}
                </label>
              ))}
              <label className={`wm-s4-pill${coveredBy === "self" ? " is-on" : ""}`}>
                <input type="radio" className="visually-hidden" name="rq-cover" checked={coveredBy === "self"} onChange={() => setCoveredBy("self")} />
                I&apos;ll pay (M-Pesa)
              </label>
            </div>
          </div>
          <div>
            <label htmlFor="rq-phone" className="form-label fw-semibold">Contact phone</label>
            <input id="rq-phone" className="form-control wm-num" value={phone} onChange={(e) => setPhone(e.target.value)} />
          </div>
          <dl className="wm-s4-dl mb-0">
            <div><dt>Service</dt><dd>{service.name}</dd></div>
            <div><dt>When</dt><dd className="wm-num">{date} · {location}</dd></div>
            <div><dt>Level</dt><dd>{LEVELS.find((l) => l.id === level)!.label}</dd></div>
            <div><dt>Total</dt><dd className="wm-num">{total ? kes(total) : "No upfront cost"}</dd></div>
            <div><dt>Paid by</dt><dd>{coveredBy === "self" ? "You, by M-Pesa" : contractByType(coveredBy)?.label}</dd></div>
          </dl>
        </div>
      ),
      hint: "Requests can be cancelled free up to 48 hours before the booking.",
    },
  ];

  return (
    <Wizard open={open} onClose={onClose} title={`Request · ${service.name}`} steps={steps} submitLabel="Send request" pending={actions.request.isPending}
      onSubmit={() => actions.request.mutate({ slug: service.slug, preferredDate: `${date}T09:00:00+03:00`, location, level, coveredBy, contactPhone: phone, note }, {
        onSuccess: (r) => { toast.push({ variant: "sim", title: `Service requested — SIMULATED (${r.ref})`, body: r.note }); onClose(); },
      })} />
  );
}

/* ----------------------- 2 · request detail drawer ------------------------- */

export function RequestSheet({ req, open, onClose, onCancel, onReschedule }: { req: ServiceRequest | null; open: boolean; onClose: () => void; onCancel: () => void; onReschedule: () => void }) {
  if (!req) return null;
  return (
    <Sheet open={open} onClose={onClose} title={req.service} subtitle={`${req.id} · ${req.status}`}
      footer={<><button type="button" className="wm-btn wm-btn--ghost" onClick={onClose}>Close</button><button type="button" className="wm-btn wm-btn--outline" onClick={onReschedule} disabled={req.status === "completed" || req.status === "cancelled"}>Reschedule</button><button type="button" className="wm-btn wm-btn--sos" onClick={onCancel} disabled={req.status === "cancelled" || req.status === "completed"}>Cancel request</button></>}>
      <div className="d-flex flex-wrap gap-1 mb-3">
        <span className={`wm-chip ${REQ_CHIP[req.status]}`}>{req.status}</span>
        <span className="wm-chip wm-num">{req.id}</span>
        {req.coveredBy !== "self" ? <ContractChip type={req.coveredBy} label={contractByType(req.coveredBy)?.label ?? req.coveredBy} /> : <span className="wm-chip">Paid by you</span>}
      </div>
      <dl className="wm-s4-dl mb-3">
        <div><dt>Requested</dt><dd className="wm-num">{fmtDateTime(req.requestedAt)}</dd></div>
        <div><dt>ETA</dt><dd className="wm-num">{fmtDateTime(req.eta)}</dd></div>
        <div><dt>Cost</dt><dd className="wm-num">{req.costKes ? kes(req.costKes) : "No charge"}</dd></div>
        <div><dt>Agent</dt><dd>{req.agent.name} · {req.agent.role}</dd></div>
        <div><dt>Phone</dt><dd className="wm-num">{req.agent.phone}</dd></div>
        {req.note ? <div><dt>Note</dt><dd>{req.note}</dd></div> : null}
      </dl>
      <ol className="wm-s4-track" aria-label="Request progress">
        {(["requested", "scheduled", "in-progress", "completed"] as const).map((s, i) => {
          const order = ["requested", "scheduled", "in-progress", "completed"];
          const cur = order.indexOf(req.status === "cancelled" ? "requested" : req.status);
          const done = i <= cur && req.status !== "cancelled";
          return <li key={s} className={done ? "is-done" : ""}><span aria-hidden="true">{done ? "✓" : i + 1}</span>{s.replace("-", " ")}</li>;
        })}
      </ol>
      <div className="d-flex flex-wrap gap-2 mt-3">
        <a className="wm-btn wm-btn--outline wm-btn--sm wm-num" href={`tel:${req.agent.phone.replace(/\s/g, "")}`}><i className="bi bi-telephone" aria-hidden="true" /> Call agent</a>
        <Link href="/app/communications" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>Message agent</Link>
      </div>
    </Sheet>
  );
}

/* --------------------------- 3 · cancel confirm ---------------------------- */

export function CancelRequestDialog({ req, open, onClose, actions }: { req: ServiceRequest | null; open: boolean; onClose: () => void; actions: Actions }) {
  const toast = useToast();
  if (!req) return null;
  return (
    <ConfirmDialog open={open} onClose={onClose} title="Cancel this request?" body={`${req.service} (${req.id}) will be cancelled. Free more than 48h before the booking; inside 48h any third-party cost is passed on at cost.`} confirmLabel="Cancel request" tone="danger" icon="bi-x-octagon"
      reason={{ label: "Why are you cancelling? (required)", placeholder: "e.g. the date clashes with my medical appointment", required: true, min: 10 }}
      pending={actions.cancel.isPending}
      onConfirm={(reason) => actions.cancel.mutate({ id: req.id, reason }, { onSuccess: (r) => { toast.push({ variant: "ok", title: "Request cancelled", body: r.note }); onClose(); } })} />
  );
}

/* ------------------------- 4 · reschedule modal ---------------------------- */

export function RescheduleModal({ req, open, onClose, actions }: { req: ServiceRequest | null; open: boolean; onClose: () => void; actions: Actions }) {
  const toast = useToast();
  const [date, setDate] = useState("2026-12-10");
  const [reason, setReason] = useState("");
  if (!req) return null;
  return (
    <Modal open={open} onClose={onClose} title="Reschedule request" subtitle={`${req.service} · ${req.id}`}
      footer={<><button type="button" className="wm-btn wm-btn--ghost" onClick={onClose}>Cancel</button><button type="button" className="wm-btn wm-btn--primary" disabled={!date || reason.trim().length < 5 || actions.reschedule.isPending}
        onClick={() => actions.reschedule.mutate({ id: req.id, newDate: `${date}T09:00:00+03:00`, reason }, { onSuccess: (r) => { toast.push({ variant: "sim", title: `Rescheduled — SIMULATED (${r.ref})`, body: r.note }); onClose(); } })}>Save new date</button></>}>
      <div className="d-flex flex-column gap-3">
        <div><label htmlFor="rs-date" className="form-label fw-semibold">New date</label><input id="rs-date" type="date" className="form-control" value={date} onChange={(e) => setDate(e.target.value)} /></div>
        <div><label htmlFor="rs-reason" className="form-label fw-semibold">Reason</label><textarea id="rs-reason" rows={3} className="form-control" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. I am travelling for a family funeral" /></div>
        <p className="text-secondary mb-0" style={{ fontSize: "var(--fs-sm)" }}>Two reschedules are free on Priority and Express; Standard allows one.</p>
      </div>
    </Modal>
  );
}

/* --------------------- 5 · training detail + sessions --------------------- */

export function TrainingSheet({ module, open, onClose, onBook, onCertificate }: { module: TrainingAssignment | null; open: boolean; onClose: () => void; onBook: (sessionId: string) => void; onCertificate: () => void }) {
  if (!module) return null;
  return (
    <Sheet open={open} onClose={onClose} title={module.title} subtitle={`${module.venue} · ${module.days} days`}
      footer={<><button type="button" className="wm-btn wm-btn--ghost" onClick={onClose}>Close</button><button type="button" className="wm-btn wm-btn--primary" onClick={onCertificate} disabled={module.certificate !== "issued"}>{module.certificate === "issued" ? "Download certificate" : "Certificate pending"}</button></>}>
      <dl className="wm-s4-dl mb-3">
        <div><dt>Runs</dt><dd className="wm-num">{fmtDate(module.startsAt)} → {fmtDate(module.endsAt)}</dd></div>
        <div><dt>Attended</dt><dd className="wm-num">{module.attendedDays} of {module.days} days</dd></div>
        <div><dt>Progress</dt><dd><span className="progress wm-s4-prog" role="progressbar" aria-valuenow={module.progressPct} aria-valuemin={0} aria-valuemax={100} aria-label="Module progress"><span className="progress-bar" style={{ width: `${module.progressPct}%` }} /></span> <span className="wm-num">{module.progressPct}%</span></dd></div>
        <div><dt>Certificate</dt><dd>{module.certificate}</dd></div>
      </dl>
      <ul className="list-unstyled d-flex flex-column gap-2 mb-0">
        {module.sessions.map((s) => (
          <li key={s.id} className="wm-s4-session">
            <div className="min-w-0">
              <div className="fw-semibold" style={{ fontSize: "var(--fs-sm)" }}>{s.topic}</div>
              <div className="text-secondary wm-num" style={{ fontSize: "var(--fs-label)" }}>{fmtDateTime(s.date)}</div>
            </div>
            <span className={`wm-chip ${s.attendance === "present" ? "wm-chip--ok" : s.attendance === "absent" ? "wm-chip--bad" : ""}`}>{s.attendance}</span>
            {s.attendance === "upcoming" ? <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => onBook(s.id)}>Confirm seat</button> : null}
          </li>
        ))}
      </ul>
    </Sheet>
  );
}

/* ----------------------- 6 · training catalogue --------------------------- */

export function TrainingCatalogueModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const modules = [
    { name: "Domestic-work readiness", days: 10, venue: "Nairobi HQ", fee: 18000 },
    { name: "Construction site safety", days: 5, venue: "Mombasa hub", fee: 9500 },
    { name: "Hospitality English & front-of-house", days: 14, venue: "Nairobi HQ", fee: 15000 },
    { name: "Gulf cultural orientation & Arabic", days: 3, venue: "Hybrid", fee: 6000 },
    { name: "Driver licence conversion", days: 21, venue: "Eldoret hub", fee: 32000 },
    { name: "Care-giving basics", days: 12, venue: "Kakamega hub", fee: 21000 },
  ];
  return (
    <Modal open={open} onClose={onClose} title="Training catalogue" subtitle="Six courses — ask your hub to add you to a cohort" wide
      footer={<><button type="button" className="wm-btn wm-btn--ghost" onClick={onClose}>Close</button><Link href="/app/services?tab=training" className="wm-btn wm-btn--primary" onClick={onClose}>Back to my training</Link></>}>
      <div className="table-responsive">
        <table className="table wm-s4-table align-middle mb-0">
          <caption className="visually-hidden">Available training modules</caption>
          <thead><tr><th scope="col">Course</th><th scope="col">Days</th><th scope="col">Venue</th><th scope="col" className="text-end">Fee</th></tr></thead>
          <tbody>{modules.map((m) => <tr key={m.name}><td className="fw-semibold">{m.name}</td><td className="wm-num">{m.days}</td><td>{m.venue}</td><td className="text-end wm-money">{kes(m.fee)}</td></tr>)}</tbody>
        </table>
      </div>
      <p className="text-secondary mt-3 mb-0" style={{ fontSize: "var(--fs-sm)" }}>Fees are financed by Total Cover, Half-Half, Customizable and Endowment contracts.</p>
    </Modal>
  );
}

/* ---------------------- 7 · pipeline stage drawer ------------------------- */

export function PipelineSheet({ stage, open, onClose }: { stage: PipelineStage | null; open: boolean; onClose: () => void }) {
  if (!stage) return null;
  return (
    <Sheet open={open} onClose={onClose} title={stage.label} subtitle={stage.note} width="sm"
      footer={<><button type="button" className="wm-btn wm-btn--ghost" onClick={onClose}>Close</button><Link href="/app/documents" className="wm-btn wm-btn--primary" onClick={onClose}>Open document vault</Link></>}>
      <div className="d-flex flex-wrap gap-1 mb-3">
        <span className={`wm-chip ${stage.status === "done" ? "wm-chip--ok" : stage.status === "active" ? "wm-chip--warn" : stage.status === "blocked" ? "wm-chip--bad" : ""}`}>{stage.status}</span>
        {stage.at ? <span className="wm-chip wm-num">{fmtDate(stage.at)}</span> : null}
        {stage.docId ? <span className="wm-chip wm-num">{stage.docId}</span> : null}
      </div>
      <p className="text-secondary" style={{ fontSize: "var(--fs-sm)" }}>{stage.note}</p>
      <div className="wm-s4-note"><i className="bi bi-info-circle me-2" aria-hidden="true" />Documents move one stage at a time. Missing items never block applying — they get due dates in your vault.</div>
    </Sheet>
  );
}

/* ------------------- 8 · accommodation detail drawer --------------------- */

export function AccommodationSheet({ acc, open, onClose, onIssue, onExtend }: { acc: Accommodation; open: boolean; onClose: () => void; onIssue: () => void; onExtend: () => void }) {
  return (
    <Sheet open={open} onClose={onClose} title={acc.name} subtitle={`${acc.address} · ${acc.county} County`} width="lg"
      footer={<><button type="button" className="wm-btn wm-btn--ghost" onClick={onClose}>Close</button><button type="button" className="wm-btn wm-btn--outline" onClick={onIssue}>Report an issue</button><button type="button" className="wm-btn wm-btn--primary" onClick={onExtend}>Extend my stay</button></>}>
      <div className="d-flex flex-wrap gap-1 mb-3">
        <span className={`wm-chip ${acc.status === "staying" ? "wm-chip--ok" : "wm-chip--info"}`}>{acc.status}</span>
        <span className="wm-chip wm-num">{acc.room}</span>
        <span className="wm-chip wm-num">{kes(acc.monthlyKes)}/month</span>
      </div>
      <dl className="wm-s4-dl mb-3">
        <div><dt>Check-in</dt><dd className="wm-num">{fmtDateTime(acc.checkIn)}</dd></div>
        <div><dt>Check-out</dt><dd className="wm-num">{fmtDateTime(acc.checkOut)}</dd></div>
        <div><dt>House lead</dt><dd>{acc.houseLead.name} · <a href={`tel:${acc.houseLead.phone.replace(/\s/g, "")}`} className="wm-num">{acc.houseLead.phone}</a></dd></div>
        <div><dt>Last inspection</dt><dd className="wm-num">{fmtDate(acc.inspection.at)} · {acc.inspection.by} · {acc.inspection.score}/5</dd></div>
      </dl>
      <div className="mb-3">
        <span className="wm-label d-block mb-1">Amenities</span>
        <div className="d-flex flex-wrap gap-1">{acc.amenities.map((a) => <span key={a} className="wm-chip"><i className="bi bi-check2" aria-hidden="true" />{a}</span>)}</div>
      </div>
      <div>
        <span className="wm-label d-block mb-1">House rules</span>
        <ul className="mb-0" style={{ fontSize: "var(--fs-sm)" }}>{acc.rules.map((r) => <li key={r}>{r}</li>)}</ul>
      </div>
    </Sheet>
  );
}

/* ---------------------- 9 · accommodation issue form ---------------------- */

const issueSchema = z.object({
  kind: z.string().min(1, "Choose what is wrong"),
  detail: z.string().min(15, "Describe it in at least 15 characters"),
});
type IssueValues = z.infer<typeof issueSchema>;
const ISSUE_KINDS = ["No water", "Power outage", "Broken lock", "Pest problem", "Noise or safety", "Cleanliness", "Wi-Fi down", "Other"];

export function IssueModal({ open, onClose, actions }: { open: boolean; onClose: () => void; actions: Actions }) {
  const toast = useToast();
  const { register, handleSubmit, reset, formState: { errors } } = useForm<IssueValues>({ resolver: zodResolver(issueSchema), defaultValues: { kind: "", detail: "" } });
  const close = () => { reset(); onClose(); };
  return (
    <Modal open={open} onClose={close} title="Report an accommodation issue" subtitle="The house lead is notified and fixes are tracked"
      footer={<><button type="button" className="wm-btn wm-btn--ghost" onClick={close}>Cancel</button><button type="submit" form="issue-form" className="wm-btn wm-btn--primary" disabled={actions.reportIssue.isPending}>Report issue</button></>}>
      <form id="issue-form" className="d-flex flex-column gap-3" noValidate onSubmit={handleSubmit((v) => actions.reportIssue.mutate(v, { onSuccess: (r) => { toast.push({ variant: "sim", title: `Issue reported — SIMULATED (${r.ref})`, body: r.note }); close(); } }))}>
        <div>
          <label htmlFor="iss-kind" className="form-label fw-semibold">What is wrong?</label>
          <select id="iss-kind" className={`form-select${errors.kind ? " is-invalid" : ""}`} {...register("kind")}>
            <option value="">Choose…</option>
            {ISSUE_KINDS.map((k) => <option key={k} value={k}>{k}</option>)}
          </select>
          {errors.kind ? <div className="invalid-feedback">{errors.kind.message}</div> : null}
        </div>
        <div>
          <label htmlFor="iss-detail" className="form-label fw-semibold">Details</label>
          <textarea id="iss-detail" rows={3} className={`form-control${errors.detail ? " is-invalid" : ""}`} placeholder="e.g. The shower on the first floor has had no water since Tuesday morning" {...register("detail")} />
          {errors.detail ? <div className="invalid-feedback">{errors.detail.message}</div> : null}
        </div>
        <SimulatedChip>Nothing is sent in Phase 1</SimulatedChip>
      </form>
    </Modal>
  );
}

/* -------------------------- 10 · extend stay ----------------------------- */

export function ExtendStayModal({ acc, open, onClose, actions }: { acc: Accommodation; open: boolean; onClose: () => void; actions: Actions }) {
  const toast = useToast();
  const [nights, setNights] = useState(3);
  return (
    <Modal open={open} onClose={onClose} title="Extend training accommodation" subtitle={`${acc.name} · current check-out ${fmtDate(acc.checkOut)}`}
      footer={<><button type="button" className="wm-btn wm-btn--ghost" onClick={onClose}>Cancel</button><button type="button" className="wm-btn wm-btn--primary" disabled={actions.extendStay.isPending}
        onClick={() => actions.extendStay.mutate(nights, { onSuccess: (r) => { toast.push({ variant: "sim", title: `Stay extended — SIMULATED (${r.ref})`, body: r.note }); onClose(); } })}>Request extension</button></>}>
      <label htmlFor="ext-nights" className="form-label fw-semibold">Extra nights</label>
      <select id="ext-nights" className="form-select" value={nights} onChange={(e) => setNights(Number(e.target.value))}>
        {[2, 3, 5, 7, 10, 14].map((n) => <option key={n} value={n}>{n} nights</option>)}
      </select>
      <p className="text-secondary mt-3 mb-0" style={{ fontSize: "var(--fs-sm)" }}>Extra nights are quoted at {kes(Math.round(acc.monthlyKes / 30))} per night and charged to the same contract as your stay. We confirm before billing.</p>
    </Modal>
  );
}

/* -------------------------- 11 · history drawer -------------------------- */

export function HistorySheet({ item, open, onClose, onRate }: { item: ServiceHistoryItem | null; open: boolean; onClose: () => void; onRate: () => void }) {
  if (!item) return null;
  return (
    <Sheet open={open} onClose={onClose} title={item.service} subtitle={`Delivered ${fmtDate(item.deliveredAt)} · ${item.receiptId}`} width="sm"
      footer={<><button type="button" className="wm-btn wm-btn--ghost" onClick={onClose}>Close</button><button type="button" className="wm-btn wm-btn--outline" onClick={onRate}>Rate service</button><Link href="/finance/statements" className="wm-btn wm-btn--primary" onClick={onClose}>Statements</Link></>}>
      <dl className="wm-s4-dl mb-3">
        <div><dt>Cost</dt><dd className="wm-num">{kes(item.costKes)}</dd></div>
        <div><dt>Paid by</dt><dd>{item.coveredBy === "self" ? "You" : contractByType(item.coveredBy)?.label}</dd></div>
        <div><dt>Receipt</dt><dd className="wm-num">{item.receiptId}</dd></div>
        <div><dt>Your rating</dt><dd className="wm-stars">{item.rating ? Array.from({ length: 5 }).map((_, i) => <i key={i} className={`bi ${i < item.rating! ? "bi-star-fill" : "bi-star"}`} aria-hidden="true" />) : "Not rated yet"}</dd></div>
      </dl>
      <p className="text-secondary mb-0" style={{ fontSize: "var(--fs-sm)" }}>Receipts are downloadable from the Finance dashboard. Ratings help us drop agents and employers who underperform.</p>
    </Sheet>
  );
}

/* ----------------------------- 12 · rating modal ------------------------- */

export function RateModal({ item, open, onClose, actions }: { item: ServiceHistoryItem | null; open: boolean; onClose: () => void; actions: Actions }) {
  const toast = useToast();
  const [rating, setRating] = useState<1 | 2 | 3 | 4 | 5>(5);
  const [note, setNote] = useState("");
  if (!item) return null;
  return (
    <Modal open={open} onClose={onClose} title="Rate this service" subtitle={`${item.service} · ${fmtDate(item.deliveredAt)}`}
      footer={<><button type="button" className="wm-btn wm-btn--ghost" onClick={onClose}>Cancel</button><button type="button" className="wm-btn wm-btn--primary" disabled={actions.rate.isPending}
        onClick={() => actions.rate.mutate({ historyId: item.id, rating, note }, { onSuccess: (r) => { toast.push({ variant: "sim", title: `Rating saved — SIMULATED (${r.ref})`, body: r.note }); onClose(); } })}>Save rating</button></>}>
      <fieldset>
        <legend className="form-label fw-semibold">How was it?</legend>
        <div className="d-flex gap-2" role="radiogroup" aria-label="Rating">
          {([1, 2, 3, 4, 5] as const).map((n) => (
            <label key={n} className={`wm-s4-star${rating >= n ? " is-on" : ""}`}>
              <input type="radio" className="visually-hidden" name="rate" value={n} checked={rating === n} onChange={() => setRating(n)} />
              <i className="bi bi-star-fill" aria-hidden="true" /><span className="visually-hidden">{n} of 5</span>
            </label>
          ))}
          <span className="wm-num align-self-center ms-2">{rating}/5</span>
        </div>
      </fieldset>
      <label htmlFor="rate-note" className="form-label fw-semibold mt-3">Anything to add? (optional)</label>
      <textarea id="rate-note" rows={3} className="form-control" value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. The driver was early and helped with my bags" />
    </Modal>
  );
}

/* ---------------------------- 13 · FAQ modal ----------------------------- */

export function FaqModal({ faq, open, onClose }: { faq: ServicesData["faq"]; open: boolean; onClose: () => void }) {
  return (
    <Modal open={open} onClose={onClose} title="Services FAQ" subtitle="The questions workers ask most before requesting"
      footer={<><button type="button" className="wm-btn wm-btn--ghost" onClick={onClose}>Close</button><Link href="/app/support" className="wm-btn wm-btn--primary" onClick={onClose}>Contact support</Link></>}>
      <div className="wm-accordion">
        {faq.map((f, i) => (
          <details key={f.q} className="wm-acc" open={i === 0}>
            <summary><span className="wm-acc__title">{f.q}</span><i className="bi bi-chevron-down wm-acc__chev" aria-hidden="true" /></summary>
            <div className="wm-acc__body"><p className="mb-0 text-secondary">{f.a}</p></div>
          </details>
        ))}
      </div>
    </Modal>
  );
}

/* -------------------------- 14 · coverage modal -------------------------- */

export function CoverageModal({ service, open, onClose }: { service: WorkerService | null; open: boolean; onClose: () => void }) {
  if (!service) return null;
  return (
    <Modal open={open} onClose={onClose} title={`Who covers ${service.name}?`} subtitle={`${kes(service.priceKes)} ${service.unit}`}
      footer={<><button type="button" className="wm-btn wm-btn--ghost" onClick={onClose}>Close</button><Link href="/app/contracts" className="wm-btn wm-btn--primary" onClick={onClose}>Open contracts</Link></>}>
      <ul className="list-unstyled d-flex flex-column gap-2 mb-3">
        {service.coveredBy.map((c) => {
          const info = contractByType(c);
          return (
            <li key={c} className="wm-s4-covrow">
              <ContractChip type={c} label={info?.label ?? c} />
              <span className="text-secondary ms-auto" style={{ fontSize: "var(--fs-sm)" }}>{info?.ratePct ? `${info.ratePct}% interest` : info?.feesKes ? `${kes(info.feesKes)} fee` : "No interest"}</span>
            </li>
          );
        })}
        {service.coveredBy.length === 0 ? <li className="text-secondary">No contract covers this service — it is paid from your wallet.</li> : null}
      </ul>
      <div className="wm-s4-note"><i className="bi bi-shield-check me-2" aria-hidden="true" />Whatever a contract covers is financed and repaid from salary — never billed upfront.</div>
    </Modal>
  );
}

/* ------------------------- 15 · agent contact modal --------------------- */

export function AgentModal({ req, open, onClose }: { req: ServiceRequest | null; open: boolean; onClose: () => void }) {
  if (!req) return null;
  return (
    <Modal open={open} onClose={onClose} title="Your service agent" subtitle={`${req.service} · ${req.id}`}
      footer={<><button type="button" className="wm-btn wm-btn--ghost" onClick={onClose}>Close</button><Link href="/app/communications" className="wm-btn wm-btn--primary" onClick={onClose}>Message in app</Link></>}>
      <div className="d-flex align-items-center gap-3 mb-3">
        <span className="wm-avatar wm-avatar--primary" aria-hidden="true">{req.agent.name.split(" ").map((w) => w[0]).slice(0, 2).join("")}</span>
        <div><div className="fw-semibold">{req.agent.name}</div><div className="text-secondary" style={{ fontSize: "var(--fs-sm)" }}>{req.agent.role}</div></div>
      </div>
      <dl className="wm-s4-dl mb-0">
        <div><dt>Phone</dt><dd className="wm-num">{req.agent.phone}</dd></div>
        <div><dt>Works</dt><dd>Mon–Fri 08:00–17:00 EAT · Sat 09:00–13:00</dd></div>
        <div><dt>SOS</dt><dd>For emergencies call 0700 112 911 at any hour</dd></div>
      </dl>
    </Modal>
  );
}

/* ------------------- 16 · bulk request (multiple services) --------------- */

export function BulkRequestDialog({ services, open, onClose, onConfirm }: { services: WorkerService[]; open: boolean; onClose: () => void; onConfirm: (slugs: string[]) => void }) {
  const [picked, setPicked] = useState<string[]>([]);
  const eligibleServices = services.filter((s) => s.state === "eligible");
  return (
    <Modal open={open} onClose={onClose} title="Request several services" subtitle="Batch the ones you are eligible for now"
      footer={<><button type="button" className="wm-btn wm-btn--ghost" onClick={onClose}>Cancel</button><button type="button" className="wm-btn wm-btn--primary" disabled={!picked.length} onClick={() => onConfirm(picked)}>Request {picked.length || ""}</button></>}>
      <ul className="list-unstyled d-flex flex-column gap-2 mb-0">
        {eligibleServices.map((s) => (
          <li key={s.slug}>
            <label className={`wm-s4-opt${picked.includes(s.slug) ? " is-on" : ""}`}>
              <input type="checkbox" className="form-check-input" checked={picked.includes(s.slug)} onChange={(e) => setPicked((p) => e.target.checked ? [...p, s.slug] : p.filter((x) => x !== s.slug))} />
              <span className="min-w-0"><span className="fw-semibold d-block">{s.name}</span><span className="text-secondary wm-num d-block" style={{ fontSize: "var(--fs-label)" }}>{kes(s.priceKes)} {s.unit}</span></span>
            </label>
          </li>
        ))}
        {eligibleServices.length === 0 ? <li className="text-secondary">Nothing is eligible to request right now.</li> : null}
      </ul>
    </Modal>
  );
}

/* ----------------------- 17 · service detail drawer ---------------------- */

export function ServiceSheet({ service, open, onClose, onRequest, onCoverage, onAgents }: { service: WorkerService | null; open: boolean; onClose: () => void; onRequest: () => void; onCoverage: () => void; onAgents: () => void }) {
  if (!service) return null;
  return (
    <Sheet open={open} onClose={onClose} title={service.name} subtitle={service.stateNote} width="md"
      footer={<><button type="button" className="wm-btn wm-btn--ghost" onClick={onClose}>Close</button><button type="button" className="wm-btn wm-btn--primary" onClick={onRequest} disabled={service.state === "not-eligible"}>{service.state === "not-eligible" ? "Not available yet" : "Request this service"}</button></>}>
      <div className="d-flex flex-wrap gap-1 mb-3">
        <span className={`wm-chip ${STATE_CHIP[service.state]}`}>{STATE_LABEL[service.state]}</span>
        <span className="wm-chip wm-num">{service.priceKes ? `${kes(service.priceKes)} ${service.unit}` : "Claim-based"}</span>
      </div>
      <p className="text-secondary">{service.blurb}</p>
      <dl className="wm-s4-dl mb-3">
        <div><dt>ETA</dt><dd>{service.eta}</dd></div>
        <div><dt>Financed as</dt><dd>{service.lineItem}</dd></div>
        <div><dt>Covered by</dt><dd>{service.coveredBy.map((c) => contractByType(c)?.label).filter(Boolean).join(", ") || "Paid from your wallet"}</dd></div>
      </dl>
      <div className="d-flex flex-wrap gap-2">
        <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={onCoverage}>Who covers it</button>
        <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={onAgents}>Talk to an agent</button>
        <Link href="/app/support" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>Support</Link>
      </div>
    </Sheet>
  );
}
