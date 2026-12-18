export type AdminRole = "super" | "jobs" | "finance";
export type AdminDomain = "jobs" | "verification" | "finance" | "sos" | "recruitment" | "compliance" | "teams";
export type AdminAction = "onboard" | "post-job" | "approve-loan" | "dispatch-sos" | "pay-commission" | "delegate" | "correct" | "lock" | "freeze" | "suspend" | "reinstate" | "complete" | "loan-free" | "duplicate" | "delete";
export interface AdminRecord {
  id: string;
  name: string;
  county: string;
  region: string;
  status: string;
  amountKes: number;
  phone: string;
  updatedAt: string;
}
export interface AdminApplication extends AdminRecord {
  job: string;
  contract: string;
  stage: "submitted" | "verifying" | "approved" | "rejected" | "contracted" | "secured";
}
export interface AdminIncident extends AdminRecord {
  severity: "critical" | "high" | "moderate";
  agent: string;
  eta: string;
  category: string;
}
export interface AdminRecruiter extends AdminRecord {
  placements: number;
  pendingPayoutKes: number;
  commissionKes: number;
}
export interface AdminAlert {
  id: string;
  title: string;
  detail: string;
  domain: AdminDomain;
  severity: "critical" | "warning" | "info";
  count: number;
  route: string;
}
export interface AdminTeam {
  id: string;
  name: string;
  role: string;
  domain: AdminDomain;
  online: boolean;
  queue: number;
}
export interface AdminAudit {
  id: string;
  actor: string;
  action: string;
  entity: string;
  before: string;
  after: string;
  reason: string;
  at: string;
  ip: string;
  userAgent: string;
}
export interface AdminDashboard {
  ribbon: { clients: number; verifying: number; activeLoansKes: number; walletPoolKes: number; sos: number; recruiters: number; online: number };
  kpis: { members: number; placed: number; financedKes: number; repaidKes: number; outstandingKes: number; advancesKes: number; sosPoolKes: number; commissionsKes: number };
  applications: AdminApplication[];
  incidents: AdminIncident[];
  recruiters: AdminRecruiter[];
  members: AdminRecord[];
  loans: AdminRecord[];
  alerts: AdminAlert[];
  teams: AdminTeam[];
  audit: AdminAudit[];
  flow: { month: string; disbursements: number; repayments: number; advances: number; commissions: number }[];
}
export interface ExecuteAdminActionInput {
  action: AdminAction;
  entityId: string;
  reason: string;
  pin: string;
  otp: string;
  coSign: boolean;
  figureKes?: number;
  scope?: AdminDomain;
}