import { eq, sql } from "drizzle-orm";
import { db } from "@/job-dashboard/db";
import { walletActivities, walletAudit, walletGoals, walletScheduled, walletStateTable } from "@/job-dashboard/db/schema";
import {
  linkedWalletTargets,
  savingsGoalsSeed,
  savingsGrowthChart,
  scheduledTransfersSeed,
  walletActivitiesSeed,
  walletAuditSeed,
  walletFlow7d,
  walletProfileSeed,
  workmoMembers,
  type SavingsGoal,
  type ScheduledTransfer,
  type WalletActivity,
  type WalletAuditItem,
  type WorkmoMember,
} from "@/job-dashboard/data/wallet";
import { formatEat } from "@/job-dashboard/services/employers";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const WALLET_ID = walletProfileSeed.walletId;

async function ensureSeed(): Promise<void> {
  const [stRow] = await db.select({ count: sql<number>`count(*)::int` }).from(walletStateTable);
  if ((stRow?.count ?? 0) === 0) {
    await db
      .insert(walletStateTable)
      .values({
        id: WALLET_ID,
        balanceKes: walletProfileSeed.balanceKes,
        pendingInKes: walletProfileSeed.pendingInKes,
        savingsBalanceKes: walletProfileSeed.savingsBalanceKes,
        dailyTransferCapKes: walletProfileSeed.dailyTransferCapKes,
        dailyUsedKes: walletProfileSeed.dailyUsedKes,
        maxBalanceKes: walletProfileSeed.maxBalanceKes,
        whitelistOnly: walletProfileSeed.whitelistOnly,
        twoFactorEnabled: walletProfileSeed.twoFactorEnabled,
      })
      .onConflictDoNothing();
  }

  const [gRow] = await db.select({ count: sql<number>`count(*)::int` }).from(walletGoals);
  if ((gRow?.count ?? 0) === 0) {
    await db
      .insert(walletGoals)
      .values(
        savingsGoalsSeed.map((goal, idx) => ({
          id: goal.id,
          name: goal.name,
          targetKes: goal.targetKes,
          currentKes: goal.currentKes,
          status: goal.status,
          payload: goal,
          sortOrder: idx + 10,
        })),
      )
      .onConflictDoNothing();
  }

  const [aRow] = await db.select({ count: sql<number>`count(*)::int` }).from(walletActivities);
  if ((aRow?.count ?? 0) === 0) {
    await db
      .insert(walletActivities)
      .values(
        walletActivitiesSeed.map((tx, idx) => ({
          id: tx.id,
          ref: tx.ref,
          type: tx.type,
          status: tx.status,
          amountKes: tx.amountKes,
          balanceAfterKes: tx.balanceAfterKes,
          payload: tx,
          sortOrder: idx + 10,
        })),
      )
      .onConflictDoNothing();
  }

  const [sRow] = await db.select({ count: sql<number>`count(*)::int` }).from(walletScheduled);
  if ((sRow?.count ?? 0) === 0) {
    await db
      .insert(walletScheduled)
      .values(
        scheduledTransfersSeed.map((sch, idx) => ({
          id: sch.id,
          ref: sch.ref,
          kind: sch.kind,
          status: sch.status,
          amountKes: sch.amountKes,
          payload: sch,
          sortOrder: idx + 10,
        })),
      )
      .onConflictDoNothing();
  }

  const [auRow] = await db.select({ count: sql<number>`count(*)::int` }).from(walletAudit);
  if ((auRow?.count ?? 0) === 0) {
    await db
      .insert(walletAudit)
      .values(
        walletAuditSeed.map((entry) => ({
          id: entry.id,
          at: entry.at,
          actor: entry.actor,
          action: entry.action,
          ref: entry.ref,
          detail: entry.detail,
          ip: entry.ip,
        })),
      )
      .onConflictDoNothing();
  }
}

