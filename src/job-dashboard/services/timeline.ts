import { sql } from "drizzle-orm";
import { db } from "@/job-dashboard/db";
import { timelineEvents, timelinePending, timelineUpcoming } from "@/job-dashboard/db/schema";
import {
  applicationHistories,
  documentEvents,
  financeEvents,
  pendingItems,
  timelineEvents as mockEvents,
  upcomingDates,
} from "@/job-dashboard/data/timeline";
import type {
  ApplicationHistory,
  DocumentEvent,
  FinanceEvent,
  PendingItem,
  TimelineEvent,
  UpcomingDate,
} from "@/job-dashboard/data/timeline";
import { formatEat } from "@/job-dashboard/services/employers";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function ensureSeed(): Promise<void> {
  const [eventRow] = await db.select({ count: sql<number>`count(*)::int` }).from(timelineEvents);
  if ((eventRow?.count ?? 0) === 0) {
    await db
      .insert(timelineEvents)
      .values(mockEvents.map((event) => ({
        id: event.id,
        at: event.at,
        type: event.type,
        title: event.title,
        detail: event.detail,
        actor: event.actor,
        applicationRef: event.applicationRef ?? null,
        href: event.href,
        hrefLabel: event.hrefLabel,
      })))
      .onConflictDoNothing();
  }

  const [pendingRow] = await db.select({ count: sql<number>`count(*)::int` }).from(timelinePending);
  if ((pendingRow?.count ?? 0) === 0) {
    await db
      .insert(timelinePending)
      .values(pendingItems.map((item) => ({
        id: item.id,
        activity: item.activity,
        type: item.type,
        due: item.due,
        dueSort: item.dueSort,
        status: item.status,
        href: item.href,
        ctaLabel: item.ctaLabel,
        note: item.note,
      })))
      .onConflictDoNothing();
  }

  const [upcomingRow] = await db.select({ count: sql<number>`count(*)::int` }).from(timelineUpcoming);
  if ((upcomingRow?.count ?? 0) === 0) {
    await db
      .insert(timelineUpcoming)
      .values(upcomingDates.map((date) => ({
        id: date.id,
        title: date.title,
        category: date.category,
        date: date.date,
        daysAway: date.daysAway,
        href: date.href,
        note: date.note,
      })))
      .onConflictDoNothing();
  }
}

/** Read the full timeline event feed. */
export async function listTimeline(): Promise<{ events: TimelineEvent[]; source: "database" | "mock"; syncedAt: string }> {
  await wait(380);
  try {
    await ensureSeed();
    const rows = await db.select().from(timelineEvents).orderBy(sql`${timelineEvents.createdAt} desc`);
    if (rows.length === 0) throw new Error("empty timeline");
    return {
      events: rows.map((row) => ({
        id: row.id,
        at: row.at,
        type: row.type as TimelineEvent["type"],
        title: row.title,
        detail: row.detail,
        actor: row.actor as TimelineEvent["actor"],
        applicationRef: row.applicationRef ?? undefined,
        href: row.href,
        hrefLabel: row.hrefLabel,
      })),
      source: "database",
      syncedAt: formatEat(new Date()),
    };
  } catch {
    return { events: mockEvents, source: "mock", syncedAt: formatEat(new Date()) };
  }
}

/** Read pending activities with due dates (sorted by due date). */
export async function listPending(): Promise<{ items: PendingItem[]; source: "database" | "mock" }> {
  await wait(340);
  try {
    await ensureSeed();
    const rows = await db.select().from(timelinePending).orderBy(sql`${timelinePending.dueSort} asc`);
    if (rows.length === 0) throw new Error("empty pending");
    return {
      items: rows.map((row) => ({
        id: row.id,
        activity: row.activity,
        type: row.type as PendingItem["type"],
        due: row.due,
        dueSort: row.dueSort,
        status: (row.doneAt ? "scheduled" : row.status) as PendingItem["status"],
        href: row.href,
        ctaLabel: row.ctaLabel,
        note: row.doneAt ? `Completed ${row.doneAt}` : row.note,
      })),
      source: "database",
    };
  } catch {
    return { items: pendingItems, source: "mock" };
  }
}

