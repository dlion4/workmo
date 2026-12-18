"use client";

/* J-4 Services — 8 sections (grid, training, requests table with TanStack Table,
   pipeline, accommodation, history, FAQ + CTA) and 17 overlays. */

import { useMemo, useState } from "react";
import Link from "@/components/ui/wm-link";
import { createColumnHelper, type ColumnDef } from "@tanstack/react-table";
import type { Accommodation, PipelineStage, ServiceHistoryItem, ServiceRequest, TrainingAssignment, WorkerService } from "@/types/app";
import { DataTable } from "@/components/ui/data-table";
import { ContractChip } from "@/components/ui/badges";
import { useToast } from "@/components/providers";
import { useServiceActions, useServicesData } from "@/services/hooks";
import { contractByType } from "@/data/contracts";
import { fmtDate, fmtDateTime, kes } from "@/data/format";
import {
  AccommodationSheet, AgentModal, BulkRequestDialog, CancelRequestDialog, CoverageModal, ExtendStayModal, FaqModal,
  HistorySheet, IssueModal, PipelineSheet, RateModal, RequestSheet, RequestWizard, RescheduleModal, ServiceSheet,
  TrainingCatalogueModal, TrainingSheet,
} from "@/components/app-services/s4-overlays";

type SheetKind = "service" | "request" | "training" | "pipeline" | "accommodation" | "history" | null;
type ModalKind = "request-wizard" | "cancel" | "reschedule" | "catalogue" | "issue" | "extend" | "rate" | "faq" | "coverage" | "agent" | "bulk" | null;

const STATE_CHIP: Record<WorkerService["state"], string> = { eligible: "wm-chip--ok", "in-progress": "wm-chip--warn", done: "wm-chip--info", "not-eligible": "" };
const STATE_LABEL: Record<WorkerService["state"], string> = { eligible: "Eligible", "in-progress": "In progress", done: "Done", "not-eligible": "Later" };
const REQ_CHIP: Record<ServiceRequest["status"], string> = { requested: "wm-chip--info", scheduled: "wm-chip--ok", "in-progress": "wm-chip--warn", completed: "wm-chip--ok", cancelled: "" };
const PIPE_CHIP: Record<PipelineStage["status"], string> = { done: "wm-chip--ok", active: "wm-chip--warn", pending: "", blocked: "wm-chip--bad" };
const TABS = ["all", "eligible", "in-progress", "done"] as const;

