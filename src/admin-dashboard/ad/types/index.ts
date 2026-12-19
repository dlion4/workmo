export type Role =
  | "super-admin"
  | "jobs-admin"
  | "finance-admin"
  | "verification-admin"
  | "recruitment-admin"
  | "sos-admin"
  | "compliance-admin";

export type Permission =
  | "view:clients"
  | "edit:clients"
  | "delete:clients"
  | "status:clients"
  | "onboard:clients"
  | "rectify:records"
  | "change:figures"
  | "mark:loan-free"
  | "approve:change-requests"
  | "view:jobs"
  | "manage:jobs"
  | "delete:jobs"
  | "manage:employers"
  | "import:feeds"
  | "boost:jobs"
  | "view:applications"
  | "verify:applications"
  | "view:finance"
  | "approve:loans"
  | "pay:commissions"
  | "view:sos"
  | "dispatch:sos"
  | "view:recruiters"
  | "manage:rbac"
  | "view:audit"
  | "export:audit"
  | "view:contracts"
  | "manage:contracts"
  | "publish:contracts"
  | "edit:templates";

export type Region =
  | "gulf"
  | "europe"
  | "usa"
  | "japan"
  | "canada"
  | "uk"
  | "australia"
  | "local"
  | "other";

export type Sector =
  | "domestic"
  | "construction"
  | "hospitality"
  | "healthcare"
  | "driver"
  | "security"
  | "factory"
  | "agriculture"
  | "it"
  | "engineering"
  | "sales"
  | "teaching";

export type ContractType =
  | "total-cover"
  | "half-half"
  | "customizable"
  | "user-covers-all"
  | "sponsored"
  | "endowment"
  | "local-first";

export type ApplicationState =
  | "submitted"
  | "verifying"
  | "approved"
  | "contracted"
  | "secured"
  | "abroad"
  | "working"
  | "repaying"
  | "completed"
  | "rejected"
  | "frozen";

export type MemberStatus = "active" | "locked" | "frozen" | "suspended" | "completed" | "loan-free";
export type VerificationState = "verified" | "pending" | "flagged" | "unverified";
export type LoanStatus = "none" | "applied" | "approved" | "disbursed" | "repaying" | "settled" | "overdue" | "written-off" | "declined";
export type JobStatus = "draft" | "published" | "closed";

export interface Member {
  id: string; // WM-MBR-00101
  name: string;
  email: string;
  phone: string;
  nationalId: string;
  passportNo?: string;
  county: string;
  region: Region;
  country: string;
  status: MemberStatus;
  verificationState: VerificationState;
  applicationState: ApplicationState;
  contractType: ContractType;
  loanStatus: LoanStatus;
  role: "worker" | "recruiter" | "admin";
  dashboardDefault: "jobs" | "finance" | "recruiter" | "admin";
  walletBalanceKes: number;
  totalFinancedKes: number;
  totalRepaidKes: number;
  bankName: string;
  bankAccount: string;
  mpesaPhone: string;
  nextOfKin: string;
  nextOfKinPhone: string;
  jobTitle?: string;
  employerName?: string;
  createdAt: string;
  lastActive: string;
  avatarInitials: string;
  recruiterId?: string;
  recruiterName?: string;
  notes?: string;
}

export interface JobRequirement {
  key: string;
  label: string;
  mandatory: boolean;
  regionSpecific?: boolean;
}

export interface Job {
  id: string; // WM-JOB-0401
  title: string;
  sector: Sector;
  region: Region;
  country: string;
  city: string;
  employerId: string;
  employerName: string;
  salaryNative: string;
  salaryKes: number;
  contractEligible: ContractType[];
  requirements: JobRequirement[];
  positionsOpen: number;
  positionsFilled: number;
  applicationsCount: number;
  closingDate: string; // ISO EAT
  status: JobStatus;
  publishScope: "public" | "recruiters-only" | "verified-only";
  featured: boolean;
  featuredRank?: number;
  boostBadge?: "Featured" | "Urgent Hire" | "Zero Upfront" | "High Pay";
  boostExpiresAt?: string;
  summary: string;
  benefits: string[];
  createdAt: string;
  updatedAt: string;
  createdBy: string;
}

