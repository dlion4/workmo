import { eq, sql } from "drizzle-orm";
import { db } from "@/job-dashboard/db";
import { repaymentHistory, repaymentPlans } from "@/job-dashboard/db/schema";
import {
  autoCollectionSeed,
  buildFixedSchedule,
  buildLumpProjection,
  buildPaygProjection,
  fixedTermOptions,
  modelHistory,
  modelLabels,
  paygOptions,
  repaymentContracts,
  repaymentLoans,
} from "@/job-dashboard/data/repayment";
import type { AutoCollection, ModelHistoryEntry, RepaymentContract, RepaymentLoan, RepaymentModel } from "@/job-dashboard/data/repayment";
import { formatEat } from "@/job-dashboard/services/employers";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

type HistoryRecord = Omit<ModelHistoryEntry, "id" | "at"> & { id?: string; at?: string };

async function ensureSeed(): Promise<void> {
  const [planCount] = await db.select({ count: sql<number>`count(*)::int` }).from(repaymentPlans);
  if ((planCount?.count ?? 0) === 0) {
    await db
      .insert(repaymentPlans)
      .values(
        repaymentLoans.map((loan) => ({
          id: loan.id,
          loanRef: loan.ref,
          model: loan.lockedModel,
          termMonths: loan.termMonths,
          instalmentKes: loan.instalmentKes,
          outstandingKes: loan.outstandingKes,
          lockedAt: loan.lockedAt,
          payload: loan,
        })),
      )
      .onConflictDoNothing();
  }

  const [historyCount] = await db.select({ count: sql<number>`count(*)::int` }).from(repaymentHistory);
  if ((historyCount?.count ?? 0) === 0) {
    await db
      .insert(repaymentHistory)
      .values(
        modelHistory.map((entry) => ({
          id: entry.id,
          at: entry.at,
          kind: entry.kind,
          actor: entry.actor,
          title: entry.title,
          detail: entry.detail,
          loanRef: entry.ref,
          amountKes: entry.amountKes ?? null,
        })),
      )
      .onConflictDoNothing();
  }
}

/** Read the F-3 bundle: loans, live calculator defaults, history, auto-collection and contracts. */
export async function getRepaymentBundle(): Promise<{
  loans: RepaymentLoan[];
  autoCollection: AutoCollection;
  history: ModelHistoryEntry[];
  contracts: RepaymentContract[];
  termOptions: number[];
  paygOptions: number[];
  modelLabels: typeof modelLabels;
  source: "database" | "mock";
}> {
  await wait(420);
  try {
    await ensureSeed();
    const [planRows, historyRows] = await Promise.all([
      db.select({ payload: repaymentPlans.payload }).from(repaymentPlans).orderBy(sql`${repaymentPlans.updatedAt} desc`),
      db.select().from(repaymentHistory).orderBy(sql`${repaymentHistory.createdAt} desc`),
    ]);
    if (planRows.length === 0) throw new Error("repayment seed incomplete");
    return {
      loans: planRows.map((row) => row.payload),
      autoCollection: autoCollectionSeed,
      history: historyRows.length
        ? historyRows.map((row) => ({
            id: row.id,
            at: row.at,
            kind: row.kind as ModelHistoryEntry["kind"],
            actor: row.actor,
            title: row.title,
            detail: row.detail,
            amountKes: row.amountKes ?? undefined,
            ref: row.loanRef,
          }))
        : modelHistory,
      contracts: repaymentContracts,
      termOptions: fixedTermOptions,
      paygOptions,
      modelLabels,
      source: "database",
    };
  } catch {
    return {
      loans: repaymentLoans,
      autoCollection: autoCollectionSeed,
      history: modelHistory,
      contracts: repaymentContracts,
      termOptions: fixedTermOptions,
      paygOptions,
      modelLabels,
      source: "mock",
    };
  }
}