async function appendAudit(action: string, ref: string, detail: string, actor = "Oscar Kipkania"): Promise<WalletAuditItem> {
  const entry: WalletAuditItem = {
    id: `wau-${Date.now()}-${Math.floor(10 + Math.random() * 89)}`,
    at: formatEat(new Date()),
    actor,
    action,
    ref,
    detail,
    ip: "197.176.42.18",
  };
  try {
    await ensureSeed();
    await db.insert(walletAudit).values(entry).onConflictDoNothing();
  } catch {
    // Returned in-session
  }
  return entry;
}

export type WalletProfileState = typeof walletProfileSeed;

export type WalletBundle = {
  profile: WalletProfileState;
  goals: SavingsGoal[];
  activities: WalletActivity[];
  members: WorkmoMember[];
  scheduled: ScheduledTransfer[];
  linkedTargets: typeof linkedWalletTargets;
  flow7d: typeof walletFlow7d;
  savingsGrowth: typeof savingsGrowthChart;
  audit: WalletAuditItem[];
  source: "database" | "mock";
  syncedAt: string;
};

/** Read the F-6 Wallet bundle. */
export async function getWalletBundle(): Promise<WalletBundle> {
  await wait(340);
  try {
    await ensureSeed();
    const [stRows, goalRows, actRows, schRows, audRows] = await Promise.all([
      db.select().from(walletStateTable).where(eq(walletStateTable.id, WALLET_ID)),
      db.select({ payload: walletGoals.payload }).from(walletGoals).orderBy(sql`${walletGoals.sortOrder} asc, ${walletGoals.createdAt} desc`),
      db.select({ payload: walletActivities.payload }).from(walletActivities).orderBy(sql`${walletActivities.sortOrder} asc, ${walletActivities.createdAt} desc`),
      db.select({ payload: walletScheduled.payload }).from(walletScheduled).orderBy(sql`${walletScheduled.sortOrder} asc, ${walletScheduled.createdAt} desc`),
      db.select().from(walletAudit).orderBy(sql`${walletAudit.createdAt} desc`),
    ]);

    if (!stRows[0] || goalRows.length === 0 || actRows.length === 0) throw new Error("wallet seed empty");

    const st = stRows[0];
    return {
      profile: {
        ...walletProfileSeed,
        balanceKes: st.balanceKes,
        pendingInKes: st.pendingInKes,
        savingsBalanceKes: st.savingsBalanceKes,
        dailyTransferCapKes: st.dailyTransferCapKes,
        dailyUsedKes: st.dailyUsedKes,
        maxBalanceKes: st.maxBalanceKes,
        whitelistOnly: st.whitelistOnly,
        twoFactorEnabled: st.twoFactorEnabled,
      },
      goals: goalRows.map((r) => r.payload),
      activities: actRows.map((r) => r.payload),
      members: workmoMembers,
      scheduled: schRows.length ? schRows.map((r) => r.payload) : scheduledTransfersSeed,
      linkedTargets: linkedWalletTargets,
      flow7d: walletFlow7d,
      savingsGrowth: savingsGrowthChart,
      audit: audRows.length ? audRows : walletAuditSeed,
      source: "database",
      syncedAt: formatEat(new Date()),
    };
  } catch {
    return {
      profile: walletProfileSeed,
      goals: savingsGoalsSeed,
      activities: walletActivitiesSeed,
      members: workmoMembers,
      scheduled: scheduledTransfersSeed,
      linkedTargets: linkedWalletTargets,
      flow7d: walletFlow7d,
      savingsGrowth: savingsGrowthChart,
      audit: walletAuditSeed,
      source: "mock",
      syncedAt: formatEat(new Date()),
    };
  }
}

async function readWalletStateRow() {
  await ensureSeed();
  const [st] = await db.select().from(walletStateTable).where(eq(walletStateTable.id, WALLET_ID));
  return st;
}

