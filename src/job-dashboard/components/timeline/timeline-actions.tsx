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
  auditNote,
  eventTypeLabels,
  eventTypeTone,
  type PendingItem,
  type TimelineEvent,
  type TimelineEventType,
  type UpcomingDate,
} from "@/job-dashboard/data/timeline";

/* Pending item detail -------------------------------------------------- */
export function PendingItemModal({
  open,
  onClose,
  item,
  onDone,
}: {
  open: boolean;
  onClose: () => void;
  item: PendingItem | null;
  onDone: () => void;
}) {
  if (!item) return null;
  const tone = item.status === "overdue" ? "--brand-sos" : item.status === "due-soon" ? "--brand-warning" : "--brand-info";

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title={item.activity}
      subtitle={`Due ${item.due} · ${eventTypeLabels[item.type]}`}
      eyebrow="Pending activity"
      size="md"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>
            Close
          </button>
          <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={onDone}>
            Mark done
          </button>
          <Link href={item.href} className="wm-btn wm-btn--primary wm-btn--sm">
            {item.ctaLabel}
            <i className="bi bi-arrow-right" aria-hidden="true" />
          </Link>
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        <div className="d-flex flex-wrap gap-2">
          <span className="wm-chip wm-chip--dot" style={chipStyle(tone)}>
            {item.status}
          </span>
          <span className="wm-chip" style={chipStyle(eventTypeTone[item.type])}>
            {eventTypeLabels[item.type]}
          </span>
        </div>
        <div className="wm-card p-3" style={{ background: "var(--surface-2)" }}>
          <div className="wm-label mb-1">Why it matters</div>
          <p className="mb-0" style={{ fontSize: "0.8125rem", color: "var(--text-secondary)" }}>
            {item.note}
          </p>
        </div>
        <div className="row g-2">
          <div className="col-6">
            <div className="wm-label">Due</div>
            <div className="wm-num" style={{ fontSize: "0.8125rem", fontWeight: 600 }}>
              {item.due}
            </div>
          </div>
          <div className="col-6">
            <div className="wm-label">Destination</div>
            <div className="wm-num" style={{ fontSize: "0.8125rem" }}>
              {item.href}
            </div>
          </div>
        </div>
      </div>
    </Overlay>
  );
}

/* Complete task wizard — 2 steps ---------------------------------------- */
export function CompleteTaskWizard({
  open,
  onClose,
  item,
  onComplete,
}: {
  open: boolean;
  onClose: () => void;
  item: PendingItem | null;
  onComplete: (id: string, note: string) => void;
}) {
  const toast = useToast();
  const [step, setStep] = useState(1);
  const [note, setNote] = useState("");

  useEffect(() => {
    if (open) {
      setStep(1);
      setNote("");
    }
  }, [open]);

  if (!item) return null;

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Mark activity complete"
      subtitle={item.activity}
      eyebrow="Complete now"
      size="sm"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>
            Cancel
          </button>
          {step === 1 ? (
            <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => setStep(2)}>
              Continue
              <i className="bi bi-arrow-right" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              className="wm-btn wm-btn--primary wm-btn--sm"
              onClick={() => {
                onComplete(item.id, note.trim() || item.activity);
                toast.push(`“${item.activity}” marked complete. A timeline entry was added.`, "success");
                onClose();
              }}
            >
              Confirm complete
            </button>
          )}
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        <div className="d-flex flex-wrap gap-2">
          <span className="wm-chip" style={chipStyle(eventTypeTone[item.type])}>
            {eventTypeLabels[item.type]}
          </span>
          <span className="wm-chip wm-chip--neutral">Due {item.due}</span>
        </div>
        {step === 1 ? (
          <>
            <div className="wm-card p-3" style={{ background: "var(--surface-2)" }}>
              <div className="wm-label mb-1">Before you confirm</div>
              <p className="mb-0" style={{ fontSize: "0.8125rem", color: "var(--text-secondary)" }}>
                {item.note}
              </p>
            </div>
            <p className="mb-0 wm-muted" style={{ fontSize: "0.75rem" }}>
              Completing this writes an append-only timeline entry with your name and the EAT timestamp.
            </p>
          </>
        ) : (
          <>
            <div>
              <label className="wm-label" htmlFor="complete-note">
                What did you do? (optional)
              </label>
              <textarea
                id="complete-note"
                className="form-control mt-1"
                rows={3}
                value={note}
                onChange={(event) => setNote(event.target.value)}
                placeholder="e.g. Uploaded the new certificate from the facilitation desk."
              />
            </div>
            <span className="wm-sim-badge">RECORDED LOCALLY</span>
          </>
        )}
      </div>
    </Overlay>
  );
}

