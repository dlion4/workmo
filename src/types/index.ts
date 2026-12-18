/* WORKMO — shared domain types (workmoMO.md §12). Phase 2 maps 1:1 to Prisma. */

export type Region =
  | "gulf" | "europe" | "usa" | "japan" | "canada" | "uk" | "australia" | "local" | "other";

export type Sector =
  | "domestic" | "construction" | "hospitality" | "healthcare" | "driver"
  | "security" | "factory" | "agriculture" | "it" | "engineering" | "sales" | "teaching";

export type ContractType =
  | "total-cover" | "half-half" | "customizable" | "user-covers-all"
  | "sponsored" | "endowment" | "local-first";

export type LineItem =
  | "passport" | "medical" | "visa" | "offer-letter" | "air-ticket"
  | "training" | "accommodation" | "transport" | "processing-fee";

export type Requirement =
  | "passport" | "police-clearance" | "medical-fitness" | "offer-letter"
  | "air-ticket" | "iqama" | "gulf-medical" | "arabic-biodata" | "training"
  | "ds-160" | "visa-interview" | "coe" | "schengen-visa" | "insurance"
  | "lmes" | "work-permit";

export type JobStatus = "draft" | "published" | "closed";

export interface Employer {
  id: string;              // WM-EMP-0001
  name: string;
  country: string;
  region: Region;
  sector: Sector;
  verified: boolean;
  licenseNo: string;       // hiring license / CR where known
  placements: number;      // workers placed via WORKMO
  rating: number;          // 0-5
  about: string;
  city?: string;
  since?: number;          // partner since (year)
}

export interface Job {
  id: string;              // WM-JOB-0001
  title: string;
  sector: Sector;
  region: Region;
  country: string;
  city: string;
  employerId: string;
  salaryNative: string;    // e.g. "SAR 2,400"
  salaryKes: number;
  contractEligible: ContractType[];
  requirements: Requirement[];
  closingDate: string;     // ISO — EAT
  postedAt: string;        // ISO — EAT; drives "new today" badge
  status: JobStatus;
  vacancies: number;
  accommodation: "employer" | "workmo" | "worker";
  featured?: boolean;
  blurb: string;
}

export type CoverageSide = "workmo" | "worker" | "sponsor" | "split" | "none";

export interface ContractInfo {
  type: ContractType;
  label: string;
  tagline: string;
  colorVar: string;        // --contract-* token name
  icon: string;            // bootstrap icon class
  coverage: Record<LineItem, CoverageSide>;
  ratePct?: number;
  feesKes?: number;
  repaymentDefault: string;
  eligibility: string;
  bestFor: string;
}

export interface ServiceInfo {
  id: string;              // WM-SVC-001
  name: string;
  icon: string;
  blurb: string;
  priceKes?: number;       // from KES, where applicable
  simNote?: string;
}

export interface Testimonial {
  id: string;
  initials: string;        // anonymized
  homeCounty: string;
  role: string;
  country: string;
  region: Region;
  contractType: ContractType;
  placedMonthsAgo: number;
  financedKes: number;
  instalmentKes: number;
  quote: string;
}

export interface LandingStat {
  id: string;
  label: string;
  /** numeric target for count-up */
  value: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  icon: string;
  blurb: string;
}

export interface HowStep {
  step: number;
  icon: string;
  title: string;
  body: string;
  ctaLabel: string;
  ctaHref: string;
}

export interface NavLink {
  label: string;
  href: string;
}

export interface SimResult {
  ok: true;
  mode: "simulated";
  ref: string;
  note: string;
}

/* ------------------------------ H-2 About ---------------------------------- */

export interface TimelineMilestone {
  id: string;
  date: string;        // "Mar 2021"
  year: string;        // "2021"
  title: string;
  body: string;
  chip: { label: string; cls: string };
}

export interface ModelColumn {
  id: string;
  icon: string;
  title: string;
  body: string;
  items: string[];
}

export interface Leader {
  id: string;
  name: string;
  role: string;
  initials: string;
  base: string;
  bio: string;
  chip: string;
}

export interface ValueCard {
  id: string;
  icon: string;
  title: string;
  body: string;
  points: string[];
}

export interface AboutModel {
  columns: ModelColumn[];
  sampleFinancedKes: number;
  sampleInstalmentKes: number;
  sampleMonths: number;
}

/* ------------------------------ H-3 Company -------------------------------- */

export interface CompanyFact {
  id: string;
  label: string;
  value: number;
  suffix?: string;
  icon: string;
}

export interface LegalEntity {
  registeredName: string;
  tradingName: string;
  companyNo: string;          // BRS: PVT-XXXXXXXX
  incorporatedAt: string;     // ISO (EAT)
  kraPin: string;
  registeredOffice: string;
  postalAddress: string;
  directors: string[];
  auditors: string;
  bankers: { bank: string; paybill: string; account: string }[];
}

