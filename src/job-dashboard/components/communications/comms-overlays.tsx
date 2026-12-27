"use client";

import Link from "@/compat/link";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Overlay } from "@/job-dashboard/components/ui/overlay";
import { useToast } from "@/job-dashboard/components/ui/toast";
import { chipStyle } from "@/job-dashboard/lib/format";
import {
  threadClassMeta,
  type Broadcast,
  type CommsAttachment,
  type CommsMessage,
  type CommsThread,
  type ThreadChannel,
  type ThreadClass,
} from "@/job-dashboard/data/communications";

const channels: ThreadChannel[] = ["In-app", "SMS", "WhatsApp", "Email"];

/* Compose new thread (3-step) ------------------------------------------ */
const composeSchema = z.object({
  title: z.string().min(3, "Give the thread a title"),
  body: z.string().min(10, "Message must be at least 10 characters"),
});

type ComposeValues = z.infer<typeof composeSchema>;

export function ComposeModal({
  open,
  onClose,
  kind,
  prefill,
  title,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  kind: ThreadClass;
  prefill: string;
  title: string;
  onCreated: (threadTitle: string) => void;
}) {
  const toast = useToast();
  const [step, setStep] = useState(1);
  const [channel, setChannel] = useState<ThreadChannel>("In-app");
  const [sending, setSending] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    trigger,
    formState: { errors },
    reset,
  } = useForm<ComposeValues>({
    resolver: zodResolver(composeSchema),
    mode: "onTouched",
    defaultValues: { title, body: prefill },
  });

  useEffect(() => {
    if (!open) return;
    setStep(1);
    setChannel("In-app");
    reset({ title, body: prefill });
  }, [open, title, prefill, reset]);

  const submit = handleSubmit(async (values) => {
    setSending(true);
    try {
      const response = await fetch("/api/comms/threads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind, title: values.title, body: values.body, channel }),
      });
      const payload = (await response.json()) as { ok: boolean; thread?: CommsThread };
      if (payload.ok) {
        onCreated(payload.thread?.title ?? values.title);
        toast.push(`Thread created via ${channel} (SIMULATED delivery — nothing was sent).`, "warn");
        onClose();
      } else {
        toast.push("Thread could not be created. Try again.", "warn");
      }
    } catch {
      toast.push("Comms service unavailable. Try the 24/7 line.", "warn");
    } finally {
      setSending(false);
    }
  });

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Message WORKMO"
      subtitle={`${threadClassMeta[kind].label} · 3 steps`}
      eyebrow="New thread"
      size="md"
      footer={
        <>
          <span className="me-auto wm-muted" style={{ fontSize: "0.75rem" }}>
            Step {step} of 3
          </span>
          {step > 1 ? (
            <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => setStep(step - 1)}>
              Back
            </button>
          ) : null}
          {step < 3 ? (
            <button
              type="button"
              className="wm-btn wm-btn--primary wm-btn--sm"
              onClick={async () => {
                if (step === 1) {
                  const valid = await trigger("title", { shouldFocus: true });
                  if (!valid) return;
                }
                if (step === 2) {
                  const valid = await trigger("body", { shouldFocus: true });
                  if (!valid) return;
                }
                setStep(step + 1);
              }}
            >
              Continue
              <i className="bi bi-arrow-right" aria-hidden="true" />
            </button>
          ) : (
            <button type="submit" form="wm-compose-form" className="wm-btn wm-btn--primary wm-btn--sm" disabled={sending}>
              {sending ? "Sending…" : "Send message"}
            </button>
          )}
        </>
      }
    >
      <form id="wm-compose-form" onSubmit={submit} noValidate>
        <ol className="d-flex flex-wrap gap-2 list-unstyled mb-3">
          {["Subject", "Message", "Channel"].map((label, index) => (
            <li key={label} className="flex-grow-1">
              <div
                className="d-flex align-items-center gap-2 p-2 px-3 h-100"
                style={{
                  borderRadius: 10,
                  border: `1px solid ${step >= index + 1 ? "var(--brand-primary)" : "var(--border-subtle)"}`,
                  background: step >= index + 1 ? "rgba(21,101,216,0.06)" : "var(--surface-1)",
                  fontSize: "0.8125rem",
                  fontWeight: 600,
                }}
              >
                <span
                  className="wm-num d-grid"
                  style={{
                    width: 20,
                    height: 20,
                    placeItems: "center",
                    borderRadius: 999,
                    fontSize: "0.6875rem",
                    background: step >= index + 1 ? "var(--brand-primary)" : "var(--surface-3)",
                    color: step >= index + 1 ? "var(--text-on-primary)" : "var(--text-secondary)",
                  }}
                >
                  {step > index + 1 ? "✓" : index + 1}
                </span>
                {label}
              </div>
            </li>
          ))}
        </ol>

        {step === 1 ? (
          <div className="d-flex flex-column gap-3">
            <div>
              <label className="wm-label" htmlFor="compose-title">
                Subject
              </label>
              <input id="compose-title" className="form-control mt-1" {...register("title")} />
              {errors.title ? <div className="wm-field-error">{errors.title.message}</div> : null}
            </div>
            <div className="wm-card p-3" style={{ background: "var(--surface-2)" }}>
              <div className="d-flex flex-wrap align-items-center gap-2">
                <span className="wm-chip" style={chipStyle(threadClassMeta[kind].tone)}>
                  {threadClassMeta[kind].label}
                </span>
                <span className="wm-chip wm-chip--neutral">Worker · Oscar Kipkania</span>
              </div>
              <p className="mb-0 mt-2" style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>
                Threads route to the right desk automatically — support, agent, compliance, finance or SOS ops.
              </p>
            </div>
          </div>
        ) : null}

        {step === 2 ? (
          <div className="d-flex flex-column gap-3">
            <div>
              <label className="wm-label" htmlFor="compose-body">
                Your message
              </label>
              <textarea id="compose-body" className="form-control mt-1" rows={5} {...register("body")} />
              {errors.body ? <div className="wm-field-error">{errors.body.message}</div> : null}
            </div>
            <div className="d-flex flex-wrap gap-2">
              {["Please confirm the deadline", "I have uploaded evidence", "This is urgent — I feel unsafe"].map((snippet) => (
                <button
                  key={snippet}
                  type="button"
                  className="wm-btn wm-btn--ghost wm-btn--sm"
                  onClick={() => setValue("body", `${watch("body")} ${snippet}.`.trim(), { shouldValidate: true })}
                >
                  + {snippet}
                </button>
              ))}
            </div>
          </div>
        ) : null}

        {step === 3 ? (
          <div className="d-flex flex-column gap-3">
            <div>
              <span className="wm-label">Send via</span>
              <div className="d-flex flex-wrap gap-2 mt-1">
                {channels.map((option) => (
                  <button
                    key={option}
                    type="button"
                    className={`wm-btn wm-btn--sm ${channel === option ? "wm-btn--primary" : "wm-btn--outline"}`}
                    onClick={() => setChannel(option)}
                    aria-pressed={channel === option}
                  >
                    <i
                      className={`bi ${
                        option === "WhatsApp" ? "bi-whatsapp" : option === "SMS" ? "bi-chat-dots" : option === "Email" ? "bi-envelope" : "bi-chat-square-text"
                      }`}
                      aria-hidden="true"
                    />
                    {option}
                  </button>
                ))}
              </div>
            </div>
            <div className="wm-card p-3" style={{ background: "var(--surface-2)" }}>
              <div className="wm-label mb-1">Summary</div>
              <div style={{ fontWeight: 600, fontSize: "0.8125rem" }}>{watch("title")}</div>
              <p className="mb-0 mt-1" style={{ fontSize: "0.8125rem", color: "var(--text-secondary)" }}>
                {watch("body")}
              </p>
            </div>
            <span className="wm-sim-badge">SIMULATED DELIVERY</span>
          </div>
        ) : null}
      </form>
    </Overlay>
  );
}

