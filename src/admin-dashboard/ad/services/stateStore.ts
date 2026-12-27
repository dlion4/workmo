import { useState, useEffect, useCallback } from "react";
import {
  Member,
  Job,
  Employer,
  JobFeedSource,
  JobFeedItem,
  ChangeRequest,
  Application,
  Loan,
  SosIncident,
  Recruiter,
  AuditEntry,
  AlertItem,
  Role,
  Permission,
  JobStatus,
  MemberStatus,
  LocalCoverRequest,
  SponsorEndowmentCase,
  ContractProduct,
  ContractTemplate,
  LineItemKey,
  CoverageValue,
  AdvanceRecord,
  VirtualAccountRecord,
  PendingSettlementRecord,
  LedgerTransactionRecord,
  FinanceAlertRecord,
  LoanCollection,
} from "../types";
import {
  initialMembers,
  initialJobs,
  initialEmployers,
  initialFeedSources,
  initialFeedItems,
  initialChangeRequests,
  initialApplications,
  initialLoans,
  initialSosIncidents,
  initialRecruiters,
  initialAlerts,
  initialAuditEntries,
} from "../data/mockData";
import { ad4ExtraApplications, ad4ExtraMembers, initialLocalCoverRequests, initialSponsorCases } from "../data/ad4MockData";
import { initialContractProducts, initialContractTemplates, initialContractPublishState, initialContractAuditEntries } from "../data/ad5MockData";
import {
  initialAdvances,
  initialVirtualAccounts,
  initialPendingSettlements,
  initialLedgerTransactions,
  initialFinanceAlerts,
} from "../data/ad6MockData";
import { ad7ExtraLoans, initialLoanCollections } from "../data/ad7MockData";
import {
  initialTreasuryMovements,
  initialPartnerBanks,
  initialReconBreaks,
  initialFloatLines,
  type TreasuryMovement,
  type TreasuryMovementKind,
  type TreasuryRail,
  type PartnerBankBalance,
  type ReconciliationBreak,
  type FloatLine,
} from "../data/ad8MockData";
import { defaultRequirementsForRegion, memberInitials } from "../utils/format";

export interface ToastMessage {
  id: string;
  type: "success" | "danger" | "warning" | "info";
  title: string;
  message: string;
  timestamp: string;
}

const ALL_PERMS: Permission[] = [
  "view:clients", "edit:clients", "delete:clients", "status:clients", "onboard:clients",
  "rectify:records", "change:figures", "mark:loan-free", "approve:change-requests",
  "view:jobs", "manage:jobs", "delete:jobs", "manage:employers", "import:feeds", "boost:jobs",
  "view:applications", "verify:applications",
  "view:finance", "approve:loans", "pay:commissions",
  "view:sos", "dispatch:sos", "view:recruiters",
  "manage:rbac", "view:audit", "export:audit",
  "view:contracts", "manage:contracts", "publish:contracts", "edit:templates",
];

const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  "super-admin": ALL_PERMS,
  "jobs-admin": ["view:clients", "view:jobs", "manage:jobs", "manage:employers", "import:feeds", "boost:jobs", "view:applications", "view:audit", "view:contracts"],
  "finance-admin": ["view:clients", "view:jobs", "view:finance", "approve:loans", "pay:commissions", "change:figures", "approve:change-requests", "view:recruiters", "view:audit", "export:audit", "view:contracts", "manage:contracts"],
  "verification-admin": ["view:clients", "edit:clients", "onboard:clients", "view:jobs", "view:applications", "verify:applications", "view:audit", "view:contracts"],
  "recruitment-admin": ["view:clients", "view:jobs", "view:recruiters", "pay:commissions", "view:audit"],
  "sos-admin": ["view:clients", "view:sos", "dispatch:sos", "view:audit"],
  "compliance-admin": ["view:clients", "view:jobs", "manage:employers", "view:applications", "approve:change-requests", "view:audit", "export:audit", "view:contracts", "edit:templates"],
};

export const ROLE_META: Record<Role, { title: string; subtitle: string; actor: string }> = {
  "super-admin": { title: "Super Admin", subtitle: "Absolute Command · All Scopes", actor: "Davis Mwamburi" },
  "jobs-admin": { title: "Jobs Admin", subtitle: "Jobs, Employers & Feeds", actor: "Martin Kariuki" },
  "finance-admin": { title: "Finance Admin", subtitle: "Loans, Treasury & Payouts", actor: "Dr. Lilian Omolo" },
  "verification-admin": { title: "Verification Admin", subtitle: "KYC, Onboarding & States", actor: "Dennis Ndung'u" },
  "recruitment-admin": { title: "Recruitment Admin", subtitle: "Ground Teams & Commissions", actor: "Jackson Maina" },
  "sos-admin": { title: "SOS Ops", subtitle: "Incident Command & Dispatch", actor: "Zainab Rashid" },
  "compliance-admin": { title: "Compliance Admin", subtitle: "KYC/AML, Vetting & Audit", actor: "Mercy Jepchumba" },
};

// In-memory store (Phase 1 — zero network requests)
let globalMembers: Member[] = [...initialMembers, ...ad4ExtraMembers];
let globalJobs: Job[] = [...initialJobs];
let globalEmployers: Employer[] = [...initialEmployers];
let globalFeedSources: JobFeedSource[] = [...initialFeedSources];
let globalFeedItems: JobFeedItem[] = [...initialFeedItems];
let globalChangeRequests: ChangeRequest[] = [...initialChangeRequests];
let globalApplications: Application[] = [...initialApplications, ...ad4ExtraApplications];
let globalLocalCovers: LocalCoverRequest[] = [...initialLocalCoverRequests];
let globalSponsorCases: SponsorEndowmentCase[] = [...initialSponsorCases];
let globalLoans: Loan[] = [...initialLoans, ...ad7ExtraLoans];
let globalLoanCollections: LoanCollection[] = [...initialLoanCollections];
let globalTreasuryMovements: TreasuryMovement[] = [...initialTreasuryMovements];
let globalPartnerBanks: PartnerBankBalance[] = [...initialPartnerBanks];
let globalReconBreaks: ReconciliationBreak[] = [...initialReconBreaks];
let globalFloatLines: FloatLine[] = [...initialFloatLines];
let trxSeq = 13;
let globalSosIncidents: SosIncident[] = [...initialSosIncidents];
let globalRecruiters: Recruiter[] = [...initialRecruiters];
let globalAlerts: AlertItem[] = [...initialAlerts];
let globalAuditEntries: AuditEntry[] = [...initialAuditEntries, ...initialContractAuditEntries];
let globalContractProducts: ContractProduct[] = [...initialContractProducts];
let globalContractTemplates: ContractTemplate[] = [...initialContractTemplates];
let globalContractPublishState = { ...initialContractPublishState };
let globalAdvances: AdvanceRecord[] = [...initialAdvances];
const globalVirtualAccounts: VirtualAccountRecord[] = [...initialVirtualAccounts];
let globalPendingSettlements: PendingSettlementRecord[] = [...initialPendingSettlements];
let globalLedgerTransactions: LedgerTransactionRecord[] = [...initialLedgerTransactions];
let globalFinanceAlerts: FinanceAlertRecord[] = [...initialFinanceAlerts];
let templateSeq = 11;
let advSeq = 11;
let ledSeq = 913;
let certSeq = 101;
let globalRole: Role = "super-admin";
let globalToasts: ToastMessage[] = [];
let globalFlash: Record<string, string> = {};
let jobSeq = 414;
let memberSeq = 113;
let empSeq = 11;
let audSeq = 9487;

type Listener = () => void;
const listeners = new Set<Listener>();
const notify = () => listeners.forEach((l) => l());

function pushAudit(entry: Omit<AuditEntry, "id" | "actor" | "actorRole" | "timestamp" | "ip">) {
  const meta = ROLE_META[globalRole];
  const full: AuditEntry = {
    id: `WM-AUD-${audSeq++}`,
    actor: meta.actor,
    actorRole: meta.title,
    timestamp: new Date().toISOString(),
    ip: "102.215.78.19 (Nairobi, KE)",
    ...entry,
  };
  globalAuditEntries = [full, ...globalAuditEntries];
}

function triggerFlash(id: string, cls: "wm-flash-posted" | "wm-flash-received" | "wm-flash-overdue" | "wm-flash-approved") {
  globalFlash = { ...globalFlash, [id]: cls };
  notify();
  setTimeout(() => {
    const next = { ...globalFlash };
    delete next[id];
    globalFlash = next;
    notify();
  }, 850);
}

function reindexFeatured() {
  const featured = globalJobs
    .filter((j) => j.featured)
    .sort((a, b) => (a.featuredRank ?? 999) - (b.featuredRank ?? 999));
  const rankMap = new Map(featured.map((j, i) => [j.id, i + 1]));
  globalJobs = globalJobs.map((j) =>
    j.featured ? { ...j, featuredRank: rankMap.get(j.id) } : { ...j, featuredRank: undefined }
  );
}

