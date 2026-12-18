import type { Role } from "@/admin-dashboard/lib/types";
import type { AuditEntry } from "@/admin-dashboard/data/mock";

/** A single permission vocabulary powers the matrix, individual grants and checks. */
export const PERMISSION_GROUPS = [
  { label: "People & jobs", permissions: ["clients.view", "clients.edit", "jobs.post", "applications.verify"] },
  { label: "Money & contracts", permissions: ["loans.approve", "loans.disburse", "commissions.pay", "contracts.manage"] },
  { label: "Command & governance", permissions: ["sos.dispatch", "teams.manage", "audit.view", "audit.export"] },
] as const;

export type PermissionKey = (typeof PERMISSION_GROUPS)[number]["permissions"][number];

export const PERMISSIONS: { key: PermissionKey; label: string; short: string; risk: "standard" | "high"; description: string }[] = [
  { key: "clients.view", label: "View clients", short: "View clients", risk: "standard", description: "Read client profiles and placement history." },
  { key: "clients.edit", label: "Edit clients", short: "Edit clients", risk: "high", description: "Correct or rectify client records with a reason." },
  { key: "jobs.post", label: "Post jobs", short: "Post jobs", risk: "standard", description: "Publish, edit and close employer job listings." },
  { key: "applications.verify", label: "Verify applications", short: "Verify apps", risk: "standard", description: "Run identity, sponsor and local-cover verification." },
  { key: "loans.approve", label: "Approve loans", short: "Approve loans", risk: "high", description: "Approve loans and advances within assigned scope." },
  { key: "loans.disburse", label: "Disburse", short: "Disburse", risk: "high", description: "Release approved funds through the ledger." },
  { key: "commissions.pay", label: "Pay commissions", short: "Pay commissions", risk: "high", description: "Settle recruiter commissions via wallet, M-Pesa or bank." },
  { key: "contracts.manage", label: "Manage contracts", short: "Contracts", risk: "high", description: "Manage contract terms, coverage matrix and templates." },
  { key: "sos.dispatch", label: "Dispatch SOS", short: "Dispatch SOS", risk: "high", description: "Assign agents, handle incidents and repatriation." },
  { key: "teams.manage", label: "Manage team", short: "Manage team", risk: "high", description: "Invite team admins and manage the RBAC matrix." },
  { key: "audit.view", label: "View audit", short: "View audit", risk: "standard", description: "Read the immutable org audit trail." },
  { key: "audit.export", label: "Export audit", short: "Export audit", risk: "high", description: "Export HMAC-sealed regulator-ready records." },
];

export const TEAM_ROLES: { id: Role; label: string; short: string; team?: string; icon: string }[] = [
  { id: "super", label: "Super Admin", short: "Super Admin", icon: "bi-shield-fill-check" },
  { id: "jobs", label: "Jobs Admin", short: "Jobs", team: "jobs", icon: "bi-briefcase" },
  { id: "finance", label: "Finance Admin", short: "Finance", team: "finance", icon: "bi-cash-stack" },
  { id: "verification", label: "Verification Admin", short: "Verification", team: "verification", icon: "bi-patch-check" },
  { id: "recruitment", label: "Recruitment Admin", short: "Recruitment", team: "recruitment", icon: "bi-person-badge" },
  { id: "sos", label: "SOS Ops", short: "SOS Ops", team: "sos", icon: "bi-exclamation-octagon" },
  { id: "compliance", label: "Compliance Admin", short: "Compliance", team: "compliance", icon: "bi-shield-check" },
];

export const DEFAULT_ROLE_MATRIX: Record<Role, PermissionKey[]> = {
  super: PERMISSIONS.map((p) => p.key),
  jobs: ["clients.view", "jobs.post", "audit.view"],
  finance: ["clients.view", "loans.approve", "loans.disburse", "commissions.pay", "audit.view"],
  verification: ["clients.view", "applications.verify", "audit.view"],
  recruitment: ["clients.view", "commissions.pay", "audit.view"],
  sos: ["clients.view", "sos.dispatch", "audit.view"],
  compliance: ["clients.view", "clients.edit", "contracts.manage", "audit.view", "audit.export"],
};

