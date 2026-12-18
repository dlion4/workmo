import { useEffect, useState } from "react";
import { Overlay } from "@/finance-dashboard/components/Overlay";
import { formatEAT, shortEAT } from "@/finance-dashboard/data/format";
import type {
  CommsAttachmentKind,
  CommsBroadcast,
  CommsChannel,
  CommsChannelPreference,
  CommsMessage,
} from "@/finance-dashboard/types/finance";

export const channelMeta: Record<CommsChannel, { label: string; icon: string; cls: string }> = {
  inapp: { label: "In-app", icon: "bi-app-indicator", cls: "inapp" },
  whatsapp: { label: "WhatsApp", icon: "bi-whatsapp", cls: "whatsapp" },
  sms: { label: "SMS", icon: "bi-chat-dots", cls: "sms" },
  email: { label: "Email", icon: "bi-envelope", cls: "email" },
};

const kindMeta: Record<CommsBroadcast["kind"] | NonNullable<CommsBroadcast["actionable"]>["overlay"] | CommsAttachmentKind, string> = {
  "payment-due": "bi-calendar2-check",
  "statement-ready": "bi-file-earmark-text",
  "advance-eligible": "bi-cash-coin",
  "rate-change": "bi-percent",
  statement: "bi-file-earmark-text",
  receipt: "bi-receipt",
  schedule: "bi-calendar2-week",
  policy: "bi-shield-check",
  loan: "bi-cash-stack",
  advance: "bi-cash-coin",
  rate: "bi-percent",
};

export function ChannelBadge({ channel }: { channel: CommsChannel }) {
  const meta = channelMeta[channel];
  return (
    <span className={`wm-ch-channel wm-ch-channel--${meta.cls}`}>
      <i className={`bi ${meta.icon}`} aria-hidden="true" /> {meta.label}
    </span>
  );
}

interface ComposeProps {
  open: boolean;
  title: string;
  eyebrow: string;
  topics: Array<{ id: string; label: string }>;
  initialThreadId?: string;
  initialBody?: string;
  initialChannel?: CommsChannel;
  attachments: Array<{ id: string; name: string; kind: CommsAttachmentKind; sizeKb: number; ref: string; threadId: string }>;
  onClose: () => void;
  onSend: (input: { threadId: string; body: string; channel: CommsChannel; attachmentIds: string[] }) => Promise<void>;
}

export function ComposeModal({
  open,
  title,
  eyebrow,
  topics,
  initialThreadId,
  initialBody = "",
  initialChannel = "inapp",
  attachments,
  onClose,
  onSend,
}: ComposeProps) {
  const [threadId, setThreadId] = useState(initialThreadId ?? topics[0]?.id ?? "");
  const [body, setBody] = useState(initialBody);
  const [channel, setChannel] = useState<CommsChannel>(initialChannel);
  const [picked, setPicked] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setThreadId(initialThreadId ?? topics[0]?.id ?? "");
    setBody(initialBody);
    setChannel(initialChannel);
    setPicked([]);
    setError("");
  }, [open, initialThreadId, initialBody, initialChannel, topics]);

  const send = async () => {
    if (body.trim().length < 4) {
      setError("Write a message before sending.");
      return;
    }
    setError("");
    setBusy(true);
    try {
      await onSend({ threadId, body, channel, attachmentIds: picked });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "The message could not be sent.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Overlay open={open} title={title} eyebrow={eyebrow} description="SIMULATED · your message stays in this preview and is logged to the audit trail." size="lg" onClose={onClose} className="page-fin-communications">
      <label className="wm-label-text" htmlFor="wm-cm-thread">Send to</label>
      <select id="wm-cm-thread" className="form-select wm-input" value={threadId} onChange={(e) => setThreadId(e.target.value)}>
        {topics.map((topic) => <option key={topic.id} value={topic.id}>{topic.label}</option>)}
      </select>

      <span className="wm-label-text mt-3">Channel</span>
      <div className="wm-preset-row">
        {(Object.keys(channelMeta) as CommsChannel[]).map((item) => (
          <button key={item} type="button" className={channel === item ? "is-active" : ""} onClick={() => setChannel(item)}>
            <i className={`bi ${channelMeta[item].icon}`} aria-hidden="true" /> {channelMeta[item].label}
          </button>
        ))}
      </div>

      <label className="wm-label-text" htmlFor="wm-cm-body">Message</label>
      <textarea id="wm-cm-body" rows={5} className="form-control wm-input" value={body} onChange={(e) => setBody(e.target.value)} placeholder="Type your message to the finance team…" />
      <span className="wm-label-text mt-2">{body.trim().length} characters · min 4</span>

      <span className="wm-label-text mt-3">Attach records (max 3)</span>
      {attachments.length === 0 ? (
        <p className="wm-muted-text">No records available to attach.</p>
      ) : (
        <div className="wm-attach-pick">
          {attachments.slice(0, 6).map((file) => (
            <label key={file.id} className={`wm-attach-pick__item ${picked.includes(file.id) ? "is-picked" : ""}`}>
              <input
                type="checkbox"
                checked={picked.includes(file.id)}
                onChange={() => setPicked((cur) => (cur.includes(file.id) ? cur.filter((x) => x !== file.id) : picked.length >= 3 ? cur : [...cur, file.id]))}
              />
              <i className={`bi ${kindMeta[file.kind] ?? "bi-paperclip"}`} aria-hidden="true" />
              <span className="wm-attach-pick__name">{file.name}</span>
              <small className="wm-num">{file.sizeKb} KB</small>
            </label>
          ))}
        </div>
      )}

      {error && <p className="wm-error"><i className="bi bi-exclamation-circle" aria-hidden="true" /> {error}</p>}

      <div className="wm-modal-actions">
        <button type="button" className="btn wm-btn wm-btn--ghost" onClick={onClose}>Cancel</button>
        <button type="button" className="btn wm-btn wm-btn--primary" disabled={busy || body.trim().length < 4} onClick={() => void send()}>
          {busy ? <><span className="wm-spin" /> Sending</> : <>Send message <i className="bi bi-send" aria-hidden="true" /></>}
        </button>
      </div>
    </Overlay>
  );
}

