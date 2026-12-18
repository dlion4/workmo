/* WORKMO — H-3 Company services (Phase-1 local mock). Phase-2 signatures:
   GET  /api/company                          → getCompanyProfile()
   GET  /api/employers?abroad=1               → getPartnerEmployers()
   POST /api/compliance/licences/:id/verify   → verifyLicence(id)  (SIMULATED now) */

import type {
  CareerRole, CommissionRow, CompanyFact, CompliancePillar, Employer, LegalEntity, Licence, Office, PressItem,
  ResidencyItem, SimResult,
} from "@/types";
import {
  CAREERS, COMMISSIONS, COMPANY_FACTS, COMPLIANCE, LEGAL_ENTITY, LICENCES, OFFICES, PRESS, RESIDENCY,
} from "@/data/company";
import { EMPLOYERS } from "@/data/employers";
import { fakeLatency, simRef } from "@/data/format";

export interface CompanyProfile {
  facts: CompanyFact[];
  entity: LegalEntity;
  licences: Licence[];
  residency: ResidencyItem[];
  offices: Office[];
  compliance: CompliancePillar[];
  commissions: CommissionRow[];
  press: PressItem[];
  careers: CareerRole[];
}

export async function getCompanyProfile(): Promise<CompanyProfile> {
  await fakeLatency();
  return {
    facts: COMPANY_FACTS,
    entity: LEGAL_ENTITY,
    licences: LICENCES,
    residency: RESIDENCY,
    offices: OFFICES,
    compliance: COMPLIANCE,
    commissions: COMMISSIONS,
    press: PRESS,
    careers: CAREERS,
  };
}

/** Vetted partner employers abroad, biggest placement partners first. */
export async function getPartnerEmployers(): Promise<Employer[]> {
  await fakeLatency();
  return EMPLOYERS.filter((e) => e.region !== "local" && e.verified).sort((a, b) => b.placements - a.placements);
}

export interface LicenceCheck extends SimResult {
  licenceId: string;
  registry: string;
}

/** Phase 1: matches against a local mock of the regulator register — never a live call. */
export async function verifyLicence(licenceId: string): Promise<LicenceCheck> {
  await fakeLatency();
  const lic = LICENCES.find((l) => l.id === licenceId);
  return {
    ok: true,
    mode: "simulated",
    ref: simRef("VRF"),
    licenceId,
    registry: lic ? `${lic.short} public register` : "public register",
    note: lic
      ? `SIMULATED — ${lic.number} matched a local mock of the ${lic.regulator} register. Phase 2 queries the live registry; nothing was sent.`
      : "SIMULATED — no live registry call was made.",
  };
}