export const TEAMS = [
  { id: "jobs", name: "Jobs", lead: "Kevin Ochieng", mission: "Listings, employers & feeds", scope: "Gulf, Europe and local employers", icon: "bi-briefcase", tone: "blue" },
  { id: "finance", name: "Finance", lead: "Daniel Korir", mission: "Loans, treasury & settlements", scope: "Disbursements, reconciliation, commissions", icon: "bi-cash-stack", tone: "gold" },
  { id: "verification", name: "Verification / Onboarding", lead: "Sylvia Muthoni", mission: "Eligibility & placement checks", scope: "KYC, sponsors, local-cover, endowments", icon: "bi-patch-check", tone: "purple" },
  { id: "recruitment", name: "Recruitment", lead: "Wanjiru Njoroge", mission: "Ground network & referrals", scope: "Recruiters, commission cycles, payouts", icon: "bi-person-badge", tone: "green" },
  { id: "sos", name: "SOS Ops", lead: "Farah Noor", mission: "Incident command & dispatch", scope: "Agents, claims, repatriation, consulates", icon: "bi-exclamation-octagon", tone: "red" },
  { id: "compliance", name: "Compliance", lead: "Susan Wafula", mission: "Governance & worker rights", scope: "KYC / AML, employer vetting, regulator", icon: "bi-shield-check", tone: "navy" },
] as const;

export type TeamId = (typeof TEAMS)[number]["id"];
export type TeamStatus = "online" | "away" | "offline" | "suspended" | "removed";

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: Role;
  team: TeamId | "command";
  scope: string;
  status: TeamStatus;
  lastSeen: string;
  joinedAt: string;
  twoFactor: boolean;
  overrides: Partial<Record<PermissionKey, boolean>>;
  note?: string;
}

