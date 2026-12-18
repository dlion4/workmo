import pageStyles from "@/finance-dashboard/styles/pages/fin-communications.css-text";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate, useRouterState } from "@/finance-dashboard/router";
import { useEffect, useMemo, useRef, useState } from "react";
import { Overlay } from "@/finance-dashboard/components/Overlay";
import { useToast } from "@/finance-dashboard/components/ToastProvider";
import {
  AttachmentModal,
  BroadcastDrawer,
  ChannelBadge,
  ComposeModal,
  PreferenceModal,
  ThreadDrawer,
  channelMeta,
} from "@/finance-dashboard/components/finance/CommsFlows";
import { formatEAT, shortEAT } from "@/finance-dashboard/data/format";
import {
  ackBroadcast,
  escalateThread,
  exportCommsAudit,
  getCommsDashboard,
  markThreadRead,
  sendCommsMessage,
  setThreadArchived,
  testChannelDelivery,
  updateChannelPreference,
} from "@/finance-dashboard/services/communications";
import type {
  CommsBroadcast,
  CommsChannel,
  CommsThread,
} from "@/finance-dashboard/types/finance";

const commsQueryKey = ["finance", "communications"] as const;

type OverlayKind =
  | "compose"
  | "quick-action"
  | "broadcast"
  | "attachment"
  | "preference"
  | "thread"
  | "archive"
  | "escalate"
  | "mark-read"
  | "audit"
  | "export"
  | "channel-test"
  | "help"
  | "policy"
  | "support";

const validOverlays = new Set<OverlayKind>([
  "compose", "quick-action", "broadcast", "attachment", "preference", "thread",
  "archive", "escalate", "mark-read", "audit", "export", "channel-test", "help", "policy", "support",
]);

const broadcastKindLabel: Record<CommsBroadcast["kind"], string> = {
  "payment-due": "Payment due",
  "statement-ready": "Statement ready",
  "advance-eligible": "Advance eligible",
  "rate-change": "Rate change",
};

const threadKindLabel: Record<CommsThread["kind"], string> = {
  "finance-officer": "Finance officer",
  treasury: "Treasury",
  support: "Support",
  "repayment-reminders": "Repayment reminders",
  "advance-officer": "Advance officer",
};

const quickTone: Record<string, string> = { blue: "blue", green: "green", crimson: "sos", gold: "gold" };

function saveCsv(fileName: string, content: string) {
  const url = URL.createObjectURL(new Blob([content], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}

function useCountUp(target: number) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setValue(target);
      return;
    }
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const progress = Math.min((now - start) / 900, 1);
      setValue(Math.round(target * (1 - Math.pow(1 - progress, 3))));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target]);
  return value;
}

