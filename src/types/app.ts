/* Jobs & Services dashboard types (workmoMO.md §12, §6). Phase 2 maps 1:1 to Prisma. */

import type { ContractType, Job } from "@/types";

export type AppState =
  | "saved" | "contracted" | "applied" | "verifying" | "approved" | "secured"
  | "abroad" | "working" | "repaying" | "completed" | "rejected" | "frozen";

export const APP_FLOW: AppState[] = [
  "saved", "contracted", "applied", "verifying", "approved", "secured", "abroad", "working", "repaying", "completed",
];
export const TERMINAL_STATES: AppState[] = ["completed", "rejected", "frozen"];

export interface NextAction {
  label: string;
  due?: string;   // ISO, EAT
  href: string;
}

export interface MemberApp {
  id: string;     // WM-APP-2026-00412
  jobId: string;
  state: AppState;
  contract?: ContractType;
  updatedAt: string;
  next?: NextAction;
}

export interface SavedJob {
  jobId: string;
  savedAt: string;
  contract?: ContractType;
}

export interface ResolvedSaved extends SavedJob {
  job: Job;
  employerName: string;
}

export type DocStatus = "missing" | "uploaded" | "verifying" | "signed";

export interface PendingDoc {
  id: string;
  name: string;
  requiredFor: string;
  status: DocStatus;
  due: string;    // ISO, EAT
  action: "upload" | "esign";
}

export type AlertTone = "critical" | "warn" | "info" | "ok";

export interface AlertItem {
  id: string;
  tone: AlertTone;
  title: string;
  body: string;
  at: string;
  href?: string;
  cta?: string;
}

export interface TimelineItem {
  id: string;
  at: string;
  title: string;
  kind: "app" | "doc" | "finance" | "sos" | "job";
  group: "recent" | "upcoming";
  href: string;
}

export interface FinanceSnapshot {
  walletKes: number;
  approvedKes: number;
  loanKes: number | null;               // null = not disbursed yet
  nextInstalment: { due: string; amountKes: number } | null;
  nextNote: string;
  sosFundKes: number;
  sosTier: string;
  sosContributionKes: number;
  sosCadence: "monthly" | "2-weekly";
  repaymentModel: string;
}

export interface WorkerFile {
  id: string;
  name: string;
  firstName: string;
  county: string;
  recruiter: { id: string; name: string; hub: string } | null;
}

export interface CommandCenterData {
  file: WorkerFile;
  applications: MemberApp[];
  saved: SavedJob[];
  docs: PendingDoc[];
  finance: FinanceSnapshot;
  alerts: AlertItem[];
  timeline: TimelineItem[];
}

/* ------------------------- J-2 job listings -------------------------------- */

export interface MatchFactor {
  id: string;
  icon: string;
  label: string;
  hit: boolean;
  weight: number;
  note: string;
}

export interface MatchBreakdown {
  score: number;
  factors: MatchFactor[];
  gaps: string[];
}

export interface WorkerProfile {
  regions: string[];
  sectors: string[];
  minSalaryKes: number;
  languages: string[];
  licences: string[];
  experienceSectors: string[];
  localOnly: boolean;
  county: string;
}

export interface SavedFilterSet {
  id: string;
  name: string;
  query: string;      // serialized filter string
  savedAt: string;
}

export type JobMode = "all" | "saved" | "applied" | "recommended" | "closing";
export type JobSort = "relevant" | "newest" | "closing" | "salary-high" | "salary-low";

export interface AppJobQuery {
  q: string;
  mode: JobMode;
  scope: "all" | "abroad" | "local";
  regions: string[];
  sectors: string[];
  contracts: ContractType[];
  minSalaryKes: number;
  maxSalaryKes: number;
  matchesOnly: boolean;
  sort: JobSort;
}

export interface AppJobRow {
  job: Job;
  employerName: string;
  employerId: string;
  employerVerified: boolean;
  saved: boolean;
  applied: boolean;
  appliedState?: AppState;
  contract?: ContractType;
  match: MatchBreakdown;
  newToday: boolean;
}

export interface AppJobsResult {
  rows: AppJobRow[];
  counts: Record<JobMode, number>;
  facets: { regions: { value: string; label: string; count: number }[]; sectors: { value: string; label: string; count: number }[]; contracts: { value: ContractType; label: string; count: number }[] };
  profile: WorkerProfile;
}