/* Upcoming date detail --------------------------------------------------- */
export function UpcomingDateModal({
  open,
  onClose,
  date,
  onRemind,
}: {
  open: boolean;
  onClose: () => void;
  date: UpcomingDate | null;
  onRemind: () => void;
}) {
  if (!date) return null;
  return (
    <Overlay
      open={open}
      onClose={onClose}
      title={date.title}
      subtitle={`${date.date} · in ${date.daysAway} days`}
      eyebrow="Upcoming"
      size="sm"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onRemind}>
            <i className="bi bi-bell" aria-hidden="true" />
            Set reminder
          </button>
          <Link href={date.href} className="wm-btn wm-btn--primary wm-btn--sm">
            Open
            <i className="bi bi-arrow-right" aria-hidden="true" />
          </Link>
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        <div className="d-flex flex-wrap gap-2">
          <span className="wm-chip" style={chipStyle("--contract-local-first")}>
            {date.category}
          </span>
          <span className="wm-chip wm-chip--neutral">{date.date}</span>
        </div>
        <div className="wm-card p-3" style={{ background: "var(--surface-2)" }}>
          <div className="wm-label mb-1">Note</div>
          <p className="mb-0" style={{ fontSize: "0.8125rem" }}>
            {date.note}
          </p>
        </div>
      </div>
    </Overlay>
  );
}

/* Reminder -------------------------------------------------------------- */
export function SetReminderModal({
  open,
  onClose,
  title,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  onSaved: (label: string) => void;
}) {
  const toast = useToast();
  const [timing, setTiming] = useState("3 days before");
  const [channels, setChannels] = useState<string[]>(["In-app", "WhatsApp"]);

  useEffect(() => {
    if (open) {
      setTiming("3 days before");
      setChannels(["In-app", "WhatsApp"]);
    }
  }, [open]);

  const toggle = (channel: string) =>
    setChannels((current) => (current.includes(channel) ? current.filter((item) => item !== channel) : [...current, channel]));

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Set a reminder"
      subtitle={title}
      eyebrow="Reminders"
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
              onSaved(timing);
              toast.push(`Reminder set ${timing} via ${channels.join(" + ")} (SIMULATED).`, "warn");
              onClose();
            }}
          >
            Save reminder
          </button>
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        <div>
          <span className="wm-label">Remind me</span>
          <div className="d-flex flex-wrap gap-2 mt-1">
            {["1 day before", "3 days before", "1 week before", "On the day"].map((option) => (
              <button
                key={option}
                type="button"
                className={`wm-btn wm-btn--sm ${timing === option ? "wm-btn--primary" : "wm-btn--outline"}`}
                onClick={() => setTiming(option)}
                aria-pressed={timing === option}
              >
                {option}
              </button>
            ))}
          </div>
        </div>
        <div>
          <span className="wm-label">Channels</span>
          <div className="d-flex flex-wrap gap-2 mt-1">
            {["In-app", "WhatsApp", "SMS", "Email"].map((option) => (
              <button
                key={option}
                type="button"
                className={`wm-btn wm-btn--sm ${channels.includes(option) ? "wm-btn--primary" : "wm-btn--outline"}`}
                onClick={() => toggle(option)}
                aria-pressed={channels.includes(option)}
              >
                {option}
              </button>
            ))}
          </div>
        </div>
        <span className="wm-sim-badge">SIMULATED REMINDER</span>
      </div>
    </Overlay>
  );
}

