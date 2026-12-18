export type RegionKey = "gulf" | "europe" | "usa" | "japan" | "canada" | "local" | "other";

export type SectorKey =
  | "facilities"
  | "hospitality"
  | "construction"
  | "healthcare"
  | "driver"
  | "security"
  | "factory"
  | "agriculture"
  | "engineering"
  | "domestic"
  | "sales";

export type ContractKey =
  | "total-cover"
  | "half-half"
  | "customizable"
  | "user-covers"
  | "sponsored"
  | "endowment"
  | "local-first";

export type EngagementStatus = "saved" | "applied" | "verifying" | "contracted" | "secured" | "working";

export type Terms = {
  salaryBand: string;
  salaryMin: number;
  salaryMax: number;
  currency: string;
  hoursPerWeek: number;
  leaveDays: number;
  accommodation: string;
  accommodationProvided: boolean;
  repatriation: string;
  repatriationCovered: boolean;
  contractLength: string;
  contractMonths: number;
  notice: string;
  overtime: string;
  probation: string;
  medical: string;
};

export type EmployerReview = {
  id: string;
  initials: string;
  county: string;
  role: string;
  rating: number;
  date: string;
  text: string;
};

export type EmployerDoc = {
  id: string;
  name: string;
  type: "offer-letter" | "employment-contract" | "permit" | "insurance" | "visa-stamp" | "license";
  issued: string;
  status: "verified" | "signed" | "expiring" | "draft";
};

export type EmployerPlacement = {
  id: string;
  role: string;
  country: string;
  workers: number;
  active: boolean;
};

export type Engagement = {
  status: EngagementStatus;
  applicationRef: string;
  contract: ContractKey;
  contractLabel: string;
  stageNote: string;
  updated: string;
};

export type Employer = {
  id: string;
  slug: string;
  name: string;
  legalEntity: string;
  country: string;
  city: string;
  region: RegionKey;
  sector: SectorKey;
  sectorLabel: string;
  verified: boolean;
  license: string;
  rating: number;
  reviewCount: number;
  placements: number;
  activePlacements: number;
  founded: number;
  about: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  terms: Terms;
  placementsList: EmployerPlacement[];
  reviewsList: EmployerReview[];
  documents: EmployerDoc[];
  engagement?: Engagement;
  saved: boolean;
};

export type EmployerSideDocument = {
  id: string;
  employerId: string;
  employerName: string;
  worker: string;
  title: string;
  type: string;
  issued: string;
  ref: string;
  status: "signed" | "awaiting-signature" | "verified" | "expiring";
};

export type IssueReport = {
  id: string;
  ref: string;
  employerName: string;
  category: string;
  filed: string;
  status: "under-review" | "awaiting-worker" | "resolved";
};

export type SavedSearch = {
  id: string;
  name: string;
  region: RegionKey | "all";
  sector: SectorKey | "all";
  createdAt: string;
};