export interface Employer {
  id: string; // WM-EMP-001
  name: string;
  country: string;
  city: string;
  region: Region;
  sector: Sector;
  verified: boolean;
  licenseNo: string;
  licenseExpiry: string;
  contactName: string;
  contactEmail: string;
  contactPhone: string;
  placementCount: number;
  activeJobsCount: number;
  rating: number;
  termsSummary: string;
  accommodationProvided: boolean;
  medicalInsurance: boolean;
  annualLeaveDays: number;
  contractTemplates: string[];
  complianceStatus: "compliant" | "renewal-due" | "under-review";
}

export interface JobFeedSource {
  id: string;
  name: string;
  provider: string;
  region: Region;
  endpointType: "RSS" | "REST API" | "Partner XML";
  status: "ready-ui" | "synced" | "syncing";
  lastSyncedAt: string;
  itemsQueued: number;
  autoMapContracts: boolean;
}

export interface JobFeedItem {
  id: string;
  sourceId: string;
  sourceName: string;
  externalRef: string;
  title: string;
  employerName: string;
  country: string;
  city: string;
  region: Region;
  sector: Sector;
  salaryNative: string;
  salaryKes: number;
  positionsOpen: number;
  closingDate: string;
  ingestedAt: string;
  status: "queued" | "published" | "rejected";
  suggestedContracts: ContractType[];
  notes: string;
}

export interface ChangeRequest {
  id: string; // WM-CR-2026-001
  memberId: string;
  memberName: string;
  field: "mpesa-phone" | "bank-account" | "wallet-pin" | "next-of-kin";
  fieldLabel: string;
  oldValue: string;
  newValue: string;
  reason: string;
  otpVerified: boolean;
  submittedAt: string;
  status: "pending" | "approved" | "rejected";
  reviewedBy?: string;
  reviewNote?: string;
  sourcePage: "J-15" | "F-4";
}

export interface VerificationFactor {
  factor: string;
  status: "verified" | "pending" | "rejected";
  evidence: string;
}

export interface Application {
  id: string; // WM-APP-2026-00101
  memberId: string;
  memberName: string;
  memberPhone: string;
  memberCounty: string;
  jobId: string;
  jobTitle: string;
  country: string;
  region: Region;
  sector: Sector;
  contractType: ContractType;
  workmoFinancedKes: number;
  workerPaidUpfrontKes: number;
  state: ApplicationState;
  stateTrail: { state: string; at: string; actor: string }[];
  verificationFactors: VerificationFactor[];
  documentsStatus: {
    passport: "verified" | "uploading" | "missing";
    medical: "verified" | "uploading" | "missing";
    policeClearance: "verified" | "uploading" | "missing";
    visa: "verified" | "uploading" | "missing";
    contract: "signed" | "pending" | "missing";
  };
  recruiterName?: string;
  verifier?: string;
  createdAt: string;
  flagged?: boolean;
}

export interface LocalCoverRequest {
  id: string; // WM-LFC-2026-0001
  applicationId: string;
  memberId: string;
  memberName: string;
  county: string;
  employerName: string;
  jobTitle: string;
  requestedKes: number;
  disbursedKes?: number;
  breakdown: { item: string; amountKes: number }[];
  comprehensiveDetails: { label: string; value: string }[];
  factors: VerificationFactor[];
  status: "pending" | "disbursed" | "rejected";
  submittedAt: string;
  reviewedBy?: string;
  note?: string;
}

export interface EndowmentCriterion {
  criterion: string;
  met: boolean | null;
  note: string;
}

export interface SponsorEndowmentCase {
  id: string; // WM-SPO-2026-0001
  applicationId: string;
  memberId: string;
  memberName: string;
  kind: "sponsored" | "endowment";
  sponsorName?: string;
  sponsorType?: "NGO" | "Employer" | "Individual" | "Religious Org" | "County Fund";
  sponsorRegNo?: string;
  sponsorCommitmentKes?: number;
  sponsorVerified?: boolean;
  sponsorEvidence?: string;
  endowmentCriteria?: EndowmentCriterion[];
  householdIncomeKes?: number;
  vulnerabilityScore?: number;
  status: "pending" | "approved" | "rejected";
  submittedAt: string;
  reviewedBy?: string;
  note?: string;
}

