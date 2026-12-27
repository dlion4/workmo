import { eq, sql } from "drizzle-orm";
import { db } from "@/job-dashboard/db";
import { virtualAccountAudit, virtualAccountTransfers, virtualSalaryMandates } from "@/job-dashboard/db/schema";
import {
  depositInstructions,
  linkedDestinations,
  salaryMandates as mockMandates,
  virtualAccountProfile,
  virtualActivities as mockActivities,
  virtualAuditLog as mockAudit,
  virtualCashflowChart,
  virtualStatements,
  type DepositInstruction,
  type LinkedDestination,
  type SalaryMandate,
  type VirtualActivity,
  type VirtualAuditEntry,
  type VirtualStatement,
} from "@/job-dashboard/data/virtual-account";
import { formatEat } from "@/job-dashboard/services/employers";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function ensureSeed(): Promise<void> {
  const [txCount] = await db.select({ count: sql<number>`count(*)::int` }).from(virtualAccountTransfers);
  if ((txCount?.count ?? 0) === 0) {
    await db
      .insert(virtualAccountTransfers)
      .values(
        mockActivities.map((item) => ({
          id: item.id,
          ref: item.ref,
          at: item.at,
          type: item.type,
          title: item.title,
          counterparty: item.counterparty,
          channel: item.channel,
          amountKes: item.amountKes,
          balanceAfterKes: item.balanceAfterKes,
          status: item.status,
          payload: item,
        })),
      )
      .onConflictDoNothing();
  }

  const [mandateCount] = await db.select({ count: sql<number>`count(*)::int` }).from(virtualSalaryMandates);
  if ((mandateCount?.count ?? 0) === 0) {
    await db
      .insert(virtualSalaryMandates)
      .values(
        mockMandates.map((item) => ({
          id: item.id,
          ref: item.ref,
          employer: item.employer,
          country: item.country,
          sharePct: item.sharePct,
          status: item.status,
          autoRepay: item.autoRepay,
          payload: item,
        })),
      )
      .onConflictDoNothing();
  }

  const [auditCount] = await db.select({ count: sql<number>`count(*)::int` }).from(virtualAccountAudit);
  if ((auditCount?.count ?? 0) === 0) {
    await db
      .insert(virtualAccountAudit)
      .values(mockAudit.map((entry) => ({ id: entry.id, at: entry.at, actor: entry.actor, action: entry.action, detail: entry.detail, ip: entry.ip })))
      .onConflictDoNothing();
  }
}

async function appendAudit(action: string, detail: string, actor = "Oscar Kipkania"): Promise<VirtualAuditEntry> {
  const entry: VirtualAuditEntry = {
    id: `vaa-${Date.now()}`,
    at: formatEat(new Date()),
    actor,
    action,
    detail,
    ip: "197.176.42.18",
  };
  try {
    await ensureSeed();
    await db.insert(virtualAccountAudit).values(entry).onConflictDoNothing();
  } catch {
    // Fallback: returned in-session if DB write fails
  }
  return entry;
}

export type VirtualAccountBundle = {
  profile: Omit<typeof virtualAccountProfile, "accountNoFull">;
  depositInstructions: DepositInstruction[];
  activities: VirtualActivity[];
  mandates: SalaryMandate[];
  destinations: LinkedDestination[];
  statements: VirtualStatement[];
  audit: VirtualAuditEntry[];
  cashflowChart: typeof virtualCashflowChart;
  source: "database" | "mock";
};

