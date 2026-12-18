/* WORKMO — H-6 Contracts (Phase-1 local mock). Phase 2: GET /api/contracts/public */

import type { ContractInfo } from "@/types";
import { CONTRACTS } from "@/data/contracts";
import { fakeLatency } from "@/data/format";

export interface ContractsPageContent {
  contracts: ContractInfo[];
}

export async function getContractsPage(): Promise<ContractsPageContent> {
  await fakeLatency();
  return { contracts: CONTRACTS };
}