/* Attachment picker ---------------------------------------------------- */
export function AttachModal({
  open,
  onClose,
  attachments,
  selected,
  onApply,
}: {
  open: boolean;
  onClose: () => void;
  attachments: CommsAttachment[];
  selected: string[];
  onApply: (ids: string[]) => void;
}) {
  const [draft, setDraft] = useState<string[]>(selected);

  useEffect(() => {
    if (open) setDraft(selected);
  }, [open, selected]);

  const toggle = (id: string) => setDraft((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Attach from your vault"
      subtitle="Documents and images already stored by WORKMO."
      eyebrow="Attachments · J-7"
      size="md"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="wm-btn wm-btn--primary wm-btn--sm"
            onClick={() => {
              onApply(draft);
              onClose();
            }}
          >
            Attach {draft.length || ""}
          </button>
        </>
      }
    >
      <div className="d-flex flex-column gap-2">
        {attachments.slice(0, 8).map((attachment) => (
          <label
            key={attachment.id}
            className="d-flex align-items-center gap-2 p-2 px-3"
            style={{ border: "1px solid var(--border-subtle)", borderRadius: 10, fontSize: "0.8125rem", cursor: "pointer" }}
          >
            <input type="checkbox" checked={draft.includes(attachment.id)} onChange={() => toggle(attachment.id)} />
            <i className="bi bi-file-earmark-text" aria-hidden="true" style={{ color: "var(--brand-primary)" }} />
            <span className="flex-grow-1">
              <span style={{ fontWeight: 600, display: "block" }}>{attachment.name}</span>
              <span className="wm-muted wm-num" style={{ fontSize: "0.6875rem" }}>
                {attachment.ref} · {attachment.size}
              </span>
            </span>
          </label>
        ))}
        <Link href="/app/documents" className="wm-btn wm-btn--ghost wm-btn--sm align-self-start px-0">
          Open the full vault
          <i className="bi bi-arrow-right" aria-hidden="true" />
        </Link>
      </div>
    </Overlay>
  );
}

