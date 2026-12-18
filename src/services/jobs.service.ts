/* WORKMO — H-5 Jobs board (Phase-1 local mock). Phase-2 signatures:
   GET  /api/jobs?q=&scope=&region=&sector=&contract=&min=&max=&sort= → searchJobs(filters)
   GET  /api/employers/spotlight                                     → getSpotlightEmployers()
   POST /api/jobs/:id/alerts                                         → saveJobAlert(jobId)  (SIMULATED now) */

import type {
  BoardFacets, ContractType, Employer, FacetOption, Job, JobBoardMeta, JobBoardResult,
  JobFilters, JobWithEmployer, Region, Sector, SimResult, SpotlightEmployer,
} from "@/types";
import { JOBS } from "@/data/jobs";
import { EMPLOYERS } from "@/data/employers";
import { CONTRACTS, contractByType } from "@/data/contracts";
import { REGION_LABEL, SECTOR_LABEL, fakeLatency, simRef } from "@/data/format";

const EMPLOYER_BY_ID = new Map(EMPLOYERS.map((e) => [e.id, e]));

export function withEmployer(job: Job): JobWithEmployer {
  const emp = EMPLOYER_BY_ID.get(job.employerId);
  return { ...job, employerName: emp?.name ?? job.employerId, employerVerified: Boolean(emp?.verified) };
}

const DAY = 86_400_000;

/** "new today" = posted within the last 48h (EAT). */
export function isNewToday(job: Pick<Job, "postedAt">, now: number = Date.now()): boolean {
  return now - new Date(job.postedAt).getTime() < 2 * DAY;
}

/** featured = flagged high-priority postings, newest first */
export async function getFeaturedJobs(limit = 6): Promise<JobWithEmployer[]> {
  await fakeLatency();
  return JOBS.filter((j) => j.featured && j.status === "published")
    .sort((a, b) => +new Date(b.postedAt) - +new Date(a.postedAt))
    .slice(0, limit)
    .map(withEmployer);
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

export interface BoardQuery {
  q: string;
  scope: JobFilters["scope"];
  regions: Region[];
  sectors: Sector[];
  contracts: ContractType[];
  minSalaryKes: number;
  maxSalaryKes: number;
  sort: JobFilters["sort"];
  employerId?: string;
}

const facet = <T extends string>(jobs: Job[], pick: (j: Job) => T, label: (v: T) => string): FacetOption<T>[] => {
  const m = new Map<T, number>();
  for (const j of jobs) m.set(pick(j), (m.get(pick(j)) ?? 0) + 1);
  return [...m.entries()].map(([value, count]) => ({ value, count, label: label(value) }));
};

/** the board: filter + sort + facet counts. Mirrors GET /api/jobs exactly. */
export async function searchJobs(query: BoardQuery): Promise<JobBoardResult> {
  await fakeLatency();
  const published = JOBS.filter((j) => j.status === "published");
  const q = query.q.trim().toLowerCase();
  const hits = published.filter((j) => {
    if (query.employerId && j.employerId !== query.employerId) return false;
    if (query.scope === "abroad" && j.region === "local") return false;
    if (query.scope === "local" && j.region !== "local") return false;
    if (query.regions.length && !query.regions.includes(j.region)) return false;
    if (query.sectors.length && !query.sectors.includes(j.sector)) return false;
    if (query.contracts.length && !j.contractEligible.some((c) => query.contracts.includes(c))) return false;
    if (j.salaryKes < query.minSalaryKes || j.salaryKes > query.maxSalaryKes) return false;
    if (q) {
      const hay = `${j.title} ${j.city} ${j.country} ${j.sector} ${withEmployer(j).employerName}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const sorted = [...hits];
  if (query.sort === "closing") sorted.sort((a, b) => +new Date(a.closingDate) - +new Date(b.closingDate));
  else if (query.sort === "salary-high") sorted.sort((a, b) => b.salaryKes - a.salaryKes);
  else if (query.sort === "salary-low") sorted.sort((a, b) => a.salaryKes - b.salaryKes);
  else sorted.sort((a, b) => +new Date(b.postedAt) - +new Date(a.postedAt));

  const meta: JobBoardMeta = {
    salaryFloor: Math.min(...published.map((j) => j.salaryKes)),
    salaryCeiling: Math.max(...published.map((j) => j.salaryKes)),
    salaryStep: 10000,
    contractLabels: Object.fromEntries(CONTRACTS.map((c) => [c.type, c.label])),
  };

  const facets: BoardFacets = {
    regions: facet(published, (j) => j.region, (v) => REGION_LABEL[v]),
    sectors: facet(published, (j) => j.sector, (v) => SECTOR_LABEL[v]),
    contracts: facet(
      published.flatMap((j) => j.contractEligible.map((c) => ({ ...j, contractEligible: [c] }))),
      (j) => j.contractEligible[0],
      (v) => contractByType(v)?.label ?? v,
    ),
  };

  return { jobs: sorted.map(withEmployer), facets, meta };
}

export async function getSpotlightEmployers(): Promise<SpotlightEmployer[]> {
  await fakeLatency();
  const open = EMPLOYERS.map((e) => {
    const jobs = JOBS.filter((j) => j.employerId === e.id && j.status === "published");
    return {
      id: e.id, name: e.name, city: e.city, country: e.country, region: e.region, sector: e.sector,
      about: e.about, placements: e.placements, rating: e.rating,
      openJobs: jobs.length, totalVacancies: jobs.reduce((n, j) => n + j.vacancies, 0),
    } satisfies SpotlightEmployer;
  }).filter((e) => e.openJobs > 0);
  // three partners with open jobs: biggest placement record first
  return open.sort((a, b) => b.placements - a.placements).slice(0, 3);
}

export async function getEmployer(id: string): Promise<Employer | undefined> {
  await fakeLatency();
  return EMPLOYER_BY_ID.get(id);
}

/** Phase 1: drafts the alert locally. Phase 2 stores it and sends SMS/email when a matching job is posted. */
export async function saveJobAlert(jobId: string): Promise<SimResult> {
  await fakeLatency();
  const job = JOBS.find((j) => j.id === jobId);
  return {
    ok: true,
    mode: "simulated",
    ref: simRef("ALR"),
    note: job
      ? `SIMULATED — a deadline alert for ${job.title} (${job.id}) was drafted locally. Phase 2 sends an SMS 48h before it closes. No alert was saved and nothing was sent.`
      : "SIMULATED — alert drafted locally; Phase 2 wires the SMS sender.",
  };
}

export function contractLabel(type: ContractType): string {
  return contractByType(type)?.label ?? type;
}

export type { Job, JobWithEmployer };
