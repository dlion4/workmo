import pageStyles from "@/finance-dashboard/styles/pages/fin-notifications.css-text";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate, useRouterState } from "@/finance-dashboard/router";
import { useEffect, useMemo, useState } from "react";
import { Overlay } from "@/finance-dashboard/components/Overlay";
import { useToast } from "@/finance-dashboard/components/ToastProvider";
import {
  AlertRuleWizard,
  ChannelBadge,
  DigestModal,
  NotificationDetailDrawer,
  QuietHoursModal,
  TestSendModal,
  notifChannelMeta,
  notifChannels,
} from "@/finance-dashboard/components/finance/NotifFlows";
import { formatEAT, shortEAT } from "@/finance-dashboard/data/format";
import {
  archiveNotification,
  bulkNotifications,
  deleteNotification,
  getNotificationsDashboard,
  markNotification,
  muteNotification,
  saveAlertRule,
  saveDigest,
  saveQuietHours,
  sendTestNotification,
  toggleMatrixCell,
} from "@/finance-dashboard/services/notifications";
import type {
  AlertRule,
  DigestSettings,
  FinanceNotification,
  NotifChannel,
  NotifDashboardData,
  NotifEventKey,
  NotifTestResult,
  QuietHoursSettings,
} from "@/finance-dashboard/types/finance";

const queryKey = ["finance", "notifications"] as const;

type OverlayKind =
  | "detail"
  | "alert"
  | "digest"
  | "quiet"
  | "test"
  | "bulk"
  | "mute"
  | "delete"
  | "archive"
  | "matrix-help"
  | "channel-info"
  | "export"
  | "policy"
  | "support"
  | "help";

const validOverlays = new Set<OverlayKind>([
  "detail", "alert", "digest", "quiet", "test", "bulk", "mute", "delete",
  "archive", "matrix-help", "channel-info", "export", "policy", "support", "help",
]);

const priorityTone: Record<FinanceNotification["priority"], string> = { high: "sos", normal: "green", low: "blue" };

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
      const p = Math.min((now - start) / 900, 1);
      setValue(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target]);
  return value;
}