/* Thread details / takeover ------------------------------------------- */
export function ThreadInfoDrawer({
  thread,
  open,
  onClose,
  onPreferences,
  onResolve,
  onArchive,
  onLinked,
}: {
  thread: CommsThread | null;
  open: boolean;
  onClose: () => void;
  onPreferences: () => void;
  onResolve: () => void;
  onArchive: () => void;
  onLinked: () => void;
}) {
  if (!thread) return null;
  return (
    <Overlay
      open={open}
      onClose={onClose}
      title={thread.title}
      subtitle={thread.subtitle}
      eyebrow="Thread details"
      kind="drawer"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onArchive}>
            <i className="bi bi-archive" aria-hidden="true" />
            Archive
          </button>
          <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={onPreferences}>
            <i className="bi bi-sliders" aria-hidden="true" />
            Channels
          </button>
          <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={onResolve}>
            Mark resolved
          </button>
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        <div className="d-flex flex-wrap gap-2">
          <span className="wm-chip" style={chipStyle(threadClassMeta[thread.kind].tone)}>
            {threadClassMeta[thread.kind].label}
          </span>
          <span className="wm-chip wm-chip--neutral">{thread.channel}</span>
          <span className="wm-chip wm-chip--dot" style={chipStyle(thread.status === "resolved" ? "--brand-secondary" : thread.status === "escalated" ? "--brand-sos" : "--brand-primary")}>
            {thread.status}
          </span>
          <span className="wm-chip wm-chip--neutral">{thread.priority} priority</span>
        </div>
        <div className="row g-2">
          {[
            { label: "Reference", value: thread.ref },
            { label: "Last activity", value: thread.lastAt },
            { label: "SLA", value: thread.slaLabel },
            { label: "Linked case", value: thread.linkedRef ?? "Not case-linked" },
          ].map((item) => (
            <div className="col-12 col-sm-6" key={item.label}>
              <div className="wm-label">{item.label}</div>
              <div className="wm-num" style={{ fontSize: "0.8125rem" }}>
                {item.value}
              </div>
            </div>
          ))}
        </div>
        <div>
          <div className="wm-label mb-1">Participants</div>
          <div className="d-flex flex-wrap gap-1">
            {thread.participants.map((participant) => (
              <span key={participant} className="wm-chip wm-chip--neutral">
                {participant}
              </span>
            ))}
          </div>
        </div>
        {thread.linkedRef ? (
          <button type="button" className="wm-btn wm-btn--outline wm-btn--sm align-self-start" onClick={onLinked}>
            <i className="bi bi-link-45deg" aria-hidden="true" />
            Open linked case
          </button>
        ) : null}
      </div>
    </Overlay>
  );
}