export type LineItemKey =
  | "passport"
  | "medical"
  | "visa"
  | "offer-letter"
  | "air-ticket"
  | "training"
  | "accommodation"
  | "transport"
  | "processing-fee";

export type CoverageValue = "workmo" | "worker" | "sponsor" | "split" | "none";
export type RepaymentModel = "fixed" | "payg" | "lump";

export interface ContractEligibility {
  kycLevel: "standard" | "enhanced" | "full";
  references: number;
  priorDefaults: "none" | "review" | "allowed";
  expenseLegitimacy: boolean;
  employerConfirmation: boolean;
  sponsorVerification: boolean;
  endowmentCriteria: boolean;
  notes: string[];
}

export interface ContractProduct {
  id: ContractType;
  label: string;
  shortLabel: string;
  tagline: string;
  description: string;
  icon: string;
  active: boolean;
  clientsCount: number;
  financedKes: number;
  coverage: Record<LineItemKey, CoverageValue>;
  ratePct: number;
  processingFeeKes: number;
  defaultModel: RepaymentModel;
  termMonthsMin: number;
  termMonthsMax: number;
  instalmentCapPct: number;
  eligibility: ContractEligibility;
  criteria: string[];
  termsText: string;
  version: string;
  lastEditedAt: string;
  lastEditedBy: string;
}

export interface ContractTemplate {
  id: string;
  name: string;
  category: "employment" | "repayment" | "endowment" | "sponsor" | "local-cover" | "recruiter";
  description: string;
  contractTypes: ContractType[];
  eSignEnabled: boolean;
  version: string;
  signers: string[];
  clauses: number;
  status: "active" | "draft" | "archived";
  updatedAt: string;
  updatedBy: string;
  hash: string;
}

export interface Loan {
  id: string;
  memberId: string;
  memberName: string;
  contractType: ContractType;
  principalKes: number;
  totalRepayableKes: number;
  balanceKes: number;
  repaidKes: number;
  instalmentKes: number;
  nextInstalmentAt: string;
  status: Exclude<LoanStatus, "none">;
  disbursementChannel: "mpesa" | "bank" | "virtual";
  model: "fixed" | "payg" | "lump";
  termMonths: number;
  coSignRequired?: boolean;
  coSignedBy?: string;
  recruiterName?: string;
  restructureCount?: number;
  lastRestructuredAt?: string;
  writtenOffKes?: number;
  clearanceCertNo?: string;
  clearedAt?: string;
  declineReason?: string;
}

export type LoanCollectionStatus = "collected" | "scheduled" | "retrying" | "missed" | "grace" | "not-started";
export type LoanCollectionMode = "auto-sweep" | "stk-push" | "bank-deduction" | "manual";

export interface LoanCollection {
  loanId: string;
  memberId: string;
  memberName: string;
  mode: LoanCollectionMode;
  status: LoanCollectionStatus;
  channel: "mpesa" | "bank" | "virtual";
  amountDueKes: number;
  attempts: number;
  missedPayments: number;
  lastOutcome: string;
  lastAttemptAt: string | null;
  nextRetryAt?: string;
  graceEndsAt?: string;
}

export interface AdvanceRecord {
  id: string; // WM-ADV-2026-0001
  memberId: string;
  memberName: string;
  county: string;
  product: "salary-bridge" | "medical-topup" | "visa-fast-track" | "landing-stipend";
  productLabel: string;
  amountKes: number;
  repaidKes: number;
  balanceKes: number;
  termMonths: 1 | 2 | 3;
  instalmentKes: number;
  nextDueAt: string;
  channel: "mpesa" | "bank" | "virtual";
  status: "pending" | "active" | "repaying" | "settled" | "overdue";
  createdAt: string;
}

