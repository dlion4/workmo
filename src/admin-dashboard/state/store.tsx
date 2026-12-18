/**
 * WORKMO · AD-10 state — RBAC engine + data reducer.
 * Every mutation is audit-logged (actor · action · entity · before/after ·
 * reason · timestamp · IP/UA stub). Unauthorized actions are HIDDEN, never
 * disabled — see can().
 */
import { createContext, useContext, useMemo, useReducer, useState, useCallback, useEffect } from "react";
import type { ReactNode } from "react";
import type { CommissionModel, CommissionStatus, PayChannel, RecruiterStatus, Role } from "@/admin-dashboard/lib/types";
import {
  AUDIT, COMMISSIONS, NOTIS, PAYOUTS, RECRUITERS, RECRUITS, REFERRALS,
} from "@/admin-dashboard/data/mock";
import type { AuditEntry, Commission, Noti, Payout, Recruit, Recruiter, Referral } from "@/admin-dashboard/data/mock";
import { ACCOUNTS } from "@/admin-dashboard/data/mock";
import { COMPLIANCE_AUDIT } from "@/admin-dashboard/data/compliance";
import { COMMS_AUDIT } from "@/admin-dashboard/data/comms";
import { REPORT_AUDIT } from "@/admin-dashboard/data/reports";
import { SETTINGS_AUDIT } from "@/admin-dashboard/data/settings";
import type { Account } from "@/admin-dashboard/data/mock";
import {
  ACCESS_REQUESTS, DEFAULT_ROLE_MATRIX, GUARDRAILS, PERMISSIONS, TEAM_AUDIT, TEAM_MEMBERS, roleName,
} from "@/admin-dashboard/data/teams";
import type { AccessRequest, Guardrail, PermissionKey, TeamMember, TeamStatus } from "@/admin-dashboard/data/teams";

/* ---------------- RBAC ---------------- */

export type Perm =
  | "recruiters.view" | "recruiters.onboard" | "recruiters.edit" | "recruiters.freeze"
  | "recruiters.approve" | "recruiters.model" | "recruiters.remove"
  | "commissions.approve" | "payout.run" | "payout.view" | "referrals.view"
  | "audit.view" | "audit.export" | "engine.view";

const PERMS: Record<Role, Perm[] | "*"> = {
  super: "*",
  recruitment: [
    "recruiters.view", "recruiters.onboard", "recruiters.edit", "recruiters.freeze",
    "recruiters.approve", "recruiters.model", "commissions.approve",
    "payout.run", "payout.view", "referrals.view", "audit.view", "engine.view",
  ],
  finance: [
    "recruiters.view", "commissions.approve", "payout.run", "payout.view",
    "referrals.view", "audit.view", "audit.export", "engine.view",
  ],
  jobs: ["recruiters.view", "referrals.view", "audit.view"],
  verification: ["audit.view"],
  sos: ["audit.view"],
  compliance: ["audit.view", "audit.export"],
};

export function can(role: Role, perm: Perm): boolean {
  const p = PERMS[role];
  return p === "*" || p.includes(perm);
}

interface RoleCtx {
  role: Role;
  account: Account;
  active: boolean;
  can: (perm: Perm) => boolean;
  has: (permission: PermissionKey) => boolean;
  matrix: Record<Role, PermissionKey[]>;
  setMatrix: (role: Role, permissions: PermissionKey[]) => void;
  setMemberOverrides: (id: string, overrides: TeamMember["overrides"]) => void;
  setMemberStatus: (id: string, status: TeamStatus) => void;
  setMemberRole: (id: string, role: Role) => void;
  signIn: (acc: Account) => void;
}

const RoleContext = createContext<RoleCtx | null>(null);

function savedTeamMembers(): TeamMember[] {
  try {
    const stored = JSON.parse(localStorage.getItem("wm-admin-team-state") ?? "null") as { teamMembers?: TeamMember[] } | null;
    if (Array.isArray(stored?.teamMembers)) return stored.teamMembers;
  } catch { /* invalid saved mock state */ }
  return TEAM_MEMBERS;
}

