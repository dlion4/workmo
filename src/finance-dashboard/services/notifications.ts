import { initialNotifDashboard } from "@/finance-dashboard/data/notifications";
import type {
  AlertRule,
  DigestSettings,
  FinanceNotification,
  NotifChannel,
  NotifDashboardData,
  NotifEventKey,
  NotifTestResult,
  QuietHoursSettings,
} from "@/finance-dashboard/types/finance";

const dashboard: NotifDashboardData = structuredClone(initialNotifDashboard);
let auditCounter = 3210;

const latency = (ms = 460) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));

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

function log(action: string, detail: string, ref: string, tone: "blue" | "gold" | "green" | "red" = "blue") {
  dashboard.audit = [
    { id: `AUD-NT-${String(auditCounter++).padStart(4, "0")}`, at: stamp(), actor: "Oscar Kipkania", action, detail, ref, tone },
    ...dashboard.audit,
  ].slice(0, 40);
}

const TODAY = "2026-12-11";
const WEEK_START = "2026-12-05";

function recount() {
  const live = dashboard.notifications.filter((n) => !n.archived);
  dashboard.summary = {
    unread: live.filter((n) => !n.read && !n.muted).length,
    today: live.filter((n) => n.at.startsWith(TODAY)).length,
    week: live.filter((n) => n.at.slice(0, 10) >= WEEK_START).length,
    muted: dashboard.notifications.filter((n) => n.muted).length,
    archived: dashboard.notifications.filter((n) => n.archived).length,
    updatedAt: stamp(),
  };
}

export async function getNotificationsDashboard(): Promise<NotifDashboardData> {
  await latency(520);
  return structuredClone(dashboard);
}

export async function markNotification(input: { id: string; read: boolean }): Promise<FinanceNotification> {
  await latency(360);
  const item = dashboard.notifications.find((n) => n.id === input.id);
  if (!item) throw new Error("Notification was not found.");
  const updated = { ...item, read: input.read };
  dashboard.notifications = dashboard.notifications.map((n) => (n.id === item.id ? updated : n));
  recount();
  log(input.read ? "Notification read" : "Notification marked unread", item.title, item.id, "blue");
  return structuredClone(updated);
}

export async function muteNotification(input: { id: string; muted: boolean }): Promise<FinanceNotification> {
  await latency(380);
  const item = dashboard.notifications.find((n) => n.id === input.id);
  if (!item) throw new Error("Notification was not found.");
  const updated = { ...item, muted: input.muted, read: input.muted ? true : item.read };
  dashboard.notifications = dashboard.notifications.map((n) => (n.id === item.id ? updated : n));
  recount();
  log(input.muted ? "Notification muted" : "Notification unmuted", item.title, item.id, "gold");
  return structuredClone(updated);
}

export async function deleteNotification(input: { id: string }): Promise<{ id: string; title: string }> {
  await latency(400);
  const item = dashboard.notifications.find((n) => n.id === input.id);
  if (!item) throw new Error("Notification was not found.");
  dashboard.notifications = dashboard.notifications.filter((n) => n.id !== item.id);
  recount();
  log("Notification deleted", item.title, item.id, "red");
  return { id: item.id, title: item.title };
}

export async function archiveNotification(input: { id: string; archived: boolean }): Promise<FinanceNotification> {
  await latency(400);
  const item = dashboard.notifications.find((n) => n.id === input.id);
  if (!item) throw new Error("Notification was not found.");
  const updated = { ...item, archived: input.archived, read: true };
  dashboard.notifications = dashboard.notifications.map((n) => (n.id === item.id ? updated : n));
  recount();
  log(input.archived ? "Notification archived" : "Notification restored", item.title, item.id, "gold");
  return structuredClone(updated);
}

export async function bulkNotifications(input: { ids: string[]; action: "read" | "unread" | "archive" | "delete" }): Promise<{ count: number; action: string }> {
  await latency(560);
  if (!input.ids.length) throw new Error("Select at least one notification.");
  const ids = new Set(input.ids);
  if (input.action === "delete") {
    dashboard.notifications = dashboard.notifications.filter((n) => !ids.has(n.id));
  } else {
    dashboard.notifications = dashboard.notifications.map((n) => {
      if (!ids.has(n.id)) return n;
      if (input.action === "read") return { ...n, read: true };
      if (input.action === "unread") return { ...n, read: false };
      return { ...n, archived: true, read: true };
    });
  }
  recount();
  log(`Bulk ${input.action}`, `${input.ids.length} notification(s)`, "BULK", input.action === "delete" ? "red" : "gold");
  return { count: input.ids.length, action: input.action };
}

