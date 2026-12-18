import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod/v3";
import { Overlay } from "@/finance-dashboard/components/Overlay";
import { formatEAT, kes } from "@/finance-dashboard/data/format";
import type {
  CreateDisputeInput,
  CreateTicketInput,
  SupportAttachment,
  SupportGuide,
  SupportTicket,
  SupportTransaction,
  TicketCategory,
  TicketPriority,
} from "@/finance-dashboard/types/finance";

function Stepper({ steps, current }: { steps: string[]; current: number }) {
  return (
    <div className="wm-stepper" aria-label={`Step ${current + 1} of ${steps.length}`}>
      {steps.map((label, index) => (
        <span key={label} className={`wm-stepper__step ${index === current ? "is-current" : ""} ${index < current ? "is-done" : ""}`}>
          <span>{index < current ? <i className="bi bi-check2" /> : index + 1}</span>
          {label}
        </span>
      ))}
    </div>
  );
}

function ErrorText({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="wm-error"><i className="bi bi-exclamation-circle" aria-hidden="true" /> {message}</p>;
}

const categoryOptions: Array<{ id: TicketCategory; label: string; note: string }> = [
  { id: "repayment", label: "Repayment", note: "Due dates, schedules, early clear" },
  { id: "wallet-virtual", label: "Wallet & virtual account", note: "Balances, withdrawals, salary credits" },
  { id: "advance", label: "Advances", note: "Eligibility and disbursement" },
  { id: "statement", label: "Statements", note: "Records, exports and signatures" },
  { id: "sos-fund", label: "SOS Fund", note: "Coverage, contributions and claims" },
  { id: "linked-account", label: "Linked accounts", note: "Banks, M-Pesa and verification" },
  { id: "dispute", label: "Transaction dispute", note: "Duplicate or incorrect charges" },
  { id: "security", label: "Account security", note: "PIN, 2FA and wallet controls" },
];

const priorityOptions: Array<{ id: TicketPriority; label: string; note: string }> = [
  { id: "low", label: "Low", note: "General question" },
  { id: "normal", label: "Normal", note: "Standard finance support" },
  { id: "high", label: "High", note: "Money is delayed or incorrect" },
  { id: "urgent", label: "Urgent", note: "Active security or payout risk" },
];

const ticketSchema = z.object({
  category: z.enum(["repayment", "wallet-virtual", "advance", "statement", "sos-fund", "linked-account", "dispute", "security"]),
  priority: z.enum(["low", "normal", "high", "urgent"]),
  subject: z.string().trim().min(6, "Use a subject of at least 6 characters.").max(90),
  message: z.string().trim().min(20, "Describe the issue in at least 20 characters.").max(700),
  channel: z.enum(["inapp", "whatsapp", "email"]),
  attachmentIds: z.array(z.string()).max(3, "Attach up to 3 records."),
});

type TicketForm = z.infer<typeof ticketSchema>;

export function NewTicketWizard({
  open,
  initialCategory,
  attachments,
  onClose,
  onSubmit,
}: {
  open: boolean;
  initialCategory?: TicketCategory;
  attachments: SupportAttachment[];
  onClose: () => void;
  onSubmit: (input: CreateTicketInput) => Promise<void>;
}) {
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const form = useForm<TicketForm>({
    resolver: zodResolver(ticketSchema),
    defaultValues: { category: "repayment", priority: "normal", subject: "", message: "", channel: "inapp", attachmentIds: [] },
  });
  const values = form.watch();

  useEffect(() => {
    if (!open) return;
    setStep(0);
    form.reset({ category: initialCategory ?? "repayment", priority: "normal", subject: "", message: "", channel: "inapp", attachmentIds: [] });
  }, [open, initialCategory, form]);

  const next = async () => {
    const fields: Array<Array<keyof TicketForm>> = [["category"], ["priority", "channel"], ["subject", "message"], ["attachmentIds"]];
    if (await form.trigger(fields[step])) setStep((current) => current + 1);
  };

  const submit = form.handleSubmit(async (data) => {
    setBusy(true);
    try {
      await onSubmit(data);
    } catch {
      // Parent mutation provides the single visible error toast.
    } finally {
      setBusy(false);
    }
  });

  return (
    <Overlay open={open} title="Open a finance ticket" eyebrow="S2 · five-step support form" description="A local ticket is created with references and attachments. No live agent is contacted." size="lg" onClose={onClose} className="page-fin-support">
      <Stepper steps={["Topic", "Priority", "Details", "Records", "Review"]} current={step} />
      <form onSubmit={(event) => event.preventDefault()}>
        {step === 0 && (
          <div className="wm-option-grid">
            {categoryOptions.map((option) => (
              <button key={option.id} type="button" className={`wm-option ${values.category === option.id ? "is-selected" : ""}`} onClick={() => form.setValue("category", option.id, { shouldValidate: true })}>
                <span className="wm-option__copy"><strong>{option.label}</strong><small>{option.note}</small></span>
                <span className="wm-radio" />
              </button>
            ))}
          </div>
        )}
        {step === 1 && (
          <div>
            <span className="wm-label-text">Priority</span>
            <div className="wm-option-grid">
              {priorityOptions.map((option) => (
                <button key={option.id} type="button" className={`wm-option ${values.priority === option.id ? "is-selected" : ""}`} onClick={() => form.setValue("priority", option.id, { shouldValidate: true })}>
                  <span className="wm-option__copy"><strong>{option.label}</strong><small>{option.note}</small></span>
                  <span className="wm-radio" />
                </button>
              ))}
            </div>
            <span className="wm-label-text mt-3">Preferred reply channel</span>
            <div className="wm-preset-row">
              {(["inapp", "whatsapp", "email"] as const).map((channel) => (
                <button key={channel} type="button" className={values.channel === channel ? "is-active" : ""} onClick={() => form.setValue("channel", channel, { shouldValidate: true })}>
                  <i className={`bi ${channel === "inapp" ? "bi-app-indicator" : channel === "whatsapp" ? "bi-whatsapp" : "bi-envelope"}`} aria-hidden="true" /> {channel === "inapp" ? "In-app" : channel === "whatsapp" ? "WhatsApp" : "Email"}
                </button>
              ))}
            </div>
          </div>
        )}
        {step === 2 && (
          <div>
            <label className="wm-label-text" htmlFor="wm-ticket-subject">Subject</label>
            <input id="wm-ticket-subject" className="form-control wm-input" placeholder="e.g. Equity transfer pending beyond ETA" {...form.register("subject")} />
            <ErrorText message={form.formState.errors.subject?.message} />
            <label className="wm-label-text mt-3" htmlFor="wm-ticket-message">What happened?</label>
            <textarea id="wm-ticket-message" rows={6} className="form-control wm-input" placeholder="Include the transaction or statement reference, amount, date and what you expected." {...form.register("message")} />
            <ErrorText message={form.formState.errors.message?.message} />
          </div>
        )}
        {step === 3 && (
          <div>
            <span className="wm-label-text">Attach statements or receipts (max 3)</span>
            <div className="wm-attachment-picks">
              {attachments.map((attachment) => {
                const checked = values.attachmentIds.includes(attachment.id);
                return (
                  <label key={attachment.id} className={`wm-attachment-pick ${checked ? "is-picked" : ""}`}>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => {
                        const current = form.getValues("attachmentIds");
                        form.setValue("attachmentIds", checked ? current.filter((id) => id !== attachment.id) : [...current, attachment.id], { shouldValidate: true });
                      }}
                    />
                    <span><strong>{attachment.name}</strong><small>{attachment.kind} · {attachment.sizeKb} KB · {attachment.ref}</small></span>
                  </label>
                );
              })}
            </div>
            <ErrorText message={form.formState.errors.attachmentIds?.message} />
          </div>
        )}
        {step === 4 && (
          <div>
            <dl className="wm-review">
              <div><dt>Category</dt><dd>{categoryOptions.find((option) => option.id === values.category)?.label}</dd></div>
              <div><dt>Priority</dt><dd>{values.priority}</dd></div>
              <div><dt>Reply via</dt><dd>{values.channel}</dd></div>
              <div><dt>Subject</dt><dd>{values.subject}</dd></div>
              <div><dt>Attachments</dt><dd>{values.attachmentIds.length}</dd></div>
            </dl>
            <p className="wm-note"><i className="bi bi-info-circle" aria-hidden="true" /> SIMULATED · creates a local ticket, timeline and audit entry. It does not send WhatsApp or email.</p>
          </div>
        )}
      </form>
      <div className="wm-modal-actions">
        <button type="button" className="btn wm-btn wm-btn--ghost" onClick={() => (step === 0 ? onClose() : setStep(step - 1))}>{step === 0 ? "Cancel" : "Back"}</button>
        {step < 4 ? (
          <button type="button" className="btn wm-btn wm-btn--primary" onClick={() => void next()}>Continue <i className="bi bi-arrow-right" aria-hidden="true" /></button>
        ) : (
          <button type="button" className="btn wm-btn wm-btn--primary" disabled={busy} onClick={() => void submit()}>
            {busy ? <><span className="wm-spin" /> Creating ticket</> : <>Create ticket <i className="bi bi-check2" aria-hidden="true" /></>}
          </button>
        )}
      </div>
    </Overlay>
  );
}