export function RoleProvider({ children }: { children: ReactNode }) {
  const [account, setAccount] = useState<Account>(() => {
    try {
      const saved = localStorage.getItem("wm-admin-account");
      return ACCOUNTS.find((a) => a.email === saved) ?? ACCOUNTS[0]!;
    } catch {
      return ACCOUNTS[0]!;
    }
  });
  const [matrix, setMatrixState] = useState<Record<Role, PermissionKey[]>>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("wm-rbac-matrix") ?? "null") as Record<Role, PermissionKey[]> | null;
      if (saved && Array.isArray(saved.jobs) && Array.isArray(saved.finance)) {
        const allowed = new Set(PERMISSIONS.map((p) => p.key));
        return Object.fromEntries(
          Object.entries(DEFAULT_ROLE_MATRIX).map(([role, defaults]) => [
            role, role === "super" ? defaults : Array.isArray(saved[role as Role])
              ? saved[role as Role].filter((key) => allowed.has(key)) : defaults,
          ])
        ) as Record<Role, PermissionKey[]>;
      }
    } catch { /* private mode or invalid saved matrix */ }
    return DEFAULT_ROLE_MATRIX;
  });
  const [overrides, setOverrides] = useState<Record<string, TeamMember["overrides"]>>(() => {
    const initial = Object.fromEntries(TEAM_MEMBERS.map((m) => [m.id, m.overrides]));
    try {
      return { ...initial, ...JSON.parse(localStorage.getItem("wm-member-grants") ?? "{}") };
    } catch { return initial; }
  });
  const [memberStatuses, setMemberStatuses] = useState<Record<string, TeamStatus>>(() =>
    Object.fromEntries(savedTeamMembers().map((m) => [m.id, m.status])));
  const [memberRoles, setMemberRoles] = useState<Record<string, Role>>(() =>
    Object.fromEntries(savedTeamMembers().map((m) => [m.id, m.role])));
  useEffect(() => {
    try {
      localStorage.setItem("wm-admin-account", account.email);
    } catch { /* private mode */ }
  }, [account]);
  useEffect(() => {
    try { localStorage.setItem("wm-rbac-matrix", JSON.stringify(matrix)); } catch { /* private mode */ }
  }, [matrix]);
  useEffect(() => {
    try { localStorage.setItem("wm-member-grants", JSON.stringify(overrides)); } catch { /* private mode */ }
  }, [overrides]);
  const value = useMemo<RoleCtx>(
    () => {
      const memberId = TEAM_MEMBERS.find((m) => m.email === account.email)?.id;
      const effectiveRole = memberId ? memberRoles[memberId] ?? account.role : account.role;
      const active = !memberId || !["suspended", "removed"].includes(memberStatuses[memberId] ?? "online");
      const has = (key: PermissionKey): boolean => active && (effectiveRole === "super" ||
        (memberId && overrides[memberId]?.[key] !== undefined
          ? overrides[memberId][key] === true
          : matrix[effectiveRole].includes(key)));
      return {
        role: effectiveRole,
        account: effectiveRole === account.role ? account : { ...account, role: effectiveRole, label: roleName(effectiveRole) },
        active,
        matrix,
        has,
        can: (perm) => {
          if (!active) return false;
          const linked: Partial<Record<Perm, PermissionKey>> = {
            "payout.run": "commissions.pay", "payout.view": "commissions.pay",
            "audit.view": "audit.view", "audit.export": "audit.export",
          };
          return linked[perm] ? has(linked[perm]) : can(effectiveRole, perm);
        },
        setMatrix: (role, permissions) => {
          if (account.role === "super" && role !== "super") {
            setMatrixState((current) => ({ ...current, [role]: permissions }));
          }
        },
        setMemberOverrides: (id, next) => {
          if (account.role === "super") setOverrides((current) => ({ ...current, [id]: next }));
        },
        setMemberStatus: (id, status) => {
          if (account.role === "super") setMemberStatuses((current) => ({ ...current, [id]: status }));
        },
        setMemberRole: (id, nextRole) => {
          if (account.role === "super") setMemberRoles((current) => ({ ...current, [id]: nextRole }));
        },
        signIn: (acc) => setAccount(acc),
      };
    },
    [account, matrix, overrides, memberStatuses, memberRoles]
  );
  return <RoleContext.Provider value={value}>{children}</RoleContext.Provider>;
}

export function useRole(): RoleCtx {
  const ctx = useContext(RoleContext);
  if (!ctx) throw new Error("useRole outside RoleProvider");
  return ctx;
}

/* ---------------- Data reducer ---------------- */

export interface Db {
  recruiters: Recruiter[];
  recruits: Recruit[];
  commissions: Commission[];
  payouts: Payout[];
  referrals: Referral[];
  audit: AuditEntry[];
  notis: Noti[];
  teamMembers: TeamMember[];
  accessRequests: AccessRequest[];
  guardrails: Guardrail[];
}

const initialDb: Db = {
  recruiters: RECRUITERS,
  recruits: RECRUITS,
  commissions: COMMISSIONS,
  payouts: PAYOUTS,
  referrals: REFERRALS,
  audit: [...SETTINGS_AUDIT, ...REPORT_AUDIT, ...COMMS_AUDIT, ...COMPLIANCE_AUDIT, ...TEAM_AUDIT, ...AUDIT],
  notis: NOTIS,
  teamMembers: TEAM_MEMBERS,
  accessRequests: ACCESS_REQUESTS,
  guardrails: GUARDRAILS,
};