/** Create a new savings goal, optionally seeding it from the wallet balance. */
export async function createSavingsGoal(input: {
  name: string;
  category: string;
  targetKes: number;
  targetDate: string;
  initialDepositKes: number;
  autoSaveKes: number;
  icon: string;
  tone: string;
}): Promise<{
  goal: SavingsGoal;
  balanceKes: number;
  savingsBalanceKes: number;
  activity?: WalletActivity;
  audit: WalletAuditItem;
}> {
  await wait(480);
  const st = await readWalletStateRow();
  if (!st) throw new Error("Wallet not found.");
  if (input.initialDepositKes > st.balanceKes) {
    throw new Error(`Insufficient wallet balance (${st.balanceKes.toLocaleString("en-KE")} KES available).`);
  }

  const serial = Math.floor(100 + Math.random() * 899);
  const at = formatEat(new Date());
  const goalId = `sg-new-${serial}`;
  const goal: SavingsGoal = {
    id: goalId,
    name: input.name.trim(),
    category: input.category,
    targetKes: input.targetKes,
    currentKes: input.initialDepositKes,
    ratePct: walletProfileSeed.savingsRatePct,
    targetDate: input.targetDate,
    autoSaveKes: input.autoSaveKes,
    icon: input.icon,
    tone: input.tone,
    status: input.initialDepositKes >= input.targetKes ? "completed" : "active",
    lastDepositAt: input.initialDepositKes > 0 ? at : "No deposits yet",
  };

  const nextBalance = st.balanceKes - input.initialDepositKes;
  const nextSavings = st.savingsBalanceKes + input.initialDepositKes;

  await db
    .insert(walletGoals)
    .values({
      id: goal.id,
      name: goal.name,
      targetKes: goal.targetKes,
      currentKes: goal.currentKes,
      status: goal.status,
      payload: goal,
      sortOrder: 1,
    })
    .onConflictDoNothing();

  let activity: WalletActivity | undefined;
  if (input.initialDepositKes > 0) {
    const ref = `WM-SAV-${new Date().getFullYear()}-${serial}`;
    activity = {
      id: `wa-goal-${serial}`,
      at,
      type: "savings-in",
      title: `Goal seed → ${goal.name}`,
      counterparty: `Savings Goal · ${goal.id}`,
      channel: "Savings Vault",
      amountKes: -input.initialDepositKes,
      balanceAfterKes: nextBalance,
      status: "confirmed",
      ref,
      ledgerRef: `LDG-${new Date().getFullYear()}-${serial}`,
      note: "Initial deposit when creating savings goal.",
    };
    await db
      .insert(walletActivities)
      .values({
        id: activity.id,
        ref: activity.ref,
        type: activity.type,
        status: activity.status,
        amountKes: activity.amountKes,
        balanceAfterKes: activity.balanceAfterKes,
        payload: activity,
        sortOrder: 1,
      })
      .onConflictDoNothing();

    await db
      .update(walletStateTable)
      .set({ balanceKes: nextBalance, savingsBalanceKes: nextSavings, updatedAt: new Date() })
      .where(eq(walletStateTable.id, WALLET_ID));
  }

  const audit = await appendAudit(
    "Savings goal created",
    goal.id,
    `${goal.name} · target KES ${goal.targetKes.toLocaleString("en-KE")} · seed KES ${input.initialDepositKes.toLocaleString("en-KE")}.`,
  );

  return { goal, balanceKes: nextBalance, savingsBalanceKes: nextSavings, activity, audit };
}