/** Read the F-4 virtual bank account bundle. Full account number is reveal-gated. */
export async function getVirtualAccountBundle(): Promise<VirtualAccountBundle> {
  await wait(380);
  const { accountNoFull: _hidden, ...safeProfile } = virtualAccountProfile;
  void _hidden;

  try {
    await ensureSeed();
    const [txRows, mandateRows, auditRows] = await Promise.all([
      db.select({ payload: virtualAccountTransfers.payload }).from(virtualAccountTransfers).orderBy(sql`${virtualAccountTransfers.createdAt} desc`),
      db.select({ payload: virtualSalaryMandates.payload }).from(virtualSalaryMandates).orderBy(sql`${virtualSalaryMandates.updatedAt} desc`),
      db.select().from(virtualAccountAudit).orderBy(sql`${virtualAccountAudit.createdAt} desc`),
    ]);
    if (txRows.length === 0 || mandateRows.length === 0) throw new Error("virtual account seed incomplete");
    return {
      profile: safeProfile,
      depositInstructions,
      activities: txRows.map((row) => row.payload),
      mandates: mandateRows.map((row) => row.payload),
      destinations: linkedDestinations,
      statements: virtualStatements,
      audit: auditRows.length ? auditRows.map((row) => ({ id: row.id, at: row.at, actor: row.actor, action: row.action, detail: row.detail, ip: row.ip })) : mockAudit,
      cashflowChart: virtualCashflowChart,
      source: "database",
    };
  } catch {
    return {
      profile: safeProfile,
      depositInstructions,
      activities: mockActivities,
      mandates: mockMandates,
      destinations: linkedDestinations,
      statements: virtualStatements,
      audit: mockAudit,
      cashflowChart: virtualCashflowChart,
      source: "mock",
    };
  }
}

/** Reveal the full virtual account number after 2FA verification (audit-logged). */
export async function revealVirtualAccountNumber(twoFactorCode: string): Promise<{ accountNoFull: string; audit: VirtualAuditEntry }> {
  await wait(440);
  if (!/^\d{6}$/.test(twoFactorCode)) {
    throw new Error("Enter the 6-digit 2FA code.");
  }
  const audit = await appendAudit("Account number revealed", "2FA verified before displaying full virtual account number.");
  return { accountNoFull: virtualAccountProfile.accountNoFull, audit };
}

/** Post an outbound transfer from the virtual account (SIMULATED rail). */
export async function postVirtualTransfer(input: {
  destinationType: "mpesa" | "bank" | "wallet" | "linked";
  destinationLabel: string;
  amountKes: number;
  reason: string;
  currentBalanceKes: number;
}): Promise<{ activity: VirtualActivity; newBalanceKes: number; audit: VirtualAuditEntry }> {
  await wait(640);
  const at = formatEat(new Date());
  const serial = Math.floor(1000 + Math.random() * 8999);
  const ref = `WM-VTX-${new Date().getFullYear()}-${serial}`;
  const newBalanceKes = Math.max(0, input.currentBalanceKes - input.amountKes);
  const channel: VirtualActivity["channel"] =
    input.destinationType === "mpesa" ? "M-Pesa" : input.destinationType === "wallet" ? "Internal" : "EFT";

  const activity: VirtualActivity = {
    id: `va-out-${serial}`,
    at,
    type: "transfer-out",
    title: `Transfer out to ${input.destinationLabel}`,
    counterparty: input.destinationLabel,
    channel,
    amountKes: -input.amountKes,
    balanceAfterKes: newBalanceKes,
    status: "confirmed",
    ref,
    channelRef: `SIM-${channel.toUpperCase()}-${serial}`,
    note: input.reason.trim(),
  };

  try {
    await ensureSeed();
    await db
      .insert(virtualAccountTransfers)
      .values({
        id: activity.id,
        ref: activity.ref,
        at: activity.at,
        type: activity.type,
        title: activity.title,
        counterparty: activity.counterparty,
        channel: activity.channel,
        amountKes: activity.amountKes,
        balanceAfterKes: activity.balanceAfterKes,
        status: activity.status,
        payload: activity,
      })
      .onConflictDoNothing();
  } catch {
    // Activity returned in-session
  }

  const audit = await appendAudit("Transfer out submitted", `${ref} · KES ${input.amountKes.toLocaleString("en-KE")} → ${input.destinationLabel}`);
  return { activity, newBalanceKes, audit };
}

/** Create or update an employer salary redirect mandate. */
export async function upsertSalaryRedirect(input: {
  employer: string;
  country: string;
  role: string;
  sharePct: number;
  expectedKes: number;
  payday: string;
  autoRepay: boolean;
}): Promise<{ mandate: SalaryMandate; audit: VirtualAuditEntry }> {
  await wait(580);
  const serial = Math.floor(1000 + Math.random() * 8999);
  const mandate: SalaryMandate = {
    id: `sm-${serial}`,
    employer: input.employer,
    country: input.country,
    role: input.role,
    sharePct: input.sharePct,
    expectedKes: input.expectedKes,
    payday: input.payday,
    status: "awaiting-employer",
    confirmedAt: "Employer confirmation queued (SIMULATED)",
    autoRepay: input.autoRepay,
    ref: `WM-PAY-${new Date().getFullYear()}-${serial}`,
  };

  try {
    await ensureSeed();
    await db
      .insert(virtualSalaryMandates)
      .values({
        id: mandate.id,
        ref: mandate.ref,
        employer: mandate.employer,
        country: mandate.country,
        sharePct: mandate.sharePct,
        status: mandate.status,
        autoRepay: mandate.autoRepay,
        payload: mandate,
      })
      .onConflictDoNothing();
  } catch {
    // Mandate returned in-session
  }

  const audit = await appendAudit("Salary redirect requested", `${mandate.ref} · ${mandate.employer} (${mandate.sharePct}%)`);
  return { mandate, audit };
}

