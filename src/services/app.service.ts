/* WORKMO — Jobs & Services dashboard services (Phase-1 local mock).
   Phase-2 signatures:
   GET  /api/app/command-center        → getCommandCenter(memberId)
   POST /api/app/alerts/:id/dismiss    → dismissAlertRequest(alertId)  (SIMULATED on this device) */

import type { SimResult } from "@/types";
import type { CommandCenterData } from "@/types/app";
import { COMMAND_CENTER } from "@/data/app";
import { fakeLatency, simRef } from "@/data/format";

export async function getCommandCenter(memberId: string): Promise<CommandCenterData | undefined> {
  await fakeLatency();
  // only the demo worker has a worker file in Phase 1
  return memberId === COMMAND_CENTER.file.id ? COMMAND_CENTER : undefined;
}

export async function dismissAlertRequest(alertId: string): Promise<SimResult> {
  await fakeLatency();
  return {
    ok: true,
    mode: "simulated",
    ref: simRef("ALT"),
    note: `Alert ${alertId} is hidden on this device. Phase 2 syncs dismissals to your account.`,
  };
}