export async function toggleMatrixCell(input: { eventKey: NotifEventKey; channel: NotifChannel }): Promise<{ eventKey: NotifEventKey; channel: NotifChannel; enabled: boolean }> {
  await latency(340);
  const row = dashboard.matrix.find((m) => m.eventKey === input.eventKey);
  if (!row) throw new Error("Event was not found.");
  if (row.lockedChannels.includes(input.channel)) {
    throw new Error("SOS and safety alerts must keep this channel on.");
  }
  const enabled = !row.enabled[input.channel];
  dashboard.matrix = dashboard.matrix.map((m) =>
    m.eventKey === input.eventKey ? { ...m, enabled: { ...m.enabled, [input.channel]: enabled } } : m,
  );
  log("Channel preference changed", `${row.label} · ${input.channel} ${enabled ? "on" : "off"}`, `MATRIX-${input.eventKey}`, "gold");
  return { eventKey: input.eventKey, channel: input.channel, enabled };
}

export async function saveAlertRule(input: AlertRule): Promise<AlertRule> {
  await latency(520);
  if (input.kind === "balance-below" && input.thresholdKes < 500) throw new Error("Minimum balance threshold is KES 500.");
  if (input.kind === "large-debit" && (input.thresholdKes < 1_000 || input.thresholdKes > 200_000)) {
    throw new Error("Large-debit threshold must be between KES 1,000 and KES 200,000.");
  }
  if (!input.channels.length) throw new Error("Pick at least one channel.");
  dashboard.alerts = dashboard.alerts.map((a) => (a.id === input.id ? { ...input } : a));
  log(input.active ? "Alert rule updated" : "Alert rule paused", `${input.label} · KES ${input.thresholdKes.toLocaleString("en-KE")}`, input.id, "gold");
  return structuredClone(input);
}

export async function saveDigest(input: DigestSettings): Promise<DigestSettings> {
  await latency(520);
  if (input.frequency !== "off" && !input.channels.length) throw new Error("Pick at least one digest channel.");
  if (input.frequency !== "off" && !input.includeSections.length) throw new Error("Pick at least one digest section.");
  dashboard.digest = { ...input, channels: [...input.channels], includeSections: [...input.includeSections] };
  log(input.frequency === "off" ? "Digest disabled" : "Digest updated", `${input.frequency} · ${input.time} EAT`, "DIGEST", "green");
  return structuredClone(dashboard.digest);
}

export async function saveQuietHours(input: QuietHoursSettings): Promise<QuietHoursSettings> {
  await latency(520);
  if (input.start === input.end) throw new Error("Quiet hours start and end must differ.");
  if (input.smsPerDayCap < 0 || input.smsPerDayCap > 30) throw new Error("SMS daily cap must be between 0 and 30.");
  dashboard.quietHours = { ...input };
  log("Quiet hours updated", `${input.start}–${input.end} · SMS cap ${input.smsPerDayCap}/day`, "QUIET", "blue");
  return structuredClone(dashboard.quietHours);
}

export async function sendTestNotification(input: { channel: NotifChannel }): Promise<NotifTestResult> {
  await latency(700);
  const note =
    input.channel === "email"
      ? "Resend sandbox returned a soft bounce. Retry once more later (SIMULATED)."
      : `${input.channel.toUpperCase()} test accepted (SIMULATED). No message left this preview.`;
  const result: NotifTestResult = { channel: input.channel, ok: input.channel !== "email", note, at: stamp() };
  dashboard.tests = [result, ...dashboard.tests.filter((t) => t.channel !== input.channel)].slice(0, 6);
  if (input.channel === "sms") {
    dashboard.quietHours = { ...dashboard.quietHours, smsSentToday: dashboard.quietHours.smsSentToday + 1 };
  }
  log("Test notification sent", `${input.channel.toUpperCase()} · ${result.ok ? "accepted" : "failed"}`, `TEST-${input.channel}`, result.ok ? "green" : "red");
  return result;
}