export const TEAM_MEMBERS: TeamMember[] = [
  { id: "WM-ADM-001", name: "Achieng' Kamau", email: "admin@workmo.co.ke", phone: "+254 712 440 109", role: "super", team: "command", scope: "Organisation-wide", status: "online", lastSeen: "2026-02-18T09:42:00+03:00", joinedAt: "2023-10-10T09:00:00+03:00", twoFactor: true, overrides: {} },
  { id: "WM-ADM-002", name: "Kevin Ochieng", email: "jobs@workmo.co.ke", phone: "+254 710 836 214", role: "jobs", team: "jobs", scope: "Gulf + Europe", status: "online", lastSeen: "2026-02-18T09:41:00+03:00", joinedAt: "2024-02-06T09:00:00+03:00", twoFactor: true, overrides: {} },
  { id: "WM-ADM-003", name: "Miriam Wambui", email: "miriam.wambui@workmo.co.ke", phone: "+254 733 221 840", role: "jobs", team: "jobs", scope: "Local + Nairobi", status: "online", lastSeen: "2026-02-18T09:35:00+03:00", joinedAt: "2024-08-21T10:00:00+03:00", twoFactor: true, overrides: { "clients.view": false } },
  { id: "WM-ADM-004", name: "Joseph Kiplagat", email: "joseph.kiplagat@workmo.co.ke", phone: "+254 722 531 602", role: "jobs", team: "jobs", scope: "Japan + Canada", status: "away", lastSeen: "2026-02-18T08:55:00+03:00", joinedAt: "2025-03-04T09:00:00+03:00", twoFactor: true, overrides: {} },
  { id: "WM-ADM-005", name: "Daniel Korir", email: "finance@workmo.co.ke", phone: "+254 738 991 450", role: "finance", team: "finance", scope: "All Kenya", status: "online", lastSeen: "2026-02-18T09:39:00+03:00", joinedAt: "2023-11-12T09:00:00+03:00", twoFactor: true, overrides: {} },
  { id: "WM-ADM-006", name: "Ruth Njeri", email: "ruth.njeri@workmo.co.ke", phone: "+254 704 270 883", role: "finance", team: "finance", scope: "Treasury + reconciliation", status: "online", lastSeen: "2026-02-18T09:27:00+03:00", joinedAt: "2024-09-16T09:00:00+03:00", twoFactor: true, overrides: { "loans.disburse": false } },
  { id: "WM-ADM-007", name: "Josephine Wairimu", email: "josephine.wairimu@workmo.co.ke", phone: "+254 725 198 774", role: "finance", team: "finance", scope: "Advances + collections", status: "offline", lastSeen: "2026-02-17T16:15:00+03:00", joinedAt: "2025-02-09T09:00:00+03:00", twoFactor: true, overrides: { "commissions.pay": false } },
  { id: "WM-ADM-008", name: "Sylvia Muthoni", email: "verification@workmo.co.ke", phone: "+254 719 312 465", role: "verification", team: "verification", scope: "Gulf + local cover", status: "online", lastSeen: "2026-02-18T09:31:00+03:00", joinedAt: "2024-01-18T09:00:00+03:00", twoFactor: true, overrides: {} },
  { id: "WM-ADM-009", name: "Peter Mwangi", email: "peter.mwangi@workmo.co.ke", phone: "+254 748 426 502", role: "verification", team: "verification", scope: "Europe + sponsored", status: "away", lastSeen: "2026-02-18T08:50:00+03:00", joinedAt: "2024-07-19T09:00:00+03:00", twoFactor: true, overrides: {} },
  { id: "WM-ADM-010", name: "Asha Mohammed", email: "asha.mohammed@workmo.co.ke", phone: "+254 703 218 967", role: "verification", team: "verification", scope: "Canada + endowment", status: "online", lastSeen: "2026-02-18T09:30:00+03:00", joinedAt: "2025-05-24T09:00:00+03:00", twoFactor: true, overrides: {} },
  { id: "WM-ADM-011", name: "Wanjiru Njoroge", email: "recruitment@workmo.co.ke", phone: "+254 728 913 430", role: "recruitment", team: "recruitment", scope: "All ground regions", status: "online", lastSeen: "2026-02-18T09:38:00+03:00", joinedAt: "2024-04-11T09:00:00+03:00", twoFactor: true, overrides: {} },
  { id: "WM-ADM-012", name: "Brian Ndungu", email: "brian.ndungu@workmo.co.ke", phone: "+254 716 557 109", role: "recruitment", team: "recruitment", scope: "Coast + Western", status: "offline", lastSeen: "2026-02-17T17:45:00+03:00", joinedAt: "2025-06-03T09:00:00+03:00", twoFactor: true, overrides: { "commissions.pay": false } },
  { id: "WM-ADM-013", name: "Farah Noor", email: "sos@workmo.co.ke", phone: "+254 739 772 120", role: "sos", team: "sos", scope: "Gulf response", status: "online", lastSeen: "2026-02-18T09:40:00+03:00", joinedAt: "2024-03-28T09:00:00+03:00", twoFactor: true, overrides: {} },
  { id: "WM-ADM-014", name: "Musa Abdullahi", email: "musa.abdullahi@workmo.co.ke", phone: "+254 701 225 781", role: "sos", team: "sos", scope: "Europe + consulates", status: "away", lastSeen: "2026-02-18T09:02:00+03:00", joinedAt: "2025-01-14T09:00:00+03:00", twoFactor: true, overrides: {} },
  { id: "WM-ADM-015", name: "Susan Wafula", email: "compliance@workmo.co.ke", phone: "+254 720 639 144", role: "compliance", team: "compliance", scope: "KYC / AML + regulator", status: "online", lastSeen: "2026-02-18T09:36:00+03:00", joinedAt: "2024-02-02T09:00:00+03:00", twoFactor: true, overrides: {} },
  { id: "WM-ADM-016", name: "Esther Chelangat", email: "esther.chelangat@workmo.co.ke", phone: "+254 742 348 519", role: "compliance", team: "compliance", scope: "Employer vetting", status: "offline", lastSeen: "2026-02-17T16:45:00+03:00", joinedAt: "2025-04-05T09:00:00+03:00", twoFactor: true, overrides: { "audit.export": false } },
];

export type RequestStatus = "pending" | "approved" | "declined";
export interface AccessRequest {
  id: string;
  memberId: string;
  permission: PermissionKey;
  scope: string;
  reason: string;
  submittedAt: string;
  status: RequestStatus;
  reviewer?: string;
  decidedAt?: string;
  decisionReason?: string;
}

