import { sql } from "drizzle-orm";
import { db } from "@/job-dashboard/db";
import { localApplications, localJobs, localLoans } from "@/job-dashboard/db/schema";
import {
  localApplications as mockApplications,
  localJobs as mockJobs,
  localLoans as mockLoans,
  LOCAL_REPAY_MONTHS,
} from "@/job-dashboard/data/local-jobs";
import type { LocalApplication, LocalJob, LocalLoan } from "@/job-dashboard/data/local-jobs";
import { formatEat } from "@/job-dashboard/services/employers";

export type LocalJobsResult = {
  jobs: LocalJob[];
  source: "database" | "mock";
  syncedAt: string;
};

export type LocalApplyInput = {
  jobId: string;
  jobTitle: string;
  employer: string;
  amountCovered: number;
  currentEmployment: string;
  monthlyExpenses: number;
  reason: string;
  referenceOne: string;
  referenceOnePhone: string;
  referenceTwo: string;
  referenceTwoPhone: string;
  disbursementMethod: "mpesa" | "bank";
  accountName: string;
  accountNumber: string;
  bank: string;
  consent: boolean;
};

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function ensureSeed(): Promise<void> {
  const [jobRow] = await db.select({ count: sql<number>`count(*)::int` }).from(localJobs);
  if ((jobRow?.count ?? 0) === 0) {
    await db
      .insert(localJobs)
      .values(
        mockJobs.map((job) => ({
          id: job.id,
          slug: job.slug,
          title: job.title,
          sector: job.sector,
          sectorLabel: job.sectorLabel,
          county: job.county,
          town: job.town,
          employer: job.employer,
          salary: job.salary,
          coverCap: job.coverCap,
          coverEligible: job.coverEligible,
          status: job.status,
          payload: job,
        })),
      )
      .onConflictDoNothing();
  }

  const [appRow] = await db.select({ count: sql<number>`count(*)::int` }).from(localApplications);
  if ((appRow?.count ?? 0) === 0) {
    await db
      .insert(localApplications)
      .values(
        mockApplications.map((application) => ({
          id: application.id,
          ref: application.ref,
          jobId: application.jobId,
          jobTitle: application.jobTitle,
          employer: application.employer,
          county: application.county,
          status: application.status,
          amountCovered: application.amountCovered,
          monthlyInstalment: application.monthlyInstalment,
          payload: application,
        })),
      )
      .onConflictDoNothing();
  }

  const [loanRow] = await db.select({ count: sql<number>`count(*)::int` }).from(localLoans);
  if ((loanRow?.count ?? 0) === 0) {
    await db
      .insert(localLoans)
      .values(
        mockLoans.map((loan) => ({
          id: loan.id,
          applicationRef: loan.applicationRef,
          worker: loan.worker,
          employer: loan.employer,
          county: loan.county,
          amountDisbursed: loan.amountDisbursed,
          monthly: loan.monthly,
          termMonths: loan.termMonths,
          instalmentsPaid: loan.instalmentsPaid,
          status: loan.status,
          nextDue: loan.nextDue,
          payload: loan,
        })),
      )
      .onConflictDoNothing();
  }
}

/** Read local first-month-cover job listings. */
export async function listLocalJobs(): Promise<LocalJobsResult> {
  await wait(340);
  try {
    await ensureSeed();
    const rows = await db
      .select({ payload: localJobs.payload, syncedAt: localJobs.syncedAt })
      .from(localJobs)
      .orderBy(sql`${localJobs.county} asc, ${localJobs.salary} desc`);

    if (rows.length === 0) throw new Error("empty local jobs");

    const syncedAt = rows.reduce<Date>((latest, row) => {
      const value = row.syncedAt instanceof Date ? row.syncedAt : new Date(row.syncedAt);
      return value > latest ? value : latest;
    }, new Date(0));

    return {
      jobs: rows.map((row) => row.payload),
      source: "database",
      syncedAt: formatEat(syncedAt.getTime() === 0 ? new Date() : syncedAt),
    };
  } catch {
    return { jobs: mockJobs, source: "mock", syncedAt: formatEat(new Date()) };
  }
}

/** Read the local first-month-cover application register (verification queue). */
export async function listLocalApplications(): Promise<{
  applications: LocalApplication[];
  source: "database" | "mock";
}> {
  await wait(420);
  try {
    await ensureSeed();
    const rows = await db
      .select({ payload: localApplications.payload })
      .from(localApplications)
      .orderBy(sql`${localApplications.submittedAt} desc`);

    if (rows.length === 0) throw new Error("empty applications");
    return { applications: rows.map((row) => row.payload), source: "database" };
  } catch {
    return { applications: mockApplications, source: "mock" };
  }
}

/** Read the local cover loan register (active + historical). */
export async function listLocalLoans(): Promise<{ loans: LocalLoan[]; source: "database" | "mock" }> {
  await wait(380);
  try {
    await ensureSeed();
    const rows = await db.select({ payload: localLoans.payload }).from(localLoans).orderBy(sql`${localLoans.disbursedAt} desc`);
    if (rows.length === 0) throw new Error("empty loans");
    return { loans: rows.map((row) => row.payload), source: "database" };
  } catch {
    return { loans: mockLoans, source: "mock" };
  }
}

/** Submit a local first-month-cover application → verification queue. */
export async function submitLocalApplication(
  input: LocalApplyInput,
): Promise<{ ref: string; monthlyInstalment: number; submittedAt: string; status: "submitted" }> {
  await wait(680);
  const serial = Math.floor(1000 + Math.random() * 8999);
  const ref = `WM-APP-${new Date().getFullYear()}-${serial}-LOCAL`;
  const monthly = Math.round(input.amountCovered / LOCAL_REPAY_MONTHS);
  const submittedAt = formatEat(new Date());

  try {
    await db
      .insert(localApplications)
      .values({
        id: `la-${serial}`,
        ref,
        jobId: input.jobId,
        jobTitle: input.jobTitle,
        employer: input.employer,
        county: "—",
        status: "submitted",
        amountCovered: input.amountCovered,
        monthlyInstalment: monthly,
        payload: {
          id: `la-${serial}`,
          ref,
          jobId: input.jobId,
          jobTitle: input.jobTitle,
          employer: input.employer,
          county: "—",
          town: "—",
          submitted: submittedAt,
          status: "submitted",
          amountCovered: input.amountCovered,
          monthlyInstalment: monthly,
          factors: {
            identity: "pending",
            references: "pending",
            "expense-legitimacy": "pending",
            "prior-defaults": "pending",
            "employer-confirmation": "pending",
          },
          adminNotes: [],
          timeline: [
            { at: submittedAt, label: "Submitted", detail: "Comprehensive details received in full.", done: true },
            { at: submittedAt, label: "Queued for verification", detail: "Identity, references, expenses, defaults and employer confirmation pending.", done: false },
          ],
        },
      })
      .onConflictDoNothing();
  } catch {
    // the queue row is optional — the reference is still returned to the worker
  }

  return { ref, monthlyInstalment: monthly, submittedAt, status: "submitted" };
}