/* Channel preferences (S7) --------------------------------------------- */
export function ChannelPreferencesModal({
  open,
  onClose,
  preferences,
  threadClass,
}: {
  open: boolean;
  onClose: () => void;
  preferences: { id: string; threadClass: ThreadClass; label: string; channels: ThreadChannel[]; quietHours: string }[];
  threadClass: ThreadClass;
}) {
  const toast = useToast();
  const [selected, setSelected] = useState(preferences.map((preference) => ({ ...preference })));
  const [quiet, setQuiet] = useState("21:00 – 06:00");

  const toggle = (id: string, channel: ThreadChannel) =>
    setSelected((current) =>
      current.map((preference) =>
        preference.id === id
          ? {
              ...preference,
              channels: preference.channels.includes(channel)
                ? preference.channels.filter((item) => item !== channel)
                : [...preference.channels, channel],
            }
          : preference,
      ),
    );

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Channel preferences"
      subtitle={`Notification routing per thread class · ${threadClass} highlighted`}
      eyebrow="S7 · Channels"
      size="lg"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="wm-btn wm-btn--primary wm-btn--sm"
            onClick={() => {
              toast.push("Channel preferences saved (SIMULATED delivery routing).", "success");
              onClose();
            }}
          >
            Save preferences
          </button>
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        <div>
          <label className="wm-label" htmlFor="quiet-hours">
            Quiet hours (SOS is never muted)
          </label>
          <input id="quiet-hours" className="form-control mt-1" value={quiet} onChange={(event) => setQuiet(event.target.value)} />
        </div>
        {selected.map((preference) => (
          <div
            key={preference.id}
            className="p-3"
            style={{
              border: `1px solid ${preference.threadClass === threadClass ? "var(--brand-primary)" : "var(--border-subtle)"}`,
              borderRadius: 12,
            }}
          >
            <div className="d-flex flex-wrap align-items-center gap-2 mb-2">
              <span className="wm-chip" style={chipStyle(threadClassMeta[preference.threadClass].tone)}>
                {threadClassMeta[preference.threadClass].label}
              </span>
              <span style={{ fontWeight: 600, fontSize: "0.8125rem" }}>{preference.label}</span>
              <span className="wm-muted ms-auto" style={{ fontSize: "0.6875rem" }}>
                Quiet hours: {preference.quietHours}
              </span>
            </div>
            <div className="d-flex flex-wrap gap-2">
              {channels.map((channel) => (
                <button
                  key={channel}
                  type="button"
                  className={`wm-btn wm-btn--sm ${preference.channels.includes(channel) ? "wm-btn--primary" : "wm-btn--outline"}`}
                  onClick={() => toggle(preference.id, channel)}
                  aria-pressed={preference.channels.includes(channel)}
                >
                  {channel}
                </button>
              ))}
            </div>
          </div>
        ))}
        <span className="wm-sim-badge">SIMULATED ROUTING</span>
      </div>
    </Overlay>
  );
}

