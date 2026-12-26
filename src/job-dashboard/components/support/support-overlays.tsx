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
  escalationLevels,
  supportHours,
  ticketCategories,
  topicMeta,
  type Faq,
  type Guide,
  type SupportTopicKey,
  type Ticket,
  type TicketCategory,
  type TicketPriority,
} from "@/job-dashboard/data/support";

const priorityTone: Record<TicketPriority, string> = {
  low: "--app-saved",
  normal: "--brand-info",
  high: "--brand-warning",
  urgent: "--brand-sos",
};

const statusTone = (status: string) =>
  status === "resolved" ? "--brand-secondary" : status === "escalated" ? "--brand-sos" : status === "waiting-you" ? "--brand-warning" : "--brand-primary";

/* ------------------------------------------------------------------ */
/* Ticket intake — 4-step wizard                                        */
/* ------------------------------------------------------------------ */

const ticketSchema = z.object({
  subject: z.string().min(6, "Subject must be at least 6 characters"),
  category: z.string().min(3, "Choose a category"),
  priority: z.string().min(3, "Choose a priority"),
  linkedRef: z.string().optional(),
  description: z.string().min(20, "Describe the issue in at least 20 characters"),
});

type TicketValues = z.infer<typeof ticketSchema>;

export function TicketWizard({
  open,
  onClose,
  defaults,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  defaults: { category: TicketCategory; subject: string; description: string };
  onCreated: (ticket: Ticket) => void;
}) {
  const toast = useToast();
  const [step, setStep] = useState(1);
  const [attachments, setAttachments] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<Ticket | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    trigger,
    reset,
    formState: { errors },
  } = useForm<TicketValues>({
    resolver: zodResolver(ticketSchema),
    mode: "onTouched",
    defaultValues: { subject: "", category: "Application", priority: "normal", linkedRef: "", description: "" },
  });

  useEffect(() => {
    if (!open) return;
    setStep(1);
    setResult(null);
    setAttachments([]);
    reset({ subject: defaults.subject, category: defaults.category, priority: "normal", linkedRef: "", description: defaults.description });
  }, [open, defaults, reset]);

  const priority = watch("priority") as TicketPriority;
  const category = watch("category") as TicketCategory;

  const next = async () => {
    const fieldsByStep: Record<number, (keyof TicketValues)[]> = {
      1: ["subject"],
      2: ["category", "priority"],
      3: ["description"],
    };
    const valid = await trigger(fieldsByStep[step] ?? [], { shouldFocus: true });
    if (valid) setStep((current) => Math.min(4, current + 1));
  };

  const submit = handleSubmit(async (values) => {
    setSubmitting(true);
    try {
      const response = await fetch("/api/support/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subject: values.subject,
          category: values.category,
          priority: values.priority,
          description: values.description,
          linkedRef: values.linkedRef,
          attachments: attachments.length,
        }),
      });
      const payload = (await response.json()) as { ok: boolean; ticket?: Ticket };
      if (payload.ok && payload.ticket) {
        setResult(payload.ticket);
        onCreated(payload.ticket);
        toast.push(`${payload.ticket.ref} opened — SIMULATED confirmation sent (nothing was delivered).`, "warn");
      } else {
        toast.push("Ticket could not be opened. Try the live chat instead.", "warn");
      }
    } catch {
      toast.push("Support service unavailable. Call +254 711 000 111 on WhatsApp.", "warn");
    } finally {
      setSubmitting(false);
    }
  });

  const steps = ["Subject", "Category", "Details", "Review"];

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title={result ? "Ticket opened" : "Open a support ticket"}
      subtitle={result ? "A case handler replies within the SLA shown below" : "Four steps · the more detail, the faster the fix"}
      eyebrow="Ticket intake"
      size="lg"
      footer={
        result ? (
          <>
            <Link href="/app/communications" className="wm-btn wm-btn--outline wm-btn--sm">
              Open live thread
            </Link>
            <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={onClose}>
              Done
            </button>
          </>
        ) : (
          <>
            <span className="me-auto wm-muted" style={{ fontSize: "0.75rem" }}>
              Step {step} of 4
            </span>
            {step > 1 ? (
              <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => setStep(step - 1)}>
                Back
              </button>
            ) : null}
            {step < 4 ? (
              <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={next}>
                Continue
                <i className="bi bi-arrow-right" aria-hidden="true" />
              </button>
            ) : (
              <button type="submit" form="wm-ticket-form" className="wm-btn wm-btn--primary wm-btn--sm" disabled={submitting}>
                {submitting ? "Opening…" : "Open ticket"}
              </button>
            )}
          </>
        )
      }
    >
      {result ? (
        <div className="d-flex flex-column gap-3">
          <div className="wm-card p-3" style={{ background: "rgba(22,163,74,0.08)", borderColor: "rgba(22,163,74,0.3)" }}>
            <div className="d-flex flex-wrap align-items-center gap-2">
              <span className="wm-label">Reference</span>
              <span className="wm-num ms-auto" style={{ fontWeight: 700, fontSize: "1.0625rem" }}>
                {result.ref}
              </span>
            </div>
            <div className="mt-1" style={{ fontSize: "0.8125rem" }}>
              {result.subject}
            </div>
          </div>
          <div className="row g-2">
            <div className="col-6">
              <div className="wm-card p-2 px-3 h-100">
                <div className="wm-label">Priority</div>
                <span className="wm-chip" style={chipStyle(priorityTone[result.priority])}>
                  {result.priority}
                </span>
              </div>
            </div>
            <div className="col-6">
              <div className="wm-card p-2 px-3 h-100">
                <div className="wm-label">First reply due</div>
                <div className="wm-num" style={{ fontSize: "0.8125rem", fontWeight: 600 }}>
                  {result.slaDue}
                </div>
              </div>
            </div>
          </div>
          <ul className="mb-0 ps-3" style={{ fontSize: "0.8125rem", color: "var(--text-secondary)" }}>
            <li>Track it under My tickets. Replies also appear in Communications (J-12).</li>
            <li>
              For danger right now, use <Link href="/app/sos">SOS</Link> — it is never queued behind a ticket.
            </li>
          </ul>
          <span className="wm-sim-badge">SIMULATED CONFIRMATION</span>
        </div>
      ) : (
        <form id="wm-ticket-form" onSubmit={submit} noValidate>
          <ol className="d-flex flex-wrap gap-2 list-unstyled mb-3">
            {steps.map((label, index) => (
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
                <label className="wm-label" htmlFor="tk-subject">
                  Subject
                </label>
                <input id="tk-subject" className="form-control mt-1" {...register("subject")} placeholder="e.g. Employer confirmation missing on my application" />
                {errors.subject ? <div className="wm-field-error">{errors.subject.message}</div> : null}
              </div>
              <div>
                <label className="wm-label" htmlFor="tk-linked">
                  Linked reference (optional)
                </label>
                <input id="tk-linked" className="form-control mt-1" {...register("linkedRef")} placeholder="WM-APP-… · WM-SOS-… · WM-ISS-…" />
              </div>
            </div>
          ) : null}

          {step === 2 ? (
            <div className="d-flex flex-column gap-3">
              <div>
                <span className="wm-label">Category</span>
                <div className="d-flex flex-wrap gap-2 mt-1">
                  {ticketCategories.map((option) => (
                    <button
                      key={option}
                      type="button"
                      className={`wm-btn wm-btn--sm ${category === option ? "wm-btn--primary" : "wm-btn--outline"}`}
                      onClick={() => setValue("category", option, { shouldValidate: true })}
                      aria-pressed={category === option}
                    >
                      {option}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <span className="wm-label">Priority</span>
                <div className="row g-2 mt-1">
                  {(
                    [
                      { key: "low", label: "Low", sla: "24 working hours" },
                      { key: "normal", label: "Normal", sla: "8 working hours" },
                      { key: "high", label: "High", sla: "4 working hours" },
                      { key: "urgent", label: "Urgent", sla: "1 hour · supervisor" },
                    ] as const
                  ).map((option) => (
                    <div className="col-6 col-md-3" key={option.key}>
                      <button
                        type="button"
                        className="wm-btn w-100 h-100"
                        style={{
                          flexDirection: "column",
                          alignItems: "flex-start",
                          textAlign: "left",
                          height: "auto",
                          padding: "10px 12px",
                          background: priority === option.key ? `var(${priorityTone[option.key]})` : "var(--surface-1)",
                          color: priority === option.key ? "var(--text-on-primary)" : "var(--text-primary)",
                          borderColor: priority === option.key ? "transparent" : "var(--border-strong)",
                        }}
                        onClick={() => setValue("priority", option.key, { shouldValidate: true })}
                        aria-pressed={priority === option.key}
                      >
                        <span style={{ fontWeight: 600 }}>{option.label}</span>
                        <span style={{ fontSize: "0.6875rem", opacity: 0.85 }}>{option.sla}</span>
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : null}

          {step === 3 ? (
            <div className="d-flex flex-column gap-3">
              <div>
                <label className="wm-label" htmlFor="tk-description">
                  What happened? (min 20 characters)
                </label>
                <textarea id="tk-description" className="form-control mt-1" rows={5} {...register("description")} />
                {errors.description ? <div className="wm-field-error">{errors.description.message}</div> : null}
                <div className="wm-muted mt-1" style={{ fontSize: "0.6875rem" }}>
                  {(watch("description") ?? "").length} characters
                </div>
              </div>
              <div>
                <span className="wm-label">Attach evidence</span>
                <div className="d-flex flex-wrap gap-2 mt-1">
                  {["Screenshot", "M-Pesa message", "Payslip", "Photo of document"].map((item) => (
                    <button
                      key={item}
                      type="button"
                      className={`wm-btn wm-btn--sm ${attachments.includes(item) ? "wm-btn--primary" : "wm-btn--outline"}`}
                      onClick={() => setAttachments((current) => (current.includes(item) ? current.filter((value) => value !== item) : [...current, item]))}
                      aria-pressed={attachments.includes(item)}
                    >
                      <i className="bi bi-paperclip" aria-hidden="true" />
                      {item}
                    </button>
                  ))}
                </div>
                <p className="mb-0 mt-2 wm-muted" style={{ fontSize: "0.6875rem" }}>
                  Files go to the WORKMO vault. Never send your original passport or ID in a ticket.
                </p>
              </div>
            </div>
          ) : null}

          {step === 4 ? (
            <div className="d-flex flex-column gap-3">
              <div className="wm-card p-3" style={{ background: "var(--surface-2)" }}>
                <div className="d-flex flex-wrap gap-2 mb-2">
                  <span className="wm-chip" style={chipStyle("--brand-primary")}>
                    {watch("category")}
                  </span>
                  <span className="wm-chip" style={chipStyle(priorityTone[priority])}>
                    {priority}
                  </span>
                  <span className="wm-chip wm-chip--neutral">{attachments.length} attachment(s)</span>
                </div>
                <div style={{ fontWeight: 600, fontSize: "0.875rem" }}>{watch("subject")}</div>
                <p className="mb-0 mt-1" style={{ fontSize: "0.8125rem", color: "var(--text-secondary)" }}>
                  {watch("description")}
                </p>
              </div>
              <span className="wm-sim-badge">SIMULATED TICKET · NO CASE HANDLER NOTIFIED</span>
            </div>
          ) : null}
        </form>
      )}
    </Overlay>
  );
}

/* ------------------------------------------------------------------ */
/* Ticket detail drawer — Summary · Timeline · Reply                     */
/* ------------------------------------------------------------------ */

export function TicketDrawer({
  ticket,
  open,
  onClose,
  onReply,
  onEscalate,
  onRemind,
}: {
  ticket: Ticket | null;
  open: boolean;
  onClose: () => void;
  onReply: (text: string) => void;
  onEscalate: () => void;
  onRemind: () => void;
}) {
  const [tab, setTab] = useState<"summary" | "timeline" | "reply">("summary");
  const [reply, setReply] = useState("");
  const toast = useToast();

  useEffect(() => {
    if (open) {
      setTab("summary");
      setReply("");
    }
  }, [open, ticket?.id]);

  if (!ticket) return null;

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title={ticket.subject}
      subtitle={`${ticket.ref} · ${ticket.category}`}
      eyebrow="My ticket"
      kind="drawer"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onRemind}>
            <i className="bi bi-bell" aria-hidden="true" />
            Remind me
          </button>
          {ticket.status !== "escalated" && ticket.status !== "resolved" ? (
            <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={onEscalate}>
              <i className="bi bi-arrow-up-circle" aria-hidden="true" />
              Escalate
            </button>
          ) : null}
          <button
            type="button"
            className="wm-btn wm-btn--primary wm-btn--sm"
            disabled={reply.trim().length < 3}
            onClick={() => {
              onReply(reply.trim());
              setReply("");
              setTab("timeline");
              toast.push("Reply added to the ticket. Support sees it now.", "success");
            }}
          >
            Send reply
          </button>
        </>
      }
    >
      <div className="d-flex flex-wrap align-items-center gap-2 mb-3">
        <span className="wm-chip wm-chip--dot" style={chipStyle(statusTone(ticket.status))}>
          {ticket.status.replace("-", " ")}
        </span>
        <span className="wm-chip" style={chipStyle(priorityTone[ticket.priority])}>
          {ticket.priority}
        </span>
        <span className="wm-chip wm-chip--neutral">SLA {ticket.slaState.replace("-", " ")}</span>
      </div>

      <div className="d-flex flex-wrap gap-1 mb-3" role="tablist" aria-label="Ticket tabs">
        {[
          { key: "summary" as const, label: "Summary", icon: "bi-card-text" },
          { key: "timeline" as const, label: "Timeline", icon: "bi-clock-history" },
          { key: "reply" as const, label: "Reply", icon: "bi-reply" },
        ].map((item) => (
          <button
            key={item.key}
            type="button"
            role="tab"
            aria-selected={tab === item.key}
            className={`wm-btn wm-btn--sm ${tab === item.key ? "wm-btn--navy" : "wm-btn--ghost"}`}
            onClick={() => setTab(item.key)}
          >
            <i className={`bi ${item.icon}`} aria-hidden="true" />
            {item.label}
          </button>
        ))}
      </div>

      {tab === "summary" ? (
        <div className="d-flex flex-column gap-3">
          <div className="wm-card p-3" style={{ background: "var(--surface-2)" }}>
            <div className="wm-label mb-1">Issue</div>
            <p className="mb-0" style={{ fontSize: "0.8125rem", color: "var(--text-secondary)" }}>
              {ticket.description}
            </p>
          </div>
          <div className="row g-2">
            {[
              { label: "Opened", value: ticket.opened },
              { label: "Last reply", value: `${ticket.lastReply} · ${ticket.lastReplyBy}` },
              { label: "First reply due", value: ticket.slaDue },
              { label: "Attachments", value: `${ticket.attachments} file(s)` },
            ].map((item) => (
              <div className="col-12 col-sm-6" key={item.label}>
                <div className="wm-label">{item.label}</div>
                <div className="wm-num" style={{ fontSize: "0.8125rem" }}>
                  {item.value}
                </div>
              </div>
            ))}
          </div>
          {ticket.linkedRef ? (
            <Link href="/app/status" className="wm-btn wm-btn--outline wm-btn--sm align-self-start">
              <i className="bi bi-link-45deg" aria-hidden="true" />
              Linked · {ticket.linkedRef}
            </Link>
          ) : null}
        </div>
      ) : null}

      {tab === "timeline" ? (
        <div className="d-flex flex-column gap-2">
          {ticket.timeline.map((entry, index) => (
            <div key={`${entry.at}-${index}`} className="d-flex align-items-start gap-2 p-2 px-3" style={{ border: "1px solid var(--border-subtle)", borderRadius: 10 }}>
              <i className="bi bi-chat-left-text" aria-hidden="true" style={{ color: "var(--brand-primary)" }} />
              <div>
                <div style={{ fontSize: "0.8125rem" }}>{entry.text}</div>
                <div className="wm-muted wm-num" style={{ fontSize: "0.6875rem" }}>
                  {entry.by} · {entry.at}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : null}

      {tab === "reply" ? (
        <div className="d-flex flex-column gap-3">
          <div>
            <label className="wm-label" htmlFor="ticket-reply">
              Your reply
            </label>
            <textarea id="ticket-reply" className="form-control mt-1" rows={4} value={reply} onChange={(event) => setReply(event.target.value)} placeholder="Add details or answer the case handler's question." />
          </div>
          <div className="d-flex flex-wrap gap-2">
            {["Thank you", "Please call me", "I have uploaded the document"].map((chip) => (
              <button key={chip} type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => setReply(chip)}>
                + {chip}
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </Overlay>
  );
}

/* ------------------------------------------------------------------ */
/* FAQ answer modal                                                    */
/* ------------------------------------------------------------------ */

export function FaqModal({
  faq,
  open,
  onClose,
  onHelpful,
}: {
  faq: Faq | null;
  open: boolean;
  onClose: () => void;
  onHelpful: (helpful: boolean) => void;
}) {
  const toast = useToast();
  if (!faq) return null;
  return (
    <Overlay
      open={open}
      onClose={onClose}
      title={faq.question}
      subtitle={`${topicMeta[faq.topic].label} · ${faq.category}`}
      eyebrow="Answer"
      size="md"
      footer={
        <>
          <button
            type="button"
            className="wm-btn wm-btn--ghost wm-btn--sm"
            onClick={() => {
              onHelpful(false);
              toast.push("Thanks — we will improve this answer.", "info");
            }}
          >
            <i className="bi bi-hand-thumbs-down" aria-hidden="true" />
            Not helpful
          </button>
          <button
            type="button"
            className="wm-btn wm-btn--outline wm-btn--sm"
            onClick={() => {
              onHelpful(true);
              toast.push("Thanks for the feedback.", "success");
            }}
          >
            <i className="bi bi-hand-thumbs-up" aria-hidden="true" />
            Helpful
          </button>
          <Link href={faq.href} className="wm-btn wm-btn--primary wm-btn--sm">
            {faq.hrefLabel}
            <i className="bi bi-arrow-right" aria-hidden="true" />
          </Link>
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        <p className="mb-0" style={{ fontSize: "0.875rem", color: "var(--text-secondary)" }}>
          {faq.answer}
        </p>
        <div className="d-flex flex-wrap align-items-center gap-2">
          <span className="wm-muted" style={{ fontSize: "0.75rem" }}>
            {faq.helpful} people found this helpful
          </span>
        </div>
      </div>
    </Overlay>
  );
}

/* ------------------------------------------------------------------ */
/* Guide drawer — steps                                                 */
/* ------------------------------------------------------------------ */

export function GuideDrawer({
  guide,
  open,
  onClose,
  onDone,
}: {
  guide: Guide | null;
  open: boolean;
  onClose: () => void;
  onDone: () => void;
}) {
  const [done, setDone] = useState<number[]>([]);

  useEffect(() => {
    if (open) setDone([]);
  }, [open, guide?.id]);

  if (!guide) return null;
  const progress = Math.round((done.length / guide.steps.length) * 100);

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title={guide.title}
      subtitle={`${guide.steps.length} steps · about ${guide.minutes} minutes`}
      eyebrow="Guide"
      kind="drawer"
      footer={
        <>
          <span className="me-auto wm-num" style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>
            {progress}% complete
          </span>
          <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={onDone}>
            {progress === 100 ? "Finish guide" : "Close"}
          </button>
        </>
      }
    >
      <div className="d-flex flex-column gap-2">
        <div style={{ height: 6, borderRadius: 999, background: "var(--surface-2)", overflow: "hidden" }} aria-hidden="true">
          <div style={{ width: `${progress}%`, height: "100%", background: "var(--brand-primary)", transition: "width 240ms var(--ease-out)" }} />
        </div>
        {guide.steps.map((step, index) => {
          const checked = done.includes(index);
          return (
            <div key={step.title} className="d-flex align-items-start gap-2 p-3" style={{ border: "1px solid var(--border-subtle)", borderRadius: 12 }}>
              <button
                type="button"
                className="d-grid border-0"
                style={{
                  width: 26,
                  height: 26,
                  borderRadius: 999,
                  placeItems: "center",
                  background: checked ? "var(--brand-secondary)" : "var(--surface-3)",
                  color: checked ? "var(--text-on-primary)" : "var(--text-secondary)",
                  fontSize: "0.75rem",
                  fontWeight: 700,
                  flex: "0 0 auto",
                }}
                onClick={() => setDone((current) => (current.includes(index) ? current.filter((item) => item !== index) : [...current, index]))}
                aria-pressed={checked}
                aria-label={`Mark step ${index + 1} ${checked ? "not done" : "done"}`}
              >
                {checked ? <i className="bi bi-check-lg" aria-hidden="true" /> : index + 1}
              </button>
              <div className="flex-grow-1">
                <div style={{ fontWeight: 600, fontSize: "0.8125rem" }}>{step.title}</div>
                <div className="wm-muted" style={{ fontSize: "0.75rem" }}>
                  {step.detail}
                </div>
              </div>
              <Link href={step.href} className="wm-btn wm-btn--ghost wm-btn--sm px-1" aria-label={`Open ${step.title}`}>
                <i className="bi bi-box-arrow-up-right" aria-hidden="true" />
              </Link>
            </div>
          );
        })}
      </div>
    </Overlay>
  );
}

/* ------------------------------------------------------------------ */
/* Escalation                                                           */
/* ------------------------------------------------------------------ */

export function EscalationModal({
  open,
  onClose,
  ticket,
  onEscalated,
}: {
  open: boolean;
  onClose: () => void;
  ticket: Ticket | null;
  onEscalated: (level: 2 | 3) => void;
}) {
  const toast = useToast();
  const [level, setLevel] = useState<2 | 3>(2);
  const [reason, setReason] = useState("Not resolved after two replies");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setLevel(2);
      setReason("Not resolved after two replies");
    }
  }, [open]);

  if (!ticket) return null;

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Escalate this ticket"
      subtitle={`${ticket.ref} · ${ticket.subject}`}
      eyebrow="Escalation"
      size="md"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="wm-btn wm-btn--primary wm-btn--sm"
            disabled={submitting || reason.trim().length < 10}
            onClick={async () => {
              setSubmitting(true);
              try {
                const response = await fetch("/api/support/tickets", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    subject: `Escalation — ${ticket.subject}`.slice(0, 120),
                    category: ticket.category,
                    priority: "urgent",
                    description: `Escalated from ${ticket.ref} to level ${level}: ${reason}`,
                    linkedRef: ticket.ref,
                    attachments: 0,
                  }),
                });
                const payload = (await response.json()) as { ok: boolean };
                if (payload.ok) {
                  onEscalated(level);
                  toast.push(`Escalated to level ${level} — supervisor notified (SIMULATED).`, "warn");
                  onClose();
                } else {
                  toast.push("Escalation could not be sent. Call the 24/7 line.", "warn");
                }
              } catch {
                toast.push("Escalation service unavailable.", "warn");
              } finally {
                setSubmitting(false);
              }
            }}
          >
            {submitting ? "Escalating…" : `Escalate to level ${level}`}
          </button>
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        <div>
          <span className="wm-label">Escalate to</span>
          <div className="d-flex flex-column gap-2 mt-1">
            {escalationLevels
              .filter((item) => item.level > 1)
              .map((item) => (
                <button
                  key={item.level}
                  type="button"
                  className={`wm-btn wm-btn--sm justify-content-start ${level === item.level ? "wm-btn--primary" : "wm-btn--outline"}`}
                  style={{ height: "auto", padding: "10px 12px", textAlign: "left", flexDirection: "column", alignItems: "flex-start" }}
                  onClick={() => setLevel(item.level as 2 | 3)}
                  aria-pressed={level === item.level}
                >
                  <span style={{ fontWeight: 600 }}>
                    Level {item.level} · {item.title}
                  </span>
                  <span style={{ fontSize: "0.75rem", opacity: 0.85 }}>
                    {item.owner} · responds in {item.sla}
                  </span>
                </button>
              ))}
          </div>
        </div>
        <div>
          <label className="wm-label" htmlFor="esc-reason">
            Reason (min 10 characters)
          </label>
          <textarea id="esc-reason" className="form-control mt-1" rows={3} value={reason} onChange={(event) => setReason(event.target.value)} />
        </div>
        <span className="wm-sim-badge">SIMULATED ESCALATION</span>
      </div>
    </Overlay>
  );
}

/* ------------------------------------------------------------------ */
/* Live chat                                                            */
/* ------------------------------------------------------------------ */

export function LiveChatModal({
  open,
  onClose,
  topic,
  onStart,
}: {
  open: boolean;
  onClose: () => void;
  topic: SupportTopicKey | "general";
  onStart: () => void;
}) {
  const [connecting, setConnecting] = useState(false);
  const [queue, setQueue] = useState<{ queuePosition: number; etaMinutes: number } | null>(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (open) {
      setConnecting(false);
      setQueue(null);
      setMessage("");
    }
  }, [open]);

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Live chat with support"
      subtitle={`${supportHours.live} · ${topic === "general" ? "General help" : topicMeta[topic].label}`}
      eyebrow="Live chat · SIMULATED"
      size="sm"
      footer={
        queue ? (
          <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={onStart}>
            <i className="bi bi-chat-dots" aria-hidden="true" />
            Open thread in Communications
          </button>
        ) : (
          <>
            <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>
              Cancel
            </button>
            <button
              type="button"
              className="wm-btn wm-btn--primary wm-btn--sm"
              disabled={connecting || message.trim().length < 3}
              onClick={async () => {
                setConnecting(true);
                await new Promise((resolve) => setTimeout(resolve, 600));
                setQueue({ queuePosition: topic === "sos" ? 0 : 2, etaMinutes: topic === "sos" ? 1 : 4 });
                setConnecting(false);
              }}
            >
              {connecting ? "Connecting…" : "Start chat"}
            </button>
          </>
        )
      }
    >
      {queue ? (
        <div className="d-flex flex-column gap-3">
          <div className="wm-card p-3" style={{ background: "rgba(21,101,216,0.06)", borderColor: "rgba(21,101,216,0.3)" }}>
            <div className="wm-label">Queue</div>
            <div className="wm-num" style={{ fontSize: "1.5rem", fontWeight: 700 }}>
              {queue.queuePosition === 0 ? "Connecting now" : `#${queue.queuePosition} · ~${queue.etaMinutes} min`}
            </div>
            <p className="mb-0 mt-1" style={{ fontSize: "0.8125rem", color: "var(--text-secondary)" }}>
              A support agent joins your thread in Communications. Your message is attached.
            </p>
          </div>
          <span className="wm-sim-badge">SIMULATED CHAT · NO AGENT JOINED</span>
        </div>
      ) : (
        <div className="d-flex flex-column gap-3">
          <div>
            <label className="wm-label" htmlFor="chat-message">
              First message
            </label>
            <textarea
              id="chat-message"
              className="form-control mt-1"
              rows={3}
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              placeholder="Tell us briefly what you need help with."
            />
          </div>
          <div className="d-flex flex-wrap gap-2">
            {["I need an update", "I cannot upload", "Payment question"].map((chip) => (
              <button key={chip} type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => setMessage(chip)}>
                + {chip}
              </button>
            ))}
          </div>
        </div>
      )}
    </Overlay>
  );
}

/* ------------------------------------------------------------------ */
/* Contact channels                                                     */
/* ------------------------------------------------------------------ */

export function ContactChannelsModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const toast = useToast();
  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Contact WORKMO"
      subtitle="Pick the fastest route for your situation."
      eyebrow="Contact"
      size="sm"
      footer={
        <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>
          Close
        </button>
      }
    >
      <div className="d-flex flex-column gap-2">
        {[
          { icon: "bi-whatsapp", label: "WhatsApp support", value: supportHours.whatsapp, note: "Replies within the working hours", channel: "WhatsApp" },
          { icon: "bi-telephone", label: "24/7 SOS line", value: supportHours.sosLine, note: "For danger — answered within 60 seconds", channel: "Call" },
          { icon: "bi-envelope", label: "Email", value: supportHours.email, note: "Replies within 1 working day", channel: "Email" },
        ].map((item) => (
          <button
            key={item.label}
            type="button"
            className="d-flex align-items-start gap-2 p-3 text-start"
            style={{ border: "1px solid var(--border-subtle)", borderRadius: 12, background: "var(--surface-1)" }}
            onClick={() => toast.push(`SIMULATED ${item.channel} to ${item.value}. Nothing was sent.`, "warn")}
          >
            <i className={`bi ${item.icon}`} aria-hidden="true" style={{ color: item.channel === "Call" ? "var(--brand-sos)" : "var(--brand-primary)", fontSize: "1.125rem" }} />
            <span className="flex-grow-1">
              <span style={{ display: "block", fontWeight: 600, fontSize: "0.8125rem" }}>{item.label}</span>
              <span className="wm-num" style={{ display: "block", fontSize: "0.75rem" }}>
                {item.value}
              </span>
              <span className="wm-muted" style={{ fontSize: "0.6875rem" }}>
                {item.note}
              </span>
            </span>
            <span className="wm-sim-badge">SIMULATED</span>
          </button>
        ))}
      </div>
    </Overlay>
  );
}