/** Add funds to or withdraw from an existing savings goal. */
export async function updateGoalBalance(input: {
  goalId: string;
  direction: "add" | "withdraw";
  amountKes: number;
  source: "wallet" | "virtual";
}): Promise<{
  goal: SavingsGoal;
  balanceKes: number;
  savingsBalanceKes: number;
  activity: WalletActivity;
  audit: WalletAuditItem;
}> {
  await wait(440);
  const st = await readWalletStateRow();
  const [gRow] = await db.select({ payload: walletGoals.payload }).from(walletGoals).where(eq(walletGoals.id, input.goalId));
  const goal = gRow?.payload;
  if (!st || !goal) throw new Error("Savings goal not found.");

  if (input.direction === "add" && input.source === "wallet" && input.amountKes > st.balanceKes) {
    throw new Error(`Insufficient wallet balance (${st.balanceKes.toLocaleString("en-KE")} KES available).`);
  }
  if (input.direction === "withdraw" && input.amountKes > goal.currentKes) {
    throw new Error(`Goal only holds KES ${goal.currentKes.toLocaleString("en-KE")}.`);
  }

  const at = formatEat(new Date());
  const serial = Math.floor(1000 + Math.random() * 8999);
  const ref = `WM-SAV-${new Date().getFullYear()}-${serial}`;

  const nextGoalKes = input.direction === "add" ? goal.currentKes + input.amountKes : goal.currentKes - input.amountKes;
  const nextGoalStatus: SavingsGoal["status"] = nextGoalKes >= goal.targetKes ? "completed" : "active";
  const updatedGoal: SavingsGoal = {
    ...goal,
    currentKes: nextGoalKes,
    status: nextGoalStatus,
    lastDepositAt: input.direction === "add" ? at : goal.lastDepositAt,
  };

  const walletDelta = input.direction === "add" ? (input.source === "wallet" ? -input.amountKes : 0) : input.amountKes;
  const savingsDelta = input.direction === "add" ? input.amountKes : -input.amountKes;
  const nextBalance = st.balanceKes + walletDelta;
  const nextSavings = Math.max(0, st.savingsBalanceKes + savingsDelta);

  await db
    .update(walletGoals)
    .set({ currentKes: updatedGoal.currentKes, status: updatedGoal.status, payload: updatedGoal })
    .where(eq(walletGoals.id, updatedGoal.id));

  await db
    .update(walletStateTable)
    .set({ balanceKes: nextBalance, savingsBalanceKes: nextSavings, updatedAt: new Date() })
    .where(eq(walletStateTable.id, WALLET_ID));

  const activity: WalletActivity = {
    id: `wa-sav-${serial}`,
    at,
    type: input.direction === "add" ? "savings-in" : "savings-out",
    title: input.direction === "add" ? `Added to ${goal.name}` : `Withdrew from ${goal.name}`,
    counterparty: `Savings Goal · ${goal.id}`,
    channel: input.source === "virtual" ? "Virtual Account" : "Savings Vault",
    amountKes: input.direction === "add" ? -input.amountKes : input.amountKes,
    balanceAfterKes: nextBalance,
    status: "confirmed",
    ref,
    ledgerRef: `LDG-${new Date().getFullYear()}-${serial}`,
    note: input.direction === "add" ? `Funded from ${input.source} (${goal.ratePct}% p.a. mock).` : "Moved back to wallet.",
  };

  await db
    .insert(walletActivities)
    .values({
      id: activity.id,
      ref: activity.ref,
      type: activity.type,
      status: activity.status,
      amountKes: activity.amountKes,
      balanceAfterKes: activity.balanceAfterKes,
      payload: activity,
      sortOrder: 1,
    })
    .onConflictDoNothing();

  const audit = await appendAudit(
    input.direction === "add" ? "Goal funded" : "Goal withdrawal",
    ref,
    `${goal.name} ${input.direction === "add" ? "+" : "-"}KES ${input.amountKes.toLocaleString("en-KE")} (${input.source}) [SIMULATED].`,
  );

  return { goal: updatedGoal, balanceKes: nextBalance, savingsBalanceKes: nextSavings, activity, audit };
}

