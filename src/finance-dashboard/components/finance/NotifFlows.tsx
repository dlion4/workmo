import { useEffect, useState } from "react";
import { Overlay } from "@/finance-dashboard/components/Overlay";
import { formatEAT, kes } from "@/finance-dashboard/data/format";
import type {
  AlertRule,
  DigestSettings,
  FinanceNotification,
  NotifChannel,
  NotifTestResult,
  QuietHoursSettings,
} from "@/finance-dashboard/types/finance";

export const notifChannelMeta: Record<NotifChannel, { label: string; icon: string; cls: string }> = {
  inapp: { label: "In-app", icon: "bi-app-indicator", cls: "inapp" },
  sms: { label: "SMS", icon: "bi-chat-dots", cls: "sms" },
  whatsapp: { label: "WhatsApp", icon: "bi-whatsapp", cls: "whatsapp" },
  email: { label: "Email", icon: "bi-envelope", cls: "email" },
  push: { label: "Push", icon: "bi-bell", cls: "push" },
};

export const notifChannels = Object.keys(notifChannelMeta) as NotifChannel[];

export function ChannelBadge({ channel, status }: { channel: NotifChannel; status?: string }) {
  const meta = notifChannelMeta[channel];
  return (
    <span className={`wm-ntf-channel wm-ntf-channel--${meta.cls}${status === "failed" ? " is-failed" : ""}${status === "skipped" ? " is-skipped" : ""}`}>
      <i className={`bi ${meta.icon}`} aria-hidden="true" /> {meta.label}
      {status === "failed" && <i className="bi bi-x-circle-fill" aria-label="delivery failed" />}
      {status === "skipped" && <i className="bi bi-dash-circle" aria-label="delivery skipped" />}
    </span>
  );
}

interface DetailProps {
  open: boolean;
  notification?: FinanceNotification;
  onClose: () => void;
  onRead: (read: boolean) => void;
  onMute: (muted: boolean) => void;
  onArchive: (archived: boolean) => void;
  onDelete: () => void;
  onNavigate: (to: string) => void;
}

export function NotificationDetailDrawer({ open, notification, onClose, onRead, onMute, onArchive, onDelete, onNavigate }: DetailProps) {
  return (
    <Overlay open={open} title={notification?.title ?? "Notification"} eyebrow="S3 · notification stream" type="drawer" onClose={onClose} className="page-fin-notifications">
      {notification ? (
        <>
          <div className="wm-ntf-detail-head">
            <span className={`wm-ntf-icon wm-tone-${notification.priority === "high" ? "sos" : notification.priority === "low" ? "blue" : "green"}`}>
              <i className={`bi ${notification.priority === "high" ? "bi-exclamation-triangle" : "bi-bell"}`} aria-hidden="true" />
            </span>
            <div>
              <span className="wm-kicker">{notification.eventKey.replace(/\./g, " · ")}</span>
              <strong>{notification.title}</strong>
              <small>{formatEAT(notification.at)} EAT</small>
            </div>
          </div>
          <p className="wm-ntf-detail-body">{notification.body}</p>
          {typeof notification.amountKes === "number" && (
            <div className="wm-ntf-amount"><span>Amount</span><strong className="wm-num">{kes(notification.amountKes)}</strong></div>
          )}
          <span className="wm-label-text mt-3">Channel delivery</span>
          <ul className="wm-ntf-deliveries">
            {notification.deliveries.map((delivery) => (
              <li key={delivery.channel}>
                <ChannelBadge channel={delivery.channel} status={delivery.status} />
                <span className={`wm-ntf-delivery-status is-${delivery.status}`}>{delivery.status}</span>
                <small>{formatEAT(delivery.at, { year: undefined })} EAT</small>
              </li>
            ))}
          </ul>
          <div className="wm-modal-actions wm-modal-actions--wrap">
            <button type="button" className="btn wm-btn wm-btn--primary" onClick={() => { onNavigate(notification.deepLink.to); onClose(); }}>
              {notification.deepLink.label} <i className="bi bi-arrow-up-right" aria-hidden="true" />
            </button>
            <button type="button" className="btn wm-btn wm-btn--outline" onClick={() => onRead(!notification.read)}>
              <i className={`bi ${notification.read ? "bi-envelope" : "bi-envelope-open"}`} aria-hidden="true" /> Mark {notification.read ? "unread" : "read"}
            </button>
            <button type="button" className="btn wm-btn wm-btn--outline" onClick={() => onMute(!notification.muted)}>
              <i className={`bi ${notification.muted ? "bi-bell" : "bi-bell-slash"}`} aria-hidden="true" /> {notification.muted ? "Unmute" : "Mute"}
            </button>
            <button type="button" className="btn wm-btn wm-btn--outline" onClick={() => onArchive(!notification.archived)}>
              <i className="bi bi-archive" aria-hidden="true" /> {notification.archived ? "Restore" : "Archive"}
            </button>
            <button type="button" className="btn wm-btn wm-btn--ghost wm-btn--danger-text" onClick={onDelete}>
              <i className="bi bi-trash3" aria-hidden="true" /> Delete
            </button>
          </div>
          <p className="wm-note"><i className="bi bi-info-circle" aria-hidden="true" /> SIMULATED deliveries · receipts are generated by the local notification adapter.</p>
        </>
      ) : (
        <p className="wm-muted-text">Notification not found.</p>
      )}
    </Overlay>
  );
}