/* Broadcast detail ------------------------------------------------------ */
export function BroadcastModal({
  open,
  onClose,
  broadcast,
  onRead,
}: {
  open: boolean;
  onClose: () => void;
  broadcast: Broadcast | null;
  onRead: () => void;
}) {
  if (!broadcast) return null;
  return (
    <Overlay
      open={open}
      onClose={onClose}
      title={broadcast.title}
      subtitle={`${broadcast.sentAt} · ${broadcast.audience}`}
      eyebrow={`Broadcast · ${broadcast.category}`}
      size="md"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onRead}>
            <i className={`bi ${broadcast.read ? "bi-envelope" : "bi-envelope-open"}`} aria-hidden="true" />
            {broadcast.read ? "Mark unread" : "Mark read"}
          </button>
          <Link href={broadcast.href} className="wm-btn wm-btn--primary wm-btn--sm">
            {broadcast.actionLabel}
            <i className="bi bi-arrow-right" aria-hidden="true" />
          </Link>
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        <div className="d-flex flex-wrap gap-2">
          <span className="wm-chip" style={chipStyle(broadcast.read ? "--brand-secondary" : "--brand-warning")}>
            {broadcast.read ? "read" : "unread"}
          </span>
          <span className="wm-chip wm-chip--neutral">{broadcast.delivery}</span>
          <span className="wm-chip wm-chip--neutral">cost KES {broadcast.costKes.toFixed(1)}</span>
        </div>
        <p className="mb-0" style={{ fontSize: "0.875rem", color: "var(--text-secondary)" }}>
          {broadcast.body}
        </p>
        <div>
          <div className="wm-label mb-1">Delivered via</div>
          <div className="d-flex flex-wrap gap-1">
            {broadcast.channels.map((channel) => (
              <span key={channel} className="wm-chip wm-chip--neutral">
                {channel}
              </span>
            ))}
          </div>
        </div>
        <div className="wm-card p-3" style={{ background: "var(--surface-2)" }}>
          <div className="wm-label mb-1">Delivery status</div>
          <div className="d-flex flex-wrap gap-2">
            {broadcast.channels.map((channel) => (
              <span key={channel} className="wm-chip" style={chipStyle(channel === "In-app" ? "--brand-secondary" : "--brand-info")}>
                {channel} · {channel === "SMS" || channel === "WhatsApp" ? "delivered" : "read"}
              </span>
            ))}
          </div>
          <p className="mb-0 mt-2 wm-muted" style={{ fontSize: "0.6875rem" }}>
            <span className="wm-sim-badge me-1">SIMULATED</span> No SMS or WhatsApp message left WORKMO in this build.
          </p>
        </div>
      </div>
    </Overlay>
  );
}

