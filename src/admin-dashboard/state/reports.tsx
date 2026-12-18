/**
 * WORKMO · AD-14 state — Reports, Custom Builder Presets, Scheduled Jobs &
 * HMAC-sealed exports. Writes every run/export/schedule change into the
 * shared immutable admin audit trail (store.tsx).
 */
import { createContext, useContext, useEffect, useMemo, useReducer } from "react";
import type { ReactNode } from "react";
import { useNavigate, useSearch } from "@/admin-dashboard/router";
import type { ReportsSearch } from "@/admin-dashboard/lib/types";
import {
  INITIAL_JOBS, INITIAL_PRESETS, INITIAL_SCHEDULES, REPORT_DEFINITIONS,
} from "@/admin-dashboard/data/reports";
import type {
  Cadence, CustomPreset, ReportDefinition, ReportFormat, ReportJob, ScheduledReport,
} from "@/admin-dashboard/data/reports";
import { downloadEvidence, hmacManifest, toCsv } from "@/admin-dashboard/lib/compliance-utils";
import { useData, useRole } from "./store";

export interface ReportsDb {
  definitions: ReportDefinition[];
  schedules: ScheduledReport[];
  jobs: ReportJob[];
  presets: CustomPreset[];
  exportCount: number;
  lastChainCheck?: string;
}

const INITIAL: ReportsDb = {
  definitions: REPORT_DEFINITIONS,
  schedules: INITIAL_SCHEDULES,
  jobs: INITIAL_JOBS,
  presets: INITIAL_PRESETS,
  exportCount: 14,
  lastChainCheck: "2026-02-01T08:15:11+03:00",
};

function load(): ReportsDb {
  try {
    const saved = JSON.parse(localStorage.getItem("wm-reports-v1") ?? "null") as Partial<ReportsDb> | null;
    if (saved && Array.isArray(saved.definitions) && Array.isArray(saved.schedules) && Array.isArray(saved.jobs)) {
      return {
        ...INITIAL,
        ...saved,
        presets: Array.isArray(saved.presets) ? saved.presets : INITIAL_PRESETS,
      };
    }
  } catch { /* private mode */ }
  return INITIAL;
}

function reducer(state: ReportsDb, patch: Partial<ReportsDb>): ReportsDb {
  return { ...state, ...patch };
}

const now = () => new Date().toISOString();
const nextNum = (ids: string[], prefix: string) =>
  Math.max(0, ...ids.map((id) => Number(id.replace(prefix, ""))).filter(Number.isFinite)) + 1;

function nextRunFromCadence(cadence: Cadence, timeEat: string): string {
  const base = new Date("2026-02-18T09:42:00+03:00");
  const [hh, mm] = timeEat.split(":").map(Number);
  if (cadence === "daily") base.setDate(base.getDate() + 1);
  else if (cadence === "weekly") base.setDate(base.getDate() + 7);
  else base.setMonth(base.getMonth() + 1);
  base.setHours(Number.isFinite(hh) ? hh! : 8, Number.isFinite(mm) ? mm! : 0, 0, 0);
  return base.toISOString();
}

export interface ScheduleInput {
  id?: string;
  name: string;
  reportId: string;
  cadence: Cadence;
  timeEat: string;
  dayLabel: string;
  format: ReportFormat;
  recipients: string[];
  hmacSigned: boolean;
}

interface ReportsContextValue {
  rd: ReportsDb;
  perms: {
    financial: boolean;
    operational: boolean;
    compliance: boolean;
    payouts: boolean;
    builder: boolean;
    schedules: boolean;
    export: boolean;
    deleteSchedule: boolean;
    manageSchedule: boolean;
    auditView: boolean;
  };
  actions: {
    runReport: (reportId: string, reason?: string) => ReportJob | null;
    exportDataset: (opts: {
      id: string;
      name: string;
      format: ReportFormat;
      rows: Record<string, unknown>[];
      reason: string;
    }) => Promise<string | null>;
    savePreset: (input: Omit<CustomPreset, "id" | "createdAt" | "createdBy">) => CustomPreset | null;
    deletePreset: (id: string, reason: string) => boolean;
    saveSchedule: (input: ScheduleInput, reason: string) => ScheduledReport | null;
    toggleScheduleStatus: (id: string, status: "active" | "paused", reason: string) => boolean;
    runScheduleNow: (id: string, reason: string) => ReportJob | null;
    deleteSchedule: (id: string, reason: string, cosigner: string) => boolean;
    verifyAuditChain: (reason: string) => Promise<string | null>;
  };
}

const Context = createContext<ReportsContextValue | null>(null);

