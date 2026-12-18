/* WORKMO — H-4 Services (Phase-1 local mock; Phase 2 signatures):
   GET  /api/services/page                  → getServicesPage()
   POST /api/training/cohorts/:id/seats     → reserveTrainingSeat(cohortId, module)  (SIMULATED now) */

import type { CoverageRow, EtaRow, PipelineStep, RegionChecklist, ServiceCatalogItem, ServiceLevel, SimResult, TrainingModule } from "@/types";
import {
  ETA_ROWS, PIPELINE_STEPS, REGION_CHECKLISTS, SERVICE_CATALOG, SERVICE_LEVELS, TRAINING_MODULES, buildCoverageRows,
} from "@/data/services-page";
import { CONTRACTS } from "@/data/contracts";
import { fakeLatency, simRef } from "@/data/format";
import type { ContractInfo } from "@/types";

export interface ServicesPageContent {
  services: ServiceCatalogItem[];
  coverage: CoverageRow[];
  training: TrainingModule[];
  pipeline: PipelineStep[];
  checklists: RegionChecklist[];
  levels: ServiceLevel[];
  eta: EtaRow[];
  contracts: ContractInfo[];
}

export async function getServicesPage(): Promise<ServicesPageContent> {
  await fakeLatency();
  return {
    services: SERVICE_CATALOG,
    coverage: buildCoverageRows(),
    training: TRAINING_MODULES,
    pipeline: PIPELINE_STEPS,
    checklists: REGION_CHECKLISTS,
    levels: SERVICE_LEVELS,
    eta: ETA_ROWS,
    contracts: CONTRACTS,
  };
}

/** Phase 1: drafts a seat request locally. Phase 2 holds the seat and sends the M-Pesa invoice. */
export async function reserveTrainingSeat(cohortId: string, moduleTitle: string): Promise<SimResult> {
  await fakeLatency();
  return {
    ok: true,
    mode: "simulated",
    ref: simRef("TRN"),
    note: `SIMULATED — a seat request for ${moduleTitle} (cohort ${cohortId}) was drafted locally. Phase 2 holds the seat and sends an M-Pesa invoice by SMS. No seat was held and nothing was charged.`,
  };
}