const disputeSchema = z.object({
  transactionId: z.string().min(1, "Choose a transaction."),
  reason: z.enum(["duplicate", "wrong-amount", "not-received", "unrecognized", "other"]),
  requestedOutcome: z.enum(["reversal", "investigation", "correction"]),
  detail: z.string().trim().min(20, "Describe the issue in at least 20 characters.").max(700),
  attachmentIds: z.array(z.string()).max(3),
  declaration: z.boolean().refine((value) => value, "Confirm the dispute details are accurate."),
});

type DisputeForm = z.infer<typeof disputeSchema>;

export function DisputeWizard({
  open,
  initialTransactionId,
  transactions,
  attachments,
  onClose,
  onSubmit,
}: {
  open: boolean;
  initialTransactionId?: string;
  transactions: SupportTransaction[];
  attachments: SupportAttachment[];
  onClose: () => void;
  onSubmit: (input: CreateDisputeInput) => Promise<void>;
}) {
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const form = useForm<DisputeForm>({
    resolver: zodResolver(disputeSchema),
    defaultValues: { transactionId: "", reason: "duplicate", requestedOutcome: "investigation", detail: "", attachmentIds: [], declaration: false },
  });
  const values = form.watch();
  const transaction = transactions.find((item) => item.id === values.transactionId);

  useEffect(() => {
    if (!open) return;
    setStep(0);
    form.reset({ transactionId: initialTransactionId ?? "", reason: "duplicate", requestedOutcome: "investigation", detail: "", attachmentIds: [], declaration: false });
  }, [open, initialTransactionId, form]);

  const next = async () => {
    const fields: Array<Array<keyof DisputeForm>> = [["transactionId"], ["reason", "requestedOutcome"], ["detail", "attachmentIds"]];
    if (await form.trigger(fields[step])) setStep((current) => current + 1);
  };

  const submit = form.handleSubmit(async (data) => {
    setBusy(true);
    try {
      await onSubmit(data);
    } catch {
      // Parent mutation provides the single visible error toast.
    } finally {
      setBusy(false);
    }
  });

  return (
    <Overlay open={open} title="Dispute a transaction" eyebrow="S7 · finance-officer dispute flow" description="Select the exact charge and requested outcome. No reversal is made in preview." size="lg" onClose={onClose} className="page-fin-support">
      <Stepper steps={["Transaction", "Reason", "Evidence", "Declaration"]} current={step} />
      <form onSubmit={(event) => event.preventDefault()}>
        {step === 0 && (
          <div>
            <label className="wm-label-text" htmlFor="wm-dispute-transaction">Transaction</label>
            <select id="wm-dispute-transaction" className="form-select wm-input" {...form.register("transactionId")}>
              <option value="">Choose a transaction</option>
              {transactions.map((item) => <option key={item.id} value={item.id}>{item.id} · {item.label} · {kes(item.amountKes)}</option>)}
            </select>
            <ErrorText message={form.formState.errors.transactionId?.message} />
            {transaction && (
              <dl className="wm-review mt-3">
                <div><dt>Amount</dt><dd className="wm-num">{kes(transaction.amountKes)}</dd></div>
                <div><dt>Channel</dt><dd>{transaction.channel}</dd></div>
                <div><dt>Status</dt><dd>{transaction.status}</dd></div>
                <div><dt>Date</dt><dd>{formatEAT(transaction.date)} EAT</dd></div>
              </dl>
            )}
          </div>
        )}
        {step === 1 && (
          <div>
            <label className="wm-label-text" htmlFor="wm-dispute-reason">What is wrong?</label>
            <select id="wm-dispute-reason" className="form-select wm-input" {...form.register("reason")}>
              <option value="duplicate">Duplicate charge</option>
              <option value="wrong-amount">Wrong amount</option>
              <option value="not-received">Not received</option>
              <option value="unrecognized">I do not recognize it</option>
              <option value="other">Other issue</option>
            </select>
            <label className="wm-label-text mt-3" htmlFor="wm-dispute-outcome">Requested outcome</label>
            <select id="wm-dispute-outcome" className="form-select wm-input" {...form.register("requestedOutcome")}>
              <option value="investigation">Investigate first</option>
              <option value="reversal">Request reversal</option>
              <option value="correction">Correct the ledger record</option>
            </select>
          </div>
        )}
        {step === 2 && (
          <div>
            <label className="wm-label-text" htmlFor="wm-dispute-detail">Explain the issue</label>
            <textarea id="wm-dispute-detail" rows={5} className="form-control wm-input" placeholder="Explain what you expected and include any second reference if charged twice." {...form.register("detail")} />
            <ErrorText message={form.formState.errors.detail?.message} />
            <span className="wm-label-text mt-3">Supporting records</span>
            <div className="wm-attachment-picks">
              {attachments.slice(0, 6).map((attachment) => {
                const checked = values.attachmentIds.includes(attachment.id);
                return (
                  <label key={attachment.id} className={`wm-attachment-pick ${checked ? "is-picked" : ""}`}>
                    <input type="checkbox" checked={checked} onChange={() => {
                      const current = form.getValues("attachmentIds");
                      form.setValue("attachmentIds", checked ? current.filter((id) => id !== attachment.id) : [...current, attachment.id], { shouldValidate: true });
                    }} />
                    <span><strong>{attachment.name}</strong><small>{attachment.kind} · {attachment.sizeKb} KB</small></span>
                  </label>
                );
              })}
            </div>
          </div>
        )}
        {step === 3 && (
          <div>
            <dl className="wm-review">
              <div><dt>Transaction</dt><dd className="wm-mono">{values.transactionId}</dd></div>
              <div><dt>Issue</dt><dd>{values.reason.replace(/-/g, " ")}</dd></div>
              <div><dt>Outcome</dt><dd>{values.requestedOutcome}</dd></div>
              <div><dt>Attachments</dt><dd>{values.attachmentIds.length}</dd></div>
            </dl>
            <label className="wm-check-row">
              <input type="checkbox" {...form.register("declaration")} />
              <span>I confirm these details are accurate and understand this creates an investigation, not an automatic refund.</span>
            </label>
            <ErrorText message={form.formState.errors.declaration?.message} />
          </div>
        )}
      </form>
      <div className="wm-modal-actions">
        <button type="button" className="btn wm-btn wm-btn--ghost" onClick={() => (step === 0 ? onClose() : setStep(step - 1))}>{step === 0 ? "Cancel" : "Back"}</button>
        {step < 3 ? (
          <button type="button" className="btn wm-btn wm-btn--primary" onClick={() => void next()}>Continue <i className="bi bi-arrow-right" aria-hidden="true" /></button>
        ) : (
          <button type="button" className="btn wm-btn wm-btn--danger" disabled={busy} onClick={() => void submit()}>
            {busy ? <><span className="wm-spin" /> Opening dispute</> : "Open dispute"}
          </button>
        )}
      </div>
    </Overlay>
  );
}