export function ReportsProvider({ children }: { children: ReactNode }) {
  const [rd, dispatch] = useReducer(reducer, INITIAL, load);
  const { role, active, account, has } = useRole();
  const { act } = useData();

  useEffect(() => {
    try { localStorage.setItem("wm-reports-v1", JSON.stringify(rd)); } catch { /* private mode */ }
  }, [rd]);

  const perms = useMemo(() => ({
    financial: active && (role === "super" || role === "finance" || role === "compliance"),
    operational: active,
    compliance: active && (role === "super" || role === "compliance" || role === "verification"),
    payouts: active && (role === "super" || role === "finance" || role === "recruitment"),
    builder: active && role !== "sos",
    schedules: active && (role === "super" || role === "finance" || role === "compliance" || role === "recruitment"),
    export: active && (role === "super" || role === "finance" || role === "compliance" || has("audit.export")),
    manageSchedule: active && (role === "super" || role === "finance" || role === "compliance"),
    deleteSchedule: active && role === "super",
    auditView: active && has("audit.view"),
  }), [role, active, has]);

  const actions = useMemo<ReportsContextValue["actions"]>(() => {
    const log = (action: string, entity: string, before: string, after: string, reason: string, entityId?: string) =>
      act.auditCompliance(action, entity, before, after, reason, entityId);

    return {
      runReport(reportId, reason) {
        const def = rd.definitions.find((d) => d.id === reportId);
        if (!active || !def) return null;
        const jobId = `WM-JOB-${nextNum(rd.jobs.map((j) => j.id), "WM-JOB-")}`;
        const started = now();
        const runningJob: ReportJob = {
          id: jobId,
          reportId: def.id,
          reportName: def.name,
          category: def.category,
          format: def.format,
          status: "running",
          requestedBy: account.name,
          startedAt: started,
          records: def.records,
          durationMs: 1400,
        };
        dispatch({ jobs: [runningJob, ...rd.jobs] });

        // Complete simulated generation job cleanly
        window.setTimeout(() => {
          const doneAt = now();
          const digest = `${Math.random().toString(16).slice(2, 10)}${Date.now().toString(16).slice(-8)}`;
          dispatch({
            jobs: [
              { ...runningJob, status: "completed", finishedAt: doneAt, digest },
              ...rd.jobs.filter((j) => j.id !== jobId),
            ],
            definitions: rd.definitions.map((d) =>
              d.id === def.id ? { ...d, lastRunAt: doneAt, lastDigest: digest } : d
            ),
          });
        }, 900);

        log("report.generated", def.name, def.lastRunAt ? "previous run" : "never run", `${jobId} · ${def.records} rows · ${def.format}`, reason ?? "On-demand report generation from AD-14", def.id);
        return runningJob;
      },

      async exportDataset({ id, name, format, rows, reason }) {
        if (!perms.export || reason.trim().length < 6) return null;
        const payload = JSON.stringify(rows);
        const digest = await hmacManifest(payload);
        const manifest = {
          algorithm: "HMAC-SHA256",
          keyId: "WM-DEMO-01",
          mode: "SIMULATED / CLIENT-SIDE",
          reportId: id,
          reportName: name,
          exportedBy: account.name,
          exportedAt: now(),
          records: rows.length,
          digest,
        };
        const content = format === "JSON"
          ? JSON.stringify({ manifest, records: rows }, null, 2)
          : [
            `# WORKMO HMAC-SHA256 SIMULATED key WM-DEMO-01`,
            `# report,${id},${name}`,
            `# digest,${digest}`,
            toCsv(rows.map((r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, typeof v === "object" && v !== null ? JSON.stringify(v) : v])))),
          ].join("\n");
        downloadEvidence(`workmo-${id.toLowerCase()}-${Date.now()}.${format.toLowerCase()}`, content, format === "JSON" ? "application/json" : "text/csv");

        dispatch({
          exportCount: rd.exportCount + 1,
          definitions: rd.definitions.map((d) => d.id === id ? { ...d, lastDigest: digest, lastRunAt: now() } : d),
        });
        log("report.exported", name, `${rows.length} rows`, `${format} · HMAC ${digest.slice(0, 12)}…`, reason, id);
        return digest;
      },

      savePreset(input) {
        if (!perms.builder || input.name.trim().length < 3) return null;
        const preset: CustomPreset = {
          ...input,
          id: `WM-PRE-${String(nextNum(rd.presets.map((p) => p.id), "WM-PRE-")).padStart(2, "0")}`,
          createdBy: account.name,
          createdAt: now(),
        };
        dispatch({ presets: [preset, ...rd.presets] });
        log("preset.saved", preset.name, "no preset", `${preset.dataset} · ${preset.dimensions.length} dims · ${preset.format}`, "Saved custom report builder preset", preset.id);
        return preset;
      },

      deletePreset(id, reason) {
        const p = rd.presets.find((x) => x.id === id);
        if (!perms.builder || !p || reason.trim().length < 6) return false;
        dispatch({ presets: rd.presets.filter((x) => x.id !== id) });
        log("preset.deleted", p.name, "saved preset", "removed", reason, id);
        return true;
      },

      saveSchedule(input, reason) {
        if (!perms.manageSchedule || reason.trim().length < 6) return null;
        const def = rd.definitions.find((d) => d.id === input.reportId);
        if (!def) return null;
        const existing = input.id ? rd.schedules.find((s) => s.id === input.id) : undefined;
        const schedule: ScheduledReport = {
          id: existing?.id ?? `WM-SCH-${String(nextNum(rd.schedules.map((s) => s.id), "WM-SCH-")).padStart(3, "0")}`,
          name: input.name.trim(),
          reportId: def.id,
          reportName: def.name,
          category: def.category,
          cadence: input.cadence,
          timeEat: input.timeEat,
          dayLabel: input.dayLabel,
          format: input.format,
          recipients: input.recipients,
          hmacSigned: input.hmacSigned,
          status: existing?.status ?? "active",
          nextRunAt: nextRunFromCadence(input.cadence, input.timeEat),
          lastRunAt: existing?.lastRunAt,
          lastStatus: existing?.lastStatus ?? "pending",
          owner: existing?.owner ?? account.name,
          createdAt: existing?.createdAt ?? now(),
        };
        dispatch({
          schedules: existing
            ? rd.schedules.map((s) => (s.id === existing.id ? schedule : s))
            : [schedule, ...rd.schedules],
        });
        log(existing ? "schedule.updated" : "schedule.created", schedule.name, existing ? `${existing.cadence} ${existing.timeEat}` : "no schedule", `${schedule.cadence} ${schedule.timeEat} EAT · ${schedule.format}`, reason, schedule.id);
        return schedule;
      },

      toggleScheduleStatus(id, status, reason) {
        const s = rd.schedules.find((x) => x.id === id);
        if (!perms.manageSchedule || !s || reason.trim().length < 6) return false;
        dispatch({
          schedules: rd.schedules.map((x) => (x.id === id ? { ...x, status } : x)),
        });
        log(status === "paused" ? "schedule.paused" : "schedule.resumed", s.name, s.status, status, reason, id);
        return true;
      },

      runScheduleNow(id, reason) {
        const s = rd.schedules.find((x) => x.id === id);
        if (!perms.manageSchedule || !s) return null;
        const job = this.runReport(s.reportId, `${reason} (manual trigger of ${s.id})`);
        dispatch({
          schedules: rd.schedules.map((x) =>
            x.id === id ? { ...x, lastRunAt: now(), lastStatus: "sent" } : x
          ),
        });
        return job;
      },

      deleteSchedule(id, reason, cosigner) {
        const s = rd.schedules.find((x) => x.id === id);
        if (!perms.deleteSchedule || !s || !cosigner || cosigner === account.name || reason.trim().length < 6) return false;
        dispatch({ schedules: rd.schedules.filter((x) => x.id !== id) });
        log("schedule.deleted", s.name, `${s.cadence} ${s.timeEat} EAT`, "deleted; audit retained", `${reason}; 4-eyes: ${cosigner}`, id);
        return true;
      },

      async verifyAuditChain(reason) {
        if (!active || reason.trim().length < 6) return null;
        const digest = await hmacManifest(`WORKMO_CHAIN_${now()}_${rd.exportCount}`);
        dispatch({ lastChainCheck: now() });
        log("audit.chain-verified", "Org-wide immutable ledger", "unverified window", `PASS · HMAC ${digest.slice(0, 12)}…`, reason, "WM-CHAIN");
        return digest;
      },
    };
  }, [rd, active, perms, account.name, act]);

  const value = useMemo(() => ({ rd, perms, actions }), [rd, perms, actions]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useReports() {
  const ctx = useContext(Context);
  if (!ctx) throw new Error("useReports outside ReportsProvider");
  return ctx;
}

export function useReportsSearch(): ReportsSearch {
  return useSearch({ from: "/admin/reports" });
}

export function useReportsNav() {
  const navigate = useNavigate();
  return useMemo(() => ({
    open: (search: ReportsSearch) => void navigate({ to: "/admin/reports", search: () => search }),
    replace: (search: ReportsSearch) => void navigate({ to: "/admin/reports", search: () => search, replace: true }),
    close: () => void navigate({ to: "/admin/reports", search: () => ({}) }),
    tab: (tab: string) => void navigate({ to: "/admin/reports", search: (p) => ({ ...p, tab }), replace: true }),
  }), [navigate]);
}