/* Export (S8) ------------------------------------------------------------ */
export function TimelineExportModal({
  open,
  onClose,
  onExported,
}: {
  open: boolean;
  onClose: () => void;
  onExported: (ref: string) => void;
}) {
  const toast = useToast();
  const [format, setFormat] = useState("CSV (Excel)");
  const [range, setRange] = useState("Year to date");
  const [types, setTypes] = useState<string[]>(["Application", "Finance", "Document"]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      setFormat("CSV (Excel)");
      setRange("Year to date");
      setTypes(["Application", "Finance", "Document"]);
    }
  }, [open]);

  const toggle = (type: string) =>
    setTypes((current) => (current.includes(type) ? current.filter((item) => item !== type) : [...current, type]));

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Export the timeline"
      subtitle="CSV or PDF with the same EAT timestamps shown on screen."
      eyebrow="Export · S8"
      size="sm"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="wm-btn wm-btn--primary wm-btn--sm"
            disabled={types.length === 0 || busy}
            onClick={async () => {
              setBusy(true);
              try {
                const response = await fetch("/api/timeline/export", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ format, range, types }),
                });
                const payload = (await response.json()) as { ok: boolean; ref?: string; rows?: number };
                const ref = payload.ref ?? `WM-EXP-${new Date().getFullYear()}-000`;
                onExported(ref);
                toast.push(`SIMULATED export ${ref} — ${payload.rows ?? 48} rows in ${format}. No file was created.`, "warn");
                onClose();
              } catch {
                toast.push("Export service unavailable. Try again shortly.", "warn");
              } finally {
                setBusy(false);
              }
            }}
          >
            {busy ? "Preparing…" : "Generate export"}
          </button>
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        <div>
          <label className="wm-label" htmlFor="export-format">
            Format
          </label>
          <select id="export-format" className="form-select mt-1" value={format} onChange={(event) => setFormat(event.target.value)}>
            <option>CSV (Excel)</option>
            <option>PDF report</option>
            <option>Plain text</option>
          </select>
        </div>
        <div>
          <label className="wm-label" htmlFor="export-range">
            Range
          </label>
          <select id="export-range" className="form-select mt-1" value={range} onChange={(event) => setRange(event.target.value)}>
            <option>Last 30 days</option>
            <option>Last 90 days</option>
            <option>Year to date</option>
            <option>All time</option>
          </select>
        </div>
        <div>
          <span className="wm-label">Include</span>
          <div className="d-flex flex-wrap gap-2 mt-1">
            {["Application", "Finance", "Document", "Contract", "SOS", "Comms", "Check-in"].map((type) => (
              <button
                key={type}
                type="button"
                className={`wm-btn wm-btn--sm ${types.includes(type) ? "wm-btn--primary" : "wm-btn--outline"}`}
                onClick={() => toggle(type)}
                aria-pressed={types.includes(type)}
              >
                {type}
              </button>
            ))}
          </div>
        </div>
        <span className="wm-sim-badge">SIMULATED EXPORT</span>
      </div>
    </Overlay>
  );
}

/* Audit note (S8) -------------------------------------------------------- */
export function AuditNoteModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const toast = useToast();
  return (
    <Overlay
      open={open}
      onClose={onClose}
      title={auditNote.title}
      subtitle="How your timeline is kept honest."
      eyebrow="S8 · Audit"
      size="md"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>
            Close
          </button>
          <button
            type="button"
            className="wm-btn wm-btn--primary wm-btn--sm"
            onClick={() => {
              toast.push("SIMULATED certified-copy request. Support replies within 2 working days.", "warn");
              onClose();
            }}
          >
            Request certified copy
          </button>
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        <p className="mb-0" style={{ fontSize: "0.8125rem", color: "var(--text-secondary)" }}>
          {auditNote.body}
        </p>
        <div className="d-flex flex-column gap-2">
          {auditNote.items.map((item) => (
            <div key={item} className="d-flex align-items-start gap-2">
              <i className="bi bi-check2-circle" aria-hidden="true" style={{ color: "var(--brand-secondary)" }} />
              <span style={{ fontSize: "0.8125rem" }}>{item}</span>
            </div>
          ))}
        </div>
        <div className="wm-card p-3" style={{ background: "var(--surface-2)" }}>
          <div className="wm-label mb-1">Retention</div>
          <div className="wm-num" style={{ fontWeight: 600 }}>
            7 years
          </div>
          <div className="wm-muted" style={{ fontSize: "0.75rem" }}>
            Data Protection Act 2019 · Office of the Data Protection Commissioner (Kenya)
          </div>
        </div>
      </div>
    </Overlay>
  );
}

/* Add private note ------------------------------------------------------- */
const noteSchema = z.object({
  title: z.string().min(3, "Title must be at least 3 characters"),
  detail: z.string().min(10, "Detail must be at least 10 characters"),
  type: z.string().min(3, "Choose an event type"),
});

type NoteValues = z.infer<typeof noteSchema>;

