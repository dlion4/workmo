import { sql } from "drizzle-orm";
import { db } from "@/job-dashboard/db";
import { sosCheckIns, sosFundEntries, sosIncidents } from "@/job-dashboard/db/schema";
import { activeIncident, checkInHistory, fundEntries, incidentHistory } from "@/job-dashboard/data/sos";
import type { CheckIn, FundEntry, SosCategory, SosIncident, SosIncidentStatus } from "@/job-dashboard/data/sos";
import { formatEat } from "@/job-dashboard/services/employers";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function ensureSeed(): Promise<void> {
  const [incidentRow] = await db.select({ count: sql<number>`count(*)::int` }).from(sosIncidents);
  if ((incidentRow?.count ?? 0) === 0) {
    const all = [activeIncident, ...incidentHistory];
    await db
      .insert(sosIncidents)
      .values(
        all.map((incident) => ({
          id: incident.id,
          ref: incident.ref,
          category: incident.category,
          categoryLabel: incident.categoryLabel,
          severity: incident.severity,
          status: incident.status,
          country: incident.country,
          city: incident.city,
          worker: incident.worker,
          agent: incident.agent,
          agentDesk: incident.agentDesk,
          familyNotified: incident.familyNotified,
          consulateNotified: incident.consulateNotified,
          payload: incident,
        })),
      )
      .onConflictDoNothing();
  }

  const [checkRow] = await db.select({ count: sql<number>`count(*)::int` }).from(sosCheckIns);
  if ((checkRow?.count ?? 0) === 0) {
    await db
      .insert(sosCheckIns)
      .values(checkInHistory.map((checkIn) => ({ id: checkIn.id, at: checkIn.at, place: checkIn.place, method: checkIn.method, status: checkIn.status, note: checkIn.note })))
      .onConflictDoNothing();
  }

  const [fundRow] = await db.select({ count: sql<number>`count(*)::int` }).from(sosFundEntries);
  if ((fundRow?.count ?? 0) === 0) {
    await db
      .insert(sosFundEntries)
      .values(fundEntries.map((entry) => ({ id: entry.id, at: entry.at, amount: entry.amount, method: entry.method, type: entry.type, balanceAfter: entry.balanceAfter })))
      .onConflictDoNothing();
  }
}

/** Read the SOS register: active incident + resolved history. */
export async function listSosIncidents(): Promise<{ active: SosIncident | null; history: SosIncident[]; source: "database" | "mock" }> {
  await wait(360);
  try {
    await ensureSeed();
    const rows = await db.select({ payload: sosIncidents.payload }).from(sosIncidents).orderBy(sql`${sosIncidents.startedAt} desc`);
    if (rows.length === 0) throw new Error("empty incidents");
    const all = rows.map((row) => row.payload);
    const active = all.find((incident) => incident.status !== "resolved") ?? null;
    return { active, history: all.filter((incident) => incident.id !== active?.id), source: "database" };
  } catch {
    return { active: activeIncident, history: incidentHistory, source: "mock" };
  }
}

/** Read safety check-ins (confirmed / missed / late). */
export async function listCheckIns(): Promise<{ checkIns: CheckIn[]; source: "database" | "mock" }> {
  await wait(320);
  try {
    await ensureSeed();
    const rows = await db.select().from(sosCheckIns).orderBy(sql`${sosCheckIns.createdAt} desc`);
    if (rows.length === 0) throw new Error("empty check-ins");
    return {
      checkIns: rows.map((row) => ({ id: row.id, at: row.at, place: row.place, method: row.method as CheckIn["method"], status: row.status as CheckIn["status"], note: row.note })),
      source: "database",
    };
  } catch {
    return { checkIns: checkInHistory, source: "mock" };
  }
}

/** Read the SOS fund ledger. */
export async function listFundEntries(): Promise<{ entries: FundEntry[]; source: "database" | "mock" }> {
  await wait(340);
  try {
    await ensureSeed();
    const rows = await db.select().from(sosFundEntries).orderBy(sql`${sosFundEntries.createdAt} desc`);
    if (rows.length === 0) throw new Error("empty fund");
    return {
      entries: rows.map((row) => ({
        id: row.id,
        at: row.at,
        amount: row.amount,
        method: row.method,
        type: row.type as FundEntry["type"],
        balanceAfter: row.balanceAfter,
      })),
      source: "database",
    };
  } catch {
    return { entries: fundEntries, source: "mock" };
  }
}

export type TriggerSosInput = {
  category: SosCategory;
  categoryLabel: string;
  place: string;
  country: string;
  safeToCall: boolean;
  details: string;
};

/** Trigger an SOS incident → fanout to ops, agent, family and consulate. */
export async function triggerSos(input: TriggerSosInput): Promise<{
  ref: string;
  status: SosIncidentStatus;
  severity: string;
  agent: string;
  agentDesk: string;
  triggeredAt: string;
  fanout: { target: string; channel: string; simulated: boolean }[];
}> {
  await wait(720);
  const serial = Math.floor(100 + Math.random() * 899);
  const ref = `WM-SOS-${new Date().getFullYear()}-${serial}`;
  const severity = input.category === "medical" ? "medium" : input.category === "war" || input.category === "violence" || input.category === "death" ? "critical" : "high";
  const agent = input.country === "Kenya" ? "Grace Wambui" : input.country === "Japan" ? "Zainab Noor" : input.country === "Canada" ? "Kevin Omondi" : input.country === "Germany" ? "Dennis Kiplagat" : "Ali Mwangi";
  const agentDesk = input.country === "Kenya" ? "Nairobi desk" : input.country === "Japan" ? "Japan desk" : input.country === "Canada" ? "Canada desk" : input.country === "Germany" ? "Europe desk" : "Gulf ops";
  const triggeredAt = formatEat(new Date());

  const fanout = [
    { target: "WORKMO SOS operations", channel: "In-app + dashboard", simulated: true },
    { target: `Assigned agent — ${agent}`, channel: "WhatsApp + call", simulated: true },
    { target: "Emergency contact (next of kin)", channel: "SMS", simulated: true },
    ...(input.country !== "Kenya"
      ? [{ target: `Consulate — ${input.country}`, channel: "Duty officer", simulated: true }]
      : []),
  ];

  try {
    await ensureSeed();
    const incident: SosIncident = {
      id: `sos-live-${serial}`,
      ref,
      category: input.category,
      categoryLabel: input.categoryLabel || input.category,
      severity: severity as SosIncident["severity"],
      status: "triggered",
      country: input.country,
      city: input.place,
      worker: "Oscar Kipkania",
      agent,
      agentDesk,
      started: triggeredAt,
      resolvedAt: null,
      outcome: "Live — awaiting acknowledgement",
      familyNotified: input.safeToCall,
      consulateNotified: input.country !== "Kenya",
      eta: "60 min",
      fundClaimKes: 0,
      summary: input.details,
    };
    await db
      .insert(sosIncidents)
      .values({
        id: incident.id,
        ref: incident.ref,
        category: incident.category,
        categoryLabel: incident.categoryLabel,
        severity: incident.severity,
        status: incident.status,
        country: incident.country,
        city: incident.city,
        worker: incident.worker,
        agent: incident.agent,
        agentDesk: incident.agentDesk,
        familyNotified: incident.familyNotified,
        consulateNotified: incident.consulateNotified,
        payload: incident,
      })
      .onConflictDoNothing();
  } catch {
    // the live incident is still returned and shown in-session
  }

  return { ref, status: "triggered", severity, agent, agentDesk, triggeredAt, fanout };
}
