import { eq, sql } from "drizzle-orm";
import { db } from "@/job-dashboard/db";
import { financeAdvanceAudit, financeAdvances, financeAdvanceSettings } from "@/job-dashboard/db/schema";
import {
  advanceAuditSeed,
  advanceProducts,
  advanceRecordsSeed,
  autoDeductSeed,
  computeAdvanceQuote,
  eligibilityProfile,
  formatDueOffset,
  guardrailRules,
  limitBoostItems,
  utilizationChart,
  type AdvanceAuditItem,
  type AdvanceChannel,
  type AdvanceProduct,
  type AdvanceProductKey,
  type AdvanceRecord,
  type AutoDeductConfig,
  type EligibilityProfile,
  type GuardrailRule,
  type LimitBoostItem,
} from "@/job-dashboard/data/advances";
import { formatEat } from "@/job-dashboard/services/employers";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const SETTINGS_ID = "default";

async function ensureSeed(): Promise<void> {
  const [countRow] = await db.select({ count: sql<number>`count(*)::int` }).from(financeAdvances);
  if ((countRow?.count ?? 0) === 0) {
    await db
      .insert(financeAdvances)
      .values(
        advanceRecordsSeed.map((record, index) => ({
          id: record.id,
          ref: record.ref,
          productKey: record.productKey,
          product: record.product,
          amountKes: record.amountKes,
          termMonths: record.termMonths,
          instalmentKes: record.instalmentKes,
          balanceKes: record.balanceKes,
          repaidKes: record.repaidKes,
          status: record.status,
          channel: record.channel,
          ledgerRef: record.ledgerRef,
          payload: record,
          sortOrder: index + 10,
        })),
      )
      .onConflictDoNothing();
  }

  const [setRow] = await db.select({ count: sql<number>`count(*)::int` }).from(financeAdvanceSettings);
  if ((setRow?.count ?? 0) === 0) {
    await db
      .insert(financeAdvanceSettings)
      .values({
        id: SETTINGS_ID,
        enabled: autoDeductSeed.enabled,
        primaryRail: autoDeductSeed.primaryRail,
        fallbackRail: autoDeductSeed.fallbackRail,
        reminderHoursBefore: autoDeductSeed.reminderHoursBefore,
        sweepOnPayday: autoDeductSeed.sweepOnPayday,
        lastRunAt: autoDeductSeed.lastRunAt,
        lastRunStatus: autoDeductSeed.lastRunStatus,
      })
      .onConflictDoNothing();
  }

  const [auditRow] = await db.select({ count: sql<number>`count(*)::int` }).from(financeAdvanceAudit);
  if ((auditRow?.count ?? 0) === 0) {
    await db
      .insert(financeAdvanceAudit)
      .values(
        advanceAuditSeed.map((entry) => ({
          id: entry.id,
          at: entry.at,
          actor: entry.actor,
          action: entry.action,
          ref: entry.ref,
          detail: entry.detail,
        })),
      )
      .onConflictDoNothing();
  }
}

async function appendAudit(action: string, ref: string, detail: string, actor = "Oscar Kipkania"): Promise<AdvanceAuditItem> {
  const entry: AdvanceAuditItem = {
    id: `aa-${Date.now()}-${Math.floor(10 + Math.random() * 89)}`,
    at: formatEat(new Date()),
    actor,
    action,
    ref,
    detail,
  };
  try {
    await ensureSeed();
    await db.insert(financeAdvanceAudit).values(entry).onConflictDoNothing();
  } catch {
    // Returned in-session if DB write fails
  }
  return entry;
}

export type AdvancesBundle = {
  eligibility: EligibilityProfile;
  products: AdvanceProduct[];
  advances: AdvanceRecord[];
  autoDeduct: AutoDeductConfig;
  guardrails: GuardrailRule[];
  boostItems: LimitBoostItem[];
  utilizationChart: typeof utilizationChart;
  audit: AdvanceAuditItem[];
  source: "database" | "mock";
  syncedAt: string;
};

