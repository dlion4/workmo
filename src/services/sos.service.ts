/* WORKMO — H-10 SOS (Phase-1 local mock). Phase 2 signatures:
   GET  /api/sos/public            → getSosPage()
   POST /api/sos/incidents         → triggerSosDrill(payload)   (SIMULATED drill now)
   POST /api/sos-fund/enrolment    → enrolSosFund(tierId)       (SIMULATED now)
   GET  /api/sos/missions          → getConsularMissions()

   Phase-1 rule (§3): the incident lifecycle is simulated locally and always
   labelled SIMULATED — never a real dispatch, never a fake "we are coming". */

import type { DispatchStage, FundTier, SafetyProtocol, SimResult, SosScenario } from "@/types";
import { CONSOLES, DISPATCH, FUND_RULES, FUND_TIERS, PROTOCOLS, SCENARIOS, SOS_CONTACTS } from "@/data/sos";
import { fakeLatency, simRef } from "@/data/format";

export interface SosPageContent {
  scenarios: SosScenario[];
  dispatch: DispatchStage[];
  tiers: FundTier[];
  fundRules: typeof FUND_RULES;
  protocols: SafetyProtocol[];
  contacts: typeof SOS_CONTACTS;
  missions: typeof CONSOLES;
}

export async function getSosPage(): Promise<SosPageContent> {
  await fakeLatency();
  return {
    scenarios: SCENARIOS, dispatch: DISPATCH, tiers: FUND_TIERS,
    fundRules: FUND_RULES, protocols: PROTOCOLS, contacts: SOS_CONTACTS, missions: CONSOLES,
  };
}

export interface SosDrillInput {
  scenarioId: string;
  scenarioTitle: string;
  country: string;
}

/** A DRILL, not a live incident: it walks the dispatch lifecycle locally so a
 *  visitor can see what would happen. Real triggers are phone / in-app only. */
export async function triggerSosDrill(input: SosDrillInput): Promise<SimResult> {
  await fakeLatency();
  return {
    ok: true,
    mode: "simulated",
    ref: simRef("SOS"),
    note: `DRILL ONLY — SIMULATED. A real "${input.scenarioTitle}" incident in ${input.country} would open an incident, notify your agent, emergency contact and the Kenyan mission, then coordinate repatriation. No one was called and nothing was dispatched. In a real emergency call 0700 112 911.`,
  };
}

export async function enrolSosFund(tierId: string): Promise<SimResult> {
  await fakeLatency();
  const tier = FUND_TIERS.find((t) => t.id === tierId);
  return {
    ok: true,
    mode: "simulated",
    ref: simRef("SFE"),
    note: tier
      ? `SIMULATED — a ${tier.label} SOS fund enrolment (${tier.cadence}) was drafted locally. Sign in to enrol for real from the Finance dashboard. No contribution was collected.`
      : "SIMULATED — enrolment drafted locally.",
  };
}
