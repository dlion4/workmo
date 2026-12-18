import { eq, sql } from "drizzle-orm";
import { db } from "@/job-dashboard/db";
import { financeJournalNotes, financeReconciliationExceptions } from "@/job-dashboard/db/schema";
import {
  availableTags,
  byTypeTotals,
  channelStats,
  financeRecords,
  journalNotesSeed,
  monthlyFlow,
  reconciliationChannels,
  reconciliationExceptions,
} from "@/job-dashboard/data/finance-records";
import type { FinanceRecord, JournalNote, ReconciliationException, ReconciliationChannel } from "@/job-dashboard/data/finance-records";
import { formatEat } from "@/job-dashboard/services/employers";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function ensureSeed(): Promise<void> {
  const [noteCount] = await db.select({ count: sql<number>`count(*)::int` }).from(financeJournalNotes);
  if ((noteCount?.count ?? 0) === 0) {
    await db
      .insert(financeJournalNotes)
      .values(journalNotesSeed.map((note) => ({ id: note.id, txRef: note.txRef, body: note.body, tags: note.tags, at: note.at })))
      .onConflictDoNothing();
  }

  const [exceptionCount] = await db.select({ count: sql<number>`count(*)::int` }).from(financeReconciliationExceptions);
  if ((exceptionCount?.count ?? 0) === 0) {
    await db
      .insert(financeReconciliationExceptions)
      .values(
        reconciliationExceptions.map((item) => ({
          id: item.id,
          txRef: item.txRef,
          kind: item.kind,
          amountKes: item.amountKes,
          status: item.status,
          detected: item.detected,
          resolution: item.resolution ?? null,
          payload: item,
        })),
      )
      .onConflictDoNothing();
  }
}

export type RecordsBundle = {
  records: FinanceRecord[];
  monthlyFlow: typeof monthlyFlow;
  byTypeTotals: typeof byTypeTotals;
  channelStats: typeof channelStats;
  reconciliationChannels: ReconciliationChannel[];
  exceptions: ReconciliationException[];
  notes: JournalNote[];
  tags: string[];
  walletBalanceKes: number;
  source: "database" | "mock";
};

/** Read the full F-2 system-of-record bundle: transactions, charts, reconciliation and journal notes. */
export async function getRecordsBundle(): Promise<RecordsBundle> {
  await wait(430);
  try {
    await ensureSeed();
    const [noteRows, exceptionRows] = await Promise.all([
      db.select().from(financeJournalNotes).orderBy(sql`${financeJournalNotes.createdAt} desc`),
      db.select({ payload: financeReconciliationExceptions.payload }).from(financeReconciliationExceptions).orderBy(sql`${financeReconciliationExceptions.createdAt} desc`),
    ]);
    if (noteRows.length === 0 && exceptionRows.length === 0) throw new Error("records seed incomplete");
    return {
      records: financeRecords,
      monthlyFlow,
      byTypeTotals,
      channelStats,
      reconciliationChannels,
      exceptions: exceptionRows.length ? exceptionRows.map((row) => row.payload) : reconciliationExceptions,
      notes: noteRows.length
        ? noteRows.map((row) => ({ id: row.id, txRef: row.txRef, body: row.body, tags: row.tags as string[], at: row.at }))
        : journalNotesSeed,
      tags: availableTags,
      walletBalanceKes: 18450,
      source: "database",
    };
  } catch {
    return {
      records: financeRecords,
      monthlyFlow,
      byTypeTotals,
      channelStats,
      reconciliationChannels,
      exceptions: reconciliationExceptions,
      notes: journalNotesSeed,
      tags: availableTags,
      walletBalanceKes: 18450,
      source: "mock",
    };
  }
}

/** Add a journal note to a transaction (append-only). */
export async function addJournalNote(input: { txRef: string; body: string; tags: string[] }): Promise<{ note: JournalNote }> {
  await wait(460);
  const note: JournalNote = {
    id: `jn-${Date.now()}`,
    txRef: input.txRef,
    body: input.body,
    tags: input.tags,
    at: formatEat(new Date()),
  };
  try {
    await ensureSeed();
    await db.insert(financeJournalNotes).values({ id: note.id, txRef: note.txRef, body: note.body, tags: note.tags, at: note.at }).onConflictDoNothing();
  } catch {
    // note still returns to the session
  }
  return { note };
}

/** Remove a journal note the worker wrote. */
export async function deleteJournalNote(id: string): Promise<{ id: string }> {
  await wait(320);
  try {
    await db.delete(financeJournalNotes).where(eq(financeJournalNotes.id, id));
  } catch {
    // deletion reflected in session
  }
  return { id };
}

/** Resolve a reconciliation exception with a written resolution. */
export async function resolveException(id: string, resolution: string): Promise<{ exception: ReconciliationException }> {
  await wait(520);
  const resolutionText = resolution.trim();
  let updated: ReconciliationException | null = null;
  try {
    await ensureSeed();
    const [row] = await db.select({ payload: financeReconciliationExceptions.payload }).from(financeReconciliationExceptions).where(eq(financeReconciliationExceptions.id, id));
    if (row) {
      updated = { ...row.payload, status: "resolved", resolution: resolutionText };
      await db.update(financeReconciliationExceptions).set({ status: "resolved", resolution: resolutionText, payload: updated }).where(eq(financeReconciliationExceptions.id, id));
    }
  } catch {
    updated = reconciliationExceptions.find((item) => item.id === id) ?? null;
  }
  if (!updated) throw new Error("Exception not found");
  return { exception: updated };
}

/** Run a SIMULATED statement import for a channel. */
export async function runReconciliationImport(channelName: string): Promise<{ channel: string; imported: number; at: string; simulated: true }> {
  await wait(700);
  const imported = Math.floor(4 + Math.random() * 12);
  return { channel: channelName, imported, at: formatEat(new Date()), simulated: true };
}

/** Run a SIMULATED export of the records table. */
export async function exportRecords(input: { format: string; scope: string; filters: string[] }): Promise<{ ref: string; format: string; scope: string; readyAt: string; rows: number }> {
  await wait(640);
  return {
    ref: `WM-EXP-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 899)}`,
    format: input.format,
    scope: input.scope,
    readyAt: formatEat(new Date(Date.now() + 15 * 60000)),
    rows: financeRecords.length,
  };
}

export type { FinanceRecord, JournalNote, ReconciliationException, ReconciliationChannel };