export function ServicesPage() {
  const toast = useToast();
  const actions = useServiceActions();
  const q = useServicesData();
  const data = q.data;

  const [sheet, setSheet] = useState<SheetKind>(null);
  const [modal, setModal] = useState<ModalKind>(null);
  const [focusService, setFocusService] = useState<WorkerService | null>(null);
  const [focusRequest, setFocusRequest] = useState<ServiceRequest | null>(null);
  const [focusModule, setFocusModule] = useState<TrainingAssignment | null>(null);
  const [focusStage, setFocusStage] = useState<PipelineStage | null>(null);
  const [focusHistory, setFocusHistory] = useState<ServiceHistoryItem | null>(null);
  const [tab, setTab] = useState<(typeof TABS)[number]>("all");

  const shownServices = useMemo(() => (data?.services ?? []).filter((s) => tab === "all" || s.state === tab), [data, tab]);
  const open = (kind: SheetKind, patch?: () => void) => { patch?.(); setSheet(kind); };
  const openModal = (kind: ModalKind, patch?: () => void) => { patch?.(); setModal(kind); };
  const closeAll = () => { setSheet(null); setModal(null); };

  const col = createColumnHelper<ServiceRequest>();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const columns = useMemo<ColumnDef<ServiceRequest, any>[]>(() => [
    col.accessor("service", { header: "Service", cell: (c) => <button type="button" className="wm-linkbtn fw-semibold" onClick={() => open("request", () => setFocusRequest(c.row.original))}>{c.getValue()}</button> }),
    col.accessor("status", { header: "Status", cell: (c) => { const st = c.row.original.status; return <span className={`wm-chip ${REQ_CHIP[st]}`}>{st}</span>; } }),
    col.accessor("eta", { header: "ETA (EAT)", cell: (c) => <span className="wm-num">{fmtDate(c.getValue())}</span> }),
    col.accessor((r) => r.agent.name, { id: "agent", header: "Agent", cell: (c) => <span className="text-secondary" style={{ fontSize: "var(--fs-sm)" }}>{c.getValue()}</span> }),
    col.accessor((r) => r.agent.phone, { id: "phone", header: "Phone", enableSorting: false, cell: (c) => <a href={`tel:${c.getValue().replace(/\s/g, "")}`} className="wm-num">{c.getValue()}</a> }),
    col.accessor("costKes", { header: "Cost", meta: { align: "end" }, cell: (c) => <span className="wm-money">{c.getValue() ? kes(c.getValue()) : "—"}</span> }),
    col.accessor("coveredBy", { header: "Covered by", enableSorting: false, cell: (c) => { const v = c.getValue(); return v === "self" ? <span className="wm-chip">You</span> : <ContractChip type={v} label={contractByType(v)?.label ?? v} />; } }),
    col.display({
      id: "actions", header: "", enableSorting: false, meta: { align: "end", label: "Actions" },
      cell: (c) => {
        const r = c.row.original;
        return (
          <div className="d-flex gap-1 justify-content-end flex-wrap">
            <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => open("request", () => setFocusRequest(r))}>View</button>
            <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => openModal("agent", () => setFocusRequest(r))} aria-label={`Contact ${r.agent.name}`}><i className="bi bi-person-lines-fill" aria-hidden="true" /></button>
            <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" disabled={r.status === "completed" || r.status === "cancelled"} onClick={() => openModal("cancel", () => setFocusRequest(r))}>Cancel</button>
          </div>
        );
      },
    }),
  ], []);

  if (q.isFetched && !data) return <p className="text-secondary">Services could not load. Refresh the page.</p>;
  if (!data) {
    return (
      <div className="wm-s4" aria-busy="true" aria-label="Loading services">
        <div className="wm-skeleton mb-3" style={{ height: 110 }} />
        <div className="row row-cols-1 row-cols-md-2 row-cols-xl-4 g-3">{[0, 1, 2, 3, 4, 5, 6, 7].map((i) => <div className="col" key={i}><div className="wm-skeleton" style={{ height: 190 }} /></div>)}</div>
      </div>
    );
  }

  const activeRequests = data.requests.filter((r) => r.status !== "completed" && r.status !== "cancelled").length;
  const openPipeline = data.pipeline.filter((p) => p.status !== "done").length;

  return (
    <div className="wm-s4">
      {/* S1 — header */}
      <section className="wm-s4-head" aria-labelledby="s4-title">
        <div>
          <span className="wm-label">Jobs &amp; Services · Services</span>
          <h1 id="s4-title" className="wm-s4-head__title">Services WORKMO can run for you.</h1>
          <p className="text-secondary mb-0" style={{ maxWidth: 620 }}>
            Transport, training, housing, documents, visas, medicals, SOS and repatriation — each with a named agent, an ETA and a clear answer on who pays.
          </p>
        </div>
        <div className="wm-s4-head__acts">
          <button type="button" className="wm-btn wm-btn--outline" onClick={() => document.getElementById("s4-req-h")?.scrollIntoView({ block: "start" })}><i className="bi bi-activity" aria-hidden="true" /> {activeRequests} active</button>
          <button type="button" className="wm-btn wm-btn--outline" onClick={() => openModal("faq")}><i className="bi bi-question-circle" aria-hidden="true" /> FAQ</button>
          <button type="button" className="wm-btn wm-btn--primary" onClick={() => open("request", () => setFocusRequest(null))}><i className="bi bi-plus-lg" aria-hidden="true" /> Request a service</button>
        </div>
      </section>

      {/* S2 — service grid */}
      <section aria-labelledby="s4-grid-h">
        <div className="d-flex flex-wrap align-items-end justify-content-between gap-2 mb-3">
          <div><span className="wm-label">S2 · Service grid</span><h2 id="s4-grid-h" className="h5 mb-0 mt-1">{data.services.length} services</h2></div>
          <div className="d-flex flex-wrap gap-2">
            <div className="wm-seg" role="group" aria-label="Filter services">
              {TABS.map((t) => <button key={t} type="button" className={tab === t ? "is-active" : undefined} aria-pressed={tab === t} onClick={() => setTab(t)}>{t === "all" ? "All" : t === "eligible" ? "Eligible" : t === "in-progress" ? "In progress" : "Done"}</button>)}
            </div>
            <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => openModal("bulk")}><i className="bi bi-check2-square" aria-hidden="true" /> Request several</button>
          </div>
        </div>
        <div className="row row-cols-1 row-cols-md-2 row-cols-xl-4 g-3">
          {shownServices.map((s) => (
            <div className="col" key={s.slug}>
              <article className="wm-card wm-s4-card wm-hover-lift h-100 d-flex flex-column">
                <div className="d-flex align-items-start justify-content-between gap-2 mb-2">
                  <span className="wm-s4-card__icon" aria-hidden="true"><i className={`bi ${s.icon}`} /></span>
                  <span className={`wm-chip ${STATE_CHIP[s.state]}`}>{s.state === "in-progress" ? <><span className="wm-pulse" aria-hidden="true" /> {STATE_LABEL[s.state]}</> : STATE_LABEL[s.state]}</span>
                </div>
                <h3 className="h6 mb-1">{s.name}</h3>
                <p className="text-secondary mb-2" style={{ fontSize: "var(--fs-sm)" }}>{s.blurb}</p>
                <div className="wm-s4-card__meta mb-2">
                  <span className="wm-num">{s.priceKes ? `${kes(s.priceKes)} ${s.unit}` : "Claim-based"}</span>
                  <span className="text-secondary">· {s.eta}</span>
                </div>
                <div className="d-flex flex-wrap gap-1 mb-3">
                  {s.coveredBy.slice(0, 3).map((c) => <ContractChip key={c} type={c} label={contractByType(c)?.label ?? c} />)}
                  {s.coveredBy.length === 0 ? <span className="wm-chip">Paid by you</span> : null}
                </div>
                <div className="mt-auto d-flex gap-2">
                  <button type="button" className="wm-btn wm-btn--outline wm-btn--sm flex-fill" onClick={() => open("service", () => setFocusService(s))}>Details</button>
                  <button type="button" className="wm-btn wm-btn--primary wm-btn--sm flex-fill" disabled={s.state === "not-eligible"} onClick={() => openModal("request-wizard", () => setFocusService(s))}>
                    {s.state === "in-progress" ? "Request again" : "Request"}
                  </button>
                </div>
              </article>
            </div>
          ))}
        </div>
      </section>

      {/* S3 — training track */}
      <section className="wm-s4-panel" aria-labelledby="s4-train-h">
        <div className="d-flex flex-wrap align-items-end justify-content-between gap-2 mb-3">
          <div><span className="wm-label">S3 · Training track</span><h2 id="s4-train-h" className="h5 mb-0 mt-1">Your modules</h2></div>
          <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => openModal("catalogue")}><i className="bi bi-mortarboard" aria-hidden="true" /> Training catalogue</button>
        </div>
        <div className="row row-cols-1 row-cols-md-2 g-3">
          {data.training.map((m) => {
            const next = m.sessions.find((s) => s.attendance === "upcoming");
            return (
              <div className="col" key={m.moduleId}>
                <article className="wm-s4-module h-100">
                  <div className="d-flex align-items-start justify-content-between gap-2 mb-2">
                    <div className="d-flex gap-2 align-items-center min-w-0">
                      <span className="wm-s4-card__icon" aria-hidden="true"><i className={`bi ${m.icon}`} /></span>
                      <div className="min-w-0"><h3 className="h6 mb-0">{m.title}</h3><div className="text-secondary" style={{ fontSize: "var(--fs-sm)" }}>{m.venue}</div></div>
                    </div>
                    <span className={`wm-chip ${m.certificate === "issued" ? "wm-chip--ok" : "wm-chip--warn"}`}>{m.certificate === "issued" ? "Certificate issued" : "Certificate pending"}</span>
                  </div>
                  <div className="wm-s4-progrow">
                    <span className="progress wm-s4-prog" role="progressbar" aria-valuenow={m.progressPct} aria-valuemin={0} aria-valuemax={100} aria-label={`${m.title} progress`}><span className="progress-bar" style={{ width: `${m.progressPct}%` }} /></span>
                    <span className="wm-num">{m.progressPct}% · {m.attendedDays}/{m.days} days</span>
                  </div>
                  <div className="text-secondary mt-2" style={{ fontSize: "var(--fs-sm)" }}>
                    {next ? <>Next session <span className="wm-num">{fmtDate(next.date)}</span> · {next.topic}</> : "All sessions attended"}
                  </div>
                  <div className="d-flex flex-wrap gap-2 mt-3">
                    <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => open("training", () => setFocusModule(m))}>Sessions &amp; attendance</button>
                    <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" disabled={m.certificate !== "issued"} onClick={() => actions.certificate.mutate({ moduleId: m.moduleId, title: m.title }, { onSuccess: (r) => toast.push({ variant: "sim", title: `Certificate — SIMULATED (${r.ref})`, body: r.note }) })}>Certificate</button>
                  </div>
                </article>
              </div>
            );
          })}
        </div>
      </section>

      {/* S4 — active requests table */}
      <section aria-labelledby="s4-req-h">
        <div className="d-flex flex-wrap align-items-end justify-content-between gap-2 mb-3">
          <div><span className="wm-label">S4 · Active requests</span><h2 id="s4-req-h" className="h5 mb-0 mt-1">{activeRequests} live request{activeRequests === 1 ? "" : "s"}</h2></div>
          <span className="wm-chip wm-num">{data.requests.length} total</span>
        </div>
        <DataTable data={data.requests} columns={columns} caption="Your service requests" getRowId={(r) => r.id} initialSorting={[{ id: "eta", desc: false }]} />
      </section>

      {/* S5 — document pipeline */}
      <section className="wm-s4-panel" aria-labelledby="s4-pipe-h">
        <div className="d-flex flex-wrap align-items-end justify-content-between gap-2 mb-3">
          <div><span className="wm-label">S5 · Document pipeline</span><h2 id="s4-pipe-h" className="h5 mb-0 mt-1">{openPipeline} stage{openPipeline === 1 ? "" : "s"} still open</h2></div>
          <Link href="/app/documents" className="wm-btn wm-btn--ghost wm-btn--sm">Document vault <i className="bi bi-arrow-right" aria-hidden="true" /></Link>
        </div>
        <ol className="wm-s4-pipe">
          {data.pipeline.map((p) => (
            <li key={p.id}>
              <button type="button" className={`wm-s4-pipe__node is-${p.status}`} onClick={() => open("pipeline", () => setFocusStage(p))} aria-label={`${p.label}: ${p.status}. ${p.note}`}>
                <span className="wm-s4-pipe__dot" aria-hidden="true"><i className={`bi ${p.status === "done" ? "bi-check-lg" : p.icon}`} /></span>
                <span className="wm-s4-pipe__label">{p.label}</span>
                <span className={`wm-chip ${PIPE_CHIP[p.status]}`}>{p.status}</span>
              </button>
            </li>
          ))}
        </ol>
      </section>

      {/* S6 — accommodation */}
      <section className="wm-s4-panel" aria-labelledby="s4-acc-h">
        <div className="d-flex flex-wrap align-items-end justify-content-between gap-2 mb-3">
          <div><span className="wm-label">S6 · Training accommodation</span><h2 id="s4-acc-h" className="h5 mb-0 mt-1">{data.accommodation.name}</h2></div>
          <span className={`wm-chip ${data.accommodation.status === "staying" ? "wm-chip--ok" : "wm-chip--info"}`}>{data.accommodation.status}</span>
        </div>
        <div className="row g-3">
          <div className="col-12 col-lg-4">
            <div className="wm-s4-acc h-100">
              <div className="wm-label">Check-in → check-out</div>
              <div className="wm-num fw-semibold">{fmtDate(data.accommodation.checkIn)} → {fmtDate(data.accommodation.checkOut)}</div>
              <div className="text-secondary mt-2" style={{ fontSize: "var(--fs-sm)" }}>{data.accommodation.address}, {data.accommodation.county} County</div>
              <div className="text-secondary mt-1" style={{ fontSize: "var(--fs-sm)" }}>{data.accommodation.room} · {kes(data.accommodation.monthlyKes)}/month</div>
              <div className="d-flex flex-wrap gap-2 mt-3">
                <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => open("accommodation")}>Full details</button>
                <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => openModal("issue")}>Report issue</button>
              </div>
            </div>
          </div>
          <div className="col-12 col-lg-8">
            <div className="d-flex flex-wrap gap-1 mb-2">{data.accommodation.amenities.map((a) => <span key={a} className="wm-chip"><i className="bi bi-check2" aria-hidden="true" />{a}</span>)}</div>
            <div className="wm-s4-note">
              <i className="bi bi-person-badge me-2" aria-hidden="true" />
              House lead {data.accommodation.houseLead.name} · <a href={`tel:${data.accommodation.houseLead.phone.replace(/\s/g, "")}`} className="wm-num">{data.accommodation.houseLead.phone}</a> ·
              inspected {fmtDate(data.accommodation.inspection.at)} by {data.accommodation.inspection.by} ({data.accommodation.inspection.score}/5)
            </div>
          </div>
        </div>
      </section>

      {/* S7 — history */}
      <section aria-labelledby="s4-hist-h">
        <div className="d-flex flex-wrap align-items-end justify-content-between gap-2 mb-3">
          <div><span className="wm-label">S7 · Service history</span><h2 id="s4-hist-h" className="h5 mb-0 mt-1">{data.history.length} past services</h2></div>
          <Link href="/finance/statements" className="wm-btn wm-btn--ghost wm-btn--sm">Statements &amp; receipts <i className="bi bi-arrow-right" aria-hidden="true" /></Link>
        </div>
        <div className="row row-cols-1 row-cols-sm-2 row-cols-xl-3 g-2">
          {data.history.slice(0, 6).map((h) => (
            <div className="col" key={h.id}>
              <article className="wm-s4-hist h-100">
                <div className="d-flex justify-content-between gap-2">
                  <span className="fw-semibold">{h.service}</span>
                  <span className="wm-num text-secondary" style={{ fontSize: "var(--fs-sm)" }}>{kes(h.costKes)}</span>
                </div>
                <div className="text-secondary wm-num" style={{ fontSize: "var(--fs-label)" }}>{fmtDate(h.deliveredAt)} · {h.receiptId}</div>
                <div className="d-flex align-items-center justify-content-between gap-2 mt-2">
                  <span className="wm-stars" aria-label={h.rating ? `${h.rating} out of 5` : "not rated"}>{h.rating ? Array.from({ length: 5 }).map((_, i) => <i key={i} className={`bi ${i < h.rating! ? "bi-star-fill" : "bi-star"}`} aria-hidden="true" />) : <span className="text-secondary" style={{ fontSize: "var(--fs-label)" }}>Not rated</span>}</span>
                  <div className="d-flex gap-1">
                    <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => open("history", () => setFocusHistory(h))}>View</button>
                    <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => openModal("rate", () => setFocusHistory(h))} aria-label={`Rate ${h.service}`}><i className="bi bi-star" aria-hidden="true" /></button>
                  </div>
                </div>
              </article>
            </div>
          ))}
        </div>
      </section>

      {/* S8 — FAQ + CTA */}
      <section className="wm-s4-panel" aria-labelledby="s4-faq-h">
        <div className="d-flex flex-wrap align-items-end justify-content-between gap-2 mb-3">
          <div><span className="wm-label">S8 · FAQ</span><h2 id="s4-faq-h" className="h5 mb-0 mt-1">Before you request</h2></div>
          <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => openModal("faq")}>All questions</button>
        </div>
        <div className="wm-accordion mb-3">
          {data.faq.slice(0, 3).map((f, i) => (
            <details key={f.q} className="wm-acc" open={i === 0}>
              <summary><span className="wm-acc__title">{f.q}</span><i className="bi bi-chevron-down wm-acc__chev" aria-hidden="true" /></summary>
              <div className="wm-acc__body"><p className="mb-0 text-secondary">{f.a}</p></div>
            </details>
          ))}
        </div>
        <div className="wm-s4-cta">
          <div><span className="wm-label">Ready?</span><h3 className="h6 mb-1 mt-1">Request a service — we assign an agent today.</h3><p className="text-secondary mb-0" style={{ fontSize: "var(--fs-sm)" }}>Most requests are answered within one business day.</p></div>
          <button type="button" className="wm-btn wm-btn--accent" onClick={() => openModal("request-wizard", () => setFocusService(data.services.find((s) => s.state === "eligible") ?? data.services[0]))}>Request a service <i className="bi bi-arrow-right" aria-hidden="true" /></button>
        </div>
      </section>

      {/* ------------------------------ overlays ------------------------------ */}
      <ServiceSheet service={sheet === "service" ? focusService : null} open={sheet === "service"} onClose={() => setSheet(null)}
        onRequest={() => { setSheet(null); setModal("request-wizard"); }} onCoverage={() => { setSheet(null); setModal("coverage"); }} onAgents={() => { setSheet(null); setModal("agent"); setFocusRequest(data.requests[0] ?? null); }} />
      <RequestWizard service={focusService} open={modal === "request-wizard"} onClose={() => setModal(null)} actions={actions} />
      <RequestSheet req={sheet === "request" ? focusRequest : null} open={sheet === "request"} onClose={() => setSheet(null)}
        onCancel={() => { setSheet(null); setModal("cancel"); }} onReschedule={() => { setSheet(null); setModal("reschedule"); }} />
      <CancelRequestDialog req={focusRequest} open={modal === "cancel"} onClose={() => setModal(null)} actions={actions} />
      <RescheduleModal req={focusRequest} open={modal === "reschedule"} onClose={() => setModal(null)} actions={actions} />
      <TrainingSheet module={focusModule} open={sheet === "training"} onClose={() => setSheet(null)}
        onBook={(sessionId) => focusModule && actions.bookSession.mutate({ moduleId: focusModule.moduleId, sessionId }, { onSuccess: (r) => toast.push({ variant: "sim", title: `Seat requested — SIMULATED (${r.ref})`, body: r.note }) })}
        onCertificate={() => focusModule && actions.certificate.mutate({ moduleId: focusModule.moduleId, title: focusModule.title }, { onSuccess: (r) => toast.push({ variant: "sim", title: `Certificate — SIMULATED (${r.ref})`, body: r.note }) })} />
      <TrainingCatalogueModal open={modal === "catalogue"} onClose={() => setModal(null)} />
      <PipelineSheet stage={sheet === "pipeline" ? focusStage : null} open={sheet === "pipeline"} onClose={() => setSheet(null)} />
      <AccommodationSheet acc={data.accommodation} open={sheet === "accommodation"} onClose={() => setSheet(null)}
        onIssue={() => { setSheet(null); setModal("issue"); }} onExtend={() => { setSheet(null); setModal("extend"); }} />
      <IssueModal open={modal === "issue"} onClose={() => setModal(null)} actions={actions} />
      <ExtendStayModal acc={data.accommodation} open={modal === "extend"} onClose={() => setModal(null)} actions={actions} />
      <HistorySheet item={focusHistory} open={sheet === "history"} onClose={() => setSheet(null)} onRate={() => { setSheet(null); setModal("rate"); }} />
      <RateModal item={focusHistory} open={modal === "rate"} onClose={() => setModal(null)} actions={actions} />
      <FaqModal faq={data.faq} open={modal === "faq"} onClose={() => setModal(null)} />
      <CoverageModal service={focusService} open={modal === "coverage"} onClose={() => setModal(null)} />
      <AgentModal req={focusRequest} open={modal === "agent"} onClose={() => setModal(null)} />
      <BulkRequestDialog services={data.services} open={modal === "bulk"} onClose={() => setModal(null)}
        onConfirm={(slugs) => {
          const first = data.services.find((s) => s.slug === slugs[0]);
          setModal(null);
          if (first) { setFocusService(first); setModal("request-wizard"); }
        }} />
    </div>
  );
}

export type { Accommodation };