export function BroadcastDrawer({
  open,
  broadcast,
  onClose,
  onAck,
  onAction,
}: {
  open: boolean;
  broadcast?: CommsBroadcast;
  onClose: () => void;
  onAck: (id: string) => void;
  onAction: (overlay: NonNullable<CommsBroadcast["actionable"]>["overlay"]) => void;
}) {
  return (
    <Overlay open={open} title={broadcast?.title ?? "Broadcast"} eyebrow="S4 · finance broadcast" description="Sent by WORKMO finance. Acknowledge to confirm you have read it." type="drawer" onClose={onClose} className="page-fin-communications">
      {broadcast ? (
        <>
          <div className="wm-bcast-head">
            <span className="wm-icon-tile wm-tone-blue"><i className={`bi ${kindMeta[broadcast.kind] ?? "bi-megaphone"}`} aria-hidden="true" /></span>
            <div>
              <span className="wm-kicker">{broadcast.kind.replace(/-/g, " ")}</span>
              <strong>{broadcast.title}</strong>
              <small>{formatEAT(broadcast.sentAt)} EAT</small>
            </div>
          </div>
          <p className="wm-body-text">{broadcast.body}</p>
          <dl className="wm-review">
            <div><dt>Audience</dt><dd>{broadcast.audience}</dd></div>
            <div><dt>Channels</dt><dd>{broadcast.channels.map((c) => channelMeta[c].label).join(" · ")}</dd></div>
            <div><dt>Status</dt><dd>{broadcast.acknowledged ? "Acknowledged" : "Awaiting acknowledgement"}</dd></div>
            <div><dt>Reference</dt><dd className="wm-mono">{broadcast.id}</dd></div>
          </dl>
          <div className="wm-modal-actions">
            {broadcast.actionable && (
              <button type="button" className="btn wm-btn wm-btn--primary" onClick={() => onAction(broadcast.actionable!.overlay)}>
                {broadcast.actionable.label} <i className="bi bi-arrow-up-right" aria-hidden="true" />
              </button>
            )}
            {!broadcast.acknowledged && (
              <button type="button" className="btn wm-btn wm-btn--outline" onClick={() => onAck(broadcast.id)}>
                <i className="bi bi-check2" aria-hidden="true" /> Acknowledge
              </button>
            )}
          </div>
        </>
      ) : (
        <p className="wm-muted-text">Broadcast not found.</p>
      )}
    </Overlay>
  );
}

