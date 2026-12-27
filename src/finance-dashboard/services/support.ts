import { initialSupportDashboard } from "@/finance-dashboard/data/support";
import type {
  CreateDisputeInput,
  CreateTicketInput,
  SupportAttachment,
  SupportDashboardData,
  SupportTicket,
  TicketEvent,
} from "@/finance-dashboard/types/finance";

const dashboard: SupportDashboardData = structuredClone(initialSupportDashboard);
let ticketCounter = 182;
let eventCounter = 1;
let attachmentCounter = 11;
let auditCounter = 6210;

const latency = (ms = 480) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));

function stamp(): string {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Africa/Nairobi",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).format(new Date()).replace(" ", "T") + "+03:00";
}

function recount() {
  dashboard.summary = {
    ...dashboard.summary,
    open: dashboard.tickets.filter((ticket) => ticket.status === "open").length,
    awaitingFinance: dashboard.tickets.filter((ticket) => ticket.status === "pending-finance").length,
    resolvedMonth: dashboard.tickets.filter((ticket) => ticket.status === "resolved" || ticket.status === "closed").length,
    updatedAt: stamp(),
  };
}

function audit(action: string, detail: string, ref: string, tone: "blue" | "gold" | "green" | "red" = "blue") {
  dashboard.audit = [
    { id: `AUD-SUP-${String(auditCounter++).padStart(4, "0")}`, at: stamp(), actor: "Oscar Kipkania", action, detail, ref, tone },
    ...dashboard.audit,
  ].slice(0, 40);
}

function addEvent(ticket: SupportTicket, action: string, detail: string, actor = "Oscar Kipkania"): TicketEvent {
  return { id: `${ticket.id}-E${eventCounter++}`, at: stamp(), actor, action, detail };
}

export async function getSupportDashboard(): Promise<SupportDashboardData> {
  await latency(520);
  return structuredClone(dashboard);
}

export async function createSupportTicket(input: CreateTicketInput): Promise<SupportTicket> {
  await latency(700);
  if (input.subject.trim().length < 6) throw new Error("Use a subject of at least 6 characters.");
  if (input.message.trim().length < 20) throw new Error("Describe the issue in at least 20 characters.");
  if (input.attachmentIds.length > 3) throw new Error("Attach up to 3 records per ticket.");
  ticketCounter += 1;
  const now = stamp();
  const id = `WM-SUP-2026-${String(ticketCounter).padStart(4, "0")}`;
  const officer = input.category === "dispute" ? "Grace Njeri" : input.category === "advance" ? "Peter Kariuki" : "Wanjiku Mwangi";
  const ticket: SupportTicket = {
    id,
    category: input.category,
    subject: input.subject.trim(),
    message: input.message.trim(),
    priority: input.priority,
    status: "open",
    createdAt: now,
    updatedAt: now,
    dueAt: now,
    assignedTo: officer,
    assignedRole: input.category === "dispute" ? "Finance Support · rail disputes" : "Finance Officer · Nairobi HQ",
    channel: input.channel,
    attachments: dashboard.attachments.filter((attachment) => input.attachmentIds.includes(attachment.id)),
    timeline: [addEvent({ id } as SupportTicket, "Ticket opened (SIMULATED)", input.message.trim())],
  };
  dashboard.tickets = [ticket, ...dashboard.tickets];
  recount();
  audit("Ticket opened (SIMULATED)", `${ticket.subject} · ${ticket.priority}`, id, "blue");
  return structuredClone(ticket);
}

export async function replySupportTicket(input: { ticketId: string; message: string }): Promise<SupportTicket> {
  await latency(620);
  if (input.message.trim().length < 4) throw new Error("Write a reply of at least 4 characters.");
  const ticket = dashboard.tickets.find((item) => item.id === input.ticketId);
  if (!ticket) throw new Error("Ticket was not found.");
  if (ticket.status === "closed") throw new Error("Closed tickets must be reopened before replying.");
  const updated: SupportTicket = {
    ...ticket,
    status: "pending-finance",
    updatedAt: stamp(),
    timeline: [...ticket.timeline, addEvent(ticket, "Member reply added", input.message.trim())],
  };
  dashboard.tickets = dashboard.tickets.map((item) => (item.id === ticket.id ? updated : item));
  recount();
  audit("Ticket reply added", `${ticket.id} · finance desk notified in preview`, ticket.id, "blue");
  return structuredClone(updated);
}