export function AlertRuleWizard({
  open,
  rule,
  onClose,
  onSave,
}: {
  open: boolean;
  rule?: AlertRule;
  onClose: () => void;
  onSave: (rule: AlertRule) => Promise<void>;
}) {
  const [step, setStep] = useState(0);
  const [active, setActive] = useState(true);
  const [threshold, setThreshold] = useState(10_000);
  const [channels, setChannels] = useState<NotifChannel[]>(["inapp"]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open || !rule) return;
    setStep(0);
    setActive(rule.active);
    setThreshold(rule.thresholdKes || 10_000);
    setChannels(rule.channels.length ? rule.channels : ["inapp"]);
    setError("");
  }, [open, rule]);

  const isMissed = rule?.kind === "repayment-missed";
  const save = async () => {
    if (!rule) return;
    if (!channels.length) {
      setError("Pick at least one channel.");
      return;
    }
    setError("");
    setBusy(true);
    try {
      await onSave({ ...rule, active, thresholdKes: isMissed ? 0 : threshold, channels });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save rule.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Overlay open={open} title={rule?.label ?? "Alert rule"} eyebrow="S4 · alert rule builder" description="Choose the trigger, threshold and channels. SIMULATED evaluation runs locally." size="md" onClose={onClose} className="page-fin-notifications">
      {rule && (
        <>
          <div className="wm-stepper wm-stepper--three">
            {["Trigger", "Threshold", "Channels"].map((label, idx) => (
              <span key={label} className={`wm-stepper__step ${idx === step ? "is-current" : ""} ${idx < step ? "is-done" : ""}`}>
                <span>{idx < step ? <i className="bi bi-check2" /> : idx + 1}</span>{label}
              </span>
            ))}
          </div>

          {step === 0 && (
            <div>
              <p className="wm-body-text">{rule.description}</p>
              <label className="wm-switch-row">
                <span><strong>Rule active</strong><small>Pause to keep the rule without firing alerts.</small></span>
                <input type="checkbox" className="form-check-input" checked={active} onChange={(e) => setActive(e.target.checked)} />
              </label>
            </div>
          )}

          {step === 1 && (
            <div>
              {isMissed ? (
                <p className="wm-body-text">This rule fires on any failed collection — no threshold needed.</p>
              ) : (
                <>
                  <label className="wm-label-text" htmlFor="wm-alr-threshold">
                    Trigger when {rule.kind === "balance-below" ? "balance falls below" : rule.kind === "large-debit" ? "a debit exceeds" : "the SOS fund falls below"}: <strong className="wm-num">{kes(threshold)}</strong>
                  </label>
                  <input id="wm-alr-threshold" type="range" min={500} max={200_000} step={500} className="form-range" value={threshold} onChange={(e) => setThreshold(Number(e.target.value))} />
                  <div className="wm-preset-row">
                    {[2_000, 5_000, 10_000, 25_000, 50_000].map((v) => (
                      <button key={v} type="button" className={threshold === v ? "is-active" : ""} onClick={() => setThreshold(v)}>{kes(v)}</button>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}

          {step === 2 && (
            <div>
              <span className="wm-label-text">Channels</span>
              <div className="wm-channel-toggle-grid">
                {notifChannels.map((channel) => (
                  <button key={channel} type="button" className={`wm-channel-toggle ${channels.includes(channel) ? "is-on" : ""}`} onClick={() => setChannels((cur) => (cur.includes(channel) ? cur.filter((c) => c !== channel) : [...cur, channel]))}>
                    <i className={`bi ${notifChannelMeta[channel].icon}`} aria-hidden="true" /> {notifChannelMeta[channel].label}
                    <span className="wm-toggle-state">{channels.includes(channel) ? "On" : "Off"}</span>
                  </button>
                ))}
              </div>
              {error && <p className="wm-error"><i className="bi bi-exclamation-circle" aria-hidden="true" /> {error}</p>}
            </div>
          )}

          <div className="wm-modal-actions">
            <button type="button" className="btn wm-btn wm-btn--ghost" onClick={() => (step === 0 ? onClose() : setStep(step - 1))}>{step === 0 ? "Cancel" : "Back"}</button>
            {step < 2 ? (
              <button type="button" className="btn wm-btn wm-btn--primary" onClick={() => setStep(step + 1)}>Continue <i className="bi bi-arrow-right" aria-hidden="true" /></button>
            ) : (
              <button type="button" className="btn wm-btn wm-btn--primary" disabled={busy} onClick={() => void save()}>
                {busy ? <><span className="wm-spin" /> Saving</> : "Save rule"}
              </button>
            )}
          </div>
        </>
      )}
    </Overlay>
  );
}

const digestSections = ["Balance summary", "Repayments", "Statements", "SOS fund", "Advances"];

export function DigestModal({
  open,
  digest,
  onClose,
  onSave,
}: {
  open: boolean;
  digest: DigestSettings;
  onClose: () => void;
  onSave: (digest: DigestSettings) => Promise<void>;
}) {
  const [frequency, setFrequency] = useState<DigestSettings["frequency"]>(digest.frequency);
  const [time, setTime] = useState(digest.time);
  const [weekday, setWeekday] = useState(digest.weekday);
  const [channels, setChannels] = useState<NotifChannel[]>(digest.channels);
  const [sections, setSections] = useState<string[]>(digest.includeSections);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setFrequency(digest.frequency);
    setTime(digest.time);
    setWeekday(digest.weekday);
    setChannels(digest.channels);
    setSections(digest.includeSections);
    setError("");
  }, [open, digest]);

  const save = async () => {
    setError("");
    setBusy(true);
    try {
      await onSave({ frequency, time, weekday, channels, includeSections: sections });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save digest.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Overlay open={open} title="Finance digest" eyebrow="S5 · digest settings" description="A single summary instead of individual notifications. SIMULATED delivery." size="md" onClose={onClose} className="page-fin-notifications">
      <span className="wm-label-text">Frequency</span>
      <div className="wm-preset-row">
        {(["off", "daily", "weekly"] as const).map((f) => (
          <button key={f} type="button" className={frequency === f ? "is-active" : ""} onClick={() => setFrequency(f)}>
            {f === "off" ? "Off" : f === "daily" ? "Daily" : "Weekly"}
          </button>
        ))}
      </div>
      {frequency !== "off" && (
        <div className="row g-3 mt-1">
          <div className="col-6">
            <label className="wm-label-text" htmlFor="wm-digest-time">Send at (EAT)</label>
            <input id="wm-digest-time" type="time" className="form-control wm-input" value={time} onChange={(e) => setTime(e.target.value)} />
          </div>
          {frequency === "weekly" && (
            <div className="col-6">
              <label className="wm-label-text" htmlFor="wm-digest-day">Day</label>
              <select id="wm-digest-day" className="form-select wm-input" value={weekday} onChange={(e) => setWeekday(e.target.value)}>
                {["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"].map((day) => <option key={day}>{day}</option>)}
              </select>
            </div>
          )}
        </div>
      )}
      <span className="wm-label-text mt-3">Include</span>
      <div className="wm-check-grid">
        {digestSections.map((section) => (
          <label key={section} className="wm-check-item">
            <input type="checkbox" checked={sections.includes(section)} onChange={() => setSections((cur) => (cur.includes(section) ? cur.filter((s) => s !== section) : [...cur, section]))} />
            {section}
          </label>
        ))}
      </div>
      <span className="wm-label-text mt-3">Channels</span>
      <div className="wm-channel-toggle-grid">
        {notifChannels.map((channel) => (
          <button key={channel} type="button" className={`wm-channel-toggle ${channels.includes(channel) ? "is-on" : ""}`} onClick={() => setChannels((cur) => (cur.includes(channel) ? cur.filter((c) => c !== channel) : [...cur, channel]))}>
            <i className={`bi ${notifChannelMeta[channel].icon}`} aria-hidden="true" /> {notifChannelMeta[channel].label}
            <span className="wm-toggle-state">{channels.includes(channel) ? "On" : "Off"}</span>
          </button>
        ))}
      </div>
      {error && <p className="wm-error"><i className="bi bi-exclamation-circle" aria-hidden="true" /> {error}</p>}
      <div className="wm-modal-actions">
        <button type="button" className="btn wm-btn wm-btn--ghost" onClick={onClose}>Cancel</button>
        <button type="button" className="btn wm-btn wm-btn--primary" disabled={busy} onClick={() => void save()}>
          {busy ? <><span className="wm-spin" /> Saving</> : "Save digest"}
        </button>
      </div>
    </Overlay>
  );
}

export function QuietHoursModal({
  open,
  settings,
  onClose,
  onSave,
}: {
  open: boolean;
  settings: QuietHoursSettings;
  onClose: () => void;
  onSave: (settings: QuietHoursSettings) => Promise<void>;
}) {
  const [enabled, setEnabled] = useState(settings.enabled);
  const [start, setStart] = useState(settings.start);
  const [end, setEnd] = useState(settings.end);
  const [override, setOverride] = useState(settings.overrideCritical);
  const [cap, setCap] = useState(settings.smsPerDayCap);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setEnabled(settings.enabled);
    setStart(settings.start);
    setEnd(settings.end);
    setOverride(settings.overrideCritical);
    setCap(settings.smsPerDayCap);
    setError("");
  }, [open, settings]);

  const save = async () => {
    setError("");
    setBusy(true);
    try {
      await onSave({ ...settings, enabled, start, end, overrideCritical: override, smsPerDayCap: cap });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save quiet hours.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Overlay open={open} title="Quiet hours & rate limits" eyebrow="S6 · delivery controls" size="md" onClose={onClose} className="page-fin-notifications">
      <label className="wm-switch-row">
        <span><strong>Quiet hours</strong><small>Hold non-critical messages while you rest.</small></span>
        <input type="checkbox" className="form-check-input" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} />
      </label>
      <div className="row g-3 mt-1">
        <div className="col-6">
          <label className="wm-label-text" htmlFor="wm-qh-start">From</label>
          <input id="wm-qh-start" type="time" className="form-control wm-input" value={start} onChange={(e) => setStart(e.target.value)} />
        </div>
        <div className="col-6">
          <label className="wm-label-text" htmlFor="wm-qh-end">To</label>
          <input id="wm-qh-end" type="time" className="form-control wm-input" value={end} onChange={(e) => setEnd(e.target.value)} />
        </div>
      </div>
      <p className="wm-muted-text mt-2">{settings.timezone}</p>
      <label className="wm-switch-row">
        <span><strong>Critical override</strong><small>SOS and missed repayments ignore quiet hours.</small></span>
        <input type="checkbox" className="form-check-input" checked={override} onChange={(e) => setOverride(e.target.checked)} />
      </label>
      <label className="wm-label-text mt-3" htmlFor="wm-qh-cap">SMS per day cap: <strong className="wm-num">{cap}</strong></label>
      <input id="wm-qh-cap" type="range" min={0} max={30} className="form-range" value={cap} onChange={(e) => setCap(Number(e.target.value))} />
      <p className="wm-note"><i className="bi bi-info-circle" aria-hidden="true" /> {settings.smsSentToday} SMS sent today. Beyond the cap, delivery falls back to WhatsApp then in-app.</p>
      {error && <p className="wm-error"><i className="bi bi-exclamation-circle" aria-hidden="true" /> {error}</p>}
      <div className="wm-modal-actions">
        <button type="button" className="btn wm-btn wm-btn--ghost" onClick={onClose}>Cancel</button>
        <button type="button" className="btn wm-btn wm-btn--primary" disabled={busy} onClick={() => void save()}>
          {busy ? <><span className="wm-spin" /> Saving</> : "Save controls"}
        </button>
      </div>
    </Overlay>
  );
}

export function TestSendModal({
  open,
  tests,
  isPending,
  lastResult,
  onClose,
  onSend,
}: {
  open: boolean;
  tests: NotifTestResult[];
  isPending: boolean;
  lastResult?: NotifTestResult;
  onClose: () => void;
  onSend: (channel: NotifChannel) => void;
}) {
  return (
    <Overlay open={open} title="Test delivery" eyebrow="S7 · SIMULATED proof" description="Send a proof to one channel. Nothing leaves this preview." size="md" onClose={onClose} className="page-fin-notifications">
      <div className="wm-channel-toggle-grid">
        {notifChannels.map((channel) => (
          <button key={channel} type="button" className="wm-channel-toggle" disabled={isPending} onClick={() => onSend(channel)}>
            <i className={`bi ${notifChannelMeta[channel].icon}`} aria-hidden="true" /> {notifChannelMeta[channel].label}
            <span className="wm-toggle-state">Send test</span>
          </button>
        ))}
      </div>
      {lastResult && (
        <div className={`wm-result ${lastResult.ok ? "wm-result--ok" : "wm-result--bad"}`}>
          <i className={`bi ${lastResult.ok ? "bi-check2-circle" : "bi-x-circle"}`} aria-hidden="true" />
          <div><strong>{notifChannelMeta[lastResult.channel].label} · {lastResult.ok ? "accepted" : "failed"}</strong><small>{lastResult.note}</small></div>
        </div>
      )}
      <span className="wm-label-text mt-3">Recent proofs</span>
      <ul className="wm-list wm-list--plain">
        {tests.map((test) => (
          <li key={test.channel} className="wm-log-row">
            <strong>{notifChannelMeta[test.channel].label} · {test.ok ? "OK" : "Failed"}</strong>
            <small>{test.note}</small>
            <small>{formatEAT(test.at)} EAT</small>
          </li>
        ))}
      </ul>
      <div className="wm-modal-actions">
        <button type="button" className="btn wm-btn wm-btn--ghost" onClick={onClose}>Close</button>
      </div>
    </Overlay>
  );
}