export function AttachmentModal({
  open,
  file,
  onClose,
  onDownload,
}: {
  open: boolean;
  file?: { id: string; name: string; kind: CommsAttachmentKind; sizeKb: number; ref: string; sharedAt: string; byMe: boolean };
  onClose: () => void;
  onDownload: (file: { name: string; ref: string; kind: CommsAttachmentKind; sizeKb: number }) => void;
}) {
  return (
    <Overlay open={open} title={file?.name ?? "Attachment"} eyebrow="S6 · shared record" description="SIMULATED preview · files are generated locally, not fetched from a server." size="md" onClose={onClose} className="page-fin-communications">
      {file ? (
        <>
          <div className="wm-file-preview">
            <span className="wm-icon-tile wm-icon-tile--lg wm-tone-blue"><i className={`bi ${kindMeta[file.kind] ?? "bi-paperclip"}`} aria-hidden="true" /></span>
            <strong className="wm-file-preview__name">{file.name}</strong>
            <span className="wm-kicker">{file.kind}</span>
            <span className="wm-num">{file.sizeKb} KB · shared {shortEAT(file.sharedAt)}</span>
            <span className="wm-mono">{file.ref}</span>
          </div>
          <dl className="wm-review mt-3">
            <div><dt>Owner</dt><dd>{file.byMe ? "Shared by you" : "Shared by WORKMO finance"}</dd></div>
            <div><dt>Retention</dt><dd>7 years per WORKMO policy</dd></div>
            <div><dt>Integrity</dt><dd className="wm-mono">hmac:{file.ref.slice(-4)}…{file.kind.slice(0, 2)}</dd></div>
          </dl>
          <div className="wm-modal-actions">
            <button type="button" className="btn wm-btn wm-btn--primary" onClick={() => onDownload(file)}>
              <i className="bi bi-download" aria-hidden="true" /> Download CSV summary
            </button>
          </div>
        </>
      ) : (
        <p className="wm-muted-text">Attachment not found.</p>
      )}
    </Overlay>
  );
}

export function PreferenceModal({
  open,
  pref,
  onClose,
  onSave,
}: {
  open: boolean;
  pref?: CommsChannelPreference;
  onClose: () => void;
  onSave: (input: { id: string; primary: CommsChannel; fallback: CommsChannel; quietHours: boolean }) => Promise<void>;
}) {
  const [primary, setPrimary] = useState<CommsChannel>("inapp");
  const [fallback, setFallback] = useState<CommsChannel>("sms");
  const [quiet, setQuiet] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open || !pref) return;
    setPrimary(pref.primary);
    setFallback(pref.fallback);
    setQuiet(pref.quietHours);
    setError("");
  }, [open, pref]);

  const save = async () => {
    if (!pref) return;
    if (primary === fallback) {
      setError("Choose a different fallback channel.");
      return;
    }
    setError("");
    setBusy(true);
    try {
      await onSave({ id: pref.id, primary, fallback, quietHours: quiet });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save preference.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Overlay open={open} title={pref?.topic ?? "Channel preference"} eyebrow="S7 · delivery class" description="Pick the primary and fallback channel for this class of finance message." size="md" onClose={onClose} className="page-fin-communications">
      {pref && (
        <>
          <span className="wm-label-text">Primary channel</span>
          <div className="wm-preset-row">
            {(Object.keys(channelMeta) as CommsChannel[]).map((item) => (
              <button key={item} type="button" className={primary === item ? "is-active" : ""} onClick={() => setPrimary(item)}>
                <i className={`bi ${channelMeta[item].icon}`} aria-hidden="true" /> {channelMeta[item].label}
              </button>
            ))}
          </div>
          <span className="wm-label-text">Fallback channel</span>
          <div className="wm-preset-row">
            {(Object.keys(channelMeta) as CommsChannel[]).map((item) => (
              <button key={item} type="button" className={fallback === item ? "is-active" : ""} onClick={() => setFallback(item)}>
                <i className={`bi ${channelMeta[item].icon}`} aria-hidden="true" /> {channelMeta[item].label}
              </button>
            ))}
          </div>
          <label className="wm-switch-row">
            <span><strong>Quiet hours (22:00 – 06:00 EAT)</strong><small>{pref.note}</small></span>
            <input type="checkbox" className="form-check-input" checked={quiet} onChange={(e) => setQuiet(e.target.checked)} />
          </label>
          {pref.topic.startsWith("SOS") && (
            <p className="wm-note wm-note--sos"><i className="bi bi-shield-exclamation" aria-hidden="true" /> Emergency class ignores quiet hours and fires on every channel.</p>
          )}
          {error && <p className="wm-error"><i className="bi bi-exclamation-circle" aria-hidden="true" /> {error}</p>}
          <div className="wm-modal-actions">
            <button type="button" className="btn wm-btn wm-btn--ghost" onClick={onClose}>Cancel</button>
            <button type="button" className="btn wm-btn wm-btn--primary" disabled={busy} onClick={() => void save()}>
              {busy ? <><span className="wm-spin" /> Saving</> : "Save preference"}
            </button>
          </div>
        </>
      )}
    </Overlay>
  );
}