/** Wallet-to-Wallet P2P transfer to another WORKMO member (PIN-verified, SIMULATED). */
export async function sendWalletToWallet(input: {
  recipientWalletId: string;
  recipientName: string;
  amountKes: number;
  note: string;
}): Promise<{
  balanceKes: number;
  dailyUsedKes: number;
  activity: WalletActivity;
  audit: WalletAuditItem;
}> {
  await wait(520);
  const st = await readWalletStateRow();
  if (!st) throw new Error("Wallet not found.");
  if (input.amountKes > st.balanceKes) {
    throw new Error(`Insufficient wallet balance (${st.balanceKes.toLocaleString("en-KE")} KES available).`);
  }
  if (input.amountKes > walletProfileSeed.singleP2pCapKes) {
    throw new Error(`Single member transfer cap is KES ${walletProfileSeed.singleP2pCapKes.toLocaleString("en-KE")}.`);
  }
  if (st.dailyUsedKes + input.amountKes > st.dailyTransferCapKes) {
    throw new Error(`Exceeds your daily transfer cap of KES ${st.dailyTransferCapKes.toLocaleString("en-KE")}.`);
  }

  const at = formatEat(new Date());
  const serial = Math.floor(1000 + Math.random() * 8999);
  const ref = `WM-P2P-${new Date().getFullYear()}-${serial}`;
  const nextBalance = st.balanceKes - input.amountKes;
  const nextDaily = st.dailyUsedKes + input.amountKes;

  const activity: WalletActivity = {
    id: `wa-p2p-${serial}`,
    at,
    type: "p2p-out",
    title: `Sent to ${input.recipientName}`,
    counterparty: `${input.recipientWalletId} · ${input.recipientName}`,
    channel: "Workmo Wallet",
    amountKes: -input.amountKes,
    balanceAfterKes: nextBalance,
    status: "confirmed",
    ref,
    ledgerRef: `LDG-${new Date().getFullYear()}-${serial}`,
    note: input.note.trim() || "Member-to-member wallet transfer.",
  };

  await db
    .update(walletStateTable)
    .set({ balanceKes: nextBalance, dailyUsedKes: nextDaily, updatedAt: new Date() })
    .where(eq(walletStateTable.id, WALLET_ID));

  await db
    .insert(walletActivities)
    .values({
      id: activity.id,
      ref: activity.ref,
      type: activity.type,
      status: activity.status,
      amountKes: activity.amountKes,
      balanceAfterKes: activity.balanceAfterKes,
      payload: activity,
      sortOrder: 1,
    })
    .onConflictDoNothing();

  const audit = await appendAudit(
    "Wallet-to-Wallet sent",
    ref,
    `KES ${input.amountKes.toLocaleString("en-KE")} → ${input.recipientWalletId} (${input.recipientName}) · PIN verified [SIMULATED].`,
  );

  return { balanceKes: nextBalance, dailyUsedKes: nextDaily, activity, audit };
}

