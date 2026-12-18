import { eq, sql } from "drizzle-orm";
import { db } from "@/job-dashboard/db";
import { financeDeposits, financeDepositSchedules } from "@/job-dashboard/db/schema";
import {
  calcDepositFee,
  depositDestinationMeta,
  depositRailSpecs,
  depositRecordsSeed,
  depositStatusMeta,
  salaryRedirectSummary,
  scheduledDepositsSeed,
  type DepositDestination,
  type DepositRail,
  type DepositRecord,
  type DepositStatus,
  type DepositTimelineStep,
  type ScheduledDeposit,
} from "@/job-dashboard/data/deposits";
import { formatEat } from "@/job-dashboard/services/employers";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function nowEat() {
  return formatEat(new Date());
}

function makeRef() {
  const y = new Date().getFullYear();
  const n = String(Math.floor(1000 + Math.random() * 9000));
  return `WM-TXN-${y}-${n}`;
}

function makeLedgerRef() {
  const y = new Date().getFullYear();
  const n = String(Math.floor(9000 + Math.random() * 900));
  return `LDG-${y}-${n}`;
}

function railLabel(rail: DepositRail): string {
  return depositRailSpecs.find((r) => r.rail === rail)?.label ?? rail;
}

function destinationLabel(dest: DepositDestination): string {
  const meta = depositDestinationMeta[dest];
  return `${meta.label} · ${meta.account}`;
}

async function ensureSeed(): Promise<void> {
  const [dRow] = await db.select({ count: sql<number>`count(*)::int` }).from(financeDeposits);
  if ((dRow?.count ?? 0) === 0) {
    await db
      .insert(financeDeposits)
      .values(
        depositRecordsSeed.map((r) => ({
          id: r.id,
          ref: r.ref,
          at: r.at,
          destination: r.destination,
          rail: r.rail,
          amountKes: r.amountKes,
          feeKes: r.feeKes,
          status: r.status,
          payload: r,
        })),
      )
      .onConflictDoNothing();
  }

  const [sRow] = await db.select({ count: sql<number>`count(*)::int` }).from(financeDepositSchedules);
  if ((sRow?.count ?? 0) === 0) {
    await db
      .insert(financeDepositSchedules)
      .values(
        scheduledDepositsSeed.map((s) => ({
          id: s.id,
          ref: s.ref,
          destination: s.destination,
          rail: s.rail,
          amountKes: s.amountKes,
          status: s.status,
          payload: s,
        })),
      )
      .onConflictDoNothing();
  }
}

export type DepositsBundle = {
  records: DepositRecord[];
  schedules: ScheduledDeposit[];
  rails: typeof depositRailSpecs;
  destinations: typeof depositDestinationMeta;
  statusMeta: typeof depositStatusMeta;
  salaryRedirect: typeof salaryRedirectSummary;
  source: "database" | "mock";
  syncedAt: string;
};

export async function getDepositsBundle(): Promise<DepositsBundle> {
  await wait(340);
  try {
    await ensureSeed();
    const [rows, schRows] = await Promise.all([
      db.select({ payload: financeDeposits.payload }).from(financeDeposits).orderBy(sql`${financeDeposits.createdAt} desc`),
      db.select({ payload: financeDepositSchedules.payload }).from(financeDepositSchedules).orderBy(sql`${financeDepositSchedules.createdAt} desc`),
    ]);
    if (rows.length === 0) throw new Error("deposit seed empty");
    return {
      records: rows.map((r) => r.payload),
      schedules: schRows.length ? schRows.map((r) => r.payload) : scheduledDepositsSeed,
      rails: depositRailSpecs,
      destinations: depositDestinationMeta,
      statusMeta: depositStatusMeta,
      salaryRedirect: salaryRedirectSummary,
      source: "database",
      syncedAt: nowEat(),
    };
  } catch {
    return {
      records: depositRecordsSeed,
      schedules: scheduledDepositsSeed,
      rails: depositRailSpecs,
      destinations: depositDestinationMeta,
      statusMeta: depositStatusMeta,
      salaryRedirect: salaryRedirectSummary,
      source: "mock",
      syncedAt: nowEat(),
    };
  }
}

export type CreateDepositInput = {
  destination: DepositDestination;
  rail: DepositRail;
  amountKes: number;
  phone?: string;
  bankName?: string;
  agentCode?: string;
  agentName?: string;
  note?: string;
};