export function ThreadDrawer({
  open,
  thread,
  messages,
  onClose,
  onSend,
  onMarkRead,
  onArchive,
  onEscalate,
  onOpenAttachment,
}: {
  open: boolean;
  thread?: { id: string; title: string; participant: string; participantRole: string; channel: CommsChannel; escalated: boolean };
  messages: CommsMessage[];
  onClose: () => void;
  onSend: (input: { threadId: string; body: string; channel: CommsChannel; attachmentIds: string[] }) => Promise<void>;
  onMarkRead: () => void;
  onArchive: () => void;
  onEscalate: () => void;
  onOpenAttachment: (attachmentId: string) => void;
}) {
  const [body, setBody] = useState("");
  const [channel, setChannel] = useState<CommsChannel>("inapp");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      setBody("");
      setChannel(thread?.channel ?? "inapp");
    }
  }, [open, thread]);

  const send = async () => {
    if (!thread || body.trim().length < 4) return;
    setBusy(true);
    try {
      await onSend({ threadId: thread.id, body, channel, attachmentIds: [] });
      setBody("");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Overlay open={open} title={thread?.title ?? "Thread"} eyebrow={thread ? `${thread.participant} · ${thread.participantRole}` : "Thread"} type="drawer" onClose={onClose} className="page-fin-communications">
      {thread && (
        <>
          <div className="wm-thread-toolbar">
            <ChannelBadge channel={thread.channel} />
            {thread.escalated && <span className="wm-flag wm-flag--escalated"><i className="bi bi-arrow-up-right" aria-hidden="true" /> Escalated</span>}
            <button type="button" className="wm-link-btn" onClick={onMarkRead}><i className="bi bi-check2-all" aria-hidden="true" /> Mark read</button>
            <button type="button" className="wm-link-btn" onClick={onArchive}><i className="bi bi-archive" aria-hidden="true" /> Archive</button>
            {!thread.escalated && <button type="button" className="wm-link-btn wm-link-btn--sos" onClick={onEscalate}><i className="bi bi-shield-exclamation" aria-hidden="true" /> Escalate</button>}
          </div>

          <div className="wm-bubbles">
            {messages.map((message) => (
              <div key={message.id} className={`wm-bubble-row ${message.direction === "out" ? "is-out" : "is-in"}`}>
                <div className="wm-bubble">
                  <span className="wm-bubble__author">{message.author}</span>
                  <p>{message.body}</p>
                  {message.attachments?.map((file) => (
                    <button key={file.id} type="button" className="wm-bubble__attach" onClick={() => onOpenAttachment(file.id)}>
                      <i className="bi bi-paperclip" aria-hidden="true" /> {file.name}
                      <small className="wm-num">{file.sizeKb} KB</small>
                    </button>
                  ))}
                  <span className="wm-bubble__meta">
                    <ChannelBadge channel={message.channel} />
                    <small>{formatEAT(message.at)} EAT</small>
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div className="wm-composer">
            <div className="wm-preset-row wm-preset-row--tight">
              {(Object.keys(channelMeta) as CommsChannel[]).map((item) => (
                <button key={item} type="button" className={channel === item ? "is-active" : ""} onClick={() => setChannel(item)}>
                  <i className={`bi ${channelMeta[item].icon}`} aria-hidden="true" /> {channelMeta[item].label}
                </button>
              ))}
            </div>
            <textarea rows={3} className="form-control wm-input" value={body} onChange={(e) => setBody(e.target.value)} placeholder="Reply in this thread…" />
            <button type="button" className="btn wm-btn wm-btn--primary w-100 mt-2" disabled={busy || body.trim().length < 4} onClick={() => void send()}>
              {busy ? <><span className="wm-spin" /> Sending</> : <>Send reply <i className="bi bi-send" aria-hidden="true" /></>}
            </button>
            <p className="wm-note"><i className="bi bi-info-circle" aria-hidden="true" /> SIMULATED · replies are stored locally and logged to the audit trail.</p>
          </div>
        </>
      )}
    </Overlay>
  );
}