export function AddNoteModal({
  open,
  onClose,
  onCreate,
}: {
  open: boolean;
  onClose: () => void;
  onCreate: (values: { title: string; detail: string; type: TimelineEvent["type"] }) => void;
}) {
  const toast = useToast();
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<NoteValues>({
    resolver: zodResolver(noteSchema),
    mode: "onTouched",
    defaultValues: { title: "", detail: "", type: "application" },
  });

  useEffect(() => {
    if (open) reset({ title: "", detail: "", type: "application" });
  }, [open, reset]);

  const submit = handleSubmit((values) => {
    onCreate({ title: values.title.trim(), detail: values.detail.trim(), type: values.type as TimelineEvent["type"] });
    toast.push("Note added to your timeline. Entries are append-only.", "success");
    onClose();
  });

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Add a timeline note"
      subtitle="Attach your own record to any part of the story."
      eyebrow="New entry"
      size="sm"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form="wm-note-form" className="wm-btn wm-btn--primary wm-btn--sm">
            Add note
          </button>
        </>
      }
    >
      <form id="wm-note-form" onSubmit={submit} noValidate className="d-flex flex-column gap-3">
        <div>
          <label className="wm-label" htmlFor="note-title">
            Title
          </label>
          <input id="note-title" className="form-control mt-1" {...register("title")} placeholder="e.g. Call with case handler Ali Mwangi" />
          {errors.title ? <div className="wm-field-error">{errors.title.message}</div> : null}
        </div>
        <div>
          <label className="wm-label" htmlFor="note-detail">
            Detail (min 10 characters)
          </label>
          <textarea id="note-detail" className="form-control mt-1" rows={3} {...register("detail")} placeholder="What was agreed, and what happens next." />
          {errors.detail ? <div className="wm-field-error">{errors.detail.message}</div> : null}
        </div>
        <div>
          <label className="wm-label" htmlFor="note-type">
            Event type
          </label>
          <select id="note-type" className="form-select mt-1" {...register("type")}>
            {Object.entries(eventTypeLabels).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </select>
        </div>
      </form>
    </Overlay>
  );
}

/* Subscribe (calendar / digest) ------------------------------------------ */
export function SubscribeModal({
  open,
  onClose,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  onSaved: (label: string) => void;
}) {
  const toast = useToast();
  const [mode, setMode] = useState("Weekly digest");

  useEffect(() => {
    if (open) setMode("Weekly digest");
  }, [open]);

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Subscribe to your timeline"
      subtitle="Get the events and due dates outside the app."
      eyebrow="Subscriptions"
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
              onSaved(mode);
              toast.push(`${mode} activated (SIMULATED — nothing was sent).`, "warn");
              onClose();
            }}
          >
            Activate
          </button>
        </>
      }
    >
      <div className="d-flex flex-column gap-2">
        {[
          { key: "Weekly digest", detail: "Email every Monday 08:00 EAT with your week." },
          { key: "Calendar feed (ICS)", detail: "Upcoming dates sync into your phone calendar." },
          { key: "Daily SMS", detail: "One SMS each morning with what is due today." },
        ].map((option) => (
          <button
            key={option.key}
            type="button"
            className={`wm-btn wm-btn--sm justify-content-start ${mode === option.key ? "wm-btn--primary" : "wm-btn--outline"}`}
            style={{ height: "auto", padding: "10px 12px", textAlign: "left", flexDirection: "column", alignItems: "flex-start" }}
            onClick={() => setMode(option.key)}
            aria-pressed={mode === option.key}
          >
            <span style={{ fontWeight: 600 }}>{option.key}</span>
            <span style={{ fontSize: "0.75rem", opacity: 0.85 }}>{option.detail}</span>
          </button>
        ))}
        <span className="wm-sim-badge">SIMULATED SUBSCRIPTION</span>
      </div>
    </Overlay>
  );
}

/* Share ------------------------------------------------------------------ */
export function ShareTimelineModal({
  open,
  onClose,
  range,
}: {
  open: boolean;
  onClose: () => void;
  range: string;
}) {
  const toast = useToast();
  const [channel, setChannel] = useState("Copy link");
  const link = `https://workmo.co.ke/app/timeline?range=${encodeURIComponent(range)}`;

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Share this timeline view"
      subtitle={`Range: ${range}`}
      eyebrow="Share"
      size="sm"
      footer={
        <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>
          Close
        </button>
      }
    >
      <div className="d-flex flex-column gap-3">
        <div className="d-flex flex-wrap gap-2">
          {["Copy link", "WhatsApp", "Email"].map((option) => (
            <button
              key={option}
              type="button"
              className={`wm-btn wm-btn--sm ${channel === option ? "wm-btn--primary" : "wm-btn--outline"}`}
              onClick={() => setChannel(option)}
            >
              {option}
            </button>
          ))}
        </div>
        <div className="wm-num p-2 px-3" style={{ background: "var(--surface-2)", borderRadius: 8, fontSize: "0.75rem", wordBreak: "break-all" }}>
          {link}
        </div>
        <button
          type="button"
          className="wm-btn wm-btn--primary wm-btn--sm"
          onClick={async () => {
            if (channel === "Copy link" && typeof navigator !== "undefined" && navigator.clipboard) {
              try {
                await navigator.clipboard.writeText(link);
                toast.push("Timeline link copied to clipboard.", "success");
              } catch {
                toast.push("Copy blocked by the browser — select the link above.", "warn");
              }
              return;
            }
            toast.push(`SIMULATED share via ${channel}. Nothing was sent.`, "warn");
          }}
        >
          <i className="bi bi-send" aria-hidden="true" />
          {channel === "Copy link" ? "Copy link" : `Share via ${channel}`}
        </button>
        <p className="mb-0 wm-muted" style={{ fontSize: "0.75rem" }}>
          Shared views show the same read-only entries — your full story stays private.
        </p>
      </div>
    </Overlay>
  );
}