/* Attachment vault (S6) ------------------------------------------------- */
export function AttachmentVaultModal({
  open,
  onClose,
  attachments,
  onOpenDoc,
}: {
  open: boolean;
  onClose: () => void;
  attachments: { id: string; name: string; ref: string; folder: string; size: string; at: string; thread: string }[];
  onOpenDoc: (name: string) => void;
}) {
  const toast = useToast();
  const [folder, setFolder] = useState("All");

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Shared attachments"
      subtitle="Every document exchanged in your threads, filed in the vault."
      eyebrow="S6 · Attachments"
      size="lg"
      footer={
        <>
          <button
            type="button"
            className="wm-btn wm-btn--ghost wm-btn--sm"
            onClick={() => {
              toast.push("SIMULATED Google Drive sync requested. No file was uploaded.", "warn");
            }}
          >
            <i className="bi bi-google" aria-hidden="true" />
            Sync to Drive
          </button>
          <Link href="/app/documents" className="wm-btn wm-btn--primary wm-btn--sm">
            Open document vault
          </Link>
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        <div className="d-flex flex-wrap gap-2">
          {["All", "Applications", "Documents", "Finance", "SOS", "Contracts"].map((option) => (
            <button
              key={option}
              type="button"
              className={`wm-btn wm-btn--sm ${folder === option ? "wm-btn--primary" : "wm-btn--outline"}`}
              onClick={() => setFolder(option)}
              aria-pressed={folder === option}
            >
              {option}
            </button>
          ))}
        </div>
        <div className="table-responsive">
          <table className="wm-table">
            <caption className="visually-hidden">Attachments exchanged in communications threads</caption>
            <thead>
              <tr>
                <th scope="col">File</th>
                <th scope="col">Folder</th>
                <th scope="col">Thread</th>
                <th scope="col">Added</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {attachments
                .filter((attachment) => folder === "All" || attachment.folder === folder)
                .map((attachment) => (
                  <tr key={attachment.id}>
                    <td data-label="File">
                      <div style={{ fontWeight: 600, fontSize: "0.8125rem" }}>{attachment.name}</div>
                      <div className="wm-num wm-muted" style={{ fontSize: "0.6875rem" }}>
                        {attachment.ref} · {attachment.size}
                      </div>
                    </td>
                    <td data-label="Folder">{attachment.folder}</td>
                    <td data-label="Thread" style={{ fontSize: "0.75rem" }}>
                      {attachment.thread}
                    </td>
                    <td data-label="Added" className="wm-num" style={{ fontSize: "0.75rem" }}>
                      {attachment.at}
                    </td>
                    <td data-label="Actions">
                      <div className="d-flex flex-wrap gap-1 justify-content-end">
                        <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => onOpenDoc(attachment.name)}>
                          Preview
                        </button>
                        <Link href="/app/documents" className="wm-btn wm-btn--ghost wm-btn--sm">
                          Vault
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </div>
    </Overlay>
  );
}

/* Simple preview -------------------------------------------------------- */
export function AttachmentPreviewModal({
  open,
  onClose,
  name,
}: {
  open: boolean;
  onClose: () => void;
  name: string;
}) {
  const toast = useToast();
  return (
    <Overlay
      open={open}
      onClose={onClose}
      title={name}
      subtitle="Preview from the WORKMO vault"
      eyebrow="Attachment"
      size="md"
      footer={
        <>
          <button
            type="button"
            className="wm-btn wm-btn--outline wm-btn--sm"
            onClick={() => toast.push(`SIMULATED download: ${name}. No file was created.`, "warn")}
          >
            <i className="bi bi-download" aria-hidden="true" />
            Download
          </button>
          <Link href="/app/documents" className="wm-btn wm-btn--primary wm-btn--sm">
            Open vault
          </Link>
        </>
      }
    >
      <div className="p-4 mx-auto" style={{ maxWidth: 420, border: "1px solid var(--border-strong)", borderRadius: 4, background: "var(--surface-1)" }}>
        <div className="wm-label">WORKMO document</div>
        <div style={{ fontFamily: "var(--font-display)", fontWeight: 600, marginTop: 4 }}>{name}</div>
        <div className="d-flex flex-column gap-2 my-3">
          {[92, 100, 76, 88, 64].map((width, index) => (
            <span key={index} style={{ display: "block", height: 6, width: `${width}%`, background: "var(--surface-3)", borderRadius: 3 }} />
          ))}
        </div>
        <div className="text-center" style={{ fontSize: "0.625rem", letterSpacing: "0.16em", color: "var(--text-tertiary)" }}>
          PREVIEW · SIMULATED FILE
        </div>
      </div>
    </Overlay>
  );
}

/* Message detail -------------------------------------------------------- */
export function MessageDetailModal({
  open,
  onClose,
  message,
  onCopy,
}: {
  open: boolean;
  onClose: () => void;
  message: CommsMessage | null;
  onCopy: () => void;
}) {
  if (!message) return null;
  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Message detail"
      subtitle={`${message.author} · ${message.at}`}
      eyebrow="Thread message"
      size="sm"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onCopy}>
            <i className="bi bi-clipboard" aria-hidden="true" />
            Copy text
          </button>
          <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={onClose}>
            Done
          </button>
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        <div className="d-flex flex-wrap gap-2">
          <span className="wm-chip wm-chip--neutral">{message.channel}</span>
          <span className="wm-chip" style={chipStyle(message.delivery === "delivered" || message.delivery === "read" ? "--brand-secondary" : "--brand-warning")}>
            {message.delivery}
          </span>
          <span className="wm-chip wm-chip--neutral">{message.role}</span>
        </div>
        <p className="mb-0" style={{ fontSize: "0.875rem" }}>
          {message.body}
        </p>
        {message.attachments && message.attachments.length > 0 ? (
          <div>
            <div className="wm-label mb-1">Attachments</div>
            {message.attachments.map((attachment) => (
              <div key={attachment.id} className="d-flex align-items-center gap-2" style={{ fontSize: "0.8125rem" }}>
                <i className="bi bi-paperclip" aria-hidden="true" />
                {attachment.name}
                <span className="wm-num wm-muted ms-auto" style={{ fontSize: "0.6875rem" }}>
                  {attachment.size}
                </span>
              </div>
            ))}
          </div>
        ) : null}
      </div>
    </Overlay>
  );
}

