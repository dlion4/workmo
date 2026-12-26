/* WORKMO — J-2 job listings (Phase-1 local mock with a mutable store so saves,
   applications, alerts and reports behave like a real API).
   Phase-2 signatures:
   GET  /api/app/jobs?q=&mode=&scope=&region=&sector=&contract=&min=&max=&matches=&sort=
   POST /api/app/jobs/:id/save | /unsave | /apply | /alert | /report
   POST /api/app/jobs/bulk-save
   GET  /api/app/job-filters | POST /api/app/job-filters | DELETE /api/app/job-filters/:id  */

import type { ContractType, Job, SimResult } from "@/types";
import type { AppJobQuery, AppJobRow, AppJobsResult, AppState, JobMode, MatchBreakdown, MatchFactor, SavedFilterSet, WorkerProfile } from "@/types/app";
import { JOBS } from "@/data/jobs";
import { EMPLOYERS } from "@/data/employers";
import { CONTRACTS } from "@/data/contracts";
import { BRIAN_PROFILE, SAVED_FILTERS } from "@/data/app-jobs";
import { APPLICATIONS, SAVED } from "@/data/app";
import { REGION_LABEL, SECTOR_LABEL, fakeLatency, simRef } from "@/data/format";
import { isNewToday } from "@/services/jobs.service";

const EMP = new Map(EMPLOYERS.map((e) => [e.id, e]));
const DAY = 86_400_000;

/* ------------------------------- the store -------------------------------- */
/* seeded from the worker file, then mutated by the page's actions */
let jobbag: string[] = SAVED.map((s) => s.jobId);
const contracts: Record<string, ContractType> = Object.fromEntries(SAVED.filter((s) => s.contract).map((s) => [s.jobId, s.contract as ContractType]));
const appliedStates: Record<string, AppState> = Object.fromEntries(
  APPLICATIONS.filter((a) => !["saved", "rejected", "frozen"].includes(a.state)).map((a) => [a.jobId, a.state]),
);
let alertJobIds = new Set<string>();
let reports: { jobId: string; reason: string; at: string }[] = [];

export const store = {
  isSaved: (id: string) => jobbag.includes(id),
  savedIds: () => [...jobbag],
  appliedState: (id: string) => appliedStates[id],
  contractFor: (id: string) => contracts[id],
  alertIds: () => [...alertJobIds],
};

/* ------------------------------ matching ---------------------------------- */

const SALARY_HIT = (job: Job, p: WorkerProfile) => job.salaryKes >= p.minSalaryKes;

export function matchFor(job: Job, p: WorkerProfile = BRIAN_PROFILE): MatchBreakdown {
  const factors: MatchFactor[] = [
    { id: "region", icon: "bi-globe2", label: "Destination", hit: p.regions.includes(job.region), weight: 30, note: `${REGION_LABEL[job.region]} is ${p.regions.includes(job.region) ? "one of" : "not in"} your preferred regions` },
    { id: "sector", icon: "bi-diagram-3", label: "Sector", hit: p.sectors.includes(job.sector), weight: 25, note: `${SECTOR_LABEL[job.sector]} is ${p.sectors.includes(job.sector) ? "on" : "not on"} your sector list` },
    { id: "salary", icon: "bi-cash-coin", label: "Salary", hit: SALARY_HIT(job, p), weight: 20, note: `Pays ${job.salaryNative}${SALARY_HIT(job, p) ? " — at or above" : " — below"} your minimum` },
    { id: "experience", icon: "bi-briefcase", label: "Experience", hit: p.experienceSectors.includes(job.sector), weight: 10, note: p.experienceSectors.includes(job.sector) ? "You have worked in this sector" : "No prior experience in this sector" },
    { id: "scope", icon: "bi-geo-alt", label: "Local / abroad", hit: !p.localOnly || job.region === "local", weight: 5, note: p.localOnly ? (job.region === "local" ? "Local job — matches your local-only preference" : "Abroad job, but you chose local-only") : "You are open to local and abroad" },
    { id: "docs", icon: "bi-file-earmark-check", label: "Document readiness", hit: job.requirements.length <= 7, weight: 10, note: `${job.requirements.length} documents required${job.requirements.length <= 7 ? " — within reach" : " — plan extra time"}` },
  ];
  const score = Math.round(factors.reduce((n, f) => n + (f.hit ? f.weight : 0), 0));
  const gaps = factors.filter((f) => !f.hit).map((f) => f.note);
  return { score, factors, gaps };
}

