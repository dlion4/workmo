import { eq, sql } from "drizzle-orm";
import { db } from "@/job-dashboard/db";
import { accountAuditTrail, accountChangeRequests, accountProfiles } from "@/job-dashboard/db/schema";
import {
  accountAudit,
  accountChangeRequests as mockRequests,
  employmentHistory,
  financeSummary,
  kycDocuments,
  moneyRouting,
  recruiterAttribution,
  workerProfile,
} from "@/job-dashboard/data/account";
import { consentLog, privacyFacts } from "@/job-dashboard/data/settings";
import type { AccountAudit, AccountChangeRequest, AccountChangeType, WorkerProfile } from "@/job-dashboard/data/account";
import { formatEat } from "@/job-dashboard/services/employers";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function ensureSeed(): Promise<void> {
  const [profileCount] = await db.select({ count: sql<number>`count(*)::int` }).from(accountProfiles);
  if ((profileCount?.count ?? 0) === 0) {
    await db.insert(accountProfiles).values({ id: workerProfile.id, payload: workerProfile }).onConflictDoNothing();
  }

  const [requestCount] = await db.select({ count: sql<number>`count(*)::int` }).from(accountChangeRequests);
  if ((requestCount?.count ?? 0) === 0) {
    await db
      .insert(accountChangeRequests)
      .values(
        mockRequests.map((request) => ({
          id: request.id,
          ref: request.ref,
          type: request.type,
          label: request.label,
          currentMasked: request.currentMasked,
          requestedMasked: request.requestedMasked,
          reason: request.reason,
          status: request.status,
          submittedAt: request.submittedAt,
          updatedAt: request.updatedAt,
          sla: request.sla,
          adminNote: request.adminNote,
          payload: request,
        })),
      )
      .onConflictDoNothing();
  }

  const [auditCount] = await db.select({ count: sql<number>`count(*)::int` }).from(accountAuditTrail);
  if ((auditCount?.count ?? 0) === 0) {
    await db
      .insert(accountAuditTrail)
      .values(accountAudit.map((entry) => ({ id: entry.id, at: entry.at, actor: entry.actor, action: entry.action, detail: entry.detail })))
      .onConflictDoNothing();
  }
}

function maskMobile(value: string): string {
  const digits = value.replace(/\D/g, "");
  const lastTwo = digits.slice(-2).padStart(2, "•");
  return `+254 7•• ••• •${lastTwo}`;
}

function maskBankAccount(bankName: string, value: string): string {
  const digits = value.replace(/\D/g, "");
  const lastFour = digits.slice(-4).padStart(4, "•");
  return `${bankName.trim()} · •••• ${lastFour}`;
}

async function appendAudit(action: string, detail: string): Promise<AccountAudit> {
  const entry: AccountAudit = { id: `aa-${Date.now()}`, at: formatEat(new Date()), actor: "Oscar Kipkania", action, detail };
  try {
    await db.insert(accountAuditTrail).values(entry).onConflictDoNothing();
  } catch {
    // audit is returned in-session even if the database is temporarily unavailable
  }
  return entry;
}

/** Read the complete worker identity, routing and account change-request bundle. */
export async function getAccountBundle(): Promise<{
  profile: WorkerProfile;
  routing: typeof moneyRouting;
  kycDocuments: typeof kycDocuments;
  employmentHistory: typeof employmentHistory;
  financeSummary: typeof financeSummary;
  recruiter: typeof recruiterAttribution;
  requests: AccountChangeRequest[];
  audit: AccountAudit[];
  consent: typeof consentLog;
  privacy: typeof privacyFacts;
  source: "database" | "mock";
}> {
  await wait(420);
  try {
    await ensureSeed();
    const [profileRows, requestRows, auditRows] = await Promise.all([
      db.select().from(accountProfiles).where(eq(accountProfiles.id, workerProfile.id)),
      db.select({ payload: accountChangeRequests.payload }).from(accountChangeRequests).orderBy(sql`${accountChangeRequests.createdAt} desc`),
      db.select().from(accountAuditTrail).orderBy(sql`${accountAuditTrail.createdAt} desc`),
    ]);
    if (profileRows.length === 0 || requestRows.length === 0) throw new Error("account seed incomplete");
    return {
      profile: profileRows[0].payload,
      routing: moneyRouting,
      kycDocuments,
      employmentHistory,
      financeSummary,
      recruiter: recruiterAttribution,
      requests: requestRows.map((row) => row.payload),
      audit: auditRows.length ? auditRows.map((row) => ({ id: row.id, at: row.at, actor: row.actor, action: row.action, detail: row.detail })) : accountAudit,
      consent: consentLog,
      privacy: privacyFacts,
      source: "database",
    };
  } catch {
    return {
      profile: workerProfile,
      routing: moneyRouting,
      kycDocuments,
      employmentHistory,
      financeSummary,
      recruiter: recruiterAttribution,
      requests: mockRequests,
      audit: accountAudit,
      consent: consentLog,
      privacy: privacyFacts,
      source: "mock",
    };
  }
}