export function FinanceNotificationsPage() {
  useEffect(() => {
    const style = document.createElement("style");
    style.dataset.pageStyle = "fin-notifications";
    style.textContent = pageStyles;
    document.head.appendChild(style);
    return () => style.remove();
  }, []);


  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { notify } = useToast();

  const searchStr = useRouterState({ select: (state) => state.location.searchStr });
  const active = useMemo(() => {
    const params = new URLSearchParams(searchStr);
    const raw = params.get("overlay") as OverlayKind | null;
    return { overlay: raw && validOverlays.has(raw) ? raw : null, id: params.get("id") ?? undefined };
  }, [searchStr]);

  const openOverlay = (overlay: OverlayKind | null, id?: string) => {
    void navigate({ to: "/finance/notifications", search: overlay ? (id ? { overlay, id } : { overlay }) : {} });
  };

  const [tab, setTab] = useState<"all" | "unread" | "muted" | "archived">("all");
  const [groupFilter, setGroupFilter] = useState<"all" | "loans" | "wallet" | "statements" | "sos">("all");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [channelInfo, setChannelInfo] = useState<NotifChannel>("inapp");
  const [testResult, setTestResult] = useState<NotifTestResult | undefined>(undefined);

  const { data, isPending, isError, refetch } = useQuery({ queryKey, queryFn: getNotificationsDashboard });
  const refresh = () => void queryClient.invalidateQueries({ queryKey });

  const patchNotification = (updated: FinanceNotification) =>
    queryClient.setQueryData<NotifDashboardData>(queryKey, (cur) => cur ? { ...cur, notifications: cur.notifications.map((n) => (n.id === updated.id ? updated : n)) } : cur);

  const readMutation = useMutation({
    mutationFn: markNotification,
    onSuccess: (n) => { patchNotification(n); refresh(); notify(n.read ? "Marked as read." : "Marked as unread.", "success"); },
    onError: (e) => notify(e instanceof Error ? e.message : "Could not update.", "danger"),
  });

  const muteMutation = useMutation({
    mutationFn: muteNotification,
    onSuccess: (n) => { patchNotification(n); refresh(); openOverlay(null); notify(n.muted ? "Notification muted." : "Notification unmuted.", "success"); },
    onError: (e) => notify(e instanceof Error ? e.message : "Could not mute.", "danger"),
  });

  const archiveMutation = useMutation({
    mutationFn: archiveNotification,
    onSuccess: (n) => { patchNotification(n); refresh(); openOverlay(null); notify(n.archived ? "Archived." : "Restored from archive.", "success"); },
    onError: (e) => notify(e instanceof Error ? e.message : "Could not archive.", "danger"),
  });

  const deleteMutation = useMutation({
    mutationFn: deleteNotification,
    onSuccess: (r) => {
      queryClient.setQueryData<NotifDashboardData>(queryKey, (cur) => cur ? { ...cur, notifications: cur.notifications.filter((n) => n.id !== r.id) } : cur);
      refresh(); openOverlay(null); notify("Notification deleted.", "success");
    },
    onError: (e) => notify(e instanceof Error ? e.message : "Could not delete.", "danger"),
  });

  const bulkMutation = useMutation({
    mutationFn: bulkNotifications,
    onSuccess: (r) => { refresh(); setSelected([]); notify(`${r.count} notification(s) ${r.action === "delete" ? "deleted" : r.action === "archive" ? "archived" : `marked ${r.action}`}.`, "success"); },
    onError: (e) => notify(e instanceof Error ? e.message : "Bulk action failed.", "danger"),
  });

  const matrixMutation = useMutation({
    mutationFn: toggleMatrixCell,
    onSuccess: (r) => {
      queryClient.setQueryData<NotifDashboardData>(queryKey, (cur) => cur ? {
        ...cur,
        matrix: cur.matrix.map((row) => row.eventKey === r.eventKey ? { ...row, enabled: { ...row.enabled, [r.channel]: r.enabled } } : row),
      } : cur);
      refresh();
      notify(`${notifChannelMeta[r.channel].label} ${r.enabled ? "enabled" : "disabled"} for that event.`, r.enabled ? "success" : "warning");
    },
    onError: (e) => notify(e instanceof Error ? e.message : "Could not change preference.", "danger"),
  });

  const alertMutation = useMutation({
    mutationFn: saveAlertRule,
    onSuccess: (rule) => { refresh(); notify(`Alert rule saved: ${rule.label}.`, "success"); },
    onError: (e) => notify(e instanceof Error ? e.message : "Could not save rule.", "danger"),
  });

  const digestMutation = useMutation({
    mutationFn: saveDigest,
    onSuccess: (digest) => { refresh(); notify(`Digest ${digest.frequency === "off" ? "disabled" : `set to ${digest.frequency}`}.`, "success"); },
    onError: (e) => notify(e instanceof Error ? e.message : "Could not save digest.", "danger"),
  });

  const quietMutation = useMutation({
    mutationFn: saveQuietHours,
    onSuccess: () => { refresh(); notify("Quiet hours and SMS cap saved.", "success"); },
    onError: (e) => notify(e instanceof Error ? e.message : "Could not save controls.", "danger"),
  });

  const testMutation = useMutation({
    mutationFn: sendTestNotification,
    onSuccess: (result) => { setTestResult(result); refresh(); notify(result.note, result.ok ? "success" : "warning"); },
    onError: () => notify("Test send failed.", "danger"),
  });

  const summary = data?.summary;
  const notifications = data?.notifications ?? [];
  const matrix = data?.matrix ?? [];
  const alerts = data?.alerts ?? [];
  const digest = data?.digest;
  const quiet = data?.quietHours;
  const tests = data?.tests ?? [];
  const audit = data?.audit ?? [];
  const loading = isPending && !data;

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return notifications.filter((n) => {
      const tabOk = tab === "all" ? !n.archived : tab === "archived" ? n.archived : tab === "muted" ? n.muted : !n.read && !n.archived;
      const queryOk = !q || [n.title, n.body, n.eventKey].some((v) => v.toLowerCase().includes(q));
      return tabOk && queryOk;
    });
  }, [notifications, tab, search]);

  const visibleMatrix = useMemo(() => (groupFilter === "all" ? matrix : matrix.filter((m) => m.group === groupFilter)), [matrix, groupFilter]);
  const selectedNotification = active.id ? notifications.find((n) => n.id === active.id) : undefined;
  const selectedAlert = active.id ? alerts.find((a) => a.id === active.id) : undefined;
  const kpiUnread = useCountUp(summary?.unread ?? 0);
  const kpiToday = useCountUp(summary?.today ?? 0);
  const kpiWeek = useCountUp(summary?.week ?? 0);
  const kpiMuted = useCountUp(summary?.muted ?? 0);
  const allSelected = visible.length > 0 && visible.every((n) => selected.includes(n.id));

  const meta = getMeta(active.overlay, selectedNotification, selectedAlert);
  const dialogOpen = active.overlay !== null && !["detail", "alert", "digest", "quiet", "test"].includes(active.overlay);

  return (
    <div className="page-fin-notifications">
      <div className="wm-fin-content">
        {/* S1 — KPI */}
        <section className="wm-hero wm-reveal" aria-labelledby="wm-ntf-h1">
          <div className="wm-hero__main">
            <div className="wm-hero__meta">
              <span className="wm-kicker">F-14 · Notifications</span>
              <span className="wm-unread-pill"><span className="wm-pulse-dot" aria-hidden="true" /> {summary?.unread ?? 0} unread</span>
              <span className="wm-sim-badge">DELIVERY SIMULATED</span>
            </div>
            <h1 id="wm-ntf-h1">Notifications</h1>
            <p>Your finance stream, the event × channel matrix, alert rules and quiet hours — all in one place.</p>
            <div className="wm-hero__actions">
              <button type="button" className="btn wm-btn wm-btn--primary" onClick={() => openOverlay("test")}>
                <i className="bi bi-send-check" aria-hidden="true" /> Test a channel
              </button>
              <button type="button" className="btn wm-btn wm-btn--outline" onClick={() => openOverlay("quiet")}>
                <i className="bi bi-moon-stars" aria-hidden="true" /> Quiet hours
              </button>
              <button type="button" className="btn wm-btn wm-btn--outline" onClick={() => openOverlay("help")}>
                <i className="bi bi-question-circle" aria-hidden="true" /> How it works
              </button>
            </div>
          </div>
          <div className="wm-hero__kpis" aria-label="Notification summary">
            <div className="wm-kpi wm-kpi--sos">
              <span className="wm-kpi__label">Unread</span>
              <strong className="wm-kpi__value wm-num">{loading ? <span className="wm-skeleton wm-skeleton--value" /> : kpiUnread}</strong>
              <span className="wm-kpi__sub">Needs your attention</span>
            </div>
            <div className="wm-kpi wm-kpi--blue">
              <span className="wm-kpi__label">Today</span>
              <strong className="wm-kpi__value wm-num">{loading ? <span className="wm-skeleton wm-skeleton--value" /> : kpiToday}</strong>
              <span className="wm-kpi__sub">Across all channels</span>
            </div>
            <div className="wm-kpi wm-kpi--green">
              <span className="wm-kpi__label">This week</span>
              <strong className="wm-kpi__value wm-num">{loading ? <span className="wm-skeleton wm-skeleton--value" /> : kpiWeek}</strong>
              <span className="wm-kpi__sub">7-day stream</span>
            </div>
            <div className="wm-kpi wm-kpi--gold">
              <span className="wm-kpi__label">Muted</span>
              <strong className="wm-kpi__value wm-num">{loading ? <span className="wm-skeleton wm-skeleton--value" /> : kpiMuted}</strong>
              <span className="wm-kpi__sub">{summary?.archived ?? 0} archived</span>
            </div>
          </div>
        </section>

        {isError && <div className="wm-alert" role="alert"><i className="bi bi-exclamation-triangle" aria-hidden="true" /> Notifications could not be loaded.<button type="button" onClick={() => void refetch()}>Retry</button></div>}

        {/* S2 — EVENT × CHANNEL MATRIX */}
        <section className="wm-panel wm-reveal" aria-labelledby="wm-s2">
          <header className="wm-panel__head">
            <span className="wm-icon-tile wm-tone-blue"><i className="bi bi-grid-3x3-gap" aria-hidden="true" /></span>
            <div><h2 id="wm-s2">Event × channel matrix</h2><p>{matrix.length} finance events · tap any cell to toggle delivery.</p></div>
            <div className="wm-panel__actions">
              <button type="button" className="btn wm-btn wm-btn--outline" onClick={() => openOverlay("matrix-help")}><i className="bi bi-info-circle" aria-hidden="true" /> Defaults</button>
            </div>
          </header>
          <div className="wm-tabs" role="tablist" aria-label="Filter events by group">
            {(["all", "loans", "wallet", "statements", "sos"] as const).map((g) => (
              <button key={g} type="button" role="tab" aria-selected={groupFilter === g} className={groupFilter === g ? "is-active" : ""} onClick={() => setGroupFilter(g)}>
                {g === "all" ? "All events" : g[0].toUpperCase() + g.slice(1)}
              </button>
            ))}
          </div>
          <div className="wm-table-wrap">
            <table className="table wm-matrix">
              <caption className="visually-hidden">Notification events and their delivery channels</caption>
              <thead>
                <tr>
                  <th scope="col">Event</th>
                  {notifChannels.map((channel) => (
                    <th key={channel} scope="col">
                      <button type="button" className="wm-matrix__ch" onClick={() => { setChannelInfo(channel); openOverlay("channel-info"); }} title={`About ${notifChannelMeta[channel].label}`}>
                        <i className={`bi ${notifChannelMeta[channel].icon}`} aria-hidden="true" />
                        <span>{notifChannelMeta[channel].label}</span>
                      </button>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {visibleMatrix.map((row) => (
                  <tr key={row.eventKey}>
                    <th scope="row"><span className="wm-matrix__label">{row.label}<small>{row.description}</small></span></th>
                    {notifChannels.map((channel) => {
                      const on = row.enabled[channel];
                      const locked = row.lockedChannels.includes(channel);
                      return (
                        <td key={channel}>
                          <button
                            type="button"
                            className={`wm-cell ${on ? "is-on" : ""} ${locked ? "is-locked" : ""}`}
                            aria-pressed={on}
                            aria-label={`${row.label} via ${notifChannelMeta[channel].label}: ${on ? "on" : "off"}${locked ? ", locked" : ""}`}
                            disabled={locked || matrixMutation.isPending}
                            onClick={() => matrixMutation.mutate({ eventKey: row.eventKey as NotifEventKey, channel })}
                          >
                            <i className={`bi ${locked ? "bi-lock-fill" : on ? "bi-check-lg" : "bi-dash"}`} aria-hidden="true" />
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="wm-note"><i className="bi bi-shield-check" aria-hidden="true" /> SOS and safety channels are locked on — they can never be muted away.</p>
        </section>

        {/* S3 — NOTIFICATION STREAM */}
        <section className="wm-panel wm-reveal" aria-labelledby="wm-s3">
          <header className="wm-panel__head">
            <span className="wm-icon-tile wm-tone-green"><i className="bi bi-bell" aria-hidden="true" /></span>
            <div><h2 id="wm-s3">Notification stream</h2><p>{visible.length} shown · deep links, delivery badges and read state.</p></div>
            <div className="wm-panel__actions">
              <button type="button" className="btn wm-btn wm-btn--outline" onClick={() => openOverlay("bulk")}><i className="bi bi-check2-square" aria-hidden="true" /> Bulk actions</button>
            </div>
          </header>
          <div className="wm-toolbar">
            <div className="wm-tabs" role="tablist" aria-label="Filter notifications">
              {(["all", "unread", "muted", "archived"] as const).map((t) => (
                <button key={t} type="button" role="tab" aria-selected={tab === t} className={tab === t ? "is-active" : ""} onClick={() => setTab(t)}>
                  {t === "all" ? "All" : t[0].toUpperCase() + t.slice(1)}
                  {t === "unread" && (summary?.unread ?? 0) > 0 && <span className="wm-tab-count">{(summary?.unread ?? 0)}</span>}
                </button>
              ))}
            </div>
            <label className="wm-search">
              <i className="bi bi-search" aria-hidden="true" />
              <input aria-label="Search notifications" placeholder="Search title or event" value={search} onChange={(e) => setSearch(e.target.value)} />
              {search && <button type="button" aria-label="Clear search" onClick={() => setSearch("")}><i className="bi bi-x" aria-hidden="true" /></button>}
            </label>
          </div>
          <div className="wm-select-bar">
            <label className="wm-check-item">
              <input type="checkbox" checked={allSelected} onChange={() => setSelected(allSelected ? [] : visible.map((n) => n.id))} /> Select all shown
            </label>
            <span className="wm-muted-text">{selected.length} selected</span>
            {selected.length > 0 && <button type="button" className="wm-link-btn" onClick={() => setSelected([])}>Clear</button>}
          </div>

          {loading ? (
            <div className="wm-ntf-list">{[0, 1, 2].map((k) => <div key={k} className="wm-skeleton wm-skeleton--row" />)}</div>
          ) : visible.length === 0 ? (
            <div className="wm-empty"><i className="bi bi-bell-slash" aria-hidden="true" /><strong>Nothing here.</strong><button type="button" className="wm-link-btn" onClick={() => { setTab("all"); setSearch(""); }}>Show all</button></div>
          ) : (
            <ul className="wm-ntf-list">
              {visible.map((item) => (
                <li key={item.id} className={`wm-ntf-row ${item.read ? "is-read" : "is-unread"} ${item.muted ? "is-muted" : ""}`}>
                  <label className="wm-check-item wm-check-item--bare">
                    <input type="checkbox" aria-label={`Select ${item.title}`} checked={selected.includes(item.id)} onChange={() => setSelected((cur) => (cur.includes(item.id) ? cur.filter((x) => x !== item.id) : [...cur, item.id]))} />
                  </label>
                  <span className={`wm-ntf-icon wm-tone-${priorityTone[item.priority]}`}>
                    <i className={`bi ${item.priority === "high" ? "bi-exclamation-triangle" : item.eventKey.startsWith("wallet") ? "bi-wallet2" : item.eventKey.startsWith("statement") ? "bi-file-earmark-text" : item.eventKey.startsWith("sos") ? "bi-heart-pulse" : "bi-cash-stack"}`} aria-hidden="true" />
                  </span>
                  <div className="wm-ntf-copy">
                    <button type="button" className="wm-ntf-title" onClick={() => openOverlay("detail", item.id)}>
                      {!item.read && <span className="wm-unread-dot wm-pulse" aria-hidden="true" />}
                      {item.title}
                    </button>
                    <p>{item.body}</p>
                    <div className="wm-ntf-meta">
                      <small>{formatEAT(item.at, { year: undefined })} EAT</small>
                      {item.deliveries.map((d) => <ChannelBadge key={d.channel} channel={d.channel} status={d.status} />)}
                      {item.muted && <span className="wm-flag wm-flag--muted"><i className="bi bi-bell-slash" aria-hidden="true" /> Muted</span>}
                    </div>
                  </div>
                  <div className="wm-ntf-actions">
                    <Link className="btn wm-btn wm-btn--outline wm-btn--sm" to={item.deepLink.to}>{item.deepLink.label}</Link>
                    <button type="button" className="wm-icon-btn" aria-label={`Open ${item.title}`} onClick={() => openOverlay("detail", item.id)}><i className="bi bi-three-dots" aria-hidden="true" /></button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* S4 — ALERT RULES */}
        <section className="wm-panel wm-reveal" aria-labelledby="wm-s4">
          <header className="wm-panel__head">
            <span className="wm-icon-tile wm-tone-gold"><i className="bi bi-sliders2" aria-hidden="true" /></span>
            <div><h2 id="wm-s4">Alert rules</h2><p>Threshold alerts beyond the standard event stream.</p></div>
          </header>
          <div className="wm-alert-grid">
            {alerts.map((rule) => (
              <article key={rule.id} className={`wm-alert-card ${rule.active ? "is-active" : ""}`}>
                <div className="wm-alert-card__top">
                  <strong>{rule.label}</strong>
                  <span className={`wm-flag ${rule.active ? "wm-flag--on" : "wm-flag--muted"}`}>{rule.active ? "Active" : "Paused"}</span>
                </div>
                <p>{rule.description}</p>
                <div className="wm-alert-card__meta">
                  {rule.thresholdKes > 0 && <span className="wm-num">KES {rule.thresholdKes.toLocaleString("en-KE")}</span>}
                  <span className="wm-alert-card__channels">{rule.channels.map((c) => <i key={c} className={`bi ${notifChannelMeta[c].icon}`} aria-hidden="true" title={notifChannelMeta[c].label} />)}</span>
                </div>
                <button type="button" className="btn wm-btn wm-btn--outline wm-btn--sm" onClick={() => openOverlay("alert", rule.id)}>Configure</button>
              </article>
            ))}
          </div>
        </section>

        {/* S5 + S6 */}
        <div className="row g-3 wm-split">
          <section className="col-12 col-xl-7" aria-labelledby="wm-s5">
            <div className="wm-panel wm-panel--fill wm-reveal">
              <header className="wm-panel__head">
                <span className="wm-icon-tile wm-tone-purple"><i className="bi bi-envelope-paper" aria-hidden="true" /></span>
                <div><h2 id="wm-s5">Finance digest</h2><p>One summary instead of many pings.</p></div>
                <div className="wm-panel__actions"><button type="button" className="btn wm-btn wm-btn--outline" onClick={() => digest && openOverlay("digest")}>Settings</button></div>
              </header>
              {digest ? (
                <>
                  <div className="wm-digest-preview">
                    <div className="wm-digest-preview__head"><span className="wm-brand-dot">W</span><div><strong>Weekly finance digest</strong><small>{digest.frequency === "off" ? "Disabled" : `${digest.weekday} · ${digest.time} EAT`}</small></div></div>
                    <ul>
                      {digest.includeSections.map((section) => <li key={section}><i className="bi bi-check2" aria-hidden="true" /> {section}</li>)}
                    </ul>
                    <div className="wm-digest-preview__channels">{digest.channels.map((c) => <ChannelBadge key={c} channel={c} />)}</div>
                  </div>
                  <p className="wm-note"><i className="bi bi-info-circle" aria-hidden="true" /> SIMULATED · digest delivery is generated locally.</p>
                </>
              ) : <div className="wm-skeleton wm-skeleton--row" />}
            </div>
          </section>

          <section className="col-12 col-xl-5" aria-labelledby="wm-s6">
            <div className="wm-panel wm-panel--fill wm-reveal">
              <header className="wm-panel__head">
                <span className="wm-icon-tile wm-tone-blue"><i className="bi bi-moon-stars" aria-hidden="true" /></span>
                <div><h2 id="wm-s6">Quiet hours</h2><p>Sleep protection and SMS limits.</p></div>
                <div className="wm-panel__actions"><button type="button" className="btn wm-btn wm-btn--outline" onClick={() => openOverlay("quiet")}>Edit</button></div>
              </header>
              {quiet ? (
                <ul className="wm-quiet-list">
                  <li><span>Quiet window</span><strong className="wm-num">{quiet.enabled ? `${quiet.start} – ${quiet.end}` : "Off"}</strong></li>
                  <li><span>Timezone</span><strong>{quiet.timezone}</strong></li>
                  <li><span>Critical override</span><strong>{quiet.overrideCritical ? "On · SOS & missed repayments" : "Off"}</strong></li>
                  <li><span>SMS today</span><strong className="wm-num">{quiet.smsSentToday} / {quiet.smsPerDayCap}</strong></li>
                </ul>
              ) : <div className="wm-skeleton wm-skeleton--row" />}
              <div className="wm-sms-meter" role="progressbar" aria-valuemin={0} aria-valuemax={quiet?.smsPerDayCap ?? 8} aria-valuenow={quiet?.smsSentToday ?? 0} aria-label="SMS sent today against cap">
                <span style={{ width: `${Math.min(100, ((quiet?.smsSentToday ?? 0) / Math.max(quiet?.smsPerDayCap ?? 8, 1)) * 100)}%` }} />
              </div>
              <p className="wm-muted-text mt-2">Beyond the cap, delivery falls back to WhatsApp, then in-app.</p>
            </div>
          </section>
        </div>

        {/* S7 — TEST SEND */}
        <section className="wm-panel wm-reveal" aria-labelledby="wm-s7">
          <header className="wm-panel__head">
            <span className="wm-icon-tile wm-tone-green"><i className="bi bi-send-check" aria-hidden="true" /></span>
            <div><h2 id="wm-s7">Test delivery</h2><p>Prove each channel works. SIMULATED proofs, no real messages.</p></div>
            <div className="wm-panel__actions"><button type="button" className="btn wm-btn wm-btn--primary" onClick={() => openOverlay("test")}>Open test panel</button></div>
          </header>
          <div className="wm-test-grid">
            {notifChannels.map((channel) => {
              const last = tests.find((t) => t.channel === channel);
              return (
                <article key={channel} className={`wm-test-card ${last ? (last.ok ? "is-ok" : "is-bad") : ""}`}>
                  <span className="wm-icon-tile wm-tone-blue"><i className={`bi ${notifChannelMeta[channel].icon}`} aria-hidden="true" /></span>
                  <div><strong>{notifChannelMeta[channel].label}</strong><small>{last ? `${last.ok ? "Accepted" : "Failed"} · ${shortEAT(last.at)}` : "Not tested yet"}</small></div>
                  <button type="button" className="btn wm-btn wm-btn--outline wm-btn--sm" disabled={testMutation.isPending} onClick={() => testMutation.mutate({ channel })}>Test</button>
                </article>
              );
            })}
          </div>
        </section>

        {/* S8 — BULK + ARCHIVE */}
        <section className="wm-panel wm-reveal" aria-labelledby="wm-s8">
          <header className="wm-panel__head">
            <span className="wm-icon-tile wm-tone-gold"><i className="bi bi-archive" aria-hidden="true" /></span>
            <div><h2 id="wm-s8">Bulk actions &amp; archive</h2><p>Clear the stream in one pass, or restore archived notices.</p></div>
            <div className="wm-panel__actions">
              <button type="button" className="btn wm-btn wm-btn--outline" onClick={() => saveAuditCsv(audit, notify)}><i className="bi bi-download" aria-hidden="true" /> Export audit</button>
            </div>
          </header>
          <div className="wm-bulk-strip">
            <span className="wm-muted-text">{selected.length} selected · {summary?.archived ?? 0} archived</span>
            <div>
              <button type="button" className="btn wm-btn wm-btn--outline wm-btn--sm" disabled={!selected.length} onClick={() => bulkMutation.mutate({ ids: selected, action: "read" })}>Mark read</button>
              <button type="button" className="btn wm-btn wm-btn--outline wm-btn--sm" disabled={!selected.length} onClick={() => bulkMutation.mutate({ ids: selected, action: "unread" })}>Mark unread</button>
              <button type="button" className="btn wm-btn wm-btn--outline wm-btn--sm" disabled={!selected.length} onClick={() => bulkMutation.mutate({ ids: selected, action: "archive" })}>Archive</button>
              <button type="button" className="btn wm-btn wm-btn--ghost wm-btn--sm wm-btn--danger-text" disabled={!selected.length} onClick={() => openOverlay("bulk")}>Clear…</button>
            </div>
          </div>
          <ul className="wm-list">
            {audit.slice(0, 6).map((event) => (
              <li key={event.id} className="wm-log-row">
                <strong>{event.action}</strong>
                <small>{event.detail}</small>
                <small>{formatEAT(event.at, { year: undefined })} EAT · <span className="wm-mono">{event.ref}</span></small>
              </li>
            ))}
          </ul>
        </section>

        <section className="wm-cta-band wm-reveal" aria-label="Related links">
          <div><span className="wm-kicker wm-kicker--light">Related</span><h2>Prefer fewer pings?</h2><p>Switch to a weekly digest, or keep working in F-13 Communications.</p></div>
          <div className="wm-cta-band__actions">
            <button type="button" className="btn wm-btn wm-btn--light" onClick={() => openOverlay("digest")}>Set digest</button>
            <Link className="btn wm-btn wm-btn--light-outline" to="/finance/communications">F-13 Comms <i className="bi bi-arrow-right" aria-hidden="true" /></Link>
          </div>
        </section>
      </div>

      <NotificationDetailDrawer
        open={active.overlay === "detail"}
        notification={selectedNotification}
        onClose={() => openOverlay(null)}
        onRead={(read) => selectedNotification && readMutation.mutate({ id: selectedNotification.id, read })}
        onMute={() => selectedNotification && openOverlay("mute", selectedNotification.id)}
        onArchive={() => selectedNotification && openOverlay("archive", selectedNotification.id)}
        onDelete={() => selectedNotification && openOverlay("delete", selectedNotification.id)}
        onNavigate={(to) => void navigate({ to })}
      />

      <AlertRuleWizard open={active.overlay === "alert"} rule={selectedAlert} onClose={() => openOverlay(null)} onSave={(rule) => alertMutation.mutateAsync(rule).then(() => undefined)} />

      {digest && <DigestModal open={active.overlay === "digest"} digest={digest} onClose={() => openOverlay(null)} onSave={(d: DigestSettings) => digestMutation.mutateAsync(d).then(() => undefined)} />}

      {quiet && <QuietHoursModal open={active.overlay === "quiet"} settings={quiet} onClose={() => openOverlay(null)} onSave={(q: QuietHoursSettings) => quietMutation.mutateAsync(q).then(() => undefined)} />}

      <TestSendModal open={active.overlay === "test"} tests={tests} isPending={testMutation.isPending} lastResult={testResult} onClose={() => openOverlay(null)} onSend={(channel) => testMutation.mutate({ channel })} />

      <Overlay open={dialogOpen} title={meta.title} eyebrow={meta.eyebrow} description={meta.description} size={meta.size} type={meta.type} onClose={() => openOverlay(null)} className="page-fin-notifications">
        {active.overlay === "mute" && selectedNotification && (
          <div className="wm-confirm">
            <p>Stop alerts for <strong>{selectedNotification.title}</strong>? The event matrix preference is unchanged.</p>
            <div className="wm-modal-actions">
              <button type="button" className="btn wm-btn wm-btn--ghost" onClick={() => openOverlay(null)}>Cancel</button>
              <button type="button" className="btn wm-btn wm-btn--primary" onClick={() => muteMutation.mutate({ id: selectedNotification.id, muted: !selectedNotification.muted })}>{selectedNotification.muted ? "Unmute" : "Mute"} notification</button>
            </div>
          </div>
        )}

        {active.overlay === "archive" && selectedNotification && (
          <div className="wm-confirm">
            <p>{selectedNotification.archived ? "Restore this notification to the stream?" : "Archive this notification? You can restore it from the Archived tab."}</p>
            <div className="wm-modal-actions">
              <button type="button" className="btn wm-btn wm-btn--ghost" onClick={() => openOverlay(null)}>Cancel</button>
              <button type="button" className="btn wm-btn wm-btn--primary" onClick={() => archiveMutation.mutate({ id: selectedNotification.id, archived: !selectedNotification.archived })}>{selectedNotification.archived ? "Restore" : "Archive"}</button>
            </div>
          </div>
        )}

        {active.overlay === "delete" && selectedNotification && (
          <div className="wm-confirm">
            <p>Delete <strong>{selectedNotification.title}</strong>? This cannot be undone.</p>
            <div className="wm-modal-actions">
              <button type="button" className="btn wm-btn wm-btn--ghost" onClick={() => openOverlay(null)}>Cancel</button>
              <button type="button" className="btn wm-btn wm-btn--danger" onClick={() => deleteMutation.mutate({ id: selectedNotification.id })}>Delete</button>
            </div>
          </div>
        )}

        {active.overlay === "bulk" && (
          <div>
            <p className="wm-body-text">{selected.length} notification(s) selected. Clearing is local and irreversible.</p>
            <div className="wm-modal-actions">
              <button type="button" className="btn wm-btn wm-btn--ghost" onClick={() => openOverlay(null)}>Cancel</button>
              <button type="button" className="btn wm-btn wm-btn--outline" disabled={!selected.length} onClick={() => { bulkMutation.mutate({ ids: selected, action: "archive" }); openOverlay(null); }}>Archive instead</button>
              <button type="button" className="btn wm-btn wm-btn--danger" disabled={!selected.length} onClick={() => { bulkMutation.mutate({ ids: selected, action: "delete" }); openOverlay(null); }}>Delete selected</button>
            </div>
          </div>
        )}

        {active.overlay === "matrix-help" && (
          <div className="wm-help">
            {[
              ["bi-check2-circle", "Sensible defaults", "Repayment reminders default to in-app + SMS + WhatsApp. Receipts default to in-app + WhatsApp."],
              ["bi-lock-fill", "Locked safety", "SOS incidents and claims always fire in-app, SMS and WhatsApp. Those cells can't be switched off."],
              ["bi-shield-lock", "Money-touching", "Turning off every channel for a money-in event still leaves the in-app ledger record."],
            ].map(([icon, title, text]) => (
              <div key={title} className="wm-help__item"><span className="wm-icon-tile wm-tone-blue"><i className={`bi ${icon}`} aria-hidden="true" /></span><div><strong>{title}</strong><p>{text}</p></div></div>
            ))}
          </div>
        )}

        {active.overlay === "channel-info" && (
          <div>
            <div className="wm-channel-head"><span className="wm-icon-tile wm-tone-blue"><i className={`bi ${notifChannelMeta[channelInfo].icon}`} aria-hidden="true" /></span><div><strong>{notifChannelMeta[channelInfo].label}</strong><small>{channelInfo === "sms" ? "Africa's Talking · SIMULATED" : channelInfo === "whatsapp" ? "WhatsApp Cloud API · SIMULATED" : channelInfo === "email" ? "Resend · SIMULATED" : channelInfo === "push" ? "Web push · SIMULATED" : "In-app ledger feed"}</small></div></div>
            <p className="wm-body-text mt-3">{channelInfo === "sms" ? "Subject to your daily SMS cap and quiet hours. Falls back to WhatsApp when capped." : "Subject to quiet hours. Critical SOS always overrides."}</p>
            <div className="wm-modal-actions"><button type="button" className="btn wm-btn wm-btn--primary" onClick={() => { openOverlay("test"); testMutation.mutate({ channel: channelInfo }); }}>Send a test</button></div>
          </div>
        )}

        {active.overlay === "export" && (
          <div>
            <p className="wm-body-text">Export the notification audit as CSV. Generated locally.</p>
            <div className="wm-modal-actions">
              <button type="button" className="btn wm-btn wm-btn--ghost" onClick={() => openOverlay(null)}>Cancel</button>
              <button type="button" className="btn wm-btn wm-btn--primary" onClick={() => { saveAuditCsv(audit, notify); openOverlay(null); }}>Download CSV</button>
            </div>
          </div>
        )}

        {active.overlay === "policy" && (
          <div><p className="wm-body-text">Delivery follows WORKMO's event × channel defaults, quiet hours and SMS caps. Records are retained 7 years.</p><div className="wm-modal-actions"><Link className="btn wm-btn wm-btn--primary" to="/policies">Open H-9 policies</Link></div></div>
        )}

        {active.overlay === "support" && (
          <div><p className="wm-body-text">Record a local support note about delivery. Nothing is sent in this preview.</p><div className="wm-modal-actions"><button type="button" className="btn wm-btn wm-btn--primary" onClick={() => { openOverlay(null); notify("SIMULATED: support note recorded locally.", "warning"); }}>Record note</button></div></div>
        )}

        {active.overlay === "help" && (
          <div className="wm-help">
            {[
              ["bi-grid-3x3-gap", "Matrix", "Pick exactly which channels each of the 12 finance events uses."],
              ["bi-sliders2", "Alert rules", "Add thresholds like balance-below or large-debit on top of standard events."],
              ["bi-moon-stars", "Quiet hours", "Hold non-critical messages overnight; SOS still breaks through."],
              ["bi-send-check", "Test send", "Prove a channel works with a SIMULATED proof."],
            ].map(([icon, title, text]) => (
              <div key={title} className="wm-help__item"><span className="wm-icon-tile wm-tone-blue"><i className={`bi ${icon}`} aria-hidden="true" /></span><div><strong>{title}</strong><p>{text}</p></div></div>
            ))}
            <button type="button" className="btn wm-btn wm-btn--primary w-100" onClick={() => openOverlay("test")}>Test a channel</button>
          </div>
        )}
      </Overlay>
    </div>
  );
}

function getMeta(overlay: OverlayKind | null, notification?: FinanceNotification, alert?: AlertRule): { title: string; eyebrow?: string; description?: string; size?: "sm" | "md" | "lg"; type?: "dialog" | "drawer" } {
  switch (overlay) {
    case "mute": return { title: "Mute notification?", eyebrow: notification?.id, size: "sm" };
    case "archive": return { title: "Archive notification", eyebrow: notification?.id, size: "sm" };
    case "delete": return { title: "Delete notification?", eyebrow: notification?.id, size: "sm" };
    case "bulk": return { title: "Clear selected", eyebrow: "S8 · bulk actions", size: "sm" };
    case "matrix-help": return { title: "Matrix defaults", eyebrow: "S2 · event × channel", type: "drawer" };
    case "channel-info": return { title: "Channel details", eyebrow: "S2 · delivery channel", size: "sm" };
    case "export": return { title: "Export audit", eyebrow: "F-14 · notifications", size: "sm" };
    case "policy": return { title: "Notification policy", eyebrow: "H-9", size: "sm" };
    case "support": return { title: "Notification support", eyebrow: "SIMULATED", size: "sm" };
    case "help": return { title: "How notifications work", eyebrow: "F-14 · guide", type: "drawer" };
    case "alert": return { title: alert?.label ?? "Alert rule", eyebrow: "S4 · alert rule builder" };
    default: return { title: "Notifications" };
  }
}

function saveAuditCsv(audit: NotifDashboardData["audit"], notify: (m: string, t?: "success" | "warning" | "danger" | "info") => void) {
  const rows = [["Event", "Time EAT", "Actor", "Action", "Detail", "Reference"], ...audit.map((e) => [e.id, e.at, e.actor, e.action, e.detail, e.ref])];
  saveCsv("workmo-notifications-audit.csv", rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(",")).join("\r\n"));
  notify("Notification audit exported locally.", "success");
}