/* ------------------------------- listing ---------------------------------- */

const deadlineDays = (job: Job, now: number) => Math.ceil((new Date(job.closingDate).getTime() - now) / DAY);

export async function listAppJobs(query: AppJobQuery): Promise<AppJobsResult> {
  await fakeLatency();
  const now = Date.now();
  const profile = BRIAN_PROFILE;
  const q = query.q.trim().toLowerCase();

  const all: AppJobRow[] = JOBS.filter((j) => j.status === "published").map((job) => {
    const emp = EMP.get(job.employerId);
    const state = appliedStates[job.id];
    return {
      job,
      employerId: job.employerId,
      employerName: emp?.name ?? job.employerId,
      employerVerified: Boolean(emp?.verified),
      saved: jobbag.includes(job.id),
      applied: Boolean(state),
      appliedState: state,
      contract: contracts[job.id],
      match: matchFor(job, profile),
      newToday: isNewToday(job, now),
    };
  });

  const counts: Record<JobMode, number> = {
    all: all.length,
    saved: all.filter((r) => r.saved).length,
    applied: all.filter((r) => r.applied).length,
    recommended: all.filter((r) => r.match.score >= 60).length,
    closing: all.filter((r) => { const d = deadlineDays(r.job, now); return d >= 0 && d <= 21; }).length,
  };

  let rows = all.filter((r) => {
    if (query.mode === "saved" && !r.saved) return false;
    if (query.mode === "applied" && !r.applied) return false;
    if (query.mode === "recommended" && r.match.score < 60) return false;
    if (query.mode === "closing") { const d = deadlineDays(r.job, now); if (d < 0 || d > 21) return false; }
    if (query.scope === "abroad" && r.job.region === "local") return false;
    if (query.scope === "local" && r.job.region !== "local") return false;
    if (query.regions.length && !query.regions.includes(r.job.region)) return false;
    if (query.sectors.length && !query.sectors.includes(r.job.sector)) return false;
    if (query.contracts.length && !r.job.contractEligible.some((c) => query.contracts.includes(c))) return false;
    if (r.job.salaryKes < query.minSalaryKes || r.job.salaryKes > query.maxSalaryKes) return false;
    if (query.matchesOnly && r.match.score < 60) return false;
    if (q && !`${r.job.title} ${r.job.city} ${r.job.country} ${r.employerName}`.toLowerCase().includes(q)) return false;
    return true;
  });

  rows = [...rows].sort((a, b) => {
    switch (query.sort) {
      case "newest": return +new Date(b.job.postedAt) - +new Date(a.job.postedAt);
      case "closing": return +new Date(a.job.closingDate) - +new Date(b.job.closingDate);
      case "salary-high": return b.job.salaryKes - a.job.salaryKes;
      case "salary-low": return a.job.salaryKes - b.job.salaryKes;
      default: return b.match.score - a.match.score || +new Date(b.job.postedAt) - +new Date(a.job.postedAt);
    }
  });

  const facet = <T extends string>(pick: (r: AppJobRow) => T | T[]) => {
    const m = new Map<T, number>();
    for (const r of all) {
      const k = pick(r);
      for (const v of Array.isArray(k) ? k : [k]) m.set(v, (m.get(v) ?? 0) + 1);
    }
    return [...m.entries()];
  };

  return {
    rows,
    counts,
    profile,
    facets: {
      regions: facet((r) => r.job.region).map(([value, count]) => ({ value, label: REGION_LABEL[value as keyof typeof REGION_LABEL] ?? value, count })),
      sectors: facet((r) => r.job.sector).map(([value, count]) => ({ value, label: SECTOR_LABEL[value as keyof typeof SECTOR_LABEL] ?? value, count })),
      contracts: facet((r) => r.job.contractEligible).map(([value, count]) => ({ value, label: CONTRACTS.find((c) => c.type === value)?.label ?? value, count })),
    },
  };
}

