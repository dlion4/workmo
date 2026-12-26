"use client";

import Link from "@/compat/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { CountUp } from "@/job-dashboard/components/ui/count-up";
import { useToast } from "@/job-dashboard/components/ui/toast";
import {
  ApplicationTrailDrawer,
  DateRangeModal,
  EventDetailDrawer,
  JumpToDateModal,
  TimelineFilterDrawer,
  TimelineSearchModal,
} from "@/job-dashboard/components/timeline/timeline-overlays";
import {
  AddNoteModal,
  AuditNoteModal,
  BulkActionsModal,
  CommsAboutEventModal,
  CompleteTaskWizard,
  PendingItemModal,
  SetReminderModal,
  ShareTimelineModal,
  SubscribeModal,
  TimelineExportModal,
  UpcomingDateModal,
} from "@/job-dashboard/components/timeline/timeline-actions";
import { chipStyle, kes } from "@/job-dashboard/lib/format";
import {
  eventTypeLabels,
  eventTypeTone,
  type ApplicationHistory,
  type DocumentEvent,
  type FinanceEvent,
  type PendingItem,
  type TimelineEvent,
  type TimelineEventType,
  type UpcomingDate,
} from "@/job-dashboard/data/timeline";

const DATA_NOW = new Date("2025-02-02T19:30:00Z");