export interface VirtualAccountRecord {
  id: string; // WM-VAC-000101
  memberId: string;
  memberName: string;
  bankName: string;
  paybill: string;
  accountNoMasked: string;
  balanceKes: number;
  lastCreditKes: number;
  lastCreditAt: string;
  salaryRedirectActive: boolean;
  linkedLoanId?: string;
  status: "active" | "frozen" | "pending";
}

export interface PendingSettlementRecord {
  id: string; // WM-STL-2026-001
  batchRef: string;
  category: "loan-disbursement" | "advance-payout" | "recruiter-commission" | "sos-claim" | "virtual-sweep";
  counterparty: string;
  channel: "mpesa" | "bank" | "virtual";
  amountKes: number;
  itemsCount: number;
  createdAt: string;
  status: "pending-cosign" | "queued" | "settled" | "failed";
  requiresCoSign: boolean;
  coSignedBy?: string;
}

export interface LedgerTransactionRecord {
  id: string; // WM-LED-000901
  txnRef: string;
  date: string;
  entryType: "disbursement" | "repayment" | "advance" | "commission" | "sos-claim" | "deposit" | "sweep" | "write-off";
  counterparty: string;
  debitAccount: string;
  creditAccount: string;
  amountKes: number;
  channel: "mpesa" | "bank" | "virtual" | "internal";
  status: "posted" | "pending" | "exception";
  note: string;
}

export interface FinanceAlertRecord {
  id: string; // WM-FIN-ALT-01
  category: "overdue-cluster" | "failed-collection" | "reconciliation-drift" | "treasury-shortfall";
  severity: "critical" | "warning" | "info";
  title: string;
  description: string;
  affectedCount: number;
  exposureKes: number;
  slaLabel: string;
  entityRef: string;
  status: "open" | "resolved";
}

export interface SosIncident {
  id: string;
  memberId: string;
  memberName: string;
  memberPhone: string;
  category: "medical-emergency" | "passport-seized" | "workplace-distress" | "stranded-transport" | "contract-breach";
  country: string;
  city: string;
  severity: "critical" | "high" | "medium";
  status: "triggered" | "acknowledged" | "dispatched" | "extracting" | "repatriated" | "resolved";
  agentId?: string;
  agentName?: string;
  agentPhone?: string;
  eta: string;
  timeline: { state: string; at: string; note: string }[];
  fundClaimKes: number;
  consulateRef?: string;
  createdAt: string;
}

export interface Recruiter {
  id: string;
  name: string;
  phone: string;
  region: Region;
  county: string;
  commissionModel: "per-head" | "recurring";
  perHeadKes: number;
  recurringKes: number;
  recruitsCount: number;
  solidCount: number;
  commissionsPayableKes: number;
  commissionsPaidKes: number;
  referralsActive: number;
  status: "active" | "suspended" | "pending";
  payoutMethod: "mpesa" | "bank";
  accountNumber: string;
  lastActive: string;
}

export interface AuditEntry {
  id: string;
  actor: string;
  actorRole: string;
  action: string;
  entity: "Member" | "Job" | "Employer" | "JobFeed" | "Application" | "Loan" | "SosIncident" | "RecruiterBatch" | "ChangeRequest" | "TeamMember" | "Alert" | "Contract" | "ContractTemplate" | "Advance" | "Treasury";
  entityId: string;
  beforeValue?: string;
  afterValue?: string;
  reason: string;
  timestamp: string;
  ip: string;
  requiresCoSign?: boolean;
  coSignedBy?: string;
}

export interface AlertItem {
  id: string;
  type: "verification-backlog" | "overdue-loan" | "failed-disbursement" | "sos-unacknowledged" | "compliance-gap";
  severity: "critical" | "warning" | "info";
  title: string;
  description: string;
  count: number;
  amountKes?: number;
  deadline?: string;
  status: "unresolved" | "investigating" | "resolved";
  entityRef?: string;
}

export interface TeamMember {
  id: string;
  name: string;
  role: string;
  team: string;
  avatar: string;
  isOnline: boolean;
  activeTask?: string;
  lastPing: string;
}