/** Read the F-5 Advances & Quick Loans bundle. */
export async function getAdvancesBundle(): Promise<AdvancesBundle> {
  await wait(360);
  try {
    await ensureSeed();
    const [advRows, setRows, auditRows] = await Promise.all([
      db
        .select({ payload: financeAdvances.payload })
        .from(financeAdvances)
        .orderBy(sql`${financeAdvances.sortOrder} asc, ${financeAdvances.createdAt} desc`),
      db.select().from(financeAdvanceSettings).where(eq(financeAdvanceSettings.id, SETTINGS_ID)),
      db.select().from(financeAdvanceAudit).orderBy(sql`${financeAdvanceAudit.createdAt} desc`),
    ]);
    if (advRows.length === 0) throw new Error("advances seed empty");

    const cfg = setRows[0];
    const autoDeduct: AutoDeductConfig = cfg
      ? {
          enabled: cfg.enabled,
          primaryRail: cfg.primaryRail as AdvanceChannel,
          fallbackRail: cfg.fallbackRail as AdvanceChannel,
          reminderHoursBefore: cfg.reminderHoursBefore,
          sweepOnPayday: cfg.sweepOnPayday,
          paydayLabel: autoDeductSeed.paydayLabel,
          lastRunAt: cfg.lastRunAt,
          lastRunStatus: cfg.lastRunStatus as AutoDeductConfig["lastRunStatus"],
        }
      : autoDeductSeed;

    return {
      eligibility: eligibilityProfile,
      products: advanceProducts,
      advances: advRows.map((row) => row.payload),
      autoDeduct,
      guardrails: guardrailRules,
      boostItems: limitBoostItems,
      utilizationChart,
      audit: auditRows.length
        ? auditRows.map((row) => ({
            id: row.id,
            at: row.at,
            actor: row.actor,
            action: row.action,
            ref: row.ref,
            detail: row.detail,
          }))
        : advanceAuditSeed,
      source: "database",
      syncedAt: formatEat(new Date()),
    };
  } catch {
    return {
      eligibility: eligibilityProfile,
      products: advanceProducts,
      advances: advanceRecordsSeed,
      autoDeduct: autoDeductSeed,
      guardrails: guardrailRules,
      boostItems: limitBoostItems,
      utilizationChart,
      audit: advanceAuditSeed,
      source: "mock",
      syncedAt: formatEat(new Date()),
    };
  }
}

export function computeAvailableCeiling(records: AdvanceRecord[]): {
  fundedBalanceKes: number;
  activeFundedCount: number;
  availableLimitKes: number;
} {
  const fundedStatuses = new Set(["disbursed", "repaying", "overdue"]);
  const funded = records.filter((item) => fundedStatuses.has(item.status));
  const fundedBalanceKes = funded.reduce((sum, item) => sum + item.balanceKes, 0);
  const availableLimitKes = Math.max(0, eligibilityProfile.grossCeilingKes - fundedBalanceKes);
  return { fundedBalanceKes, activeFundedCount: funded.length, availableLimitKes };
}