/** Self-edit allowed identity/contact preferences. Money-routing fields are not accepted here. */
export async function updateWorkerProfile(
  patch: Partial<Pick<WorkerProfile, "legalName" | "preferredName" | "dateOfBirth" | "gender" | "county" | "subCounty" | "address" | "email" | "nextOfKinName" | "nextOfKinRelation">>,
): Promise<{ profile: WorkerProfile; audit: AccountAudit }> {
  await wait(420);
  let current = workerProfile;
  try {
    await ensureSeed();
    const [row] = await db.select({ payload: accountProfiles.payload }).from(accountProfiles).where(eq(accountProfiles.id, workerProfile.id));
    if (row) current = row.payload;
  } catch {
    // use typed mock profile
  }

  const profile: WorkerProfile = { ...current, ...patch, profileUpdatedAt: formatEat(new Date()) };
  try {
    await db
      .insert(accountProfiles)
      .values({ id: profile.id, payload: profile, updatedAt: new Date() })
      .onConflictDoUpdate({ target: accountProfiles.id, set: { payload: profile, updatedAt: new Date() } });
  } catch {
    // returned to UI, so the current session stays useful
  }
  const audit = await appendAudit("Identity profile updated", Object.keys(patch).join(", "));
  return { profile, audit };
}

export type ChangeRequestInput = {
  type: AccountChangeType;
  newValue?: string;
  institution?: string;
  reason: string;
  otp: string;
  confirmation?: string;
};

/** Submit an admin-gated money-route or account request. Secret values are masked before persistence. */
export async function submitAccountChange(input: ChangeRequestInput): Promise<{ request: AccountChangeRequest; audit: AccountAudit }> {
  await wait(620);
  const at = formatEat(new Date());
  const serial = Math.floor(1000 + Math.random() * 8999);
  const currentByType: Record<AccountChangeType, string> = {
    mobile: moneyRouting.mobileMasked,
    bank: `${moneyRouting.bankName} · ${moneyRouting.bankAccountMasked}`,
    "wallet-pin": "••••",
    freeze: "Active WORKMO account",
    close: "Active WORKMO account",
  };

  let requestedMasked = "Request under review";
  if (input.type === "mobile") requestedMasked = maskMobile(input.newValue ?? "");
  if (input.type === "bank") requestedMasked = maskBankAccount(input.institution ?? "Bank", input.newValue ?? "");
  if (input.type === "wallet-pin") requestedMasked = "New PIN · not stored";
  if (input.type === "freeze") requestedMasked = "Freeze request · admin approval";
  if (input.type === "close") requestedMasked = "Closure request · 7-day cooling-off";

  const labelByType: Record<AccountChangeType, string> = {
    mobile: "M-Pesa / mobile number",
    bank: "Bank account (EFT)",
    "wallet-pin": "Wallet PIN",
    freeze: "Freeze account",
    close: "Close account",
  };
  const request: AccountChangeRequest = {
    id: `cr-new-${serial}`,
    ref: `WM-ACC-${new Date().getFullYear()}-${serial}`,
    type: input.type,
    label: labelByType[input.type],
    currentMasked: currentByType[input.type],
    requestedMasked,
    reason: input.reason.trim(),
    status: "submitted",
    submittedAt: at,
    updatedAt: at,
    sla: `Review due ${formatEat(new Date(Date.now() + 2 * 86400_000))}`,
    adminNote: "Submitted to the WORKMO admin queue. Current routing stays active until approval.",
    timeline: [{ at, actor: "Oscar Kipkania", text: "Request submitted. Existing payout and repayment routes stay active." }],
  };

  try {
    await ensureSeed();
    await db
      .insert(accountChangeRequests)
      .values({
        id: request.id,
        ref: request.ref,
        type: request.type,
        label: request.label,
        currentMasked: request.currentMasked,
        requestedMasked: request.requestedMasked,
        reason: request.reason,
        status: request.status,
        submittedAt: request.submittedAt,
        updatedAt: request.updatedAt,
        sla: request.sla,
        adminNote: request.adminNote,
        payload: request,
      })
      .onConflictDoNothing();
  } catch {
    // never retain unmasked input in the fallback; request already contains masked data only
  }

  const audit = await appendAudit(`${labelByType[input.type]} change requested`, `${request.ref} · ${request.requestedMasked}`);
  return { request, audit };
}

/** Cancel a still-pending account change request. Existing route remains active. */
export async function cancelAccountChange(ref: string): Promise<{ request: AccountChangeRequest; audit: AccountAudit }> {
  await wait(380);
  await ensureSeed();
  const [row] = await db.select({ payload: accountChangeRequests.payload }).from(accountChangeRequests).where(eq(accountChangeRequests.ref, ref));
  if (!row) throw new Error("Request not found");
  if (row.payload.status !== "submitted" && row.payload.status !== "under-review") throw new Error("This request can no longer be cancelled");

  const at = formatEat(new Date());
  const request: AccountChangeRequest = {
    ...row.payload,
    status: "cancelled",
    updatedAt: at,
    adminNote: "Cancelled by the worker. Existing routing remains unchanged.",
    timeline: [...row.payload.timeline, { at, actor: "Oscar Kipkania", text: "Request cancelled. Existing route remains active." }],
  };
  await db
    .update(accountChangeRequests)
    .set({ status: "cancelled", updatedAt: at, adminNote: request.adminNote, payload: request })
    .where(eq(accountChangeRequests.ref, ref));
  const audit = await appendAudit("Account change request cancelled", ref);
  return { request, audit };
}

/** Prepare a personal-data export — no archive is produced in this build. */
export async function requestAccountExport(scope: string[]): Promise<{ ref: string; scope: string[]; readyAt: string; simulated: true }> {
  await wait(620);
  const ref = `WM-DSR-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 899)}`;
  const readyAt = formatEat(new Date(Date.now() + 24 * 3600_000));
  await appendAudit("Personal data export requested", `${ref} · ${scope.join(", ")}`);
  return { ref, scope, readyAt, simulated: true };
}