/* ---------------------- J-3 job detail & apply ----------------------------- */

export type ReqStatus = "have" | "uploading" | "missing" | "na";

export interface RequirementLine {
  id: string;             // Requirement key or custom (biometrics, interview…)
  label: string;
  group: "identity" | "medical" | "visa" | "employer" | "travel" | "training" | "legal";
  regionNote?: string;    // e.g. "Gulf adds IQAMA + Wafid medical"
  costKes?: number;
  leadTime: string;
  status: ReqStatus;
  owner: "worker" | "workmo" | "employer";
  docId?: string;
}

export interface JobDescription {
  duties: string[];
  hours: string;
  contractLength: string;
  benefits: string[];
  accommodation: { type: "employer" | "workmo" | "worker"; detail: string };
  leave: string;
  repatriation: string;
  probation: string;
  overtime: string;
}

export interface EmployerReview {
  id: string;
  initials: string;
  county: string;
  role: string;
  rating: 1 | 2 | 3 | 4 | 5;
  placedMonthsAgo: number;
  quote: string;
  verified: boolean;
}

export interface CoverageEstimate {
  contract: ContractType;
  label: string;
  totalKes: number;
  workmoKes: number;
  workerKes: number;
  sponsorKes: number;
  ratePct?: number;
  feesKes?: number;
  monthlyKes: number;
  months: number;
  eligible: boolean;
}

export interface JobDetailData {
  row: AppJobRow;
  description: JobDescription;
  requirements: RequirementLine[];
  employer: {
    id: string; name: string; country: string; city: string; sector: string; verified: boolean;
    licenseNo: string; placements: number; rating: number; about: string; since: number;
    terms: { label: string; value: string }[];
    reviews: EmployerReview[];
  };
  coverage: CoverageEstimate[];
  similar: AppJobRow[];
}

/* ---------------------------- J-4 services -------------------------------- */

export type ServiceState = "eligible" | "in-progress" | "done" | "not-eligible";
export type RequestStatus = "requested" | "scheduled" | "in-progress" | "completed" | "cancelled";

export interface WorkerService {
  slug: string;
  name: string;
  icon: string;
  blurb: string;
  priceKes: number;
  unit: string;
  coveredBy: ContractType[];
  state: ServiceState;
  stateNote: string;
  eta: string;
  lineItem: string;
}

export interface ServiceRequest {
  id: string;
  slug: string;
  service: string;
  status: RequestStatus;
  requestedAt: string;
  eta: string;
  agent: { name: string; role: string; phone: string };
  costKes: number;
  coveredBy: ContractType | "self";
  receiptId?: string;
  note?: string;
}

export interface TrainingAssignment {
  moduleId: string;
  title: string;
  icon: string;
  venue: string;
  startsAt: string;
  endsAt: string;
  days: number;
  progressPct: number;
  attendedDays: number;
  certificate: "issued" | "pending" | "not-started";
  sessions: { id: string; date: string; topic: string; attendance: "present" | "absent" | "upcoming" }[];
}

export interface PipelineStage {
  id: string;
  label: string;
  icon: string;
  status: "done" | "active" | "pending" | "blocked";
  at?: string;
  note: string;
  docId?: string;
}

export interface Accommodation {
  id: string;
  name: string;
  address: string;
  county: string;
  checkIn: string;
  checkOut: string;
  room: string;
  amenities: string[];
  rules: string[];
  houseLead: { name: string; phone: string };
  status: "not-needed" | "booked" | "staying" | "checked-out";
  monthlyKes: number;
  inspection: { at: string; by: string; score: number };
}

export interface ServiceHistoryItem {
  id: string;
  service: string;
  slug: string;
  deliveredAt: string;
  costKes: number;
  coveredBy: ContractType | "self";
  receiptId: string;
  rating?: 1 | 2 | 3 | 4 | 5;
}

export interface ServicesData {
  services: WorkerService[];
  requests: ServiceRequest[];
  training: TrainingAssignment[];
  pipeline: PipelineStage[];
  accommodation: Accommodation;
  history: ServiceHistoryItem[];
  faq: { q: string; a: string }[];
}