type Action =
  | { type: "recruiter/status"; id: string; status: RecruiterStatus; note?: string; entry: AuditEntry }
  | { type: "recruiter/model"; id: string; model: CommissionModel; rateKes: number; entry: AuditEntry }
  | { type: "recruiter/edit"; id: string; patch: Partial<Recruiter>; entry: AuditEntry }
  | { type: "recruiter/onboard"; recruiter: Recruiter; entry: AuditEntry }
  | { type: "commissions/settle"; ids: string[]; payout: Payout; entry: AuditEntry }
  | { type: "commission/approve"; id: string; entry: AuditEntry }
  | { type: "commission/clawback"; id: string; entry: AuditEntry }
  | { type: "recruit/solid"; recruitId: string; commission: Commission; entry: AuditEntry }
  | { type: "payout/retry"; id: string; entry: AuditEntry }
  | { type: "audit/export"; entry: AuditEntry }
  | { type: "compliance/audit"; entry: AuditEntry }
  | { type: "team/invite"; member: TeamMember; entry: AuditEntry }
  | { type: "team/grant"; id: string; role: Role; scope: string; overrides: TeamMember["overrides"]; entry: AuditEntry }
  | { type: "team/status"; id: string; status: TeamStatus; entry: AuditEntry }
  | { type: "team/matrix"; entry: AuditEntry }
  | { type: "team/request-created"; request: AccessRequest; entry: AuditEntry }
  | { type: "team/request"; id: string; status: "approved" | "declined"; reviewer: string; decidedAt: string; reason: string; entry: AuditEntry; overrides?: TeamMember["overrides"] }
  | { type: "team/threshold"; id: string; thresholdKes: number; entry: AuditEntry }
  | { type: "notis/read" };

function patchRecruiter(list: Recruiter[], id: string, fn: (r: Recruiter) => Recruiter): Recruiter[] {
  return list.map((r) => (r.id === id ? fn(r) : r));
}