/* ------------------------------- actions ---------------------------------- */

const result = (prefix: string, note: string): SimResult => ({ ok: true, mode: "simulated", ref: simRef(prefix), note });

export async function saveJob(jobId: string): Promise<SimResult> {
  await fakeLatency();
  if (!jobbag.includes(jobId)) jobbag = [jobId, ...jobbag];
  return result("BAG", `Saved ${jobId} to your JobBag on this device. Phase 2 syncs it to your account.`);
}

export async function unsaveJob(jobId: string): Promise<SimResult> {
  await fakeLatency();
  jobbag = jobbag.filter((id) => id !== jobId);
  delete contracts[jobId];
  return result("BAG", `Removed ${jobId} from your JobBag.`);
}

export async function bulkSaveJobs(jobIds: string[]): Promise<SimResult> {
  await fakeLatency();
  jobbag = [...new Set([...jobIds, ...jobbag])];
  return result("BAG", `Saved ${jobIds.length} jobs to your JobBag on this device. Nothing was sent.`);
}

export async function applyToJob(jobId: string, contract: ContractType | undefined, jobTitle: string): Promise<SimResult> {
  await fakeLatency();
  appliedStates[jobId] = contract ? "applied" : "saved";
  if (contract) contracts[jobId] = contract;
  if (!jobbag.includes(jobId)) jobbag = [jobId, ...jobbag];
  return result("APP", `Application drafted for ${jobTitle}${contract ? ` under ${CONTRACTS.find((c) => c.type === contract)?.label}` : ""}. Phase 2 files it with the verification queue; nothing was sent.`);
}

export async function setJobAlert(jobId: string, channels: { sms: boolean; whatsapp: boolean; email: boolean }): Promise<SimResult> {
  await fakeLatency();
  alertJobIds = new Set([...alertJobIds, jobId]);
  const on = [channels.sms && "SMS", channels.whatsapp && "WhatsApp", channels.email && "email"].filter(Boolean).join(", ");
  return result("ALR", `Deadline alert for ${jobId} set${on ? ` by ${on}` : ""} — SIMULATED. It would arrive 48h before closing.`);
}

export async function reportJob(jobId: string, reason: string, detail: string): Promise<SimResult> {
  await fakeLatency();
  reports = [...reports, { jobId, reason, at: new Date().toISOString() }];
  return result("RPT", `Report drafted for ${jobId} (“${reason}”). Phase 2 sends it to the verification team with your note: “${detail.slice(0, 50)}”.`);
}

export async function withdrawApplication(jobId: string, jobTitle: string): Promise<SimResult> {
  await fakeLatency();
  delete appliedStates[jobId];
  return result("APP", `Withdrawn your application for ${jobTitle} on this device. Your JobBag entry stays.`);
}

export async function chooseContractForJob(jobId: string, contract: ContractType): Promise<SimResult> {
  await fakeLatency();
  contracts[jobId] = contract;
  if (!jobbag.includes(jobId)) jobbag = [jobId, ...jobbag];
  return result("CTR", `${CONTRACTS.find((c) => c.type === contract)?.label} attached to ${jobId}. The full coverage breakdown is in Contracts (J-5).`);
}

/* --------------------------- saved filter sets ---------------------------- */

let savedFilters: SavedFilterSet[] = [...SAVED_FILTERS];