/** Quick wallet movements: savings, virtual account, linked bank/M-Pesa, or simulated top-up/withdraw. */
export async function moveWalletMoney(input: {
  action: "to-savings" | "from-savings" | "to-virtual" | "from-virtual" | "to-linked" | "sim-topup" | "sim-withdraw";
  amountKes: number;
  destinationLabel: string;
  note: string;
}): Promise<{
  balanceKes: number;
  savingsBalanceKes: number;
  dailyUsedKes: number;
  activity: WalletActivity;
  audit: WalletAuditItem;
}> {
  await wait(460);
  const st = await readWalletStateRow();
  if (!st) throw new Error("Wallet not found.");

  const isOutflow =
    input.action === "to-savings" || input.action === "to-virtual" || input.action === "to-linked" || input.action === "sim-withdraw";

  if (isOutflow && input.amountKes > st.balanceKes) {
    throw new Error(`Insufficient wallet balance (${st.balanceKes.toLocaleString("en-KE")} KES available).`);
  }
  if (input.action === "from-savings" && input.amountKes > st.savingsBalanceKes) {
    throw new Error(`Insufficient savings balance (${st.savingsBalanceKes.toLocaleString("en-KE")} KES).`);
  }
  if ((input.action === "to-linked" || input.action === "sim-withdraw") && st.dailyUsedKes + input.amountKes > st.dailyTransferCapKes) {
    throw new Error(`Exceeds daily transfer cap of KES ${st.dailyTransferCapKes.toLocaleString("en-KE")}.`);
  }

  const at = formatEat(new Date());
  const serial = Math.floor(1000 + Math.random() * 8999);
  const ref = `WM-TXN-${new Date().getFullYear()}-${serial}`;

  const nextBalance = isOutflow ? st.balanceKes - input.amountKes : st.balanceKes + input.amountKes;
  const nextSavings =
    input.action === "to-savings" ? st.savingsBalanceKes + input.amountKes : input.action === "from-savings" ? st.savingsBalanceKes - input.amountKes : st.savingsBalanceKes;
  const nextDaily = input.action === "to-linked" || input.action === "sim-withdraw" ? st.dailyUsedKes + input.amountKes : st.dailyUsedKes;

  const metaByAction: Record<
    typeof input.action,
    { type: WalletActivity["type"]; title: string; channel: WalletActivity["channel"] }
  > = {
    "to-savings": { type: "savings-in", title: "Moved to Savings Vault", channel: "Savings Vault" },
    "from-savings": { type: "savings-out", title: "Moved from Savings Vault", channel: "Savings Vault" },
    "to-virtual": { type: "virtual-out", title: "Moved to Equity Virtual ••4190", channel: "Virtual Account" },
    "from-virtual": { type: "virtual-in", title: "Moved from Equity Virtual ••4190", channel: "Virtual Account" },
    "to-linked": { type: "withdrawal", title: `Sent to ${input.destinationLabel}`, channel: "Bank EFT" },
    "sim-topup": { type: "deposit", title: `Top-up via ${input.destinationLabel}`, channel: "M-Pesa" },
    "sim-withdraw": { type: "withdrawal", title: `Withdrawal to ${input.destinationLabel}`, channel: "M-Pesa" },
  };

  const meta = metaByAction[input.action];
  const activity: WalletActivity = {
    id: `wa-mv-${serial}`,
    at,
    type: meta.type,
    title: meta.title,
    counterparty: input.destinationLabel,
    channel: meta.channel,
    amountKes: isOutflow ? -input.amountKes : input.amountKes,
    balanceAfterKes: nextBalance,
    status: "confirmed",
    ref,
    ledgerRef: `LDG-${new Date().getFullYear()}-${serial}`,
    note: input.note.trim() || "Wallet quick transfer (SIMULATED).",
  };

  await db
    .update(walletStateTable)
    .set({ balanceKes: nextBalance, savingsBalanceKes: nextSavings, dailyUsedKes: nextDaily, updatedAt: new Date() })
    .where(eq(walletStateTable.id, WALLET_ID));

  await db
    .insert(walletActivities)
    .values({
      id: activity.id,
      ref: activity.ref,
      type: activity.type,
      status: activity.status,
      amountKes: activity.amountKes,
      balanceAfterKes: activity.balanceAfterKes,
      payload: activity,
      sortOrder: 1,
    })
    .onConflictDoNothing();

  const audit = await appendAudit(meta.title, ref, `${isOutflow ? "-" : "+"}KES ${input.amountKes.toLocaleString("en-KE")} (${input.destinationLabel}) [SIMULATED].`);
  return { balanceKes: nextBalance, savingsBalanceKes: nextSavings, dailyUsedKes: nextDaily, activity, audit };
}

