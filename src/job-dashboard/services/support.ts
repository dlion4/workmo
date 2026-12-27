import { sql } from "drizzle-orm";
import { db } from "@/job-dashboard/db";
import { supportTickets } from "@/job-dashboard/db/schema";
import { escalationLevels, faqs, guides, supportHours, tickets, topicMeta } from "@/job-dashboard/data/support";
import type { Escalation, Faq, Guide, Ticket, TicketCategory, TicketPriority, SupportTopicKey } from "@/job-dashboard/data/support";
import { formatEat } from "@/job-dashboard/services/employers";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function ensureSeed(): Promise<void> {
  const [row] = await db.select({ count: sql<number>`count(*)::int` }).from(supportTickets);
  if ((row?.count ?? 0) > 0) return;
  await db
    .insert(supportTickets)
    .values(
      tickets.map((ticket) => ({
        id: ticket.id,
        ref: ticket.ref,
        subject: ticket.subject,
        category: ticket.category,
        priority: ticket.priority,
        status: ticket.status,
        opened: ticket.opened,
        slaDue: ticket.slaDue,
        slaState: ticket.slaState,
        linkedRef: ticket.linkedRef ?? null,
        attachments: ticket.attachments,
        payload: ticket,
      })),
    )
    .onConflictDoNothing();
}

/** Read the worker's support tickets (table source). */
export async function listTickets(): Promise<{ tickets: Ticket[]; source: "database" | "mock" }> {
  await wait(360);
  try {
    await ensureSeed();
    const rows = await db.select({ payload: supportTickets.payload }).from(supportTickets).orderBy(sql`${supportTickets.createdAt} desc`);
    if (rows.length === 0) throw new Error("empty tickets");
    return { tickets: rows.map((row) => row.payload), source: "database" };
  } catch {
    return { tickets, source: "mock" };
  }
}

/** Read FAQ entries (filterable by topic and search in the UI). */
export async function listFaqs(): Promise<{ faqs: Faq[]; source: "database" | "mock" }> {
  await wait(300);
  return { faqs, source: "mock" };
}

/** Read step-by-step guides. */
export async function listGuides(): Promise<{ guides: Guide[]; source: "database" | "mock" }> {
  await wait(280);
  return { guides, source: "mock" };
}

/** Read escalation ladder + support hours + topic metadata. */
export async function getSupportMeta(): Promise<{
  escalation: Escalation[];
  hours: typeof supportHours;
  topics: typeof topicMeta;
}> {
  await wait(240);
  return { escalation: escalationLevels, hours: supportHours, topics: topicMeta };
}

/** Open a new ticket → WM-TKT-… reference. SIMULATED notification. */
export async function createTicket(input: {
  subject: string;
  category: TicketCategory;
  priority: TicketPriority;
  description: string;
  linkedRef?: string;
  attachments: number;
}): Promise<{ ticket: Ticket }> {
  await wait(680);
  const at = formatEat(new Date());
  const serial = Math.floor(1000 + Math.random() * 8999);
  const hours = input.priority === "urgent" ? 1 : input.priority === "high" ? 4 : input.priority === "normal" ? 8 : 24;
  const ticket: Ticket = {
    id: `tk-new-${Date.now()}`,
    ref: `WM-TKT-${new Date().getFullYear()}-${serial}`,
    subject: input.subject,
    category: input.category,
    priority: input.priority,
    status: input.priority === "urgent" ? "escalated" : "open",
    opened: at,
    lastReply: at,
    lastReplyBy: "Oscar Kipkania",
    slaDue: formatEat(new Date(Date.now() + hours * 3600_000)),
    slaState: "on-track",
    description: input.description,
    linkedRef: input.linkedRef,
    attachments: input.attachments,
    timeline: [{ at, by: "Oscar Kipkania", text: "Ticket opened." }],
  };

  try {
    await db
      .insert(supportTickets)
      .values({
        id: ticket.id,
        ref: ticket.ref,
        subject: ticket.subject,
        category: ticket.category,
        priority: ticket.priority,
        status: ticket.status,
        opened: ticket.opened,
        slaDue: ticket.slaDue,
        slaState: ticket.slaState,
        linkedRef: ticket.linkedRef ?? null,
        attachments: ticket.attachments,
        payload: ticket,
      })
      .onConflictDoNothing();
  } catch {
    // ticket is still returned and shown in-session
  }

  return { ticket };
}

/** Add a reply / follow-up to an existing ticket. */
export async function replyToTicket(id: string, text: string): Promise<{ at: string }> {
  await wait(420);
  const at = formatEat(new Date());
  try {
    const [row] = await db.select({ payload: supportTickets.payload }).from(supportTickets).where(sql`${supportTickets.id} = ${id}`);
    if (row) {
      const next: Ticket = { ...row.payload, lastReply: at, lastReplyBy: "Oscar Kipkania", timeline: [...row.payload.timeline, { at, by: "Oscar Kipkania", text }] };
      await db.update(supportTickets).set({ payload: next }).where(sql`${supportTickets.id} = ${id}`);
    }
  } catch {
    // reply is still reflected in the session
  }
  return { at };
}

/** Escalate a ticket to a supervisor (level 2) or operations (level 3). */
export async function escalateTicket(id: string, level: 2 | 3, reason: string): Promise<{ status: "escalated"; level: number; at: string }> {
  await wait(560);
  const at = formatEat(new Date());
  try {
    const [row] = await db.select({ payload: supportTickets.payload }).from(supportTickets).where(sql`${supportTickets.id} = ${id}`);
    if (row) {
      const next: Ticket = {
        ...row.payload,
        status: "escalated",
        timeline: [...row.payload.timeline, { at, by: "Support", text: `Escalated to level ${level}: ${reason}` }],
      };
      await db.update(supportTickets).set({ status: "escalated", payload: next }).where(sql`${supportTickets.id} = ${id}`);
    }
  } catch {
    // escalation is reflected in the session
  }
  return { status: "escalated", level, at };
}

/** Start a live chat — returns the support thread id on J-12 (SIMULATED). */
export async function startLiveChat(topic: SupportTopicKey | "general"): Promise<{ threadId: string; queuePosition: number; etaMinutes: number }> {
  await wait(520);
  return { threadId: "th-support", queuePosition: topic === "sos" ? 0 : 2, etaMinutes: topic === "sos" ? 1 : 4 };
}