function parseEventDate(at: string): Date | null {
  const cleaned = at.split("·")[0]?.trim() ?? "";
  const parsed = new Date(`${cleaned} 12:00:00Z`);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function SkeletonTimeline() {
  return (
    <div className="d-flex flex-column gap-3" aria-hidden="true">
      {[0, 1, 2, 3].map((index) => (
        <div key={index} className="d-flex align-items-start gap-3">
          <span style={{ width: 22, height: 22, borderRadius: 999, background: "var(--surface-3)" }} />
          <div className="flex-grow-1">
            <div style={{ height: 12, width: "42%", background: "var(--surface-3)", borderRadius: 6 }} />
            <div style={{ height: 10, width: "76%", background: "var(--surface-2)", borderRadius: 6, marginTop: 8 }} />
          </div>
        </div>
      ))}
    </div>
  );
}

export function TimelinePage({
  initialEvents,
  source,
  syncedAt,
  initialPending,
  initialUpcoming,
  applications,
  financeEvents,
  documentEvents,
}: {
  initialEvents: TimelineEvent[];
  source: "database" | "mock";
  syncedAt: string;
  initialPending: PendingItem[];
  initialUpcoming: UpcomingDate[];
  applications: ApplicationHistory[];
  financeEvents: FinanceEvent[];
  documentEvents: DocumentEvent[];
}) {
  const toast = useToast();
  const [events, setEvents] = useState<TimelineEvent[]>(initialEvents);
  const [pending, setPending] = useState<PendingItem[]>(initialPending);
  const [upcoming] = useState<UpcomingDate[]>(initialUpcoming);
  const [loading, setLoading] = useState(true);

  const [typeFilters, setTypeFilters] = useState<TimelineEventType[]>([]);
  const [applicationFilter, setApplicationFilter] = useState("all");
  const [actorFilter, setActorFilter] = useState("all");
  const [range, setRange] = useState("All time");
  const [pendingOnly, setPendingOnly] = useState(false);
  const [query, setQuery] = useState("");
  const [jumpTo, setJumpTo] = useState<string | null>(null);
  const [limit, setLimit] = useState(14);

  const [eventDrawer, setEventDrawer] = useState<TimelineEvent | null>(null);
  const [filterOpen, setFilterOpen] = useState(false);
  const [rangeOpen, setRangeOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [jumpOpen, setJumpOpen] = useState(false);
  const [trailApp, setTrailApp] = useState<ApplicationHistory | null>(null);
  const [pendingModal, setPendingModal] = useState<PendingItem | null>(null);
  const [completeItem, setCompleteItem] = useState<PendingItem | null>(null);
  const [upcomingModal, setUpcomingModal] = useState<UpcomingDate | null>(null);
  const [reminderTitle, setReminderTitle] = useState<string | null>(null);
  const [exportOpen, setExportOpen] = useState(false);
  const [auditOpen, setAuditOpen] = useState(false);
  const [noteOpen, setNoteOpen] = useState(false);
  const [subscribeOpen, setSubscribeOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [commsEvent, setCommsEvent] = useState<TimelineEvent | null>(null);

  const railRef = useRef<HTMLDivElement>(null);
  const [drawn, setDrawn] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setLoading(false), 420);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const node = railRef.current;
    if (!node) return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setDrawn(true);
            observer.disconnect();
          }
        });
      },
      { threshold: 0.15 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const openRefs = useMemo(
    () => new Set(applications.filter((app) => app.currentState !== "completed" && app.currentState !== "rejected").map((app) => app.ref)),
    [applications],
  );

  const rangeCutoff = useMemo(() => {
    if (range === "Last 7 days") return new Date(DATA_NOW.getTime() - 7 * 864e5);
    if (range === "Last 30 days") return new Date(DATA_NOW.getTime() - 30 * 864e5);
    if (range === "Last 90 days") return new Date(DATA_NOW.getTime() - 90 * 864e5);
    if (range === "Year to date") return new Date("2025-01-01T00:00:00Z");
    return null;
  }, [range]);

  const filteredEvents = useMemo(() => {
    const value = query.trim().toLowerCase();
    return events.filter((event) => {
      const matchesType = typeFilters.length === 0 || typeFilters.includes(event.type);
      const matchesApplication = applicationFilter === "all" || event.applicationRef === applicationFilter;
      const matchesActor = actorFilter === "all" || event.actor === actorFilter;
      const matchesPending = !pendingOnly || (event.applicationRef ? openRefs.has(event.applicationRef) : false);
      const matchesQuery =
        !value ||
        event.title.toLowerCase().includes(value) ||
        event.detail.toLowerCase().includes(value) ||
        (event.applicationRef ?? "").toLowerCase().includes(value);
      const eventDate = parseEventDate(event.at);
      const matchesRange = !rangeCutoff || (eventDate ? eventDate >= rangeCutoff : true);
      return matchesType && matchesApplication && matchesActor && matchesPending && matchesQuery && matchesRange;
    });
  }, [events, typeFilters, applicationFilter, actorFilter, pendingOnly, query, rangeCutoff, openRefs]);

  const visibleEvents = filteredEvents.slice(0, limit);
  const openPending = pending.filter((item) => !item.note.startsWith("Completed"));
  const overdueCount = openPending.filter((item) => item.status === "overdue").length;
  const dueSoonCount = openPending.filter((item) => item.status === "due-soon").length;

  const applicationsList = useMemo(
    () => Array.from(new Set(events.map((event) => event.applicationRef).filter(Boolean) as string[])),
    [events],
  );

  const completeTask = async (item: PendingItem, note: string) => {
    setPending((current) =>
      current.map((row) => (row.id === item.id ? { ...row, note: `Completed just now · EAT`, status: "scheduled" as const } : row)),
    );
    setEvents((current) => [
      {
        id: `tl-done-${Date.now()}`,
        at: "just now · EAT",
        type: item.type,
        title: `Activity completed — ${item.activity}`,
        detail: note || "Marked complete from the pending list.",
        actor: "Worker",
        href: item.href,
        hrefLabel: item.ctaLabel,
      },
      ...current,
    ]);
    try {
      await fetch("/api/timeline/pending", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: item.id, note }),
      });
    } catch {
      // the completion is already reflected in the UI
    }
  };

  return (
    <div className="page-app-timeline">
      {/* S1 — HEADER + FILTER ------------------------------------------- */}
      <section className="wm-section wm-reveal wm-timeline-hero" aria-labelledby="timeline-heading">
        <div className="d-flex flex-wrap justify-content-between align-items-start gap-3">
          <div style={{ maxWidth: 620 }}>
            <div className="wm-label mb-1">J-11 · Timeline &amp; logs</div>
            <h1 id="timeline-heading" style={{ fontSize: "clamp(1.6rem, 3vw, 2.25rem)", margin: 0 }}>
              Every activity. Every due date. One story.
            </h1>
            <p className="mb-2 mt-2" style={{ color: "var(--text-secondary)", maxWidth: "58ch" }}>
              Applications, documents, money, comms and SOS — in one append-only timeline.
            </p>
            <div className="d-flex flex-wrap align-items-center gap-2">
              <span className="wm-chip wm-chip--dot" style={chipStyle("--brand-primary")}>
                <i className="bi bi-clock-history" aria-hidden="true" />
                {source === "database" ? "Live log" : "Cached log"} · synced {syncedAt}
              </span>
              <span className="wm-chip wm-chip--neutral">{events.length} entries</span>
              <span className="wm-chip wm-chip--neutral">{openPending.length} pending</span>
            </div>
          </div>
          <div className="d-flex flex-wrap gap-2">
            <button type="button" className="wm-btn wm-btn--primary" onClick={() => setNoteOpen(true)}>
              <i className="bi bi-journal-plus" aria-hidden="true" />
              Add note
            </button>
            <button type="button" className="wm-btn wm-btn--outline" onClick={() => setSearchOpen(true)}>
              <i className="bi bi-search" aria-hidden="true" />
              Search
            </button>
            <button type="button" className="wm-btn wm-btn--outline" onClick={() => setExportOpen(true)}>
              <i className="bi bi-download" aria-hidden="true" />
              Export
            </button>
            <button type="button" className="wm-btn wm-btn--ghost" onClick={() => setSubscribeOpen(true)}>
              <i className="bi bi-bell" aria-hidden="true" />
              Subscribe
            </button>
          </div>
        </div>

        <div className="wm-filter-bar d-flex flex-wrap gap-2 mt-4">
          <div>
            <label className="visually-hidden" htmlFor="tl-type-filter">
              Event type
            </label>
            <select
              id="tl-type-filter"
              className="form-select"
              value={typeFilters.length === 1 ? typeFilters[0] : "all"}
              onChange={(event) => setTypeFilters(event.target.value === "all" ? [] : [event.target.value as TimelineEventType])}
            >
              <option value="all">All types</option>
              {Object.entries(eventTypeLabels).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="visually-hidden" htmlFor="tl-app-filter">
              Application
            </label>
            <select id="tl-app-filter" className="form-select" value={applicationFilter} onChange={(event) => setApplicationFilter(event.target.value)}>
              <option value="all">All applications</option>
              {applicationsList.map((ref) => (
                <option key={ref} value={ref}>
                  {ref}
                </option>
              ))}
            </select>
          </div>
          <button type="button" className="wm-btn wm-btn--outline wm-btn--sm align-self-center" onClick={() => setRangeOpen(true)}>
            <i className="bi bi-calendar3" aria-hidden="true" />
            {range}
          </button>
          <label className="wm-btn wm-btn--outline wm-btn--sm align-self-center" style={{ cursor: "pointer" }}>
            <input type="checkbox" className="me-1" checked={pendingOnly} onChange={(event) => setPendingOnly(event.target.checked)} />
            Pending only
          </label>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm align-self-center" onClick={() => setFilterOpen(true)}>
            <i className="bi bi-funnel" aria-hidden="true" />
            More filters
          </button>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm align-self-center" onClick={() => setJumpOpen(true)}>
            <i className="bi bi-clock" aria-hidden="true" />
            Jump to date
          </button>
        </div>

        <div className="wm-kpi-row mt-3">
          <div className="wm-kpi">
            <div className="wm-kpi-label">Timeline entries</div>
            <div className="wm-kpi-value">
              <CountUp value={events.length} />
            </div>
            <div className="wm-kpi-note">Append-only · EAT timestamps</div>
          </div>
          <div className="wm-kpi">
            <div className="wm-kpi-label">Pending activities</div>
            <div className="wm-kpi-value">
              <CountUp value={openPending.length} />
            </div>
            <div className="wm-kpi-note">{overdueCount} overdue · {dueSoonCount} due soon</div>
          </div>
          <div className="wm-kpi">
            <div className="wm-kpi-label">Upcoming dates</div>
            <div className="wm-kpi-value">
              <CountUp value={upcoming.length} />
            </div>
            <div className="wm-kpi-note">Next in {upcoming[0]?.daysAway ?? 0} days</div>
          </div>
          <div className="wm-kpi">
            <div className="wm-kpi-label">Applications tracked</div>
            <div className="wm-kpi-value">
              <CountUp value={applications.length} />
            </div>
            <div className="wm-kpi-note">{openRefs.size} still open</div>
          </div>
        </div>
      </section>

      {/* S2 — VERTICAL TIMELINE ----------------------------------------- */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="feed-heading" ref={railRef}>
        <div className="wm-section-head">
          <div>
            <h2 className="wm-section-title" id="feed-heading">
              <i className="bi bi-clock-history" aria-hidden="true" style={{ color: "var(--brand-primary)" }} />
              Activity timeline
            </h2>
            <p className="wm-section-sub">
              Showing {visibleEvents.length} of {filteredEvents.length} entries{query ? ` matching “${query}”` : ""}.
            </p>
          </div>
          <div className="d-flex flex-wrap gap-2">
            <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setShareOpen(true)}>
              <i className="bi bi-share" aria-hidden="true" />
              Share view
            </button>
            <button
              type="button"
              className="wm-btn wm-btn--ghost wm-btn--sm"
              onClick={() => {
                setTypeFilters([]);
                setApplicationFilter("all");
                setActorFilter("all");
                setRange("All time");
                setPendingOnly(false);
                setQuery("");
                setJumpTo(null);
                toast.push("Timeline filters cleared.", "info");
              }}
            >
              Reset
            </button>
          </div>
        </div>

        {jumpTo ? (
          <div className="d-flex flex-wrap align-items-center gap-2 mb-2 p-2 px-3" style={{ background: "var(--surface-2)", borderRadius: 10 }}>
            <i className="bi bi-signpost-split" aria-hidden="true" style={{ color: "var(--brand-primary)" }} />
            <span style={{ fontSize: "0.8125rem" }}>
              Jumped to <strong>{jumpTo}</strong>
            </span>
            <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm ms-auto" onClick={() => setJumpTo(null)}>
              Clear
            </button>
          </div>
        ) : null}

        {loading ? (
          <SkeletonTimeline />
        ) : visibleEvents.length === 0 ? (
          <div className="p-4 text-center" style={{ border: "1px dashed var(--border-strong)", borderRadius: 12 }}>
            <p className="mb-2">No entry matches these filters.</p>
            <button
              type="button"
              className="wm-btn wm-btn--primary wm-btn--sm"
              onClick={() => {
                setTypeFilters([]);
                setApplicationFilter("all");
                setPendingOnly(false);
                setQuery("");
                setRange("All time");
              }}
            >
              Clear filters
            </button>
          </div>
        ) : (
          <>
            <div className="wm-timeline-rail">
              {visibleEvents.map((event, index) => (
                <article key={event.id} className="wm-timeline-item" style={{ animationDelay: `${Math.min(index, 11) * 60}ms` }}>
                  <div className="wm-timeline-node" style={{ background: `var(${eventTypeTone[event.type]})` }} aria-hidden="true" />
                  <div className="wm-timeline-card wm-hover-lift">
                    <div className="d-flex flex-wrap align-items-center gap-2">
                      <span className="wm-chip" style={chipStyle(eventTypeTone[event.type])}>
                        {eventTypeLabels[event.type]}
                      </span>
                      <span className="wm-chip wm-chip--neutral">{event.actor}</span>
                      {event.applicationRef ? (
                        <span className="wm-num wm-muted" style={{ fontSize: "0.6875rem" }}>
                          {event.applicationRef}
                        </span>
                      ) : null}
                      <span className="wm-num ms-auto" style={{ fontSize: "0.6875rem", color: "var(--text-tertiary)" }}>
                        {event.at}
                      </span>
                    </div>
                    <h3 style={{ fontSize: "0.9375rem", margin: "6px 0 2px" }}>{event.title}</h3>
                    <p className="mb-2" style={{ fontSize: "0.8125rem", color: "var(--text-secondary)" }}>
                      {event.detail}
                    </p>
                    <div className="d-flex flex-wrap gap-1">
                      <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm px-1" onClick={() => setEventDrawer(event)}>
                        Details
                        <i className="bi bi-chevron-right" aria-hidden="true" />
                      </button>
                      <Link href={event.href} className="wm-btn wm-btn--outline wm-btn--sm">
                        {event.hrefLabel}
                        <i className="bi bi-arrow-right" aria-hidden="true" />
                      </Link>
                      <button
                        type="button"
                        className="wm-btn wm-btn--ghost wm-btn--sm"
                        onClick={() => {
                          setCommsEvent(event);
                          toast.push("Ask-about-event composer opened.", "info");
                        }}
                      >
                        <i className="bi bi-chat-left-text" aria-hidden="true" />
                        Ask
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>

            {filteredEvents.length > visibleEvents.length ? (
              <div className="text-center mt-3">
                <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setLimit(limit + 12)}>
                  Show more entries
                  <i className="bi bi-chevron-down" aria-hidden="true" />
                </button>
              </div>
            ) : null}
          </>
        )}
      </section>

      {/* S3 — PENDING & DUE --------------------------------------------- */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="pending-heading">
        <div className="wm-section-head">
          <div>
            <h2 className="wm-section-title" id="pending-heading">
              <i className="bi bi-list-check" aria-hidden="true" style={{ color: "var(--brand-warning)" }} />
              Pending &amp; due
            </h2>
            <p className="wm-section-sub">Sorted by due date. &ldquo;Complete now&rdquo; takes you to the page where the work lives.</p>
          </div>
          <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setBulkOpen(true)}>
            <i className="bi bi-check2-all" aria-hidden="true" />
            Bulk complete
          </button>
        </div>

        <div className="d-flex flex-wrap gap-2 mb-3">
          <span className="wm-chip" style={chipStyle("--brand-sos")}>
            {overdueCount} overdue
          </span>
          <span className="wm-chip" style={chipStyle("--brand-warning")}>
            {dueSoonCount} due soon
          </span>
          <span className="wm-chip wm-chip--neutral">{openPending.length} open</span>
        </div>

        <div className="table-responsive">
          <table className="wm-table align-middle">
            <caption className="visually-hidden">Pending activities with due dates and completion actions</caption>
            <thead>
              <tr>
                <th scope="col">Activity</th>
                <th scope="col">Type</th>
                <th scope="col">Due (EAT)</th>
                <th scope="col">Status</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {[...pending]
                .sort((a, b) => a.dueSort - b.dueSort)
                .map((item) => {
                  const done = item.note.startsWith("Completed");
                  const tone = done ? "--brand-success" : item.status === "overdue" ? "--brand-sos" : item.status === "due-soon" ? "--brand-warning" : "--brand-info";
                  return (
                    <tr key={item.id}>
                      <td data-label="Activity">
                        <div style={{ fontWeight: 600, fontSize: "0.8125rem" }}>{item.activity}</div>
                        <div className="wm-muted" style={{ fontSize: "0.6875rem" }}>
                          {item.note}
                        </div>
                      </td>
                      <td data-label="Type">
                        <span className="wm-chip" style={chipStyle(eventTypeTone[item.type])}>
                          {eventTypeLabels[item.type]}
                        </span>
                      </td>
                      <td data-label="Due (EAT)" className="wm-num" style={{ fontSize: "0.75rem" }}>
                        {item.due}
                      </td>
                      <td data-label="Status">
                        <span className="wm-chip wm-chip--dot" style={chipStyle(tone)}>
                          {done ? "completed" : item.status}
                        </span>
                      </td>
                      <td data-label="Actions">
                        <div className="d-flex flex-wrap gap-1 justify-content-end">
                          <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setPendingModal(item)}>
                            View
                          </button>
                          {!done ? (
                            <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => setCompleteItem(item)}>
                              Mark done
                            </button>
                          ) : null}
                          <Link href={item.href} className="wm-btn wm-btn--primary wm-btn--sm">
                            Complete now
                            <i className="bi bi-arrow-right" aria-hidden="true" />
                          </Link>
                        </div>
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      </section>

      {/* S4 — UPCOMING (calendar strip) ---------------------------------- */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="upcoming-heading">
        <div className="wm-section-head">
          <div>
            <h2 className="wm-section-title" id="upcoming-heading">
              <i className="bi bi-calendar3" aria-hidden="true" style={{ color: "var(--contract-local-first)" }} />
              Upcoming
            </h2>
            <p className="wm-section-sub">Medical expiry, visa renewal, repayments, training and contract dates — all future-dated.</p>
          </div>
          <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setSubscribeOpen(true)}>
            <i className="bi bi-calendar-plus" aria-hidden="true" />
            Calendar feed
          </button>
        </div>

        <div className="wm-calendar-strip">
          {upcoming.map((date) => (
            <button
              key={date.id}
              type="button"
              className="wm-calendar-card wm-hover-lift"
              onClick={() => setUpcomingModal(date)}
              aria-label={`${date.title} — ${date.date}`}
            >
              <div className="d-flex align-items-center justify-content-between gap-2">
                <span className="wm-num" style={{ fontWeight: 700, fontSize: "1.125rem" }}>
                  {date.date}
                </span>
                <span
                  className="wm-num d-grid"
                  style={{
                    placeItems: "center",
                    minWidth: 42,
                    height: 24,
                    borderRadius: 999,
                    background: date.daysAway <= 7 ? "rgba(220,38,38,0.1)" : "var(--surface-2)",
                    color: date.daysAway <= 7 ? "var(--brand-danger)" : "var(--text-secondary)",
                    fontSize: "0.6875rem",
                    fontWeight: 700,
                  }}
                >
                  {date.daysAway}d
                </span>
              </div>
              <div style={{ fontWeight: 600, fontSize: "0.8125rem", marginTop: 6 }}>{date.title}</div>
              <div className="d-flex flex-wrap align-items-center gap-1 mt-1">
                <span className="wm-chip wm-chip--neutral">{date.category}</span>
              </div>
              <div className="wm-muted" style={{ fontSize: "0.6875rem", marginTop: 4 }}>
                {date.note}
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* S5 — APPLICATION STATE HISTORY ---------------------------------- */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="apps-heading">
        <div className="wm-section-head">
          <div>
            <h2 className="wm-section-title" id="apps-heading">
              <i className="bi bi-diagram-3" aria-hidden="true" style={{ color: "var(--brand-primary)" }} />
              Application state history
            </h2>
            <p className="wm-section-sub">
              saved → contracted → applied → verifying → approved → secured → working → repaying → completed.
            </p>
          </div>
          <Link href="/app/status" className="wm-btn wm-btn--outline wm-btn--sm">
            Open status page
            <i className="bi bi-arrow-right" aria-hidden="true" />
          </Link>
        </div>

        <div className="row g-3 wm-stagger">
          {applications.map((application) => (
            <div className="col-12 col-md-6 col-xl-4" key={application.id}>
              <div className="wm-card p-3 h-100 wm-hover-lift">
                <div className="d-flex flex-wrap align-items-center gap-2">
                  <span className="wm-num" style={{ fontWeight: 600, fontSize: "0.6875rem" }}>
                    {application.ref}
                  </span>
                  <span
                    className="wm-chip wm-chip--dot ms-auto"
                    style={chipStyle(
                      application.currentState === "rejected"
                        ? "--brand-danger"
                        : application.currentState === "completed"
                          ? "--app-completed"
                          : application.currentState === "verifying"
                            ? "--brand-warning"
                            : "--brand-primary",
                    )}
                  >
                    {application.currentState}
                  </span>
                </div>
                <h3 style={{ fontSize: "0.9375rem", margin: "6px 0 2px" }}>{application.jobTitle}</h3>
                <div className="wm-muted" style={{ fontSize: "0.75rem" }}>
                  {application.employer}
                </div>
                <div className="d-flex flex-wrap gap-1 mt-2">
                  {application.trail.map((step, index) => (
                    <span
                      key={`${step.state}-${index}`}
                      className="wm-chip"
                      style={{
                        ...chipStyle(index === application.trail.length - 1 ? "--brand-primary" : "--app-saved"),
                        opacity: index === application.trail.length - 1 ? 1 : 0.6,
                      }}
                    >
                      {step.state}
                    </span>
                  ))}
                </div>
                <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mt-3 pt-2" style={{ borderTop: "1px solid var(--border-subtle)" }}>
                  <span className="wm-muted wm-num" style={{ fontSize: "0.6875rem" }}>
                    {application.trail.length} state changes
                  </span>
                  <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm px-1" onClick={() => setTrailApp(application)}>
                    View trail
                    <i className="bi bi-arrow-right" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* S6 — FINANCE EVENTS --------------------------------------------- */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="finance-heading">
        <div className="wm-section-head">
          <div>
            <h2 className="wm-section-title" id="finance-heading">
              <i className="bi bi-cash-coin" aria-hidden="true" style={{ color: "var(--brand-accent)" }} />
              Finance events
            </h2>
            <p className="wm-section-sub">Disbursements, repayments, advances and fees — mirrored from the double-entry ledger.</p>
          </div>
          <Link href="/finance/transactions" className="wm-btn wm-btn--outline wm-btn--sm">
            All transactions
            <i className="bi bi-arrow-right" aria-hidden="true" />
          </Link>
        </div>
        <div className="row g-2">
          {financeEvents.map((event) => (
            <div className="col-12 col-md-6 col-xl-4" key={event.id}>
              <div className="wm-card p-3 h-100">
                <div className="d-flex flex-wrap align-items-center gap-2">
                  <span className="wm-chip" style={chipStyle(event.amount < 0 ? "--brand-danger" : "--brand-accent")}>
                    {event.kind.replace("-", " ")}
                  </span>
                  <span className="wm-num ms-auto" style={{ fontWeight: 700, fontSize: "1.0625rem", color: event.amount < 0 ? "var(--brand-danger)" : "var(--brand-secondary)" }}>
                    {event.amount > 0 ? "+" : ""}
                    {kes(event.amount)}
                  </span>
                </div>
                <div style={{ fontWeight: 600, fontSize: "0.8125rem", marginTop: 6 }}>{event.title}</div>
                <div className="wm-muted wm-num" style={{ fontSize: "0.6875rem" }}>
                  {event.at} · {event.method}
                </div>
                <div className="d-flex flex-wrap align-items-center gap-2 mt-2">
                  <span className="wm-num" style={{ fontSize: "0.6875rem" }}>
                    {event.ref}
                  </span>
                  <Link href="/finance/transactions" className="wm-btn wm-btn--ghost wm-btn--sm px-1 ms-auto">
                    Open F-2
                    <i className="bi bi-arrow-right" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* S7 — DOCUMENT EVENTS -------------------------------------------- */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="docs-heading">
        <div className="wm-section-head">
          <div>
            <h2 className="wm-section-title" id="docs-heading">
              <i className="bi bi-folder2-open" aria-hidden="true" style={{ color: "var(--brand-purple)" }} />
              Document events
            </h2>
            <p className="wm-section-sub">Uploads, e-signatures, verifications and expiries from the vault.</p>
          </div>
          <Link href="/app/documents" className="wm-btn wm-btn--outline wm-btn--sm">
            Open document vault
            <i className="bi bi-arrow-right" aria-hidden="true" />
          </Link>
        </div>
        <div className="table-responsive">
          <table className="wm-table align-middle">
            <caption className="visually-hidden">Document events with type, reference and status</caption>
            <thead>
              <tr>
                <th scope="col">Document event</th>
                <th scope="col">Kind</th>
                <th scope="col">Type</th>
                <th scope="col">Date (EAT)</th>
                <th scope="col">Status</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {documentEvents.map((event) => (
                <tr key={event.id}>
                  <td data-label="Document event">
                    <div style={{ fontWeight: 600, fontSize: "0.8125rem" }}>{event.title}</div>
                    <div className="wm-num wm-muted" style={{ fontSize: "0.6875rem" }}>
                      {event.ref}
                    </div>
                  </td>
                  <td data-label="Kind">
                    <span
                      className="wm-chip"
                      style={chipStyle(
                        event.kind === "expired" || event.kind === "expiring" ? "--brand-warning" : event.kind === "e-sign" ? "--brand-primary" : "--brand-secondary",
                      )}
                    >
                      {event.kind}
                    </span>
                  </td>
                  <td data-label="Type">{event.docType.replace("-", " ")}</td>
                  <td data-label="Date (EAT)" className="wm-num" style={{ fontSize: "0.75rem" }}>
                    {event.at}
                  </td>
                  <td data-label="Status">
                    <span className="wm-chip wm-chip--dot" style={chipStyle(event.status === "expired" ? "--brand-danger" : event.status === "expiring" ? "--brand-warning" : "--brand-success")}>
                      {event.status}
                    </span>
                  </td>
                  <td data-label="Actions">
                    <div className="d-flex flex-wrap gap-1 justify-content-end">
                      <Link href="/app/documents" className="wm-btn wm-btn--outline wm-btn--sm">
                        Open J-7
                      </Link>
                      <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => setReminderTitle(event.title)}>
                        Remind
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* S8 — EXPORT + AUDIT --------------------------------------------- */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="export-heading">
        <div className="wm-section-head">
          <div>
            <h2 className="wm-section-title" id="export-heading">
              <i className="bi bi-file-earmark-arrow-down" aria-hidden="true" style={{ color: "var(--brand-primary)" }} />
              Export &amp; audit
            </h2>
            <p className="wm-section-sub">Take your story with you — and know exactly how it is protected.</p>
          </div>
          <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setAuditOpen(true)}>
            <i className="bi bi-shield-check" aria-hidden="true" />
            Audit note
          </button>
        </div>

        <div className="row g-3">
          <div className="col-12 col-lg-4">
            <div className="wm-card p-3 h-100">
              <i className="bi bi-filetype-csv" aria-hidden="true" style={{ color: "var(--brand-primary)", fontSize: "1.25rem" }} />
              <div style={{ fontWeight: 600, marginTop: 6 }}>CSV &amp; PDF export</div>
              <p className="mb-2 wm-muted" style={{ fontSize: "0.75rem" }}>
                Same EAT timestamps as the screen. Choose range and event types.
              </p>
              <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => setExportOpen(true)}>
                Generate export
              </button>
            </div>
          </div>
          <div className="col-12 col-lg-4">
            <div className="wm-card p-3 h-100">
              <i className="bi bi-bell" aria-hidden="true" style={{ color: "var(--brand-accent)", fontSize: "1.25rem" }} />
              <div style={{ fontWeight: 600, marginTop: 6 }}>Subscribe</div>
              <p className="mb-2 wm-muted" style={{ fontSize: "0.75rem" }}>
                Weekly digest, calendar feed or a daily SMS with what is due.
              </p>
              <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setSubscribeOpen(true)}>
                Choose delivery
              </button>
            </div>
          </div>
          <div className="col-12 col-lg-4">
            <div className="wm-card p-3 h-100">
              <i className="bi bi-lock" aria-hidden="true" style={{ color: "var(--brand-secondary)", fontSize: "1.25rem" }} />
              <div style={{ fontWeight: 600, marginTop: 6 }}>Retention</div>
              <p className="mb-2 wm-muted" style={{ fontSize: "0.75rem" }}>
                7-year retention, append-only ledger, Data Protection Act 2019.
              </p>
              <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setAuditOpen(true)}>
                Read audit note
              </button>
            </div>
          </div>
        </div>

        <div className="wm-card p-3 mt-3" style={{ background: "var(--surface-2)" }}>
          <div className="d-flex flex-wrap align-items-start gap-2">
            <i className="bi bi-info-circle" aria-hidden="true" style={{ color: "var(--brand-primary)" }} />
            <div className="flex-grow-1">
              <strong style={{ fontSize: "0.8125rem" }}>Audit note</strong>
              <p className="mb-0" style={{ fontSize: "0.8125rem", color: "var(--text-secondary)" }}>
                Every entry carries its actor — Worker, WORKMO, Employer or System — and a locked EAT timestamp. Corrections are new
                entries, never edits.
              </p>
            </div>
            <button
              type="button"
              className="wm-btn wm-btn--ghost wm-btn--sm"
              onClick={() => {
                toast.push("SIMULATED certified-copy request logged with Support.", "warn");
              }}
            >
              Request certified copy
            </button>
          </div>
        </div>
      </section>

      {/* ————— overlays ————— */}
      <EventDetailDrawer
        event={eventDrawer}
        open={Boolean(eventDrawer)}
        onClose={() => setEventDrawer(null)}
        onNote={() => {
          setEventDrawer(null);
          setNoteOpen(true);
        }}
        onShare={() => {
          setEventDrawer(null);
          setShareOpen(true);
        }}
      />

      <TimelineFilterDrawer
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        types={typeFilters}
        application={applicationFilter}
        actor={actorFilter}
        pendingOnly={pendingOnly}
        applications={applicationsList}
        onChange={(values) => {
          setTypeFilters(values.types);
          setApplicationFilter(values.application);
          setActorFilter(values.actor);
          setPendingOnly(values.pendingOnly);
        }}
        onReset={() => {
          setTypeFilters([]);
          setApplicationFilter("all");
          setActorFilter("all");
          setPendingOnly(false);
          toast.push("Timeline filters cleared.", "info");
        }}
        resultCount={filteredEvents.length}
      />

      <DateRangeModal
        open={rangeOpen}
        onClose={() => setRangeOpen(false)}
        range={range}
        onApply={(value) => {
          setRange(value);
          toast.push(`Timeline range set to ${value}.`, "info");
        }}
      />

      <TimelineSearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        onApply={(value, type) => {
          setQuery(value);
          setTypeFilters(type === "all" ? [] : [type]);
          toast.push(`Timeline filtered${value ? ` for “${value}”` : ""}.`, "info");
        }}
      />

      <JumpToDateModal
        open={jumpOpen}
        onClose={() => setJumpOpen(false)}
        onApply={(value) => {
          setJumpTo(value);
          toast.push(`Timeline scrolled to ${value}.`, "info");
        }}
      />

      <ApplicationTrailDrawer application={trailApp} open={Boolean(trailApp)} onClose={() => setTrailApp(null)} />

      <PendingItemModal
        open={Boolean(pendingModal)}
        onClose={() => setPendingModal(null)}
        item={pendingModal}
        onDone={() => {
          const item = pendingModal;
          setPendingModal(null);
          if (item) setCompleteItem(item);
        }}
      />

      <CompleteTaskWizard
        open={Boolean(completeItem)}
        onClose={() => setCompleteItem(null)}
        item={completeItem}
        onComplete={(id, note) => {
          const item = pending.find((row) => row.id === id);
          if (item) void completeTask(item, note);
        }}
      />

      <UpcomingDateModal
        open={Boolean(upcomingModal)}
        onClose={() => setUpcomingModal(null)}
        date={upcomingModal}
        onRemind={() => {
          const title = upcomingModal?.title ?? "upcoming date";
          setUpcomingModal(null);
          setReminderTitle(title);
        }}
      />

      <SetReminderModal
        open={Boolean(reminderTitle)}
        onClose={() => setReminderTitle(null)}
        title={reminderTitle ?? ""}
        onSaved={(label) => {
          setReminderTitle(null);
          toast.push(`Reminder set ${label}.`, "success");
        }}
      />

      <TimelineExportModal
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        onExported={(ref) => {
          setEvents((current) => [
            {
              id: `tl-exp-${Date.now()}`,
              at: "just now · EAT",
              type: "application",
              title: `Timeline export requested — ${ref}`,
              detail: "Export generated from the timeline page (SIMULATED file).",
              actor: "Worker",
              href: "/app/timeline",
              hrefLabel: "Open timeline",
            },
            ...current,
          ]);
        }}
      />

      <AuditNoteModal open={auditOpen} onClose={() => setAuditOpen(false)} />

      <AddNoteModal
        open={noteOpen}
        onClose={() => setNoteOpen(false)}
        onCreate={(values) => {
          setEvents((current) => [
            {
              id: `tl-note-${Date.now()}`,
              at: "just now · EAT",
              type: values.type,
              title: values.title,
              detail: values.detail,
              actor: "Worker",
              href: "/app/timeline",
              hrefLabel: "Open timeline",
            },
            ...current,
          ]);
          void fetch("/api/timeline/events", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ title: values.title, detail: values.detail, type: values.type, href: "/app/timeline" }),
          }).catch(() => undefined);
        }}
      />

      <SubscribeModal
        open={subscribeOpen}
        onClose={() => setSubscribeOpen(false)}
        onSaved={(label) => toast.push(`${label} activated.`, "success")}
      />

      <ShareTimelineModal open={shareOpen} onClose={() => setShareOpen(false)} range={range} />

      <BulkActionsModal
        open={bulkOpen}
        onClose={() => setBulkOpen(false)}
        items={openPending}
        onDone={(ids) => {
          ids.forEach((id) => {
            const item = pending.find((row) => row.id === id);
            if (item) void completeTask(item, "Completed in a bulk action.");
          });
        }}
      />

      <CommsAboutEventModal open={Boolean(commsEvent)} onClose={() => setCommsEvent(null)} event={commsEvent} />
    </div>
  );
}