/** Create a deposit (SIMULATED). STK/bank/P2P/salary confirm immediately; cash-agent stays pending. */
export async function createDeposit(input: CreateDepositInput): Promise<{ record: DepositRecord }> {
  await wait(520);
  const rail = depositRailSpecs.find((r) => r.rail === input.rail);
  if (!rail) throw new Error("Unknown deposit rail.");
  if (!rail.destinations.includes(input.destination)) throw new Error("Rail not available for this destination.");
  if (input.amountKes < rail.minKes) throw new Error(`Minimum for ${rail.label} is KES ${rail.minKes.toLocaleString("en-KE")}.`);
  if (input.amountKes > rail.maxKes) throw new Error(`Maximum for ${rail.label} is KES ${rail.maxKes.toLocaleString("en-KE")}.`);

  const at = nowEat();
  const ref = makeRef();
  const ledgerRef = makeLedgerRef();
  const feeKes = calcDepositFee(input.rail, input.amountKes);
  const netKes = Math.max(0, input.amountKes - feeKes);
  const status: DepositStatus = input.rail === "cash-agent" ? "pending" : "confirmed";
  const balanceAfterKes = status === "confirmed" ? 18450 + netKes : null;

  const timeline: DepositTimelineStep[] = [
    { status: "initiated", at, note: `${rail.label} deposit initiated for ${destinationLabel(input.destination)}.` },
  ];
  if (input.rail === "mpesa-stk") {
    timeline.push({ status: "pending", at, note: `STK prompt sent to ${input.phone ?? "your M-Pesa line"}.` });
    timeline.push({ status: "confirmed", at, note: "M-Pesa PIN confirmed (SIMULATED callback)." });
  } else if (input.rail === "bank-eft") {
    timeline.push({ status: "pending", at, note: `Bank transfer instruction received (${input.bankName ?? "bank"}).` });
    timeline.push({ status: "confirmed", at, note: "Bank credit confirmed (SIMULATED)." });
  } else if (input.rail === "cash-agent") {
    timeline.push({ status: "pending", at, note: `Cash collected by agent ${input.agentCode ?? "—"}; awaiting reconciliation.` });
  } else if (input.rail === "salary") {
    timeline.push({ status: "pending", at, note: "Payroll mandate matched." });
    timeline.push({ status: "confirmed", at, note: "Salary credit posted (SIMULATED)." });
  } else {
    timeline.push({ status: "confirmed", at, note: "Internal P2P credit posted instantly." });
  }
  if (status === "confirmed") {
    timeline.push({ status: "ledger-posted", at, note: `Ledger posted (${ledgerRef}).` });
  }

  const record: DepositRecord = {
    id: `dep-${Date.now()}-${Math.floor(10 + Math.random() * 89)}`,
    ref,
    ledgerRef,
    at,
    destination: input.destination,
    destinationLabel: destinationLabel(input.destination),
    rail: input.rail,
    railLabel: rail.label,
    amountKes: input.amountKes,
    feeKes,
    netKes,
    status,
    counterparty:
      input.rail === "mpesa-stk"
        ? "Safaricom M-Pesa"
        : input.rail === "bank-eft"
          ? (input.bankName ?? "Bank transfer")
          : input.rail === "cash-agent"
            ? `Agent ${input.agentName ?? input.agentCode ?? "WORKMO"}`
            : input.rail === "salary"
              ? "Employer payroll"
              : "WORKMO member",
    channelRef:
      input.rail === "mpesa-stk"
        ? `STK-${Math.floor(100000 + Math.random() * 900000)}`
        : input.rail === "bank-eft"
          ? `EFT-${Math.floor(10000 + Math.random() * 90000)}`
          : input.rail === "cash-agent"
            ? (input.agentCode ?? "AG-KE-000")
            : input.rail === "salary"
              ? `PAY-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`
              : `P2P-${Math.floor(1000 + Math.random() * 9000)}`,
    balanceAfterKes,
    phone: input.phone,
    bankName: input.bankName,
    agentCode: input.agentCode,
    agentName: input.agentName,
    note: input.note?.trim() || (status === "pending" ? "Awaiting confirmation." : "Deposit credited."),
    canRetry: false,
    timeline,
  };

  try {
    await ensureSeed();
    await db
      .insert(financeDeposits)
      .values({
        id: record.id,
        ref: record.ref,
        at: record.at,
        destination: record.destination,
        rail: record.rail,
        amountKes: record.amountKes,
        feeKes: record.feeKes,
        status: record.status,
        payload: record,
      })
      .onConflictDoNothing();
  } catch {
    // return in-session record
  }

  return { record };
}