export function TicketDetailDrawer({
  open,
  ticket,
  onClose,
  onReply,
  onEscalate,
  onCloseTicket,
  onReopen,
  onAttachment,
  onOpenOfficerThread,
}: {
  open: boolean;
  ticket?: SupportTicket;
  onClose: () => void;
  onReply: () => void;
  onEscalate: () => void;
  onCloseTicket: () => void;
  onReopen: () => void;
  onAttachment: (id: string) => void;
  onOpenOfficerThread: () => void;
}) {
  return (
    <Overlay open={open} title={ticket?.subject ?? "Ticket"} eyebrow={ticket ? `${ticket.id} · ${ticket.category}` : "Ticket"} type="drawer" onClose={onClose} className="page-fin-support">
      {ticket ? (
        <div>
          <div className="wm-ticket-summary">
            <span className={`wm-priority wm-priority--${ticket.priority}`}>{ticket.priority}</span>
            <span className={`wm-status wm-status--${ticket.status}`}>{ticket.status.replace(/-/g, " ")}</span>
          </div>
          <dl className="wm-review">
            <div><dt>Created</dt><dd>{formatEAT(ticket.createdAt)} EAT</dd></div>
            <div><dt>Updated</dt><dd>{formatEAT(ticket.updatedAt)} EAT</dd></div>
            <div><dt>Assigned to</dt><dd>{ticket.assignedTo}</dd></div>
            <div><dt>Desk</dt><dd>{ticket.assignedRole}</dd></div>
            {ticket.relatedRef && <div><dt>Reference</dt><dd className="wm-mono">{ticket.relatedRef}</dd></div>}
          </dl>
          <div className="wm-ticket-message">{ticket.message}</div>
          {ticket.attachments.length > 0 && (
            <div className="mt-3">
              <span className="wm-label-text">Attachments</span>
              <div className="wm-attachment-list">
                {ticket.attachments.map((attachment) => (
                  <button key={attachment.id} type="button" onClick={() => onAttachment(attachment.id)}><i className="bi bi-paperclip" aria-hidden="true" /> {attachment.name}<small>{attachment.sizeKb} KB</small></button>
                ))}
              </div>
            </div>
          )}
          <span className="wm-label-text mt-4">Timeline</span>
          <ol className="wm-timeline">
            {ticket.timeline.map((event) => (
              <li key={event.id}>
                <span className="wm-timeline__dot" />
                <div><strong>{event.action}</strong><p>{event.detail}</p><small>{event.actor} · {formatEAT(event.at)} EAT</small></div>
              </li>
            ))}
          </ol>
          <div className="wm-modal-actions wm-modal-actions--wrap">
            {ticket.category === "dispute" && <button type="button" className="btn wm-btn wm-btn--primary" onClick={onOpenOfficerThread}><i className="bi bi-chat-left-text" aria-hidden="true" /> Finance-officer thread</button>}
            {ticket.status !== "closed" && <button type="button" className="btn wm-btn wm-btn--primary" onClick={onReply}><i className="bi bi-reply" aria-hidden="true" /> Reply</button>}
            {ticket.status !== "closed" && ticket.priority !== "urgent" && <button type="button" className="btn wm-btn wm-btn--outline" onClick={onEscalate}><i className="bi bi-arrow-up-right" aria-hidden="true" /> Escalate</button>}
            {ticket.status === "closed" ? (
              <button type="button" className="btn wm-btn wm-btn--outline" onClick={onReopen}>Reopen</button>
            ) : (
              <button type="button" className="btn wm-btn wm-btn--outline" onClick={onCloseTicket}>Close ticket</button>
            )}
          </div>
        </div>
      ) : <p className="wm-muted-text">Ticket not found.</p>}
    </Overlay>
  );
}

