import { eq, sql } from "drizzle-orm";
import { db } from "@/job-dashboard/db";
import { financeAlerts, financeLoans, financeTransactions } from "@/job-dashboard/db/schema";
import {
  advanceEligibility,
  financeAlerts as mockAlerts,
  financeLoans as mockLoans,
  financeSummary,
  financeTransactions as mockTransactions,
  repaymentCurve,
  sosFundState,
  virtualAccount,
  walletFlow,
  walletState,
} from "@/job-dashboard/data/finance";
import type { FinanceAlert, FinanceTransaction } from "@/job-dashboard/data/finance";
import { formatEat } from "@/job-dashboard/services/employers";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

type FinanceLoansRead = typeof mockLoans;

async function ensureSeed(): Promise<void> {
  const [txCount] = await db.select({ count: sql<number>`count(*)::int` }).from(financeTransactions);
  if ((txCount?.count ?? 0) === 0) {
    await db
      .insert(financeTransactions)
      .values(mockTransactions.map((tx) => ({ ...tx, amountKes: Math.round(tx.amountKes) })))
      .onConflictDoNothing();
  }

  const [loanCount] = await db.select({ count: sql<number>`count(*)::int` }).from(financeLoans);
  if ((loanCount?.count ?? 0) === 0) {
    await db
      .insert(financeLoans)
      .values(mockLoans.map((loan) => ({ id: loan.id, ref: loan.ref, contractType: loan.contractType, status: loan.status, principalKes: loan.principalKes, balanceKes: loan.balanceKes, payload: loan })))
      .onConflictDoNothing();
  }

  const [alertCount] = await db.select({ count: sql<number>`count(*)::int` }).from(financeAlerts);
  if ((alertCount?.count ?? 0) === 0) {
    await db
      .insert(financeAlerts)
      .values(mockAlerts.map((alert) => ({ id: alert.id, kind: alert.kind, title: alert.title, priority: alert.priority, read: alert.read, href: alert.href, amountKes: alert.amountKes ?? null, payload: alert })))
      .onConflictDoNothing();
  }
}

/** Read the complete financial cockpit bundle for F-1. */
export async function getFinanceBundle(): Promise<{
  summary: typeof financeSummary;
  wallet: typeof walletState;
  virtual: typeof virtualAccount;
  sosFund: typeof sosFundState;
  advances: typeof advanceEligibility;
  loans: FinanceLoansRead;
  transactions: FinanceTransaction[];
  alerts: FinanceAlert[];
  repaymentCurve: typeof repaymentCurve;
  walletFlow: typeof walletFlow;
  source: "database" | "mock";
}> {
  await wait(420);
  try {
    await ensureSeed();
    const [txRows, loanRows, alertRows] = await Promise.all([
      db.select({ payload: financeTransactions }).from(financeTransactions).orderBy(sql`${financeTransactions.createdAt} desc`),
      db.select({ payload: financeLoans.payload }).from(financeLoans).orderBy(sql`${financeLoans.createdAt} desc`),
      db.select({ payload: financeAlerts.payload }).from(financeAlerts).orderBy(sql`${financeAlerts.createdAt} desc`),
    ]);
    if (txRows.length === 0 || loanRows.length === 0) throw new Error("finance seed incomplete");
    return {
      summary: financeSummary,
      wallet: walletState,
      virtual: virtualAccount,
      sosFund: sosFundState,
      advances: advanceEligibility,
      loans: loanRows.map((row) => row.payload) as FinanceLoansRead,
      transactions: (txRows as unknown as { payload: FinanceTransaction }[]).map((row) => row.payload),
      alerts: alertRows.map((row) => row.payload),
      repaymentCurve,
      walletFlow,
      source: "database",
    };
  } catch {
    return {
      summary: financeSummary,
      wallet: walletState,
      virtual: virtualAccount,
      sosFund: sosFundState,
      advances: advanceEligibility,
      loans: mockLoans,
      transactions: mockTransactions,
      alerts: mockAlerts,
      repaymentCurve,
      walletFlow,
      source: "mock",
    };
  }
}

export type MoneyMoveInput = {
  kind: "transfer" | "deposit" | "withdrawal" | "repay" | "advance";
  amountKes: number;
  source: string;
  destination: string;
  note?: string;
};

/** Post a money movement. SIMULATED rails — records a pending transaction + audit reference. */
export async function postMoneyMove(input: MoneyMoveInput): Promise<{ transaction: FinanceTransaction; ref: string }> {
  await wait(680);
  const at = formatEat(new Date());
  const serial = Math.floor(1000 + Math.random() * 8999);
  const ref = `WM-TXN-${new Date().getFullYear()}-${serial}`;
  const titles: Record<MoneyMoveInput["kind"], string> = {
    transfer: "Wallet transfer",
    deposit: "Deposit to wallet",
    withdrawal: "Withdrawal request",
    repay: "Loan repayment",
    advance: "Quick advance request",
  };
  const signed = input.kind === "deposit" || input.kind === "advance" ? input.amountKes : -input.amountKes;

  const transaction: FinanceTransaction = {
    id: `tx-new-${serial}`,
    at,
    type: input.kind === "repay" ? "repayment" : input.kind === "advance" ? "advance" : input.kind,
    title: titles[input.kind],
    counterparty: input.destination,
    amountKes: signed,
    channel: input.source,
    status: input.kind === "repay" ? "completed" : "pending",
    balanceAfterKes: walletState.balanceKes + (input.kind === "repay" ? -input.amountKes : 0),
    ref,
    account: input.kind === "repay" ? "loan" : "wallet",
  };

  try {
    await db.insert(financeTransactions).values(transaction).onConflictDoNothing();
  } catch {
    // transaction is still returned to the session
  }

  return { transaction, ref };
}

/** Mark a finance alert read / unread. */
export async function setAlertRead(id: string, read: boolean): Promise<{ id: string; read: boolean }> {
  await wait(220);
  try {
    await db.update(financeAlerts).set({ read }).where(eq(financeAlerts.id, id));
  } catch {
    // state is tracked in the session
  }
  return { id, read };
}

/** Mark every finance alert read (bulk action). */
export async function markAllAlertsRead(): Promise<{ updated: number }> {
  await wait(280);
  try {
    await db.update(financeAlerts).set({ read: true });
    return { updated: mockAlerts.length };
  } catch {
    return { updated: mockAlerts.length };
  }
}
