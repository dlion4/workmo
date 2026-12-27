import { initialCommsDashboard } from "@/finance-dashboard/data/communications";
import type {
  AckBroadcastInput,
  CommsAuditEvent,
  CommsChannel,
  CommsDashboardData,
  CommsMessage,
  CommsThread,
} from "@/finance-dashboard/types/finance";

const dashboard: CommsDashboardData = structuredClone(initialCommsDashboard);
let msgCounter = 4020;
let auditCounter = 8110;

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

function log(action: string, detail: string, ref: string, tone: CommsAuditEvent["tone"] = "blue") {
  dashboard.audit = [
    { id: `AUD-CM-${String(auditCounter++).padStart(4, "0")}`, at: stamp(), actor: "Oscar Kipkania", action, detail, ref, tone },
    ...dashboard.audit,
  ].slice(0, 40);
}

function recount() {
  const live = dashboard.threads.filter((t) => !t.archived);
  dashboard.summary = {
    ...dashboard.summary,
    openThreads: live.length,
    unreadTotal: live.reduce((sum, t) => sum + t.unread, 0),
    broadcastsMonth: dashboard.broadcasts.length,
    attachmentsShared: dashboard.attachments?.length ?? 10,
    updatedAt: stamp(),
  };
}

export async function getCommsDashboard(): Promise<CommsDashboardData> {
  await latency(520);
  return structuredClone(dashboard);
}

export async function sendCommsMessage(input: {
  threadId: string;
  body: string;
  channel: CommsChannel;
  attachmentIds: string[];
}): Promise<CommsMessage> {
  await latency(640);
  if (input.body.trim().length < 4) throw new Error("Write a message before sending.");
  const thread = dashboard.threads.find((t) => t.id === input.threadId);
  if (!thread) throw new Error("Thread was not found.");
  if (thread.archived) throw new Error("This thread is archived. Unarchive it first.");
  if (input.attachmentIds.length > 3) throw new Error("Attach a maximum of 3 files per message.");

  msgCounter += 1;
  const now = stamp();
  const message: CommsMessage = {
    id: `MSG-${String(msgCounter).padStart(4, "0")}`,
    threadId: thread.id,
    direction: "out",
    author: "Oscar Kipkania",
    body: input.body.trim(),
    at: now,
    channel: input.channel,
    read: true,
    attachments: (dashboard.attachments ?? [])
      .filter((a) => input.attachmentIds.includes(a.id))
      .map((a) => ({ id: a.id, name: a.name, kind: a.kind, sizeKb: a.sizeKb, ref: a.ref })),
  };
  thread.messages = [...thread.messages, message];
  thread.lastPreview = input.body.trim();
  thread.lastAt = now;
  thread.unread = 0;
  thread.messages.forEach((m) => { m.read = true; });
  dashboard.threads = dashboard.threads.map((t) => (t.id === thread.id ? thread : t));
  recount();
  log(
    "Message sent",
    `${thread.title} · ${input.channel.toUpperCase()}${input.attachmentIds.length ? ` · ${input.attachmentIds.length} attachment(s)` : ""}`,
    message.id,
    "blue",
  );
  return structuredClone(message);
}

export async function markThreadRead(input: { threadId: string }): Promise<CommsThread> {
  await latency(400);
  const thread = dashboard.threads.find((t) => t.id === input.threadId);
  if (!thread) throw new Error("Thread was not found.");
  if (thread.unread === 0) throw new Error("This thread has no unread messages.");
  const updated: CommsThread = { ...thread, unread: 0, messages: thread.messages.map((m) => ({ ...m, read: true })) };
  dashboard.threads = dashboard.threads.map((t) => (t.id === thread.id ? updated : t));
  recount();
  log("Thread marked read", `${thread.title} · ${thread.unread} message(s) cleared`, thread.id, "green");
  return structuredClone(updated);
}