/** Submit a new advance application → enters status `applied` (under review). PIN/2FA are never stored. */
export async function applyForAdvance(input: {
  productKey: AdvanceProductKey;
  amountKes: number;
  termMonths: number;
  purpose: string;
  channel: AdvanceChannel;
  autoDeduct: boolean;
}): Promise<{ advance: AdvanceRecord; audit: AdvanceAuditItem }> {
  await wait(540);
  const product = advanceProducts.find((p) => p.key === input.productKey);
  if (!product) throw new Error("Choose a valid advance product.");
  if (input.amountKes < product.minKes) throw new Error(`Minimum for ${product.name} is KES ${product.minKes.toLocaleString("en-KE")}.`);
  if (input.amountKes > product.maxKes) throw new Error(`Maximum for ${product.name} is KES ${product.maxKes.toLocaleString("en-KE")}.`);

  let existing: AdvanceRecord[] = advanceRecordsSeed;
  try {
    await ensureSeed();
    const rows = await db.select({ payload: financeAdvances.payload }).from(financeAdvances);
    if (rows.length) existing = rows.map((r) => r.payload);
  } catch {
    // Use seed baseline
  }

  const { activeFundedCount, availableLimitKes } = computeAvailableCeiling(existing);
  const effectiveCap = Math.min(product.eligibleMaxKes, availableLimitKes);
  if (activeFundedCount >= eligibilityProfile.maxActiveFunded) {
    throw new Error(`Guardrail reached: max ${eligibilityProfile.maxActiveFunded} active funded advances allowed.`);
  }
  if (input.amountKes > effectiveCap) {
    throw new Error(`Exceeds your available eligibility ceiling of KES ${effectiveCap.toLocaleString("en-KE")}.`);
  }

  const quote = computeAdvanceQuote(product, input.amountKes, input.termMonths);
  const now = formatEat(new Date());
  const serial = Math.floor(1000 + Math.random() * 8999);
  const year = new Date().getFullYear();
  const ref = `WM-ADV-${year}-${serial}`;
  const ledgerRef = `LDG-${year}-${serial}`;

  const advance: AdvanceRecord = {
    id: `adv-new-${serial}`,
    ref,
    ledgerRef,
    memberId: eligibilityProfile.memberId,
    productKey: product.key,
    product: product.name,
    amountKes: quote.amountKes,
    feeKes: quote.feeKes,
    interestKes: quote.interestKes,
    totalRepayableKes: quote.totalRepayableKes,
    termMonths: quote.termMonths,
    termLabel: product.key === "salary" ? "≤ 30 days" : `${quote.termMonths} month${quote.termMonths > 1 ? "s" : ""}`,
    instalmentKes: quote.instalmentKes,
    appliedAt: now,
    disbursedAt: null,
    nextDue: quote.firstDueDate,
    balanceKes: quote.totalRepayableKes,
    repaidKes: 0,
    status: "applied",
    channel: input.channel,
    purpose: input.purpose.trim(),
    autoDeduct: input.autoDeduct,
    schedule: quote.schedule.map((row) => ({ ...row, status: "scheduled" })),
    repayments: [],
    audit: [{ at: now, actor: "Oscar Kipkania", text: `Submitted ${product.name} (KES ${quote.amountKes.toLocaleString("en-KE")}) → ${input.channel}. PIN & 2FA verified.` }],
  };

  try {
    await db
      .insert(financeAdvances)
      .values({
        id: advance.id,
        ref: advance.ref,
        productKey: advance.productKey,
        product: advance.product,
        amountKes: advance.amountKes,
        termMonths: advance.termMonths,
        instalmentKes: advance.instalmentKes,
        balanceKes: advance.balanceKes,
        repaidKes: 0,
        status: advance.status,
        channel: advance.channel,
        ledgerRef: advance.ledgerRef,
        payload: advance,
        sortOrder: 1,
      })
      .onConflictDoNothing();
  } catch {
    // Still return in-session record
  }

  const audit = await appendAudit(
    "Advance applied",
    ref,
    `${product.name} KES ${quote.amountKes.toLocaleString("en-KE")} (${quote.termMonths}mo) → ${input.channel} [SIMULATED].`,
  );
  return { advance, audit };
}

/** Repay an active/overdue advance (partial or full). */
export async function repayAdvance(input: {
  id: string;
  amountKes: number;
  channel: AdvanceChannel;
}): Promise<{ advance: AdvanceRecord; txRef: string; audit: AdvanceAuditItem }> {
  await wait(480);
  await ensureSeed();
  const [row] = await db.select({ payload: financeAdvances.payload }).from(financeAdvances).where(eq(financeAdvances.id, input.id));
  const current = row?.payload;
  if (!current) throw new Error("Advance record not found.");
  if (current.balanceKes <= 0 || current.status === "settled" || current.status === "cancelled") {
    throw new Error("This advance has no remaining balance.");
  }
  if (input.amountKes < 100) throw new Error("Minimum repayment is KES 100.");
  if (input.amountKes > current.balanceKes) {
    throw new Error(`Amount exceeds remaining balance of KES ${current.balanceKes.toLocaleString("en-KE")}.`);
  }

  const at = formatEat(new Date());
  const serial = Math.floor(1000 + Math.random() * 8999);
  const txRef = `WM-TXN-${new Date().getFullYear()}-${serial}`;
  const nextBalance = current.balanceKes - input.amountKes;
  const nextRepaid = current.repaidKes + input.amountKes;
  const isSettled = nextBalance === 0;

  let paidPool = nextRepaid;
  const schedule = current.schedule.map((period) => {
    if (isSettled || paidPool >= period.totalKes) {
      paidPool = Math.max(0, paidPool - period.totalKes);
      return { ...period, status: "paid" as const };
    }
    return { ...period, status: current.status === "overdue" ? ("overdue" as const) : ("due" as const) };
  });

  const nextStatus = isSettled ? ("settled" as const) : ("repaying" as const);
  const updated: AdvanceRecord = {
    ...current,
    balanceKes: nextBalance,
    repaidKes: nextRepaid,
    status: nextStatus,
    daysOverdue: isSettled ? 0 : current.daysOverdue,
    nextDue: isSettled ? `Settled ${at.split(" · ")[0]}` : schedule.find((s) => s.status !== "paid")?.dueDate ?? current.nextDue,
    schedule,
    repayments: [
      {
        id: `rp-${serial}`,
        at,
        amountKes: input.amountKes,
        channel: input.channel,
        ref: txRef,
        balanceAfterKes: nextBalance,
        status: "simulated",
      },
      ...current.repayments,
    ],
    audit: [
      ...current.audit,
      { at, actor: "Oscar Kipkania", text: `Repayment KES ${input.amountKes.toLocaleString("en-KE")} via ${input.channel} (${txRef}). Balance KES ${nextBalance.toLocaleString("en-KE")}.` },
    ],
  };

  await db
    .update(financeAdvances)
    .set({ balanceKes: nextBalance, repaidKes: nextRepaid, status: nextStatus, payload: updated })
    .where(eq(financeAdvances.id, updated.id));

  const audit = await appendAudit(
    isSettled ? "Advance settled" : "Advance repayment",
    updated.ref,
    `KES ${input.amountKes.toLocaleString("en-KE")} via ${input.channel} (${txRef}) · bal KES ${nextBalance.toLocaleString("en-KE")} [SIMULATED].`,
  );
  return { advance: updated, txRef, audit };
}