export async function listSavedFilters(): Promise<SavedFilterSet[]> {
  await fakeLatency();
  return savedFilters;
}

export async function saveFilterSet(name: string, query: string): Promise<SavedFilterSet> {
  await fakeLatency();
  const set: SavedFilterSet = { id: simRef("SF").replace("WM-SF-", "WM-SF-"), name, query, savedAt: new Date().toISOString() };
  savedFilters = [set, ...savedFilters];
  return set;
}

export async function deleteFilterSet(id: string): Promise<SimResult> {
  await fakeLatency();
  savedFilters = savedFilters.filter((f) => f.id !== id);
  return result("SF", "Saved filter removed.");
}

/* ------------------------------ requirements ------------------------------ */

export const REQUIREMENT_GROUPS = [
  { region: "gulf", label: "Gulf", items: ["Passport (6 months valid)", "Police clearance (DCI)", "Gulf medical (Wafid)", "Arabic bio-data form", "Employer offer letter", "Air ticket"] },
  { region: "europe", label: "Europe", items: ["Passport", "Police clearance", "Schengen single permit", "Travel insurance", "Medical fitness", "Offer letter"] },
  { region: "usa", label: "USA", items: ["Passport", "DS-160 form", "Visa interview slot", "Medical fitness", "Offer letter", "Air ticket"] },
  { region: "japan", label: "Japan", items: ["Passport", "Certificate of Eligibility (COE)", "Skills test", "Medical fitness", "Offer letter"] },
  { region: "canada", label: "Canada", items: ["Passport", "LMIA approval", "Work permit", "Medical (panel physician)", "Offer letter"] },
  { region: "local", label: "Kenya (local)", items: ["National ID", "KRA PIN", "NHIF number", "Two referees", "Offer letter"] },
] as const;

/* --------------------------- J-3 job detail -------------------------------- */

import { SAMPLE_LINE_COSTS } from "@/data/contracts";
import { REQUIREMENT_LABEL } from "@/data/format";
import { descriptionFor, reviewsFor, termsFor } from "@/data/app-job-detail";
import type { CoverageEstimate, EmployerReview, JobDetailData, ReqStatus, RequirementLine } from "@/types/app";

/** the worker's current status per requirement (Phase-1 seed; editable in the drawer) */
const WORKER_STATUS: Record<string, ReqStatus> = {
  passport: "have", "medical-fitness": "have", "police-clearance": "uploading",
  "offer-letter": "missing", "air-ticket": "missing", "gulf-medical": "missing",
  "arabic-biodata": "missing", training: "have", insurance: "na",
  iqama: "na", "ds-160": "missing", "visa-interview": "missing", coe: "missing",
  "schengen-visa": "missing", lmes: "missing", "work-permit": "missing",
};
const statusOverrides: Record<string, ReqStatus> = {};

const EXTRA_BY_REGION: Record<string, Omit<RequirementLine, "status">[]> = {
  gulf: [
    { id: "biometrics", label: "Biometrics at the VFS/Tasheel centre", group: "visa", regionNote: "Gulf — taken at the visa centre in Nairobi", leadTime: "1 day", owner: "worker" },
    { id: "iqama", label: "Iqama (residence permit)", group: "visa", regionNote: "Gulf — issued by the employer on arrival", leadTime: "2–4 weeks", owner: "employer" },
  ],
  europe: [
    { id: "biometrics", label: "Biometrics at the embassy", group: "visa", regionNote: "Europe — Schengen single permit", leadTime: "1 day", owner: "worker" },
  ],
  usa: [
    { id: "visa-interview", label: "Consular interview in Nairobi", group: "visa", regionNote: "USA — after DS-160", leadTime: "2–10 weeks for a slot", owner: "worker" },
  ],
  japan: [
    { id: "skills-test", label: "Specified Skilled Worker skills test", group: "training", regionNote: "Japan — required for SSW roles", leadTime: "4–8 weeks", owner: "worker" },
  ],
  canada: [
    { id: "panel-medical", label: "Panel physician medical (IRCC)", group: "medical", regionNote: "Canada — only IRCC-approved clinics", leadTime: "1–2 weeks", owner: "worker" },
  ],
};