export function FinanceCommunicationsPage() {
  useEffect(() => {
    const style = document.createElement("style");
    style.dataset.pageStyle = "fin-communications";
    style.textContent = pageStyles;
    document.head.appendChild(style);
    return () => style.remove();
  }, []);


  const rootRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { notify } = useToast();

  const searchStr = useRouterState({ select: (state) => state.location.searchStr });
  const active = useMemo(() => {
    const params = new URLSearchParams(searchStr);
    const raw = params.get("overlay") as OverlayKind | null;
    return {
      overlay: raw && validOverlays.has(raw) ? raw : null,
      id: params.get("id") ?? undefined,
      thread: params.get("thread") ?? undefined,
    };
  }, [searchStr]);

  const openOverlay = (overlay: OverlayKind | null, id?: string) => {
    void navigate({
      to: "/finance/communications",
      search: overlay ? (id ? { overlay, id } : { overlay }) : {},
      replace: false,
    });
  };

  const [tab, setTab] = useState<"all" | "unread" | "archived">("all");
  const [kindFilter, setKindFilter] = useState<"all" | CommsBroadcast["kind"]>("all");
  const [search, setSearch] = useState("");
  const [draft, setDraft] = useState<{ threadId?: string; body?: string; channel?: CommsChannel }>({});

  const { data, isPending, isError, refetch } = useQuery({ queryKey: commsQueryKey, queryFn: getCommsDashboard });

  const refresh = () => void queryClient.invalidateQueries({ queryKey: commsQueryKey });

  const sendMutation = useMutation({
    mutationFn: sendCommsMessage,
    onSuccess: (message) => {
      refresh();
      notify(`${message.id} sent via ${channelMeta[message.channel].label} (SIMULATED).`, "success");
    },
    onError: (err) => notify(err instanceof Error ? err.message : "Message could not be sent.", "danger"),
  });

  const readMutation = useMutation({
    mutationFn: markThreadRead,
    onSuccess: (thread) => {
      refresh();
      notify(`${thread.title} marked read.`, "success");
    },
    onError: (err) => notify(err instanceof Error ? err.message : "Could not mark read.", "danger"),
  });

  const ackMutation = useMutation({
    mutationFn: ackBroadcast,
    onSuccess: (result) => {
      refresh();
      notify(`${result.title} acknowledged.`, "success");
    },
    onError: (err) => notify(err instanceof Error ? err.message : "Could not acknowledge.", "danger"),
  });

  const archiveMutation = useMutation({
    mutationFn: setThreadArchived,
    onSuccess: (thread) => {
      refresh();
      openOverlay(null);
      notify(thread.archived ? `${thread.title} archived.` : `${thread.title} unarchived.`, "success");
    },
    onError: (err) => notify(err instanceof Error ? err.message : "Archive change failed.", "danger"),
  });

  const escalateMutation = useMutation({
    mutationFn: escalateThread,
    onSuccess: (thread) => {
      refresh();
      openOverlay(null);
      notify(`${thread.title} escalated to the finance desk.`, "warning");
    },
    onError: (err) => notify(err instanceof Error ? err.message : "Escalation failed.", "danger"),
  });

  const prefMutation = useMutation({
    mutationFn: updateChannelPreference,
    onSuccess: (result) => {
      refresh();
      notify(`Preference saved for ${result.topic}.`, "success");
    },
    onError: (err) => notify(err instanceof Error ? err.message : "Could not save preference.", "danger"),
  });

  const testMutation = useMutation({
    mutationFn: testChannelDelivery,
    onSuccess: (result) => {
      refresh();
      notify(result.note, "warning");
    },
    onError: () => notify("Delivery test failed.", "danger"),
  });

  const exportMutation = useMutation({
    mutationFn: exportCommsAudit,
    onSuccess: (file) => {
      saveCsv(file.fileName, file.content);
      refresh();
      openOverlay(null);
      notify("Communications audit exported to CSV.", "success");
    },
    onError: () => notify("Audit export failed.", "danger"),
  });

  const summary = data?.summary;
  const threads = data?.threads ?? [];
  const broadcasts = data?.broadcasts ?? [];
  const attachments = data?.attachments ?? [];
  const preferences = data?.preferences ?? [];
  const audit = data?.audit ?? [];
  const quickActions = data?.quickActions ?? [];
  const loading = isPending && !data;

  const visibleThreads = useMemo(() => {
    const q = search.trim().toLowerCase();
    return threads.filter((thread) => {
      const tabOk = tab === "all" ? !thread.archived : tab === "unread" ? thread.unread > 0 && !thread.archived : Boolean(thread.archived);
      const queryOk = !q || [thread.title, thread.participant, thread.participantRole, thread.lastPreview].some((v) => v.toLowerCase().includes(q));
      return tabOk && queryOk;
    });
  }, [threads, tab, search]);

  const visibleBroadcasts = useMemo(
    () => (kindFilter === "all" ? broadcasts : broadcasts.filter((b) => b.kind === kindFilter)),
    [broadcasts, kindFilter],
  );

  const selectedThreadId = active.thread ?? visibleThreads[0]?.id;
  const selectedThread = threads.find((t) => t.id === selectedThreadId);
  const threadForDrawer = active.id ? threads.find((t) => t.id === active.id) : selectedThread;
  const broadcastForDrawer = active.id ? broadcasts.find((b) => b.id === active.id) : undefined;
  const attachmentForModal = active.id ? attachments.find((a) => a.id === active.id) : undefined;
  const preferenceForModal = active.id ? preferences.find((p) => p.id === active.id) : undefined;
  const quickActionForModal = active.id ? quickActions.find((q) => q.id === active.id) : undefined;

  const unreadTotal = threads.filter((t) => !t.archived).reduce((sum, t) => sum + t.unread, 0);

  // Hooks must run unconditionally — calling useCountUp inside JSX broke render order.
  const kpiThreads = useCountUp(summary?.openThreads ?? 0);
  const kpiUnread = useCountUp(summary?.unreadTotal ?? 0);
  const kpiBroadcasts = useCountUp(summary?.broadcastsMonth ?? 0);
  const kpiRecords = useCountUp(summary?.attachmentsShared ?? 0);

  const composeTopics = threads
    .filter((t) => !t.archived)
    .map((t) => ({ id: t.id, label: `${threadKindLabel[t.kind]} · ${t.participant}` }));

  return (
    <div ref={rootRef} className="page-fin-communications">
      <div className="wm-fin-content">
        {/* S1 — HEADER + COMPOSE */}
        <section className="wm-hero wm-reveal" aria-labelledby="wm-cm-h1">
          <div className="wm-hero__main">
            <div className="wm-hero__meta">
              <span className="wm-kicker">F-13 · Communications</span>
              <span className={`wm-unread-pill${unreadTotal === 0 ? " wm-unread-pill--empty" : ""}`}><span className="wm-pulse-dot" aria-hidden="true" /> {unreadTotal} unread</span>
              <span className="wm-sim-badge">MESSAGING SIMULATED</span>
            </div>
            <h1 id="wm-cm-h1">Message Finance</h1>
            <p>Finance officer, treasury, support, repayment reminders and your advance officer — one thread list, four channels.</p>
            <div className="wm-hero__actions">
              <button type="button" className="btn wm-btn wm-btn--primary" disabled={loading} onClick={() => { setDraft({}); openOverlay("compose"); }}>
                <i className="bi bi-pencil-square" aria-hidden="true" /> Message Finance
              </button>
              <button type="button" className="btn wm-btn wm-btn--outline" onClick={() => openOverlay("help")}>
                <i className="bi bi-question-circle" aria-hidden="true" /> How messaging works
              </button>
              <button type="button" className="btn wm-btn wm-btn--outline" onClick={() => openOverlay("policy")}>
                <i className="bi bi-shield-check" aria-hidden="true" /> Messaging policy
              </button>
            </div>
          </div>
          <div className="wm-hero__kpis" aria-label="Communications highlights">
            <div className="wm-kpi wm-kpi--blue">
              <span className="wm-kpi__label">Open threads</span>
              <strong className="wm-kpi__value wm-num">{loading ? <span className="wm-skeleton wm-skeleton--value" /> : kpiThreads}</strong>
              <span className="wm-kpi__sub">{threadKindLabel ? "5 finance classes" : ""}</span>
            </div>
            <div className="wm-kpi wm-kpi--sos">
              <span className="wm-kpi__label">Unread messages</span>
              <strong className="wm-kpi__value wm-num">{loading ? <span className="wm-skeleton wm-skeleton--value" /> : kpiUnread}</strong>
              <span className="wm-kpi__sub">Across every channel</span>
            </div>
            <div className="wm-kpi wm-kpi--green">
              <span className="wm-kpi__label">Broadcasts this month</span>
              <strong className="wm-kpi__value wm-num">{loading ? <span className="wm-skeleton wm-skeleton--value" /> : kpiBroadcasts}</strong>
              <span className="wm-kpi__sub">Payment, statements, rates</span>
            </div>
            <div className="wm-kpi wm-kpi--gold">
              <span className="wm-kpi__label">Shared records</span>
              <strong className="wm-kpi__value wm-num">{loading ? <span className="wm-skeleton wm-skeleton--value" /> : kpiRecords}</strong>
              <span className="wm-kpi__sub">Statements &amp; receipts</span>
            </div>
          </div>
        </section>

        {isError && (
          <div className="wm-alert" role="alert">
            <i className="bi bi-exclamation-triangle" aria-hidden="true" /> Communications could not be loaded.
            <button type="button" onClick={() => void refetch()}>Retry</button>
          </div>
        )}

        {/* S2 + S3 — THREADS + THREAD VIEW */}
        <section className="wm-panel wm-reveal" aria-labelledby="wm-s2">
          <header className="wm-panel__head">
            <span className="wm-icon-tile wm-tone-blue"><i className="bi bi-chat-left-text" aria-hidden="true" /></span>
            <div>
              <h2 id="wm-s2">Finance threads</h2>
              <p>{visibleThreads.length} threads · bubbles, channel badges and shared records.</p>
            </div>
            <div className="wm-panel__actions">
              <button type="button" className="btn wm-btn wm-btn--outline" onClick={() => openOverlay("audit")}>
                <i className="bi bi-journal-text" aria-hidden="true" /> Audit
              </button>
            </div>
          </header>

          <div className="wm-toolbar">
            <div className="wm-tabs" role="tablist" aria-label="Filter threads">
              {(["all", "unread", "archived"] as const).map((item) => (
                <button key={item} type="button" role="tab" aria-selected={tab === item} className={tab === item ? "is-active" : ""} onClick={() => setTab(item)}>
                  {item === "all" ? "Active" : item === "unread" ? "Unread" : "Archived"}
                  {item === "unread" && unreadTotal > 0 && <span className="wm-tab-count">{unreadTotal}</span>}
                </button>
              ))}
            </div>
            <label className="wm-search">
              <i className="bi bi-search" aria-hidden="true" />
              <input aria-label="Search threads" placeholder="Search participant or subject" value={search} onChange={(e) => setSearch(e.target.value)} />
              {search && <button type="button" aria-label="Clear search" onClick={() => setSearch("")}><i className="bi bi-x" aria-hidden="true" /></button>}
            </label>
          </div>

          {loading ? (
            <div className="wm-thread-grid"><div className="wm-skeleton wm-skeleton--tall" /><div className="wm-skeleton wm-skeleton--tall" /></div>
          ) : visibleThreads.length === 0 ? (
            <div className="wm-empty">
              <i className="bi bi-chat-square" aria-hidden="true" />
              <strong>{tab === "archived" ? "No archived threads." : "No threads match that search."}</strong>
              <button type="button" className="wm-link-btn" onClick={() => { setTab("all"); setSearch(""); }}>Clear filters</button>
            </div>
          ) : (
            <div className="wm-thread-grid">
              {/* S2 — THREAD LIST */}
              <ul className="wm-thread-list" aria-label="Thread list">
                {visibleThreads.map((thread) => (
                  <li key={thread.id}>
                    <button
                      type="button"
                      className={`wm-thread-row ${thread.id === selectedThreadId ? "is-active" : ""}`}
                      onClick={() => void navigate({ to: "/finance/communications", search: { thread: thread.id } })}
                    >
                      <span className="wm-thread-row__icon wm-tone-blue">
                        <i className={`bi ${thread.kind === "treasury" ? "bi-bank" : thread.kind === "support" ? "bi-headset" : thread.kind === "repayment-reminders" ? "bi-alarm" : thread.kind === "advance-officer" ? "bi-cash-coin" : "bi-person-badge"}`} aria-hidden="true" />
                      </span>
                      <span className="wm-thread-row__body">
                        <span className="wm-thread-row__top">
                          <strong>{thread.participant}</strong>
                          <small>{shortEAT(thread.lastAt)}</small>
                        </span>
                        <span className="wm-thread-row__role">{threadKindLabel[thread.kind]} · {thread.participantRole}</span>
                        <span className="wm-thread-row__preview">{thread.lastPreview}</span>
                        <span className="wm-thread-row__flags">
                          <ChannelBadge channel={thread.channel} />
                          {thread.escalated && <span className="wm-flag wm-flag--escalated">Escalated</span>}
                          {thread.archived && <span className="wm-flag wm-flag--archived">Archived</span>}
                        </span>
                      </span>
                      {thread.unread > 0 && <span className="wm-unread-badge wm-pulse">{thread.unread}</span>}
                    </button>
                  </li>
                ))}
              </ul>

              {/* S3 — THREAD VIEW */}
              <div className="wm-thread-view" aria-label="Thread conversation">
                {selectedThread ? (
                  <>
                    <header className="wm-thread-view__head">
                      <div>
                        <strong>{selectedThread.title}</strong>
                        <span>{selectedThread.participant} · {selectedThread.participantRole}</span>
                      </div>
                      <div className="wm-thread-view__actions">
                        <ChannelBadge channel={selectedThread.channel} />
                        <button type="button" className="wm-link-btn" onClick={() => openOverlay("thread", selectedThread.id)}>
                          <i className="bi bi-arrows-fullscreen" aria-hidden="true" /> Focus
                        </button>
                        <button type="button" className="wm-link-btn" onClick={() => openOverlay("archive", selectedThread.id)}>
                          <i className="bi bi-archive" aria-hidden="true" /> Archive
                        </button>
                      </div>
                    </header>

                    <div className="wm-bubbles wm-bubbles--inline">
                      {selectedThread.messages.map((message) => (
                        <div key={message.id} className={`wm-bubble-row ${message.direction === "out" ? "is-out" : "is-in"}`}>
                          <div className="wm-bubble">
                            <span className="wm-bubble__author">{message.author}</span>
                            <p>{message.body}</p>
                            {message.attachments?.map((file) => (
                              <button key={file.id} type="button" className="wm-bubble__attach" onClick={() => openOverlay("attachment", file.id)}>
                                <i className="bi bi-paperclip" aria-hidden="true" /> {file.name}
                                <small className="wm-num">{file.sizeKb} KB</small>
                              </button>
                            ))}
                            <span className="wm-bubble__meta">
                              <ChannelBadge channel={message.channel} />
                              <small>{formatEAT(message.at)} EAT</small>
                              {!message.read && <span className="wm-unread-dot" role="img" aria-label="Unread message" />}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="wm-composer wm-composer--inline">
                      <div className="wm-preset-row wm-preset-row--tight">
                        {(Object.keys(channelMeta) as CommsChannel[]).map((item) => (
                          <button key={item} type="button" className={draft.channel === item ? "is-active" : ""} onClick={() => setDraft((d) => ({ ...d, channel: item }))}>
                            <i className={`bi ${channelMeta[item].icon}`} aria-hidden="true" /> {channelMeta[item].label}
                          </button>
                        ))}
                      </div>
                      <textarea
                        rows={2}
                        className="form-control wm-input"
                        placeholder={`Reply to ${selectedThread.participant}…`}
                        value={draft.body ?? ""}
                        onChange={(e) => setDraft((d) => ({ ...d, body: e.target.value }))}
                      />
                      <button
                        type="button"
                        className="btn wm-btn wm-btn--primary mt-2"
                        disabled={sendMutation.isPending || (draft.body ?? "").trim().length < 4}
                        onClick={() =>
                          sendMutation.mutate(
                            { threadId: selectedThread.id, body: draft.body ?? "", channel: draft.channel ?? selectedThread.channel, attachmentIds: [] },
                            { onSuccess: () => setDraft((d) => ({ ...d, body: "" })) },
                          )
                        }
                      >
                        {sendMutation.isPending ? <><span className="wm-spin" /> Sending</> : <>Send reply <i className="bi bi-send" aria-hidden="true" /></>}
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="wm-empty"><i className="bi bi-chat-square-dots" aria-hidden="true" /><strong>Select a thread to read the conversation.</strong></div>
                )}
              </div>
            </div>
          )}
        </section>

        {/* S5 — QUICK ACTIONS */}
        <section className="wm-panel wm-reveal" aria-labelledby="wm-s5">
          <header className="wm-panel__head">
            <span className="wm-icon-tile wm-tone-green"><i className="bi bi-lightning-charge" aria-hidden="true" /></span>
            <div>
              <h2 id="wm-s5">Quick actions</h2>
              <p>Start a message with the subject and thread already filled in.</p>
            </div>
          </header>
          <div className="wm-quick-grid">
            {quickActions.map((action) => (
              <button key={action.id} type="button" className="wm-quick-card wm-hover-lift" onClick={() => { setDraft({ body: action.template, threadId: threads.find((t) => t.kind === action.threadKind)?.id }); openOverlay("quick-action", action.id); }}>
                <span className={`wm-icon-tile wm-tone-${quickTone[action.tone] ?? "blue"}`}><i className={`bi ${action.icon}`} aria-hidden="true" /></span>
                <strong>{action.label}</strong>
                <small>{threadKindLabel[action.threadKind]} · prefilled</small>
                <i className="bi bi-arrow-up-right wm-quick-card__arrow" aria-hidden="true" />
              </button>
            ))}
          </div>
        </section>

        {/* S4 — BROADCASTS */}
        <section className="wm-panel wm-reveal" aria-labelledby="wm-s4">
          <header className="wm-panel__head">
            <span className="wm-icon-tile wm-tone-gold"><i className="bi-megaphone bi" aria-hidden="true" /></span>
            <div>
              <h2 id="wm-s4">Finance broadcasts</h2>
              <p>{visibleBroadcasts.length} notices · payment due, statements, advances and rate changes.</p>
            </div>
            <div className="wm-panel__actions">
              <button type="button" className="btn wm-btn wm-btn--outline" onClick={() => { setKindFilter("all"); openOverlay("export"); }}>
                <i className="bi bi-download" aria-hidden="true" /> Export
              </button>
            </div>
          </header>
          <div className="wm-tabs" role="tablist" aria-label="Filter broadcasts">
            {(["all", "payment-due", "statement-ready", "advance-eligible", "rate-change"] as const).map((item) => (
              <button key={item} type="button" role="tab" aria-selected={kindFilter === item} className={kindFilter === item ? "is-active" : ""} onClick={() => setKindFilter(item)}>
                {item === "all" ? "All notices" : broadcastKindLabel[item]}
              </button>
            ))}
          </div>
          <div className="wm-bcast-grid">
            {visibleBroadcasts.map((broadcast) => (
              <article key={broadcast.id} className={`wm-bcast-card ${broadcast.acknowledged ? "is-acked" : ""} wm-hover-lift`}>
                <div className="wm-bcast-card__top">
                  <span className="wm-kicker">{broadcastKindLabel[broadcast.kind]}</span>
                  {broadcast.acknowledged ? <span className="wm-flag wm-flag--deposit"><i className="bi bi-check2" aria-hidden="true" /> Read</span> : <span className="wm-unread-badge wm-pulse">New</span>}
                </div>
                <h3>{broadcast.title}</h3>
                <p>{broadcast.body}</p>
                <div className="wm-bcast-card__meta">
                  <small>{formatEAT(broadcast.sentAt, { year: undefined })} EAT</small>
                  <span className="wm-bcast-card__channels">
                    {broadcast.channels.map((channel) => <i key={channel} className={`bi ${channelMeta[channel].icon}`} aria-hidden="true" title={channelMeta[channel].label} />)}
                  </span>
                </div>
                <div className="wm-bcast-card__actions">
                  <button type="button" className="btn wm-btn wm-btn--outline wm-btn--sm" onClick={() => openOverlay("broadcast", broadcast.id)}>Details</button>
                  {broadcast.actionable && (
                    <button type="button" className="btn wm-btn wm-btn--primary wm-btn--sm" onClick={() => openOverlay("broadcast", broadcast.id)}>
                      {broadcast.actionable.label} <i className="bi bi-arrow-up-right" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* S6 — ATTACHMENTS */}
        <section className="wm-panel wm-reveal" aria-labelledby="wm-s6">
          <header className="wm-panel__head">
            <span className="wm-icon-tile wm-tone-blue"><i className="bi bi-paperclip" aria-hidden="true" /></span>
            <div>
              <h2 id="wm-s6">Shared records</h2>
              <p>{attachments.length} statements, receipts, schedules and policies exchanged with finance.</p>
            </div>
          </header>
          <ul className="wm-list">
            {attachments.map((file) => (
              <li key={file.id}>
                <button type="button" className="wm-list__row" onClick={() => openOverlay("attachment", file.id)}>
                  <span className="wm-icon-tile wm-icon-tile--sm wm-tone-blue"><i className="bi bi-file-earmark-arrow-down" aria-hidden="true" /></span>
                  <span className="wm-list__main">
                    <strong>{file.name}</strong>
                    <small>{file.kind} · {file.sizeKb} KB · {shortEAT(file.sharedAt)} · {file.byMe ? "sent by you" : "from finance"}</small>
                  </span>
                  <span className="wm-mono wm-list__ref">{file.ref}</span>
                  <i className="bi bi-chevron-right" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
        </section>

        {/* S7 — CHANNEL PREFERENCES */}
        <section className="wm-panel wm-reveal" aria-labelledby="wm-s7">
          <header className="wm-panel__head">
            <span className="wm-icon-tile wm-tone-purple"><i className="bi bi-toggles" aria-hidden="true" /></span>
            <div>
              <h2 id="wm-s7">Channel preferences</h2>
              <p>Primary and fallback delivery per message class. SOS always fires on every channel.</p>
            </div>
            <div className="wm-panel__actions">
              <button type="button" className="btn wm-btn wm-btn--outline" onClick={() => openOverlay("channel-test", preferences[0]?.id)}>
                <i className="bi bi-send-check" aria-hidden="true" /> Test delivery
              </button>
            </div>
          </header>
          <div className="wm-pref-grid">
            {preferences.map((pref) => (
              <article key={pref.id} className="wm-pref-card">
                <div className="wm-pref-card__top">
                  <strong>{pref.topic}</strong>
                  {pref.quietHours && <span className="wm-flag wm-flag--archived"><i className="bi bi-moon-stars" aria-hidden="true" /> Quiet hours</span>}
                </div>
                <div className="wm-pref-card__channels">
                  <span className="wm-pref-card__chip"><small>Primary</small><ChannelBadge channel={pref.primary} /></span>
                  <i className="bi bi-arrow-right" aria-hidden="true" />
                  <span className="wm-pref-card__chip"><small>Fallback</small><ChannelBadge channel={pref.fallback} /></span>
                </div>
                <p>{pref.note}</p>
                <div className="wm-pref-card__actions">
                  <button type="button" className="btn wm-btn wm-btn--outline wm-btn--sm" onClick={() => openOverlay("preference", pref.id)}>
                    <i className="bi bi-sliders" aria-hidden="true" /> Edit
                  </button>
                  <button type="button" className="btn wm-btn wm-btn--ghost wm-btn--sm" onClick={() => testMutation.mutate({ channel: pref.primary, topic: pref.topic })}>
                    Test
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* S8 — ARCHIVED + SEARCH */}
        <section className="wm-panel wm-reveal" aria-labelledby="wm-s8">
          <header className="wm-panel__head">
            <span className="wm-icon-tile wm-tone-blue"><i className="bi bi-archive" aria-hidden="true" /></span>
            <div>
              <h2 id="wm-s8">Archive &amp; audit</h2>
              <p>Archived threads, full search and every message event by reference.</p>
            </div>
            <div className="wm-panel__actions">
              <button type="button" className="btn wm-btn wm-btn--outline" onClick={() => openOverlay("export")}>
                <i className="bi bi-download" aria-hidden="true" /> Export audit
              </button>
            </div>
          </header>
          <div className="row g-3">
            <div className="col-12 col-lg-5">
              <div className="wm-archive-box">
                <span className="wm-kicker">Archived threads ({threads.filter((t) => t.archived).length})</span>
                <ul className="wm-list wm-list--tight">
                  {threads.filter((t) => t.archived).map((thread) => (
                    <li key={thread.id}>
                      <button type="button" className="wm-list__row" onClick={() => openOverlay("thread", thread.id)}>
                        <span className="wm-thread-row__icon wm-icon-tile--sm wm-tone-blue"><i className="bi bi-archive" aria-hidden="true" /></span>
                        <span className="wm-list__main">
                          <strong>{thread.title}</strong>
                          <small>{thread.participant} · archived {shortEAT(thread.lastAt)}</small>
                        </span>
                      </button>
                    </li>
                  ))}
                  {threads.filter((t) => t.archived).length === 0 && <li className="wm-muted-text">Nothing archived yet.</li>}
                </ul>
                <button type="button" className="btn wm-btn wm-btn--outline w-100 mt-3" onClick={() => setTab("archived")}>
                  Open archived view <i className="bi bi-arrow-up-right" aria-hidden="true" />
                </button>
              </div>
            </div>
            <div className="col-12 col-lg-7">
              <ul className="wm-list">
                {audit.slice(0, 6).map((event) => (
                  <li key={event.id}>
                    <button type="button" className="wm-list__row" onClick={() => openOverlay("audit", event.id)}>
                      <span className={`wm-icon-tile wm-icon-tile--sm wm-tone-${event.tone === "crimson" ? "sos" : event.tone === "green" ? "green" : event.tone === "gold" ? "gold" : "blue"}`}>
                        <i className={`bi ${event.tone === "crimson" ? "bi-shield-exclamation" : event.tone === "green" ? "bi-check2" : event.tone === "gold" ? "bi-megaphone" : "bi-chat-dots"}`} aria-hidden="true" />
                      </span>
                      <span className="wm-list__main">
                        <strong>{event.action}</strong>
                        <small>{event.detail} · {formatEAT(event.at, { year: undefined })} EAT</small>
                      </span>
                      <span className="wm-mono wm-list__ref">{event.ref}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section className="wm-cta-band wm-reveal" aria-label="Related links">
          <div>
            <span className="wm-kicker wm-kicker--light">Related</span>
            <h2>Need a document or a repayment change?</h2>
            <p>Statements live in F-10, repayment models in F-3, and the jobs thread mirror is J-12.</p>
          </div>
          <div className="wm-cta-band__actions">
            <Link className="btn wm-btn wm-btn--light" to="/finance/statements">F-10 Statements <i className="bi bi-arrow-right" aria-hidden="true" /></Link>
            <Link className="btn wm-btn wm-btn--light" to="/finance/repayment">F-3 Repayment <i className="bi bi-arrow-right" aria-hidden="true" /></Link>
            <Link className="btn wm-btn wm-btn--light-outline" to="/finance/support">F-16 Support <i className="bi bi-arrow-right" aria-hidden="true" /></Link>
          </div>
        </section>
      </div>

      {/* S1 compose + S5 quick action */}
      <ComposeModal
        open={active.overlay === "compose" || active.overlay === "quick-action"}
        title={active.overlay === "quick-action" ? `${quickActionForModal?.label ?? "Quick action"}` : "Message Finance"}
        eyebrow={active.overlay === "quick-action" ? "S5 · prefilled request" : "S1 · new message"}
        topics={composeTopics}
        initialThreadId={draft.threadId}
        initialBody={draft.body}
        initialChannel={draft.channel}
        attachments={attachments}
        onClose={() => { setDraft({}); openOverlay(null); }}
        onSend={(input) => sendMutation.mutateAsync(input).then(() => undefined)}
      />

      {/* S3 thread focus drawer */}
      <ThreadDrawer
        open={active.overlay === "thread"}
        thread={threadForDrawer}
        messages={threadForDrawer?.messages ?? []}
        onClose={() => openOverlay(null)}
        onSend={(input) => sendMutation.mutateAsync(input).then(() => undefined)}
        onMarkRead={() => threadForDrawer && readMutation.mutate({ threadId: threadForDrawer.id })}
        onArchive={() => threadForDrawer && openOverlay("archive", threadForDrawer.id)}
        onEscalate={() => threadForDrawer && openOverlay("escalate", threadForDrawer.id)}
        onOpenAttachment={(attachmentId) => openOverlay("attachment", attachmentId)}
      />

      {/* S4 broadcast drawer */}
      <BroadcastDrawer
        open={active.overlay === "broadcast"}
        broadcast={broadcastForDrawer}
        onClose={() => openOverlay(null)}
        onAck={(id) => ackMutation.mutate({ broadcastId: id })}
        onAction={(overlay) => {
          openOverlay(null);
          const target = overlay === "loan" ? "/finance/repayment" : overlay === "statement" ? "/finance/statements" : overlay === "advance" ? "/finance/advances" : "/finance/settings";
          void navigate({ to: target });
        }}
      />

      {/* S6 attachment modal */}
      <AttachmentModal
        open={active.overlay === "attachment"}
        file={attachmentForModal}
        onClose={() => openOverlay(null)}
        onDownload={(file) => {
          saveCsv(`${file.ref}-summary.csv`, `Record,${file.name}\r\nReference,${file.ref}\r\nKind,${file.kind}\r\nSize KB,${file.sizeKb}`);
          notify(`${file.name} summary saved locally (SIMULATED).`, "success");
        }}
      />

      {/* S7 preference modal */}
      <PreferenceModal
        open={active.overlay === "preference"}
        pref={preferenceForModal}
        onClose={() => openOverlay(null)}
        onSave={(input) => prefMutation.mutateAsync(input).then(() => undefined)}
      />

      <Overlay
        open={active.overlay === "archive" || active.overlay === "escalate" || active.overlay === "export" || active.overlay === "channel-test" || active.overlay === "help" || active.overlay === "policy" || active.overlay === "support" || active.overlay === "audit"}
        title={
          active.overlay === "archive" ? "Archive thread?"
            : active.overlay === "escalate" ? "Escalate to finance desk?"
              : active.overlay === "export" ? "Export audit trail"
                : active.overlay === "channel-test" ? "Test channel delivery"
                  : active.overlay === "help" ? "How messaging works"
                    : active.overlay === "policy" ? "Messaging policy"
                      : active.overlay === "support" ? "Finance support"
                        : "Communications audit"
        }
        eyebrow={
          active.overlay === "archive" || active.overlay === "escalate" ? "Confirm action"
            : active.overlay === "audit" ? "S8 · audit"
              : "F-13 · communications"
        }
        type={active.overlay === "audit" || active.overlay === "help" || active.overlay === "policy" || active.overlay === "support" ? "drawer" : "dialog"}
        size={active.overlay === "audit" || active.overlay === "help" || active.overlay === "policy" ? "md" : "sm"}
        onClose={() => openOverlay(null)}
        className="page-fin-communications"
      >
        {active.overlay === "archive" && (() => {
          const thread = threads.find((t) => t.id === active.id);
          if (!thread) return <p className="wm-muted-text">Thread not found.</p>;
          return (
            <>
              <p className="wm-body-text">{thread.title} · {thread.participant}. Archived threads stay searchable and can be reopened.</p>
              {thread.escalated && <p className="wm-note wm-note--sos"><i className="bi bi-shield-exclamation" aria-hidden="true" /> Escalated threads cannot be archived until resolved.</p>}
              <div className="wm-modal-actions">
                <button type="button" className="btn wm-btn wm-btn--ghost" onClick={() => openOverlay(null)}>Cancel</button>
                <button type="button" className="btn wm-btn wm-btn--primary" disabled={thread.escalated || archiveMutation.isPending} onClick={() => archiveMutation.mutate({ threadId: thread.id, archived: !thread.archived })}>
                  {archiveMutation.isPending ? <><span className="wm-spin" /> Working</> : thread.archived ? "Unarchive" : "Archive"}
                </button>
              </div>
            </>
          );
        })()}

        {active.overlay === "escalate" && (() => {
          const thread = threads.find((t) => t.id === active.id);
          return thread ? <EscalateForm threadTitle={thread.title} isPending={escalateMutation.isPending} onSubmit={(reason) => escalateMutation.mutate({ threadId: thread.id, reason })} /> : <p className="wm-muted-text">Thread not found.</p>;
        })()}

        {active.overlay === "export" && (
          <>
            <p className="wm-body-text">Exports every message event, broadcast acknowledgement and archive change as CSV. Nothing leaves this browser.</p>
            <div className="wm-modal-actions">
              <button type="button" className="btn wm-btn wm-btn--ghost" onClick={() => openOverlay(null)}>Cancel</button>
              <button type="button" className="btn wm-btn wm-btn--primary" disabled={exportMutation.isPending} onClick={() => exportMutation.mutate()}>
                {exportMutation.isPending ? <><span className="wm-spin" /> Preparing</> : <><i className="bi bi-download" aria-hidden="true" /> Download CSV</>}
              </button>
            </div>
          </>
        )}

        {active.overlay === "channel-test" && (
          <div>
            <p className="wm-body-text">Sends a SIMULATED test on the primary channel for each finance message class.</p>
            <ul className="wm-list wm-list--tight">
              {preferences.map((pref) => (
                <li key={pref.id}>
                  <button type="button" className="wm-list__row" onClick={() => testMutation.mutate({ channel: pref.primary, topic: pref.topic })}>
                    <span className="wm-icon-tile wm-icon-tile--sm wm-tone-purple"><i className={`bi ${channelMeta[pref.primary].icon}`} aria-hidden="true" /></span>
                    <span className="wm-list__main"><strong>{pref.topic}</strong><small>via {channelMeta[pref.primary].label}</small></span>
                    <i className="bi bi-send" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
            <div className="wm-modal-actions">
              <button type="button" className="btn wm-btn wm-btn--ghost" onClick={() => openOverlay(null)}>Close</button>
            </div>
          </div>
        )}

        {active.overlay === "audit" && (
          <ul className="wm-list wm-list--plain">
            {(active.id ? audit.filter((e) => e.id === active.id) : audit).map((event) => (
              <li key={event.id} className="wm-log-row">
                <strong>{event.action}</strong>
                <small>{event.detail}</small>
                <small>{event.actor} · {formatEAT(event.at)} EAT · <span className="wm-mono">{event.ref}</span></small>
              </li>
            ))}
          </ul>
        )}

        {active.overlay === "help" && (
          <div className="wm-help">
            {[
              ["bi-chat-left-text", "One thread list", "Finance officer, treasury, support, reminders and your advance officer share one inbox."],
              ["bi-whatsapp", "Four channels", "In-app, WhatsApp, SMS and email. Each message records the channel it used."],
              ["bi-megaphone", "Broadcasts", "Payment due, statements, advances and rate changes arrive as notices you can acknowledge."],
              ["bi-paperclip", "Shared records", "Statements and receipts attach to threads and stay retrievable for 7 years."],
            ].map(([icon, title, text]) => (
              <div key={title} className="wm-help__item">
                <span className="wm-icon-tile wm-tone-blue"><i className={`bi ${icon}`} aria-hidden="true" /></span>
                <div><strong>{title}</strong><p>{text}</p></div>
              </div>
            ))}
          </div>
        )}

        {active.overlay === "policy" && (
          <div className="wm-help">
            {[
              ["bi-clock-history", "Retention", "Messages and attachments are retained for 7 years per WORKMO policy."],
              ["bi-shield-lock", "No silent rerouting", "Delivery channels are member-controlled. WORKMO never changes them without a logged request."],
              ["bi-alarm", "Reminders", "Repayment reminders are automated. Reply PAUSE to hold them while abroad."],
              ["bi-shield-exclamation", "Emergency override", "SOS and emergency class ignores quiet hours and uses every channel."],
            ].map(([icon, title, text]) => (
              <div key={title} className="wm-help__item">
                <span className="wm-icon-tile wm-tone-purple"><i className={`bi ${icon}`} aria-hidden="true" /></span>
                <div><strong>{title}</strong><p>{text}</p></div>
              </div>
            ))}
            <Link className="btn wm-btn wm-btn--primary" to="/policies">Open H-9 policies</Link>
          </div>
        )}

        {active.overlay === "support" && (
          <div>
            <p className="wm-body-text">Support requests are recorded locally. No WhatsApp or SMS is sent in this preview.</p>
            <div className="wm-modal-actions">
              <button type="button" className="btn wm-btn wm-btn--primary" onClick={() => { openOverlay(null); notify("SIMULATED: support note recorded locally.", "warning"); }}>
                Record simulated note
              </button>
            </div>
          </div>
        )}
      </Overlay>
    </div>
  );
}

function EscalateForm({ threadTitle, isPending, onSubmit }: { threadTitle: string; isPending: boolean; onSubmit: (reason: string) => void }) {
  const [reason, setReason] = useState("I need a decision before my next instalment date.");
  const [error, setError] = useState("");
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (reason.trim().length < 6) {
          setError("Give a short reason (6+ characters).");
          return;
        }
        setError("");
        onSubmit(reason);
      }}
    >
      <p className="wm-body-text">{threadTitle}. Escalation pages a finance officer and marks the thread so it cannot be archived.</p>
      <label className="wm-label-text" htmlFor="wm-esc-reason">Reason</label>
      <textarea id="wm-esc-reason" rows={3} className="form-control wm-input" value={reason} onChange={(e) => setReason(e.target.value)} />
      {error && <p className="wm-error"><i className="bi bi-exclamation-circle" aria-hidden="true" /> {error}</p>}
      <div className="wm-modal-actions">
        <button type="submit" className="btn wm-btn wm-btn--primary" disabled={isPending}>
          {isPending ? <><span className="wm-spin" /> Escalating</> : "Escalate thread"}
        </button>
      </div>
    </form>
  );
}
