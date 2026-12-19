// src/pages/recruiter/logs/LogsDrawers.tsx — 3 deep-linkable tabbed drawers for R-6 Records & Logs
import { useMemo, useState } from "react";
import { fmtDate, relativeTime } from "../../../data/format";
import { useToast } from "../../../hooks/useToast";
import { recruiterService } from "../../../services/recruiterService";
import type {
  ActivityLogItem,
  ActivityLogKind,
  FollowUpTask,
  LogAnnotation,
  RecruiterRoute,
} from "../../../types/workmo";
import { Drawer } from "../../../components/shared/Overlays";
import { EmptyState, MoneyBadge, SimulatedBadge } from "../../../components/shared/ChipsAndBadges";

export const KIND_META: Record<
  ActivityLogKind,
  { label: string; icon: string; chip: string; dot: string }
> = {
  "recruit-added": { label: "Recruit Added", icon: "bi-person-plus-fill", chip: "wm-kind-chip--recruit-added", dot: "var(--lead-new)" },
  "status-change": { label: "Status Change", icon: "bi-arrow-repeat", chip: "wm-kind-chip--status-change", dot: "var(--brand-primary)" },
  commission: { label: "Commission", icon: "bi-cash-coin", chip: "wm-kind-chip--commission", dot: "var(--brand-accent)" },
  payout: { label: "Payout", icon: "bi-wallet2", chip: "wm-kind-chip--payout", dot: "var(--brand-secondary)" },
  comms: { label: "Comms", icon: "bi-chat-dots-fill", chip: "wm-kind-chip--comms", dot: "var(--brand-info)" },
  followup: { label: "Follow-up", icon: "bi-bell", chip: "wm-kind-chip--followup", dot: "var(--brand-purple)" },
  referral: { label: "Referral", icon: "bi-share-fill", chip: "wm-kind-chip--referral", dot: "var(--lead-onboarded)" },
  audit: { label: "Audit", icon: "bi-shield-check", chip: "wm-kind-chip--audit", dot: "var(--text-muted-soft)" },
};

const COMMS_CHANNELS = [
  { id: "all", label: "All channels" },
  { id: "whatsapp", label: "WhatsApp" },
  { id: "sms", label: "SMS" },
  { id: "call", label: "Call logs" },
  { id: "inapp", label: "In-app" },
] as const;

const FOLLOWUP_TABS = [
  { id: "all", label: "All" },
  { id: "overdue", label: "Overdue" },
  { id: "today", label: "Today" },
  { id: "upcoming", label: "Upcoming" },
  { id: "completed", label: "Completed" },
] as const;

