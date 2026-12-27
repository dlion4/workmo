import { sql } from "drizzle-orm";
import { db } from "@/job-dashboard/db";
import { settingsAudit, settingsChannels, settingsConsent, settingsPreferences } from "@/job-dashboard/db/schema";
import {
  appearanceOptions,
  auditTrail,
  channelRows,
  consentLog,
  dangerActions,
  integrations,
  loginAlerts,
  notificationPrefs,
  preferenceDefaults,
  privacyFacts,
  recoveryCodes,
  sessions,
} from "@/job-dashboard/data/settings";
import type { AuditEntry, ChannelKey, ChannelRow, ConsentRecord, Session } from "@/job-dashboard/data/settings";
import { formatEat } from "@/job-dashboard/services/employers";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function ensureSeed(): Promise<void> {
  const [channelCount] = await db.select({ count: sql<number>`count(*)::int` }).from(settingsChannels);
  if ((channelCount?.count ?? 0) === 0) {
    await db
      .insert(settingsChannels)
      .values(
        channelRows.map((row) => ({
          id: row.id,
          class: row.class,
          label: row.label,
          detail: row.detail,
          channels: row.channels as Record<string, boolean>,
          locked: Boolean(row.locked),
          costNote: row.costNote,
        })),
      )
      .onConflictDoNothing();
  }

  const [consentCount] = await db.select({ count: sql<number>`count(*)::int` }).from(settingsConsent);
  if ((consentCount?.count ?? 0) === 0) {
    await db
      .insert(settingsConsent)
      .values(
        consentLog.map((record) => ({
          id: record.id,
          purpose: record.purpose,
          basis: record.basis,
          granted: record.granted,
          status: record.status,
          scope: record.scope,
        })),
      )
      .onConflictDoNothing();
  }

  const [auditCount] = await db.select({ count: sql<number>`count(*)::int` }).from(settingsAudit);
  if ((auditCount?.count ?? 0) === 0) {
    await db
      .insert(settingsAudit)
      .values(auditTrail.map((entry) => ({ id: entry.id, at: entry.at, actor: entry.actor, action: entry.action, detail: entry.detail })))
      .onConflictDoNothing();
  }
}

/** Read the channel preference matrix. */
export async function listChannels(): Promise<{ rows: ChannelRow[]; source: "database" | "mock" }> {
  await wait(320);
  try {
    await ensureSeed();
    const rows = await db.select().from(settingsChannels).orderBy(sql`${settingsChannels.id} asc`);
    if (rows.length === 0) throw new Error("empty channels");
    return {
      rows: rows.map((row) => ({
        id: row.id,
        class: row.class as ChannelRow["class"],
        label: row.label,
        detail: row.detail,
        channels: row.channels as Record<ChannelKey, boolean>,
        locked: row.locked,
        costNote: row.costNote,
      })),
      source: "database",
    };
  } catch {
    return { rows: channelRows, source: "mock" };
  }
}

/** Read sessions, consent log, integrations, appearance options and audit. */
export async function getSettingsBundle() {
  await wait(380);
  let consent: ConsentRecord[] = consentLog;
  try {
    await ensureSeed();
    const rows = await db.select().from(settingsConsent).orderBy(sql`${settingsConsent.createdAt} asc`);
    if (rows.length > 0) {
      consent = rows.map((row) => ({
        id: row.id,
        purpose: row.purpose,
        basis: row.basis,
        granted: row.granted,
        status: row.status as ConsentRecord["status"],
        scope: row.scope,
      }));
    }
  } catch {
    consent = consentLog;
  }

  return {
    preferences: preferenceDefaults,
    notifications: notificationPrefs,
    sessions,
    recoveryCodes,
    loginAlerts,
    consent,
    integrations,
    appearance: appearanceOptions,
    dangerActions,
    privacyFacts,
    audit: auditTrail,
  };
}

/** Persist one preference key/value. */
export async function savePreference(key: string, value: unknown): Promise<{ key: string; updatedAt: string }> {
  await wait(320);
  const updatedAt = formatEat(new Date());
  try {
    await ensureSeed();
    await db
      .insert(settingsPreferences)
      .values({ id: `pref-${key}`, key, value })
      .onConflictDoUpdate({ target: settingsPreferences.id, set: { value, updatedAt: new Date() } });
  } catch {
    // the preference is still reflected in the session
  }
  return { key, updatedAt };
}

/** Save the channel matrix for one row. */
export async function saveChannels(id: string, channels: Record<ChannelKey, boolean>): Promise<{ id: string; updatedAt: string }> {
  await wait(380);
  const updatedAt = formatEat(new Date());
  try {
    await db.update(settingsChannels).set({ channels: channels as Record<string, boolean> }).where(sql`${settingsChannels.id} = ${id}`);
  } catch {
    // reflected in-session
  }
  return { id, updatedAt };
}

/** Withdraw or grant a consent purpose. */
export async function setConsent(id: string, status: ConsentRecord["status"]): Promise<{ id: string; status: string; at: string }> {
  await wait(340);
  const at = formatEat(new Date());
  try {
    await db.update(settingsConsent).set({ status }).where(sql`${settingsConsent.id} = ${id}`);
  } catch {
    // reflected in-session
  }
  return { id, status, at };
}

/** Append an audit entry for a settings action. */
export async function logSettingsAudit(action: string, detail: string): Promise<AuditEntry> {
  const at = formatEat(new Date());
  const entry: AuditEntry = { id: `au-${Date.now()}`, at, actor: "Oscar Kipkania", action, detail };
  try {
    await ensureSeed();
    await db.insert(settingsAudit).values({ id: entry.id, at, actor: entry.actor, action, detail }).onConflictDoNothing();
  } catch {
    // audit entry is still returned
  }
  return entry;
}

/** Revoke a single session or all sessions (SIMULATED). */
export async function revokeSessions(ids: string[]): Promise<{ revoked: number; at: string }> {
  await wait(460);
  return { revoked: ids.length, at: formatEat(new Date()) };
}

/** Request a data export (ZIP stub). */
export async function requestDataExport(scope: string[]): Promise<{ ref: string; readyAt: string; simulated: true; scope: string[] }> {
  await wait(640);
  return {
    ref: `WM-DSR-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 899)}`,
    readyAt: formatEat(new Date(Date.now() + 24 * 3600_000)),
    simulated: true,
    scope,
  };
}

/** Request an account freeze or closure (multi-step, OTP + typed + admin). */
export async function requestDangerAction(
  action: "freeze" | "close" | "marketing-withdrawal",
  reason: string,
): Promise<{ ref: string; action: string; status: string; coolingOffDays: number }> {
  await wait(700);
  return {
    ref: `WM-${action === "close" ? "CLS" : action === "freeze" ? "FRZ" : "CNS"}-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 899)}`,
    action,
    status: action === "freeze" ? "pending-admin" : action === "close" ? "cooling-off" : "applied",
    coolingOffDays: action === "close" ? 7 : action === "freeze" ? 1 : 0,
  };
}

export type { Session };
