/* J-5 Contracts mock data and computing helpers (workmoMO.md §15). */

import type { ContractType, Job, LineItem } from "@/types";
import type { ContractCoverageRow, ContractHistoryItem, LineCostItem } from "@/types/app-contracts";
import { CONTRACTS } from "@/data/contracts";

export const DETAILED_LINE_COSTS: LineCostItem[] = [
  { item: "passport", label: "Passport (new / renewal)", costKes: 12500, icon: "bi-file-earmark-person", explanation: "32-page passport application through eCitizen + biometrics booking at Nyayo House or regional passport centres." },
  { item: "medical", label: "Medical fitness & screening", costKes: 8500, icon: "bi-heart-pulse", explanation: "Certified medical examination at accredited clinics (Wafid GCC, NHS UK, or IRCC Canada panel physicians)." },
  { item: "visa", label: "Visa & embassy processing", costKes: 45000, icon: "bi-stamp", explanation: "Embassy submission, consular fees, single-entry or residence permit filing with destination immigration." },
  { item: "offer-letter", label: "Offer letter & contract validation", costKes: 15000, icon: "bi-file-earmark-text", explanation: "NEA vetting, bilateral agreement compliance verification, and e-sign processing with employers." },
  { item: "air-ticket", label: "Air ticket (one-way departure)", costKes: 85000, icon: "bi-airplane", explanation: "Direct or one-stop scheduled flight from JKIA Nairobi to destination airport with baggage allowance." },
  { item: "training", label: "Pre-departure skills bootcamp", costKes: 25000, icon: "bi-mortarboard", explanation: "Comprehensive 2-week curriculum: workplace etiquette, safety, basic host language, and worker rights." },
  { item: "accommodation", label: "Initial accommodation (transit)", costKes: 30000, icon: "bi-house-check", explanation: "Safe pre-departure lodging in Nairobi/Mombasa hubs + first month settlement assistance abroad." },
  { item: "transport", label: "Airport transfer & terminal escort", costKes: 5000, icon: "bi-truck", explanation: "Dedicated ground transport to JKIA, luggage handling, immigration check-in assistance." },
  { item: "processing-fee", label: "WORKMO facilitation & vault fee", costKes: 20000, icon: "bi-shield-check", explanation: "Document vault encryption, 24/7 file oversight, SOS emergency fund linkage, and ledger setup." },
];

export const CONTRACT_HISTORY: ContractHistoryItem[] = [
  {
    id: "WM-CTR-2026-00412",
    jobId: "WM-JOB-0002",
    jobTitle: "Security Guard (Day Shift)",
    employerName: "Gulf Star Security LLC",
    contractType: "total-cover",
    workmoCoveredKes: 246000,
    workerPaidKes: 0,
    chosenAt: "2026-11-20T10:14:00+03:00",
    status: "active",
  },
  {
    id: "WM-CTR-2026-00388",
    jobId: "WM-JOB-0009",
    jobTitle: "Farm Supervisor",
    employerName: "Sunfield Farms Ltd.",
    contractType: "local-first",
    workmoCoveredKes: 24000,
    workerPaidKes: 0,
    chosenAt: "2026-11-24T09:30:00+03:00",
    status: "active",
  },
  {
    id: "WM-CTR-2026-00371",
    jobId: "WM-JOB-0014",
    jobTitle: "Sales Associate",
    employerName: "Coast Retail Group",
    contractType: "local-first",
    workmoCoveredKes: 20000,
    workerPaidKes: 0,
    chosenAt: "2026-08-15T11:20:00+03:00",
    status: "applied",
  },
  {
    id: "WM-CTR-2026-00355",
    jobId: "WM-JOB-0007",
    jobTitle: "Hotel Housekeeper",
    employerName: "BlueLine Hotels International",
    contractType: "user-covers-all",
    workmoCoveredKes: 0,
    workerPaidKes: 246000,
    chosenAt: "2026-11-18T11:45:00+03:00",
    status: "active",
  },
  {
    id: "WM-CTR-2026-00329",
    jobId: "WM-JOB-0026",
    jobTitle: "Factory Machine Operator",
    employerName: "Northgate Construction Co.",
    contractType: "local-first",
    workmoCoveredKes: 22000,
    workerPaidKes: 0,
    chosenAt: "2026-11-14T13:20:00+03:00",
    status: "active",
  },
  {
    id: "WM-CTR-2026-00298",
    jobId: "WM-JOB-0010",
    jobTitle: "Junior Software Developer",
    employerName: "TechBridge Africa",
    contractType: "half-half",
    workmoCoveredKes: 15000,
    workerPaidKes: 15000,
    chosenAt: "2026-11-10T08:15:00+03:00",
    status: "applied",
  },
  {
    id: "WM-CTR-2026-00281",
    jobId: "WM-JOB-0024",
    jobTitle: "Electrical Technician",
    employerName: "Casa Verde Domestic Services",
    contractType: "total-cover",
    workmoCoveredKes: 246000,
    workerPaidKes: 0,
    chosenAt: "2026-10-02T12:00:00+03:00",
    status: "saved",
  },
  {
    id: "WM-CTR-2026-00233",
    jobId: "WM-JOB-0023",
    jobTitle: "Bus Driver (City Routes)",
    employerName: "Al Maha Facilities Cleaning",
    contractType: "half-half",
    workmoCoveredKes: 123000,
    workerPaidKes: 123000,
    chosenAt: "2026-11-25T10:00:00+03:00",
    status: "saved",
  },
  {
    id: "WM-CTR-2026-00194",
    jobId: "WM-JOB-0004",
    jobTitle: "Care Assistant",
    employerName: "Meridian Health Staffing",
    contractType: "customizable",
    workmoCoveredKes: 185000,
    workerPaidKes: 61000,
    chosenAt: "2026-09-12T14:30:00+03:00",
    status: "superseded",
  },
  {
    id: "WM-CTR-2026-00155",
    jobId: "WM-JOB-0006",
    jobTitle: "Warehouse Packer",
    employerName: "NorthStar Distribution Inc.",
    contractType: "total-cover",
    workmoCoveredKes: 246000,
    workerPaidKes: 0,
    chosenAt: "2026-08-20T16:00:00+03:00",
    status: "saved",
  },
];

