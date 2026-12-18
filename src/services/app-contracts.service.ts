/* J-5 Contracts dashboard services (workmoMO.md §6 J-5, §15). */

import type { ContractType, Job, LineItem, SimResult } from "@/types";
import type { ContractCoverageRow, ContractHistoryItem, EndowmentApplicationData, LineCostItem, SponsorApplicationData } from "@/types/app-contracts";
import { CONTRACT_HISTORY, DETAILED_LINE_COSTS, computeContractCoverage } from "@/data/app-contracts";
import { JOBS, jobById } from "@/data/jobs";
import { SAVED } from "@/data/app";
import { fakeLatency, simRef } from "@/data/format";
import { store } from "@/services/app-jobs.service";

let history: ContractHistoryItem[] = [...CONTRACT_HISTORY];

export interface ContractsDashboardData {
  savedJobs: { job: Job; contractType?: ContractType }[];
  selectedJob: Job;
  selectedContractType: ContractType;
  coverage: ReturnType<typeof computeContractCoverage>;
  history: ContractHistoryItem[];
  detailedLineCosts: LineCostItem[];
}

export async function getContractsDashboardData(
  jobId?: string,
  contractType?: ContractType,
  customItems?: LineItem[]
): Promise<ContractsDashboardData> {
  await fakeLatency();

  // Find saved jobs from store or fallback to default SAVED
  const savedIds = store.savedIds();
  const savedJobIds = savedIds.length ? savedIds : SAVED.map((s) => s.jobId);
  type SavedJobItem = { job: Job; contractType?: ContractType };
  const savedJobs: SavedJobItem[] = [];
  for (const id of savedJobIds) {
    const job = jobById(id);
    if (job) {
      savedJobs.push({
        job,
        contractType: store.contractFor(id) || (SAVED.find((s) => s.jobId === id)?.contract as ContractType) || undefined,
      });
    }
  }

  // Determine selected job
  const fallbackJob = savedJobs[0]?.job || JOBS[0];
  const selectedJob = (jobId ? jobById(jobId) : null) || fallbackJob;

  // Determine selected contract type
  const activeContract = (contractType as ContractType) || store.contractFor(selectedJob.id) || selectedJob.contractEligible[0] || "total-cover";

  const coverage = computeContractCoverage(selectedJob, activeContract, customItems);

  return {
    savedJobs,
    selectedJob,
    selectedContractType: activeContract,
    coverage,
    history,
    detailedLineCosts: DETAILED_LINE_COSTS,
  };
}

export async function saveContractChoice(
  jobId: string,
  contractType: ContractType,
  customItems?: LineItem[]
): Promise<SimResult> {
  await fakeLatency();
  const ref = simRef("CTR");
  const job = jobById(jobId);
  const cov = computeContractCoverage(job || JOBS[0], contractType, customItems);

  const historyItem: ContractHistoryItem = {
    id: ref,
    jobId,
    jobTitle: job?.title || jobId,
    employerName: job?.employerId || "Verified Partner",
    contractType,
    workmoCoveredKes: cov.workmoCoveredKes,
    workerPaidKes: cov.workerPaidKes,
    chosenAt: new Date().toISOString(),
    status: "saved",
  };

  history = [historyItem, ...history];

  return {
    ok: true,
    mode: "simulated",
    ref,
    note: `Contract ${contractType.toUpperCase()} chosen for ${job?.title || jobId}. Ref ${ref}. Coverage: WORKMO covers KES ${cov.workmoCoveredKes.toLocaleString("en-KE")}, you owe KES ${cov.workerPaidKes.toLocaleString("en-KE")} upfront. Saved to your profile.`,
  };
}

export async function submitSponsorApplication(
  jobId: string,
  data: SponsorApplicationData
): Promise<SimResult> {
  await fakeLatency();
  const ref = simRef("SPN");
  return {
    ok: true,
    mode: "simulated",
    ref,
    note: `Sponsor application for ${data.sponsorName} (${data.organization || "Individual"}) queued for verification under ${ref}. Verification team will reach sponsor at ${data.sponsorPhone}.`,
  };
}

export async function submitEndowmentApplication(
  jobId: string,
  data: EndowmentApplicationData
): Promise<SimResult> {
  await fakeLatency();
  const ref = simRef("END");
  return {
    ok: true,
    mode: "simulated",
    ref,
    note: `Endowment qualification review for ${data.county} County filed under ${ref}. Motivation statement and referee ${data.refereeName} (${data.refereePhone}) sent to selection committee.`,
  };
}