export const ACCESS_REQUESTS: AccessRequest[] = [
  { id: "WM-AR-204", memberId: "WM-ADM-003", permission: "clients.view", scope: "Nairobi employers", reason: "Need candidate details to check employer references before publishing local jobs.", submittedAt: "2026-02-18T08:22:00+03:00", status: "pending" },
  { id: "WM-AR-203", memberId: "WM-ADM-006", permission: "loans.disburse", scope: "Treasury, Kenya", reason: "Cover afternoon disbursement queue while Daniel is handling reconciliation.", submittedAt: "2026-02-18T07:48:00+03:00", status: "pending" },
  { id: "WM-AR-202", memberId: "WM-ADM-012", permission: "commissions.pay", scope: "Coast + Western", reason: "Run monthly recruiter payouts for my assigned ground regions.", submittedAt: "2026-02-17T16:14:00+03:00", status: "pending" },
  { id: "WM-AR-201", memberId: "WM-ADM-009", permission: "clients.edit", scope: "Europe sponsors", reason: "Correct sponsor details on verified Europe applications without waiting for a cross-team handoff.", submittedAt: "2026-02-17T13:05:00+03:00", status: "pending" },
  { id: "WM-AR-200", memberId: "WM-ADM-014", permission: "audit.export", scope: "Europe incidents", reason: "Attach incident records to consulate case files in a regulator-ready format.", submittedAt: "2026-02-14T09:00:00+03:00", status: "approved", reviewer: "Achieng' Kamau", decidedAt: "2026-02-14T11:05:00+03:00", decisionReason: "Case-specific exports approved for Europe scope." },
  { id: "WM-AR-199", memberId: "WM-ADM-010", permission: "contracts.manage", scope: "Endowment", reason: "Change endowment terms directly during eligibility review.", submittedAt: "2026-02-13T10:34:00+03:00", status: "declined", reviewer: "Achieng' Kamau", decidedAt: "2026-02-13T15:20:00+03:00", decisionReason: "Contract changes require contract team review; verification keeps read scope." },
  { id: "WM-AR-198", memberId: "WM-ADM-004", permission: "clients.view", scope: "Japan + Canada", reason: "Review passport expiry before job feed shortlisting.", submittedAt: "2026-02-12T14:45:00+03:00", status: "approved", reviewer: "Achieng' Kamau", decidedAt: "2026-02-12T16:12:00+03:00", decisionReason: "Time-bound access for shortlist checks." },
  { id: "WM-AR-197", memberId: "WM-ADM-007", permission: "commissions.pay", scope: "Collections", reason: "Need to settle referral bonuses during reconciliation.", submittedAt: "2026-02-10T09:22:00+03:00", status: "declined", reviewer: "Daniel Korir", decidedAt: "2026-02-10T13:04:00+03:00", decisionReason: "Segregation of duties: collections cannot also settle commissions." },
  { id: "WM-AR-196", memberId: "WM-ADM-016", permission: "audit.view", scope: "Employer vetting", reason: "Read prior employer checks before issuing a clearance report.", submittedAt: "2026-02-07T12:30:00+03:00", status: "approved", reviewer: "Susan Wafula", decidedAt: "2026-02-08T09:15:00+03:00", decisionReason: "Read-only access within employer vetting scope." },
  { id: "WM-AR-195", memberId: "WM-ADM-012", permission: "jobs.post", scope: "Coast", reason: "Publish vetted employer roles from ground referrals.", submittedAt: "2026-02-04T11:05:00+03:00", status: "approved", reviewer: "Achieng' Kamau", decidedAt: "2026-02-04T15:00:00+03:00", decisionReason: "Approved for vetted Coast employers only." },
];

export interface Guardrail {
  id: string;
  action: string;
  scope: string;
  thresholdKes?: number;
  signer: string;
  lastCheck: string;
  icon: string;
  severity: "standard" | "critical";
}

export const GUARDRAILS: Guardrail[] = [
  { id: "WM-4E-01", action: "Payout channel add / change", scope: "Any account or rail", signer: "Finance + Super Admin", lastCheck: "2026-02-17T10:20:00+03:00", icon: "bi-wallet2", severity: "critical" },
  { id: "WM-4E-02", action: "Disbursement cap changes", scope: "All product limits", signer: "Finance + Super Admin", lastCheck: "2026-02-16T15:30:00+03:00", icon: "bi-sliders", severity: "critical" },
  { id: "WM-4E-03", action: "Loan write-off", scope: "Any write-off", signer: "Finance + Compliance", lastCheck: "2026-02-12T11:14:00+03:00", icon: "bi-eraser", severity: "critical" },
  { id: "WM-4E-04", action: "Large disbursement", scope: "Principal above threshold", thresholdKes: 250000, signer: "Finance + Super Admin", lastCheck: "2026-02-18T09:05:00+03:00", icon: "bi-bank2", severity: "critical" },
  { id: "WM-4E-05", action: "Contract configuration", scope: "Rates, terms and coverage", signer: "Compliance + Super Admin", lastCheck: "2026-02-11T14:08:00+03:00", icon: "bi-file-earmark-lock", severity: "standard" },
  { id: "WM-4E-06", action: "RBAC matrix change", scope: "Any role permission", signer: "Second admin + Super Admin", lastCheck: "2026-02-14T16:05:00+03:00", icon: "bi-diagram-3", severity: "critical" },
  { id: "WM-4E-07", action: "Wallet PIN change", scope: "Any member wallet", signer: "Finance + Compliance", lastCheck: "2026-02-06T10:43:00+03:00", icon: "bi-key", severity: "standard" },
  { id: "WM-4E-08", action: "Mark loan free", scope: "Any outstanding balance", signer: "Finance + Super Admin", lastCheck: "2026-02-03T13:22:00+03:00", icon: "bi-patch-check", severity: "critical" },
];

