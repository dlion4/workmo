"use client";

import Link from "@/compat/link";
import { useEffect, useState } from "react";
import { Overlay } from "@/job-dashboard/components/ui/overlay";
import { useToast } from "@/job-dashboard/components/ui/toast";
import { chipStyle } from "@/job-dashboard/lib/format";
import {
  eventTypeLabels,
  eventTypeTone,
  stateOrder,
  type TimelineActor,
  type TimelineEvent,
  type TimelineEventType,
} from "@/job-dashboard/data/timeline";

const allTypes = Object.keys(eventTypeLabels) as TimelineEventType[];
const allActors: TimelineActor[] = ["Worker", "WORKMO", "Employer", "System"];

/* Event detail drawer — Summary · Source · Audit --------------------- */
export function EventDetailDrawer({
  event,
  open,
  onClose,
  onNote,
  onShare,
}: {
  event: TimelineEvent | null;
  open: boolean;
  onClose: () => void;
  onNote: () => void;
  onShare: () => void;
}) {
  const [tab, setTab] = useState<"summary" | "source" | "audit">("summary");

  useEffect(() => {
    if (open) setTab("summary");
  }, [open, event?.id]);

  if (!event) return null;

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title={event.title}
      subtitle={`${event.at} · ${eventTypeLabels[event.type]}`}
      eyebrow="Timeline event"
      kind="drawer"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onShare}>
            <i className="bi bi-share" aria-hidden="true" />
            Share
          </button>
          <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={onNote}>
            <i className="bi bi-journal-plus" aria-hidden="true" />
            Add note
          </button>
          <Link href={event.href} className="wm-btn wm-btn--primary wm-btn--sm">
            {event.hrefLabel}
            <i className="bi bi-arrow-right" aria-hidden="true" />
          </Link>
        </>
      }
    >
      <div className="d-flex flex-wrap align-items-center gap-2 mb-3">
        <span className="wm-chip" style={chipStyle(eventTypeTone[event.type])}>
          {eventTypeLabels[event.type]}
        </span>
        <span className="wm-chip wm-chip--neutral">{event.actor}</span>
        {event.applicationRef ? (
          <span className="wm-num" style={{ fontWeight: 600, fontSize: "0.75rem" }}>
            {event.applicationRef}
          </span>
        ) : null}
        <span className="wm-muted ms-auto wm-num" style={{ fontSize: "0.75rem" }}>
          {event.at}
        </span>
      </div>

      <div className="d-flex flex-wrap gap-1 mb-3" role="tablist" aria-label="Event tabs">
        {[
          { key: "summary" as const, label: "Summary", icon: "bi-file-text" },
          { key: "source" as const, label: "Source", icon: "bi-link-45deg" },
          { key: "audit" as const, label: "Audit", icon: "bi-clock-history" },
        ].map((item) => (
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

      {tab === "summary" ? (
        <div className="d-flex flex-column gap-3">
          <div className="wm-card p-3" style={{ background: "var(--surface-2)" }}>
            <div className="wm-label mb-1">What happened</div>
            <p className="mb-0" style={{ fontSize: "0.8125rem", color: "var(--text-secondary)" }}>
              {event.detail}
            </p>
          </div>
          <div className="row g-2">
            {[
              { label: "Timestamp", value: event.at },
              { label: "Actor", value: event.actor },
              { label: "Type", value: eventTypeLabels[event.type] },
              { label: "Reference", value: event.applicationRef ?? "Not application-scoped" },
            ].map((item) => (
              <div className="col-12 col-sm-6" key={item.label}>
                <div className="wm-label">{item.label}</div>
                <div className="wm-num" style={{ fontSize: "0.8125rem" }}>
                  {item.value}
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {tab === "source" ? (
        <div className="d-flex flex-column gap-3">
          <div className="d-flex flex-wrap align-items-center gap-2 p-3" style={{ border: "1px solid var(--border-subtle)", borderRadius: 12 }}>
            <i className="bi bi-link-45deg" aria-hidden="true" style={{ color: "var(--brand-primary)" }} />
            <div className="flex-grow-1">
              <div style={{ fontWeight: 600, fontSize: "0.8125rem" }}>{event.hrefLabel}</div>
              <div className="wm-num wm-muted" style={{ fontSize: "0.6875rem" }}>
                {event.href}
              </div>
            </div>
            <Link href={event.href} className="wm-btn wm-btn--outline wm-btn--sm">
              Open
            </Link>
          </div>
          <p className="mb-0 wm-muted" style={{ fontSize: "0.75rem" }}>
            Deep links always resolve inside WORKMO. Anything the page needs is already loaded when you arrive.
          </p>
          <Link href="/app/documents" className="wm-btn wm-btn--ghost wm-btn--sm align-self-start px-0">
            Related documents
            <i className="bi bi-arrow-right" aria-hidden="true" />
          </Link>
        </div>
      ) : null}

      {tab === "audit" ? (
        <div className="d-flex flex-column gap-2">
          {[
            { what: "Entry written", who: event.actor, at: event.at },
            { what: "Timestamp locked in EAT", who: "System", at: event.at },
            { what: "Appended to the append-only ledger", who: "System", at: event.at },
          ].map((entry, index) => (
            <div key={index} className="d-flex align-items-start gap-2 p-2 px-3" style={{ border: "1px solid var(--border-subtle)", borderRadius: 10 }}>
              <i className="bi bi-shield-check" aria-hidden="true" style={{ color: "var(--brand-primary)" }} />
              <div>
                <div style={{ fontWeight: 600, fontSize: "0.8125rem" }}>{entry.what}</div>
                <div className="wm-muted" style={{ fontSize: "0.6875rem" }}>
                  {entry.who} · {entry.at}
                </div>
              </div>
            </div>
          ))}
          <p className="mb-0 wm-muted" style={{ fontSize: "0.75rem" }}>
            Entries are never edited. Corrections are added as new entries with the actor recorded.
          </p>
        </div>
      ) : null}
    </Overlay>
  );
}

/* Filter drawer ------------------------------------------------------ */
export function TimelineFilterDrawer({
  open,
  onClose,
  types,
  application,
  actor,
  pendingOnly,
  applications,
  onChange,
  onReset,
  resultCount,
}: {
  open: boolean;
  onClose: () => void;
  types: TimelineEventType[];
  application: string;
  actor: string;
  pendingOnly: boolean;
  applications: string[];
  onChange: (values: { types: TimelineEventType[]; application: string; actor: string; pendingOnly: boolean }) => void;
  onReset: () => void;
  resultCount: number;
}) {
  const [draftTypes, setDraftTypes] = useState<TimelineEventType[]>(types);
  const [draftApplication, setDraftApplication] = useState(application);
  const [draftActor, setDraftActor] = useState(actor);
  const [draftPending, setDraftPending] = useState(pendingOnly);

  useEffect(() => {
    if (open) {
      setDraftTypes(types);
      setDraftApplication(application);
      setDraftActor(actor);
      setDraftPending(pendingOnly);
    }
  }, [open, types, application, actor, pendingOnly]);

  const toggleType = (type: TimelineEventType) =>
    setDraftTypes((current) => (current.includes(type) ? current.filter((item) => item !== type) : [...current, type]));

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Filter the timeline"
      subtitle="Type, application, actor and pending-only view."
      eyebrow="Timeline filters"
      kind="drawer"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onReset}>
            Reset
          </button>
          <button
            type="button"
            className="wm-btn wm-btn--primary wm-btn--sm"
            onClick={() => {
              onChange({ types: draftTypes, application: draftApplication, actor: draftActor, pendingOnly: draftPending });
              onClose();
            }}
          >
            Show {resultCount} entries
          </button>
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        <div>
          <span className="wm-label">Event type</span>
          <div className="d-flex flex-wrap gap-2 mt-1">
            {allTypes.map((type) => (
              <button
                key={type}
                type="button"
                className="wm-btn wm-btn--sm"
                style={
                  draftTypes.includes(type)
                    ? { background: `var(${eventTypeTone[type]})`, color: "var(--text-on-primary)", borderColor: "transparent" }
                    : undefined
                }
                onClick={() => toggleType(type)}
                aria-pressed={draftTypes.includes(type)}
              >
                {eventTypeLabels[type]}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="wm-label" htmlFor="tl-application">
            Application
          </label>
          <select id="tl-application" className="form-select mt-1" value={draftApplication} onChange={(event) => setDraftApplication(event.target.value)}>
            <option value="all">All applications</option>
            {applications.map((ref) => (
              <option key={ref} value={ref}>
                {ref}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="wm-label" htmlFor="tl-actor">
            Actor
          </label>
          <select id="tl-actor" className="form-select mt-1" value={draftActor} onChange={(event) => setDraftActor(event.target.value)}>
            <option value="all">Everyone</option>
            {allActors.map((actorOption) => (
              <option key={actorOption} value={actorOption}>
                {actorOption}
              </option>
            ))}
          </select>
        </div>
        <label className="d-flex align-items-center gap-2" style={{ fontSize: "0.875rem" }}>
          <input type="checkbox" checked={draftPending} onChange={(event) => setDraftPending(event.target.checked)} />
          Show only entries with pending follow-up
        </label>
      </div>
    </Overlay>
  );
}

/* Date range --------------------------------------------------------- */
export function DateRangeModal({
  open,
  onClose,
  range,
  onApply,
}: {
  open: boolean;
  onClose: () => void;
  range: string;
  onApply: (range: string) => void;
}) {
  const [selected, setSelected] = useState(range);
  const [from, setFrom] = useState("2024-12-01");
  const [to, setTo] = useState("2025-02-02");

  useEffect(() => {
    if (open) setSelected(range);
  }, [open, range]);

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Date range"
      subtitle="Filter the timeline to a period."
      eyebrow="Timeline filter"
      size="sm"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="wm-btn wm-btn--primary wm-btn--sm"
            onClick={() => {
              onApply(selected === "Custom" ? `${from} → ${to}` : selected);
              onClose();
            }}
          >
            Apply range
          </button>
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        <div className="d-flex flex-wrap gap-2">
          {["Last 7 days", "Last 30 days", "Last 90 days", "Year to date", "All time", "Custom"].map((option) => (
            <button
              key={option}
              type="button"
              className={`wm-btn wm-btn--sm ${selected === option ? "wm-btn--primary" : "wm-btn--outline"}`}
              onClick={() => setSelected(option)}
              aria-pressed={selected === option}
            >
              {option}
            </button>
          ))}
        </div>
        {selected === "Custom" ? (
          <div className="row g-2">
            <div className="col-6">
              <label className="wm-label" htmlFor="tl-from">
                From
              </label>
              <input id="tl-from" type="date" className="form-control mt-1" value={from} onChange={(event) => setFrom(event.target.value)} />
            </div>
            <div className="col-6">
              <label className="wm-label" htmlFor="tl-to">
                To
              </label>
              <input id="tl-to" type="date" className="form-control mt-1" value={to} onChange={(event) => setTo(event.target.value)} />
            </div>
          </div>
        ) : null}
        <p className="mb-0 wm-muted" style={{ fontSize: "0.75rem" }}>
          All timestamps are East Africa Time (UTC+3).
        </p>
      </div>
    </Overlay>
  );
}

/* Search -------------------------------------------------------------- */
export function TimelineSearchModal({
  open,
  onClose,
  onApply,
}: {
  open: boolean;
  onClose: () => void;
  onApply: (query: string, type: TimelineEventType | "all") => void;
}) {
  const [query, setQuery] = useState("");
  const [type, setType] = useState<TimelineEventType | "all">("all");

  useEffect(() => {
    if (open) {
      setQuery("");
      setType("all");
    }
  }, [open]);

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Search the timeline"
      subtitle="Find an entry by text, reference or event type."
      eyebrow="Search"
      size="sm"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="wm-btn wm-btn--primary wm-btn--sm"
            disabled={query.trim().length < 2 && type === "all"}
            onClick={() => {
              onApply(query.trim(), type);
              onClose();
            }}
          >
            Search
          </button>
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        <div>
          <label className="wm-label" htmlFor="tl-query">
            Keywords
          </label>
          <input id="tl-query" className="form-control mt-1" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="e.g. disbursement, Al Noor, WM-APP-2025" />
        </div>
        <div>
          <label className="wm-label" htmlFor="tl-type">
            Event type
          </label>
          <select id="tl-type" className="form-select mt-1" value={type} onChange={(event) => setType(event.target.value as TimelineEventType | "all")}>
            <option value="all">All types</option>
            {allTypes.map((option) => (
              <option key={option} value={option}>
                {eventTypeLabels[option]}
              </option>
            ))}
          </select>
        </div>
        <div className="d-flex flex-wrap gap-2">
          {["disbursement", "e-sign", "SOS", "instalment", "verification"].map((chip) => (
            <button key={chip} type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => setQuery(chip)}>
              + {chip}
            </button>
          ))}
        </div>
      </div>
    </Overlay>
  );
}

/* Jump to date -------------------------------------------------------- */
export function JumpToDateModal({
  open,
  onClose,
  onApply,
}: {
  open: boolean;
  onClose: () => void;
  onApply: (label: string) => void;
}) {
  const [date, setDate] = useState("2025-01-12");

  useEffect(() => {
    if (open) setDate("2025-01-12");
  }, [open]);

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Jump to a date"
      subtitle="Scroll the timeline straight to a day."
      eyebrow="Timeline navigation"
      size="sm"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="wm-btn wm-btn--primary wm-btn--sm"
            onClick={() => {
              onApply(date);
              onClose();
            }}
          >
            Jump
          </button>
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        <div>
          <label className="wm-label" htmlFor="tl-jump">
            Date
          </label>
          <input id="tl-jump" type="date" className="form-control mt-1" value={date} onChange={(event) => setDate(event.target.value)} />
        </div>
        <div className="d-flex flex-wrap gap-2">
          {[
            { label: "This month", value: "2025-02-01" },
            { label: "January 2025", value: "2025-01-01" },
            { label: "December 2024", value: "2024-12-01" },
            { label: "2024", value: "2024-01-01" },
            { label: "2023", value: "2023-01-01" },
          ].map((option) => (
            <button
              key={option.value}
              type="button"
              className="wm-btn wm-btn--outline wm-btn--sm"
              onClick={() => {
                onApply(option.label);
                onClose();
              }}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>
    </Overlay>
  );
}

/* Application state trail --------------------------------------------- */
export function ApplicationTrailDrawer({
  application,
  open,
  onClose,
}: {
  application: { id: string; ref: string; jobTitle: string; employer: string; currentState: string; trail: { state: string; at: string; actor: string; note: string }[] } | null;
  open: boolean;
  onClose: () => void;
}) {
  if (!application) return null;
  const currentIndex = stateOrder.indexOf(application.currentState as (typeof stateOrder)[number]);

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title={application.jobTitle}
      subtitle={`${application.employer} · ${application.ref}`}
      eyebrow="Application state history"
      kind="drawer"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>
            Close
          </button>
          <Link href="/app/status" className="wm-btn wm-btn--primary wm-btn--sm">
            Open status page
            <i className="bi bi-arrow-right" aria-hidden="true" />
          </Link>
        </>
      }
    >
      <div className="d-flex flex-wrap align-items-center gap-2 mb-3">
        <span className="wm-chip" style={chipStyle("--app-" + (application.currentState === "secured" ? "secured" : application.currentState))}>
          {application.currentState}
        </span>
        <span className="wm-chip wm-chip--neutral">{application.trail.length} state changes</span>
      </div>

      <div className="d-flex flex-column gap-3">
        {application.trail.map((step, index) => (
          <div key={`${step.state}-${index}`} className="d-flex align-items-start gap-2">
            <div className="d-flex flex-column align-items-center" style={{ width: 22, flex: "0 0 auto" }}>
              <span
                className="d-grid"
                style={{
                  width: 22,
                  height: 22,
                  borderRadius: 999,
                  placeItems: "center",
                  background: index <= currentIndex ? "var(--brand-primary)" : "var(--surface-3)",
                  color: index <= currentIndex ? "var(--text-on-primary)" : "var(--text-tertiary)",
                  fontSize: "0.625rem",
                }}
              >
                <i className="bi bi-check-lg" aria-hidden="true" />
              </span>
              {index < application.trail.length - 1 ? (
                <span style={{ width: 2, flex: "1 1 auto", background: "var(--surface-3)", minHeight: 22 }} />
              ) : null}
            </div>
            <div className="flex-grow-1">
              <div className="d-flex flex-wrap align-items-center gap-2">
                <span style={{ fontWeight: 600, fontSize: "0.875rem", textTransform: "capitalize" }}>{step.state.replace("-", " ")}</span>
                <span className="wm-chip wm-chip--neutral">{step.actor}</span>
                <span className="wm-muted wm-num ms-auto" style={{ fontSize: "0.6875rem" }}>
                  {step.at}
                </span>
              </div>
              <div className="wm-muted" style={{ fontSize: "0.75rem" }}>
                {step.note}
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="wm-card p-3 mt-3" style={{ background: "var(--surface-2)" }}>
        <div className="wm-label mb-1">State machine</div>
        <div className="d-flex flex-wrap gap-1">
          {stateOrder.map((state, index) => (
            <span
              key={state}
              className="wm-chip"
              style={{
                ...chipStyle(index <= currentIndex ? "--brand-primary" : "--app-saved"),
                opacity: index <= currentIndex ? 1 : 0.55,
              }}
            >
              {state}
            </span>
          ))}
        </div>
      </div>
    </Overlay>
  );
}
