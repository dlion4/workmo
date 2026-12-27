import { sql } from "drizzle-orm";
import { db } from "@/job-dashboard/db";
import { commsBroadcasts, commsMessages, commsThreads } from "@/job-dashboard/db/schema";
import {
  attachmentVault,
  autoReplies,
  broadcasts,
  channelPreferences,
  messages,
  quickActionTemplates,
  threads,
} from "@/job-dashboard/data/communications";
import type { Broadcast, CommsMessage, CommsThread, ThreadChannel, ThreadClass } from "@/job-dashboard/data/communications";
import { formatEat } from "@/job-dashboard/services/employers";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function ensureSeed(): Promise<void> {
  const [threadRow] = await db.select({ count: sql<number>`count(*)::int` }).from(commsThreads);
  if ((threadRow?.count ?? 0) === 0) {
    await db
      .insert(commsThreads)
      .values(
        threads.map((thread) => ({
          id: thread.id,
          ref: thread.ref,
          kind: thread.kind,
          title: thread.title,
          subtitle: thread.subtitle,
          channel: thread.channel,
          status: thread.status,
          unread: thread.unread,
          lastAt: thread.lastAt,
          lastPreview: thread.lastPreview,
          priority: thread.priority,
          linkedRef: thread.linkedRef ?? null,
          archived: thread.archived,
          slaLabel: thread.slaLabel,
        })),
      )
      .onConflictDoNothing();
  }

  const [messageRow] = await db.select({ count: sql<number>`count(*)::int` }).from(commsMessages);
  if ((messageRow?.count ?? 0) === 0) {
    await db
      .insert(commsMessages)
      .values(
        messages.map((message) => ({
          id: message.id,
          threadId: message.threadId,
          from: message.from,
          author: message.author,
          role: message.role,
          at: message.at,
          body: message.body,
          channel: message.channel,
          delivery: message.delivery,
          payload: message,
        })),
      )
      .onConflictDoNothing();
  }

  const [broadcastRow] = await db.select({ count: sql<number>`count(*)::int` }).from(commsBroadcasts);
  if ((broadcastRow?.count ?? 0) === 0) {
    await db
      .insert(commsBroadcasts)
      .values(
        broadcasts.map((broadcast) => ({
          id: broadcast.id,
          category: broadcast.category,
          title: broadcast.title,
          body: broadcast.body,
          sentAt: broadcast.sentAt,
          audience: broadcast.audience,
          channels: broadcast.channels,
          delivery: broadcast.delivery,
          actionLabel: broadcast.actionLabel,
          href: broadcast.href,
          read: broadcast.read,
          costKes: Math.round(broadcast.costKes * 10),
        })),
      )
      .onConflictDoNothing();
  }
}

/** Read all comms threads (support, agent, SOS ops, employer, finance). */
export async function listThreads(): Promise<{ threads: CommsThread[]; source: "database" | "mock" }> {
  await wait(360);
  try {
    await ensureSeed();
    const rows = await db.select().from(commsThreads).orderBy(sql`${commsThreads.createdAt} asc`);
    if (rows.length === 0) throw new Error("empty threads");
    const seedById = new Map(threads.map((thread) => [thread.id, thread]));
    return {
      threads: rows.map((row) => {
        const seed = seedById.get(row.id);
        return {
          id: row.id,
          ref: row.ref,
          kind: row.kind as ThreadClass,
          title: row.title,
          subtitle: row.subtitle,
          participants: seed?.participants ?? [],
          channel: row.channel as ThreadChannel,
          status: row.status as CommsThread["status"],
          unread: row.unread,
          lastAt: row.lastAt,
          lastPreview: row.lastPreview,
          priority: row.priority as CommsThread["priority"],
          linkedRef: row.linkedRef ?? undefined,
          archived: row.archived,
          slaLabel: row.slaLabel,
        };
      }),
      source: "database",
    };
  } catch {
    return { threads, source: "mock" };
  }
}

/** Read every message, grouped by thread id. */
export async function listMessages(): Promise<{ messages: CommsMessage[]; source: "database" | "mock" }> {
  await wait(420);
  try {
    await ensureSeed();
    const rows = await db.select({ payload: commsMessages.payload }).from(commsMessages).orderBy(sql`${commsMessages.createdAt} asc`);
    if (rows.length === 0) throw new Error("empty messages");
    return { messages: rows.map((row) => row.payload), source: "database" };
  } catch {
    return { messages, source: "mock" };
  }
}

/** Read the broadcast inbox with delivery badges. */
export async function listBroadcasts(): Promise<{ broadcasts: Broadcast[]; source: "database" | "mock" }> {
  await wait(340);
  try {
    await ensureSeed();
    const rows = await db.select().from(commsBroadcasts).orderBy(sql`${commsBroadcasts.createdAt} asc`);
    if (rows.length === 0) throw new Error("empty broadcasts");
    return {
      broadcasts: rows.map((row) => ({
        id: row.id,
        category: row.category as Broadcast["category"],
        title: row.title,
        body: row.body,
        sentAt: row.sentAt,
        audience: row.audience,
        channels: row.channels as ThreadChannel[],
        delivery: row.delivery as Broadcast["delivery"],
        actionLabel: row.actionLabel,
        href: row.href,
        read: row.read,
        costKes: row.costKes / 10,
      })),
      source: "database",
    };
  } catch {
    return { broadcasts, source: "mock" };
  }
}