function reducer(db: Db, action: Action): Db {
  switch (action.type) {
    case "recruiter/status":
      return {
        ...db,
        recruiters: patchRecruiter(db.recruiters, action.id, (r) => ({
          ...r,
          status: action.status,
          statusNote: action.note ?? r.statusNote,
          lastActivity: action.entry.at,
        })),
        audit: [action.entry, ...db.audit],
      };
    case "recruiter/model":
      return {
        ...db,
        recruiters: patchRecruiter(db.recruiters, action.id, (r) => ({
          ...r, model: action.model, rateKes: action.rateKes, lastActivity: action.entry.at,
        })),
        audit: [action.entry, ...db.audit],
      };
    case "recruiter/edit":
      return {
        ...db,
        recruiters: patchRecruiter(db.recruiters, action.id, (r) => ({ ...r, ...action.patch, lastActivity: action.entry.at })),
        audit: [action.entry, ...db.audit],
      };
    case "recruiter/onboard":
      return {
        ...db,
        recruiters: [action.recruiter, ...db.recruiters],
        audit: [action.entry, ...db.audit],
      };
    case "commissions/settle": {
      const idSet = new Set(action.ids);
      const perRecruiter = new Map<string, number>();
      for (const c of db.commissions) {
        if (idSet.has(c.id) && c.status !== "paid") {
          perRecruiter.set(c.recruiterId, (perRecruiter.get(c.recruiterId) ?? 0) + c.amountKes);
        }
      }
      return {
        ...db,
        commissions: db.commissions.map((c) =>
          idSet.has(c.id) ? { ...c, status: "paid" as CommissionStatus, payoutId: action.payout.id, ref: action.payout.ref } : c
        ),
        payouts: [action.payout, ...db.payouts],
        recruiters: db.recruiters.map((r) => {
          const amt = perRecruiter.get(r.id);
          if (!amt) return r;
          return { ...r, paidKes: r.paidKes + amt, payableKes: Math.max(0, r.payableKes - amt), lastActivity: action.entry.at };
        }),
        audit: [action.entry, ...db.audit],
      };
    }
    case "commission/approve":
      return {
        ...db,
        commissions: db.commissions.map((c) =>
          c.id === action.id ? { ...c, status: "approved" as CommissionStatus } : c
        ),
        audit: [action.entry, ...db.audit],
      };
    case "commission/clawback": {
      const com = db.commissions.find((c) => c.id === action.id);
      return {
        ...db,
        commissions: db.commissions.map((c) =>
          c.id === action.id ? { ...c, status: "clawed-back" as CommissionStatus, note: `Clawed back — ${action.entry.reason}` } : c
        ),
        recruiters: com
          ? patchRecruiter(db.recruiters, com.recruiterId, (r) => ({ ...r, paidKes: Math.max(0, r.paidKes - com.amountKes) }))
          : db.recruiters,
        audit: [action.entry, ...db.audit],
      };
    }
    case "recruit/solid": {
      const recruit = db.recruits.find((x) => x.id === action.recruitId);
      if (!recruit) return db;
      return {
        ...db,
        recruits: db.recruits.map((x) =>
          x.id === action.recruitId
            ? { ...x, status: "solid", commissioned: true, commissionKes: action.commission.amountKes }
            : x
        ),
        commissions: [action.commission, ...db.commissions],
        recruiters: patchRecruiter(db.recruiters, recruit.recruiterId, (r) => ({
          ...r,
          solid: r.solid + 1,
          payableKes: r.payableKes + action.commission.amountKes,
          lastActivity: action.entry.at,
        })),
        audit: [action.entry, ...db.audit],
      };
    }
    case "payout/retry":
      return {
        ...db,
        payouts: db.payouts.map((p) =>
          p.id === action.id ? { ...p, status: "settled", note: `${p.note ?? ""} — retried & settled`.trim() } : p
        ),
        audit: [action.entry, ...db.audit],
      };
    case "audit/export":
    case "compliance/audit":
      return { ...db, audit: [action.entry, ...db.audit] };
    case "team/invite":
      return { ...db, teamMembers: [action.member, ...db.teamMembers], audit: [action.entry, ...db.audit] };
    case "team/grant":
      return {
        ...db,
        teamMembers: db.teamMembers.map((m) => m.id === action.id
          ? { ...m, role: action.role, team: action.role === "super" ? "command" : action.role,
              scope: action.scope, overrides: action.overrides } : m),
        audit: [action.entry, ...db.audit],
      };
    case "team/status":
      return {
        ...db,
        teamMembers: db.teamMembers.map((m) => m.id === action.id
          ? { ...m, status: action.status, note: action.entry.reason } : m),
        audit: [action.entry, ...db.audit],
      };
    case "team/matrix":
      return { ...db, audit: [action.entry, ...db.audit] };
    case "team/request-created":
      return { ...db, accessRequests: [action.request, ...db.accessRequests], audit: [action.entry, ...db.audit] };
    case "team/request":
      return {
        ...db,
        accessRequests: db.accessRequests.map((r) => r.id === action.id
          ? { ...r, status: action.status, reviewer: action.reviewer,
              decidedAt: action.decidedAt, decisionReason: action.reason } : r),
        teamMembers: action.overrides ? db.teamMembers.map((m) => {
          const request = db.accessRequests.find((r) => r.id === action.id);
          if (m.id !== request?.memberId) return m;
          const scope = m.scope.includes(request.scope) ? m.scope : `${m.scope}; ${request.scope}`;
          return { ...m, overrides: action.overrides!, scope };
        }) : db.teamMembers,
        audit: [action.entry, ...db.audit],
      };
    case "team/threshold":
      return {
        ...db,
        guardrails: db.guardrails.map((g) => g.id === action.id
          ? { ...g, thresholdKes: action.thresholdKes, lastCheck: action.entry.at } : g),
        audit: [action.entry, ...db.audit],
      };
    case "notis/read":
      return { ...db, notis: db.notis.map((n) => ({ ...n, read: true })) };
  }
}

/* ---------------- Id / audit helpers ---------------- */

let seqAudit = 5522;
let seqCom = 151;
let seqPay = 32;
let seqRct = 14;
let seqLed = 119;

const nextId = {
  audit: () => `WM-AUD-${seqAudit++}`,
  com: () => `WM-COM-2026-0${seqCom++}`,
  pay: () => `WM-PAY-2026-00${seqPay++}`,
  rct: () => `WM-RCT-00${seqRct++}`,
  led: () => `WM-LED-0${seqLed++}`,
};

function nowIso(): string {
  return new Date().toISOString();
}

/* ---------------- Provider ---------------- */

