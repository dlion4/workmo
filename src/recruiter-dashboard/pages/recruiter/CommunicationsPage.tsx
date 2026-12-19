// src/pages/recruiter/CommunicationsPage.tsx — Page R-7: Communications (/recruiter/communications)
// Implements all 8 blueprint sections from workmoMO.md §9 + 13 deep-linkable overlays.
import { Fragment, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ATTACHMENT_LIBRARY,
  COMM_EVENT_DEFS,
  MOCK_CHANNEL_PREFS,
  QUICK_REPLIES,
  renderMergeFields,
} from "../../data/mockComms";
import { buildInviteUrl, fmtDate, maskPhone, memberInitials, relativeTime } from "../../data/format";
import { prefsSchema, replySchema, commsZodToMap } from "../../schemas/commsSchemas";
import { recruiterService } from "../../services/recruiterService";
import { useToast } from "../../hooks/useToast";
import type {
  CommAttachment,
  CommBroadcast,
  CommCategory,
  CommChannel,
  CommChannelPrefs,
  CommEventPref,
  CommTemplate,
  CommThread,
  OnboardingDraft,
  RecruiterRoute,
} from "../../types/workmo";
import { EmptyState, SimulatedBadge } from "../../components/shared/ChipsAndBadges";
import { ActionsMenu } from "../../components/shared/DataTable";
import { ChannelChip, CHANNEL_LABEL } from "./communications/ChannelChip";
import { ComposeWizardModal, type ComposePreset } from "./communications/ComposeWizardModal";
import { BROADCAST_META, CommsDrawers } from "./communications/CommsDrawers";
import { CommsModals } from "./communications/CommsModals";

const CATEGORY_TABS: { id: "all" | CommCategory; label: string; icon: string }[] = [
  { id: "all", label: "All", icon: "bi-inbox" },
  { id: "recruit", label: "Recruits", icon: "bi-people" },
  { id: "support", label: "Support", icon: "bi-life-preserver" },
  { id: "finance", label: "Finance", icon: "bi-cash-coin" },
  { id: "broadcast", label: "Team", icon: "bi-megaphone" },
];

const CATEGORY_AVATAR: Record<CommCategory, string> = {
  recruit: "",
  support: "wm-avatar--support",
  finance: "wm-avatar--finance",
  broadcast: "wm-avatar--broadcast",
};

function hl(text: string, q: string): ReactNode {
  const needle = q.trim();
  if (!needle) return text;
  const idx = text.toLowerCase().indexOf(needle.toLowerCase());
  if (idx < 0) return text;
  return (
    <Fragment>
      {text.slice(0, idx)}
      <mark className="wm-hl">{text.slice(idx, idx + needle.length)}</mark>
      {text.slice(idx + needle.length)}
    </Fragment>
  );
}

