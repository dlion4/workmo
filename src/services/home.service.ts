/* WORKMO — home services (Phase-1 local mock; signatures = future REST API).
   Phase 2 swaps the bodies for fetch() calls — callers don't change.
   Every call carries 300–800ms fake latency so skeletons/optimistic UI show. */

import type { ContractInfo, Employer, HowStep, Job, LandingStat, NavLink, ServiceInfo, SimResult, Testimonial } from "@/types";
import { CONTRACTS, SAMPLE_LINE_COSTS, TEASER_CONTRACTS, contractByType, LINE_ITEM_LABEL } from "@/data/contracts";
import { EMPLOYERS, employerById } from "@/data/employers";
import { FEATURED_JOBS, JOBS, jobById } from "@/data/jobs";
import { FOOTER_NAV, HOW_OUTCOME, HOW_STEPS, LANDING_STATS, NAV_LINKS, OFFICE, SOS_LINE } from "@/data/landing";
import { SERVICES, TEASER_SERVICE_IDS, serviceById } from "@/data/services";
import { TESTIMONIALS } from "@/data/testimonials";
import { fakeLatency, simRef } from "@/data/format";

/* ---------------------------------- reads --------------------------------- */

export interface LandingOverview {
  stats: LandingStat[];
  steps: HowStep[];
  outcome: typeof HOW_OUTCOME;
  nav: NavLink[];
  footerNav: typeof FOOTER_NAV;
  sos: typeof SOS_LINE;
  office: typeof OFFICE;
}

export async function getLandingOverview(): Promise<LandingOverview> {
  await fakeLatency();
  return { stats: LANDING_STATS, steps: HOW_STEPS, outcome: HOW_OUTCOME, nav: NAV_LINKS, footerNav: FOOTER_NAV, sos: SOS_LINE, office: OFFICE };
}

export async function getFeaturedJobs(): Promise<Job[]> {
  await fakeLatency();
  return FEATURED_JOBS;
}

export async function getJobs(filters?: { region?: string; sector?: string; q?: string }): Promise<Job[]> {
  await fakeLatency();
  let out = JOBS.filter((j) => j.status === "published");
  if (filters?.region && filters.region !== "all") out = out.filter((j) => j.region === filters.region);
  if (filters?.sector && filters.sector !== "all") out = out.filter((j) => j.sector === filters.sector);
  if (filters?.q) {
    const q = filters.q.toLowerCase();
    out = out.filter((j) => `${j.title} ${j.country} ${j.city}`.toLowerCase().includes(q));
  }
  return out;
}

export async function getJob(id: string): Promise<Job | undefined> {
  await fakeLatency();
  return jobById(id);
}

export async function getEmployers(): Promise<Employer[]> {
  await fakeLatency();
  return EMPLOYERS;
}

export async function getEmployer(id: string): Promise<Employer | undefined> {
  await fakeLatency();
  return employerById(id);
}

export async function getContracts(): Promise<ContractInfo[]> {
  await fakeLatency();
  return CONTRACTS;
}

export async function getTeaserContracts(): Promise<ContractInfo[]> {
  await fakeLatency();
  return TEASER_CONTRACTS;
}

export async function getContract(type: string): Promise<ContractInfo | undefined> {
  await fakeLatency();
  return contractByType(type as ContractInfo["type"]);
}

export async function getServices(): Promise<ServiceInfo[]> {
  await fakeLatency();
  return SERVICES;
}

export async function getTeaserServices(): Promise<ServiceInfo[]> {
  await fakeLatency();
  return TEASER_SERVICE_IDS.map((id) => serviceById(id)).filter((s): s is ServiceInfo => Boolean(s));
}

export async function getTestimonials(): Promise<Testimonial[]> {
  await fakeLatency();
  return TESTIMONIALS;
}

/* ------------------------- coverage preview (modal) ------------------------ */

export interface CoverageRow {
  item: string;
  label: string;
  costKes: number;
  coveredBy: "workmo" | "worker" | "sponsor" | "split" | "none";
  workerOwesKes: number;
}

export interface CoveragePreview {
  contract: ContractInfo;
  rows: CoverageRow[];
  totalCostKes: number;
  workmoFinancedKes: number;
  workerUpfrontKes: number;
  sponsorCoveredKes: number;
  sampleJobTitle: string;
}

/** Coverage computation per §15 — given contract + sample Gulf line-item costs. */
export async function getCoveragePreview(contractType: string, jobId = "WM-JOB-0001"): Promise<CoveragePreview | undefined> {
  await fakeLatency();
  const contract = contractByType(contractType as ContractInfo["type"]);
  const job = jobById(jobId);
  if (!contract) return undefined;
  const rows: CoverageRow[] = SAMPLE_LINE_COSTS.map(({ item, label, costKes }) => {
    const side = contract.coverage[item];
    let workerOwes = 0;
    if (side === "worker") workerOwes = costKes;
    else if (side === "split") workerOwes = Math.round(costKes / 2);
    return { item, label, costKes, coveredBy: side, workerOwesKes: workerOwes };
  });
  const total = rows.reduce((a, r) => a + r.costKes, 0);
  const workerUpfront = rows.reduce((a, r) => a + r.workerOwesKes, 0);
  const sponsor = rows.filter((r) => r.coveredBy === "sponsor").reduce((a, r) => a + r.costKes, 0);
  return {
    contract,
    rows,
    totalCostKes: total,
    workmoFinancedKes: total - workerUpfront - sponsor,
    workerUpfrontKes: workerUpfront,
    sponsorCoveredKes: sponsor,
    sampleJobTitle: job?.title ?? "Featured Gulf placement",
  };
}

export { LINE_ITEM_LABEL };

/* ------------------------------ mutations -------------------------------- */

export interface ContactFormInput {
  name: string;
  phone: string;      // +254 / 07xx
  email?: string;
  topic: string;
  message: string;
}

/** Phase 1: validates + returns a SIMULATED ticket ref. Phase 2: POST /api/contact. */
export async function submitContactForm(input: ContactFormInput): Promise<SimResult> {
  await fakeLatency();
  return {
    ok: true,
    mode: "simulated",
    ref: simRef("CTC"),
    note: "Ticket drafted locally — Phase 2 emails hello@workmo.co.ke and WhatsApp-ifies the thread. Nothing was sent yet.",
  };
}