/** Create or pause/resume a scheduled transfer. */
export async function createScheduledTransfer(input: {
  title: string;
  kind: ScheduledTransfer["kind"];
  destination: string;
  amountKes: number;
  cadence: ScheduledTransfer["cadence"];
  nextRun: string;
}): Promise<{ schedule: ScheduledTransfer; audit: WalletAuditItem }> {
  await wait(400);
  const serial = Math.floor(100 + Math.random() * 899);
  const schedule: ScheduledTransfer = {
    id: `st-new-${serial}`,
    title: input.title.trim(),
    kind: input.kind,
    destination: input.destination,
    amountKes: input.amountKes,
    cadence: input.cadence,
    nextRun: input.nextRun,
    status: "active",
    runsCompleted: 0,
    ref: `WM-SCH-${new Date().getFullYear()}-${serial}`,
  };
  await db
    .insert(walletScheduled)
    .values({
      id: schedule.id,
      ref: schedule.ref,
      kind: schedule.kind,
      status: schedule.status,
      amountKes: schedule.amountKes,
      payload: schedule,
      sortOrder: 1,
    })
    .onConflictDoNothing();

  const audit = await appendAudit("Scheduled transfer created", schedule.ref, `${schedule.title} · KES ${schedule.amountKes.toLocaleString("en-KE")} (${schedule.cadence}).`);
  return { schedule, audit };
}

export async function toggleScheduledTransfer(id: string, status: "active" | "paused"): Promise<{ schedule: ScheduledTransfer; audit: WalletAuditItem }> {
  await wait(320);
  await ensureSeed();
  const [row] = await db.select({ payload: walletScheduled.payload }).from(walletScheduled).where(eq(walletScheduled.id, id));
  const current = row?.payload;
  if (!current) throw new Error("Scheduled transfer not found.");
  const nextRun = status === "paused" ? "Paused by member" : "01 Mar 2025 · 08:00 EAT";
  const updated: ScheduledTransfer = { ...current, status, nextRun };
  await db.update(walletScheduled).set({ status, payload: updated }).where(eq(walletScheduled.id, id));
  const audit = await appendAudit(status === "paused" ? "Schedule paused" : "Schedule resumed", updated.ref, updated.title);
  return { schedule: updated, audit };
}

/** Request an admin-configurable wallet limit change (audit-logged). */
export async function requestLimitChange(input: {
  dailyTransferCapKes: number;
  maxBalanceKes: number;
  reason: string;
}): Promise<{ ref: string; audit: WalletAuditItem }> {
  await wait(440);
  const ref = `WM-LIM-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 899)}`;
  const audit = await appendAudit(
    "Limit change requested",
    ref,
    `Requested daily KES ${input.dailyTransferCapKes.toLocaleString("en-KE")} / max bal KES ${input.maxBalanceKes.toLocaleString("en-KE")}. Admin co-sign queued [SIMULATED].`,
  );
  return { ref, audit };
}

/** Update withdrawal whitelist or submit 4-eyes PIN / 2FA security request (never stores raw PIN/2FA). */
export async function updateWalletSecurity(input: {
  action: "whitelist" | "pin-change" | "two-factor";
  whitelistOnly?: boolean;
  reason?: string;
}): Promise<{ ref: string; whitelistOnly?: boolean; audit: WalletAuditItem }> {
  await wait(420);
  const ref = `WM-SEC-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 899)}`;
  if (input.action === "whitelist") {
    const val = Boolean(input.whitelistOnly);
    await db.update(walletStateTable).set({ whitelistOnly: val, updatedAt: new Date() }).where(eq(walletStateTable.id, WALLET_ID));
    const audit = await appendAudit("Whitelist setting updated", ref, `Withdrawal whitelist ${val ? "enabled" : "relaxed"}.`);
    return { ref, whitelistOnly: val, audit };
  }
  if (input.action === "pin-change") {
    const audit = await appendAudit("Wallet PIN change requested", ref, `4-eyes admin co-sign queued (${input.reason?.trim() || "routine"}). PIN not stored [SIMULATED].`);
    return { ref, audit };
  }
  const audit = await appendAudit("2FA verification refreshed", ref, "TOTP 30s wallet transfer challenge verified [SIMULATED].");
  return { ref, audit };
}