export function ReplyTicketModal({
  open,
  ticket,
  onClose,
  onSubmit,
}: {
  open: boolean;
  ticket?: SupportTicket;
  onClose: () => void;
  onSubmit: (message: string) => Promise<void>;
}) {
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setMessage("");
    setError("");
  }, [open]);

  const submit = async () => {
    if (message.trim().length < 4) {
      setError("Write a reply of at least 4 characters.");
      return;
    }
    setBusy(true);
    try {
      await onSubmit(message);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Reply could not be added.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Overlay open={open} title={`Reply to ${ticket?.id ?? "ticket"}`} eyebrow="SIMULATED · finance-officer thread" size="md" onClose={onClose} className="page-fin-support">
      <label className="wm-label-text" htmlFor="wm-ticket-reply">Your reply</label>
      <textarea id="wm-ticket-reply" rows={5} className="form-control wm-input" value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Add the requested information or a new reference." />
      <ErrorText message={error} />
      <div className="wm-modal-actions">
        <button type="button" className="btn wm-btn wm-btn--ghost" onClick={onClose}>Cancel</button>
        <button type="button" className="btn wm-btn wm-btn--primary" disabled={busy} onClick={() => void submit()}>{busy ? <><span className="wm-spin" /> Adding</> : "Add reply"}</button>
      </div>
    </Overlay>
  );
}