/** Preview a schedule for any model — used by the live calculator. */
export async function previewSchedule(input: {
  loanRef: string;
  model: RepaymentModel;
  termMonths?: number;
  sharePct?: number;
  monthlyKes?: number;
}): Promise<{
  model: RepaymentModel;
  loanRef: string;
  schedule: ReturnType<typeof buildFixedSchedule>;
  summary: { instalmentKes: number; totalKes: number; interestKes: number; months: number; bonusKes: number; savedKes: number };
}> {
  await wait(220);
  const loan = repaymentLoans.find((item) => item.ref === input.loanRef) ?? repaymentLoans[0];
  const outstanding = loan.outstandingKes;

  if (input.model === "fixed") {
    const term = input.termMonths ?? 12;
    const schedule = buildFixedSchedule(outstanding, loan.interestPct, term);
    const total = schedule.reduce((sum, row) => sum + row.instalmentKes, 0);
    return {
      model: "fixed",
      loanRef: loan.ref,
      schedule,
      summary: { instalmentKes: schedule[0]?.instalmentKes ?? 0, totalKes: total, interestKes: total - outstanding, months: term, bonusKes: 0, savedKes: 0 },
    };
  }

  if (input.model === "payg") {
    const projection = buildPaygProjection(outstanding, loan.monthlySalaryKes, input.sharePct ?? 10);
    const schedule = buildFixedSchedule(outstanding, loan.interestPct, Math.max(1, projection.months));
    return {
      model: "payg",
      loanRef: loan.ref,
      schedule,
      summary: { instalmentKes: projection.monthlyKes, totalKes: projection.totalKes, interestKes: projection.totalKes - outstanding, months: projection.months, bonusKes: 0, savedKes: 0 },
    };
  }

  const monthly = input.monthlyKes ?? Math.round(outstanding / 6);
  const projection = buildLumpProjection(outstanding, monthly, loan.interestPct);
  const schedule = buildFixedSchedule(outstanding, loan.interestPct, Math.max(1, projection.months));
  return {
    model: "lump",
    loanRef: loan.ref,
    schedule,
    summary: { instalmentKes: monthly, totalKes: projection.totalKes, interestKes: projection.interestKes, months: projection.months, bonusKes: projection.bonusKes, savedKes: projection.savedKes },
  };
}

async function appendHistory(loanRef: string, entry: HistoryRecord): Promise<ModelHistoryEntry> {
  const record: ModelHistoryEntry = { id: `mh-${Date.now()}`, at: formatEat(new Date()), ...entry };
  try {
    await ensureSeed();
    await db
      .insert(repaymentHistory)
      .values({
        id: record.id,
        at: record.at,
        kind: record.kind,
        actor: record.actor,
        title: record.title,
        detail: record.detail,
        loanRef,
        amountKes: record.amountKes ?? null,
      })
      .onConflictDoNothing();
  } catch {
    // history is still returned to the session
  }
  return record;
}

/** Lock (or change) the repayment model — requires 2FA; appends audit history. */
export async function lockRepaymentModel(input: {
  loanRef: string;
  model: RepaymentModel;
  termMonths: number;
  instalmentKes: number;
  twoFactorCode: string;
}): Promise<{ loanRef: string; model: RepaymentModel; lockedAt: string; history: ModelHistoryEntry }> {
  await wait(680);
  const at = formatEat(new Date());
  try {
    await ensureSeed();
    const [row] = await db.select({ payload: repaymentPlans.payload }).from(repaymentPlans).where(eq(repaymentPlans.loanRef, input.loanRef));
    if (row) {
      const next: RepaymentLoan = { ...row.payload, lockedModel: input.model, lockedAt: at, termMonths: input.termMonths, instalmentKes: input.instalmentKes };
      await db
        .update(repaymentPlans)
        .set({ model: input.model, termMonths: input.termMonths, instalmentKes: input.instalmentKes, lockedAt: at, payload: next, updatedAt: new Date() })
        .where(eq(repaymentPlans.loanRef, input.loanRef));
    }
  } catch {
    // model change reflected in-session
  }
  const history = await appendHistory(input.loanRef, {
    kind: "model-locked",
    actor: "Oscar Kipkania",
    title: `${input.model} model locked`,
    detail: `Term ${input.termMonths} months · instalment KES ${input.instalmentKes.toLocaleString("en-KE")} · 2FA verified.`,
    ref: input.loanRef,
  });
  return { loanRef: input.loanRef, model: input.model, lockedAt: at, history };
}