/* ------------------------------------------------------------------ */
/* Reminder                                                             */
/* ------------------------------------------------------------------ */

export function TicketReminderModal({
  open,
  onClose,
  ticket,
}: {
  open: boolean;
  onClose: () => void;
  ticket: Ticket | null;
}) {
  const toast = useToast();
  const [when, setWhen] = useState("Tomorrow 09:00 EAT");

  useEffect(() => {
    if (open) setWhen("Tomorrow 09:00 EAT");
  }, [open]);

  if (!ticket) return null;

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Remind me about this ticket"
      subtitle={ticket.ref}
      eyebrow="Reminder"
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
              toast.push(`Reminder set for ${when} (SIMULATED).`, "success");
              onClose();
            }}
          >
            Set reminder
          </button>
        </>
      }
    >
      <div className="d-flex flex-column gap-2">
        {["Tomorrow 09:00 EAT", "In 3 days", "At the SLA date", "Only when they reply"].map((option) => (
          <button
            key={option}
            type="button"
            className={`wm-btn wm-btn--sm justify-content-start ${when === option ? "wm-btn--primary" : "wm-btn--outline"}`}
            onClick={() => setWhen(option)}
            aria-pressed={when === option}
          >
            {option}
          </button>
        ))}
        <span className="wm-sim-badge">SIMULATED REMINDER</span>
      </div>
    </Overlay>
  );
}