export type LicenceStatus = "active" | "filed" | "partnered";

export interface Licence {
  id: string;
  regulator: string;
  short: string;
  icon: string;
  title: string;
  number: string;
  validTo?: string;           // ISO (EAT)
  status: LicenceStatus;
  scope: string;
}

export interface ResidencyItem {
  id: string;
  icon: string;
  label: string;
  value: string;
}

export interface OfficeHoursSlot {
  days: number[];             // 0 = Sun … 6 = Sat (EAT)
  open: string;               // "08:00"
  close: string;              // "17:30"
}

export interface Office {
  id: string;
  name: string;
  kind: "hq" | "hub";
  county: string;
  address: string;
  landmark: string;
  phone: string;
  email: string;
  lead: string;
  leadRole: string;
  lon: number;                // real coordinates (Phase-2 live map)
  lat: number;
  pin?: { lon: number; lat: number }; // stylised display position on the stub map
  hours: OfficeHoursSlot[];
  hoursLabel: string[];
  services: string[];
  label: { side: "left" | "right"; dy: number };
}

export interface CompliancePillar {
  id: string;
  icon: string;
  title: string;
  body: string;
  points: string[];
  status: string;
  reviewedAt: string;         // ISO (EAT)
  href: string;
  hrefLabel: string;
}

export interface CommissionRow {
  id: string;
  type: string;
  amountKes: number;
  cadence: string;
  trigger: string;
  paidBy: string;
  workerCostKes: number;
}

export type PressKind = "press" | "award" | "milestone";

export interface PressItem {
  id: string;
  kind: PressKind;
  source: string;
  date: string;               // ISO (EAT)
  title: string;
  summary: string;
}

/* ------------------------------ H-7 Contact ------------------------------- */

export interface Channel {
  id: string;
  name: string;
  icon: string;
  value: string;
  detail: string;
  action: { kind: "tel" | "sms" | "mailto" | "whatsapp" | "link"; href: string; label: string };
}

export interface IntakeCard {
  id: string;
  icon: string;
  title: string;
  body: string;
  cta: string;
  href?: string;
  openForm?: { topic: string; message: string };
}

/* -------------------------------- H-10 SOS -------------------------------- */

export interface SosScenario {
  id: string;
  icon: string;
  title: string;
  body: string;
  firstAction: string;
  severity: "critical" | "urgent" | "high";
}

export interface DispatchStage {
  id: string;
  num: number;
  icon: string;
  title: string;
  who: string;
  within: string;
  body: string;
}

export interface FundTier {
  id: string;
  label: string;
  contributionKes: number;
  cadence: "monthly" | "2-weekly";
  coverKes: number;
  includes: string[];
}

export interface SafetyProtocol {
  id: string;
  icon: string;
  title: string;
  body: string;
  cadence: string;
  how: string;
}

/* -------------------------------- H-8 Terms ------------------------------- */

export interface TermDef {
  term: string;
  means: string;
}

export interface TermsSection {
  id: string;
  num: string;
  title: string;
  clauses: { heading: string; body: string }[];
}

export interface CareerRole {
  id: string;
  title: string;
  team: string;
  location: string;
  type: "Full-time" | "Shift-based" | "Contract" | "Commission";
  closes: string;             // ISO (EAT)
  summary: string;
  recruiter?: boolean;
}

/* ------------------------------ H-4 Services ------------------------------- */

/** what a service maps to in the contract coverage matrix */
export type ServiceLineKey = LineItem | "sos" | "repatriation";

export interface ServiceCatalogItem {
  slug: string;
  name: string;
  icon: string;
  tagline: string;
  includes: string[];
  lineKey: ServiceLineKey;
  priceLabel: string;
  defaultEta: string;
}

export interface CoverageRow {
  slug: string;
  name: string;
  icon: string;
  priceLabel: string;
  cells: Record<ContractType, CoverageSide>;
}

export interface TrainingCohort {
  id: string;
  startsAt: string;           // ISO (EAT)
  seatsTotal: number;
  seatsLeft: number;
}

export interface TrainingModule {
  id: string;
  title: string;
  sector: Sector;
  icon: string;
  durationDays: number;
  hoursLabel: string;
  venue: string;
  blurb: string;
  outcomes: string[];
  feeKes: number;
  cohorts: TrainingCohort[];
}

export interface PipelineStep {
  id: string;
  order: number;
  icon: string;
  title: string;
  by: "worker" | "workmo" | "employer";
  duration: string;
  checks: string;
}

export interface RegionChecklist {
  region: Region;
  label: string;
  leadTime: string;
  items: Requirement[];
}

export interface ServiceLevel {
  id: "standard" | "priority" | "express";
  label: string;
  icon: string;
  surchargeKes: number;
  promise: string;
  features: string[];
}