/* Bulk complete ----------------------------------------------------------- */
export function BulkActionsModal({
  open,
  onClose,
  items,
  onDone,
}: {
  open: boolean;
  onClose: () => void;
  items: PendingItem[];
  onDone: (ids: string[]) => void;
}) {
  const toast = useToast();
  const [selected, setSelected] = useState<string[]>(items.slice(0, 3).map((item) => item.id));

  useEffect(() => {
    if (open) setSelected(items.slice(0, 3).map((item) => item.id));
  }, [open, items]);

  const toggle = (id: string) =>
    setSelected((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Complete several activities"
      subtitle="Mark the ones you have already finished."
      eyebrow="Bulk actions"
      size="md"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="wm-btn wm-btn--primary wm-btn--sm"
            disabled={selected.length === 0}
            onClick={() => {
              onDone(selected);
              toast.push(`${selected.length} activity(ies) marked complete with timeline entries.`, "success");
              onClose();
            }}
          >
            Complete {selected.length} selected
          </button>
        </>
      }
    >
      <div className="d-flex flex-column gap-2">
        {items.slice(0, 8).map((item) => (
          <label
            key={item.id}
            className="d-flex align-items-start gap-2 p-2 px-3"
            style={{ border: "1px solid var(--border-subtle)", borderRadius: 10, fontSize: "0.8125rem" }}
          >
            <input type="checkbox" className="mt-1" checked={selected.includes(item.id)} onChange={() => toggle(item.id)} />
            <span className="flex-grow-1">
              <strong>{item.activity}</strong>
              <span className="d-block wm-muted" style={{ fontSize: "0.6875rem" }}>
                Due {item.due} · {eventTypeLabels[item.type]}
              </span>
            </span>
          </label>
        ))}
      </div>
    </Overlay>
  );
}

/* Comms about an event ---------------------------------------------------- */
export function CommsAboutEventModal({
  open,
  onClose,
  event,
}: {
  open: boolean;
  onClose: () => void;
  event: TimelineEvent | null;
}) {
  const toast = useToast();
  const [message, setMessage] = useState("");
  const [channel, setChannel] = useState("WhatsApp");

  useEffect(() => {
    if (open) {
      setMessage("");
      setChannel("WhatsApp");
    }
  }, [open]);

  if (!event) return null;

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Ask about this event"
      subtitle={event.title}
      eyebrow="Comms · J-12"
      size="sm"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="wm-btn wm-btn--primary wm-btn--sm"
            disabled={message.trim().length < 10}
            onClick={() => {
              toast.push(`Question queued via ${channel} (SIMULATED — nothing was sent).`, "warn");
              onClose();
            }}
          >
            Send question
          </button>
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        <div className="wm-card p-3" style={{ background: "var(--surface-2)" }}>
          <div className="wm-label mb-1">Event</div>
          <div style={{ fontWeight: 600, fontSize: "0.8125rem" }}>{event.title}</div>
          <div className="wm-muted wm-num" style={{ fontSize: "0.6875rem" }}>
            {event.at} · {event.applicationRef ?? "no reference"}
          </div>
        </div>
        <div>
          <label className="wm-label" htmlFor="comms-message">
            Your question (min 10 characters)
          </label>
          <textarea
            id="comms-message"
            className="form-control mt-1"
            rows={3}
            value={message}
            onChange={(event2) => setMessage(event2.target.value)}
            placeholder="e.g. Why was this entry written at 09:00 instead of 08:30?"
          />
        </div>
        <div>
          <span className="wm-label">Reply via</span>
          <div className="d-flex flex-wrap gap-2 mt-1">
            {["WhatsApp", "SMS", "Email", "In-app chat"].map((option) => (
              <button
                key={option}
                type="button"
                className={`wm-btn wm-btn--sm ${channel === option ? "wm-btn--primary" : "wm-btn--outline"}`}
                onClick={() => setChannel(option)}
              >
                {option}
              </button>
            ))}
          </div>
        </div>
        <span className="wm-sim-badge">SIMULATED MESSAGE</span>
      </div>
    </Overlay>
  );
}

export type { TimelineEventType };