const escalationSchema = z.object({
  severity: z.enum(["high", "urgent"]),
  reason: z.string().trim().min(10, "Give an escalation reason of at least 10 characters.").max(300),
});

export function EscalateTicketModal({
  open,
  ticket,
  onClose,
  onSubmit,
}: {
  open: boolean;
  ticket?: SupportTicket;
  onClose: () => void;
  onSubmit: (input: { severity: "high" | "urgent"; reason: string }) => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const form = useForm<z.infer<typeof escalationSchema>>({
    resolver: zodResolver(escalationSchema),
    defaultValues: { severity: "high", reason: "" },
  });

  useEffect(() => {
    if (!open) return;
    form.reset({ severity: ticket?.priority === "urgent" ? "urgent" : "high", reason: "" });
    setError("");
  }, [open, ticket, form]);

  const submit = form.handleSubmit(async (data) => {
    setBusy(true);
    try {
      await onSubmit(data);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Escalation failed.");
    } finally {
      setBusy(false);
    }
  });

  return (
    <Overlay open={open} title="Escalate ticket" eyebrow="S8 · Treasury escalation" description="This raises priority and changes the assigned desk. It does not trigger SOS dispatch." size="md" onClose={onClose} className="page-fin-support">
      <form onSubmit={(event) => void submit(event)}>
        <span className="wm-label-text">Severity</span>
        <div className="wm-preset-row">
          {(["high", "urgent"] as const).map((severity) => (
            <button key={severity} type="button" className={form.watch("severity") === severity ? "is-active" : ""} onClick={() => form.setValue("severity", severity)}>{severity}</button>
          ))}
        </div>
        <label className="wm-label-text" htmlFor="wm-escalation-reason">Reason</label>
        <textarea id="wm-escalation-reason" rows={4} className="form-control wm-input" placeholder="Why does this need escalation now?" {...form.register("reason")} />
        <ErrorText message={form.formState.errors.reason?.message || error} />
        <div className="wm-modal-actions">
          <button type="button" className="btn wm-btn wm-btn--ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn wm-btn wm-btn--danger" disabled={busy}>{busy ? <><span className="wm-spin" /> Escalating</> : "Escalate to Treasury"}</button>
        </div>
      </form>
    </Overlay>
  );
}

export function LiveChatDrawer({
  open,
  onClose,
  onSubmit,
  onOpenThread,
}: {
  open: boolean;
  onClose: () => void;
  onSubmit: (input: { message: string; channel: "inapp" | "whatsapp" | "email" }) => Promise<void>;
  onOpenThread: () => void;
}) {
  const [channel, setChannel] = useState<"inapp" | "whatsapp" | "email">("inapp");
  const [message, setMessage] = useState("Please help me review my finance transaction status.");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setError("");
  }, [open]);

  const submit = async () => {
    if (message.trim().length < 8) {
      setError("Write a message of at least 8 characters.");
      return;
    }
    setBusy(true);
    try {
      await onSubmit({ message, channel });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Chat could not be prepared.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Overlay open={open} title="Finance live chat" eyebrow="S6 · F-13 support thread" description="SIMULATED · compose a message for the existing Grace Njeri support thread. No agent is online in preview." type="drawer" onClose={onClose} className="page-fin-support">
      <div className="wm-chat-agent">
        <span className="wm-avatar">GN</span>
        <div><strong>Grace Njeri</strong><small>Finance Support · rail disputes</small></div>
        <span className="wm-status wm-status--resolved">Preview thread</span>
      </div>
      <div className="wm-chat-note"><i className="bi bi-chat-left-text" aria-hidden="true" /><p>“I have raised the reversal with the rail team — expect an answer by 13 Dec.”</p></div>
      <span className="wm-label-text">Reply channel</span>
      <div className="wm-preset-row">
        {(["inapp", "whatsapp", "email"] as const).map((item) => (
          <button key={item} type="button" className={channel === item ? "is-active" : ""} onClick={() => setChannel(item)}>{item}</button>
        ))}
      </div>
      <label className="wm-label-text" htmlFor="wm-chat-message">Message</label>
      <textarea id="wm-chat-message" rows={4} className="form-control wm-input" value={message} onChange={(event) => setMessage(event.target.value)} />
      <ErrorText message={error} />
      <div className="wm-modal-actions wm-modal-actions--wrap">
        <button type="button" className="btn wm-btn wm-btn--primary" disabled={busy} onClick={() => void submit()}>{busy ? <><span className="wm-spin" /> Preparing</> : "Prepare simulated chat"}</button>
        <button type="button" className="btn wm-btn wm-btn--outline" onClick={onOpenThread}>Open F-13 thread <i className="bi bi-arrow-up-right" aria-hidden="true" /></button>
      </div>
    </Overlay>
  );
}

