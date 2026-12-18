/** AD-12 state · one local evidence store, shared immutable admin audit. */
import { createContext, useContext, useEffect, useMemo, useReducer } from "react";
import type { ReactNode } from "react";
import { useNavigate, useSearch } from "@/admin-dashboard/router";
import type { ComplianceSearch, Role } from "@/admin-dashboard/lib/types";
import {
  COMPLIANCE_AUDIT, CONSENTS, EMPLOYERS, KYC_CASES, POLICIES, REPORTS, SIGNATURES, TEMPLATES,
} from "@/admin-dashboard/data/compliance";
import type {
  CheckStatus, ConsentRecord, DocumentTemplate, Employer, KycCase, PolicyRecord,
  ReportRecord, SignatureRequest,
} from "@/admin-dashboard/data/compliance";
import { useData, useRole } from "./store";

export interface RetentionPolicy { years: number; legalHold: boolean; holdReason: string; region: string; updatedAt: string }
export interface ComplianceDb {
  templates: DocumentTemplate[]; signatures: SignatureRequest[]; kyc: KycCase[];
  employers: Employer[]; consents: ConsentRecord[]; policies: PolicyRecord[];
  reports: ReportRecord[]; retention: RetentionPolicy;
}
const INITIAL: ComplianceDb = {
  templates: TEMPLATES, signatures: SIGNATURES, kyc: KYC_CASES, employers: EMPLOYERS,
  consents: CONSENTS, policies: POLICIES, reports: REPORTS,
  retention: { years: 7, legalHold: false, holdReason: "", region: "Kenya · Nairobi", updatedAt: "2026-02-16T15:00:00+03:00" },
};
function load(): ComplianceDb {
  try {
    const saved = JSON.parse(localStorage.getItem("wm-compliance-v1") ?? "null") as ComplianceDb | null;
    if (saved && Array.isArray(saved.templates) && Array.isArray(saved.signatures) && Array.isArray(saved.kyc) &&
      Array.isArray(saved.employers) && Array.isArray(saved.consents) && saved.retention) return { ...INITIAL, ...saved };
  } catch { /* private mode */ }
  return INITIAL;
}
function reducer(state: ComplianceDb, patch: Partial<ComplianceDb>): ComplianceDb { return { ...state, ...patch }; }
const now = () => new Date().toISOString();
const nextNumber = (ids: string[], prefix: string) => Math.max(0, ...ids.map((id) => Number(id.replace(prefix, ""))).filter(Number.isFinite)) + 1;