const audit = (id: string, at: string, actor: string, role: string, action: string, entity: string, before: string, after: string, reason: string): AuditEntry => ({
  id, at, actor, role, action, entity, before, after, reason, ip: "41.90.12.7", ua: "Chrome 133 / macOS",
});

export const TEAM_AUDIT: AuditEntry[] = [
  audit("WM-AUD-5509", "2026-02-17T16:46:00+03:00", "Achieng' Kamau", "Super Admin", "access.requested", "Brian Ndungu", "commissions.pay: excluded", "request: pending", "Coast / Western monthly payout coverage"),
  audit("WM-AUD-5508", "2026-02-17T13:07:00+03:00", "Peter Mwangi", "Verification Admin", "access.requested", "Peter Mwangi", "clients.edit: excluded", "request: pending", "Sponsor corrections in Europe scope"),
  audit("WM-AUD-5507", "2026-02-14T11:05:00+03:00", "Achieng' Kamau", "Super Admin", "access.approved", "Musa Abdullahi", "audit.export: excluded", "audit.export: granted / Europe", "Case-specific consulate record export; 4-eyes: Susan Wafula"),
  audit("WM-AUD-5506", "2026-02-13T15:20:00+03:00", "Achieng' Kamau", "Super Admin", "access.declined", "Asha Mohammed", "request: pending", "request: declined", "Contract changes remain with compliance; no cross-team edit"),
  audit("WM-AUD-5505", "2026-02-12T16:12:00+03:00", "Achieng' Kamau", "Super Admin", "access.approved", "Joseph Kiplagat", "clients.view: default", "clients.view: Japan / Canada", "Read-only passport expiry shortlist checks; 4-eyes: Susan Wafula"),
  audit("WM-AUD-5504", "2026-02-10T13:04:00+03:00", "Daniel Korir", "Finance Admin", "access.declined", "Josephine Wairimu", "request: pending", "request: declined", "Collections and commission settlement must be separate duties"),
  audit("WM-AUD-5503", "2026-02-08T09:15:00+03:00", "Susan Wafula", "Compliance Admin", "rbac.permission-granted", "Esther Chelangat", "audit.view: excluded", "audit.view: employer vetting", "Read prior vetting checks; request WM-AR-196"),
  audit("WM-AUD-5502", "2026-02-04T15:00:00+03:00", "Achieng' Kamau", "Super Admin", "rbac.permission-granted", "Brian Ndungu", "jobs.post: excluded", "jobs.post: Coast", "Vetted Coast employer roles only; 4-eyes: Kevin Ochieng"),
  audit("WM-AUD-5501", "2026-01-31T09:30:00+03:00", "Achieng' Kamau", "Super Admin", "rbac.matrix-updated", "Finance Admin", "loan.disburse: limit 200K", "loan.disburse: limit 250K", "Align disbursement approvals with bank settlement cap; 4-eyes: Daniel Korir"),
  audit("WM-AUD-5500", "2026-01-22T14:25:00+03:00", "Achieng' Kamau", "Super Admin", "team.member-invited", "Esther Chelangat", "no account", "Compliance Admin / employer vetting", "Expanded employer checks in Murang'a; 4-eyes: Susan Wafula"),
  audit("WM-AUD-5499", "2026-01-16T12:43:00+03:00", "Achieng' Kamau", "Super Admin", "guardrail.reviewed", "Large disbursement", "KES 200,000", "KES 250,000", "Treasury review; 4-eyes: Daniel Korir"),
  audit("WM-AUD-5498", "2026-01-08T11:00:00+03:00", "Susan Wafula", "Compliance Admin", "team.member-reinstated", "Peter Mwangi", "status: suspended", "status: online", "KYC dispute resolved and documented"),
];

export function roleName(role: Role): string {
  return TEAM_ROLES.find((r) => r.id === role)?.label ?? role;
}

export function effectivePermissions(member: TeamMember, matrix: Record<Role, PermissionKey[]>): PermissionKey[] {
  if (member.role === "super") return PERMISSIONS.map((p) => p.key);
  return PERMISSIONS.filter((p) => member.overrides[p.key] ?? matrix[member.role].includes(p.key)).map((p) => p.key);
}