/** Restructure an active/overdue advance term (1–3 extra months). */
export async function restructureAdvance(input: {
  id: string;
  newTermMonths: number;
  reason: string;
}): Promise<{ advance: AdvanceRecord; ref: string; audit: AdvanceAuditItem }> {
  await wait(520);
  await ensureSeed();
  const [row] = await db.select({ payload: financeAdvances.payload }).from(financeAdvances).where(eq(financeAdvances.id, input.id));
  const current = row?.payload;
  if (!current) throw new Error("Advance record not found.");
  if (current.status === "settled" || current.status === "cancelled") {
    throw new Error("Settled or cancelled advances cannot be restructured.");
  }

  const at = formatEat(new Date());
  const rstRef = `WM-RST-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 899)}`;
  const newInstalment = Math.ceil(current.balanceKes / input.newTermMonths);
  let rem = current.balanceKes;
  const newSchedule = Array.from({ length: input.newTermMonths }, (_, idx) => {
    const isLast = idx === input.newTermMonths - 1;
    const total = isLast ? rem : newInstalment;
    rem -= total;
    return {
      period: idx + 1,
      dueDate: formatDueOffset(idx + 1),
      principalKes: total,
      feeInterestKes: 0,
      totalKes: total,
      status: idx === 0 ? ("due" as const) : ("scheduled" as const),
    };
  });

  const updated: AdvanceRecord = {
    ...current,
    termMonths: input.newTermMonths,
    termLabel: `${input.newTermMonths} mo (restructured)`,
    instalmentKes: newInstalment,
    status: "repaying",
    daysOverdue: 0,
    nextDue: newSchedule[0]?.dueDate ?? current.nextDue,
    schedule: newSchedule,
    audit: [
      ...current.audit,
      { at, actor: "Oscar Kipkania", text: `Restructured (${rstRef}) to ${input.newTermMonths}mo × KES ${newInstalment.toLocaleString("en-KE")}. Reason: ${input.reason.trim()}` },
    ],
  };

  await db
    .update(financeAdvances)
    .set({ termMonths: updated.termMonths, instalmentKes: updated.instalmentKes, status: updated.status, payload: updated })
    .where(eq(financeAdvances.id, updated.id));

  const audit = await appendAudit(
    "Advance restructured",
    updated.ref,
    `${rstRef} · ${input.newTermMonths}mo × KES ${newInstalment.toLocaleString("en-KE")} · 2FA verified [SIMULATED].`,
  );
  return { advance: updated, ref: rstRef, audit };
}