export async function setSupportTicketStatus(input: { ticketId: string; status: SupportTicket["status"] }): Promise<SupportTicket> {
  await latency(560);
  const ticket = dashboard.tickets.find((item) => item.id === input.ticketId);
  if (!ticket) throw new Error("Ticket was not found.");
  if (ticket.status === input.status) throw new Error(`Ticket is already ${input.status}.`);
  const action = input.status === "closed" ? "Ticket closed" : input.status === "open" ? "Ticket reopened" : "Ticket status updated";
  const updated: SupportTicket = {
    ...ticket,
    status: input.status,
    updatedAt: stamp(),
    timeline: [...ticket.timeline, addEvent(ticket, action, `Status changed to ${input.status}.`)],
  };
  dashboard.tickets = dashboard.tickets.map((item) => (item.id === ticket.id ? updated : item));
  recount();
  audit(action, ticket.subject, ticket.id, input.status === "closed" ? "green" : "gold");
  return structuredClone(updated);
}

export async function escalateSupportTicket(input: { ticketId: string; reason: string; severity: "high" | "urgent" }): Promise<SupportTicket> {
  await latency(680);
  if (input.reason.trim().length < 10) throw new Error("Give an escalation reason of at least 10 characters.");
  const ticket = dashboard.tickets.find((item) => item.id === input.ticketId);
  if (!ticket) throw new Error("Ticket was not found.");
  if (ticket.status === "closed") throw new Error("Reopen this ticket before escalating it.");
  const updated: SupportTicket = {
    ...ticket,
    priority: input.severity,
    status: "pending-finance",
    assignedTo: "Amani Ochieng",
    assignedRole: "Treasury Escalations",
    updatedAt: stamp(),
    timeline: [...ticket.timeline, addEvent(ticket, "Escalated to Treasury", input.reason.trim())],
  };
  dashboard.tickets = dashboard.tickets.map((item) => (item.id === ticket.id ? updated : item));
  recount();
  audit("Ticket escalated", `${ticket.id} · ${input.severity}`, ticket.id, "red");
  return structuredClone(updated);
}

export async function createDispute(input: CreateDisputeInput): Promise<SupportTicket> {
  await latency(760);
  const transaction = dashboard.transactions.find((item) => item.id === input.transactionId);
  if (!transaction) throw new Error("Choose the transaction to dispute.");
  if (input.detail.trim().length < 20) throw new Error("Describe what is wrong in at least 20 characters.");
  if (!input.declaration) throw new Error("Confirm the dispute details are accurate.");
  if (input.attachmentIds.length > 3) throw new Error("Attach up to 3 supporting records.");
  ticketCounter += 1;
  const now = stamp();
  const id = `WM-SUP-2026-${String(ticketCounter).padStart(4, "0")}`;
  const reasonLabel = input.reason.replace(/-/g, " ");
  const message = `${reasonLabel}: ${input.detail.trim()} Requested outcome: ${input.requestedOutcome}.`;
  const ticket: SupportTicket = {
    id,
    category: "dispute",
    subject: `Dispute · ${transaction.label}`,
    message,
    priority: transaction.status === "failed" ? "high" : "normal",
    status: "open",
    createdAt: now,
    updatedAt: now,
    dueAt: now,
    assignedTo: "Grace Njeri",
    assignedRole: "Finance Support · rail disputes",
    channel: "inapp",
    attachments: dashboard.attachments.filter((attachment) => input.attachmentIds.includes(attachment.id)),
    relatedRef: transaction.id,
    timeline: [addEvent({ id } as SupportTicket, "Transaction dispute opened (SIMULATED)", message)],
  };
  dashboard.tickets = [ticket, ...dashboard.tickets];
  recount();
  audit("Transaction disputed (SIMULATED)", `${transaction.id} · ${reasonLabel}`, id, "red");
  return structuredClone(ticket);
}