interface ComplianceContextValue {
  cd: ComplianceDb;
  can: { templates: boolean; esign: boolean; kyc: boolean; employers: boolean; regulatory: boolean; export: boolean; editTemplates: boolean; reviewKyc: boolean; vetEmployers: boolean };
  actions: {
    saveTemplate: (template: DocumentTemplate, reason: string, cosigner: string) => DocumentTemplate | null;
    duplicateTemplate: (id: string, reason: string) => DocumentTemplate | null;
    archiveTemplate: (id: string, reason: string) => boolean;
    deleteTemplate: (id: string, reason: string) => boolean;
    sendSignatures: (ids: string[], channel: SignatureRequest["channel"], reason: string) => number;
    createSignatureRequest: (templateId: string, memberId: string, channel: SignatureRequest["channel"], reason: string) => SignatureRequest | null;
    signRequest: (id: string, signer: string, hash: string, reason: string) => boolean;
    declineSignature: (id: string, reason: string) => boolean;
    screenKyc: (id: string) => boolean;
    reviewKyc: (id: string, decision: "verified" | "rejected", reason: string, cosigner?: string) => boolean;
    updateKycCheck: (id: string, key: "identity" | "clearance" | "references", value: CheckStatus, reason: string) => boolean;
    vetEmployer: (id: string, decision: "vetted" | "suspended" | "review", reason: string, cosigner?: string) => boolean;
    updateEmployerCheck: (id: string, key: keyof Employer["checks"], value: CheckStatus, reason: string) => boolean;
    recordConsent: (id: string, status: ConsentRecord["status"], reason: string) => boolean;
    addConsent: (name: string, purpose: string, channel: string, reason: string) => ConsentRecord | null;
    reviewPolicy: (id: string, status: PolicyRecord["status"], reason: string) => boolean;
    setRetention: (years: number, legalHold: boolean, holdReason: string, reason: string, cosigner: string) => boolean;
    recordReport: (kind: ReportRecord["kind"], count: number, digest: string, reason?: string) => void;
    logAccess: (entity: string, id: string) => void;
  };
}
const Context = createContext<ComplianceContextValue | null>(null);
const FULL: Role[] = ["super", "compliance"];
export function ComplianceProvider({ children }: { children: ReactNode }) {
  const [cd, dispatch] = useReducer(reducer, INITIAL, load);
  const { role, active, account } = useRole();
  const { act } = useData();
  useEffect(() => { try { localStorage.setItem("wm-compliance-v1", JSON.stringify(cd)); } catch { /* private mode */ } }, [cd]);
  const can = useMemo(() => ({
    templates: active,
    esign: active && !["jobs", "sos"].includes(role),
    kyc: active && (FULL.includes(role) || role === "verification"),
    employers: active && (FULL.includes(role) || role === "jobs"),
    regulatory: active && FULL.includes(role),
    export: active && FULL.includes(role),
    editTemplates: active && FULL.includes(role),
    reviewKyc: active && (FULL.includes(role) || role === "verification"),
    vetEmployers: active && FULL.includes(role),
  }), [role, active]);
  const actions = useMemo<ComplianceContextValue["actions"]>(() => {
    const log = (action: string, entity: string, before: string, after: string, reason: string, id?: string) =>
      act.auditCompliance(action, entity, before, after, reason, id);
    return {
      saveTemplate(t, reason, cosigner) {
        if (!can.editTemplates || !cosigner || cosigner === account.name || reason.trim().length < 8) return null;
        const old = cd.templates.find((x) => x.id === t.id);
        const template = { ...t, updatedAt: now(), owner: account.name };
        dispatch({ templates: old ? cd.templates.map((x) => x.id === t.id ? template : x) : [template, ...cd.templates] });
        log(old ? "template.updated" : "template.created", t.name, old?.version ?? "no template", `${t.version} / ${t.status}`, `${reason}; 4-eyes: ${cosigner}`, t.id);
        return template;
      },
      duplicateTemplate(id, reason) {
        const source = cd.templates.find((t) => t.id === id);
        if (!can.editTemplates || !source || reason.trim().length < 6) return null;
        const copy: DocumentTemplate = { ...source, id: `WM-TPL-${String(nextNumber(cd.templates.map((t) => t.id), "WM-TPL-")).padStart(3, "0")}`,
          name: `${source.name} · copy`, version: "1.0-draft", status: "draft", used: 0, updatedAt: now(), owner: account.name, hash: `SIM-DRAFT-${Date.now().toString(16)}` };
        dispatch({ templates: [copy, ...cd.templates] });
        log("template.duplicated", source.name, source.version, `${copy.id} / draft`, reason, copy.id);
        return copy;
      },
      archiveTemplate(id, reason) {
        const t = cd.templates.find((x) => x.id === id);
        if (!can.editTemplates || !t || t.status === "archived" || reason.trim().length < 6) return false;
        dispatch({ templates: cd.templates.map((x) => x.id === id ? { ...x, status: "archived", updatedAt: now() } : x) });
        log("template.archived", t.name, t.status, "archived; signed evidence retained", reason, id); return true;
      },
      deleteTemplate(id, reason) {
        const t = cd.templates.find((x) => x.id === id);
        if (!can.editTemplates || !t || t.status !== "draft" || t.used > 0 || cd.signatures.some((s) => s.templateId === id) || reason.trim().length < 6) return false;
        dispatch({ templates: cd.templates.filter((x) => x.id !== id) });
        log("template.deleted", t.name, "unused draft", "removed; audit retained", reason, id); return true;
      },
      sendSignatures(ids, channel, reason) {
        if (!can.esign || reason.trim().length < 6) return 0;
        const eligible = cd.signatures.filter((s) => ids.includes(s.id) && s.status !== "signed");
        if (!eligible.length) return 0;
        const set = new Set(eligible.map((s) => s.id));
        dispatch({ signatures: cd.signatures.map((s) => set.has(s.id) ? { ...s, status: "sent", channel, sentAt: now(), note: "Reminder queued in simulation; no external message sent." } : s) });
        eligible.forEach((s) => log("esign.sent", s.name, s.status, `sent via ${channel} (SIMULATED)`, reason, s.id));
        return eligible.length;
      },
      createSignatureRequest(templateId, memberId, channel, reason) {
        const t = cd.templates.find((x) => x.id === templateId); const k = cd.kyc.find((x) => x.id === memberId);
        if (!can.editTemplates || !t || !k || reason.trim().length < 6) return null;
        const r: SignatureRequest = { id: `WM-ESG-2026-${String(nextNumber(cd.signatures.map((x) => x.id), "WM-ESG-2026-")).padStart(4, "0")}`,
          templateId, memberId: k.memberId, name: k.name, phone: k.phone, role: "Worker", status: "draft", channel,
          dueAt: new Date(Date.now() + 7 * 86400000).toISOString(), note: reason };
        dispatch({ signatures: [r, ...cd.signatures] });
        log("esign.requested", k.name, "no request", `${r.id} / draft`, reason, r.id); return r;
      },
      signRequest(id, signer, hash, reason) {
        const s = cd.signatures.find((x) => x.id === id);
        if (!can.esign || !s || s.status === "signed" || signer.trim() !== s.name || !hash || reason.trim().length < 6) return false;
        dispatch({ signatures: cd.signatures.map((x) => x.id === id ? { ...x, status: "signed", signedAt: now(), hash, note: reason } : x) });
        log("esign.signed", s.name, s.status, `signed / SHA-256 ${hash.slice(0, 16)}`, reason, id); return true;
      },
      declineSignature(id, reason) {
        const s = cd.signatures.find((x) => x.id === id);
        if (!can.esign || !s || s.status === "signed" || reason.trim().length < 6) return false;
        dispatch({ signatures: cd.signatures.map((x) => x.id === id ? { ...x, status: "declined", note: reason } : x) });
        log("esign.declined", s.name, s.status, "declined", reason, id); return true;
      },
      screenKyc(id) {
        const k = cd.kyc.find((x) => x.id === id);
        if (!can.reviewKyc || !k || k.status === "verified" || k.status === "rejected") return false;
        dispatch({ kyc: cd.kyc.map((x) => x.id === id ? { ...x, watchlist: "passed", screenedAt: now(), status: "review" } : x) });
        log("kyc.screened", k.name, xStatus(k.watchlist), "watchlist: passed (SIMULATED)", "Demo watchlist adapter; no external sanctions database queried", id); return true;
      },
      reviewKyc(id, decision, reason, cosigner) {
        const k = cd.kyc.find((x) => x.id === id);
        if (!can.reviewKyc || !k || k.status === "verified" || reason.trim().length < 8) return false;
        if (decision === "verified" && (![k.identity, k.watchlist, k.clearance, k.references].every((v) => v === "passed") || (k.risk === "high" && (!cosigner || cosigner === account.name)))) return false;
        dispatch({ kyc: cd.kyc.map((x) => x.id === id ? { ...x, status: decision, reviewer: account.name, note: reason } : x) });
        log(`kyc.${decision}`, k.name, k.status, decision, cosigner ? `${reason}; 4-eyes: ${cosigner}` : reason, id); return true;
      },
      updateKycCheck(id, key, value, reason) {
        const k = cd.kyc.find((x) => x.id === id);
        if (!can.reviewKyc || !k || k.status === "verified" || reason.trim().length < 6) return false;
        dispatch({ kyc: cd.kyc.map((x) => x.id === id ? { ...x, [key]: value, status: "review", note: reason } : x) });
        log("kyc.evidence-updated", k.name, `${key}: ${k[key]}`, `${key}: ${value}`, reason, id); return true;
      },
      vetEmployer(id, decision, reason, cosigner) {
        const e = cd.employers.find((x) => x.id === id);
        if (!can.vetEmployers || !e || reason.trim().length < 8) return false;
        if (decision === "vetted" && !Object.values(e.checks).every((v) => v === "passed")) return false;
        if (decision === "suspended" && (!cosigner || cosigner === account.name)) return false;
        dispatch({ employers: cd.employers.map((x) => x.id === id ? { ...x, status: decision, reviewer: account.name, reviewedAt: now(), note: reason,
          checks: decision === "vetted" ? { license: "passed", references: "passed", placements: "passed", terms: "passed" } : x.checks } : x) });
        log(`employer.${decision}`, e.name, e.status, decision, cosigner ? `${reason}; 4-eyes: ${cosigner}` : reason, id); return true;
      },
      updateEmployerCheck(id, key, value, reason) {
        const e = cd.employers.find((x) => x.id === id);
        if (!can.vetEmployers || !e || reason.trim().length < 6) return false;
        dispatch({ employers: cd.employers.map((x) => x.id === id ? { ...x, status: "review", checks: { ...x.checks, [key]: value }, note: reason } : x) });
        log("employer.evidence-updated", e.name, `${key}: ${e.checks[key]}`, `${key}: ${value}`, reason, id); return true;
      },
      recordConsent(id, status, reason) {
        const c = cd.consents.find((x) => x.id === id);
        if (!can.regulatory || !c || reason.trim().length < 6 || c.status === status) return false;
        dispatch({ consents: cd.consents.map((x) => x.id === id ? { ...x, status, at: now() } : x) });
        log("consent.updated", c.name, c.status, status, reason, id); return true;
      },
      addConsent(name, purpose, channel, reason) {
        if (!can.regulatory || name.trim().length < 3 || purpose.trim().length < 6 || reason.trim().length < 6) return null;
        const record: ConsentRecord = { id: `WM-CNS-${String(nextNumber(cd.consents.map((c) => c.id), "WM-CNS-")).padStart(4, "0")}`,
          memberId: `WM-MBR-${String(cd.consents.length + 1).padStart(4, "0")}`, name: name.trim(), purpose: purpose.trim(), channel,
          status: "granted", at: now(), version: "DPA-1.3", ip: "41.90.64.90" };
        dispatch({ consents: [record, ...cd.consents] });
        log("consent.recorded", record.name, "no consent record", `granted / ${record.purpose}`, reason, record.id); return record;
      },
      reviewPolicy(id, status, reason) {
        const p = cd.policies.find((x) => x.id === id);
        if (!can.regulatory || !p || reason.trim().length < 8) return false;
        dispatch({ policies: cd.policies.map((x) => x.id === id ? { ...x, status, reviewedAt: now() } : x) });
        log("policy.reviewed", p.title, p.status, status, reason, id); return true;
      },
      setRetention(years, legalHold, holdReason, reason, cosigner) {
        if (!can.regulatory || years < 7 || years > 10 || !cosigner || cosigner === account.name || reason.trim().length < 8 || (legalHold && holdReason.trim().length < 6)) return false;
        dispatch({ retention: { ...cd.retention, years, legalHold, holdReason, updatedAt: now() } });
        log("retention.updated", "Document retention policy", `${cd.retention.years} years / hold ${cd.retention.legalHold}`, `${years} years / hold ${legalHold}`, `${reason}; ${holdReason}; 4-eyes: ${cosigner}`, "WM-POL-06"); return true;
      },
      recordReport(kind, count, digest, reason) {
        if (!can.export) return;
        const report = cd.reports.find((r) => r.kind === kind);
        dispatch({ reports: cd.reports.map((r) => r.kind === kind ? { ...r, lastRun: now(), records: count } : r) });
        log("report.exported", report?.name ?? kind, `${count} records`, `HMAC-SHA256 ${digest.slice(0, 16)} / SIMULATED key`, reason ?? "On-demand regulator evidence export", report?.id);
      },
      logAccess(entity, id) {
        if (!active) return;
        log("document.accessed", entity, "vault record", "read by assigned admin", "Role-scoped evidence access", id);
      },
    };
  }, [cd, can, account.name, act]);
  const value = useMemo(() => ({ cd, can, actions }), [cd, can, actions]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
function xStatus(s: CheckStatus) { return `watchlist: ${s}`; }
export function useCompliance() {
  const ctx = useContext(Context);
  if (!ctx) throw new Error("ComplianceProvider missing");
  return ctx;
}
export function useComplianceSearch(): ComplianceSearch { return useSearch({ from: "/admin/compliance" }); }
export function useComplianceNav() {
  const navigate = useNavigate();
  return useMemo(() => ({
    open: (search: ComplianceSearch) => void navigate({ to: "/admin/compliance", search: () => search }),
    replace: (search: ComplianceSearch) => void navigate({ to: "/admin/compliance", search: () => search, replace: true }),
    close: () => void navigate({ to: "/admin/compliance", search: () => ({}) }),
    tab: (tab: string) => void navigate({ to: "/admin/compliance", search: (p) => ({ ...p, tab }), replace: true }),
  }), [navigate]);
}
export function visibleTemplates(role: Role, templates: DocumentTemplate[]) {
  if (FULL.includes(role) || role === "verification") return templates;
  const kinds: Partial<Record<Role, DocumentTemplate["kind"][]>> = {
    jobs: ["employment", "local-cover"], finance: ["repayment"], recruitment: ["recruiter"], sos: ["addendum"],
  };
  return templates.filter((t) => kinds[role]?.includes(t.kind));
}
export const COMPLIANCE_SEED_AUDIT = COMPLIANCE_AUDIT;
