/* J-6 Application & Repayment Status services (workmoMO.md §6 J-6, §14). */

import type { SimResult } from "@/types";
import type {
  FinancingSummary,
  PlacementSummary,
  RepaymentModelType,
  RepaymentProgress,
  RepaymentSchedule,
  StatusAuditEntry,
} from "@/types/app-status";
import { AUDIT_TRAIL, FINANCING, PLACEMENT, PROGRESS, generateSchedule } from "@/data/app-status";
import { APPLICATIONS } from "@/data/app";
import { jobById } from "@/data/jobs";
import { employerById } from "@/data/employers";
import { fakeLatency, simRef } from "@/data/format";

let placement: PlacementSummary = { ...PLACEMENT };
const financing: FinancingSummary = { ...FINANCING };
let progress: RepaymentProgress = { ...PROGRESS };
let auditTrail: StatusAuditEntry[] = [...AUDIT_TRAIL];

export interface StatusDashboardData {
  placement: PlacementSummary;
  financing: FinancingSummary;
  progress: RepaymentProgress;
  schedule: RepaymentSchedule;
  auditTrail: StatusAuditEntry[];
  availableApplications: {
    id: string;
    jobTitle: string;
    employerName: string;
    state: string;
  }[];
}

export async function getStatusDashboardData(
  appId?: string,
  model: RepaymentModelType = "fixed",
  termMonths = 18,
  paygPct = 10
): Promise<StatusDashboardData> {
  await fakeLatency();

  // If specific appId provided, lookup from mock applications
  if (appId && appId !== placement.applicationId) {
    const app = APPLICATIONS.find((a) => a.id === appId);
    if (app) {
      const job = jobById(app.jobId);
      const emp = job ? employerById(job.employerId) : null;
      placement = {
        applicationId: app.id,
        jobId: app.jobId,
        jobTitle: job?.title || "Specialized Role",
        employerId: job?.employerId || "WM-EMP-0001",
        employerName: emp?.name || "Verified Partner",
        country: job?.country || "Kenya",
        city: job?.city || "Nairobi",
        monthlySalaryKes: job?.salaryKes || 85000,
        startDate: "2027-02-15T09:00:00+03:00",
        state: app.state,
      };
    }
  }

  const schedule = generateSchedule(
    financing.loanPrincipalKes,
    model,
    termMonths,
    paygPct,
    placement.monthlySalaryKes
  );

  const availableApplications = APPLICATIONS.map((a) => {
    const job = jobById(a.jobId);
    const emp = job ? employerById(job.employerId) : null;
    return {
      id: a.id,
      jobTitle: job?.title || a.jobId,
      employerName: emp?.name || "Partner",
      state: a.state,
    };
  });

  return {
    placement,
    financing,
    progress,
    schedule,
    auditTrail,
    availableApplications,
  };
}

export async function lockRepaymentModel(
  appId: string,
  model: RepaymentModelType,
  details: string,
  otp2fa: string
): Promise<SimResult> {
  await fakeLatency();
  const ref = simRef("LCK");

  progress = {
    ...progress,
    modelLocked: true,
    lockedModelType: model,
  };

  auditTrail = [
    {
      id: ref,
      at: new Date().toISOString(),
      event: `Repayment Model Locked: ${model.toUpperCase()}`,
      actor: "Oscar Kipkania (2FA Verified)",
      details: `Selected model ${model.toUpperCase()} confirmed with 2FA code (${otp2fa}). ${details}`,
    },
    ...auditTrail,
  ];

  return {
    ok: true,
    mode: "simulated",
    ref,
    note: `Repayment model ${model.toUpperCase()} locked for ${appId}. Schedule active in ledger. Any future model adjustment requires 2FA & compliance review.`,
  };
}

export async function submitEarlyRepayment(
  appId: string,
  amountKes: number,
  phoneMpesa: string
): Promise<SimResult> {
  await fakeLatency();
  const ref = simRef("PAY");

  progress = {
    ...progress,
    repaidKes: progress.repaidKes + amountKes,
    progressPct: Math.min(
      100,
      Math.round(((progress.repaidKes + amountKes) / progress.totalRepayableKes) * 100)
    ),
  };

  auditTrail = [
    {
      id: ref,
      at: new Date().toISOString(),
      event: "Early Repayment Lump Sum Credited",
      actor: "M-Pesa Daraja STK (Oscar Kipkania)",
      details: `Paid KES ${amountKes.toLocaleString("en-KE")} via ${phoneMpesa}. 2% bonus discount credited.`,
    },
    ...auditTrail,
  ];

  return {
    ok: true,
    mode: "simulated",
    ref,
    note: `SIMULATED STK Push of KES ${amountKes.toLocaleString("en-KE")} initiated to ${phoneMpesa}. Ref ${ref}. Ledger updated.`,
  };
}

export async function submitLoanRestructure(
  appId: string,
  reason: string,
  newModel: RepaymentModelType,
  newTermMonths: number,
  otp2fa: string
): Promise<SimResult> {
  await fakeLatency();
  const ref = simRef("RST");

  auditTrail = [
    {
      id: ref,
      at: new Date().toISOString(),
      event: "Loan Schedule Restructured",
      actor: "Oscar Kipkania (2FA Authorized)",
      details: `Restructured to ${newModel.toUpperCase()} (${newTermMonths} mo). Reason: ${reason}. 2FA auth: ${otp2fa}.`,
    },
    ...auditTrail,
  ];

  return {
    ok: true,
    mode: "simulated",
    ref,
    note: `Loan restructure request for ${appId} approved and posted to audit trail under ${ref}. Next instalment date refreshed.`,
  };
}
