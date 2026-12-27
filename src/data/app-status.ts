/* J-6 Application & Repayment Status mock data and schedule generators (workmoMO.md §14). */

import type {
  AmortizationRow,
  FinancingSummary,
  PlacementSummary,
  RepaymentModelType,
  RepaymentProgress,
  RepaymentSchedule,
  StatusAuditEntry,
} from "@/types/app-status";

export const PLACEMENT: PlacementSummary = {
  applicationId: "WM-APP-2026-00412",
  jobId: "WM-JOB-0002",
  jobTitle: "Security Guard (Day Shift)",
  employerId: "WM-EMP-0002",
  employerName: "Gulf Star Security LLC",
  country: "Saudi Arabia",
  city: "Riyadh",
  monthlySalaryKes: 96000,
  startDate: "2027-01-15T09:00:00+03:00",
  state: "approved",
};

export const FINANCING: FinancingSummary = {
  loanRef: "WM-LON-2026-00412",
  contractType: "total-cover",
  workmoCoveredKes: 246000,
  workerPaidUpfrontKes: 0,
  loanPrincipalKes: 246000,
  interestPct: 12,
  feesKes: 0,
  totalRepayableKes: 275520,
  repaymentStartTrigger: "First foreign monthly wage remittance (approx. 28 Feb 2027)",
};

export const PROGRESS: RepaymentProgress = {
  repaidKes: 68880,
  totalRepayableKes: 275520,
  progressPct: 25,
  nextInstalmentDate: "2027-03-28T09:00:00+03:00",
  nextInstalmentKes: 15306,
  monthsRemaining: 14,
  payoffProjectedDate: "2028-04-28T09:00:00+03:00",
  modelLocked: false,
  lockedModelType: "fixed",
};

export const AUDIT_TRAIL: StatusAuditEntry[] = [
  {
    id: "AUD-0091",
    at: "2026-11-27T14:10:00+03:00",
    event: "Application Approved",
    actor: "Grace Njeri (Verification Lead)",
    details: "All biometric, KYC, and sponsor criteria verified. Approved for deployment financing.",
  },
  {
    id: "AUD-0082",
    at: "2026-11-25T11:00:00+03:00",
    event: "Contract Total Cover Verified",
    actor: "System Ledger",
    details: "Total Cover allocation approved: KES 246,000 upfront placement costs committed.",
  },
  {
    id: "AUD-0074",
    at: "2026-11-20T10:14:00+03:00",
    event: "Contract Choice Logged",
    actor: "Oscar Kipkania (Worker)",
    details: "Worker selected Total Cover under application WM-APP-2026-00412.",
  },
  {
    id: "AUD-0051",
    at: "2026-11-18T16:30:00+03:00",
    event: "Application Submitted",
    actor: "Oscar Kipkania (Worker)",
    details: "Initial application created from JobBag for Security Guard (Day Shift).",
  },
  {
    id: "AUD-0033",
    at: "2026-11-15T09:00:00+03:00",
    event: "Job Saved to JobBag",
    actor: "Oscar Kipkania (Worker)",
    details: "Job WM-JOB-0002 saved with intent for Riyadh compound placement.",
  },
];

/**
 * Generates an accurate Amortization Schedule based on model parameters
 */
export function generateSchedule(
  principalKes: number,
  model: RepaymentModelType,
  termMonths: number,
  paygPct: number,
  monthlySalaryKes: number
): RepaymentSchedule {
  const interestAnnualPct = 12;
  const rows: AmortizationRow[] = [];
  const startDate = new Date("2027-02-28T09:00:00+03:00");

  let monthlyInstalment = 0;
  let totalInterest = 0;
  let totalRepayable = principalKes;
  let effectivePeriods = termMonths;

  if (model === "fixed") {
    effectivePeriods = termMonths;
    const r = interestAnnualPct / 100 / 12;
    monthlyInstalment = Math.round(
      (principalKes * r * Math.pow(1 + r, effectivePeriods)) /
        (Math.pow(1 + r, effectivePeriods) - 1)
    );
    let currentBalance = principalKes;

    for (let p = 1; p <= effectivePeriods; p++) {
      const interestForPeriod = Math.round(currentBalance * r);
      totalInterest += interestForPeriod;
      const principalForPeriod = Math.min(
        currentBalance,
        monthlyInstalment - interestForPeriod
      );
      currentBalance = Math.max(0, currentBalance - principalForPeriod);

      const d = new Date(startDate);
      d.setMonth(d.getMonth() + (p - 1));

      rows.push({
        period: p,
        date: d.toISOString(),
        principalKes: principalForPeriod,
        interestKes: interestForPeriod,
        instalmentKes: monthlyInstalment,
        balanceKes: currentBalance,
        status: p <= 3 ? "paid" : p === 4 ? "due" : "upcoming",
      });
    }
    totalRepayable = principalKes + totalInterest;
  } else if (model === "payg") {
    monthlyInstalment = Math.round((monthlySalaryKes * paygPct) / 100);
    const r = interestAnnualPct / 100 / 12;
    let currentBalance = principalKes;
    let period = 1;

    while (currentBalance > 0 && period <= 48) {
      const interestForPeriod = Math.round(currentBalance * r);
      totalInterest += interestForPeriod;
      const principalForPeriod = Math.min(
        currentBalance,
        monthlyInstalment - interestForPeriod
      );
      currentBalance = Math.max(0, currentBalance - principalForPeriod);

      const d = new Date(startDate);
      d.setMonth(d.getMonth() + (period - 1));

      rows.push({
        period,
        date: d.toISOString(),
        principalKes: principalForPeriod,
        interestKes: interestForPeriod,
        instalmentKes: monthlyInstalment,
        balanceKes: currentBalance,
        status: period <= 2 ? "paid" : period === 3 ? "due" : "upcoming",
      });

      period++;
    }
    effectivePeriods = rows.length;
    totalRepayable = principalKes + totalInterest;
  } else if (model === "lump") {
    // Lump sum early clear: 2% cash bonus off principal
    const discount = Math.round(principalKes * 0.02);
    totalRepayable = principalKes - discount;
    monthlyInstalment = totalRepayable;
    effectivePeriods = 1;

    rows.push({
      period: 1,
      date: startDate.toISOString(),
      principalKes: totalRepayable,
      interestKes: 0,
      instalmentKes: totalRepayable,
      balanceKes: 0,
      status: "due",
    });
  }

  return {
    model,
    termMonths: effectivePeriods,
    paygPct,
    monthlyInstalmentKes: monthlyInstalment,
    totalInterestKes: totalInterest,
    totalRepayableKes: totalRepayable,
    rows,
  };
}