export async function ackBroadcast(input: AckBroadcastInput): Promise<{ id: string; title: string; acknowledged: boolean }> {
  await latency(380);
  const broadcast = dashboard.broadcasts.find((b) => b.id === input.broadcastId);
  if (!broadcast) throw new Error("Broadcast was not found.");
  if (broadcast.acknowledged) throw new Error("This broadcast is already acknowledged.");
  const updated = { id: broadcast.id, title: broadcast.title, acknowledged: true };
  dashboard.broadcasts = dashboard.broadcasts.map((b) => (b.id === broadcast.id ? { ...b, acknowledged: true } : b));
  log("Broadcast acknowledged", broadcast.title, broadcast.id, "green");
  return updated;
}

export async function setThreadArchived(input: { threadId: string; archived: boolean }): Promise<CommsThread> {
  await latency(460);
  const thread = dashboard.threads.find((t) => t.id === input.threadId);
  if (!thread) throw new Error("Thread was not found.");
  if (thread.escalated && input.archived) throw new Error("Escalated threads cannot be archived until resolved.");
  const updated: CommsThread = { ...thread, archived: input.archived };
  dashboard.threads = dashboard.threads.map((t) => (t.id === thread.id ? updated : t));
  recount();
  log(input.archived ? "Thread archived" : "Thread unarchived", thread.title, thread.id, "gold");
  return structuredClone(updated);
}

export async function escalateThread(input: { threadId: string; reason: string }): Promise<CommsThread> {
  await latency(560);
  if (input.reason.trim().length < 6) throw new Error("Give a short reason to escalate.");
  const thread = dashboard.threads.find((t) => t.id === input.threadId);
  if (!thread) throw new Error("Thread was not found.");
  if (thread.escalated) throw new Error("This thread is already escalated.");
  const updated: CommsThread = { ...thread, escalated: true };
  dashboard.threads = dashboard.threads.map((t) => (t.id === thread.id ? updated : t));
  log("Thread escalated", `${thread.title} · ${input.reason.trim()}`, thread.id, "crimson");
  return structuredClone(updated);
}

export async function updateChannelPreference(input: {
  id: string;
  primary: CommsChannel;
  fallback: CommsChannel;
  quietHours: boolean;
}): Promise<{ id: string; topic: string }> {
  await latency(540);
  const pref = dashboard.preferences.find((p) => p.id === input.id);
  if (!pref) throw new Error("Preference was not found.");
  if (input.primary === input.fallback) throw new Error("Choose a different fallback channel.");
  dashboard.preferences = dashboard.preferences.map((p) =>
    p.id === input.id ? { ...p, primary: input.primary, fallback: input.fallback, quietHours: input.quietHours } : p,
  );
  log("Preference updated", `${pref.topic} · ${input.primary.toUpperCase()} → ${input.fallback.toUpperCase()}`, pref.id, "gold");
  return { id: pref.id, topic: pref.topic };
}

export async function testChannelDelivery(input: { channel: CommsChannel; topic: string }): Promise<{ ok: boolean; note: string }> {
  await latency(500);
  log("Delivery test (SIMULATED)", `${input.topic} · ${input.channel.toUpperCase()}`, `TEST-${input.channel.toUpperCase()}`, "blue");
  return {
    ok: true,
    note: `SIMULATED ${input.channel.toUpperCase()} delivery for ${input.topic}. No message left this preview.`,
  };
}

export async function exportCommsAudit(): Promise<{ fileName: string; content: string }> {
  await latency(520);
  const header = ["Event", "Time EAT", "Actor", "Action", "Detail", "Reference"].join(",");
  const rows = dashboard.audit.map((e) => [e.id, e.at, e.actor, e.action, e.detail, e.ref].map((c) => `"${c.replace(/"/g, '""')}"`).join(","));
  log("Audit exported (CSV)", `${rows.length} events`, "AUDIT-CM", "blue");
  return { fileName: "workmo-finance-comms-audit.csv", content: [header, ...rows].join("\r\n") };
}