export function CommunicationsPage({
  draft,
  urlParams,
  setUrlParams,
  onNavigate,
}: {
  draft: OnboardingDraft;
  urlParams: Record<string, string>;
  setUrlParams: (patch: Record<string, string | null | undefined>, replace?: boolean) => void;
  onNavigate: (route: RecruiterRoute, params?: Record<string, string>) => void;
}) {
  const { pushToast } = useToast();
  const queryClient = useQueryClient();

  /* ── Queries (240–560ms simulated latency) ── */
  const threadsQuery = useQuery({ queryKey: ["r7-threads"], queryFn: () => recruiterService.listThreads() });
  const broadcastsQuery = useQuery({ queryKey: ["r7-broadcasts"], queryFn: () => recruiterService.listBroadcasts() });
  const templatesQuery = useQuery({ queryKey: ["r7-templates"], queryFn: () => recruiterService.listTemplates() });
  const prefsQuery = useQuery({ queryKey: ["r7-prefs"], queryFn: () => recruiterService.getChannelPrefs() });
  const leadsQuery = useQuery({ queryKey: ["r7-recruits"], queryFn: () => recruiterService.listRecruits() });

  const threads: CommThread[] = threadsQuery.data ?? [];
  const broadcasts: CommBroadcast[] = broadcastsQuery.data ?? [];
  const templates: CommTemplate[] = templatesQuery.data ?? [];
  const leads = leadsQuery.data ?? [];

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["r7-threads"] });
    queryClient.invalidateQueries({ queryKey: ["r7-broadcasts"] });
    queryClient.invalidateQueries({ queryKey: ["r7-templates"] });
  };

  /* ── URL-driven state ── */
  const cat = (urlParams.cat ?? "all") as "all" | CommCategory;
  const q = urlParams.q ?? "";
  const threadParam = urlParams.thread ?? "";
  const bcFilter = urlParams.bc ?? "all";
  const tkFilter = urlParams.tk ?? "all";
  const composeOpen = urlParams.compose === "1";
  const activeModal = urlParams.modal ?? "";
  const broadcastParam = urlParams.broadcast ?? "";
  const templateParam = urlParams.template ?? "";
  const infoParam = urlParams.info ?? "";
  const targetParam = urlParams.target ?? "";

  const setFilter = (patch: Record<string, string | null>) => setUrlParams(patch, true);

  const composePreset: ComposePreset = {
    kind: (urlParams.kind as CommCategory | undefined) || undefined,
    to: urlParams.to || undefined,
    subject: urlParams.subj || undefined,
    templateId: urlParams.tpl || undefined,
    body: urlParams.body || undefined,
  };

  const openCompose = (preset: Record<string, string> = {}, step = 1) =>
    setUrlParams({
      compose: "1",
      step: String(step),
      kind: preset.kind ?? null,
      to: preset.to ?? null,
      subj: preset.subject ?? null,
      tpl: preset.templateId ?? null,
      body: preset.body ?? null,
      modal: null,
      broadcast: null,
      template: null,
      info: null,
    });
  const closeCompose = () =>
    setUrlParams({ compose: null, step: null, kind: null, to: null, subj: null, tpl: null, body: null });
  const openModal = (name: string, extra: Record<string, string> = {}) =>
    setUrlParams({
      modal: name,
      target: extra.target ?? targetParam ?? null,
      att: extra.att ?? null,
      compose: null,
      step: null,
    });
  const closeModal = () => setUrlParams({ modal: null, target: null, att: null });
  const openBroadcast = (id: string) =>
    setUrlParams({ broadcast: id, tab: "message", template: null, info: null, modal: null, compose: null });
  const openTemplate = (id: string) =>
    setUrlParams({ template: id, tab: "preview", broadcast: null, info: null, modal: null, compose: null });
  const openInfo = (id: string) =>
    setUrlParams({ info: id, tab: "overview", broadcast: null, template: null, modal: null, compose: null });

  /* ── Derived data ── */
  const unreadThreads = threads.filter((t) => !t.archived && t.unread > 0);
  const unreadMessages = unreadThreads.reduce((s, t) => s + t.unread, 0);
  const unreadBroadcasts = broadcasts.filter((b) => !b.read).length;
  const archivedThreads = threads.filter((t) => t.archived);

  const visibleThreads = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return threads
      .filter((t) => !t.archived)
      .filter((t) => cat === "all" || t.category === cat)
      .filter((t) => {
        if (!needle) return true;
        const hay = `${t.subject} ${t.participantName} ${t.participantRef ?? ""} ${t.messages.map((m) => m.body).join(" ")}`.toLowerCase();
        return hay.includes(needle);
      })
      .sort((a, b) => Number(b.pinned) - Number(a.pinned) || Date.parse(b.lastAt) - Date.parse(a.lastAt));
  }, [threads, cat, q]);

  const catCounts = useMemo(() => {
    const live = threads.filter((t) => !t.archived);
    return {
      all: live.length,
      recruit: live.filter((t) => t.category === "recruit").length,
      support: live.filter((t) => t.category === "support").length,
      finance: live.filter((t) => t.category === "finance").length,
      broadcast: live.filter((t) => t.category === "broadcast").length,
    } as Record<string, number>;
  }, [threads]);

  const catUnread = useMemo(() => {
    const live = threads.filter((t) => !t.archived);
    const r: Record<string, number> = { all: 0, recruit: 0, support: 0, finance: 0, broadcast: 0 };
    for (const t of live) {
      r[t.category] += t.unread;
      r.all += t.unread;
    }
    return r;
  }, [threads]);

  const activeThread: CommThread | null =
    threads.find((t) => t.id === threadParam) ?? (threadParam ? null : visibleThreads[0] ?? null);

  const infoThread = infoParam ? threads.find((t) => t.id === infoParam) ?? null : null;
  const targetThread = targetParam ? threads.find((t) => t.id === targetParam) ?? null : null;
  const targetTemplate = targetParam ? templates.find((t) => t.id === targetParam) ?? null : null;
  const drawerBroadcast = broadcastParam ? broadcasts.find((b) => b.id === broadcastParam) ?? null : null;
  const drawerTemplate = templateParam ? templates.find((t) => t.id === templateParam) ?? null : null;

  const filteredBroadcasts = useMemo(
    () =>
      broadcasts.filter((b) => {
        if (bcFilter === "all") return true;
        if (bcFilter === "unread") return !b.read;
        if (bcFilter === "saved") return b.saved;
        return b.category === bcFilter;
      }),
    [broadcasts, bcFilter]
  );

  const filteredTemplates = useMemo(
    () =>
      templates
        .filter((t) => tkFilter === "all" || (tkFilter === "fav" ? t.favorite : t.kind === tkFilter))
        .sort((a, b) => Number(b.favorite) - Number(a.favorite) || b.usageCount - a.usageCount),
    [templates, tkFilter]
  );

  /* ── Search results (S8) ── */
  const search = useMemo(() => {
    const needle = q.trim().toLowerCase();
    if (!needle) return null;
    const threadHits = threads
      .map((t) => {
        const m = t.messages.find((x) => x.body.toLowerCase().includes(needle));
        const metaHit = `${t.subject} ${t.participantName}`.toLowerCase().includes(needle);
        return m || metaHit ? { t, snippet: m?.body ?? t.subject } : null;
      })
      .filter((x): x is { t: CommThread; snippet: string } => Boolean(x));
    const bcHits = broadcasts.filter((b) => `${b.title} ${b.body}`.toLowerCase().includes(needle));
    const tplHits = templates.filter((t) => `${t.title} ${t.body}`.toLowerCase().includes(needle));
    return { threadHits, bcHits, tplHits, total: threadHits.length + bcHits.length + tplHits.length };
  }, [q, threads, broadcasts, templates]);

  /* ── Thread view state ── */
  const [replyBody, setReplyBody] = useState("");
  const [replyChannel, setReplyChannel] = useState<CommChannel>("whatsapp");
  const [replyAtt, setReplyAtt] = useState<CommAttachment[]>([]);
  const [attPick, setAttPick] = useState("");
  const [replyError, setReplyError] = useState("");
  const [sending, setSending] = useState(false);
  const bubblesRef = useRef<HTMLDivElement | null>(null);
  const viewRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (activeThread) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- zip original pattern (workmo-recruiter-dashboard-build (2).zip)
      setReplyChannel(activeThread.channel === "call" || activeThread.channel === "email" ? "inapp" : activeThread.channel);
      setReplyBody("");
      setReplyAtt([]);
      setReplyError("");
      setAttPick("");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeThread?.id]);

  useEffect(() => {
    const el = bubblesRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [activeThread?.id, activeThread?.messages.length]);

  const selectThread = async (t: CommThread) => {
    setFilter({ thread: t.id });
    if (t.unread > 0) {
      await recruiterService.markThreadReadSimulated(t.id, false);
      invalidate();
    }
    if (window.innerWidth < 1200) {
      window.setTimeout(() => viewRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
    }
  };

  const sendReply = async () => {
    if (!activeThread) return;
    const parsed = replySchema.safeParse({ body: replyBody });
    if (!parsed.success) {
      setReplyError(commsZodToMap(parsed.error).body ?? "Type a reply");
      return;
    }
    setReplyError("");
    setSending(true);
    try {
      const res = await recruiterService.sendThreadMessageSimulated({
        threadId: activeThread.id,
        body: replyBody,
        channel: replyChannel,
        attachments: replyAtt,
      });
      invalidate();
      setReplyBody("");
      setReplyAtt([]);
      pushToast(
        "info",
        replyChannel === "inapp" ? `Delivered in-app (${res.ref})` : `SIMULATED ${replyChannel.toUpperCase()} queued (${res.ref})`,
        `${activeThread.participantName} — not marked as sent to a real phone.`
      );
      if (activeThread.category !== "broadcast") {
        const id = activeThread.id;
        const name = activeThread.participantName;
        window.setTimeout(async () => {
          const reply = await recruiterService.simulateInboundReply(id);
          if (reply) {
            invalidate();
            pushToast("info", `New reply from ${name} (SIMULATED)`, reply.message.body.slice(0, 90));
          }
        }, 3200);
      }
    } finally {
      setSending(false);
    }
  };

  const handleSent = (thread: CommThread, wantsReply: boolean) => {
    invalidate();
    setFilter({ thread: thread.id });
    if (wantsReply) {
      window.setTimeout(async () => {
        const reply = await recruiterService.simulateInboundReply(thread.id);
        if (reply) {
          invalidate();
          pushToast("info", `New reply from ${thread.participantName} (SIMULATED)`, reply.message.body.slice(0, 90));
        }
      }, 3600);
    }
  };

  /* ── Channel preferences (S7) ── */
  const [prefs, setPrefs] = useState<CommChannelPrefs>(MOCK_CHANNEL_PREFS);
  const [prefsDirty, setPrefsDirty] = useState(false);
  const [prefsErrors, setPrefsErrors] = useState<Record<string, string>>({});
  const [savingPrefs, setSavingPrefs] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- zip original pattern (workmo-recruiter-dashboard-build (2).zip)
    if (prefsQuery.data && !prefsDirty) setPrefs(prefsQuery.data);
  }, [prefsQuery.data, prefsDirty]);

  const togglePref = (key: string, ch: keyof CommEventPref) => {
    setPrefs((p) => ({ ...p, matrix: { ...p.matrix, [key]: { ...p.matrix[key], [ch]: !p.matrix[key][ch] } } }));
    setPrefsDirty(true);
  };

  const moveChain = (idx: number, dir: -1 | 1) => {
    setPrefs((p) => {
      const chain = [...p.fallbackChain];
      const j = idx + dir;
      if (j < 0 || j >= chain.length) return p;
      [chain[idx], chain[j]] = [chain[j], chain[idx]];
      return { ...p, fallbackChain: chain };
    });
    setPrefsDirty(true);
  };

  const savePrefs = async () => {
    const parsed = prefsSchema.safeParse({
      quietStart: prefs.quietStart,
      quietEnd: prefs.quietEnd,
      quietHoursEnabled: prefs.quietHoursEnabled,
      smsDailyCap: prefs.smsDailyCap,
    });
    if (!parsed.success) {
      setPrefsErrors(commsZodToMap(parsed.error));
      pushToast("warning", "Check channel preferences", parsed.error.issues[0]?.message ?? "Invalid values");
      return;
    }
    const critical = ["commission.credit", "payout.settled"].find((k) => {
      const e = prefs.matrix[k];
      return !(e.inapp || e.whatsapp || e.sms || e.email);
    });
    if (critical) {
      const def = COMM_EVENT_DEFS.find((d) => d.key === critical);
      setPrefsErrors({ matrix: `"${def?.label}" needs at least one channel.` });
      pushToast("warning", "Keep money alerts on", `"${def?.label}" needs at least one channel.`);
      return;
    }
    setPrefsErrors({});
    setSavingPrefs(true);
    try {
      const saved = await recruiterService.saveChannelPrefsSimulated(prefs);
      setPrefs(saved);
      setPrefsDirty(false);
      queryClient.invalidateQueries({ queryKey: ["r7-prefs"] });
      pushToast("success", "Channel preferences saved", `Quiet hours ${saved.quietHoursEnabled ? `${saved.quietStart}–${saved.quietEnd} EAT` : "off"} · SMS cap ${saved.smsDailyCap}/day.`);
    } finally {
      setSavingPrefs(false);
    }
  };

  /* ── Quick-action presets ── */
  const firstFollowUpLead = leads.find((l) => !l.archived && ["inactive", "pending", "new"].includes(l.status));

  const loading = threadsQuery.isLoading;
  const activeIsPinned = activeThread?.pinned ?? false;
  const quickReplies = activeThread ? QUICK_REPLIES[activeThread.category] : [];

  return (
    <div className="page-recr-communications">
      {/* ══ S1 — HEADER + COMPOSE ══ */}
      <section aria-labelledby="r7-hero-heading" className="wm-comms-hero mb-4">
        <div className="row g-3 align-items-center">
          <div className="col-12 col-xl-7">
            <div className="d-flex align-items-center gap-2 flex-wrap mb-2">
              <span className="wm-comms-hero__pill">
                <i className="bi bi-chat-dots-fill" />
                R-7 · Communications
              </span>
              <SimulatedBadge label="WhatsApp · SMS · In-app (SIM)" />
            </div>
            <h1 id="r7-hero-heading" className="h3 fw-bold text-white mb-1">
              One Inbox for Recruits, Support &amp; Finance
            </h1>
            <p className="text-white-50 small mb-3" style={{ maxWidth: 580 }}>
              Follow up with recruits, ask Finance about payouts, and read WORKMO broadcasts. Every send is clearly marked <strong className="text-white">SIMULATED</strong> in Phase 1 — never faked as delivered.
            </p>
            <div className="d-flex gap-2 flex-wrap">
              <button type="button" className="wm-btn wm-btn-accent" onClick={() => openCompose()}>
                <i className="bi bi-pencil-square" />
                Compose
              </button>
              <button type="button" className="wm-btn wm-btn-secondary" onClick={() => openModal("mark-all")}>
                <i className="bi bi-check2-all" />
                Mark all read
              </button>
              <button type="button" className="wm-btn wm-btn-ghost text-white border-white border-opacity-25" onClick={() => openModal("test-send")}>
                <i className="bi bi-broadcast" />
                Test channel
              </button>
            </div>
          </div>
          <div className="col-12 col-xl-5">
            <div className="d-flex gap-2 flex-wrap justify-content-xl-end">
              <div className="wm-hero-stat">
                <div className="text-white-50 text-uppercase" style={{ fontSize: "0.62rem", letterSpacing: "0.06em" }}>Unread messages</div>
                <div className="fw-bold wm-font-display fs-4 wm-tabular" style={{ color: "var(--brand-accent)" }}>{unreadMessages}</div>
              </div>
              <div className="wm-hero-stat">
                <div className="text-white-50 text-uppercase" style={{ fontSize: "0.62rem", letterSpacing: "0.06em" }}>Unread broadcasts</div>
                <div className="fw-bold wm-font-display fs-4 wm-tabular text-white">{unreadBroadcasts}</div>
              </div>
              <div className="wm-hero-stat">
                <div className="text-white-50 text-uppercase" style={{ fontSize: "0.62rem", letterSpacing: "0.06em" }}>Open threads</div>
                <div className="fw-bold wm-font-display fs-4 wm-tabular text-white">{catCounts.all ?? 0}</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ══ S2 + S3 — THREADS + THREAD VIEW ══ */}
      <div className="row g-3 mb-4">
        <section aria-labelledby="r7-threads-heading" className="col-12 col-xl-5">
          <div className="wm-card p-3 h-100">
            <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3">
              <div>
                <h2 id="r7-threads-heading" className="h6 fw-bold mb-0">S2 · Threads</h2>
                <span className="text-secondary small wm-tabular">{visibleThreads.length} conversation{visibleThreads.length === 1 ? "" : "s"}</span>
              </div>
              <button type="button" className="wm-btn wm-btn-primary wm-btn-sm" onClick={() => openCompose()}>
                <i className="bi bi-plus-lg" />
                New
              </button>
            </div>

            <div className="wm-mini-tabs mb-3" role="tablist" aria-label="Thread categories">
              {CATEGORY_TABS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  role="tab"
                  aria-selected={cat === c.id}
                  className={`wm-mini-tab ${cat === c.id ? "is-active" : ""}`}
                  onClick={() => setFilter({ cat: c.id === "all" ? null : c.id, thread: null })}
                >
                  <i className={`bi ${c.icon}`} />
                  {c.label}
                  <span className={`wm-mini-tab__count ${catUnread[c.id] > 0 ? "wm-mini-tab__count--unread" : ""}`}>
                    {catUnread[c.id] > 0 ? catUnread[c.id] : catCounts[c.id] ?? 0}
                  </span>
                </button>
              ))}
            </div>

            <div className="position-relative mb-3">
              <i className="bi bi-search position-absolute text-secondary" style={{ left: 11, top: "50%", transform: "translateY(-50%)", fontSize: "0.84rem" }} />
              <input
                type="search"
                className="wm-input"
                style={{ paddingLeft: 34 }}
                placeholder="Search names, subjects, messages…"
                value={q}
                aria-label="Search threads"
                onChange={(e) => setFilter({ q: e.target.value || null })}
              />
            </div>

            {loading ? (
              <div className="d-flex flex-column gap-2 placeholder-glow">
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="wm-card-muted" style={{ height: 68, borderRadius: 12 }} />
                ))}
              </div>
            ) : visibleThreads.length === 0 ? (
              <EmptyState
                icon="bi-chat-square"
                title="No conversations match"
                description="Try another tab, clear the search, or compose a fresh message."
                actionLabel="Compose message"
                onAction={() => openCompose()}
              />
            ) : (
              <div className="wm-thread-list">
                {visibleThreads.map((t) => {
                  const last = t.messages[t.messages.length - 1];
                  return (
                    <button
                      key={t.id}
                      type="button"
                      className={`wm-thread-item wm-cat--${t.category} ${activeThread?.id === t.id ? "is-active" : ""} ${t.unread > 0 ? "is-unread" : ""}`}
                      onClick={() => selectThread(t)}
                    >
                      <span className={`wm-avatar ${CATEGORY_AVATAR[t.category]}`}>{memberInitials(t.participantName)}</span>
                      <span className="flex-grow-1 min-w-0">
                        <span className="d-flex align-items-center justify-content-between gap-2">
                          <span className="wm-thread-name small text-truncate d-flex align-items-center gap-1">
                            {t.pinned && <i className="bi bi-pin-angle-fill text-warning" />}
                            {hl(t.participantName, q)}
                          </span>
                          <span className="text-secondary wm-tabular flex-shrink-0" style={{ fontSize: "0.66rem" }}>
                            {relativeTime(t.lastAt)}
                          </span>
                        </span>
                        <span className="d-block text-truncate fw-semibold" style={{ fontSize: "0.74rem" }}>
                          {hl(t.subject, q)}
                        </span>
                        <span className="d-flex align-items-center justify-content-between gap-2 mt-1">
                          <span className="text-secondary text-truncate" style={{ fontSize: "0.72rem" }}>
                            {last.direction === "outbound" ? "You: " : ""}
                            {last.body}
                          </span>
                          <span className="d-flex align-items-center gap-1 flex-shrink-0">
                            <ChannelChip channel={t.channel} />
                            {t.unread > 0 && <span className="wm-unread-badge">{t.unread}</span>}
                          </span>
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        <section aria-labelledby="r7-view-heading" className="col-12 col-xl-7" ref={viewRef}>
          <div className="wm-card p-3 h-100 wm-thread-view">
            <h2 id="r7-view-heading" className="visually-hidden">S3 · Thread view</h2>
            {!activeThread ? (
              <div className="my-auto">
                <EmptyState
                  icon="bi-chat-left-text"
                  title="Select a conversation"
                  description="Pick a thread on the left to read the full history, reply, attach files or use quick replies."
                  actionLabel="Compose message"
                  onAction={() => openCompose()}
                />
              </div>
            ) : (
              <>
                <div className="d-flex align-items-start justify-content-between flex-wrap gap-2 mb-3">
                  <div className="d-flex align-items-center gap-2 min-w-0">
                    <span className={`wm-avatar ${CATEGORY_AVATAR[activeThread.category]}`}>{memberInitials(activeThread.participantName)}</span>
                    <div className="min-w-0">
                      <div className="fw-bold text-truncate">{activeThread.participantName}</div>
                      <div className="text-secondary small text-truncate">
                        {activeThread.participantRole}
                        {activeThread.phone ? ` · ${maskPhone(activeThread.phone)}` : ""}
                      </div>
                    </div>
                  </div>
                  <div className="d-flex gap-1 flex-wrap align-items-center">
                    <ChannelChip channel={activeThread.channel} />
                    {activeThread.escalatedTo && (
                      <span className="wm-pill wm-pill--commission">
                        <i className="bi bi-arrow-up-right-circle" />
                        {activeThread.escalatedTo}
                      </span>
                    )}
                    <ActionsMenu
                      ariaLabel={`Actions for thread ${activeThread.id}`}
                      items={[
                        { label: "Thread details & files", icon: "bi-info-circle", tone: "primary", onClick: () => openInfo(activeThread.id) },
                        {
                          label: activeIsPinned ? "Unpin thread" : "Pin thread",
                          icon: "bi-pin-angle",
                          onClick: async () => {
                            await recruiterService.pinThread(activeThread.id, !activeIsPinned);
                            invalidate();
                            pushToast("success", activeIsPinned ? "Thread unpinned" : "Thread pinned", activeThread.subject);
                          },
                        },
                        {
                          label: "Mark as unread",
                          icon: "bi-envelope",
                          onClick: async () => {
                            await recruiterService.markThreadReadSimulated(activeThread.id, true);
                            invalidate();
                            pushToast("info", "Marked unread", activeThread.participantName);
                          },
                        },
                        { label: "Escalate to a desk", icon: "bi-arrow-up-right-circle", note: "Creates a simulated ticket", onClick: () => openModal("escalate", { target: activeThread.id }) },
                        ...(activeThread.leadId
                          ? [{ label: "Open recruit in R-3", icon: "bi-person-badge", onClick: () => onNavigate("/recruiter/recruits", { lead: activeThread.leadId! }) }]
                          : []),
                        { label: "Archive thread", icon: "bi-archive", tone: "danger" as const, note: "Requires reason", onClick: () => openModal("archive", { target: activeThread.id }) },
                      ]}
                    />
                  </div>
                </div>

                <div className="fw-semibold small mb-2 text-truncate" title={activeThread.subject}>
                  <i className="bi bi-chat-square-text me-1 text-primary" />
                  {activeThread.subject}
                </div>

                <div className="wm-bubbles" ref={bubblesRef} role="log" aria-live="polite" aria-label="Conversation messages">
                  {activeThread.messages.map((m) => (
                    <div
                      key={m.id}
                      className={`wm-bubble ${m.direction === "inbound" ? "wm-bubble--in" : m.direction === "outbound" ? "wm-bubble--out" : "wm-bubble--system"}`}
                    >
                      <div>{m.body}</div>
                      {(m.attachments ?? []).map((a) => (
                        <button key={a.id} type="button" className="wm-att-chip" onClick={() => openModal("attachment", { att: a.name, target: activeThread.id })}>
                          <i className="bi bi-paperclip" />
                          {a.name} <span className="text-secondary fw-normal">{a.sizeLabel}</span>
                        </button>
                      ))}
                      {m.direction !== "system" && (
                        <div className="wm-bubble__meta">
                          <i className={`bi ${m.channel === "whatsapp" ? "bi-whatsapp" : m.channel === "sms" ? "bi-chat-dots" : "bi-bell"}`} />
                          <span>{CHANNEL_LABEL(m.channel)}</span>
                          <span>·</span>
                          <span>{fmtDate(m.at, true)}</span>
                          {m.direction === "outbound" && (
                            <span>
                              · {m.status === "queued-sim" ? "SIMULATED queued" : m.status === "delivered-sim" ? "SIMULATED delivered" : m.status === "read-sim" ? "SIMULATED read" : m.status}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                <div className="d-flex gap-1 flex-wrap my-2" aria-label="Quick replies">
                  {quickReplies.map((qr) => (
                    <button key={qr} type="button" className="wm-quick-reply" onClick={() => setReplyBody(qr)}>
                      {qr.length > 44 ? `${qr.slice(0, 44)}…` : qr}
                    </button>
                  ))}
                </div>

                <div className="d-flex flex-column gap-2">
                  <textarea
                    rows={3}
                    className={`wm-textarea ${replyError ? "is-invalid" : ""}`}
                    placeholder={`Reply to ${activeThread.participantName.split(" ")[0]}…`}
                    value={replyBody}
                    aria-label="Reply message"
                    onChange={(e) => {
                      setReplyBody(e.target.value);
                      if (replyError) setReplyError("");
                    }}
                  />
                  {replyError && <div className="wm-form-error">{replyError}</div>}

                  {replyAtt.length > 0 && (
                    <div className="d-flex gap-1 flex-wrap">
                      {replyAtt.map((a) => (
                        <span key={a.id} className="wm-att-chip" style={{ cursor: "default" }}>
                          <i className="bi bi-file-earmark" />
                          {a.name}
                          <button type="button" className="btn-close" style={{ fontSize: "0.55rem" }} aria-label={`Remove ${a.name}`} onClick={() => setReplyAtt((p) => p.filter((x) => x.id !== a.id))} />
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="d-flex align-items-center justify-content-between flex-wrap gap-2">
                    <div className="d-flex gap-2 flex-wrap align-items-center">
                      <select className="wm-select py-1 px-2" style={{ width: "auto", fontSize: "0.8rem" }} aria-label="Reply channel" value={replyChannel} onChange={(e) => setReplyChannel(e.target.value as CommChannel)}>
                        {(["whatsapp", "sms", "inapp"] as CommChannel[]).map((c) => (
                          <option key={c} value={c}>{CHANNEL_LABEL(c)}</option>
                        ))}
                      </select>
                      <select className="wm-select py-1 px-2" style={{ width: "auto", maxWidth: 170, fontSize: "0.8rem" }} aria-label="Attach a file" value={attPick} onChange={(e) => setAttPick(e.target.value)}>
                        <option value="">Attach file…</option>
                        {ATTACHMENT_LIBRARY.filter((a) => !replyAtt.some((x) => x.id === a.id)).map((a) => (
                          <option key={a.id} value={a.id}>{a.name}</option>
                        ))}
                      </select>
                      <button
                        type="button"
                        className="wm-btn wm-btn-secondary wm-btn-sm"
                        disabled={!attPick}
                        onClick={() => {
                          const a = ATTACHMENT_LIBRARY.find((x) => x.id === attPick);
                          if (!a) return;
                          setReplyAtt((p) => [...p, { id: a.id, name: a.name, sizeLabel: a.sizeLabel, kind: a.kind }]);
                          setAttPick("");
                        }}
                      >
                        <i className="bi bi-paperclip" />
                      </button>
                    </div>
                    <button type="button" className="wm-btn wm-btn-primary" disabled={sending} onClick={sendReply}>
                      {sending && <span className="spinner-border spinner-border-sm" />}
                      <i className="bi bi-send" />
                      {replyChannel === "inapp" ? "Send in-app" : `Queue ${CHANNEL_LABEL(replyChannel)} (SIM)`}
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </section>
      </div>

      {/* ══ S4 — BROADCASTS ══ */}
      <section aria-labelledby="r7-bcast-heading" className="wm-card p-3 p-md-4 mb-4">
        <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3">
          <div>
            <h2 id="r7-bcast-heading" className="h6 fw-bold mb-0">S4 · Broadcast Inbox ({filteredBroadcasts.length})</h2>
            <span className="text-secondary small">Commission credit notices · policy updates · new jobs to pitch · training · safety</span>
          </div>
          <button type="button" className="wm-btn wm-btn-secondary wm-btn-sm" onClick={() => openModal("mark-all")}>
            <i className="bi bi-check2-all" />
            Mark all read ({unreadBroadcasts})
          </button>
        </div>

        <div className="wm-mini-tabs mb-3" role="tablist" aria-label="Broadcast filters">
          {[
            { id: "all", label: "All" },
            { id: "unread", label: `Unread (${unreadBroadcasts})` },
            { id: "saved", label: "Saved" },
            { id: "commission", label: "Commission" },
            { id: "policy", label: "Policy" },
            { id: "jobs", label: "Jobs" },
            { id: "training", label: "Training" },
            { id: "safety", label: "Safety" },
          ].map((f) => (
            <button key={f.id} type="button" role="tab" aria-selected={bcFilter === f.id} className={`wm-mini-tab ${bcFilter === f.id ? "is-active" : ""}`} onClick={() => setFilter({ bc: f.id === "all" ? null : f.id })}>
              {f.label}
            </button>
          ))}
        </div>

        {broadcastsQuery.isLoading ? (
          <div className="row g-3 placeholder-glow">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="col-12 col-md-6 col-xl-4"><div className="wm-card-muted" style={{ height: 150, borderRadius: 12 }} /></div>
            ))}
          </div>
        ) : filteredBroadcasts.length === 0 ? (
          <EmptyState icon="bi-megaphone" title="No broadcasts in this filter" description="Switch filters to see WORKMO notices." actionLabel="Show all" onAction={() => setFilter({ bc: null })} />
        ) : (
          <div className="row row-cols-1 row-cols-md-2 row-cols-xl-3 g-3">
            {filteredBroadcasts.slice(0, 9).map((b) => (
              <div key={b.id} className="col">
                <div className="position-relative h-100">
                  <button
                    type="button"
                    className={`wm-bcast-card wm-bc--${b.category} ${!b.read ? "is-unread" : ""}`}
                    onClick={async () => {
                      if (!b.read) {
                        await recruiterService.markBroadcastRead(b.id, true);
                        invalidate();
                      }
                      openBroadcast(b.id);
                    }}
                  >
                    <div className="d-flex justify-content-between align-items-center gap-2">
                      <span className={`wm-pill wm-pill--${b.category}`}>
                        <i className={`bi ${BROADCAST_META[b.category].icon}`} />
                        {BROADCAST_META[b.category].label}
                      </span>
                      {!b.read && <span className="wm-unread-dot" aria-label="Unread" />}
                    </div>
                    <div className="fw-semibold small">{hl(b.title, q)}</div>
                    <div className="text-secondary" style={{ fontSize: "0.78rem", lineHeight: 1.5 }}>
                      {b.body.length > 120 ? `${b.body.slice(0, 120)}…` : b.body}
                    </div>
                    <div className="d-flex justify-content-between align-items-center mt-auto pt-1 text-secondary" style={{ fontSize: "0.7rem" }}>
                      <span className="wm-tabular">{fmtDate(b.at)}</span>
                      <span className="d-flex gap-1">{b.channels.slice(0, 3).map((c) => <ChannelChip key={c} channel={c} />)}</span>
                    </div>
                  </button>
                  <button
                    type="button"
                    className="btn btn-link p-1 position-absolute text-decoration-none"
                    style={{ top: 38, right: 10, zIndex: 2 }}
                    aria-label={b.saved ? "Remove from saved" : "Save broadcast"}
                    onClick={async () => {
                      const res = await recruiterService.toggleBroadcastSaved(b.id);
                      invalidate();
                      pushToast("success", res.saved ? "Broadcast saved" : "Removed from saved", b.title);
                    }}
                  >
                    <i className={`bi ${b.saved ? "bi-bookmark-fill text-warning" : "bi-bookmark text-secondary"}`} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* ══ S5 — QUICK ACTIONS ══ */}
      <section aria-labelledby="r7-quick-heading" className="mb-4">
        <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-2">
          <h2 id="r7-quick-heading" className="h6 fw-bold mb-0">S5 · Quick Actions</h2>
          <span className="text-secondary small">Prefilled compose flows — every one opens the deep-linkable wizard</span>
        </div>
        <div className="row row-cols-1 row-cols-sm-2 row-cols-xl-4 g-3">
          <div className="col">
            <button
              type="button"
              className="wm-quick"
              onClick={() =>
                openCompose({
                  kind: "recruit",
                  to: firstFollowUpLead?.id ?? "",
                  templateId: "WM-TPL-005",
                })
              }
            >
              <span className="wm-quick__icon" style={{ background: "var(--brand-primary-soft)", color: "var(--brand-primary)" }}>
                <i className="bi bi-person-lines-fill" />
              </span>
              <span className="fw-bold small">Follow up with a recruit</span>
              <span className="text-secondary small">
                {firstFollowUpLead ? `Starts with ${firstFollowUpLead.name} (${firstFollowUpLead.status}) and the missing-ID reminder.` : "Pick a recruit and use a follow-up template."}
              </span>
            </button>
          </div>
          <div className="col">
            <button
              type="button"
              className="wm-quick"
              onClick={() =>
                openCompose({
                  kind: "finance",
                  subject: "Payout status query",
                  body: "Habari Finance, please confirm the settlement status of my latest payout (UAT28X9SIM) and the expected M-Pesa time.",
                })
              }
            >
              <span className="wm-quick__icon" style={{ background: "var(--brand-accent-soft)", color: "var(--text-on-accent)" }}>
                <i className="bi bi-cash-coin" />
              </span>
              <span className="fw-bold small">Ask finance about payout</span>
              <span className="text-secondary small">Opens a Finance Desk ticket with a prefilled payout query.</span>
            </button>
          </div>
          <div className="col">
            <button
              type="button"
              className="wm-quick"
              onClick={() =>
                openCompose({
                  kind: "broadcast",
                  subject: "Recruitment materials request",
                  body: "Habari team, please send updated posters, the Gulf eligibility cheatsheet and the Total Cover explainer for my county drive.",
                })
              }
            >
              <span className="wm-quick__icon" style={{ background: "var(--brand-purple-soft)", color: "var(--brand-purple)" }}>
                <i className="bi bi-megaphone" />
              </span>
              <span className="fw-bold small">Get recruitment materials</span>
              <span className="text-secondary small">Requests posters & guides from the Recruitment Team.</span>
            </button>
          </div>
          <div className="col">
            <button type="button" className="wm-quick" onClick={() => onNavigate("/recruiter/support")}>
              <span className="wm-quick__icon" style={{ background: "var(--brand-info-soft)", color: "var(--brand-info)" }}>
                <i className="bi bi-life-preserver" />
              </span>
              <span className="fw-bold small">Open Support Center (R-8)</span>
              <span className="text-secondary small">Raise a formal ticket, browse FAQs or request a payment-detail change.</span>
            </button>
          </div>
        </div>
      </section>

      {/* ══ S6 — TEMPLATES ══ */}
      <section aria-labelledby="r7-tpl-heading" className="wm-card p-3 p-md-4 mb-4">
        <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3">
          <div>
            <h2 id="r7-tpl-heading" className="h6 fw-bold mb-0">S6 · Message Templates ({filteredTemplates.length})</h2>
            <span className="text-secondary small">Recruit pitch · follow-up · invite — English &amp; Kiswahili, WhatsApp &amp; SMS</span>
          </div>
          <button type="button" className="wm-btn wm-btn-primary wm-btn-sm" onClick={() => openModal("template-edit", { target: "" })}>
            <i className="bi bi-plus-lg" />
            New template
          </button>
        </div>

        <div className="wm-mini-tabs mb-3" role="tablist" aria-label="Template kinds">
          {[
            { id: "all", label: "All" },
            { id: "fav", label: "★ Favourites" },
            { id: "pitch", label: "Pitch" },
            { id: "follow-up", label: "Follow-up" },
            { id: "invite", label: "Invite" },
          ].map((k) => (
            <button key={k.id} type="button" role="tab" aria-selected={tkFilter === k.id} className={`wm-mini-tab ${tkFilter === k.id ? "is-active" : ""}`} onClick={() => setFilter({ tk: k.id === "all" ? null : k.id })}>
              {k.label}
            </button>
          ))}
        </div>

        {templatesQuery.isLoading ? (
          <div className="row g-3 placeholder-glow">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="col-12 col-md-6 col-xl-4"><div className="wm-card-muted" style={{ height: 170, borderRadius: 12 }} /></div>
            ))}
          </div>
        ) : filteredTemplates.length === 0 ? (
          <EmptyState icon="bi-file-earmark-text" title="No templates here yet" description="Create your first template or switch the filter." actionLabel="New template" onAction={() => openModal("template-edit", { target: "" })} />
        ) : (
          <div className="row row-cols-1 row-cols-md-2 row-cols-xl-3 g-3">
            {filteredTemplates.map((t) => (
              <div key={t.id} className="col">
                <div className="wm-tpl-card">
                  <div className="d-flex justify-content-between align-items-start gap-2">
                    <div className="min-w-0">
                      <div className="fw-semibold small text-truncate">{hl(t.title, q)}</div>
                      <div className="d-flex gap-1 flex-wrap mt-1">
                        <span className="wm-pill wm-pill--muted text-capitalize">{t.kind}</span>
                        <span className="wm-pill wm-pill--muted">{t.language === "sw" ? "Kiswahili" : "English"}</span>
                        <ChannelChip channel={t.channel} />
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn btn-link p-0 text-decoration-none"
                      aria-label={t.favorite ? "Remove favourite" : "Add favourite"}
                      onClick={async () => {
                        await recruiterService.toggleTemplateFavorite(t.id);
                        invalidate();
                        pushToast("success", t.favorite ? "Removed from favourites" : "Added to favourites", t.title);
                      }}
                    >
                      <i className={`bi ${t.favorite ? "bi-star-fill text-warning" : "bi-star text-secondary"}`} />
                    </button>
                  </div>
                  <div className="wm-tpl-body">
                    {renderMergeFields(t.body, { name: "Brian", role: "your chosen job", refCode: draft.referralCode, link: "workmo.co.ke/apply" }).slice(0, 170)}
                    {t.body.length > 170 ? "…" : ""}
                  </div>
                  <div className="d-flex justify-content-between align-items-center gap-2 flex-wrap">
                    <span className="text-secondary wm-tabular" style={{ fontSize: "0.7rem" }}>
                      Used {t.usageCount}× · {relativeTime(t.updatedAt)}
                    </span>
                    <div className="d-flex gap-1">
                      <button type="button" className="wm-btn wm-btn-primary wm-btn-sm" onClick={() => openCompose({ kind: "recruit", templateId: t.id })}>
                        <i className="bi bi-send" />
                        Use
                      </button>
                      <button type="button" className="wm-btn wm-btn-secondary wm-btn-sm" onClick={() => openTemplate(t.id)}>
                        <i className="bi bi-eye" />
                      </button>
                      <ActionsMenu
                        ariaLabel={`Actions for template ${t.title}`}
                        items={[
                          { label: "Preview drawer", icon: "bi-window-sidebar", tone: "primary", onClick: () => openTemplate(t.id) },
                          { label: "Edit template", icon: "bi-pencil-square", onClick: () => openModal("template-edit", { target: t.id }) },
                          {
                            label: "Duplicate",
                            icon: "bi-files",
                            onClick: async () => {
                              const copy = await recruiterService.duplicateTemplate(t.id);
                              invalidate();
                              pushToast("success", "Template duplicated", copy.title);
                            },
                          },
                          {
                            label: "Copy rendered text",
                            icon: "bi-clipboard",
                            onClick: () => {
                              navigator.clipboard?.writeText(renderMergeFields(t.body, { name: "Friend", role: "your chosen job", refCode: draft.referralCode, link: buildInviteUrl(draft.referralCode) })).catch(() => {});
                              pushToast("success", "Template copied", t.title);
                            },
                          },
                          { label: "Delete template", icon: "bi-trash", tone: "danger", note: "Requires reason", onClick: () => openModal("template-delete", { target: t.id }) },
                        ]}
                      />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* ══ S7 — CHANNEL PREFERENCE ══ */}
      <section aria-labelledby="r7-prefs-heading" className="wm-card p-3 p-md-4 mb-4">
        <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3">
          <div>
            <h2 id="r7-prefs-heading" className="h6 fw-bold mb-0">S7 · Channel Preferences</h2>
            <span className="text-secondary small">Event × channel matrix, quiet hours (EAT), fallback chain &amp; SMS cap</span>
          </div>
          <div className="d-flex gap-2 flex-wrap align-items-center">
            {prefsDirty && <span className="wm-pill wm-pill--sim">Unsaved changes</span>}
            <button type="button" className="wm-btn wm-btn-ghost wm-btn-sm" onClick={() => openModal("test-send")}>
              <i className="bi bi-broadcast" />
              Test channel
            </button>
            <button type="button" className="wm-btn wm-btn-ghost wm-btn-sm" onClick={() => openModal("prefs-reset")}>
              <i className="bi bi-arrow-counterclockwise" />
              Reset
            </button>
            <button type="button" className="wm-btn wm-btn-primary wm-btn-sm" disabled={savingPrefs || !prefsDirty} onClick={savePrefs}>
              {savingPrefs && <span className="spinner-border spinner-border-sm" />}
              Save preferences
            </button>
          </div>
        </div>

        {prefsQuery.isLoading ? (
          <div className="placeholder-glow">
            <div className="wm-card-muted" style={{ height: 220, borderRadius: 12 }} />
          </div>
        ) : (
          <div className="row g-4">
            <div className="col-12 col-xl-7">
              <div className="table-responsive">
                <table className="wm-pref-matrix" aria-label="Notification channel matrix">
                  <thead>
                    <tr>
                      <th>Event</th>
                      <th>In-app</th>
                      <th>WhatsApp</th>
                      <th>SMS</th>
                      <th>Email</th>
                    </tr>
                  </thead>
                  <tbody>
                    {COMM_EVENT_DEFS.map((ev) => (
                      <tr key={ev.key}>
                        <td>
                          <div className="fw-semibold small d-flex align-items-center gap-1">
                            {ev.locked && <i className="bi bi-lock-fill text-danger" />}
                            {ev.label}
                          </div>
                          <div className="text-secondary" style={{ fontSize: "0.7rem" }}>{ev.hint}</div>
                        </td>
                        {(["inapp", "whatsapp", "sms", "email"] as (keyof CommEventPref)[]).map((ch) => (
                          <td key={ch}>
                            <div className="form-check form-switch d-inline-block m-0">
                              <input
                                className="form-check-input"
                                type="checkbox"
                                role="switch"
                                aria-label={`${ev.label} via ${ch}`}
                                checked={prefs.matrix[ev.key]?.[ch] ?? false}
                                disabled={ev.locked}
                                onChange={() => togglePref(ev.key, ch)}
                              />
                            </div>
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {prefsErrors.matrix && <div className="wm-form-error mt-2">{prefsErrors.matrix}</div>}
            </div>

            <div className="col-12 col-xl-5 d-flex flex-column gap-3">
              <div className="wm-card-muted p-3 rounded-3">
                <div className="form-check form-switch mb-2">
                  <input
                    id="qh-enabled"
                    className="form-check-input"
                    type="checkbox"
                    checked={prefs.quietHoursEnabled}
                    onChange={(e) => {
                      setPrefs((p) => ({ ...p, quietHoursEnabled: e.target.checked }));
                      setPrefsDirty(true);
                    }}
                  />
                  <label className="form-check-label fw-semibold small" htmlFor="qh-enabled">
                    Quiet hours (EAT) — hold non-urgent alerts
                  </label>
                </div>
                <div className="row g-2">
                  <div className="col-6">
                    <label className="wm-form-label" htmlFor="qh-start">From</label>
                    <input id="qh-start" type="time" className="wm-input" disabled={!prefs.quietHoursEnabled} value={prefs.quietStart} onChange={(e) => { setPrefs((p) => ({ ...p, quietStart: e.target.value })); setPrefsDirty(true); }} />
                  </div>
                  <div className="col-6">
                    <label className="wm-form-label" htmlFor="qh-end">To</label>
                    <input id="qh-end" type="time" className={`wm-input ${prefsErrors.quietEnd ? "is-invalid" : ""}`} disabled={!prefs.quietHoursEnabled} value={prefs.quietEnd} onChange={(e) => { setPrefs((p) => ({ ...p, quietEnd: e.target.value })); setPrefsDirty(true); }} />
                    {prefsErrors.quietEnd && <div className="wm-form-error">{prefsErrors.quietEnd}</div>}
                  </div>
                </div>
                <div className="text-secondary mt-2" style={{ fontSize: "0.72rem" }}>
                  <i className="bi bi-exclamation-octagon-fill text-danger me-1" />
                  SOS incidents always bypass quiet hours.
                </div>
              </div>

              <div className="row g-2">
                <div className="col-6">
                  <label className="wm-form-label" htmlFor="pf-chan">Default channel</label>
                  <select id="pf-chan" className="wm-select" value={prefs.defaultChannel} onChange={(e) => { setPrefs((p) => ({ ...p, defaultChannel: e.target.value as CommChannelPrefs["defaultChannel"] })); setPrefsDirty(true); }}>
                    <option value="whatsapp">WhatsApp</option>
                    <option value="sms">SMS</option>
                    <option value="inapp">In-app</option>
                  </select>
                </div>
                <div className="col-6">
                  <label className="wm-form-label" htmlFor="pf-lang">Default language</label>
                  <select id="pf-lang" className="wm-select" value={prefs.defaultLanguage} onChange={(e) => { setPrefs((p) => ({ ...p, defaultLanguage: e.target.value as "en" | "sw" })); setPrefsDirty(true); }}>
                    <option value="sw">Kiswahili</option>
                    <option value="en">English</option>
                  </select>
                </div>
                <div className="col-12">
                  <label className="wm-form-label" htmlFor="pf-cap">SMS daily cap (messages)</label>
                  <input id="pf-cap" type="number" min={1} max={200} className={`wm-input wm-tabular ${prefsErrors.smsDailyCap ? "is-invalid" : ""}`} value={prefs.smsDailyCap} onChange={(e) => { setPrefs((p) => ({ ...p, smsDailyCap: Number(e.target.value) })); setPrefsDirty(true); }} />
                  {prefsErrors.smsDailyCap && <div className="wm-form-error">{prefsErrors.smsDailyCap}</div>}
                </div>
              </div>

              <div>
                <div className="wm-form-label">Fallback chain (if a channel fails)</div>
                <div className="d-flex flex-column gap-2">
                  {prefs.fallbackChain.map((c, idx) => (
                    <div key={c} className="wm-chain-step">
                      <span className="wm-chain-num">{idx + 1}</span>
                      <span className="fw-semibold small flex-grow-1">{CHANNEL_LABEL(c)}</span>
                      <button type="button" className="wm-btn wm-btn-ghost wm-btn-sm px-2" aria-label={`Move ${CHANNEL_LABEL(c)} up`} disabled={idx === 0} onClick={() => moveChain(idx, -1)}>
                        <i className="bi bi-arrow-up" />
                      </button>
                      <button type="button" className="wm-btn wm-btn-ghost wm-btn-sm px-2" aria-label={`Move ${CHANNEL_LABEL(c)} down`} disabled={idx === prefs.fallbackChain.length - 1} onClick={() => moveChain(idx, 1)}>
                        <i className="bi bi-arrow-down" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* ══ S8 — ARCHIVED + SEARCH ══ */}
      <section aria-labelledby="r7-archive-heading" className="row g-3">
        <div className="col-12 col-xl-6">
          <div className="wm-card p-3 p-md-4 h-100">
            <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3">
              <div>
                <h2 id="r7-archive-heading" className="h6 fw-bold mb-0">S8 · Archived Threads ({archivedThreads.length})</h2>
                <span className="text-secondary small">Parked conversations — restore any time</span>
              </div>
              <button
                type="button"
                className="btn btn-link btn-sm text-secondary text-decoration-none p-0"
                onClick={() => {
                  recruiterService.resetCommsDemo();
                  queryClient.invalidateQueries({ queryKey: ["r7-threads"] });
                  queryClient.invalidateQueries({ queryKey: ["r7-broadcasts"] });
                  queryClient.invalidateQueries({ queryKey: ["r7-templates"] });
                  queryClient.invalidateQueries({ queryKey: ["r7-prefs"] });
                  setPrefsDirty(false);
                  pushToast("info", "Communications demo reset", "Restored 12 threads, 10 broadcasts and 11 templates.");
                }}
              >
                Reset demo data
              </button>
            </div>

            {archivedThreads.length === 0 ? (
              <EmptyState icon="bi-archive" title="No archived threads" description="Archive a finished conversation from the thread menu — it will appear here." />
            ) : (
              <div className="d-flex flex-column gap-2">
                {archivedThreads.map((t) => (
                  <div key={t.id} className="wm-card-muted p-3 rounded-3 d-flex justify-content-between align-items-start gap-2 flex-wrap">
                    <div className="min-w-0">
                      <div className="fw-semibold small text-truncate">{t.participantName}</div>
                      <div className="text-secondary text-truncate" style={{ fontSize: "0.74rem" }}>{t.subject}</div>
                      {t.archivedReason && <div className="text-secondary mt-1" style={{ fontSize: "0.7rem" }}>“{t.archivedReason}”</div>}
                      <div className="text-secondary wm-tabular" style={{ fontSize: "0.68rem" }}>{t.id} · {fmtDate(t.lastAt)}</div>
                    </div>
                    <div className="d-flex gap-1 flex-shrink-0">
                      <button type="button" className="wm-btn wm-btn-ghost wm-btn-sm" onClick={() => setFilter({ thread: t.id, cat: null, q: null })}>
                        <i className="bi bi-eye" />
                        Open
                      </button>
                      <button type="button" className="wm-btn wm-btn-secondary wm-btn-sm" onClick={() => openModal("restore", { target: t.id })}>
                        <i className="bi bi-arrow-counterclockwise" />
                        Restore
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="col-12 col-xl-6">
          <div className="wm-card p-3 p-md-4 h-100">
            <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3">
              <div>
                <h3 className="h6 fw-bold mb-0">Search Everything</h3>
                <span className="text-secondary small">Threads, messages, broadcasts and templates</span>
              </div>
              {q && (
                <button type="button" className="wm-btn wm-btn-ghost wm-btn-sm" onClick={() => setFilter({ q: null })}>
                  <i className="bi bi-x-circle" />
                  Clear
                </button>
              )}
            </div>
            <div className="position-relative mb-3">
              <i className="bi bi-search position-absolute text-secondary" style={{ left: 11, top: "50%", transform: "translateY(-50%)", fontSize: "0.84rem" }} />
              <input
                type="search"
                className="wm-input"
                style={{ paddingLeft: 34 }}
                placeholder="e.g. payout, National ID, Riyadh, WM-LEAD-0009…"
                value={q}
                aria-label="Search everything"
                onChange={(e) => setFilter({ q: e.target.value || null })}
              />
            </div>

            {!search ? (
              <div className="text-secondary small">
                Type a keyword to search across {threads.length} threads ({threads.reduce((s, t) => s + t.messages.length, 0)} messages), {broadcasts.length} broadcasts and {templates.length} templates.
              </div>
            ) : search.total === 0 ? (
              <EmptyState icon="bi-search" title={`Nothing found for “${q}”`} description="Check the spelling or try a shorter keyword." actionLabel="Clear search" onAction={() => setFilter({ q: null })} />
            ) : (
              <div className="d-flex flex-column gap-2">
                <div className="small text-secondary wm-tabular">{search.total} result{search.total === 1 ? "" : "s"}</div>
                {search.threadHits.slice(0, 4).map(({ t, snippet }) => (
                  <button
                    key={t.id}
                    type="button"
                    className="wm-search-hit"
                    onClick={() => setFilter({ thread: t.id, cat: null })}
                  >
                    <span className="min-w-0">
                      <span className="d-block fw-semibold small text-truncate"><i className="bi bi-chat-dots me-1 text-primary" />{hl(t.participantName, q)}</span>
                      <span className="d-block text-secondary text-truncate" style={{ fontSize: "0.72rem" }}>{hl(snippet.slice(0, 110), q)}</span>
                    </span>
                    <i className="bi bi-chevron-right text-secondary" />
                  </button>
                ))}
                {search.bcHits.slice(0, 3).map((b) => (
                  <button key={b.id} type="button" className="wm-search-hit" onClick={() => openBroadcast(b.id)}>
                    <span className="min-w-0">
                      <span className="d-block fw-semibold small text-truncate"><i className="bi bi-megaphone me-1 text-warning" />{hl(b.title, q)}</span>
                      <span className="d-block text-secondary" style={{ fontSize: "0.72rem" }}>{BROADCAST_META[b.category].label} · {fmtDate(b.at)}</span>
                    </span>
                    <i className="bi bi-chevron-right text-secondary" />
                  </button>
                ))}
                {search.tplHits.slice(0, 3).map((t) => (
                  <button key={t.id} type="button" className="wm-search-hit" onClick={() => openTemplate(t.id)}>
                    <span className="min-w-0">
                      <span className="d-block fw-semibold small text-truncate"><i className="bi bi-file-earmark-text me-1 text-success" />{hl(t.title, q)}</span>
                      <span className="d-block text-secondary" style={{ fontSize: "0.72rem" }}>{t.kind} · {t.language.toUpperCase()} · {t.channel}</span>
                    </span>
                    <i className="bi bi-chevron-right text-secondary" />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ══ Deep-linkable overlays ══ */}
      <ComposeWizardModal
        open={composeOpen}
        onClose={closeCompose}
        stepParam={urlParams.step}
        onStepChange={(s) => setUrlParams({ step: String(s) }, true)}
        preset={composePreset}
        leads={leads}
        templates={templates}
        referralCode={draft.referralCode}
        defaultChannel={prefs.defaultChannel}
        onSent={handleSent}
        onOpenThread={(id) => setFilter({ thread: id, cat: null, q: null })}
      />

      <CommsDrawers
        infoThread={infoThread}
        broadcast={drawerBroadcast}
        template={drawerTemplate}
        tab={urlParams.tab ?? ""}
        onTabChange={(t) => setFilter({ tab: t })}
        onCloseInfo={() => setUrlParams({ info: null, tab: null })}
        onCloseBroadcast={() => setUrlParams({ broadcast: null, tab: null })}
        onCloseTemplate={() => setUrlParams({ template: null, tab: null })}
        referralCode={draft.referralCode}
        onOpenModal={openModal}
        onCompose={openCompose}
        onNavigate={onNavigate}
        onChanged={invalidate}
      />

      <CommsModals
        activeModal={activeModal}
        targetThread={targetThread}
        targetTemplate={targetTemplate}
        attachmentName={urlParams.att ?? ""}
        unreadThreads={unreadMessages}
        unreadBroadcasts={unreadBroadcasts}
        ownerPhone={draft.phone || "+254712849201"}
        onClose={closeModal}
        onChanged={invalidate}
        onThreadArchived={(t) => {
          if (threadParam === t.id) setFilter({ thread: null });
        }}
        onPrefsReset={() => {
          setPrefs(MOCK_CHANNEL_PREFS);
          setPrefsDirty(true);
        }}
      />
    </div>
  );
}