export async function attachSupportDocument(input: { name: string; sizeKb: number; kind: SupportAttachment["kind"]; ref: string }): Promise<SupportAttachment> {
  await latency(540);
  if (input.name.trim().length < 4) throw new Error("Enter a document name of at least 4 characters.");
  if (input.sizeKb < 1 || input.sizeKb > 5_000) throw new Error("Document size must be between 1 KB and 5,000 KB.");
  const attachment: SupportAttachment = {
    id: `SUP-ATT-${String(attachmentCounter++).padStart(3, "0")}`,
    name: input.name.trim(),
    kind: input.kind,
    sizeKb: input.sizeKb,
    ref: input.ref.trim() || "LOCAL-DOCUMENT",
    sharedAt: stamp(),
    byMe: true,
  };
  dashboard.attachments = [attachment, ...dashboard.attachments];
  audit("Document attached (SIMULATED)", `${attachment.name} · no file uploaded to a server`, attachment.id, "blue");
  return structuredClone(attachment);
}

export async function startSupportChat(input: { message: string; channel: "inapp" | "whatsapp" | "email" }): Promise<{ threadId: string; messageId: string; note: string }> {
  await latency(600);
  if (input.message.trim().length < 8) throw new Error("Write a message of at least 8 characters.");
  const messageId = `MSG-SUP-${String(eventCounter++).padStart(4, "0")}`;
  audit("Live-chat message prepared (SIMULATED)", `${input.channel.toUpperCase()} · no live agent was contacted`, messageId, "blue");
  return {
    threadId: "THR-SU-003",
    messageId,
    note: `SIMULATED ${input.channel} chat ready in F-13. No agent was messaged.`,
  };
}

export async function requestCallback(input: { phone: string; window: string; topic: string }): Promise<{ ref: string; note: string }> {
  await latency(580);
  if (!/^\+254\s?\d{3}\s?\d{3}\s?\d{3}$/.test(input.phone.trim())) throw new Error("Enter a Kenyan number in +254 7XX XXX XXX format.");
  const ref = `CB-SUP-${String(eventCounter++).padStart(4, "0")}`;
  const note = `Callback preference recorded for ${input.window} (SIMULATED). No call was booked.`;
  audit("Callback requested (SIMULATED)", `${input.topic} · ${input.phone} · ${input.window}`, ref, "gold");
  return { ref, note };
}

export async function markFaqHelpful(id: string): Promise<{ id: string; helpful: number }> {
  await latency(320);
  const faq = dashboard.faqs.find((item) => item.id === id);
  if (!faq) throw new Error("FAQ was not found.");
  const helpful = faq.helpful + 1;
  dashboard.faqs = dashboard.faqs.map((item) => (item.id === id ? { ...item, helpful } : item));
  return { id, helpful };
}

export async function exportSupportTickets(): Promise<{ fileName: string; content: string }> {
  await latency(540);
  const header = ["Ticket", "Created EAT", "Category", "Subject", "Priority", "Status", "Assigned to", "Related reference"].join(",");
  const rows = dashboard.tickets.map((ticket) =>
    [ticket.id, ticket.createdAt, ticket.category, ticket.subject, ticket.priority, ticket.status, ticket.assignedTo, ticket.relatedRef ?? ""]
      .map((cell) => `"${String(cell).replace(/"/g, '""')}"`)
      .join(","),
  );
  audit("Support tickets exported", `${rows.length} tickets · local CSV`, "EXP-SUP-TICKETS", "green");
  return { fileName: "workmo-finance-support-tickets.csv", content: [header, ...rows].join("\r\n") };
}