interface DataCtx {
  db: Db;
  act: {
    approveRecruiter: (id: string, reason: string) => void;
    setRecruiterStatus: (id: string, status: RecruiterStatus, reason: string) => void;
    removeRecruiter: (id: string, reason: string) => void;
    changeModel: (id: string, model: CommissionModel, rateKes: number, reason: string) => void;
    editRecruiter: (id: string, patch: Partial<Recruiter>, changes: string, reason: string) => void;
    onboardRecruiter: (r: Omit<Recruiter, "id" | "joinedAt" | "lastActivity" | "status" | "payableKes" | "paidKes" | "solid" | "recruits" | "recruitsThisMonth" | "activeAbroad" | "solidRate" | "placementsThisMonth" | "responseHrs" | "referralCode">) => Recruiter;
    settleCommissions: (ids: string[], channel: PayChannel, cosigner: string | null) => Payout;
    approveCommission: (id: string) => void;
    clawback: (id: string, reason: string, cosigner: string) => void;
    markRecruitSolid: (recruitId: string) => Commission | null;
    retryPayout: (id: string) => void;
    logExport: (detail: string) => void;
    inviteTeamMember: (base: Pick<TeamMember, "name" | "email" | "phone" | "role" | "team" | "scope">, reason: string, cosigner: string) => TeamMember | null;
    grantMember: (id: string, nextRole: Role, scope: string, permissions: PermissionKey[], reason: string, cosigner: string) => boolean;
    updateRoleMatrix: (target: Role, permissions: PermissionKey[], reason: string, cosigner: string) => boolean;
    setTeamStatus: (id: string, status: "online" | "suspended" | "removed", reason: string, cosigner?: string) => boolean;
    decideRequest: (id: string, decision: "approved" | "declined", reason: string, cosigner?: string) => boolean;
    changeGuardrail: (id: string, amount: number, reason: string, cosigner: string) => boolean;
    requestAccess: (memberId: string, permission: PermissionKey, scope: string, reason: string) => AccessRequest | null;
    logTeamExport: (detail: string) => void;
    auditCompliance: (action: string, entity: string, before: string, after: string, reason: string, entityId?: string) => AuditEntry;
    markNotisRead: () => void;
  };
}

const DataContext = createContext<DataCtx | null>(null);

function loadMockState(base: Db): Db {
  try {
    const saved = JSON.parse(localStorage.getItem("wm-admin-team-state") ?? "null") as Partial<Db> | null;
    if (saved && Array.isArray(saved.teamMembers) && Array.isArray(saved.accessRequests) &&
        Array.isArray(saved.guardrails) && Array.isArray(saved.audit)) {
      const savedIds = new Set(saved.audit.map((a) => a.id));
      const seededMissing = [...SETTINGS_AUDIT, ...REPORT_AUDIT, ...COMMS_AUDIT, ...COMPLIANCE_AUDIT].filter((a) => !savedIds.has(a.id));
      return { ...base, teamMembers: saved.teamMembers, accessRequests: saved.accessRequests,
        guardrails: saved.guardrails, audit: [...seededMissing, ...saved.audit] };
    }
  } catch { /* private mode or invalid mock data */ }
  return base;
}