export function LogsDrawers({
  eventId,
  events,
  annotations,
  followUps,
  activeDrawer,
  activeTab,
  onTabChange,
  onCloseEvent,
  onCloseDrawer,
  onOpenModal,
  onNavigate,
  onAnnotationsChanged,
}: {
  eventId: string;
  events: ActivityLogItem[];
  annotations: LogAnnotation[];
  followUps: FollowUpTask[];
  activeDrawer: string;
  activeTab: string;
  onTabChange: (tab: string) => void;
  onCloseEvent: () => void;
  onCloseDrawer: () => void;
  onOpenModal: (modal: string, extra?: Record<string, string>) => void;
  onNavigate: (route: RecruiterRoute, params?: Record<string, string>) => void;
  onAnnotationsChanged: () => void;
}) {
  const { pushToast } = useToast();
  const [commsChannel, setCommsChannel] = useState<string>("all");
  const [fuTab, setFuTab] = useState<string>("all");
  const [busy, setBusy] = useState(false);

  const event = useMemo(() => events.find((e) => e.id === eventId) ?? null, [events, eventId]);
  const eventTab = ["overview", "related", "notes"].includes(activeTab) ? activeTab : "overview";

  const relatedEvents = useMemo(() => {
    if (!event) return [];
    return events
      .filter(
        (e) =>
          e.id !== event.id &&
          ((event.leadId && e.leadId === event.leadId) || (event.ref && e.ref === event.ref))
      )
      .slice(0, 6);
  }, [events, event]);

  const eventAnnotations = useMemo(
    () => annotations.filter((a) => a.eventId === (event?.id ?? "") || (event?.ref && a.ref === event.ref)),
    [annotations, event]
  );

  const commsEvents = useMemo(
    () => events.filter((e) => e.kind === "comms" && (commsChannel === "all" || e.channel === commsChannel)),
    [events, commsChannel]
  );

  const followupEvents = useMemo(
    () =>
      events
        .filter((e) => e.kind === "followup")
        .map((e) => {
          const task = followUps.find((f) => f.id === e.ref);
          return { event: e, task };
        })
        .filter(({ task }) => (fuTab === "all" ? true : (task?.status ?? "upcoming") === fuTab)),
    [events, followUps, fuTab]
  );

  const markReviewed = async () => {
    if (!event) return;
    setBusy(true);
    try {
      await recruiterService.addLogAnnotation({
        eventId: event.id,
        ref: event.ref,
        type: "reviewed",
        body: `Reviewed event "${event.title}" — no follow-up required.`,
        actor: "Recruiter Portal",
      });
      onAnnotationsChanged();
      pushToast("success", "Event marked reviewed", event.title);
    } finally {
      setBusy(false);
    }
  };

  const resendComms = async (ev: ActivityLogItem) => {
    if (!ev.leadId) {
      pushToast("info", "SIMULATED resend queued", "System-level event resent to your in-app inbox.");
      return;
    }
    setBusy(true);
    try {
      const res = await recruiterService.nudgeLeadSimulated(ev.leadId, ev.channel === "sms" ? "sms" : ev.channel === "call" ? "call" : "whatsapp");
      pushToast(
        "info",
        `SIMULATED ${ev.channel === "call" ? "call log" : (ev.channel ?? "whatsapp").toUpperCase() + " resend"} queued`,
        `Ref ${res.ref} · ${ev.leadName ?? ev.leadId}`
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="page-recr-logs">
      {/* 1. Event Detail Drawer (?event=ev-cm-WM-COM-...) */}
      <Drawer
        open={Boolean(event)}
        onClose={onCloseEvent}
        wide
        title={event ? event.title : "Log event"}
        subtitle={event ? `${KIND_META[event.kind].label} · ${fmtDate(event.at, true)}` : undefined}
        headerBadge={
          event ? (
            <span className={`wm-kind-chip ${KIND_META[event.kind].chip}`}>
              <i className={`bi ${KIND_META[event.kind].icon}`} />
              {KIND_META[event.kind].label}
            </span>
          ) : undefined
        }
        footer={
          event && (
            <div className="d-flex justify-content-between align-items-center w-100 flex-wrap gap-2">
              <button
                type="button"
                className="wm-btn wm-btn-ghost wm-btn-sm"
                style={{ color: "var(--brand-danger)" }}
                disabled={busy}
                onClick={() => onOpenModal("discrepancy", { target: event.id, ref: event.ref ?? "" })}
              >
                <i className="bi bi-flag" />
                Report discrepancy
              </button>
              <div className="d-flex gap-2 flex-wrap">
                {event.leadId && (
                  <button
                    type="button"
                    className="wm-btn wm-btn-secondary wm-btn-sm"
                    onClick={() => {
                      const id = event.leadId!;
                      onCloseEvent();
                      onNavigate("/recruiter/recruits", { lead: id });
                    }}
                  >
                    <i className="bi bi-person-badge" />
                    Open in R-3
                  </button>
                )}
                <button
                  type="button"
                  className="wm-btn wm-btn-primary wm-btn-sm"
                  disabled={busy}
                  onClick={markReviewed}
                >
                  {busy && <span className="spinner-border spinner-border-sm" />}
                  <i className="bi bi-check2-circle" />
                  Mark reviewed
                </button>
              </div>
            </div>
          )
        }
      >
        {event && (
          <>
            <div className="wm-tabs mb-3" role="tablist">
              {[
                { id: "overview", label: "Overview" },
                { id: "related", label: `Related (${relatedEvents.length})` },
                { id: "notes", label: `Notes (${eventAnnotations.length})` },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={eventTab === t.id}
                  className={`wm-tab-btn ${eventTab === t.id ? "is-active" : ""}`}
                  onClick={() => onTabChange(t.id)}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {eventTab === "overview" && (
              <div className="d-flex flex-column gap-3 wm-reveal">
                <div className="wm-card p-3">
                  <div className="small fw-bold text-uppercase text-secondary mb-1">Event detail</div>
                  <p className="small mb-0" style={{ lineHeight: 1.6 }}>
                    {event.detail}
                  </p>
                </div>

                <div className="row g-2 small">
                  <div className="col-6">
                    <div className="wm-card-muted p-2 px-3 rounded-3">
                      <div className="text-secondary" style={{ fontSize: "0.7rem" }}>Timestamp (EAT)</div>
                      <div className="fw-semibold wm-tabular mt-1">{fmtDate(event.at, true)}</div>
                      <div className="text-secondary" style={{ fontSize: "0.68rem" }}>
                        {relativeTime(event.at)}
                      </div>
                    </div>
                  </div>
                  <div className="col-6">
                    <div className="wm-card-muted p-2 px-3 rounded-3">
                      <div className="text-secondary" style={{ fontSize: "0.7rem" }}>Actor / Source</div>
                      <div className="fw-semibold mt-1">{event.actor}</div>
                    </div>
                  </div>
                  {event.amountKes !== undefined && (
                    <div className="col-6">
                      <div className="wm-card-muted p-2 px-3 rounded-3">
                        <div className="text-secondary" style={{ fontSize: "0.7rem" }}>Amount</div>
                        <div className="mt-1">
                          <MoneyBadge amount={event.amountKes} tone="positive" />
                        </div>
                      </div>
                    </div>
                  )}
                  {event.channel && (
                    <div className="col-6">
                      <div className="wm-card-muted p-2 px-3 rounded-3">
                        <div className="text-secondary" style={{ fontSize: "0.7rem" }}>Channel</div>
                        <div className="fw-semibold text-capitalize mt-1">{event.channel}</div>
                      </div>
                    </div>
                  )}
                  {(event.fromStatus || event.toStatus) && (
                    <div className="col-12">
                      <div className="wm-card-muted p-2 px-3 rounded-3 d-flex align-items-center justify-content-between flex-wrap gap-2">
                        <span className="text-secondary">Transition</span>
                        <span className="fw-semibold wm-tabular">
                          {event.fromStatus ?? "—"} → {event.toStatus ?? "—"}
                        </span>
                      </div>
                    </div>
                  )}
                  <div className="col-12">
                    <div className="wm-card-muted p-2 px-3 rounded-3">
                      <div className="text-secondary" style={{ fontSize: "0.7rem" }}>Reference</div>
                      <div className="fw-semibold wm-tabular mt-1">
                        <code>{event.ref ?? "—"}</code>
                      </div>
                    </div>
                  </div>
                </div>

                {event.hmac && (
                  <div className="wm-card-muted p-3 rounded-3 small">
                    <div className="fw-bold text-uppercase text-secondary mb-1" style={{ fontSize: "0.7rem" }}>
                      HMAC chain hash
                    </div>
                    <code className="wm-tabular">{event.hmac}</code>
                  </div>
                )}
              </div>
            )}

            {eventTab === "related" && (
              <div className="d-flex flex-column gap-2 wm-reveal">
                {relatedEvents.length === 0 ? (
                  <EmptyState
                    icon="bi-link-45deg"
                    title="No related events"
                    description="This event has no other entries tied to the same recruit or reference."
                  />
                ) : (
                  relatedEvents.map((rel) => (
                    <div key={rel.id} className="wm-card-muted p-3 rounded-3 small">
                      <div className="d-flex justify-content-between align-items-start gap-2 flex-wrap">
                        <span className={`wm-kind-chip ${KIND_META[rel.kind].chip}`}>
                          <i className={`bi ${KIND_META[rel.kind].icon}`} />
                          {KIND_META[rel.kind].label}
                        </span>
                        <span className="text-secondary wm-tabular" style={{ fontSize: "0.7rem" }}>
                          {fmtDate(rel.at, true)}
                        </span>
                      </div>
                      <div className="fw-semibold mt-1">{rel.title}</div>
                      <div className="text-secondary text-truncate" style={{ fontSize: "0.74rem" }}>
                        {rel.detail}
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}

            {eventTab === "notes" && (
              <div className="d-flex flex-column gap-2 wm-reveal">
                <div className="d-flex gap-2 flex-wrap">
                  <button
                    type="button"
                    className="wm-btn wm-btn-secondary wm-btn-sm"
                    onClick={() => onOpenModal("annotate", { target: event.id, ref: event.ref ?? "" })}
                  >
                    <i className="bi bi-sticky" />
                    Add note
                  </button>
                  <button
                    type="button"
                    className="wm-btn wm-btn-ghost wm-btn-sm"
                    onClick={() => {
                      navigator.clipboard?.writeText(`${event.title}\n${event.detail}\n${event.at}`).catch(() => {});
                      pushToast("success", "Event copied", event.title);
                    }}
                  >
                    <i className="bi bi-clipboard" />
                    Copy event
                  </button>
                </div>
                {eventAnnotations.length === 0 ? (
                  <EmptyState
                    icon="bi-sticky"
                    title="No annotations yet"
                    description="Pin a note, mark this event reviewed, or raise a discrepancy for the audit trail."
                    actionLabel="Add first note"
                    onAction={() => onOpenModal("annotate", { target: event.id, ref: event.ref ?? "" })}
                  />
                ) : (
                  eventAnnotations.map((a) => (
                    <div
                      key={a.id}
                      className={`wm-card-muted p-3 rounded-3 small ${
                        a.type === "discrepancy" ? "border-danger" : a.type === "reviewed" ? "border-success" : ""
                      }`}
                    >
                      <div className="d-flex justify-content-between align-items-center gap-2 flex-wrap">
                        <span
                          className={`wm-status-pill ${
                            a.type === "discrepancy"
                              ? "wm-status-pill--warn"
                              : a.type === "reviewed"
                              ? "wm-status-pill--ok"
                              : "wm-status-pill--info"
                          }`}
                        >
                          {a.type === "note" ? "Note" : a.type === "reviewed" ? "Reviewed" : "Discrepancy"}
                        </span>
                        <span className="text-secondary wm-tabular" style={{ fontSize: "0.7rem" }}>
                          {fmtDate(a.at, true)}
                        </span>
                      </div>
                      <div className="mt-1">{a.body}</div>
                      <div className="text-secondary mt-1" style={{ fontSize: "0.68rem" }}>
                        {a.actor} · <code>{a.hmac}</code>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </>
        )}
      </Drawer>

      {/* 2. Full Comms Log Drawer (?drawer=comm-log) */}
      <Drawer
        open={activeDrawer === "comm-log"}
        onClose={onCloseDrawer}
        wide
        title="Comms Log"
        subtitle="Every simulated WhatsApp / SMS / call / in-app message to recruits (EAT)."
        headerBadge={<SimulatedBadge label="SIMULATED sends" />}
      >
        <div className="wm-mini-tabs mb-3">
          {COMMS_CHANNELS.map((c) => (
            <button
              key={c.id}
              type="button"
              className={`wm-mini-tab ${commsChannel === c.id ? "is-active" : ""}`}
              onClick={() => setCommsChannel(c.id)}
            >
              {c.label}
            </button>
          ))}
        </div>

        {commsEvents.length === 0 ? (
          <EmptyState
            icon="bi-chat-dots"
            title="No messages in this channel"
            description="Switch channel tabs or send a follow-up from R-3 Recruits to populate this log."
            actionLabel="Open R-3 Recruits"
            onAction={() => {
              onCloseDrawer();
              onNavigate("/recruiter/recruits");
            }}
          />
        ) : (
          <div className="d-flex flex-column gap-2">
            {commsEvents.map((ev) => (
              <div key={ev.id} className="wm-log-row">
                <div className="d-flex justify-content-between align-items-start gap-2 flex-wrap">
                  <div className="min-w-0">
                    <div className="fw-semibold small">{ev.leadName ?? "System"}</div>
                    <div className="text-secondary wm-tabular" style={{ fontSize: "0.7rem" }}>
                      {ev.leadId ?? "—"} · {ev.channel?.toUpperCase()} · {fmtDate(ev.at, true)}
                    </div>
                  </div>
                  <span className="wm-status-pill wm-status-pill--sim">{ev.actor.includes("SIM") ? "SIMULATED" : "Logged"}</span>
                </div>
                <div className="wm-log-row__body">{ev.detail}</div>
                <div className="d-flex gap-2 flex-wrap pt-1">
                  <button
                    type="button"
                    className="wm-btn wm-btn-ghost wm-btn-sm"
                    onClick={() => {
                      navigator.clipboard?.writeText(ev.detail).catch(() => {});
                      pushToast("success", "Message copied", ev.leadName ?? ev.ref ?? "");
                    }}
                  >
                    <i className="bi bi-clipboard" />
                    Copy
                  </button>
                  <button
                    type="button"
                    className="wm-btn wm-btn-secondary wm-btn-sm"
                    disabled={busy}
                    onClick={() => resendComms(ev)}
                  >
                    <i className="bi bi-arrow-repeat" />
                    Resend (SIM)
                  </button>
                  <button
                    type="button"
                    className="wm-btn wm-btn-ghost wm-btn-sm"
                    onClick={() => onOpenModal("annotate", { target: ev.id, ref: ev.ref ?? "" })}
                  >
                    <i className="bi bi-sticky" />
                    Note
                  </button>
                  {ev.leadId && (
                    <button
                      type="button"
                      className="wm-btn wm-btn-ghost wm-btn-sm"
                      onClick={() => {
                        const id = ev.leadId!;
                        onCloseDrawer();
                        onNavigate("/recruiter/recruits", { lead: id });
                      }}
                    >
                      <i className="bi bi-person-badge" />
                      R-3
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </Drawer>

      {/* 3. Full Follow-up Log Drawer (?drawer=followup-log) */}
      <Drawer
        open={activeDrawer === "followup-log"}
        onClose={onCloseDrawer}
        wide
        title="Follow-up Log"
        subtitle="Scheduled reminders and completed outreach for inactive, new & pending recruits."
        footer={
          <button
            type="button"
            className="wm-btn wm-btn-primary wm-btn-sm"
            onClick={() => {
              onCloseDrawer();
              onNavigate("/recruiter/recruits", { modal: "schedule-fu" });
            }}
          >
            <i className="bi bi-calendar-plus" />
            Schedule in R-3
          </button>
        }
      >
        <div className="wm-mini-tabs mb-3">
          {FOLLOWUP_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              className={`wm-mini-tab ${fuTab === t.id ? "is-active" : ""}`}
              onClick={() => setFuTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>

        {followupEvents.length === 0 ? (
          <EmptyState
            icon="bi-calendar2-check"
            title="No follow-ups in this bucket"
            description="Schedule reminders from R-3 Recruits and they will stream into this log automatically."
            actionLabel="Schedule follow-up"
            onAction={() => {
              onCloseDrawer();
              onNavigate("/recruiter/recruits", { modal: "schedule-fu" });
            }}
          />
        ) : (
          <div className="d-flex flex-column gap-2">
            {followupEvents.map(({ event: ev, task }) => (
              <div key={ev.id} className="wm-log-row">
                <div className="d-flex justify-content-between align-items-start gap-2 flex-wrap">
                  <div className="min-w-0">
                    <div className="fw-semibold small">{ev.leadName ?? ev.ref}</div>
                    <div className="text-secondary wm-tabular" style={{ fontSize: "0.7rem" }}>
                      {ev.ref} · due {fmtDate(task?.dueAt ?? ev.at, true)}
                    </div>
                  </div>
                  <span
                    className={`wm-status-pill ${
                      task?.status === "completed"
                        ? "wm-status-pill--ok"
                        : task?.status === "overdue"
                        ? "wm-status-pill--warn"
                        : "wm-status-pill--info"
                    }`}
                  >
                    {task?.status ?? "upcoming"}
                  </span>
                </div>
                <div className="wm-log-row__body">{ev.detail}</div>
                {task && task.status !== "completed" && (
                  <div className="d-flex gap-2 flex-wrap pt-1">
                    <button
                      type="button"
                      className="wm-btn wm-btn-primary wm-btn-sm"
                      disabled={busy}
                      onClick={async () => {
                        setBusy(true);
                        try {
                          const res = await recruiterService.nudgeLeadSimulated(task.leadId, task.channel);
                          await recruiterService.completeFollowUp(task.id);
                          pushToast(
                            "info",
                            `SIMULATED ${task.channel.toUpperCase()} sent & logged`,
                            `${task.leadName} · ref ${res.ref}`
                          );
                          onAnnotationsChanged();
                        } finally {
                          setBusy(false);
                        }
                      }}
                    >
                      <i className="bi bi-send" />
                      Send & complete (SIM)
                    </button>
                    <button
                      type="button"
                      className="wm-btn wm-btn-secondary wm-btn-sm"
                      onClick={() => {
                        onCloseDrawer();
                        onNavigate("/recruiter/recruits", { modal: "reschedule", fu: task.id });
                      }}
                    >
                      <i className="bi bi-calendar-week" />
                      Reschedule
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </Drawer>
    </div>
  );
}
