"use client";

import Link from "@/compat/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { CountUp } from "@/job-dashboard/components/ui/count-up";
import { useToast } from "@/job-dashboard/components/ui/toast";
import {
  AttachModal,
  AttachmentPreviewModal,
  AttachmentVaultModal,
  BroadcastModal,
  ChannelPreferencesModal,
  ComposeModal,
  MessageDetailModal,
  ReportContactModal,
  SearchThreadsModal,
  ThreadInfoDrawer,
} from "@/job-dashboard/components/communications/comms-overlays";
import { chipStyle } from "@/job-dashboard/lib/format";
import {
  threadClassMeta,
  threadStatusTone,
  type Broadcast,
  type CommsAttachment,
  type CommsMessage,
  type CommsThread,
  type ThreadChannel,
  type ThreadClass,
} from "@/job-dashboard/data/communications";

const channels: ThreadChannel[] = ["In-app", "SMS", "WhatsApp", "Email"];

type QuickAction = { id: string; label: string; icon: string; kind: ThreadClass; title: string; prefill: string; detail: string };
type Preference = { id: string; threadClass: ThreadClass; label: string; channels: ThreadChannel[]; quietHours: string };
type VaultFile = { id: string; name: string; ref: string; folder: string; size: string; at: string; thread: string };