/** Retry a failed deposit (SIMULATED) — creates a new pending/confirmed attempt. */
export async function retryDeposit(id: string): Promise<{ record: DepositRecord }> {
  await wait(480);
  await ensureSeed();
  const [row] = await db.select({ payload: financeDeposits.payload }).from(financeDeposits).where(eq(financeDeposits.id, id));
  const original = row?.payload ?? depositRecordsSeed.find((r) => r.id === id);
  if (!original) throw new Error("Deposit not found.");
  if (original.status !== "failed") throw new Error("Only failed deposits can be retried.");

  const result = await createDeposit({
    destination: original.destination,
    rail: original.rail,
    amountKes: original.amountKes,
    phone: original.phone,
    bankName: original.bankName,
    agentCode: original.agentCode,
    agentName: original.agentName,
    note: `Retry of ${original.ref}. ${original.note}`,
  });

  const retried: DepositRecord = {
    ...original,
    canRetry: false,
    failureAction: `Retried as ${result.record.ref}.`,
    timeline: [...original.timeline, { status: "initiated", at: nowEat(), note: `Retry created as ${result.record.ref}.` }],
  };
  try {
    await db.update(financeDeposits).set({ payload: retried }).where(eq(financeDeposits.id, id));
  } catch {
    // ignore
  }

  return result;
}

/** Mark a pending deposit as confirmed (SIMULATED reconciliation). */
export async function confirmDeposit(id: string): Promise<{ record: DepositRecord }> {
  await wait(420);
  await ensureSeed();
  const [row] = await db.select({ payload: financeDeposits.payload }).from(financeDeposits).where(eq(financeDeposits.id, id));
  const current = row?.payload ?? depositRecordsSeed.find((r) => r.id === id);
  if (!current) throw new Error("Deposit not found.");
  if (current.status === "confirmed") return { record: current };
  if (current.status === "failed") throw new Error("Failed deposits must be retried, not confirmed.");

  const at = nowEat();
  const confirmed: DepositRecord = {
    ...current,
    status: "confirmed",
    balanceAfterKes: current.balanceAfterKes ?? 18450 + current.netKes,
    timeline: [
      ...current.timeline,
      { status: "confirmed", at, note: "Confirmed (SIMULATED reconciliation)." },
      { status: "ledger-posted", at, note: `Ledger posted (${current.ledgerRef}).` },
    ],
  };

  try {
    await db.update(financeDeposits).set({ status: "confirmed", payload: confirmed }).where(eq(financeDeposits.id, id));
  } catch {
    // ignore
  }
  return { record: confirmed };
}

export async function createScheduledDeposit(input: {
  title: string;
  destination: DepositDestination;
  rail: DepositRail;
  amountKes: number;
  cadence: ScheduledDeposit["cadence"];
  sourceLabel: string;
}): Promise<{ schedule: ScheduledDeposit }> {
  await wait(380);
  const serial = Math.floor(100 + Math.random() * 899);
  const schedule: ScheduledDeposit = {
    id: `sd-new-${serial}`,
    title: input.title.trim(),
    destination: input.destination,
    destinationLabel: destinationLabel(input.destination),
    rail: input.rail,
    railLabel: railLabel(input.rail),
    amountKes: input.amountKes,
    cadence: input.cadence,
    nextRun:
      input.cadence === "Monthly · 1st"
        ? "01 Mar 2025 · 08:00 EAT"
        : input.cadence === "Monthly · 28th"
          ? "28 Feb 2025 · 08:00 EAT"
          : input.cadence === "Bi-weekly · Fri"
            ? "07 Feb 2025 · 09:00 EAT"
            : "10 Feb 2025 · 08:00 EAT",
    status: "active",
    runsCompleted: 0,
    ref: `WM-SCH-DEP-${serial}`,
    sourceLabel: input.sourceLabel,
  };

  try {
    await ensureSeed();
    await db
      .insert(financeDepositSchedules)
      .values({
        id: schedule.id,
        ref: schedule.ref,
        destination: schedule.destination,
        rail: schedule.rail,
        amountKes: schedule.amountKes,
        status: schedule.status,
        payload: schedule,
      })
      .onConflictDoNothing();
  } catch {
    // ignore
  }
  return { schedule };
}

export async function toggleScheduledDeposit(id: string, status: "active" | "paused"): Promise<{ schedule: ScheduledDeposit }> {
  await wait(300);
  await ensureSeed();
  const [row] = await db.select({ payload: financeDepositSchedules.payload }).from(financeDepositSchedules).where(eq(financeDepositSchedules.id, id));
  const current = row?.payload ?? scheduledDepositsSeed.find((s) => s.id === id);
  if (!current) throw new Error("Scheduled deposit not found.");
  const updated: ScheduledDeposit = { ...current, status, nextRun: status === "paused" ? "Paused by member" : current.nextRun };
  try {
    await db.update(financeDepositSchedules).set({ status, payload: updated }).where(eq(financeDepositSchedules.id, id));
  } catch {
    // ignore
  }
  return { schedule: updated };
}