/**
 * Compute coverage rows and totals for a given job and contract type.
 * Supports worker item overrides for Customizable contract.
 */
export function computeContractCoverage(
  job: Job,
  contractType: ContractType,
  customWorkerItems?: LineItem[]
): {
  rows: ContractCoverageRow[];
  totalCostKes: number;
  workmoCoveredKes: number;
  workerPaidKes: number;
  sponsorCoveredKes: number;
  ratePct: number;
  feesKes: number;
  repaymentDefault: string;
} {
  const isLocal = job.region === "local" || contractType === "local-first";
  const contract = CONTRACTS.find((c) => c.type === contractType) || CONTRACTS[0];

  const lineItems = isLocal
    ? [
        { item: "training" as LineItem, label: "Onboarding & safety briefing", costKes: 5000 },
        { item: "transport" as LineItem, label: "Month 1 commuter transport", costKes: 8000 },
        { item: "accommodation" as LineItem, label: "Settlement stipend & meals", costKes: 12000 },
        { item: "processing-fee" as LineItem, label: "WORKMO placement fee", costKes: 4000 },
      ]
    : DETAILED_LINE_COSTS;

  const rows: ContractCoverageRow[] = lineItems.map(({ item, label, costKes }) => {
    let side: "workmo" | "worker" | "sponsor" | "split" | "none" = "workmo";
    let workmo = 0;
    let worker = 0;
    let sponsor = 0;

    if (contractType === "total-cover") {
      side = "workmo";
      workmo = costKes;
    } else if (contractType === "half-half") {
      side = "split";
      workmo = Math.round(costKes / 2);
      worker = Math.round(costKes / 2);
    } else if (contractType === "customizable") {
      const isPaidByWorker = customWorkerItems ? customWorkerItems.includes(item) : (item === "passport" || item === "transport");
      if (isPaidByWorker) {
        side = "worker";
        worker = costKes;
      } else {
        side = "workmo";
        workmo = costKes;
      }
    } else if (contractType === "user-covers-all") {
      side = "worker";
      worker = costKes;
    } else if (contractType === "sponsored") {
      side = "sponsor";
      sponsor = costKes;
    } else if (contractType === "endowment") {
      side = "workmo";
      workmo = costKes;
    } else if (contractType === "local-first") {
      side = "workmo";
      workmo = costKes;
    }

    return {
      item,
      label,
      costKes,
      coveredBy: side,
      workmoPaysKes: workmo,
      workerOwesNowKes: worker,
      sponsorPaysKes: sponsor,
    };
  });

  const totalCostKes = rows.reduce((acc, r) => acc + r.costKes, 0);
  const workmoCoveredKes = rows.reduce((acc, r) => acc + r.workmoPaysKes, 0);
  const workerPaidKes = rows.reduce((acc, r) => acc + r.workerOwesNowKes, 0);
  const sponsorCoveredKes = rows.reduce((acc, r) => acc + r.sponsorPaysKes, 0);

  return {
    rows,
    totalCostKes,
    workmoCoveredKes,
    workerPaidKes,
    sponsorCoveredKes,
    ratePct: contract.ratePct ?? (contractType === "endowment" ? 0 : 12),
    feesKes: contract.feesKes ?? 0,
    repaymentDefault: contract.repaymentDefault,
  };
}