export function useAdminState() {
  const [, setTick] = useState(0);

  useEffect(() => {
    const l = () => setTick((t) => t + 1);
    listeners.add(l);
    return () => { listeners.delete(l); };
  }, []);

  const currentRole = globalRole;
  const can = useCallback((perm: Permission) => ROLE_PERMISSIONS[currentRole].includes(perm), [currentRole]);

  const addToast = useCallback((type: ToastMessage["type"], title: string, message: string) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    globalToasts = [{ id, type, title, message, timestamp: new Date().toISOString() }, ...globalToasts.slice(0, 3)];
    notify();
    setTimeout(() => {
      globalToasts = globalToasts.filter((t) => t.id !== id);
      notify();
    }, 4200);
  }, []);

  const removeToast = useCallback((id: string) => {
    globalToasts = globalToasts.filter((t) => t.id !== id);
    notify();
  }, []);

  const setRole = useCallback((role: Role) => {
    globalRole = role;
    const m = ROLE_META[role];
    addToast("info", "RBAC Scope Switched", `Viewing as ${m.title} (${m.subtitle}). Unauthorized controls are hidden.`);
    notify();
  }, [addToast]);

  // ── CLIENTS (AD-2) ──────────────────────────────────────────────
  const updateMemberStatus = useCallback(
    (memberId: string, status: MemberStatus, reason: string, coSigner?: string) => {
      const m = globalMembers.find((x) => x.id === memberId);
      if (!m) return;
      const oldStatus = m.status;
      globalMembers = globalMembers.map((x) =>
        x.id === memberId
          ? {
              ...x,
              status,
              loanStatus: status === "loan-free" ? "settled" : x.loanStatus,
              applicationState: status === "completed" || status === "loan-free" ? "completed" : status === "frozen" ? "frozen" : x.applicationState,
              lastActive: new Date().toISOString(),
            }
          : x
      );
      if (status === "loan-free") {
        globalLoans = globalLoans.map((l) =>
          l.memberId === memberId ? { ...l, balanceKes: 0, repaidKes: l.totalRepayableKes, status: "settled" } : l
        );
      }
      pushAudit({
        action: `MEMBER_STATUS_${status.toUpperCase()}`,
        entity: "Member",
        entityId: memberId,
        beforeValue: `status: ${oldStatus}`,
        afterValue: `status: ${status}`,
        reason: reason || "Administrative status change",
        requiresCoSign: status === "loan-free",
        coSignedBy: coSigner,
      });
      triggerFlash(memberId, status === "locked" || status === "frozen" ? "wm-flash-overdue" : "wm-flash-approved");
      addToast("success", "Client Status Updated", `${m.name} (${m.id}) → ${status.toUpperCase()}.`);
    },
    [addToast]
  );

  const bulkUpdateMemberStatus = useCallback(
    (ids: string[], status: MemberStatus, reason: string) => {
      if (!ids.length) return;
      const set = new Set(ids);
      globalMembers = globalMembers.map((x) => (set.has(x.id) ? { ...x, status } : x));
      pushAudit({
        action: `BULK_MEMBER_${status.toUpperCase()}`,
        entity: "Member",
        entityId: `${ids.length} records`,
        beforeValue: ids.join(", "),
        afterValue: `status: ${status}`,
        reason: reason || "Bulk status action",
      });
      addToast("success", "Bulk Action Applied", `Updated ${ids.length} client(s) to ${status.toUpperCase()}.`);
      notify();
    },
    [addToast]
  );

  const onboardNewClient = useCallback(
    (input: Partial<Member> & { name: string; phone: string; nationalId: string; county: string }) => {
      const id = `WM-MBR-${String(memberSeq++).padStart(5, "0")}`;
      const newMember: Member = {
        id,
        name: input.name,
        email: input.email || `${input.name.toLowerCase().replace(/\s+/g, ".")}@workmo.ke`,
        phone: input.phone,
        nationalId: input.nationalId,
        passportNo: input.passportNo || "Pending",
        county: input.county,
        region: input.region || "gulf",
        country: input.country || "Kenya",
        status: input.status || "active",
        verificationState: input.verificationState || "pending",
        applicationState: input.applicationState || "submitted",
        contractType: input.contractType || "total-cover",
        loanStatus: input.loanStatus || "none",
        role: "worker",
        dashboardDefault: "jobs",
        walletBalanceKes: input.walletBalanceKes ?? 0,
        totalFinancedKes: input.totalFinancedKes ?? 0,
        totalRepaidKes: 0,
        bankName: input.bankName || "KCB Bank (522522)",
        bankAccount: input.bankAccount || "Pending",
        mpesaPhone: input.mpesaPhone || input.phone,
        nextOfKin: input.nextOfKin || "Not provided",
        nextOfKinPhone: input.nextOfKinPhone || "—",
        jobTitle: input.jobTitle || "Awaiting match",
        employerName: input.employerName || "—",
        recruiterId: input.recruiterId,
        recruiterName: input.recruiterName || "Direct (Admin)",
        notes: input.notes || "Onboarded via Super Admin wizard",
        createdAt: new Date().toISOString(),
        lastActive: new Date().toISOString(),
        avatarInitials: memberInitials(input.name),
      };
      globalMembers = [newMember, ...globalMembers];
      pushAudit({
        action: "ADMIN_ONBOARD_CLIENT",
        entity: "Member",
        entityId: id,
        afterValue: `${newMember.name} · ${newMember.county} · ${newMember.contractType}`,
        reason: input.notes || "Admin-assisted expedited onboarding",
      });
      triggerFlash(id, "wm-flash-approved");
      addToast("success", "Client Onboarded", `${newMember.name} registered as ${id}.`);
      return id;
    },
    [addToast]
  );

  const editClient = useCallback(
    (memberId: string, patch: Partial<Member>, reason: string) => {
      const m = globalMembers.find((x) => x.id === memberId);
      if (!m) return;
      globalMembers = globalMembers.map((x) =>
        x.id === memberId
          ? { ...x, ...patch, avatarInitials: patch.name ? memberInitials(patch.name) : x.avatarInitials, lastActive: new Date().toISOString() }
          : x
      );
      pushAudit({
        action: "MEMBER_EDITED",
        entity: "Member",
        entityId: memberId,
        beforeValue: `${m.name} · ${m.county}`,
        afterValue: `${patch.name ?? m.name} · ${patch.county ?? m.county}`,
        reason: reason || "Profile updated by admin",
      });
      triggerFlash(memberId, "wm-flash-posted");
      addToast("success", "Client Updated", `${patch.name ?? m.name} (${memberId}) saved and logged.`);
    },
    [addToast]
  );

  const rectifyMemberField = useCallback(
    (memberId: string, fieldLabel: string, beforeValue: string, afterValue: string, patch: Partial<Member>, reason: string) => {
      const m = globalMembers.find((x) => x.id === memberId);
      if (!m) return;
      globalMembers = globalMembers.map((x) => (x.id === memberId ? { ...x, ...patch } : x));
      pushAudit({
        action: "RECORD_RECTIFIED",
        entity: "Member",
        entityId: memberId,
        beforeValue: `${fieldLabel}: ${beforeValue}`,
        afterValue: `${fieldLabel}: ${afterValue}`,
        reason,
      });
      triggerFlash(memberId, "wm-flash-received");
      addToast("warning", "Record Rectified", `${m.name} — ${fieldLabel} updated with audit proof.`);
    },
    [addToast]
  );

  const removeClient = useCallback(
    (memberId: string, reason: string) => {
      const m = globalMembers.find((x) => x.id === memberId);
      if (!m) return;
      globalMembers = globalMembers.filter((x) => x.id !== memberId);
      pushAudit({
        action: "MEMBER_REMOVED",
        entity: "Member",
        entityId: memberId,
        beforeValue: `${m.name} (${m.status})`,
        afterValue: "removed",
        reason,
      });
      addToast("danger", "Client Removed", `${m.name} (${memberId}) archived from active directory.`);
      notify();
    },
    [addToast]
  );

  const decideChangeRequest = useCallback(
    (crId: string, decision: "approved" | "rejected", note: string) => {
      const cr = globalChangeRequests.find((c) => c.id === crId);
      if (!cr) return;
      globalChangeRequests = globalChangeRequests.map((c) =>
        c.id === crId ? { ...c, status: decision, reviewedBy: ROLE_META[globalRole].actor, reviewNote: note } : c
      );
      if (decision === "approved") {
        globalMembers = globalMembers.map((m) => {
          if (m.id !== cr.memberId) return m;
          if (cr.field === "mpesa-phone") return { ...m, mpesaPhone: cr.newValue, phone: cr.newValue };
          if (cr.field === "bank-account") return { ...m, bankAccount: cr.newValue };
          if (cr.field === "next-of-kin") return { ...m, nextOfKin: cr.newValue };
          return m;
        });
      }
      pushAudit({
        action: `CHANGE_REQUEST_${decision.toUpperCase()}`,
        entity: "ChangeRequest",
        entityId: crId,
        beforeValue: `${cr.fieldLabel}: ${cr.oldValue}`,
        afterValue: decision === "approved" ? `${cr.fieldLabel}: ${cr.newValue}` : "retained old value",
        reason: note || `Admin ${decision} request`,
        requiresCoSign: cr.field === "bank-account" || cr.field === "mpesa-phone",
      });
      addToast(decision === "approved" ? "success" : "warning", `Change Request ${decision}`, `${cr.id} (${cr.memberName}) ${decision}.`);
      notify();
    },
    [addToast]
  );

  // ── JOBS (AD-3) ─────────────────────────────────────────────────
  const createJob = useCallback(
    (input: Omit<Job, "id" | "createdAt" | "updatedAt" | "createdBy" | "applicationsCount" | "positionsFilled">) => {
      const id = `WM-JOB-${String(jobSeq++).padStart(4, "0")}`;
      const job: Job = {
        ...input,
        id,
        applicationsCount: 0,
        positionsFilled: 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        createdBy: ROLE_META[globalRole].actor,
      };
      globalJobs = [job, ...globalJobs];
      if (job.featured) reindexFeatured();
      globalEmployers = globalEmployers.map((e) =>
        e.id === job.employerId ? { ...e, activeJobsCount: e.activeJobsCount + 1 } : e
      );
      pushAudit({
        action: job.status === "published" ? "JOB_PUBLISHED" : "JOB_DRAFT_CREATED",
        entity: "Job",
        entityId: id,
        afterValue: `${job.title} · ${job.country} · ${job.status}`,
        reason: `Created via Job Builder (${job.publishScope})`,
      });
      triggerFlash(id, "wm-flash-approved");
      addToast("success", job.status === "published" ? "Job Published" : "Draft Saved", `${id} — ${job.title} (${job.country}).`);
      return id;
    },
    [addToast]
  );

  const updateJob = useCallback(
    (jobId: string, patch: Partial<Job>, reason?: string) => {
      const j = globalJobs.find((x) => x.id === jobId);
      if (!j) return;
      globalJobs = globalJobs.map((x) => (x.id === jobId ? { ...x, ...patch, updatedAt: new Date().toISOString() } : x));
      if ("featured" in patch || "featuredRank" in patch) reindexFeatured();
      pushAudit({
        action: "JOB_UPDATED",
        entity: "Job",
        entityId: jobId,
        beforeValue: `${j.title} (${j.status})`,
        afterValue: `${patch.title ?? j.title} (${patch.status ?? j.status})`,
        reason: reason || "Updated in Jobs Management",
      });
      triggerFlash(jobId, "wm-flash-posted");
      addToast("success", "Job Updated", `${jobId} — ${patch.title ?? j.title} saved.`);
    },
    [addToast]
  );

  const duplicateJob = useCallback(
    (jobId: string) => {
      const j = globalJobs.find((x) => x.id === jobId);
      if (!j) return;
      const id = `WM-JOB-${String(jobSeq++).padStart(4, "0")}`;
      const copy: Job = {
        ...j,
        id,
        title: `${j.title} (Copy)`,
        status: "draft",
        featured: false,
        featuredRank: undefined,
        boostBadge: undefined,
        applicationsCount: 0,
        positionsFilled: 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        createdBy: ROLE_META[globalRole].actor,
      };
      globalJobs = [copy, ...globalJobs];
      pushAudit({
        action: "JOB_DUPLICATED",
        entity: "Job",
        entityId: id,
        beforeValue: `source: ${jobId}`,
        afterValue: `${copy.title} (draft)`,
        reason: "Cloned from existing job listing",
      });
      triggerFlash(id, "wm-flash-posted");
      addToast("info", "Job Duplicated", `Created draft ${id} from ${jobId}.`);
      return id;
    },
    [addToast]
  );

  const setJobStatus = useCallback(
    (jobId: string, status: JobStatus, reason: string) => {
      const j = globalJobs.find((x) => x.id === jobId);
      if (!j) return;
      globalJobs = globalJobs.map((x) =>
        x.id === jobId
          ? { ...x, status, featured: status === "closed" ? false : x.featured, updatedAt: new Date().toISOString() }
          : x
      );
      reindexFeatured();
      pushAudit({
        action: `JOB_${status.toUpperCase()}`,
        entity: "Job",
        entityId: jobId,
        beforeValue: `status: ${j.status}`,
        afterValue: `status: ${status}`,
        reason: reason || `Job marked ${status}`,
      });
      triggerFlash(jobId, status === "published" ? "wm-flash-approved" : "wm-flash-overdue");
      addToast("success", `Job ${status}`, `${j.id} — ${j.title} is now ${status}.`);
    },
    [addToast]
  );

  const bulkSetJobStatus = useCallback(
    (ids: string[], status: JobStatus, reason: string) => {
      const set = new Set(ids);
      globalJobs = globalJobs.map((x) => (set.has(x.id) ? { ...x, status, featured: status === "closed" ? false : x.featured } : x));
      reindexFeatured();
      pushAudit({
        action: `BULK_JOB_${status.toUpperCase()}`,
        entity: "Job",
        entityId: `${ids.length} jobs`,
        beforeValue: ids.join(", "),
        afterValue: `status: ${status}`,
        reason,
      });
      addToast("success", "Bulk Job Update", `${ids.length} job(s) set to ${status}.`);
      notify();
    },
    [addToast]
  );

  const removeJob = useCallback(
    (jobId: string, reason: string) => {
      const j = globalJobs.find((x) => x.id === jobId);
      if (!j) return;
      globalJobs = globalJobs.filter((x) => x.id !== jobId);
      reindexFeatured();
      pushAudit({
        action: "JOB_REMOVED",
        entity: "Job",
        entityId: jobId,
        beforeValue: `${j.title} (${j.country})`,
        afterValue: "removed",
        reason,
      });
      addToast("danger", "Job Removed", `${jobId} permanently removed from board.`);
      notify();
    },
    [addToast]
  );

  const boostJob = useCallback(
    (jobId: string, badge: NonNullable<Job["boostBadge"]>, days: number) => {
      const j = globalJobs.find((x) => x.id === jobId);
      if (!j) return;
      const maxRank = globalJobs.reduce((m, x) => Math.max(m, x.featuredRank ?? 0), 0);
      globalJobs = globalJobs.map((x) =>
        x.id === jobId
          ? {
              ...x,
              featured: true,
              featuredRank: x.featuredRank ?? maxRank + 1,
              boostBadge: badge,
              boostExpiresAt: new Date(Date.now() + days * 86_400_000).toISOString(),
            }
          : x
      );
      reindexFeatured();
      pushAudit({
        action: "JOB_BOOSTED",
        entity: "Job",
        entityId: jobId,
        beforeValue: `featured: ${j.featured}`,
        afterValue: `featured: true · ${badge} (${days}d)`,
        reason: "Priority queue boost",
      });
      triggerFlash(jobId, "wm-flash-received");
      addToast("success", "Job Boosted", `${j.title} promoted with "${badge}" badge for ${days} days.`);
    },
    [addToast]
  );

  const unfeatureJob = useCallback(
    (jobId: string) => {
      const j = globalJobs.find((x) => x.id === jobId);
      if (!j) return;
      globalJobs = globalJobs.map((x) =>
        x.id === jobId ? { ...x, featured: false, featuredRank: undefined, boostBadge: undefined, boostExpiresAt: undefined } : x
      );
      reindexFeatured();
      pushAudit({
        action: "JOB_UNFEATURED",
        entity: "Job",
        entityId: jobId,
        beforeValue: `rank: #${j.featuredRank}`,
        afterValue: "featured: false",
        reason: "Removed from priority queue",
      });
      addToast("info", "Removed from Featured", `${j.title} returned to standard ranking.`);
      notify();
    },
    [addToast]
  );

  const moveFeaturedJob = useCallback((jobId: string, dir: -1 | 1) => {
    const list = globalJobs
      .filter((j) => j.featured)
      .sort((a, b) => (a.featuredRank ?? 999) - (b.featuredRank ?? 999));
    const idx = list.findIndex((j) => j.id === jobId);
    const target = idx + dir;
    if (idx < 0 || target < 0 || target >= list.length) return;
    [list[idx], list[target]] = [list[target], list[idx]];
    const map = new Map(list.map((j, i) => [j.id, i + 1]));
    globalJobs = globalJobs.map((j) => (map.has(j.id) ? { ...j, featuredRank: map.get(j.id) } : j));
    notify();
  }, []);

  // ── EMPLOYERS (AD-3 S4) ─────────────────────────────────────────
  const saveEmployer = useCallback(
    (input: Omit<Employer, "id" | "placementCount" | "activeJobsCount"> & { id?: string }) => {
      if (input.id) {
        globalEmployers = globalEmployers.map((e) => (e.id === input.id ? { ...e, ...input } : e));
        pushAudit({ action: "EMPLOYER_UPDATED", entity: "Employer", entityId: input.id, afterValue: `${input.name} · ${input.complianceStatus}`, reason: "Employer record updated" });
        addToast("success", "Employer Updated", `${input.name} saved.`);
        notify();
        return input.id;
      }
      const id = `WM-EMP-${String(empSeq++).padStart(3, "0")}`;
      const emp: Employer = { ...input, id, placementCount: 0, activeJobsCount: 0 };
      globalEmployers = [emp, ...globalEmployers];
      pushAudit({ action: "EMPLOYER_ADDED", entity: "Employer", entityId: id, afterValue: `${emp.name} (${emp.country})`, reason: "New partner employer onboarded" });
      addToast("success", "Employer Added", `${emp.name} (${id}) added to partner directory.`);
      notify();
      return id;
    },
    [addToast]
  );

  // ── JOB FEEDS (AD-3 S6) ─────────────────────────────────────────
  const syncFeedSource = useCallback(
    (sourceId: string) => {
      const src = globalFeedSources.find((s) => s.id === sourceId);
      if (!src) return;
      globalFeedSources = globalFeedSources.map((s) => (s.id === sourceId ? { ...s, status: "syncing" } : s));
      notify();
      setTimeout(() => {
        globalFeedSources = globalFeedSources.map((s) =>
          s.id === sourceId ? { ...s, status: "synced", lastSyncedAt: new Date().toISOString() } : s
        );
        pushAudit({
          action: "FEED_SYNCED",
          entity: "JobFeed",
          entityId: sourceId,
          afterValue: `synced (SIMULATED) · ${src.itemsQueued} queued`,
          reason: `Manual ingest sync triggered for ${src.name}`,
        });
        addToast("info", "Feed Synced (SIMULATED)", `${src.name} checked — queue up to date. Connects live in Phase 2.`);
        notify();
      }, 550);
    },
    [addToast]
  );

  const publishFeedItem = useCallback(
    (itemId: string, asDraft = false) => {
      const item = globalFeedItems.find((i) => i.id === itemId);
      if (!item) return;
      const emp = globalEmployers.find((e) => e.name === item.employerName) || globalEmployers[0];
      const newJobId = createJob({
        title: item.title,
        sector: item.sector,
        region: item.region,
        country: item.country,
        city: item.city,
        employerId: emp.id,
        employerName: item.employerName,
        salaryNative: item.salaryNative,
        salaryKes: item.salaryKes,
        contractEligible: item.suggestedContracts,
        requirements: defaultRequirementsForRegion(item.region),
        positionsOpen: item.positionsOpen,
        closingDate: item.closingDate,
        status: asDraft ? "draft" : "published",
        publishScope: "public",
        featured: false,
        summary: `Imported from ${item.sourceName} (${item.externalRef}). ${item.notes}`,
        benefits: ["Vetted partner employer", "WORKMO SOS coverage", "Financing contract eligible"],
      });
      globalFeedItems = globalFeedItems.map((i) => (i.id === itemId ? { ...i, status: "published" } : i));
      globalFeedSources = globalFeedSources.map((s) =>
        s.id === item.sourceId ? { ...s, itemsQueued: Math.max(0, s.itemsQueued - 1) } : s
      );
      pushAudit({
        action: "FEED_ITEM_IMPORTED",
        entity: "JobFeed",
        entityId: itemId,
        beforeValue: `queued (${item.externalRef})`,
        afterValue: `created ${newJobId} (${asDraft ? "draft" : "published"})`,
        reason: `Approved from ${item.sourceName}`,
      });
      notify();
    },
    [createJob]
  );

  const rejectFeedItem = useCallback(
    (itemId: string, reason: string) => {
      const item = globalFeedItems.find((i) => i.id === itemId);
      if (!item) return;
      globalFeedItems = globalFeedItems.map((i) => (i.id === itemId ? { ...i, status: "rejected" } : i));
      globalFeedSources = globalFeedSources.map((s) =>
        s.id === item.sourceId ? { ...s, itemsQueued: Math.max(0, s.itemsQueued - 1) } : s
      );
      pushAudit({
        action: "FEED_ITEM_REJECTED",
        entity: "JobFeed",
        entityId: itemId,
        beforeValue: item.title,
        afterValue: "rejected",
        reason: reason || "Rejected during feed review",
      });
      addToast("warning", "Feed Item Rejected", `${item.title} (${item.externalRef}) dismissed.`);
      notify();
    },
    [addToast]
  );

  // ── EXISTING AD-1 MUTATIONS ─────────────────────────────────────
  const changeLoanFigure = useCallback(
    (loanId: string, newPrincipal: number, newInstalment: number, reason: string) => {
      const loan = globalLoans.find((l) => l.id === loanId);
      if (!loan) return;
      const oldP = loan.principalKes;
      globalLoans = globalLoans.map((l) =>
        l.id === loanId
          ? { ...l, principalKes: newPrincipal, instalmentKes: newInstalment, balanceKes: Math.max(0, newPrincipal - l.repaidKes) }
          : l
      );
      pushAudit({
        action: "CHANGE_FIGURE",
        entity: "Loan",
        entityId: loanId,
        beforeValue: `principal: KES ${oldP.toLocaleString("en-KE")}`,
        afterValue: `principal: KES ${newPrincipal.toLocaleString("en-KE")}, inst: KES ${newInstalment.toLocaleString("en-KE")}`,
        reason: reason || "Super Admin balance adjustment",
      });
      addToast("warning", "Figure Adjusted", `Loan ${loanId} updated to KES ${newPrincipal.toLocaleString("en-KE")}.`);
      notify();
    },
    [addToast]
  );

  const rectifyApplication = useCallback(
    (appId: string, state: Application["state"], reason: string) => {
      const app = globalApplications.find((a) => a.id === appId);
      if (!app) return;
      const old = app.state;
      globalApplications = globalApplications.map((a) =>
        a.id === appId
          ? { ...a, state, stateTrail: [...a.stateTrail, { state, at: new Date().toISOString(), actor: ROLE_META[globalRole].actor }] }
          : a
      );
      globalMembers = globalMembers.map((m) => (m.id === app.memberId ? { ...m, applicationState: state } : m));
      pushAudit({
        action: "APPLICATION_STATE_CHANGE",
        entity: "Application",
        entityId: appId,
        beforeValue: `state: ${old}`,
        afterValue: `state: ${state}`,
        reason: reason || "State transition",
      });
      triggerFlash(appId, state === "rejected" ? "wm-flash-overdue" : "wm-flash-approved");
      addToast("success", "Application Updated", `${appId} → ${state.toUpperCase()}.`);
    },
    [addToast]
  );

  // ── AD-4 APPLICATIONS & VERIFICATION ───────────────────────────
  const verifyApplication = useCallback(
    (
      appId: string,
      decision: "approved" | "rejected" | "info",
      payload: {
        reason: string;
        factors: Application["verificationFactors"];
        docs?: Partial<Application["documentsStatus"]>;
      }
    ) => {
      const app = globalApplications.find((a) => a.id === appId);
      if (!app) return;
      const actor = ROLE_META[globalRole].actor;
      const before = app.state;
      const newState: Application["state"] =
        decision === "approved" ? "approved" : decision === "rejected" ? "rejected" : app.state === "submitted" ? "verifying" : app.state;
      const trailLabel = decision === "info" ? "info-requested" : newState;

      globalApplications = globalApplications.map((a) =>
        a.id === appId
          ? {
              ...a,
              state: newState,
              verifier: actor,
              verificationFactors: payload.factors,
              documentsStatus: payload.docs ? { ...a.documentsStatus, ...payload.docs } : a.documentsStatus,
              flagged: decision === "info",
              stateTrail: [...a.stateTrail, { state: trailLabel, at: new Date().toISOString(), actor }],
            }
          : a
      );
      globalMembers = globalMembers.map((m) =>
        m.id === app.memberId
          ? {
              ...m,
              applicationState: newState,
              verificationState: decision === "rejected" ? "flagged" : decision === "approved" ? "verified" : m.verificationState,
            }
          : m
      );
      pushAudit({
        action:
          decision === "approved"
            ? "APPLICATION_APPROVED"
            : decision === "rejected"
            ? "APPLICATION_REJECTED"
            : "APPLICATION_INFO_REQUESTED",
        entity: "Application",
        entityId: appId,
        beforeValue: `state: ${before}`,
        afterValue: decision === "info" ? `state: ${newState} · info requested` : `state: ${newState}`,
        reason: payload.reason || "Verification decision",
      });
      triggerFlash(appId, decision === "rejected" ? "wm-flash-overdue" : "wm-flash-approved");
      addToast(
        decision === "rejected" ? "warning" : "success",
        decision === "rejected" ? "Application Rejected" : decision === "approved" ? "Application Approved" : "Information Requested",
        `${app.memberName} (${appId}) → ${decision === "info" ? "verifying · awaiting client" : newState}. Client notified (SIMULATED).`
      );
    },
    [addToast]
  );

  const assignVerifier = useCallback(
    (appId: string, verifierName: string, note: string) => {
      const app = globalApplications.find((a) => a.id === appId);
      if (!app) return;
      globalApplications = globalApplications.map((a) => (a.id === appId ? { ...a, verifier: verifierName } : a));
      pushAudit({
        action: "VERIFIER_ASSIGNED",
        entity: "Application",
        entityId: appId,
        beforeValue: `verifier: ${app.verifier || "Unassigned"}`,
        afterValue: `verifier: ${verifierName}`,
        reason: note || "Verifier workload rebalance",
      });
      addToast("info", "Verifier Assigned", `${verifierName} is now the assigned verifier for ${appId}.`);
      notify();
    },
    [addToast]
  );

  const decideLocalCover = useCallback(
    (requestId: string, decision: "disburse" | "reject", note: string, coSigner?: string) => {
      const lc = globalLocalCovers.find((c) => c.id === requestId);
      if (!lc) return;
      const actor = ROLE_META[globalRole].actor;
      globalLocalCovers = globalLocalCovers.map((c) =>
        c.id === requestId
          ? {
              ...c,
              status: decision === "disburse" ? "disbursed" : "rejected",
              disbursedKes: decision === "disburse" ? c.requestedKes : 0,
              reviewedBy: actor,
              note: note || (decision === "disburse" ? "Approved & disbursed by admin" : "Rejected by admin"),
            }
          : c
      );
      const linked = globalApplications.find((a) => a.id === lc.applicationId);
      if (decision === "disburse" && linked && (linked.state === "submitted" || linked.state === "verifying")) {
        globalApplications = globalApplications.map((a) =>
          a.id === linked.id
            ? { ...a, state: "approved", stateTrail: [...a.stateTrail, { state: "approved", at: new Date().toISOString(), actor }] }
            : a
        );
        globalMembers = globalMembers.map((m) => (m.id === linked.memberId ? { ...m, applicationState: "approved" } : m));
        pushAudit({
          action: "LOCAL_COVER_APPROVED",
          entity: "Application",
          entityId: linked.id,
          beforeValue: `state: ${linked.state}`,
          afterValue: "state: approved · first-month cover disbursed",
          reason: `Local cover ${requestId} approved: ${lc.comprehensiveDetails[2]?.value || "first-month disbursement"}`,
        });
        triggerFlash(linked.id, "wm-flash-approved");
      }
      pushAudit({
        action: decision === "disburse" ? "LOCAL_COVER_DISBURSED" : "LOCAL_COVER_REJECTED",
        entity: "Application",
        entityId: lc.applicationId,
        beforeValue: `cover ${requestId}: pending`,
        afterValue: decision === "disburse" ? `disbursed KES ${lc.requestedKes.toLocaleString("en-KE")}` : "rejected",
        reason: note || `${requestId} ${decision === "disburse" ? "approved" : "rejected"} by ${actor}`,
        requiresCoSign: decision === "disburse",
        coSignedBy: decision === "disburse" ? coSigner || "Dr. Lilian Omolo (Finance Lead)" : undefined,
      });
      addToast(
        decision === "disburse" ? "success" : "warning",
        decision === "disburse" ? "Local Cover Approved & Disbursed" : "Local Cover Rejected",
        decision === "disburse"
          ? `KES ${lc.requestedKes.toLocaleString("en-KE")} first-month cover released for ${lc.memberName} (SIMULATED).`
          : `${lc.memberName}'s first-month cover request ${requestId} was rejected.`
      );
      notify();
    },
    [addToast]
  );

  const decideSponsorCase = useCallback(
    (caseId: string, decision: "approved" | "rejected", note: string, coSigner?: string) => {
      const sc = globalSponsorCases.find((c) => c.id === caseId);
      if (!sc) return;
      const actor = ROLE_META[globalRole].actor;
      globalSponsorCases = globalSponsorCases.map((c) =>
        c.id === caseId
          ? {
              ...c,
              status: decision,
              reviewedBy: actor,
              note: note || (decision === "approved" ? "Approved by admin" : "Rejected by admin"),
              sponsorVerified: decision === "approved" ? true : c.sponsorVerified,
              endowmentCriteria:
                decision === "approved" && c.endowmentCriteria
                  ? c.endowmentCriteria.map((cr) => (cr.met === null ? { ...cr, met: true } : cr))
                  : c.endowmentCriteria,
            }
          : c
      );
      const linked = globalApplications.find((a) => a.id === sc.applicationId);
      const isSponsored = sc.kind === "sponsored";
      if (decision === "approved" && linked && (linked.state === "submitted" || linked.state === "verifying")) {
        globalApplications = globalApplications.map((a) =>
          a.id === linked.id
            ? { ...a, state: "approved", stateTrail: [...a.stateTrail, { state: "approved", at: new Date().toISOString(), actor }] }
            : a
        );
        globalMembers = globalMembers.map((m) => (m.id === linked.memberId ? { ...m, applicationState: "approved" } : m));
        triggerFlash(linked.id, "wm-flash-approved");
      }
      pushAudit({
        action: decision === "approved" ? (isSponsored ? "SPONSOR_APPROVED" : "ENDOWMENT_APPROVED") : isSponsored ? "SPONSOR_REJECTED" : "ENDOWMENT_REJECTED",
        entity: "Application",
        entityId: sc.applicationId,
        beforeValue: `${sc.id}: pending`,
        afterValue: `${sc.kind}: ${decision}`,
        reason: note || `${sc.kind} review by ${actor}`,
        requiresCoSign: decision === "approved",
        coSignedBy: decision === "approved" ? coSigner || "Dr. Lilian Omolo (Finance Lead)" : undefined,
      });
      addToast(
        decision === "approved" ? "success" : "warning",
        decision === "approved" ? (isSponsored ? "Sponsor Approved" : "Endowment Approved") : isSponsored ? "Sponsor Rejected" : "Endowment Rejected",
        `${sc.memberName} (${sc.id}) ${decision}.${decision === "approved" ? " Linked application advanced to approved." : " Application held for re-work."}`
      );
      notify();
    },
    [addToast]
  );

  // ── AD-7 LOANS & REPAYMENTS ────────────────────────────────────
  const decideLoanApproval = useCallback(
    (
      loanId: string,
      decision: "approve" | "decline",
      channel: "mpesa" | "bank" | "virtual",
      coSigner: string,
      reason: string
    ) => {
      const loan = globalLoans.find((l) => l.id === loanId);
      if (!loan) return;
      if (loan.status !== "applied" && loan.status !== "approved") {
        addToast("warning", "Loan Already Decided", loanId + " is " + loan.status + "; no further approval action is possible.");
        return;
      }
      if (reason.trim().length < 6) {
        addToast("warning", "Audit Reason Required", "Provide a reason of at least 6 characters for the approval decision.");
        return;
      }
      if (decision === "decline") {
        globalLoans = globalLoans.map((l) => (l.id === loanId ? { ...l, status: "declined" as const, declineReason: reason } : l));
        globalLoanCollections = globalLoanCollections.map((c) =>
          c.loanId === loanId ? { ...c, status: "not-started" as const, lastOutcome: "Application declined — no facility created" } : c
        );
        pushAudit({
          action: "LOAN_DECLINED",
          entity: "Loan",
          entityId: loanId,
          beforeValue: "status: " + loan.status,
          afterValue: "status: declined",
          reason,
          requiresCoSign: loan.principalKes >= 50000,
          coSignedBy: loan.principalKes >= 50000 ? coSigner : undefined,
        });
        triggerFlash(loanId, "wm-flash-overdue");
        addToast("warning", "Loan Application Declined", loan.memberName + " (" + loanId + ") declined. Decision logged to audit trail.");
        notify();
        return;
      }
      const ledgerId = "WM-LED-" + String(ledSeq++).padStart(6, "0");
      const ledger: LedgerTransactionRecord = {
        id: ledgerId,
        txnRef: "DISB-" + loanId.slice(-5),
        date: new Date().toISOString(),
        entryType: "disbursement",
        counterparty: loan.memberName + " (" + loanId + ")",
        debitAccount: "1200 · Loans Receivable",
        creditAccount: channel === "mpesa" ? "1030 · M-Pesa B2C Float" : channel === "bank" ? "1020 · Bank EFT Pool" : "1010 · Virtual Custody",
        amountKes: loan.principalKes,
        channel,
        status: "posted",
        note: loan.contractType.replace("-", " ") + " financing approved & disbursed",
      };
      globalLedgerTransactions = [ledger, ...globalLedgerTransactions];
      const firstDue = new Date(Date.now() + 30 * 86_400_000).toISOString();
      globalLoans = globalLoans.map((l) =>
        l.id === loanId
          ? { ...l, status: "disbursed" as const, disbursementChannel: channel, coSignedBy: coSigner, nextInstalmentAt: firstDue }
          : l
      );
      globalMembers = globalMembers.map((m) =>
        m.id === loan.memberId
          ? { ...m, loanStatus: "disbursed" as const, totalFinancedKes: m.totalFinancedKes + loan.principalKes }
          : m
      );
      globalLoanCollections = globalLoanCollections.map((c) =>
        c.loanId === loanId
          ? {
              ...c,
              status: "scheduled" as const,
              mode: (channel === "mpesa" ? "stk-push" : channel === "bank" ? "bank-deduction" : "auto-sweep") as LoanCollection["mode"],
              lastOutcome: "Disbursed — first collection scheduled (SIMULATED)",
              lastAttemptAt: new Date().toISOString(),
              nextRetryAt: firstDue,
            }
          : c
      );
      pushAudit({
        action: "LOAN_APPROVED_DISBURSED",
        entity: "Loan",
        entityId: loanId,
        beforeValue: "status: " + loan.status + " · principal KES " + loan.principalKes.toLocaleString("en-KE"),
        afterValue: "status: disbursed (" + channel.toUpperCase() + ") · ledger " + ledgerId,
        reason,
        requiresCoSign: true,
        coSignedBy: coSigner,
      });
      triggerFlash(loanId, "wm-flash-approved");
      addToast("success", "Loan Approved & Disbursed (SIMULATED)", loan.memberName + " · KES " + loan.principalKes.toLocaleString("en-KE") + " via " + channel.toUpperCase() + " · ledger " + ledgerId + ".");
      notify();
    },
    [addToast]
  );

  const restructureLoan = useCallback(
    (loanId: string, newTermMonths: number, reason: string, coSigner: string) => {
      const loan = globalLoans.find((l) => l.id === loanId);
      if (!loan) return;
      if (!["disbursed", "repaying", "overdue"].includes(loan.status)) {
        addToast("warning", "Restructure Not Available", "Only disbursed, repaying or overdue loans can be restructured (current status: " + loan.status + ").");
        return;
      }
      if (!Number.isFinite(newTermMonths) || newTermMonths < 1 || newTermMonths > 60) {
        addToast("warning", "Invalid Term", "Enter a new term between 1 and 60 months.");
        return;
      }
      if (reason.trim().length < 6) {
        addToast("warning", "Audit Reason Required", "Provide a reason of at least 6 characters for the restructure.");
        return;
      }
      const oldTerm = Math.max(1, loan.termMonths);
      const baseInterest = Math.max(0, loan.totalRepayableKes - loan.principalKes);
      const newInterest = Math.round(baseInterest * (newTermMonths / oldTerm));
      const newTotal = loan.principalKes + newInterest;
      const newBalance = Math.max(0, newTotal - loan.repaidKes);
      const paidPeriods = loan.instalmentKes > 0 ? Math.floor(loan.repaidKes / loan.instalmentKes) : 0;
      const remainingMonths = Math.max(1, newTermMonths - paidPeriods);
      const newInstalment = Math.ceil(newBalance / remainingMonths);
      const extended = newTermMonths > oldTerm;
      globalLoans = globalLoans.map((l) =>
        l.id === loanId
          ? {
              ...l,
              termMonths: newTermMonths,
              totalRepayableKes: newTotal,
              balanceKes: newBalance,
              instalmentKes: newBalance > 0 ? newInstalment : 0,
              status: (newBalance === 0 ? "settled" : loan.status === "overdue" ? "repaying" : loan.status) as Loan["status"],
              restructureCount: (loan.restructureCount || 0) + 1,
              lastRestructuredAt: new Date().toISOString(),
              coSignedBy: coSigner,
            }
          : l
      );
      globalLoanCollections = globalLoanCollections.map((c) =>
        c.loanId === loanId
          ? { ...c, status: (c.status === "missed" ? "grace" : c.status) as LoanCollection["status"], amountDueKes: newBalance > 0 ? newInstalment : 0, lastOutcome: "Facility restructured to " + newTermMonths + " months (SIMULATED)", graceEndsAt: extended ? new Date(Date.now() + 14 * 86_400_000).toISOString() : c.graceEndsAt }
          : c
      );
      pushAudit({
        action: "LOAN_RESTRUCTURED",
        entity: "Loan",
        entityId: loanId,
        beforeValue: "term " + loan.termMonths + "m · instalment KES " + loan.instalmentKes.toLocaleString("en-KE") + " · total KES " + loan.totalRepayableKes.toLocaleString("en-KE"),
        afterValue: "term " + newTermMonths + "m · instalment KES " + newInstalment.toLocaleString("en-KE") + " · total KES " + newTotal.toLocaleString("en-KE"),
        reason,
        requiresCoSign: loan.principalKes >= 50000 || extended,
        coSignedBy: coSigner,
      });
      triggerFlash(loanId, "wm-flash-posted");
      addToast("success", "Loan Restructured", loan.memberName + " · " + oldTerm + "m → " + newTermMonths + "m · new instalment KES " + newInstalment.toLocaleString("en-KE") + ". Ledger schedule updated.");
      notify();
    },
    [addToast]
  );

  const writeOffLoan = useCallback(
    (loanId: string, amountKes: number, reason: string, coSigner: string) => {
      const loan = globalLoans.find((l) => l.id === loanId);
      if (!loan) return;
      if (loan.balanceKes <= 0) {
        addToast("warning", "Nothing to Write Off", loanId + " already has a zero balance.");
        return;
      }
      if (reason.trim().length < 6) {
        addToast("warning", "Audit Reason Required", "Provide a reason of at least 6 characters for the write-off.");
        return;
      }
      const amt = Math.min(loan.balanceKes, Math.max(0, Math.round(Number(amountKes) || 0)));
      if (amt <= 0) {
        addToast("warning", "Enter a Write-Off Amount", "Write-off amount must be greater than zero.");
        return;
      }
      const newBalance = loan.balanceKes - amt;
      const full = newBalance === 0;
      const ledgerId = "WM-LED-" + String(ledSeq++).padStart(6, "0");
      const ledger: LedgerTransactionRecord = {
        id: ledgerId,
        txnRef: "WOF-" + loanId.slice(-5),
        date: new Date().toISOString(),
        entryType: "write-off",
        counterparty: loan.memberName + " (" + loanId + ")",
        debitAccount: "5600 · Bad Debt Write-Off",
        creditAccount: "1200 · Loans Receivable",
        amountKes: amt,
        channel: "internal",
        status: "posted",
        note: full ? "Full write-off — facility closed" : "Partial write-off — remaining balance " + newBalance,
      };
      globalLedgerTransactions = [ledger, ...globalLedgerTransactions];
      globalLoans = globalLoans.map((l) =>
        l.id === loanId
          ? {
              ...l,
              balanceKes: newBalance,
              writtenOffKes: (l.writtenOffKes || 0) + amt,
              status: (full ? "written-off" : l.status === "overdue" ? "repaying" : l.status) as Loan["status"],
              coSignedBy: coSigner,
            }
          : l
      );
      globalMembers = globalMembers.map((m) =>
        m.id === loan.memberId && full ? { ...m, loanStatus: "written-off" as const } : m
      );
      pushAudit({
        action: "LOAN_WRITTEN_OFF",
        entity: "Loan",
        entityId: loanId,
        beforeValue: "balance KES " + loan.balanceKes.toLocaleString("en-KE") + " · " + loan.status,
        afterValue: (full ? "written off KES " : "partial write-off KES ") + amt.toLocaleString("en-KE") + " · balance KES " + newBalance.toLocaleString("en-KE") + " · ledger " + ledgerId,
        reason,
        requiresCoSign: amt >= 50000,
        coSignedBy: amt >= 50000 ? coSigner : undefined,
      });
      triggerFlash(loanId, "wm-flash-overdue");
      addToast("warning", full ? "Loan Fully Written Off" : "Partial Write-Off Posted", loan.memberName + " · KES " + amt.toLocaleString("en-KE") + " charged to Bad Debt (ledger " + ledgerId + "). Remaining balance KES " + newBalance.toLocaleString("en-KE") + ".");
      notify();
    },
    [addToast]
  );

  const markLoanFree = useCallback(
    (loanId: string, reason: string, coSigner: string) => {
      const loan = globalLoans.find((l) => l.id === loanId);
      if (!loan) return;
      if (loan.clearanceCertNo) {
        addToast("info", "Already Certified Loan-Free", loan.memberName + " holds certificate " + loan.clearanceCertNo + ".");
        return;
      }
      if (reason.trim().length < 6) {
        addToast("warning", "Audit Reason Required", "Provide a reason of at least 6 characters for the loan-free certification.");
        return;
      }
      const certNo = "WM-CLR-" + new Date().getFullYear() + "-" + String(certSeq++).padStart(4, "0");
      const nowIso = new Date().toISOString();
      globalLoans = globalLoans.map((l) =>
        l.id === loanId
          ? { ...l, balanceKes: 0, repaidKes: l.totalRepayableKes, status: "settled" as const, clearanceCertNo: certNo, clearedAt: nowIso, coSignedBy: coSigner }
          : l
      );
      globalMembers = globalMembers.map((m) =>
        m.id === loan.memberId ? { ...m, status: "loan-free" as const, loanStatus: "settled" as const } : m
      );
      globalLoanCollections = globalLoanCollections.map((c) =>
        c.loanId === loanId
          ? { ...c, status: "collected" as const, lastOutcome: "Account cleared — loan-free certificate " + certNo, lastAttemptAt: nowIso, nextRetryAt: undefined }
          : c
      );
      pushAudit({
        action: "LOAN_MARKED_FREE",
        entity: "Loan",
        entityId: loanId,
        beforeValue: "balance KES " + loan.balanceKes.toLocaleString("en-KE") + " · " + loan.status,
        afterValue: "balance KES 0 · certified loan-free · " + certNo,
        reason,
        requiresCoSign: true,
        coSignedBy: coSigner,
      });
      triggerFlash(loanId, "wm-flash-approved");
      addToast("success", "Client Certified Loan-Free", loan.memberName + " (" + loanId + ") cleared. Certificate " + certNo + " issued.");
      notify();
    },
    [addToast]
  );

  const retryLoanCollection = useCallback(
    (loanId: string) => {
      const c = globalLoanCollections.find((x) => x.loanId === loanId);
      if (!c) return;
      const attempts = c.attempts + 1;
      globalLoanCollections = globalLoanCollections.map((x) =>
        x.loanId === loanId
          ? {
              ...x,
              status: "retrying" as const,
              attempts,
              lastAttemptAt: new Date().toISOString(),
              nextRetryAt: new Date(Date.now() + 30 * 60_000).toISOString(),
              lastOutcome: "STK re-sent via Daraja (SIMULATED) — awaiting call-back",
            }
          : x
      );
      pushAudit({
        action: "COLLECTION_RETRY",
        entity: "Loan",
        entityId: loanId,
        beforeValue: "collection status: " + c.status + " · attempts " + c.attempts,
        afterValue: "retrying · attempt #" + attempts,
        reason: "Manual collection retry from AD-7 monitoring",
      });
      triggerFlash(loanId, "wm-flash-posted");
      addToast("info", "Collection Retry Sent (SIMULATED)", c.memberName + " · attempt #" + attempts + " to " + c.channel.toUpperCase() + " for KES " + c.amountDueKes.toLocaleString("en-KE") + ".");
      notify();
    },
    [addToast]
  );

  const grantCollectionGrace = useCallback(
    (loanId: string, days: number) => {
      const c = globalLoanCollections.find((x) => x.loanId === loanId);
      if (!c) return;
      const until = new Date(Date.now() + days * 86_400_000).toISOString();
      globalLoanCollections = globalLoanCollections.map((x) =>
        x.loanId === loanId
          ? {
              ...x,
              status: "grace" as const,
              graceEndsAt: until,
              nextRetryAt: until,
              lastOutcome: "Grace of " + days + " days granted by admin",
              lastAttemptAt: new Date().toISOString(),
            }
          : x
      );
      pushAudit({
        action: "COLLECTION_GRACE_GRANTED",
        entity: "Loan",
        entityId: loanId,
        beforeValue: "collection status: " + c.status,
        afterValue: "grace until " + until.slice(0, 10),
        reason: days + "-day collection grace granted from AD-7 monitoring",
      });
      triggerFlash(loanId, "wm-flash-received");
      addToast("success", "Grace Period Granted", c.memberName + " · " + days + " days grace until " + until.slice(0, 10) + ". Auto-debit rescheduled.");
      notify();
    },
    [addToast]
  );

  const approveLoan = useCallback(
    (loanId: string, channel: "mpesa" | "bank" | "virtual", coSigner?: string) => {
      const loan = globalLoans.find((l) => l.id === loanId);
      if (!loan) return;
      const ledgerId = "WM-LED-" + String(ledSeq++).padStart(6, "0");
      const ledger: LedgerTransactionRecord = {
        id: ledgerId,
        txnRef: "DISB-" + loanId.slice(-5),
        date: new Date().toISOString(),
        entryType: "disbursement",
        counterparty: loan.memberName + " (" + loanId + ")",
        debitAccount: "1200 · Loans Receivable",
        creditAccount: channel === "mpesa" ? "1030 · M-Pesa B2C Float" : channel === "bank" ? "1020 · Bank EFT Pool" : "1010 · Virtual Custody",
        amountKes: loan.principalKes,
        channel,
        status: "posted",
        note: "Loan disbursed via AD-6 quick action",
      };
      globalLedgerTransactions = [ledger, ...globalLedgerTransactions];
      globalLoans = globalLoans.map((l) =>
        l.id === loanId ? { ...l, status: "disbursed", disbursementChannel: channel, coSignedBy: coSigner } : l
      );
      globalMembers = globalMembers.map((m) =>
        m.id === loan.memberId && (m.loanStatus === "none" || m.loanStatus === "applied" || m.loanStatus === "approved")
          ? { ...m, loanStatus: "disbursed" as const, totalFinancedKes: m.totalFinancedKes + loan.principalKes }
          : m
      );
      globalLoanCollections = globalLoanCollections.map((c) =>
        c.loanId === loanId && c.status === "not-started"
          ? { ...c, status: "scheduled" as const, mode: (channel === "mpesa" ? "stk-push" : channel === "bank" ? "bank-deduction" : "auto-sweep") as LoanCollection["mode"], lastAttemptAt: new Date().toISOString(), nextRetryAt: new Date(Date.now() + 30 * 86_400_000).toISOString(), lastOutcome: "Disbursed — first collection scheduled (SIMULATED)" }
          : c
      );
      pushAudit({
        action: "APPROVE_DISBURSE",
        entity: "Loan",
        entityId: loanId,
        beforeValue: `status: ${loan.status}`,
        afterValue: `status: disbursed (${channel.toUpperCase()})`,
        reason: "4-eyes verification complete; simulated payout released (ledger " + ledgerId + ")",
        requiresCoSign: true,
        coSignedBy: coSigner || "Dr. Lilian Omolo",
      });
      addToast("success", "Loan Disbursed (SIMULATED)", `${loanId} queued via ${channel.toUpperCase()} · ledger ${ledgerId}.`);
      notify();
    },
    [addToast]
  );

  const dispatchSos = useCallback(
    (incidentId: string, agentName: string, agentPhone: string, eta: string, newPayload?: Partial<SosIncident>) => {
      const existing = globalSosIncidents.find((i) => i.id === incidentId);
      if (existing) {
        globalSosIncidents = globalSosIncidents.map((i) =>
          i.id === incidentId
            ? {
                ...i,
                status: eta === "Resolved" ? "resolved" : "dispatched",
                agentName,
                agentPhone,
                eta,
                timeline: [...i.timeline, { state: eta === "Resolved" ? "resolved" : "dispatched", at: new Date().toISOString(), note: `Agent ${agentName} · ETA ${eta}` }],
              }
            : i
        );
      } else if (newPayload) {
        const created: SosIncident = {
          id: incidentId,
          memberId: newPayload.memberId || "WM-MBR-00101",
          memberName: newPayload.memberName || "Oscar Kipkania",
          memberPhone: newPayload.memberPhone || "+254 712 345 890",
          category: newPayload.category || "workplace-distress",
          country: newPayload.country || "Saudi Arabia",
          city: newPayload.city || "Riyadh",
          severity: newPayload.severity || "critical",
          status: "dispatched",
          agentName,
          agentPhone,
          eta,
          timeline: [{ state: "dispatched", at: new Date().toISOString(), note: `Emergency dispatch initiated to ${agentName}` }],
          fundClaimKes: 120000,
          createdAt: new Date().toISOString(),
        };
        globalSosIncidents = [created, ...globalSosIncidents];
      }
      pushAudit({
        action: "DISPATCH_SOS_AGENT",
        entity: "SosIncident",
        entityId: incidentId,
        afterValue: `agent: ${agentName} · ETA ${eta}`,
        reason: "SOS emergency response bus activated",
      });
      addToast("danger", "SOS Dispatch Updated", `${incidentId} — ${agentName} (${eta}).`);
      notify();
    },
    [addToast]
  );

  const payRecruiterBatch = useCallback(
    (channel: "mpesa" | "bank", coSigner?: string) => {
      let total = 0;
      globalRecruiters = globalRecruiters.map((r) => {
        if (r.commissionsPayableKes > 0) {
          total += r.commissionsPayableKes;
          return { ...r, commissionsPaidKes: r.commissionsPaidKes + r.commissionsPayableKes, commissionsPayableKes: 0 };
        }
        return r;
      });
      pushAudit({
        action: "BATCH_COMMISSION_PAYOUT",
        entity: "RecruiterBatch",
        entityId: `BATCH-${Date.now().toString().slice(-5)}`,
        beforeValue: `unpaid: KES ${total.toLocaleString("en-KE")}`,
        afterValue: "unpaid: KES 0",
        reason: `Batch settlement via ${channel.toUpperCase()}`,
        requiresCoSign: true,
        coSignedBy: coSigner || "Dr. Lilian Omolo",
      });
      addToast("success", "Commissions Settled (SIMULATED)", `Settled KES ${total.toLocaleString("en-KE")} via ${channel.toUpperCase()}.`);
      notify();
    },
    [addToast]
  );

  const resolveAlert = useCallback(
    (alertId: string, note: string) => {
      const a = globalAlerts.find((x) => x.id === alertId);
      if (!a) return;
      globalAlerts = globalAlerts.map((x) => (x.id === alertId ? { ...x, status: "resolved" } : x));
      pushAudit({
        action: "RESOLVE_ALERT",
        entity: "Alert",
        entityId: alertId,
        beforeValue: `status: ${a.status}`,
        afterValue: "status: resolved",
        reason: note || "Resolved by admin",
      });
      addToast("info", "Alert Resolved", `${alertId} marked resolved.`);
      notify();
    },
    [addToast]
  );

  const delegatePermission = useCallback(
    (targetUser: string, targetRole: string, scopes: string[], reason: string) => {
      pushAudit({
        action: "DELEGATE_PERMISSION",
        entity: "TeamMember",
        entityId: targetUser,
        afterValue: `${targetRole} (${scopes.length} scopes)`,
        reason: reason || "RBAC delegation updated",
        requiresCoSign: true,
      });
      addToast("success", "RBAC Updated", `Granted ${targetRole} to ${targetUser}.`);
      notify();
    },
    [addToast]
  );

  // ── AD-5 CONTRACTS MANAGEMENT ──────────────────────────────────
  const bumpDraft = () => {
    globalContractPublishState = {
      ...globalContractPublishState,
      pendingChanges: globalContractPublishState.pendingChanges + 1,
    };
  };

  const saveContractConfig = useCallback(
    (
      contractId: string,
      patch: Partial<ContractProduct>,
      reason: string,
      coSigner: string,
      beforeSummary: string,
      afterSummary: string
    ) => {
      const c = globalContractProducts.find((x) => x.id === contractId);
      if (!c) return;
      const actor = ROLE_META[globalRole].actor;
      const versionParts = c.version.replace("v", "").split(".").map(Number);
      const nextVersion = `v${versionParts[0] || 1}.${(versionParts[1] || 0) + 1}`;
      globalContractProducts = globalContractProducts.map((x) =>
        x.id === contractId
          ? { ...x, ...patch, version: nextVersion, lastEditedAt: new Date().toISOString(), lastEditedBy: actor }
          : x
      );
      bumpDraft();
      pushAudit({
        action: "CONTRACT_CONFIG_UPDATED",
        entity: "Contract",
        entityId: contractId,
        beforeValue: beforeSummary,
        afterValue: afterSummary,
        reason: reason || "Contract configuration change",
        requiresCoSign: true,
        coSignedBy: coSigner,
      });
      triggerFlash(contractId, "wm-flash-posted");
      addToast("success", "Contract Config Saved", `${c.label} → ${nextVersion}. 2FA + 4-eyes audit stamped; awaiting publish.`);
      notify();
    },
    [addToast]
  );

  const toggleContractActive = useCallback(
    (contractId: string, reason: string, coSigner: string) => {
      const c = globalContractProducts.find((x) => x.id === contractId);
      if (!c) return;
      const active = !c.active;
      globalContractProducts = globalContractProducts.map((x) =>
        x.id === contractId
          ? { ...x, active, lastEditedAt: new Date().toISOString(), lastEditedBy: ROLE_META[globalRole].actor }
          : x
      );
      bumpDraft();
      pushAudit({
        action: active ? "CONTRACT_ACTIVATED" : "CONTRACT_DEACTIVATED",
        entity: "Contract",
        entityId: contractId,
        beforeValue: `active: ${c.active}`,
        afterValue: `active: ${active}`,
        reason: reason || `Contract ${active ? "activated" : "deactivated"}`,
        requiresCoSign: true,
        coSignedBy: coSigner,
      });
      triggerFlash(contractId, active ? "wm-flash-approved" : "wm-flash-overdue");
      addToast(active ? "success" : "warning", active ? "Contract Activated" : "Contract Deactivated", `${c.label} is now ${active ? "live on the product shelf" : "hidden from worker flows"}.`);
      notify();
    },
    [addToast]
  );

  const setCoverageCell = useCallback(
    (contractId: string, lineItem: LineItemKey, value: CoverageValue, reason: string, coSigner: string) => {
      const c = globalContractProducts.find((x) => x.id === contractId);
      if (!c) return;
      const before = c.coverage[lineItem];
      globalContractProducts = globalContractProducts.map((x) =>
        x.id === contractId
          ? {
              ...x,
              coverage: { ...x.coverage, [lineItem]: value },
              lastEditedAt: new Date().toISOString(),
              lastEditedBy: ROLE_META[globalRole].actor,
            }
          : x
      );
      bumpDraft();
      pushAudit({
        action: "COVERAGE_UPDATED",
        entity: "Contract",
        entityId: contractId,
        beforeValue: `${lineItem}: ${before}`,
        afterValue: `${lineItem}: ${value}`,
        reason: reason || "Coverage matrix cell edited",
        requiresCoSign: true,
        coSignedBy: coSigner,
      });
      triggerFlash(contractId, "wm-flash-received");
      addToast("success", "Coverage Cell Updated", `${c.shortLabel} · ${lineItem}: ${before} → ${value}. 4-eyes co-sign recorded.`);
      notify();
    },
    [addToast]
  );

  const publishContracts = useCallback(
    (reason: string, coSigner: string) => {
      const parts = globalContractPublishState.version.replace("v", "").split(".");
      const next = `v${parts[0]}.${String((Number(parts[1]) || 0) + 1).padStart(2, "0")}`;
      const before = globalContractPublishState.version;
      globalContractPublishState = {
        version: next,
        publishedAt: new Date().toISOString(),
        publishedBy: ROLE_META[globalRole].actor,
        pendingChanges: 0,
      };
      pushAudit({
        action: "CONTRACT_PUBLISHED",
        entity: "Contract",
        entityId: next,
        beforeValue: `${before} · ${initialContractPublishState.pendingChanges} pending changes`,
        afterValue: `published to /contracts`,
        reason: reason || "Contract matrix published to public contracts page",
        requiresCoSign: true,
        coSignedBy: coSigner,
      });
      addToast("success", "Published to /contracts (SIMULATED)", `Release ${next} is live for workers; ${globalContractProducts.filter((c) => c.active).length} active contract products.`);
      notify();
    },
    [addToast]
  );

  const saveContractTemplate = useCallback(
    (templateId: string | undefined, patch: Partial<ContractTemplate>, reason: string) => {
      const actor = ROLE_META[globalRole].actor;
      if (templateId) {
        const t = globalContractTemplates.find((x) => x.id === templateId);
        if (!t) return;
        globalContractTemplates = globalContractTemplates.map((x) =>
          x.id === templateId ? { ...x, ...patch, updatedAt: new Date().toISOString(), updatedBy: actor } : x
        );
        pushAudit({
          action: "TEMPLATE_UPDATED",
          entity: "ContractTemplate",
          entityId: templateId,
          beforeValue: `${t.name} ${t.version} (${t.status})`,
          afterValue: `${patch.name ?? t.name} ${patch.version ?? t.version} (${patch.status ?? t.status})`,
          reason: reason || "Template edited in AD-5",
        });
        triggerFlash(templateId, "wm-flash-posted");
        addToast("success", "Template Updated", `${patch.name ?? t.name} (${templateId}) saved to e-sign library.`);
      } else {
        const id = `WM-TPL-${String(templateSeq++).padStart(3, "0")}`;
        const created: ContractTemplate = {
          id,
          name: patch.name || "Untitled Template",
          category: patch.category || "employment",
          description: patch.description || "New e-sign template",
          contractTypes: patch.contractTypes || [],
          eSignEnabled: patch.eSignEnabled ?? true,
          version: patch.version || "v1.0",
          signers: patch.signers || ["Worker", "WORKMO"],
          clauses: patch.clauses || 10,
          status: patch.status || "draft",
          updatedAt: new Date().toISOString(),
          updatedBy: actor,
          hash: `sha256:${Math.random().toString(16).slice(2, 8)}…${Math.random().toString(16).slice(2, 6)}`,
        };
        globalContractTemplates = [created, ...globalContractTemplates];
        pushAudit({
          action: "TEMPLATE_CREATED",
          entity: "ContractTemplate",
          entityId: id,
          afterValue: `${created.name} (${created.status})`,
          reason: reason || "New contract template added",
        });
        addToast("success", "Template Created", `${created.name} (${id}) added as ${created.status}.`);
      }
      notify();
    },
    [addToast]
  );

  const duplicateContractTemplate = useCallback(
    (templateId: string) => {
      const t = globalContractTemplates.find((x) => x.id === templateId);
      if (!t) return;
      const id = `WM-TPL-${String(templateSeq++).padStart(3, "0")}`;
      const copy: ContractTemplate = {
        ...t,
        id,
        name: `${t.name} (Copy)`,
        status: "draft",
        version: "v0.1",
        updatedAt: new Date().toISOString(),
        updatedBy: ROLE_META[globalRole].actor,
        hash: `sha256:${Math.random().toString(16).slice(2, 8)}…${Math.random().toString(16).slice(2, 6)}`,
      };
      globalContractTemplates = [copy, ...globalContractTemplates];
      pushAudit({
        action: "TEMPLATE_DUPLICATED",
        entity: "ContractTemplate",
        entityId: id,
        beforeValue: templateId,
        afterValue: `${copy.name} (draft)`,
        reason: "Duplicated to prepare a new template revision",
      });
      triggerFlash(id, "wm-flash-posted");
      addToast("info", "Template Duplicated", `${id} created as a draft from ${templateId}.`);
      notify();
      return id;
    },
    [addToast]
  );

  const setTemplateStatus = useCallback(
    (templateId: string, status: ContractTemplate["status"], reason: string) => {
      const t = globalContractTemplates.find((x) => x.id === templateId);
      if (!t) return;
      globalContractTemplates = globalContractTemplates.map((x) =>
        x.id === templateId ? { ...x, status, updatedAt: new Date().toISOString(), updatedBy: ROLE_META[globalRole].actor } : x
      );
      pushAudit({
        action: `TEMPLATE_${status.toUpperCase()}`,
        entity: "ContractTemplate",
        entityId: templateId,
        beforeValue: `status: ${t.status}`,
        afterValue: `status: ${status}`,
        reason: reason || `Template marked ${status}`,
      });
      triggerFlash(templateId, status === "active" ? "wm-flash-approved" : "wm-flash-overdue");
      addToast(status === "active" ? "success" : "info", `Template ${status}`, `${t.name} (${templateId}) is now ${status}.`);
      notify();
    },
    [addToast]
  );

  // ── AD-6 FINANCE OVERVIEW ──────────────────────────────────────
  const disburseAdvance = useCallback(
    (
      input: {
        advanceId?: string;
        memberId: string;
        product: AdvanceRecord["product"];
        productLabel: string;
        amountKes: number;
        termMonths: 1 | 2 | 3;
        channel: "mpesa" | "bank" | "virtual";
      },
      coSigner: string,
      reason: string
    ) => {
      const m = globalMembers.find((x) => x.id === input.memberId) || globalMembers[0];
      let targetId = input.advanceId || "";
      if (input.advanceId) {
        globalAdvances = globalAdvances.map((a) =>
          a.id === input.advanceId ? { ...a, status: "repaying", channel: input.channel } : a
        );
      } else {
        targetId = `WM-ADV-2026-${String(advSeq++).padStart(4, "0")}`;
        const inst = Math.round(input.amountKes / input.termMonths);
        const created: AdvanceRecord = {
          id: targetId,
          memberId: m.id,
          memberName: m.name,
          county: m.county,
          product: input.product,
          productLabel: input.productLabel,
          amountKes: input.amountKes,
          repaidKes: 0,
          balanceKes: input.amountKes,
          termMonths: input.termMonths,
          instalmentKes: inst,
          nextDueAt: new Date(Date.now() + 30 * 86_400_000).toISOString(),
          channel: input.channel,
          status: "repaying",
          createdAt: new Date().toISOString(),
        };
        globalAdvances = [created, ...globalAdvances];
      }
      const led: LedgerTransactionRecord = {
        id: `WM-LED-000${ledSeq++}`,
        txnRef: `ADV-${Date.now().toString().slice(-6)}`,
        date: new Date().toISOString(),
        entryType: "advance",
        counterparty: `${m.name} (${targetId})`,
        debitAccount: "1250 · Advances Receivable",
        creditAccount: input.channel === "mpesa" ? "1030 · M-Pesa B2C Float" : input.channel === "bank" ? "1020 · Bank EFT Pool" : "2100 · Member Wallet Liability",
        amountKes: input.amountKes,
        channel: input.channel,
        status: "posted",
        note: `${input.productLabel} (${input.termMonths}m)`,
      };
      globalLedgerTransactions = [led, ...globalLedgerTransactions];
      pushAudit({
        action: "ADVANCE_DISBURSED",
        entity: "Advance",
        entityId: targetId,
        beforeValue: input.advanceId ? "status: pending" : "new advance request",
        afterValue: `KES ${input.amountKes.toLocaleString("en-KE")} via ${input.channel.toUpperCase()} (${input.termMonths}m)`,
        reason: reason || "Emergency advance approved & disbursed",
        requiresCoSign: true,
        coSignedBy: coSigner,
      });
      triggerFlash(targetId, "wm-flash-approved");
      addToast("success", "Advance Disbursed (SIMULATED)", `${targetId} · KES ${input.amountKes.toLocaleString("en-KE")} released to ${m.name} via ${input.channel.toUpperCase()}.`);
      notify();
      return targetId;
    },
    [addToast]
  );

  const settleTreasuryItem = useCallback(
    (settlementId: string, coSigner: string, reason: string) => {
      const item = globalPendingSettlements.find((s) => s.id === settlementId);
      if (!item) return;
      const before = item.status;
      globalPendingSettlements = globalPendingSettlements.map((s) =>
        s.id === settlementId ? { ...s, status: "settled", coSignedBy: coSigner } : s
      );
      const led: LedgerTransactionRecord = {
        id: `WM-LED-000${ledSeq++}`,
        txnRef: item.batchRef,
        date: new Date().toISOString(),
        entryType:
          item.category === "loan-disbursement"
            ? "disbursement"
            : item.category === "advance-payout"
            ? "advance"
            : item.category === "recruiter-commission"
            ? "commission"
            : item.category === "sos-claim"
            ? "sos-claim"
            : "sweep",
        counterparty: item.counterparty,
        debitAccount:
          item.category === "recruiter-commission"
            ? "5100 · Recruiter Commissions Exp"
            : item.category === "sos-claim"
            ? "2400 · SOS Emergency Reserve"
            : "1200 · Loans & Advances Rec",
        creditAccount: item.channel === "mpesa" ? "1030 · M-Pesa B2C Float" : item.channel === "bank" ? "1020 · Bank EFT Pool" : "1010 · Virtual Custody",
        amountKes: item.amountKes,
        channel: item.channel,
        status: "posted",
        note: reason || `Settled batch ${item.batchRef}`,
      };
      globalLedgerTransactions = [led, ...globalLedgerTransactions];
      pushAudit({
        action: "TREASURY_SETTLEMENT_RELEASED",
        entity: "Treasury",
        entityId: settlementId,
        beforeValue: `status: ${before}`,
        afterValue: `settled · KES ${item.amountKes.toLocaleString("en-KE")} (${item.channel.toUpperCase()})`,
        reason: reason || `Co-signed treasury batch ${item.batchRef}`,
        requiresCoSign: true,
        coSignedBy: coSigner,
      });
      triggerFlash(settlementId, "wm-flash-received");
      addToast("success", "Treasury Batch Settled (SIMULATED)", `${item.id} (${item.batchRef}) · KES ${item.amountKes.toLocaleString("en-KE")} posted to double-entry ledger.`);
      notify();
    },
    [addToast]
  );

  const recordLoanRepayment = useCallback(
    (loanId: string, amountKes: number, channel: "mpesa" | "bank" | "virtual", refNote: string) => {
      const loan = globalLoans.find((l) => l.id === loanId);
      if (!loan) return;
      const newRepaid = loan.repaidKes + amountKes;
      const newBal = Math.max(0, loan.balanceKes - amountKes);
      const nextStatus: Loan["status"] = newBal === 0 ? "settled" : "repaying";
      globalLoans = globalLoans.map((l) =>
        l.id === loanId ? { ...l, repaidKes: newRepaid, balanceKes: newBal, status: nextStatus } : l
      );
      globalMembers = globalMembers.map((m) =>
        m.id === loan.memberId
          ? { ...m, totalRepaidKes: m.totalRepaidKes + amountKes, loanStatus: nextStatus }
          : m
      );
      const led: LedgerTransactionRecord = {
        id: `WM-LED-000${ledSeq++}`,
        txnRef: refNote || `REP-${Date.now().toString().slice(-6)}`,
        date: new Date().toISOString(),
        entryType: "repayment",
        counterparty: `${loan.memberName} (${loan.id})`,
        debitAccount: channel === "mpesa" ? "1030 · M-Pesa Paybill 522522" : channel === "bank" ? "1020 · Bank Nostro" : "1010 · Virtual Account Pool",
        creditAccount: "1200 · Loans Receivable",
        amountKes,
        channel,
        status: "posted",
        note: `Repayment posted (${nextStatus})`,
      };
      globalLedgerTransactions = [led, ...globalLedgerTransactions];
      pushAudit({
        action: "REPAYMENT_POSTED",
        entity: "Loan",
        entityId: loanId,
        beforeValue: `balance: KES ${loan.balanceKes.toLocaleString("en-KE")}`,
        afterValue: `balance: KES ${newBal.toLocaleString("en-KE")} (${nextStatus})`,
        reason: `Repayment KES ${amountKes.toLocaleString("en-KE")} via ${channel.toUpperCase()} (${led.txnRef})`,
      });
      triggerFlash(loanId, "wm-flash-posted");
      addToast("success", "Repayment Posted to Ledger", `${loan.memberName} · KES ${amountKes.toLocaleString("en-KE")} credited. Remaining balance KES ${newBal.toLocaleString("en-KE")}.`);
      notify();
    },
    [addToast]
  );

  const resolveFinanceAlert = useCallback(
    (alertId: string, note: string) => {
      const a = globalFinanceAlerts.find((x) => x.id === alertId);
      if (!a) return;
      globalFinanceAlerts = globalFinanceAlerts.map((x) => (x.id === alertId ? { ...x, status: "resolved" } : x));
      pushAudit({
        action: "FINANCE_ALERT_RESOLVED",
        entity: "Treasury",
        entityId: alertId,
        beforeValue: "status: open",
        afterValue: "status: resolved",
        reason: note || `Resolved ${a.title}`,
      });
      triggerFlash(alertId, "wm-flash-approved");
      addToast("info", "Finance Alert Resolved", `${alertId} marked resolved and stamped to audit trail.`);
      notify();
    },
    [addToast]
  );

  const runLedgerReconciliation = useCallback(
    (rail: "all" | "mpesa" | "bank" | "virtual", note: string, coSigner: string) => {
      globalLedgerTransactions = globalLedgerTransactions.map((t) =>
        t.status === "exception" && (rail === "all" || t.channel === rail) ? { ...t, status: "posted", note: `${t.note} · Reconciled` } : t
      );
      globalPendingSettlements = globalPendingSettlements.map((s) =>
        s.status === "failed" && (rail === "all" || s.channel === rail) ? { ...s, status: "settled", coSignedBy: coSigner } : s
      );
      globalFinanceAlerts = globalFinanceAlerts.map((a) =>
        a.category === "reconciliation-drift" ? { ...a, status: "resolved" } : a
      );
      pushAudit({
        action: "LEDGER_RECONCILED",
        entity: "Treasury",
        entityId: `RECON-${rail.toUpperCase()}`,
        beforeValue: "status: 1 exception (KES 14,500 drift)",
        afterValue: "status: SYNCED (debits = credits)",
        reason: note || `Reconciled ${rail.toUpperCase()} statements against internal double-entry ledger`,
        requiresCoSign: true,
        coSignedBy: coSigner,
      });
      addToast("success", "Ledger Reconciliation Complete", `All ${rail.toUpperCase()} rails SYNCED. Zero drift between internal ledger and partner statements.`);
      notify();
    },
    [addToast]
  );

  // ── AD-8 WALLET & TREASURY ─────────────────────────────────────
  const decideTreasuryMovement = useCallback(
    (movementId: string, decision: "settle" | "reject", coSigner: string, reason: string) => {
      const mv = globalTreasuryMovements.find((t) => t.id === movementId);
      if (!mv) return;
      if (mv.status !== "pending") {
        addToast("warning", "Already Decided", movementId + " is " + mv.status + ".");
        return;
      }
      if (reason.trim().length < 6) {
        addToast("warning", "Audit Reason Required", "Provide a reason of at least 6 characters.");
        return;
      }
      const actor = ROLE_META[globalRole].actor;
      const nowIso = new Date().toISOString();
      const settle = decision === "settle";
      globalTreasuryMovements = globalTreasuryMovements.map((t) =>
        t.id === movementId
          ? {
              ...t,
              status: settle ? "settled" : "rejected",
              settledAt: settle ? nowIso : undefined,
              decidedBy: coSigner || actor,
              reason,
              simulatedOutcome: settle ? "Settled on " + t.rail.toUpperCase() + " rail (SIMULATED)" : "Rejected by admin — " + reason,
            }
          : t
      );
      if (settle) {
        const ledgerId = "WM-LED-" + String(ledSeq++).padStart(6, "0");
        const ledger: LedgerTransactionRecord = {
          id: ledgerId,
          txnRef: mv.id,
          date: nowIso,
          entryType: mv.kind === "deposit" ? "deposit" : mv.kind === "withdrawal" ? "sweep" : "transfer" as LedgerTransactionRecord["entryType"],
          counterparty: mv.memberName + " (" + mv.memberId + ")",
          debitAccount: mv.kind === "deposit" ? "1020 · Bank EFT Pool" : "2100 · Member Wallet Liability",
          creditAccount: mv.kind === "withdrawal" ? "1030 · M-Pesa B2C Float" : "2100 · Member Wallet Liability",
          amountKes: mv.amountKes,
          channel: mv.rail === "internal" ? "internal" : mv.rail,
          status: "posted",
          note: mv.kind + " settled · fee KES " + mv.feeKes,
        };
        globalLedgerTransactions = [ledger, ...globalLedgerTransactions];
        const floatKey = mv.rail === "mpesa" ? "FLT-MPESA" : mv.rail === "bank" ? "FLT-BANK" : "FLT-VIRT";
        globalFloatLines = globalFloatLines.map((f) =>
          f.id === floatKey
            ? { ...f, availableKes: f.availableKes + (mv.kind === "deposit" ? mv.amountKes : -mv.amountKes) }
            : f
        );
      }
      pushAudit({
        action: settle ? "TREASURY_MOVEMENT_SETTLED" : "TREASURY_MOVEMENT_REJECTED",
        entity: "Treasury",
        entityId: movementId,
        beforeValue: "status: pending · KES " + mv.amountKes.toLocaleString("en-KE"),
        afterValue: settle ? "status: settled (" + mv.rail.toUpperCase() + ")" : "status: rejected",
        reason,
        requiresCoSign: mv.amountKes >= 50000,
        coSignedBy: mv.amountKes >= 50000 ? coSigner : undefined,
      });
      triggerFlash(movementId, settle ? "wm-flash-received" : "wm-flash-overdue");
      addToast(settle ? "success" : "warning", settle ? "Movement Settled (SIMULATED)" : "Movement Rejected", mv.id + " · KES " + mv.amountKes.toLocaleString("en-KE") + " " + (settle ? "posted to ledger." : "returned to member."));
      notify();
    },
    [addToast]
  );

  const createTreasuryMovement = useCallback(
    (input: { kind: TreasuryMovementKind; memberId: string; rail: TreasuryRail; amountKes: number; counterparty: string }, reason: string) => {
      const m = globalMembers.find((x) => x.id === input.memberId) || globalMembers[0];
      const feeKes = input.rail === "bank" ? 120 : input.rail === "mpesa" ? 25 : 0;
      const mv: TreasuryMovement = {
        id: "WM-TRX-2026-" + String(trxSeq++).padStart(4, "0"),
        kind: input.kind,
        memberName: m.name,
        memberId: m.id,
        counterparty: input.counterparty,
        rail: input.rail,
        amountKes: input.amountKes,
        feeKes,
        status: "pending",
        simulatedOutcome: "Queued — awaiting settlement decision (SIMULATED)",
        createdAt: new Date().toISOString(),
        reason,
      };
      globalTreasuryMovements = [mv, ...globalTreasuryMovements];
      pushAudit({
        action: "TREASURY_MOVEMENT_CREATED",
        entity: "Treasury",
        entityId: mv.id,
        afterValue: mv.kind + " · " + m.name + " · KES " + mv.amountKes.toLocaleString("en-KE") + " via " + mv.rail.toUpperCase(),
        reason: reason || "Manual treasury movement entry",
      });
      triggerFlash(mv.id, "wm-flash-posted");
      addToast("info", "Movement Queued (SIMULATED)", mv.id + " · " + mv.kind + " awaiting settlement decision.");
      notify();
      return mv.id;
    },
    [addToast]
  );

  const refreshPartnerBank = useCallback(
    (bankId: string) => {
      const b = globalPartnerBanks.find((x) => x.id === bankId);
      if (!b) return;
      globalPartnerBanks = globalPartnerBanks.map((x) =>
        x.id === bankId ? { ...x, syncStatus: "SYNCED" as const, ledgerBalanceKes: x.statementBalanceKes, lastSyncedAt: new Date().toISOString() } : x
      );
      pushAudit({
        action: "PARTNER_BANK_SYNCED",
        entity: "Treasury",
        entityId: bankId,
        beforeValue: "sync: " + b.syncStatus + " · ledger KES " + b.ledgerBalanceKes.toLocaleString("en-KE"),
        afterValue: "sync: SYNCED · statement KES " + b.statementBalanceKes.toLocaleString("en-KE"),
        reason: "Partner-bank statement re-pulled and matched (SIMULATED call-back)",
      });
      triggerFlash(bankId, "wm-flash-approved");
      addToast("success", "Partner Bank Synced (SIMULATED)", b.bank + " statement re-pulled and matched to ledger.");
      notify();
    },
    [addToast]
  );

  const resolveReconBreak = useCallback(
    (breakId: string, note: string, coSigner: string) => {
      const r = globalReconBreaks.find((x) => x.id === breakId);
      if (!r || r.state === "resolved") return;
      if (note.trim().length < 6) {
        addToast("warning", "Resolution Note Required", "Explain how the break was matched (min 6 characters).");
        return;
      }
      globalReconBreaks = globalReconBreaks.map((x) => (x.id === breakId ? { ...x, state: "resolved" as const } : x));
      pushAudit({
        action: "RECON_BREAK_RESOLVED",
        entity: "Treasury",
        entityId: breakId,
        beforeValue: "state: open · KES " + r.amountKes.toLocaleString("en-KE"),
        afterValue: "state: resolved",
        reason: note,
        requiresCoSign: r.amountKes >= 50000,
        coSignedBy: coSigner,
      });
      triggerFlash(breakId, "wm-flash-approved");
      addToast("success", "Reconciliation Break Resolved", r.rail + " · " + r.description.slice(0, 60) + "…");
      notify();
    },
    [addToast]
  );

  const adjustFloatFloor = useCallback(
    (floatId: string, newFloor: number, coSigner: string, reason: string) => {
      const f = globalFloatLines.find((x) => x.id === floatId);
      if (!f) return;
      if (reason.trim().length < 6) {
        addToast("warning", "Audit Reason Required", "Explain the change to the float floor (min 6 characters).");
        return;
      }
      globalFloatLines = globalFloatLines.map((x) => (x.id === floatId ? { ...x, floorKes: newFloor } : x));
      pushAudit({
        action: "FLOAT_FLOOR_CHANGED",
        entity: "Treasury",
        entityId: floatId,
        beforeValue: "floor: KES " + f.floorKes.toLocaleString("en-KE"),
        afterValue: "floor: KES " + newFloor.toLocaleString("en-KE"),
        reason,
        requiresCoSign: true,
        coSignedBy: coSigner,
      });
      addToast("success", "Float Floor Updated", f.label + " floor set to KES " + newFloor.toLocaleString("en-KE") + " (4-eyes recorded).");
      notify();
    },
    [addToast]
  );

  // Derived KPIs
  const activeClientsCount = globalMembers.filter((m) => m.status === "active").length;
  const verifyingCount = globalApplications.filter((a) => a.state === "verifying" || a.state === "submitted").length;
  const activeLoansKes = globalLoans.reduce((s, l) => s + (l.status === "repaying" || l.status === "overdue" ? l.balanceKes : 0), 0);
  const walletPoolKes = globalMembers.reduce((s, m) => s + m.walletBalanceKes, 0);
  const activeSosCount = globalSosIncidents.filter((s) => s.status !== "resolved").length;
  const recruitersOnGround = globalRecruiters.filter((r) => r.status === "active").length;
  const activeJobsCount = globalJobs.filter((j) => j.status === "published").length;
  const pendingChangeRequests = globalChangeRequests.filter((c) => c.status === "pending").length;
  const overdueLoansCount = globalLoans.filter((l) => l.status === "overdue").length;
  const advancesOutstandingKes = globalAdvances.reduce((s, a) => s + (a.status === "repaying" || a.status === "overdue" || a.status === "active" ? a.balanceKes : 0), 0);

  return {
    role: globalRole,
    roleMeta: ROLE_META[globalRole],
    can,
    setRole,
    members: globalMembers,
    jobs: globalJobs,
    employers: globalEmployers,
    feedSources: globalFeedSources,
    feedItems: globalFeedItems,
    changeRequests: globalChangeRequests,
    applications: globalApplications,
    localCoverRequests: globalLocalCovers,
    sponsorCases: globalSponsorCases,
    contractProducts: globalContractProducts,
    contractTemplates: globalContractTemplates,
    contractPublishState: globalContractPublishState,
    loans: globalLoans,
    advances: globalAdvances,
    virtualAccounts: globalVirtualAccounts,
    loanCollections: globalLoanCollections,
    treasuryMovements: globalTreasuryMovements,
    partnerBanks: globalPartnerBanks,
    reconBreaks: globalReconBreaks,
    floatLines: globalFloatLines,
    decideTreasuryMovement,
    createTreasuryMovement,
    refreshPartnerBank,
    resolveReconBreak,
    adjustFloatFloor,
    pendingSettlements: globalPendingSettlements,
    ledgerTransactions: globalLedgerTransactions,
    financeAlerts: globalFinanceAlerts,
    sosIncidents: globalSosIncidents,
    recruiters: globalRecruiters,
    alerts: globalAlerts,
    auditEntries: globalAuditEntries,
    toasts: globalToasts,
    flashMap: globalFlash,
    addToast,
    removeToast,
    updateMemberStatus,
    bulkUpdateMemberStatus,
    onboardNewClient,
    editClient,
    rectifyMemberField,
    removeClient,
    decideChangeRequest,
    createJob,
    updateJob,
    duplicateJob,
    setJobStatus,
    bulkSetJobStatus,
    removeJob,
    boostJob,
    unfeatureJob,
    moveFeaturedJob,
    saveEmployer,
    syncFeedSource,
    publishFeedItem,
    rejectFeedItem,
    changeLoanFigure,
    rectifyApplication,
    verifyApplication,
    assignVerifier,
    decideLocalCover,
    decideSponsorCase,
    saveContractConfig,
    toggleContractActive,
    setCoverageCell,
    publishContracts,
    saveContractTemplate,
    duplicateContractTemplate,
    setTemplateStatus,
    disburseAdvance,
    settleTreasuryItem,
    recordLoanRepayment,
    resolveFinanceAlert,
    runLedgerReconciliation,
    decideLoanApproval,
    restructureLoan,
    writeOffLoan,
    markLoanFree,
    retryLoanCollection,
    grantCollectionGrace,
    approveLoan,
    dispatchSos,
    payRecruiterBatch,
    resolveAlert,
    delegatePermission,
    stats: {
      activeClientsCount,
      verifyingCount,
      activeLoansKes,
      walletPoolKes,
      activeSosCount,
      recruitersOnGround,
      activeJobsCount,
      pendingChangeRequests,
      overdueLoansCount,
      totalMembers: globalMembers.length,
      placedCount: globalMembers.filter((m) => ["active", "completed", "loan-free"].includes(m.status)).length,
      totalFinancedKes: globalMembers.reduce((s, m) => s + m.totalFinancedKes, 0),
      totalRepaidKes: globalMembers.reduce((s, m) => s + m.totalRepaidKes, 0),
      outstandingLoansKes: activeLoansKes,
      advancesOutstandingKes,
      sosFundPoolKes: 4650000,
      commissionsPayableKes: globalRecruiters.reduce((s, r) => s + r.commissionsPayableKes, 0),
    },
  };
}