/** Transition an applied/approved advance forward or cancel an unfunded application. */
export async function transitionAdvanceStatus(input: {
  id: string;
  action: "approve" | "disburse" | "cancel";
  reason?: string;
}): Promise<{ advance: AdvanceRecord; audit: AdvanceAuditItem }> {
  await wait(440);
  await ensureSeed();
  const [row] = await db.select({ payload: financeAdvances.payload }).from(financeAdvances).where(eq(financeAdvances.id, input.id));
  const current = row?.payload;
  if (!current) throw new Error("Advance record not found.");

  const at = formatEat(new Date());
  let updated: AdvanceRecord;
  let actionLabel: string;
  let detail: string;

  if (input.action === "approve") {
    if (current.status !== "applied") throw new Error("Only under-review applications can be approved.");
    updated = {
      ...current,
      status: "approved",
      audit: [...current.audit, { at, actor: "Mercy Wanjiru · Credit", text: "Simulated fast-track approval granted." }],
    };
    actionLabel = "Advance approved";
    detail = `KES ${current.amountKes.toLocaleString("en-KE")} approved for ${current.channel} [SIMULATED].`;
  } else if (input.action === "disburse") {
    if (current.status !== "applied" && current.status !== "approved") {
      throw new Error("Only under-review or approved advances can be disbursed.");
    }
    updated = {
      ...current,
      status: "disbursed",
      disbursedAt: at,
      schedule: current.schedule.map((rowItem, i) => ({ ...rowItem, status: i === 0 ? "due" : "scheduled" })),
      audit: [...current.audit, { at, actor: "Treasury", text: `Disbursed KES ${current.amountKes.toLocaleString("en-KE")} to ${current.channel} (${current.ledgerRef}) [SIMULATED].` }],
    };
    actionLabel = "Advance disbursed";
    detail = `KES ${current.amountKes.toLocaleString("en-KE")} posted to ${current.channel} (${current.ledgerRef}) [SIMULATED].`;
  } else {
    if (current.status !== "applied" && current.status !== "approved") {
      throw new Error("Disbursed advances cannot be cancelled — use Repay.");
    }
    const reason = (input.reason ?? "Withdrawn by applicant").trim();
    updated = {
      ...current,
      status: "cancelled",
      balanceKes: 0,
      nextDue: `Cancelled ${at.split(" · ")[0]}`,
      audit: [...current.audit, { at, actor: "Oscar Kipkania", text: `Application cancelled. Reason: ${reason}` }],
    };
    actionLabel = "Advance cancelled";
    detail = `Cancelled before disbursement. Reason: ${reason}`;
  }

  await db
    .update(financeAdvances)
    .set({ status: updated.status, balanceKes: updated.balanceKes, payload: updated })
    .where(eq(financeAdvances.id, updated.id));

  const audit = await appendAudit(actionLabel, updated.ref, detail);
  return { advance: updated, audit };
}

/** Update the auto-deduct mandate configuration for advances. */
export async function updateAutoDeductConfig(input: {
  enabled: boolean;
  primaryRail: AdvanceChannel;
  fallbackRail: AdvanceChannel;
  reminderHoursBefore: number;
  sweepOnPayday: boolean;
}): Promise<{ autoDeduct: AutoDeductConfig; audit: AdvanceAuditItem }> {
  await wait(380);
  const at = formatEat(new Date());
  const autoDeduct: AutoDeductConfig = {
    enabled: input.enabled,
    primaryRail: input.primaryRail,
    fallbackRail: input.fallbackRail,
    reminderHoursBefore: input.reminderHoursBefore,
    sweepOnPayday: input.sweepOnPayday,
    paydayLabel: autoDeductSeed.paydayLabel,
    lastRunAt: at,
    lastRunStatus: input.enabled ? "pending" : "paused",
  };

  try {
    await ensureSeed();
    await db
      .insert(financeAdvanceSettings)
      .values({
        id: SETTINGS_ID,
        enabled: autoDeduct.enabled,
        primaryRail: autoDeduct.primaryRail,
        fallbackRail: autoDeduct.fallbackRail,
        reminderHoursBefore: autoDeduct.reminderHoursBefore,
        sweepOnPayday: autoDeduct.sweepOnPayday,
        lastRunAt: autoDeduct.lastRunAt,
        lastRunStatus: autoDeduct.lastRunStatus,
      })
      .onConflictDoUpdate({
        target: financeAdvanceSettings.id,
        set: {
          enabled: autoDeduct.enabled,
          primaryRail: autoDeduct.primaryRail,
          fallbackRail: autoDeduct.fallbackRail,
          reminderHoursBefore: autoDeduct.reminderHoursBefore,
          sweepOnPayday: autoDeduct.sweepOnPayday,
          lastRunAt: autoDeduct.lastRunAt,
          lastRunStatus: autoDeduct.lastRunStatus,
          updatedAt: new Date(),
        },
      });
  } catch {
    // Still returned in-session
  }

  const audit = await appendAudit(
    input.enabled ? "Auto-deduct enabled" : "Auto-deduct paused",
    eligibilityProfile.memberId,
    `${input.primaryRail} (fallback ${input.fallbackRail}) · remind ${input.reminderHoursBefore}h prior.`,
  );
  return { autoDeduct, audit };
}