/** Read quick-action templates, channel preferences and vault attachments. */
export async function listCommsMeta() {
  await wait(280);
  return { quickActions: quickActionTemplates, preferences: channelPreferences, attachments: attachmentVault };
}

/** Send a message in a thread (SIMULATED delivery across channels). */
export async function sendMessage(input: {
  threadId: string;
  body: string;
  channel: ThreadChannel;
  attachmentIds?: string[];
}): Promise<{ message: CommsMessage; autoReply: CommsMessage | null }> {
  await wait(620);
  const at = formatEat(new Date());
  const message: CommsMessage = {
    id: `m-out-${Date.now()}`,
    threadId: input.threadId,
    from: "worker",
    author: "Oscar Kipkania",
    role: "Worker",
    at,
    body: input.body,
    channel: input.channel,
    delivery: "simulated",
    attachments: (input.attachmentIds ?? []).map((id, index) => {
      const record = attachmentVault.find((attachment) => attachment.id === id);
      return {
        id: `att-${Date.now()}-${index}`,
        name: record?.name ?? "attachment.pdf",
        type: "pdf" as const,
        size: record?.size ?? "120 KB",
        ref: record?.ref ?? "WM-DOC-2025-0000",
      };
    }),
  };

  const template = autoReplies[input.threadId];
  const autoReply: CommsMessage | null = template
    ? {
        id: `m-auto-${Date.now()}`,
        threadId: input.threadId,
        from: template.from,
        author: template.author,
        role: template.role,
        at,
        body: template.body,
        channel: input.channel,
        delivery: "delivered",
      }
    : null;

  try {
    await db
      .insert(commsMessages)
      .values(
        [
          message,
          ...(autoReply ? [autoReply] : []),
        ].map((entry) => ({
          id: entry.id,
          threadId: entry.threadId,
          from: entry.from,
          author: entry.author,
          role: entry.role,
          at: entry.at,
          body: entry.body,
          channel: entry.channel,
          delivery: entry.delivery,
          payload: entry,
        })),
      )
      .onConflictDoNothing();
    await db
      .update(commsThreads)
      .set({ lastAt: at, lastPreview: input.body.slice(0, 120), unread: 0 })
      .where(sql`${commsThreads.id} = ${input.threadId}`);
  } catch {
    // the message is still returned and appended in-session
  }

  return { message, autoReply };
}

/** Create a new prefilled thread from a quick action. */
export async function createThread(input: {
  kind: ThreadClass;
  title: string;
  body: string;
  channel: ThreadChannel;
}): Promise<{ thread: CommsThread; message: CommsMessage }> {
  await wait(560);
  const at = formatEat(new Date());
  const id = `th-new-${Date.now()}`;
  const thread: CommsThread = {
    id,
    ref: `WM-CS-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 8999)}`,
    kind: input.kind,
    title: input.title,
    subtitle: "New thread · assigned to a case handler",
    participants: ["WORKMO", "Oscar Kipkania"],
    channel: input.channel,
    status: "open",
    unread: 0,
    lastAt: at,
    lastPreview: input.body.slice(0, 120),
    priority: "normal",
    archived: false,
    slaLabel: "Replies within 4 working hours",
  };
  const message: CommsMessage = {
    id: `m-new-${Date.now()}`,
    threadId: id,
    from: "worker",
    author: "Oscar Kipkania",
    role: "Worker",
    at,
    body: input.body,
    channel: input.channel,
    delivery: "simulated",
  };

  try {
    await db
      .insert(commsThreads)
      .values({
        id: thread.id,
        ref: thread.ref,
        kind: thread.kind,
        title: thread.title,
        subtitle: thread.subtitle,
        channel: thread.channel,
        status: thread.status,
        unread: 0,
        lastAt: thread.lastAt,
        lastPreview: thread.lastPreview,
        priority: thread.priority,
        linkedRef: null,
        archived: false,
        slaLabel: thread.slaLabel,
      })
      .onConflictDoNothing();
    await db
      .insert(commsMessages)
      .values({
        id: message.id,
        threadId: message.threadId,
        from: message.from,
        author: message.author,
        role: message.role,
        at: message.at,
        body: message.body,
        channel: message.channel,
        delivery: message.delivery,
        payload: message,
      })
      .onConflictDoNothing();
  } catch {
    // the thread is still shown in-session
  }

  return { thread, message };
}

/** Mark a broadcast read / unread. */
export async function setBroadcastRead(id: string, read: boolean): Promise<{ id: string; read: boolean }> {
  await wait(220);
  try {
    await db.update(commsBroadcasts).set({ read }).where(sql`${commsBroadcasts.id} = ${id}`);
  } catch {
    // state is tracked in the session
  }
  return { id, read };
}