export function DataProvider({ children }: { children: ReactNode }) {
  const [db, dispatch] = useReducer(reducer, initialDb, loadMockState);
  const { account, role, active, matrix, setMatrix, setMemberOverrides, setMemberStatus, setMemberRole } = useRole();

  useEffect(() => {
    try {
      localStorage.setItem("wm-admin-team-state", JSON.stringify({
        teamMembers: db.teamMembers, accessRequests: db.accessRequests,
        guardrails: db.guardrails, audit: db.audit,
      }));
    } catch { /* private mode */ }
    seqAudit = Math.max(seqAudit, ...db.audit.map((a) => Number(a.id.replace("WM-AUD-", "")) + 1).filter(Number.isFinite));
  }, [db.teamMembers, db.accessRequests, db.guardrails, db.audit]);

  const entry = useCallback(
    (partial: Omit<AuditEntry, "id" | "at" | "actor" | "role" | "ip" | "ua">): AuditEntry => ({
      id: nextId.audit(),
      at: nowIso(),
      actor: account.name,
      role: ACCOUNTS.find((a) => a.role === role)?.label ?? role,
      ip: role === "super" ? "41.90.12.7" : "197.232.48.21",
      ua: "Chrome 133 · macOS",
      ...partial,
    }),
    [account.name, role]
  );

  const act = useMemo<DataCtx["act"]>(() => ({
    approveRecruiter(id, reason) {
      const r = db.recruiters.find((x) => x.id === id);
      dispatch({
        type: "recruiter/status", id, status: "active", note: undefined,
        entry: entry({ action: "recruiter.approved", entity: r?.name ?? id, entityId: id, before: "status: pending", after: "status: active", reason }),
      });
    },
    setRecruiterStatus(id, status, reason) {
      const r = db.recruiters.find((x) => x.id === id);
      dispatch({
        type: "recruiter/status", id, status,
        note: status === "frozen" ? `Frozen — ${reason}` : status === "suspended" ? `Suspended — ${reason}` : r?.statusNote,
        entry: entry({ action: `recruiter.${status}`, entity: r?.name ?? id, entityId: id, before: `status: ${r?.status ?? "—"}`, after: `status: ${status}`, reason }),
      });
    },
    removeRecruiter(id, reason) {
      const r = db.recruiters.find((x) => x.id === id);
      dispatch({
        type: "recruiter/status", id, status: "removed", note: `Removed — ${reason}`,
        entry: entry({ action: "recruiter.removed", entity: r?.name ?? id, entityId: id, before: `status: ${r?.status ?? "—"}`, after: "status: removed", reason }),
      });
    },
    changeModel(id, model, rateKes, reason) {
      const r = db.recruiters.find((x) => x.id === id);
      dispatch({
        type: "recruiter/model", id, model, rateKes,
        entry: entry({
          action: "recruiter.model-changed", entity: r?.name ?? id, entityId: id,
          before: `${r?.model === "per-head" ? "per-head" : "recurring"} · KES ${r?.rateKes ?? "—"}`,
          after: `${model === "per-head" ? "per-head" : "recurring"} · KES ${rateKes}${model === "recurring" ? "/mo" : ""}`,
          reason,
        }),
      });
    },
    editRecruiter(id, patch, changes, reason) {
      const r = db.recruiters.find((x) => x.id === id);
      dispatch({
        type: "recruiter/edit", id, patch,
        entry: entry({ action: "recruiter.edited", entity: r?.name ?? id, entityId: id, before: "—", after: changes, reason }),
      });
    },
    onboardRecruiter(base) {
      const recruiter: Recruiter = {
        ...base,
        id: nextId.rct(),
        referralCode: `WM-REF-${Math.floor(1000 + Math.random() * 9000)}`,
        recruits: 0, recruitsThisMonth: 0, solid: 0, activeAbroad: 0,
        payableKes: 0, paidKes: 0, solidRate: 0, placementsThisMonth: 0, responseHrs: 0,
        status: "pending",
        statusNote: "Onboarded — awaiting super-admin approval.",
        joinedAt: nowIso(),
        lastActivity: nowIso(),
      };
      dispatch({
        type: "recruiter/onboard", recruiter,
        entry: entry({ action: "recruiter.onboarded", entity: recruiter.name, entityId: recruiter.id, after: "status: pending", reason: `${recruiter.county} ground team — ${recruiter.model === "per-head" ? "500 KES/head" : `recurring KES ${recruiter.rateKes}/mo`}` }),
      });
      return recruiter;
    },
    settleCommissions(ids, channel, cosigner) {
      const items = db.commissions.filter((c) => ids.includes(c.id));
      const byRecruiter = new Map<string, number>();
      for (const c of items) byRecruiter.set(c.recruiterId, (byRecruiter.get(c.recruiterId) ?? 0) + c.amountKes);
      const payout: Payout = {
        id: nextId.pay(),
        date: nowIso(),
        channel,
        recruiters: byRecruiter.size,
        items: items.length,
        totalKes: items.reduce((s, c) => s + c.amountKes, 0),
        status: channel === "bank" ? "processing" : "settled",
        ref: channel === "mpesa" ? `Q${Math.random().toString(36).slice(2, 11).toUpperCase()}` : channel === "bank" ? `EFT-${Math.floor(80000 + Math.random() * 19999)}` : `WM-WAL-BATCH-${120 + Math.floor(Math.random() * 80)}`,
        recipients: [...byRecruiter.entries()].map(([rid, amt]) => {
          const r = db.recruiters.find((x) => x.id === rid);
          return { recruiterId: rid, name: r?.name ?? rid, channel: r?.payChannel ?? channel, detail: r?.payDetail ?? "—", amountKes: amt };
        }),
        commissionIds: ids,
      };
      dispatch({
        type: "commissions/settle", ids, payout,
        entry: entry({
          action: "payout.settled", entity: payout.id, entityId: payout.id,
          after: `${items.length} items · KES ${payout.totalKes.toLocaleString()} · ${channel.toUpperCase()} ${payout.ref}`,
          reason: cosigner ? `Batch settlement. 4-eyes: ${cosigner}.` : "Batch settlement (under co-sign threshold).",
        }),
      });
      return payout;
    },
    approveCommission(id) {
      const c = db.commissions.find((x) => x.id === id);
      dispatch({
        type: "commission/approve", id,
        entry: entry({ action: "commission.approved", entity: id, entityId: id, before: c?.status ?? "—", after: "approved", reason: `Verified — ${c?.recruitName ?? ""}` }),
      });
    },
    clawback(id, reason, cosigner) {
      const c = db.commissions.find((x) => x.id === id);
      dispatch({
        type: "commission/clawback", id,
        entry: entry({
          action: "commission.clawback", entity: id, entityId: id,
          before: `paid · KES ${c?.amountKes ?? "—"}`, after: "clawed-back",
          reason: `${reason}. 4-eyes: ${cosigner}.`,
        }),
      });
    },
    markRecruitSolid(recruitId) {
      const recruit = db.recruits.find((x) => x.id === recruitId);
      if (!recruit) return null;
      const r = db.recruiters.find((x) => x.id === recruit.recruiterId);
      const amount = r?.model === "per-head" ? 500 : r?.rateKes ?? 300;
      const commission: Commission = {
        id: nextId.com(),
        recruiterId: recruit.recruiterId,
        recruitName: `${recruit.name} → solid (${recruit.targetJob})`,
        trigger: r?.model === "per-head" ? "solid" : "recurring",
        amountKes: amount,
        date: nowIso(),
        status: "pending",
        ref: recruit.id,
      };
      dispatch({
        type: "recruit/solid", recruitId, commission,
        entry: entry({
          action: "recruit.marked-solid", entity: recruit.name, entityId: recruit.id,
          before: recruit.status, after: `solid · commission KES ${amount} (${commission.trigger})`,
          reason: "Placement confirmed — offer letter verified",
        }),
      });
      return commission;
    },
    retryPayout(id) {
      dispatch({
        type: "payout/retry", id,
        entry: entry({ action: "payout.retried", entity: id, entityId: id, before: "failed", after: "settled", reason: "Batch re-sent after pay-detail correction" }),
      });
    },
    logExport(detail) {
      dispatch({
        type: "audit/export",
        entry: entry({ action: "audit.export", entity: "audit-trail", after: detail, reason: "On-demand HMAC export from AD-10" }),
      });
    },
    inviteTeamMember(base, reason, cosigner) {
      if (role !== "super" || !cosigner || cosigner === account.name ||
          base.role === "super" || db.teamMembers.some((m) => m.email.toLowerCase() === base.email.toLowerCase())) return null;
      const member: TeamMember = {
        ...base,
        id: `WM-ADM-${String(Math.max(16, ...db.teamMembers.map((m) => Number(m.id.replace("WM-ADM-", ""))).filter(Number.isFinite)) + 1).padStart(3, "0")}`,
        status: "offline", lastSeen: nowIso(), joinedAt: nowIso(),
        twoFactor: true, overrides: {}, note: "Invitation recorded; first sign-in pending (simulated).",
      };
      dispatch({
        type: "team/invite", member,
        entry: entry({ action: "team.member-invited", entity: member.name, entityId: member.id,
          before: "no admin account", after: `${base.role} / ${base.scope}`,
          reason: `${reason}; 4-eyes: ${cosigner}` }),
      });
      return member;
    },
    grantMember(id, nextRole, scope, permissions, reason, cosigner) {
      const member = db.teamMembers.find((m) => m.id === id);
      if (role !== "super" || !member || member.role === "super" || nextRole === "super" ||
          !cosigner || cosigner === account.name || !reason.trim() || !scope.trim()) return false;
      const selected = new Set(permissions);
      const defaults = new Set(matrix[nextRole]);
      const overrides: TeamMember["overrides"] = {};
      PERMISSIONS.forEach((p) => {
        if (selected.has(p.key) !== defaults.has(p.key)) overrides[p.key] = selected.has(p.key);
      });
      setMemberOverrides(id, overrides);
      setMemberRole(id, nextRole);
      dispatch({
        type: "team/grant", id, role: nextRole, scope, overrides,
        entry: entry({ action: "rbac.individual-updated", entity: member.name, entityId: id,
          before: `${member.role} / ${member.scope} / ${Object.keys(member.overrides).length} overrides`,
          after: `${nextRole} / ${scope} / ${permissions.length} effective permissions`,
          reason: `${reason}; 4-eyes: ${cosigner}` }),
      });
      return true;
    },
    updateRoleMatrix(target, permissions, reason, cosigner) {
      if (role !== "super" || target === "super" || !cosigner || cosigner === account.name ||
          !reason.trim() || permissions.length === 0) return false;
      const selected = [...new Set(permissions)];
      const before = matrix[target];
      if (before.length === selected.length && before.every((p) => selected.includes(p))) return false;
      setMatrix(target, selected);
      dispatch({ type: "team/matrix", entry: entry({ action: "rbac.matrix-updated", entity: `${target} role`,
        before: before.join(", "), after: selected.join(", "), reason: `${reason}; 4-eyes: ${cosigner}` }) });
      return true;
    },
    setTeamStatus(id, status, reason, cosigner) {
      const member = db.teamMembers.find((m) => m.id === id);
      if (role !== "super" || !member || member.role === "super" || member.id === "WM-ADM-001" ||
          member.status === "removed" || !reason.trim() ||
          (status === "removed" && (!cosigner || cosigner === account.name))) return false;
      dispatch({ type: "team/status", id, status,
        entry: entry({ action: status === "removed" ? "team.member-removed" : status === "suspended" ? "team.member-suspended" : "team.member-reinstated",
          entity: member.name, entityId: id, before: `status: ${member.status}`,
          after: `status: ${status}`, reason: cosigner ? `${reason}; 4-eyes: ${cosigner}` : reason }) });
      setMemberStatus(id, status);
      return true;
    },
    decideRequest(id, decision, reason, cosigner) {
      const request = db.accessRequests.find((r) => r.id === id);
      const member = db.teamMembers.find((m) => m.id === request?.memberId);
      if (role !== "super" || !request || !member || request.status !== "pending" ||
          !reason.trim() || (decision === "approved" && (!cosigner || cosigner === account.name))) return false;
      const overrides = decision === "approved"
        ? { ...member.overrides, [request.permission]: true } : undefined;
      if (overrides) setMemberOverrides(member.id, overrides);
      dispatch({ type: "team/request", id, status: decision, reviewer: account.name,
        decidedAt: nowIso(), reason, overrides,
        entry: entry({ action: `access.${decision}`, entity: member.name, entityId: member.id,
          before: `${request.permission}: requested / ${request.scope}`,
          after: decision === "approved" ? `${request.permission}: granted / ${request.scope}` : "request: declined",
          reason: cosigner ? `${reason}; 4-eyes: ${cosigner}` : reason }) });
      return true;
    },
    changeGuardrail(id, amount, reason, cosigner) {
      const rule = db.guardrails.find((g) => g.id === id);
      if (role !== "super" || !rule || rule.thresholdKes === undefined ||
          amount < 10000 || amount > 5000000 || !reason.trim() ||
          !cosigner || cosigner === account.name || amount === rule.thresholdKes) return false;
      dispatch({ type: "team/threshold", id, thresholdKes: amount,
        entry: entry({ action: "guardrail.threshold-updated", entity: rule.action, entityId: id,
          before: `KES ${rule.thresholdKes.toLocaleString("en-KE")}`,
          after: `KES ${amount.toLocaleString("en-KE")}`,
          reason: `${reason}; 4-eyes: ${cosigner}` }) });
      return true;
    },
    requestAccess(memberId, permission, scope, reason) {
      const member = db.teamMembers.find((m) => m.id === memberId);
      if (!active || role === "super" || !member || member.email !== account.email ||
          member.status === "suspended" || !PERMISSIONS.some((p) => p.key === permission) ||
          scope.trim().length < 4 || reason.trim().length < 8 ||
          db.accessRequests.some((r) => r.memberId === memberId && r.permission === permission && r.status === "pending")) return null;
      const next = Math.max(204, ...db.accessRequests.map((r) => Number(r.id.replace("WM-AR-", ""))).filter(Number.isFinite)) + 1;
      const request: AccessRequest = { id: `WM-AR-${next}`, memberId, permission, scope: scope.trim(),
        reason: reason.trim(), submittedAt: nowIso(), status: "pending" };
      dispatch({ type: "team/request-created", request,
        entry: entry({ action: "access.requested", entity: member.name, entityId: member.id,
          before: `${permission}: outside assigned scope`, after: `request: pending / ${request.id}`,
          reason: `${request.reason} / ${request.scope}` }) });
      return request;
    },
    logTeamExport(detail) {
      if (role !== "super") return;
      dispatch({ type: "audit/export", entry: entry({ action: "rbac.audit-exported", entity: "Teams & RBAC audit",
        before: "immutable trail", after: detail, reason: "Regulator-ready on-demand export" }) });
    },
    auditCompliance(actionName, entity, before, after, reason, entityId) {
      const item = entry({ action: actionName, entity, entityId, before, after, reason });
      dispatch({ type: "compliance/audit", entry: item });
      return item;
    },
    markNotisRead() {
      dispatch({ type: "notis/read" });
    },
  }), [db, entry, matrix, setMatrix, setMemberOverrides, setMemberStatus, setMemberRole, role, active, account.name, account.email]);

  const value = useMemo(() => ({ db, act }), [db, act]);
  return <DataContext.Provider value={value}>{children}</DataContext.Provider>;
}

export function useData(): DataCtx {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error("useData outside DataProvider");
  return ctx;
}

/* ---------------- Selectors ---------------- */

export function queueOf(db: Db): Commission[] {
  return db.commissions
    .filter((c) => c.status === "pending" || c.status === "approved")
    .sort((a, b) => a.date.localeCompare(b.date));
}

export function payableOf(db: Db, recruiterId: string): number {
  return queueOf(db)
    .filter((c) => c.recruiterId === recruiterId)
    .reduce((s, c) => s + c.amountKes, 0);
}

export function kpisOf(db: Db) {
  const active = db.recruiters.filter((r) => r.status === "active").length;
  const recruitsMonth = db.recruits.filter((r) => r.recruitedAt >= "2026-02-01").length;
  const solidClients = db.recruits.filter((r) => r.status === "solid").length;
  const queue = queueOf(db);
  const payable = queue.reduce((s, c) => s + c.amountKes, 0);
  const paid = db.recruiters.reduce((s, r) => s + r.paidKes, 0);
  const referralsActive = db.referrals.filter((r) => r.status === "active" && r.activeClients > 0).length;
  return { active, recruitsMonth, solidClients, payable, paid, referralsActive, queueCount: queue.length };
}