const BASE_LINES: Omit<RequirementLine, "status">[] = [
  { id: "passport", label: REQUIREMENT_LABEL.passport, group: "identity", costKes: 12500, leadTime: "10 working days", owner: "worker" },
  { id: "medical-fitness", label: REQUIREMENT_LABEL["medical-fitness"], group: "medical", costKes: 8500, leadTime: "3–5 days", owner: "workmo" },
  { id: "police-clearance", label: REQUIREMENT_LABEL["police-clearance"], group: "legal", costKes: 1500, leadTime: "7 working days", owner: "worker" },
  { id: "offer-letter", label: REQUIREMENT_LABEL["offer-letter"], group: "employer", leadTime: "5–10 days to e-sign", owner: "employer" },
  { id: "air-ticket", label: REQUIREMENT_LABEL["air-ticket"], group: "travel", costKes: 85000, leadTime: "Issued after the visa", owner: "workmo" },
  { id: "training", label: REQUIREMENT_LABEL.training, group: "training", costKes: 25000, leadTime: "3–21 days", owner: "workmo" },
];

export function requirementLines(jobId: string): RequirementLine[] {
  const job = JOBS.find((j) => j.id === jobId);
  const region = job?.region ?? "local";
  const wanted = new Set(job?.requirements ?? []);
  const seen = new Set<string>();
  const out: RequirementLine[] = [];

  for (const base of BASE_LINES) {
    if (region === "local" && ["air-ticket", "medical-fitness", "police-clearance", "training"].includes(base.id) && !wanted.has(base.id as never)) continue;
    seen.add(base.id);
    const status = statusOverrides[`${jobId}:${base.id}`] ?? WORKER_STATUS[base.id] ?? "missing";
    out.push({ ...base, status: wanted.has(base.id as never) || region !== "local" ? status : "na" });
  }
  // job-specific requirements not in the base list (gulf medical, DS-160, COE, LMIA…)
  for (const r of job?.requirements ?? []) {
    if (seen.has(r)) continue;
    seen.add(r);
    out.push({
      id: r, label: REQUIREMENT_LABEL[r], group: r.includes("medical") ? "medical" : "visa",
      regionNote: `Required for ${region === "local" ? "local" : "abroad"} placements`,
      leadTime: "2–6 weeks", owner: "worker",
      status: statusOverrides[`${jobId}:${r}`] ?? WORKER_STATUS[r] ?? "missing",
    });
  }
  for (const extra of EXTRA_BY_REGION[region] ?? []) {
    if (seen.has(extra.id)) continue;
    seen.add(extra.id);
    out.push({ ...extra, status: statusOverrides[`${jobId}:${extra.id}`] ?? WORKER_STATUS[extra.id] ?? "missing" });
  }
  return out;
}

export async function setRequirementStatus(jobId: string, reqId: string, status: ReqStatus): Promise<SimResult> {
  await fakeLatency();
  statusOverrides[`${jobId}:${reqId}`] = status;
  const labels: Record<ReqStatus, string> = { have: "already in hand", uploading: "being uploaded", missing: "missing", na: "not applicable" };
  return result("REQ", `${reqId} marked as ${labels[status]} for ${jobId}. Phase 2 syncs this to your document vault.`);
}