/** Read upcoming future-dated items for the calendar strip. */
export async function listUpcoming(): Promise<{ dates: UpcomingDate[]; source: "database" | "mock" }> {
  await wait(300);
  try {
    await ensureSeed();
    const rows = await db.select().from(timelineUpcoming).orderBy(sql`${timelineUpcoming.daysAway} asc`);
    if (rows.length === 0) throw new Error("empty upcoming");
    return {
      dates: rows.map((row) => ({
        id: row.id,
        title: row.title,
        category: row.category as UpcomingDate["category"],
        date: row.date,
        daysAway: row.daysAway,
        href: row.href,
        note: row.note,
      })),
      source: "database",
    };
  } catch {
    return { dates: upcomingDates, source: "mock" };
  }
}

/** Add a private note to the timeline (append-only). */
export async function createTimelineNote(input: {
  title: string;
  detail: string;
  type: TimelineEvent["type"];
  href: string;
}): Promise<TimelineEvent> {
  await wait(420);
  const event: TimelineEvent = {
    id: `tl-note-${Date.now()}`,
    at: formatEat(new Date()),
    type: input.type,
    title: input.title,
    detail: input.detail,
    actor: "Worker",
    href: input.href,
    hrefLabel: "Open source page",
  };

  try {
    await db
      .insert(timelineEvents)
      .values({
        id: event.id,
        at: event.at,
        type: event.type,
        title: event.title,
        detail: event.detail,
        actor: event.actor,
        applicationRef: null,
        href: event.href,
        hrefLabel: event.hrefLabel,
      })
      .onConflictDoNothing();
  } catch {
    // the note is still returned and shown in-session
  }

  return event;
}

/** Mark a pending activity complete → appends a timeline entry. */
export async function completePendingItem(id: string, note: string): Promise<{ doneAt: string; event: TimelineEvent }> {
  await wait(520);
  const doneAt = formatEat(new Date());
  try {
    await db.update(timelinePending).set({ doneAt }).where(sql`${timelinePending.id} = ${id}`);
  } catch {
    // completion is still recorded in-session
  }

  const event: TimelineEvent = {
    id: `tl-done-${Date.now()}`,
    at: doneAt,
    type: "application",
    title: `Activity completed — ${note || "pending task"}`,
    detail: "Marked complete from the timeline pending list.",
    actor: "Worker",
    href: "/app/timeline",
    hrefLabel: "Open timeline",
  };

  try {
    await db
      .insert(timelineEvents)
      .values({
        id: event.id,
        at: event.at,
        type: event.type,
        title: event.title,
        detail: event.detail,
        actor: event.actor,
        applicationRef: null,
        href: event.href,
        hrefLabel: event.hrefLabel,
      })
      .onConflictDoNothing();
  } catch {
    // optional — the completion still reflects in the session
  }

  return { doneAt, event };
}

/** Request a timeline export (CSV / PDF) — simulated in this build. */
export async function requestTimelineExport(input: {
  format: string;
  range: string;
  types: string[];
}): Promise<{ ref: string; format: string; range: string; readyAt: string; rows: number }> {
  await wait(680);
  return {
    ref: `WM-EXP-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 899)}`,
    format: input.format,
    range: input.range,
    readyAt: formatEat(new Date()),
    rows: mockEvents.length + pendingItems.length + upcomingDates.length,
  };
}

/** Read application state histories (state-machine trails). */
export async function listApplicationHistories(): Promise<{ applications: ApplicationHistory[]; source: "database" | "mock" }> {
  await wait(360);
  return { applications: applicationHistories, source: "mock" };
}

/** Read finance events for the mini feed (F-2 mirror). */
export async function listFinanceEvents(): Promise<{ events: FinanceEvent[]; source: "database" | "mock" }> {
  await wait(320);
  return { events: financeEvents, source: "mock" };
}

/** Read document events for the mini feed (J-7 mirror). */
export async function listDocumentEvents(): Promise<{ events: DocumentEvent[]; source: "database" | "mock" }> {
  await wait(320);
  return { events: documentEvents, source: "mock" };
}