export interface EtaRow {
  slug: string;
  name: string;
  standard: string;
  priority: string;
  express: string;
}

/* ------------------------------- H-5 Jobs ---------------------------------- */

export type ScopeFilter = "all" | "abroad" | "local";
export type SortKey = "newest" | "closing" | "salary-high" | "salary-low";

/** board filters — the source of truth; mirrored to the URL (deep-linkable) */
export interface JobFilters {
  q: string;
  scope: ScopeFilter;
  regions: Region[];
  sectors: Sector[];
  contracts: ContractType[];
  minSalaryKes: number;
  maxSalaryKes: number;
  sort: SortKey;
  employerId?: string;
}

export interface JobBoardMeta {
  salaryFloor: number;
  salaryCeiling: number;
  salaryStep: number;
  contractLabels: Record<string, string>;
}

export interface FacetOption<T extends string> {
  value: T;
  label: string;
  count: number;
}

export interface BoardFacets {
  regions: FacetOption<Region>[];
  sectors: FacetOption<Sector>[];
  contracts: FacetOption<ContractType>[];
}

export interface JobWithEmployer extends Job {
  employerName: string;
  employerVerified: boolean;
}

export interface JobBoardResult {
  jobs: JobWithEmployer[];
  facets: BoardFacets;
  meta: JobBoardMeta;
}

export interface SpotlightEmployer {
  id: string;
  name: string;
  city?: string;
  country: string;
  region: Region;
  sector: Sector;
  about: string;
  placements: number;
  rating: number;
  openJobs: number;
  totalVacancies: number;
}

/** read the board query string (Next searchParams) into typed filters */
export function parseJobFilters(raw: Record<string, string | string[] | undefined>): JobFilters {
  const str = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
  const list = <T extends string>(v: string | string[] | undefined, allowed: readonly T[]): T[] =>
    (Array.isArray(v) ? v : str(v).split(","))
      .map((x) => x.trim())
      .filter((x): x is T => allowed.includes(x as T));
  const REGIONS: Region[] = ["gulf", "europe", "usa", "japan", "canada", "uk", "australia", "local", "other"];
  const SECTORS: Sector[] = ["domestic", "construction", "hospitality", "healthcare", "driver", "security", "factory", "agriculture", "it", "engineering", "sales", "teaching"];
  const CONTRACTS: ContractType[] = ["total-cover", "half-half", "customizable", "user-covers-all", "sponsored", "endowment", "local-first"];
  const scope = str(raw.scope);
  const sort = str(raw.sort);
  const num = (v: string | string[] | undefined) => {
    const n = Number.parseInt(str(v), 10);
    return Number.isFinite(n) && n >= 0 ? n : undefined;
  };
  return {
    q: str(raw.q).slice(0, 80),
    scope: scope === "abroad" || scope === "local" ? scope : "all",
    regions: list(raw.region, REGIONS),
    sectors: list(raw.sector, SECTORS),
    contracts: list(raw.contract, CONTRACTS),
    minSalaryKes: num(raw.min) ?? 0,
    maxSalaryKes: num(raw.max) ?? Number.MAX_SAFE_INTEGER,
    sort: (["newest", "closing", "salary-high", "salary-low"] as const).includes(sort as SortKey) ? (sort as SortKey) : "newest",
    employerId: str(raw.employer).slice(0, 24) || undefined,
  };
}

/** filters → compact query string (only non-default keys are kept) */
export function serializeJobFilters(f: JobFilters): string {
  const p = new URLSearchParams();
  if (f.q) p.set("q", f.q);
  if (f.scope !== "all") p.set("scope", f.scope);
  if (f.regions.length) p.set("region", f.regions.join(","));
  if (f.sectors.length) p.set("sector", f.sectors.join(","));
  if (f.contracts.length) p.set("contract", f.contracts.join(","));
  if (f.minSalaryKes > 0) p.set("min", String(f.minSalaryKes));
  if (f.maxSalaryKes < Number.MAX_SAFE_INTEGER) p.set("max", String(f.maxSalaryKes));
  if (f.sort !== "newest") p.set("sort", f.sort);
  if (f.employerId) p.set("employer", f.employerId);
  const qs = p.toString();
  return qs ? `?${qs}` : "";
}

export const SALARY_STEPS = [0, 50000, 100000, 150000, 200000, 300000] as const;

/** salary presets as [min, max] bands (max = Infinity → open-ended) */
export const SALARY_BANDS: { label: string; min: number; max: number }[] = [
  { label: "Any salary", min: 0, max: Number.MAX_SAFE_INTEGER },
  { label: "Under KES 50k", min: 0, max: 49999 },
  { label: "KES 50k – 100k", min: 50000, max: 99999 },
  { label: "KES 100k – 200k", min: 100000, max: 199999 },
  { label: "KES 200k+", min: 200000, max: Number.MAX_SAFE_INTEGER },
];