/** estimated coverage for every contract against this job's sample line items */
export function coverageFor(jobId: string): CoverageEstimate[] {
  const job = JOBS.find((j) => j.id === jobId);
  const region = job?.region ?? "local";
  const local = region === "local";
  const lines = local
    ? [{ item: "processing-fee" as const, costKes: 4000 }, { item: "transport" as const, costKes: 6000 }, { item: "training" as const, costKes: 8000 }, { item: "accommodation" as const, costKes: 6000 }]
    : SAMPLE_LINE_COSTS.map(({ item, costKes }) => ({ item, costKes }));
  const total = lines.reduce((n, l) => n + l.costKes, 0);

  return CONTRACTS.map((c) => {
    const eligible = job ? job.contractEligible.includes(c.type) : true;
    let workmo = 0, worker = 0, sponsor = 0;
    for (const { item, costKes } of lines) {
      const side = c.coverage[item];
      if (side === "workmo") workmo += costKes;
      else if (side === "worker") worker += costKes;
      else if (side === "sponsor") sponsor += costKes;
      else if (side === "split") { workmo += costKes / 2; worker += costKes / 2; }
    }
    const months = c.type === "local-first" ? 3 : c.type === "half-half" ? 9 : 12;
    const financed = Math.round(workmo);
    const monthly = financed > 0 && c.ratePct
      ? Math.round((financed * (1 + c.ratePct / 100)) / months)
      : 0;
    return {
      contract: c.type, label: c.label,
      totalKes: total, workmoKes: Math.round(workmo), workerKes: Math.round(worker), sponsorKes: sponsor,
      ratePct: c.ratePct, feesKes: c.feesKes, monthlyKes: monthly, months, eligible,
    };
  });
}

export async function getJobDetail(jobId: string): Promise<JobDetailData | undefined> {
  await fakeLatency();
  const job = JOBS.find((j) => j.id === jobId && j.status === "published");
  if (!job) return undefined;
  const emp = EMP.get(job.employerId);
  const state = appliedStates[job.id];
  const row: AppJobRow = {
    job, employerId: job.employerId, employerName: emp?.name ?? job.employerId, employerVerified: Boolean(emp?.verified),
    saved: jobbag.includes(job.id), applied: Boolean(state), appliedState: state, contract: contracts[job.id],
    match: matchFor(job), newToday: isNewToday(job),
  };
  const similar = JOBS.filter((j) => j.id !== job.id && j.status === "published")
    .map((j) => ({ j, score: matchFor(j).score + (j.sector === job.sector ? 15 : 0) + (j.region === job.region ? 10 : 0) }))
    .sort((a, b) => b.score - a.score).slice(0, 3)
    .map(({ j }) => {
      const e = EMP.get(j.employerId); const s = appliedStates[j.id];
      return {
        job: j, employerId: j.employerId, employerName: e?.name ?? j.employerId, employerVerified: Boolean(e?.verified),
        saved: jobbag.includes(j.id), applied: Boolean(s), appliedState: s, contract: contracts[j.id],
        match: matchFor(j), newToday: isNewToday(j),
      } satisfies AppJobRow;
    });

  return {
    row,
    description: descriptionFor(job.id),
    requirements: requirementLines(job.id),
    employer: {
      id: emp?.id ?? job.employerId, name: emp?.name ?? job.employerId, country: emp?.country ?? job.country,
      city: emp?.city ?? job.city, sector: job.sector, verified: Boolean(emp?.verified),
      licenseNo: emp?.licenseNo ?? "—", placements: emp?.placements ?? 0, rating: emp?.rating ?? 4,
      about: emp?.about ?? "Vetted WORKMO partner employer.", since: emp?.since ?? 2022,
      terms: termsFor(job.employerId), reviews: reviewsFor(job.employerId),
    },
    coverage: coverageFor(job.id),
    similar,
  };
}

export async function askAboutJob(jobId: string, question: string): Promise<{ threadId: string } & SimResult> {
  await fakeLatency();
  const threadId = simRef("MSG").replace("WM-MSG-", "WM-MSG-");
  return { threadId, ok: true, mode: "simulated", ref: threadId, note: `Your question about ${jobId} is queued for WORKMO support. Phase 2 opens the thread in Messages; nothing was sent.` };
}