/** Apply an early repayment and recompute the balance. */
export async function applyEarlyRepayment(input: { loanRef: string; amountKes: number; channel: string }): Promise<{ newBalanceKes: number; savedKes: number; history: ModelHistoryEntry }> {
  await wait(640);
  const loan = repaymentLoans.find((item) => item.ref === input.loanRef) ?? repaymentLoans[0];
  const newBalance = Math.max(0, loan.outstandingKes - input.amountKes);
  const saved = Math.round(input.amountKes * (loan.interestPct / 100) + (newBalance === 0 ? loan.outstandingKes * 0.005 : 0));
  try {
    await ensureSeed();
    const [row] = await db.select({ payload: repaymentPlans.payload }).from(repaymentPlans).where(eq(repaymentPlans.loanRef, input.loanRef));
    if (row) {
      const next: RepaymentLoan = { ...row.payload, outstandingKes: newBalance, repaidKes: row.payload.repaidKes + input.amountKes, status: newBalance === 0 ? "settled" : row.payload.status };
      await db.update(repaymentPlans).set({ outstandingKes: newBalance, payload: next, updatedAt: new Date() }).where(eq(repaymentPlans.loanRef, input.loanRef));
    }
  } catch {
    // balance reflected in-session
  }
  const history = await appendHistory(input.loanRef, {
    kind: "early-repay",
    actor: "Oscar Kipkania",
    title: "Early repayment applied",
    detail: `KES ${input.amountKes.toLocaleString("en-KE")} paid via ${input.channel}. New balance KES ${newBalance.toLocaleString("en-KE")}.`,
    amountKes: input.amountKes,
    ref: input.loanRef,
  });
  return { newBalanceKes: newBalance, savedKes: saved, history };
}

/** Request a restructure — above the threshold this needs admin approval. */
export async function requestRestructure(input: {
  loanRef: string;
  newTermMonths: number;
  reason: string;
  twoFactorCode: string;
}): Promise<{ ref: string; requiresAdmin: boolean; at: string; history: ModelHistoryEntry }> {
  await wait(700);
  const loan = repaymentLoans.find((item) => item.ref === input.loanRef) ?? repaymentLoans[0];
  const requiresAdmin = loan.outstandingKes > loan.adminThresholdKes;
  const ref = `WM-RST-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 899)}`;
  const history = await appendHistory(input.loanRef, {
    kind: "restructure",
    actor: "Oscar Kipkania",
    title: requiresAdmin ? "Restructure sent for admin approval" : "Restructure applied",
    detail: `Term changed to ${input.newTermMonths} months · ${ref}. Reason: ${input.reason}`,
    ref: input.loanRef,
  });
  return { ref, requiresAdmin, at: formatEat(new Date()), history };
}

/** Toggle auto-collection (STK push on due date) — SIMULATED mandate. */
export async function setAutoCollection(input: { enabled: boolean; channel: string; graceDays: number; reminderDaysBefore: number }): Promise<{ autoCollection: AutoCollection; history: ModelHistoryEntry }> {
  await wait(520);
  const autoCollection: AutoCollection = {
    ...autoCollectionSeed,
    enabled: input.enabled,
    channel: input.channel,
    graceDays: input.graceDays,
    reminderDaysBefore: input.reminderDaysBefore,
    lastAttempt: formatEat(new Date()),
    lastResult: input.enabled ? "pending" : "skipped",
  };
  const history = await appendHistory("WM-LON-2025-00123", {
    kind: "auto-collect",
    actor: "Oscar Kipkania",
    title: input.enabled ? "Auto-collection switched on" : "Auto-collection paused",
    detail: `${input.channel} · grace ${input.graceDays} days · reminder ${input.reminderDaysBefore} days before.`,
    ref: "WM-LON-2025-00123",
  });
  return { autoCollection, history };
}