const callbackSchema = z.object({
  phone: z.string().trim().regex(/^\+254\s?\d{3}\s?\d{3}\s?\d{3}$/, "Use +254 7XX XXX XXX format."),
  window: z.string().min(1, "Choose a callback window."),
  topic: z.string().trim().min(4, "Enter a topic."),
});

export function CallbackModal({
  open,
  onClose,
  onSubmit,
}: {
  open: boolean;
  onClose: () => void;
  onSubmit: (input: { phone: string; window: string; topic: string }) => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const form = useForm<z.infer<typeof callbackSchema>>({
    resolver: zodResolver(callbackSchema),
    defaultValues: { phone: "+254 712 364 980", window: "Today · 14:00–16:00 EAT", topic: "Finance ticket follow-up" },
  });

  useEffect(() => {
    if (!open) return;
    form.reset({ phone: "+254 712 364 980", window: "Today · 14:00–16:00 EAT", topic: "Finance ticket follow-up" });
    setError("");
  }, [open, form]);

  const submit = form.handleSubmit(async (data) => {
    setBusy(true);
    try {
      await onSubmit(data);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Callback request failed.");
    } finally {
      setBusy(false);
    }
  });

  return (
    <Overlay open={open} title="Request a callback" eyebrow="SIMULATED · support scheduling" size="sm" onClose={onClose} className="page-fin-support">
      <form onSubmit={(event) => void submit(event)}>
        <label className="wm-label-text" htmlFor="wm-callback-phone">Phone</label>
        <input id="wm-callback-phone" className="form-control wm-input wm-num" {...form.register("phone")} />
        <ErrorText message={form.formState.errors.phone?.message} />
        <label className="wm-label-text mt-3" htmlFor="wm-callback-window">Preferred window</label>
        <select id="wm-callback-window" className="form-select wm-input" {...form.register("window")}>
          <option>Today · 14:00–16:00 EAT</option>
          <option>Tomorrow · 09:00–11:00 EAT</option>
          <option>Tomorrow · 14:00–16:00 EAT</option>
        </select>
        <label className="wm-label-text mt-3" htmlFor="wm-callback-topic">Topic</label>
        <input id="wm-callback-topic" className="form-control wm-input" {...form.register("topic")} />
        <p className="wm-note"><i className="bi bi-info-circle" aria-hidden="true" /> SIMULATED · records a callback preference only. No call is booked.</p>
        <ErrorText message={error} />
        <div className="wm-modal-actions">
          <button type="button" className="btn wm-btn wm-btn--ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="btn wm-btn wm-btn--primary" disabled={busy}>{busy ? <><span className="wm-spin" /> Saving</> : "Save callback request"}</button>
        </div>
      </form>
    </Overlay>
  );
}

export function GuideModal({ open, guide, onClose, onOpenRelated }: { open: boolean; guide?: SupportGuide; onClose: () => void; onOpenRelated: () => void }) {
  return (
    <Overlay open={open} title={guide?.title ?? "Guide"} eyebrow={guide ? `S5 · ${guide.duration} read` : "Guide"} type="drawer" onClose={onClose} className="page-fin-support">
      {guide ? (
        <div>
          <p className="wm-body-text">{guide.summary}</p>
          <ol className="wm-guide-steps">
            {guide.steps.map((step, index) => (
              <li key={step.title}><span>{index + 1}</span><div><strong>{step.title}</strong><p>{step.detail}</p></div></li>
            ))}
          </ol>
          <button type="button" className="btn wm-btn wm-btn--primary w-100" onClick={onOpenRelated}>{guide.relatedLabel} <i className="bi bi-arrow-up-right" aria-hidden="true" /></button>
        </div>
      ) : <p className="wm-muted-text">Guide not found.</p>}
    </Overlay>
  );
}

export function AttachmentModal({ open, attachment, onClose, onDownload }: { open: boolean; attachment?: SupportAttachment; onClose: () => void; onDownload: () => void }) {
  return (
    <Overlay open={open} title={attachment?.name ?? "Attachment"} eyebrow="SIMULATED · local record" size="sm" onClose={onClose} className="page-fin-support">
      {attachment ? (
        <div>
          <dl className="wm-review">
            <div><dt>Type</dt><dd>{attachment.kind}</dd></div>
            <div><dt>Size</dt><dd className="wm-num">{attachment.sizeKb} KB</dd></div>
            <div><dt>Reference</dt><dd className="wm-mono">{attachment.ref}</dd></div>
            <div><dt>Shared</dt><dd>{formatEAT(attachment.sharedAt)} EAT</dd></div>
            <div><dt>Owner</dt><dd>{attachment.byMe ? "Shared by you" : "Shared by WORKMO finance"}</dd></div>
          </dl>
          <p className="wm-note"><i className="bi bi-info-circle" aria-hidden="true" /> SIMULATED · downloads a locally generated CSV summary, not the original file.</p>
          <button type="button" className="btn wm-btn wm-btn--primary w-100 mt-3" onClick={onDownload}><i className="bi bi-download" aria-hidden="true" /> Download summary</button>
        </div>
      ) : <p className="wm-muted-text">Attachment not found.</p>}
    </Overlay>
  );
}