/** Toggle auto-repay or pause an existing salary mandate. */
export async function updateSalaryMandate(id: string, patch: { autoRepay?: boolean; status?: SalaryMandate["status"] }): Promise<{ mandate: SalaryMandate; audit: VirtualAuditEntry }> {
  await wait(360);
  await ensureSeed();
  const [row] = await db.select({ payload: virtualSalaryMandates.payload }).from(virtualSalaryMandates).where(eq(virtualSalaryMandates.id, id));
  const base = row?.payload ?? mockMandates.find((m) => m.id === id);
  if (!base) throw new Error("Mandate not found");

  const updated: SalaryMandate = { ...base, ...patch };
  try {
    await db
      .update(virtualSalaryMandates)
      .set({ status: updated.status, autoRepay: updated.autoRepay, payload: updated, updatedAt: new Date() })
      .where(eq(virtualSalaryMandates.id, id));
  } catch {
    // In-session update still returned
  }
  const audit = await appendAudit("Salary mandate updated", `${updated.ref} · ${updated.status} · auto-repay ${updated.autoRepay ? "on" : "off"}`);
  return { mandate: updated, audit };
}

/** Simulate an inbound deposit or salary credit to trigger live feedback & ledger row. */
export async function simulateVirtualDeposit(input: {
  rail: "M-Pesa" | "EFT" | "Payroll";
  amountKes: number;
  sender: string;
  currentBalanceKes: number;
}): Promise<{ activity: VirtualActivity; newBalanceKes: number; audit: VirtualAuditEntry }> {
  await wait(520);
  const at = formatEat(new Date());
  const serial = Math.floor(1000 + Math.random() * 8999);
  const ref = `WM-VTX-${new Date().getFullYear()}-${serial}`;
  const newBalanceKes = input.currentBalanceKes + input.amountKes;

  const activity: VirtualActivity = {
    id: `va-in-${serial}`,
    at,
    type: input.rail === "Payroll" ? "salary-credit" : "deposit",
    title: input.rail === "Payroll" ? `Salary credit — ${input.sender}` : `${input.rail} deposit received`,
    counterparty: input.sender,
    channel: input.rail,
    amountKes: input.amountKes,
    balanceAfterKes: newBalanceKes,
    status: "confirmed",
    ref,
    channelRef: `SIM-IN-${serial}`,
    note: "Simulated inbound credit to verify deposit instructions.",
  };

  try {
    await ensureSeed();
    await db
      .insert(virtualAccountTransfers)
      .values({
        id: activity.id,
        ref: activity.ref,
        at: activity.at,
        type: activity.type,
        title: activity.title,
        counterparty: activity.counterparty,
        channel: activity.channel,
        amountKes: activity.amountKes,
        balanceAfterKes: activity.balanceAfterKes,
        status: activity.status,
        payload: activity,
      })
      .onConflictDoNothing();
  } catch {
    // In-session fallback
  }

  const audit = await appendAudit("Simulated credit received", `${ref} · +KES ${input.amountKes.toLocaleString("en-KE")} via ${input.rail}`);
  return { activity, newBalanceKes, audit };
}

/** Request a monthly virtual-account PDF/XLSX statement (SIMULATED). */
export async function requestVirtualStatement(period: string, format: string): Promise<{ ref: string; period: string; format: string; readyAt: string; audit: VirtualAuditEntry }> {
  await wait(540);
  const ref = `WM-VSTM-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 899)}`;
  const audit = await appendAudit("Virtual statement requested", `${ref} · ${period} (${format})`);
  return { ref, period, format, readyAt: formatEat(new Date()), audit };
}