export function CommsPage({
  initialThreads,
  initialMessages,
  initialBroadcasts,
  quickActions,
  preferences,
  attachments,
  source,
  syncedAt,
}: {
  initialThreads: CommsThread[];
  initialMessages: CommsMessage[];
  initialBroadcasts: Broadcast[];
  quickActions: QuickAction[];
  preferences: Preference[];
  attachments: VaultFile[];
  source: "database" | "mock";
  syncedAt: string;
}) {
  const toast = useToast();
  const [threads, setThreads] = useState<CommsThread[]>(initialThreads);
  const [messages, setMessages] = useState<CommsMessage[]>(initialMessages);
  const [broadcasts, setBroadcasts] = useState<Broadcast[]>(initialBroadcasts);
  const [activeId, setActiveId] = useState(initialThreads[0]?.id ?? "");
  const [draft, setDraft] = useState("");
  const [sendChannel, setSendChannel] = useState<ThreadChannel>("In-app");
  const [attached, setAttached] = useState<string[]>([]);
  const [typing, setTyping] = useState(false);
  const [sending, setSending] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [showArchived, setShowArchived] = useState(true);
  const [classFilter, setClassFilter] = useState<ThreadClass | "all">("all");
  const [broadcastCategory, setBroadcastCategory] = useState<string>("all");

  const [compose, setCompose] = useState<{ open: boolean; kind: ThreadClass; title: string; prefill: string }>({
    open: false,
    kind: "support",
    title: "Support request",
    prefill: "",
  });
  const [attachOpen, setAttachOpen] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);
  const [prefsOpen, setPrefsOpen] = useState(false);
  const [broadcastOpen, setBroadcastOpen] = useState<Broadcast | null>(null);
  const [vaultOpen, setVaultOpen] = useState(false);
  const [previewName, setPreviewName] = useState<string | null>(null);
  const [messageDetail, setMessageDetail] = useState<CommsMessage | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);

  const bodyRef = useRef<HTMLDivElement>(null);

  const activeThread = threads.find((thread) => thread.id === activeId) ?? threads[0];
  const activeMessages = useMemo(
    () =>
      messages.filter((message) =>
        activeThread ? message.threadId === activeThread.id : false,
      ),
    [messages, activeThread],
  );

  useEffect(() => {
    if (bodyRef.current) bodyRef.current.scrollTop = bodyRef.current.scrollHeight;
  }, [activeMessages.length, activeId]);

  const visibleThreads = useMemo(() => {
    const value = searchQuery.trim().toLowerCase();
    return threads.filter((thread) => {
      const matchesArchive = showArchived || !thread.archived;
      const matchesClass = classFilter === "all" || thread.kind === classFilter;
      const matchesQuery =
        !value ||
        thread.title.toLowerCase().includes(value) ||
        thread.subtitle.toLowerCase().includes(value) ||
        thread.ref.toLowerCase().includes(value) ||
        thread.lastPreview.toLowerCase().includes(value) ||
        messages.some((message) => message.threadId === thread.id && message.body.toLowerCase().includes(value));
      return matchesArchive && matchesClass && matchesQuery;
    });
  }, [threads, showArchived, classFilter, searchQuery, messages]);

  const unreadTotal = threads.reduce((total, thread) => total + thread.unread, 0);
  const unreadBroadcasts = broadcasts.filter((broadcast) => !broadcast.read).length;
  const openThreads = threads.filter((thread) => thread.status !== "resolved" && !thread.archived).length;
  const filteredBroadcasts = broadcasts.filter((broadcast) => broadcastCategory === "all" || broadcast.category === broadcastCategory);
  const deliveryLog = broadcasts.slice(0, 6);

  const selectThread = (id: string) => {
    setActiveId(id);
    setThreads((current) => current.map((thread) => (thread.id === id ? { ...thread, unread: 0 } : thread)));
  };

  const send = async () => {
    if (!activeThread) return;
    const body = draft.trim();
    if (body.length < 2) {
      toast.push("Write at least a couple of words before sending.", "warn");
      return;
    }
    setSending(true);
    setTyping(true);
    try {
      const response = await fetch("/api/comms/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ threadId: activeThread.id, body, channel: sendChannel, attachmentIds: attached }),
      });
      const payload = (await response.json()) as { ok: boolean; message?: CommsMessage; autoReply?: CommsMessage | null };
      if (payload.ok && payload.message) {
        const sent = payload.message;
        setMessages((current) => [...current, sent, ...(payload.autoReply ? [payload.autoReply] : [])]);
        setThreads((current) =>
          current.map((thread) =>
            thread.id === activeThread.id ? { ...thread, lastAt: sent.at, lastPreview: body.slice(0, 120), unread: 0 } : thread,
          ),
        );
        setDraft("");
        setAttached([]);
        toast.push(`Message queued via ${sendChannel} (SIMULATED — nothing was sent).`, "warn");
      } else {
        toast.push("Message could not be sent. Try the 24/7 line for urgent cases.", "warn");
      }
    } catch {
      toast.push("Comms service unavailable. Try again shortly.", "warn");
    } finally {
      setTyping(false);
      setSending(false);
    }
  };

  const toggleBroadcastRead = async (broadcast: Broadcast) => {
    const next = !broadcast.read;
    setBroadcasts((current) => current.map((item) => (item.id === broadcast.id ? { ...item, read: next } : item)));
    try {
      await fetch("/api/comms/broadcasts", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: broadcast.id, read: next }),
      });
    } catch {
      // session state already reflects the change
    }
  };

  const openQuickAction = (action: QuickAction) => {
    if (action.kind === "sos") {
      toast.push("SOS opens the emergency console — not a message thread.", "sos");
      window.location.href = "/app/sos";
      return;
    }
    setCompose({ open: true, kind: action.kind, title: action.title, prefill: action.prefill });
  };

  const vaultAttachments: CommsAttachment[] = attachments.map((file) => ({
    id: file.id,
    name: file.name,
    type: file.name.endsWith(".jpg") || file.name.endsWith(".png") ? "image" : "pdf",
    size: file.size,
    ref: file.ref,
  }));

  return (
    <div className="page-app-communications">
      {/* S1 — HEADER + COMPOSE ------------------------------------------ */}
      <section className="wm-section wm-reveal wm-comms-hero" aria-labelledby="comms-heading">
        <div className="d-flex flex-wrap justify-content-between align-items-start gap-3">
          <div style={{ maxWidth: 620 }}>
            <div className="wm-label mb-1">J-12 · Communications</div>
            <h1 id="comms-heading" style={{ fontSize: "clamp(1.6rem, 3vw, 2.25rem)", margin: 0 }}>
              Talk to WORKMO, your agent and your employer case.
            </h1>
            <p className="mb-2 mt-2" style={{ color: "var(--text-secondary)", maxWidth: "58ch" }}>
              One inbox for support, SOS ops, compliance, finance and broadcast updates.
            </p>
            <div className="d-flex flex-wrap align-items-center gap-2">
              <span className="wm-chip wm-chip--dot" style={chipStyle("--brand-primary")}>
                <i className="bi bi-chat-dots" aria-hidden="true" />
                {source === "database" ? "Live inbox" : "Cached inbox"} · synced {syncedAt}
              </span>
              <span className="wm-chip wm-chip--neutral">{threads.length} threads</span>
              <span className="wm-chip wm-chip--neutral">{unreadTotal} unread</span>
            </div>
          </div>
          <div className="d-flex flex-wrap gap-2">
            <button
              type="button"
              className="wm-btn wm-btn--primary"
              onClick={() => setCompose({ open: true, kind: "support", title: "Support request", prefill: "" })}
            >
              <i className="bi bi-pencil-square" aria-hidden="true" />
              Message WORKMO
            </button>
            <button type="button" className="wm-btn wm-btn--outline" onClick={() => setSearchOpen(true)}>
              <i className="bi bi-search" aria-hidden="true" />
              Search
            </button>
            <button type="button" className="wm-btn wm-btn--outline" onClick={() => setPrefsOpen(true)}>
              <i className="bi bi-sliders" aria-hidden="true" />
              Channels
            </button>
            <button type="button" className="wm-btn wm-btn--ghost" onClick={() => setVaultOpen(true)}>
              <i className="bi bi-paperclip" aria-hidden="true" />
              Attachments
            </button>
          </div>
        </div>

        <div className="wm-kpi-row mt-4">
          <div className="wm-kpi">
            <div className="wm-kpi-label">Unread messages</div>
            <div className="wm-kpi-value">
              <CountUp value={unreadTotal} />
            </div>
            <div className="wm-kpi-note">{threads.filter((thread) => thread.unread > 0).length} threads waiting</div>
          </div>
          <div className="wm-kpi">
            <div className="wm-kpi-label">Open threads</div>
            <div className="wm-kpi-value">
              <CountUp value={openThreads} />
            </div>
            <div className="wm-kpi-note">{threads.filter((thread) => thread.priority === "critical").length} critical</div>
          </div>
          <div className="wm-kpi">
            <div className="wm-kpi-label">Broadcasts</div>
            <div className="wm-kpi-value">
              <CountUp value={broadcasts.length} />
            </div>
            <div className="wm-kpi-note">{unreadBroadcasts} unread</div>
          </div>
          <div className="wm-kpi">
            <div className="wm-kpi-label">Attachments</div>
            <div className="wm-kpi-value">
              <CountUp value={attachments.length} />
            </div>
            <div className="wm-kpi-note">Filed in the vault</div>
          </div>
        </div>
      </section>

      {/* S2 + S3 — THREADS LIST + THREAD VIEW --------------------------- */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="threads-heading">
        <div className="wm-section-head">
          <div>
            <h2 className="wm-section-title" id="threads-heading">
              <i className="bi bi-chat-square-text" aria-hidden="true" style={{ color: "var(--brand-primary)" }} />
              Conversations
            </h2>
            <p className="wm-section-sub">Support · assigned agent · SOS ops · employer case · finance officer · broadcast inbox.</p>
          </div>
          <div className="d-flex flex-wrap gap-2">
            <label className="wm-btn wm-btn--outline wm-btn--sm align-self-center" style={{ cursor: "pointer" }}>
              <input type="checkbox" className="me-1" checked={showArchived} onChange={(event) => setShowArchived(event.target.checked)} />
              Show archived
            </label>
            <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => setSearchOpen(true)}>
              <i className="bi bi-search" aria-hidden="true" />
              Search
            </button>
          </div>
        </div>

        <div className="d-flex flex-wrap gap-2 mb-3">
          <button
            type="button"
            className={`wm-btn wm-btn--sm ${classFilter === "all" ? "wm-btn--navy" : "wm-btn--outline"}`}
            onClick={() => setClassFilter("all")}
          >
            All threads
            <span className="wm-num ms-1">{threads.length}</span>
          </button>
          {(Object.keys(threadClassMeta) as ThreadClass[]).filter((key) => key !== "broadcast").map((key) => (
            <button
              key={key}
              type="button"
              className={`wm-btn wm-btn--sm ${classFilter === key ? "wm-btn--navy" : "wm-btn--outline"}`}
              onClick={() => setClassFilter(key)}
              aria-pressed={classFilter === key}
            >
              <i className={`bi ${threadClassMeta[key].icon}`} aria-hidden="true" />
              {threadClassMeta[key].label}
            </button>
          ))}
        </div>

        <div className="wm-comms-grid">
          <div className="wm-thread-list" role="list" aria-label="Conversation threads">
            {visibleThreads.map((thread) => (
              <button
                key={thread.id}
                type="button"
                role="listitem"
                className={`wm-thread-row${thread.id === activeThread?.id ? " wm-thread-row--active" : ""}`}
                onClick={() => selectThread(thread.id)}
                aria-current={thread.id === activeThread?.id ? "true" : undefined}
              >
                <span className="d-flex align-items-start gap-2 w-100">
                  <span
                    className="wm-avatar wm-avatar--sm"
                    style={{ background: "var(--surface-2)", color: `var(${threadClassMeta[thread.kind].tone})`, border: "1px solid var(--border-subtle)" }}
                  >
                    <i className={`bi ${threadClassMeta[thread.kind].icon}`} aria-hidden="true" />
                  </span>
                  <span className="flex-grow-1" style={{ minWidth: 0 }}>
                    <span className="d-flex flex-wrap align-items-center gap-1">
                      <span style={{ fontWeight: 600, fontSize: "0.8125rem" }}>{thread.title}</span>
                      {thread.unread > 0 ? (
                        <span
                          className="wm-num d-grid wm-pulse"
                          style={{
                            placeItems: "center",
                            minWidth: 18,
                            height: 18,
                            padding: "0 5px",
                            borderRadius: 999,
                            background: "var(--brand-primary)",
                            color: "var(--text-on-primary)",
                            fontSize: "0.625rem",
                            fontWeight: 700,
                          }}
                        >
                          {thread.unread}
                        </span>
                      ) : null}
                      {thread.archived ? (
                        <i className="bi bi-archive" aria-hidden="true" style={{ fontSize: "0.625rem", color: "var(--text-tertiary)" }} />
                      ) : null}
                    </span>
                    <span className="d-block wm-muted" style={{ fontSize: "0.6875rem", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {thread.lastPreview}
                    </span>
                    <span className="d-flex flex-wrap align-items-center gap-1 mt-1">
                      <span className="wm-chip" style={chipStyle(threadClassMeta[thread.kind].tone)}>
                        {threadClassMeta[thread.kind].label}
                      </span>
                      <span className="wm-chip wm-chip--neutral">{thread.channel}</span>
                      <span className="wm-num ms-auto" style={{ fontSize: "0.625rem", color: "var(--text-tertiary)" }}>
                        {thread.lastAt.replace(" EAT", "")}
                      </span>
                    </span>
                  </span>
                </span>
              </button>
            ))}
            {visibleThreads.length === 0 ? (
              <div className="p-3 text-center" style={{ border: "1px dashed var(--border-strong)", borderRadius: 12 }}>
                <p className="mb-2" style={{ fontSize: "0.8125rem" }}>
                  No conversation matches this search.
                </p>
                <button
                  type="button"
                  className="wm-btn wm-btn--primary wm-btn--sm"
                  onClick={() => {
                    setSearchQuery("");
                    setClassFilter("all");
                    setShowArchived(true);
                  }}
                >
                  Clear filters
                </button>
              </div>
            ) : null}
          </div>

          <div className="wm-thread-view">
            {activeThread ? (
              <>
                <div className="d-flex flex-wrap align-items-start justify-content-between gap-2 pb-2" style={{ borderBottom: "1px solid var(--border-subtle)" }}>
                  <div>
                    <div className="d-flex flex-wrap align-items-center gap-2">
                      <span style={{ fontWeight: 600 }}>{activeThread.title}</span>
                      <span className="wm-chip" style={chipStyle(threadStatusTone[activeThread.status])}>
                        {activeThread.status}
                      </span>
                      {activeThread.priority !== "normal" ? (
                        <span className="wm-chip" style={chipStyle(activeThread.priority === "critical" ? "--brand-sos" : "--brand-warning")}>
                          {activeThread.priority}
                        </span>
                      ) : null}
                    </div>
                    <div className="wm-muted" style={{ fontSize: "0.75rem" }}>
                      {activeThread.subtitle} · {activeThread.ref}
                    </div>
                  </div>
                  <div className="d-flex flex-wrap gap-1">
                    <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setInfoOpen(true)}>
                      <i className="bi bi-info-circle" aria-hidden="true" />
                      Details
                    </button>
                    <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => setReportOpen(true)}>
                      <i className="bi bi-shield-exclamation" aria-hidden="true" />
                      Report
                    </button>
                    {activeThread.kind === "sos" || activeThread.priority === "critical" ? (
                      <Link href="/app/sos" className="wm-btn wm-btn--sos wm-btn--sm">
                        <i className="bi bi-shield-exclamation" aria-hidden="true" />
                        SOS
                      </Link>
                    ) : null}
                  </div>
                </div>

                <div className="wm-thread-body" ref={bodyRef}>
                  {activeMessages.length === 0 ? (
                    <div className="text-center p-4">
                      <i className="bi bi-chat-square-dots" aria-hidden="true" style={{ fontSize: "1.5rem", color: "var(--text-tertiary)" }} />
                      <p className="mb-0 mt-2 wm-muted" style={{ fontSize: "0.8125rem" }}>
                        No messages yet. Start the conversation below.
                      </p>
                    </div>
                  ) : (
                    activeMessages.map((message) => (
                      <div key={message.id} className={`wm-bubble-wrap${message.from === "worker" ? " wm-bubble-wrap--out" : ""}`}>
                        <div className={`wm-bubble${message.from === "worker" ? " wm-bubble--out" : ""}`}>
                          <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
                            <strong style={{ fontSize: "0.75rem" }}>{message.author}</strong>
                            <span className="wm-muted" style={{ fontSize: "0.625rem" }}>
                              {message.role}
                            </span>
                            <span className="wm-num ms-auto" style={{ fontSize: "0.625rem", color: "var(--text-tertiary)" }}>
                              {message.at}
                            </span>
                          </div>
                          <p className="mb-0" style={{ fontSize: "0.8125rem", whiteSpace: "pre-wrap" }}>
                            {message.body}
                          </p>
                          {message.attachments && message.attachments.length > 0 ? (
                            <div className="d-flex flex-column gap-1 mt-2">
                              {message.attachments.map((attachment) => (
                                <button
                                  key={attachment.id}
                                  type="button"
                                  className="d-flex align-items-center gap-2 p-1 px-2 text-start"
                                  style={{ border: "1px solid var(--border-subtle)", borderRadius: 8, background: "var(--surface-1)", fontSize: "0.75rem" }}
                                  onClick={() => setPreviewName(attachment.name)}
                                >
                                  <i className="bi bi-paperclip" aria-hidden="true" />
                                  <span className="text-truncate">{attachment.name}</span>
                                  <span className="wm-num wm-muted ms-auto" style={{ fontSize: "0.625rem" }}>
                                    {attachment.size}
                                  </span>
                                </button>
                              ))}
                            </div>
                          ) : null}
                          <div className="d-flex flex-wrap align-items-center gap-1 mt-2">
                            <span className="wm-chip wm-chip--neutral">{message.channel}</span>
                            <span
                              className="wm-chip wm-chip--dot"
                              style={chipStyle(message.delivery === "simulated" ? "--brand-warning" : message.delivery === "read" ? "--brand-secondary" : "--brand-info")}
                            >
                              {message.delivery}
                            </span>
                            <button
                              type="button"
                              className="wm-btn wm-btn--ghost wm-btn--sm ms-auto px-1"
                              onClick={() => setMessageDetail(message)}
                            >
                              More
                              <i className="bi bi-three-dots" aria-hidden="true" />
                            </button>
                          </div>
                          {message.quickReplies && message.quickReplies.length > 0 ? (
                            <div className="d-flex flex-wrap gap-1 mt-2">
                              {message.quickReplies.map((reply) => (
                                <button
                                  key={reply}
                                  type="button"
                                  className="wm-btn wm-btn--outline wm-btn--sm"
                                  onClick={() => {
                                    setDraft(reply);
                                    toast.push("Quick reply inserted — edit before sending.", "info");
                                  }}
                                >
                                  {reply}
                                </button>
                              ))}
                            </div>
                          ) : null}
                        </div>
                      </div>
                    ))
                  )}
                  {typing ? (
                    <div className="wm-bubble-wrap">
                      <div className="wm-bubble d-inline-flex align-items-center gap-2">
                        <span className="wm-typing" aria-hidden="true">
                          <span />
                          <span />
                          <span />
                        </span>
                        <span className="wm-muted" style={{ fontSize: "0.6875rem" }}>
                          WORKMO is typing…
                        </span>
                      </div>
                    </div>
                  ) : null}
                </div>

                <div className="pt-2" style={{ borderTop: "1px solid var(--border-subtle)" }}>
                  <div className="d-flex flex-wrap gap-1 mb-2">
                    {channels.map((channel) => (
                      <button
                        key={channel}
                        type="button"
                        className={`wm-btn wm-btn--sm ${sendChannel === channel ? "wm-btn--primary" : "wm-btn--outline"}`}
                        onClick={() => setSendChannel(channel)}
                        aria-pressed={sendChannel === channel}
                      >
                        {channel}
                      </button>
                    ))}
                    <span className="wm-muted ms-auto align-self-center" style={{ fontSize: "0.6875rem" }}>
                      {activeThread.slaLabel}
                    </span>
                  </div>
                  <label className="visually-hidden" htmlFor="comms-draft">
                    Message
                  </label>
                  <textarea
                    id="comms-draft"
                    className="form-control"
                    rows={2}
                    value={draft}
                    onChange={(event) => setDraft(event.target.value)}
                    placeholder={`Message ${activeThread.title}…`}
                  />
                  {attached.length > 0 ? (
                    <div className="d-flex flex-wrap gap-1 mt-2">
                      {attached.map((id) => {
                        const file = attachments.find((attachment) => attachment.id === id);
                        return (
                          <span key={id} className="wm-chip wm-chip--neutral">
                            <i className="bi bi-paperclip" aria-hidden="true" />
                            {file?.name ?? id}
                            <button
                              type="button"
                              className="border-0 bg-transparent p-0"
                              aria-label={`Remove ${file?.name ?? id}`}
                              onClick={() => setAttached((current) => current.filter((item) => item !== id))}
                            >
                              <i className="bi bi-x" aria-hidden="true" />
                            </button>
                          </span>
                        );
                      })}
                    </div>
                  ) : null}
                  <div className="d-flex flex-wrap gap-2 mt-2">
                    <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setAttachOpen(true)}>
                      <i className="bi bi-paperclip" aria-hidden="true" />
                      Attach
                    </button>
                    <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => setDraft("Thank you — understood.")}>
                      Quick: Thank you
                    </button>
                    <button
                      type="button"
                      className="wm-btn wm-btn--primary wm-btn--sm ms-auto"
                      disabled={sending || draft.trim().length < 2}
                      onClick={send}
                    >
                      {sending ? "Sending…" : "Send"}
                      <i className="bi bi-send" aria-hidden="true" />
                    </button>
                  </div>
                  <p className="mb-0 mt-2 wm-muted" style={{ fontSize: "0.6875rem" }}>
                    <span className="wm-sim-badge me-1">SIMULATED</span> Sending shows a designed state — no SMS, WhatsApp or email leaves
                    this build.
                  </p>
                </div>
              </>
            ) : (
              <p className="mb-0 wm-muted">Select a thread to open the conversation.</p>
            )}
          </div>
        </div>
      </section>

      {/* S4 — BROADCASTS INBOX ------------------------------------------ */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="broadcasts-heading">
        <div className="wm-section-head">
          <div>
            <h2 className="wm-section-title" id="broadcasts-heading">
              <i className="bi bi-megaphone" aria-hidden="true" style={{ color: "var(--brand-info)" }} />
              Broadcasts inbox
            </h2>
            <p className="wm-section-sub">Mass comms from WORKMO with delivery badges — payment due, documents, safety and new jobs.</p>
          </div>
          <button
            type="button"
            className="wm-btn wm-btn--outline wm-btn--sm"
            onClick={() => {
              setBroadcasts((current) => current.map((broadcast) => ({ ...broadcast, read: true })));
              toast.push("All broadcasts marked read.", "success");
            }}
          >
            <i className="bi bi-check2-all" aria-hidden="true" />
            Mark all read
          </button>
        </div>

        <div className="d-flex flex-wrap gap-2 mb-3">
          {[
            { key: "all", label: "All" },
            { key: "payment", label: "Payment" },
            { key: "document", label: "Documents" },
            { key: "sos", label: "Safety" },
            { key: "jobs", label: "Jobs" },
            { key: "policy", label: "Policy" },
          ].map((option) => (
            <button
              key={option.key}
              type="button"
              className={`wm-btn wm-btn--sm ${broadcastCategory === option.key ? "wm-btn--navy" : "wm-btn--outline"}`}
              onClick={() => setBroadcastCategory(option.key)}
              aria-pressed={broadcastCategory === option.key}
            >
              {option.label}
            </button>
          ))}
        </div>

        <div className="row g-2">
          {filteredBroadcasts.map((broadcast) => (
            <div className="col-12 col-lg-6" key={broadcast.id}>
              <article className="wm-card p-3 h-100 wm-hover-lift">
                <div className="d-flex flex-wrap align-items-center gap-2">
                  <span className="wm-chip" style={chipStyle(broadcast.category === "sos" ? "--brand-sos" : broadcast.category === "payment" ? "--brand-accent" : broadcast.category === "document" ? "--brand-purple" : broadcast.category === "jobs" ? "--brand-secondary" : "--brand-info")}>
                    {broadcast.category}
                  </span>
                  {!broadcast.read ? (
                    <span className="wm-chip wm-chip--dot wm-pulse" style={chipStyle("--brand-warning")}>
                      unread
                    </span>
                  ) : null}
                  <span className="wm-num ms-auto" style={{ fontSize: "0.6875rem", color: "var(--text-tertiary)" }}>
                    {broadcast.sentAt}
                  </span>
                </div>
                <h3 style={{ fontSize: "0.9375rem", margin: "6px 0 2px" }}>{broadcast.title}</h3>
                <p className="mb-2" style={{ fontSize: "0.8125rem", color: "var(--text-secondary)" }}>
                  {broadcast.body}
                </p>
                <div className="d-flex flex-wrap gap-1 mb-2">
                  {broadcast.channels.map((channel) => (
                    <span key={channel} className="wm-chip wm-chip--neutral">
                      {channel}
                    </span>
                  ))}
                  <span className="wm-chip wm-chip--dot" style={chipStyle(broadcast.delivery === "delivered" ? "--brand-secondary" : "--brand-info")}>
                    {broadcast.delivery}
                  </span>
                </div>
                <div className="d-flex flex-wrap gap-1 pt-2" style={{ borderTop: "1px solid var(--border-subtle)" }}>
                  <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setBroadcastOpen(broadcast)}>
                    Read
                  </button>
                  <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => void toggleBroadcastRead(broadcast)}>
                    {broadcast.read ? "Mark unread" : "Mark read"}
                  </button>
                  <Link href={broadcast.href} className="wm-btn wm-btn--ghost wm-btn--sm ms-auto">
                    {broadcast.actionLabel}
                    <i className="bi bi-arrow-right" aria-hidden="true" />
                  </Link>
                </div>
              </article>
            </div>
          ))}
        </div>
      </section>

      {/* S5 — QUICK ACTIONS ---------------------------------------------- */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="quick-heading">
        <div className="wm-section-head">
          <div>
            <h2 className="wm-section-title" id="quick-heading">
              <i className="bi bi-lightning-charge" aria-hidden="true" style={{ color: "var(--brand-accent)" }} />
              Quick actions
            </h2>
            <p className="wm-section-sub">Prefilled threads so you never start from a blank message.</p>
          </div>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => setReportOpen(true)}>
            <i className="bi bi-shield-exclamation" aria-hidden="true" />
            Report a contact
          </button>
        </div>
        <div className="row g-2 wm-stagger">
          {quickActions.map((action) => (
            <div className="col-12 col-sm-6 col-xl-4" key={action.id}>
              <button type="button" className="wm-quick-card wm-hover-lift" onClick={() => openQuickAction(action)}>
                <span className="d-flex align-items-center gap-2">
                  <i className={`bi ${action.icon}`} aria-hidden="true" style={{ color: action.kind === "sos" ? "var(--brand-sos)" : "var(--brand-primary)" }} />
                  <span style={{ fontWeight: 600, fontSize: "0.875rem" }}>{action.label}</span>
                </span>
                <span className="d-block wm-muted mt-1" style={{ fontSize: "0.75rem" }}>
                  {action.detail}
                </span>
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* S6 — ATTACHMENTS ------------------------------------------------ */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="attach-heading">
        <div className="wm-section-head">
          <div>
            <h2 className="wm-section-title" id="attach-heading">
              <i className="bi bi-paperclip" aria-hidden="true" style={{ color: "var(--brand-purple)" }} />
              Shared attachments
            </h2>
            <p className="wm-section-sub">Documents and images exchanged in threads — every one filed in the vault (J-7).</p>
          </div>
          <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setVaultOpen(true)}>
            Open all attachments
            <i className="bi bi-arrow-right" aria-hidden="true" />
          </button>
        </div>
        <div className="row g-2">
          {attachments.slice(0, 6).map((file) => (
            <div className="col-12 col-md-6 col-xl-4" key={file.id}>
              <div className="wm-card p-3 h-100 d-flex flex-column">
                <div className="d-flex align-items-start gap-2">
                  <i className="bi bi-file-earmark-text" aria-hidden="true" style={{ color: "var(--brand-primary)", fontSize: "1.125rem" }} />
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: "0.8125rem", overflow: "hidden", textOverflow: "ellipsis" }}>{file.name}</div>
                    <div className="wm-num wm-muted" style={{ fontSize: "0.6875rem" }}>
                      {file.ref} · {file.size}
                    </div>
                  </div>
                  <span className="wm-chip wm-chip--neutral ms-auto">{file.folder}</span>
                </div>
                <div className="wm-muted mt-2" style={{ fontSize: "0.6875rem" }}>
                  {file.thread} · {file.at}
                </div>
                <div className="d-flex flex-wrap gap-1 mt-auto pt-2">
                  <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setPreviewName(file.name)}>
                    Preview
                  </button>
                  <Link href="/app/documents" className="wm-btn wm-btn--ghost wm-btn--sm">
                    Vault
                    <i className="bi bi-arrow-right" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* S7 — CHANNEL PREFERENCES ---------------------------------------- */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="prefs-heading">
        <div className="wm-section-head">
          <div>
            <h2 className="wm-section-title" id="prefs-heading">
              <i className="bi bi-sliders" aria-hidden="true" style={{ color: "var(--brand-primary)" }} />
              Channel preference
            </h2>
            <p className="wm-section-sub">Choose how each thread class reaches you. SOS is never muted.</p>
          </div>
          <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => setPrefsOpen(true)}>
            <i className="bi bi-pencil" aria-hidden="true" />
            Edit routing
          </button>
        </div>
        <div className="table-responsive">
          <table className="wm-table align-middle">
            <caption className="visually-hidden">Notification channel preference per thread class</caption>
            <thead>
              <tr>
                <th scope="col">Thread class</th>
                <th scope="col">Channels</th>
                <th scope="col">Quiet hours</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {preferences.map((preference) => (
                <tr key={preference.id}>
                  <td data-label="Thread class">
                    <span className="wm-chip" style={chipStyle(threadClassMeta[preference.threadClass].tone)}>
                      {threadClassMeta[preference.threadClass].label}
                    </span>
                    <div className="wm-muted" style={{ fontSize: "0.6875rem" }}>
                      {preference.label}
                    </div>
                  </td>
                  <td data-label="Channels">
                    <div className="d-flex flex-wrap gap-1">
                      {preference.channels.map((channel) => (
                        <span key={channel} className="wm-chip wm-chip--neutral">
                          {channel}
                        </span>
                      ))}
                    </div>
                  </td>
                  <td data-label="Quiet hours" className="wm-num" style={{ fontSize: "0.75rem" }}>
                    {preference.quietHours}
                  </td>
                  <td data-label="Actions">
                    <div className="d-flex flex-wrap gap-1 justify-content-end">
                      <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setPrefsOpen(true)}>
                        Edit
                      </button>
                      <Link href="/app/settings" className="wm-btn wm-btn--ghost wm-btn--sm">
                        Settings
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
              <tr>
                <td data-label="Thread class">
                  <span className="wm-chip" style={chipStyle("--brand-info")}>
                    Broadcast inbox
                  </span>
                  <div className="wm-muted" style={{ fontSize: "0.6875rem" }}>
                    Mass comms and advisories
                  </div>
                </td>
                <td data-label="Channels">
                  <div className="d-flex flex-wrap gap-1">
                    {["In-app", "SMS"].map((channel) => (
                      <span key={channel} className="wm-chip wm-chip--neutral">
                        {channel}
                      </span>
                    ))}
                  </div>
                </td>
                <td data-label="Quiet hours" className="wm-num" style={{ fontSize: "0.75rem" }}>
                  21:00 – 07:00
                </td>
                <td data-label="Actions">
                  <div className="d-flex flex-wrap gap-1 justify-content-end">
                    <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setPrefsOpen(true)}>
                      Edit
                    </button>
                    <Link href="/app/settings" className="wm-btn wm-btn--ghost wm-btn--sm">
                      Settings
                    </Link>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* S8 — ARCHIVED + SEARCH + DELIVERY LOG --------------------------- */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="archive-heading">
        <div className="wm-section-head">
          <div>
            <h2 className="wm-section-title" id="archive-heading">
              <i className="bi bi-archive" aria-hidden="true" style={{ color: "var(--text-secondary)" }} />
              Archived &amp; delivery log
            </h2>
            <p className="wm-section-sub">Resolved and archived threads stay searchable. Delivery state is logged per channel.</p>
          </div>
          <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setSearchOpen(true)}>
            <i className="bi bi-search" aria-hidden="true" />
            Search all
          </button>
        </div>

        <div className="row g-3">
          <div className="col-12 col-lg-6">
            <div className="wm-label mb-1">Archived threads</div>
            <div className="d-flex flex-column gap-2">
              {threads
                .filter((thread) => thread.archived)
                .map((thread) => (
                  <button
                    key={thread.id}
                    type="button"
                    className="d-flex flex-wrap align-items-center gap-2 p-2 px-3 text-start wm-card wm-hover-lift"
                    onClick={() => selectThread(thread.id)}
                  >
                    <i className={`bi ${threadClassMeta[thread.kind].icon}`} aria-hidden="true" style={{ color: `var(${threadClassMeta[thread.kind].tone})` }} />
                    <span className="flex-grow-1" style={{ minWidth: 0 }}>
                      <span style={{ display: "block", fontWeight: 600, fontSize: "0.8125rem" }}>{thread.title}</span>
                      <span className="wm-muted" style={{ fontSize: "0.6875rem" }}>
                        {thread.lastAt} · {thread.status}
                      </span>
                    </span>
                    <i className="bi bi-arrow-right" aria-hidden="true" />
                  </button>
                ))}
              {threads.filter((thread) => thread.archived).length === 0 ? (
                <p className="wm-muted mb-0" style={{ fontSize: "0.8125rem" }}>
                  No archived threads.
                </p>
              ) : null}
            </div>
          </div>
          <div className="col-12 col-lg-6">
            <div className="wm-label mb-1">Broadcast delivery log</div>
            <div className="table-responsive">
              <table className="wm-table">
                <thead>
                  <tr>
                    <th scope="col">Broadcast</th>
                    <th scope="col">Channels</th>
                    <th scope="col">Delivery</th>
                    <th scope="col">Cost</th>
                  </tr>
                </thead>
                <tbody>
                  {deliveryLog.map((broadcast) => (
                    <tr key={broadcast.id}>
                      <td data-label="Broadcast" style={{ fontSize: "0.75rem" }}>
                        {broadcast.title}
                      </td>
                      <td data-label="Channels" style={{ fontSize: "0.75rem" }}>
                        {broadcast.channels.join(" · ")}
                      </td>
                      <td data-label="Delivery">
                        <span className="wm-chip wm-chip--dot" style={chipStyle(broadcast.delivery === "delivered" ? "--brand-secondary" : "--brand-info")}>
                          {broadcast.delivery}
                        </span>
                      </td>
                      <td data-label="Cost" className="wm-num" style={{ fontSize: "0.75rem" }}>
                        KES {broadcast.costKes.toFixed(1)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="mb-0 wm-muted" style={{ fontSize: "0.6875rem" }}>
              <span className="wm-sim-badge me-1">SIMULATED</span> Costs are estimates for the real SMS/WhatsApp rails.
            </p>
          </div>
        </div>
      </section>

      {/* ————— overlays ————— */}
      <ComposeModal
        open={compose.open}
        onClose={() => setCompose({ ...compose, open: false })}
        kind={compose.kind}
        prefill={compose.prefill}
        title={compose.title}
        onCreated={(threadTitle) => {
          setThreads((current) => [
            {
              id: `th-new-${Date.now()}`,
              ref: `WM-CS-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 8999)}`,
              kind: compose.kind,
              title: threadTitle,
              subtitle: "New thread · assigned to a case handler",
              participants: ["WORKMO", "Oscar Kipkania"],
              channel: "In-app",
              status: "open",
              unread: 0,
              lastAt: "just now · EAT",
              lastPreview: "Thread created.",
              priority: "normal",
              archived: false,
              slaLabel: "Replies within 4 working hours",
            },
            ...current,
          ]);
        }}
      />

      <AttachModal
        open={attachOpen}
        onClose={() => setAttachOpen(false)}
        attachments={vaultAttachments}
        selected={attached}
        onApply={(ids) => {
          setAttached(ids);
          toast.push(`${ids.length} attachment(s) ready to send.`, "info");
        }}
      />

      <ThreadInfoDrawer
        thread={activeThread ?? null}
        open={infoOpen}
        onClose={() => setInfoOpen(false)}
        onPreferences={() => {
          setInfoOpen(false);
          setPrefsOpen(true);
        }}
        onResolve={() => {
          setThreads((current) =>
            current.map((thread) => (thread.id === activeThread?.id ? { ...thread, status: "resolved" as const } : thread)),
          );
          setInfoOpen(false);
          toast.push("Thread marked resolved. It stays searchable and can be reopened any time.", "success");
        }}
        onArchive={() => {
          setThreads((current) =>
            current.map((thread) => (thread.id === activeThread?.id ? { ...thread, archived: true } : thread)),
          );
          setInfoOpen(false);
          toast.push("Thread archived — find it under Archived & delivery log.", "info");
        }}
        onLinked={() => {
          setInfoOpen(false);
          toast.push("Linked case opened in the relevant dashboard page.", "info");
          window.location.href = activeThread?.kind === "sos" ? "/app/sos" : "/app/status";
        }}
      />

      <ChannelPreferencesModal
        open={prefsOpen}
        onClose={() => setPrefsOpen(false)}
        preferences={preferences}
        threadClass={activeThread?.kind ?? "support"}
      />

      <BroadcastModal
        open={Boolean(broadcastOpen)}
        onClose={() => setBroadcastOpen(null)}
        broadcast={broadcastOpen}
        onRead={() => {
          if (broadcastOpen) void toggleBroadcastRead(broadcastOpen);
          setBroadcastOpen(null);
        }}
      />

      <AttachmentVaultModal
        open={vaultOpen}
        onClose={() => setVaultOpen(false)}
        attachments={attachments}
        onOpenDoc={(name) => {
          setVaultOpen(false);
          setPreviewName(name);
        }}
      />

      <AttachmentPreviewModal open={Boolean(previewName)} onClose={() => setPreviewName(null)} name={previewName ?? ""} />

      <MessageDetailModal
        open={Boolean(messageDetail)}
        onClose={() => setMessageDetail(null)}
        message={messageDetail}
        onCopy={async () => {
          if (messageDetail && typeof navigator !== "undefined" && navigator.clipboard) {
            try {
              await navigator.clipboard.writeText(messageDetail.body);
              toast.push("Message copied to clipboard.", "success");
            } catch {
              toast.push("Copy blocked by the browser — select the text manually.", "warn");
            }
          }
        }}
      />

      <SearchThreadsModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        onApply={(value, includeArchived) => {
          setSearchQuery(value);
          setShowArchived(includeArchived);
          toast.push(value ? `Searching conversations for “${value}”.` : "Search cleared — showing all threads.", "info");
        }}
      />

      <ReportContactModal open={reportOpen} onClose={() => setReportOpen(false)} />
    </div>
  );
}