/* Search threads (S8) --------------------------------------------------- */
export function SearchThreadsModal({
  open,
  onClose,
  onApply,
}: {
  open: boolean;
  onClose: () => void;
  onApply: (query: string, includeArchived: boolean) => void;
}) {
  const [query, setQuery] = useState("");
  const [includeArchived, setIncludeArchived] = useState(true);

  useEffect(() => {
    if (open) {
      setQuery("");
      setIncludeArchived(true);
    }
  }, [open]);

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Search conversations"
      subtitle="Titles, participants, references and message text."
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
            onClick={() => {
              onApply(query.trim(), includeArchived);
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
          <label className="wm-label" htmlFor="comms-search">
            Keywords
          </label>
          <input id="comms-search" className="form-control mt-1" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="e.g. instalment, passport, Riyadh" />
        </div>
        <label className="d-flex align-items-center gap-2" style={{ fontSize: "0.8125rem" }}>
          <input type="checkbox" checked={includeArchived} onChange={(event) => setIncludeArchived(event.target.checked)} />
          Include archived threads
        </label>
        <div className="d-flex flex-wrap gap-2">
          {["instalment", "passport", "start date", "SOS", "reference"].map((chip) => (
            <button key={chip} type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => setQuery(chip)}>
              + {chip}
            </button>
          ))}
        </div>
      </div>
    </Overlay>
  );
}

/* Report a number ------------------------------------------------------- */
export function ReportContactModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const toast = useToast();
  const [number, setNumber] = useState("");
  const [reason, setReason] = useState("Asked me for cash to release my passport");

  useEffect(() => {
    if (open) {
      setNumber("");
      setReason("Asked me for cash to release my passport");
    }
  }, [open]);

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Report a contact"
      subtitle="Never pay anyone directly for a WORKMO process."
      eyebrow="Safety"
      size="sm"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="wm-btn wm-btn--sos wm-btn--sm"
            disabled={number.trim().length < 9}
            onClick={() => {
              toast.push("Report logged with compliance (SIMULATED). A handler replies within 24h.", "warn");
              onClose();
            }}
          >
            Report contact
          </button>
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        <div>
          <label className="wm-label" htmlFor="report-number">
            Phone number or email
          </label>
          <input id="report-number" className="form-control mt-1" value={number} onChange={(event) => setNumber(event.target.value)} placeholder="+966 55 000 0000" />
        </div>
        <div>
          <label className="wm-label" htmlFor="report-reason">
            What happened?
          </label>
          <textarea id="report-reason" className="form-control mt-1" rows={3} value={reason} onChange={(event) => setReason(event.target.value)} />
        </div>
        <p className="mb-0 wm-muted" style={{ fontSize: "0.75rem" }}>
          If you are in danger right now, use the SOS console instead — it pages an agent immediately.
        </p>
      </div>
    </Overlay>
  );
}

export function exportChannelList(): ThreadChannel[] {
  return channels;
}
