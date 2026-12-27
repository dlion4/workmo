/**
 * WORKMO · PAGE AD-14 — Reports & Audit (/admin/reports)
 * Org-wide immutable audit trail, financial/operational/compliance/payout
 * reports, interactive custom report builder, and scheduled email deliveries.
 * RBAC: unauthorized sections and buttons are hidden, never disabled.
 */
import { useMemo, useState } from "react";
import { Link } from "@/admin-dashboard/router";
import type { ColumnDef } from "@tanstack/react-table";
import {
  Bar, BarChart, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";

import { ActionsMenu, Avatar, Empty, KpiCard, PAYOUT_STATUS, SectionCard, StatusBadge, useToast } from "@/admin-dashboard/components/ui";
import { FlashProvider, useFlash } from "@/admin-dashboard/components/FlashProvider";
import { usePageStyle } from "@/admin-dashboard/lib/hooks";
import { cssVar, fmtDate, fmtDateTime, kes, kesShort, relativeTime } from "@/admin-dashboard/lib/format";
import { CHANNEL_META } from "@/admin-dashboard/data/mock";
import type { AuditEntry, Payout } from "@/admin-dashboard/data/mock";
import {
  BUILDER_DATASETS, MONTHLY_FINANCE_SERIES, PLACEMENTS_BY_REGION, PLACEMENTS_BY_SECTOR, moduleOfAction,
} from "@/admin-dashboard/data/reports";
import type { ReportDefinition, ReportFormat, ScheduledReport } from "@/admin-dashboard/data/reports";
import { ReportsProvider, useReports, useReportsNav } from "@/admin-dashboard/state/reports";
import { useData, useRole } from "@/admin-dashboard/state/store";
import { MODULE_META, ReportTable } from "./reports-shared";
import ReportsOverlays from "./reports-overlays";
import css from "@/admin-dashboard/styles/pages/admin-reports.css-text";

export default function AdminReports() {
  usePageStyle("admin-reports", css);
  return (
    <ReportsProvider>
      <FlashProvider>
        <div className="page-admin-reports">
          <PageHead />
          <ActiveJobsBanner />
          <KpiRow />
          <div className="wm-rpt-stack">
            <AuditTrailSection />
            <FinancialReportsSection />
            <OperationalReportsSection />
            <ComplianceReportsSection />
            <PayoutReportsSection />
            <CustomBuilderSection />
            <ScheduledReportsSection />
          </div>
          <footer className="wm-rpt-footer">
            <span>
              <i className="bi bi-shield-lock me-1" /> Immutable org-wide audit trail · HMAC-SHA256 manifests (demo key) · Kenya DPA 2019 (7-year retention)
            </span>
            <span className="wm-code">AD-14 · Reports &amp; Audit · EAT (UTC+3)</span>
          </footer>
          <ReportsOverlays />
        </div>
      </FlashProvider>
    </ReportsProvider>
  );
}

/* ================= Header ================= */

function PageHead() {
  const { rd, perms } = useReports();
  const nav = useReportsNav();
  const running = rd.jobs.filter((j) => j.status === "running").length;

  return (
    <header className="wm-rpt-head wm-reveal">
      <div>
        <nav className="wm-rpt-crumb" aria-label="Breadcrumb">
          <Link to="/admin">Admin</Link>
          <i className="bi bi-chevron-right" />
          <span>Reports &amp; Audit</span>
        </nav>
        <div className="wm-rpt-title-row">
          <h1>Reports &amp; audit</h1>
          <span className="wm-rpt-live">
            <span className="wm-dot wm-dot--green" /> Chain intact
            <span className="wm-sim">SIMULATED HMAC</span>
          </span>
        </div>
        <p>Immutable org-wide audit ledger, financial &amp; operational packs, custom builder, and automated schedules.</p>
      </div>
      <div className="wm-rpt-head-actions">
        <button className="btn wm-btn-ghost btn-sm" onClick={() => nav.open({ dialog: "jobs" })}>
          <i className={`bi ${running ? "bi-arrow-repeat wm-spin" : "bi-cpu"} me-1`} />
          Jobs {running > 0 ? `(${running})` : `(${rd.jobs.length})`}
        </button>
        {perms.auditView && (
          <button className="btn wm-btn-ghost btn-sm" onClick={() => nav.open({ confirm: "verify-chain:audit" })}>
            <i className="bi bi-shield-check me-1" /> Verify chain
          </button>
        )}
        {perms.manageSchedule && (
          <button className="btn wm-btn-ghost btn-sm" onClick={() => nav.open({ dialog: "schedule" })}>
            <i className="bi bi-calendar-plus me-1" /> New schedule
          </button>
        )}
        {perms.export && (
          <button className="btn wm-btn-primary btn-sm" onClick={() => nav.open({ dialog: "export", subject: "audit" })}>
            <i className="bi bi-file-earmark-lock me-1" /> HMAC export
          </button>
        )}
      </div>
    </header>
  );
}

function ActiveJobsBanner() {
  const { rd } = useReports();
  const nav = useReportsNav();
  const running = rd.jobs.filter((j) => j.status === "running");
  if (!running.length) return null;

  return (
    <div className="wm-rpt-jobbar wm-reveal" role="status">
      <i className="bi bi-arrow-repeat wm-spin" />
      <span>
        Running <strong>{running.length}</strong> report job{running.length > 1 ? "s" : ""}:{" "}
        {running.map((j) => j.reportName).join(", ")}
      </span>
      <button className="wm-rpt-link ms-auto" onClick={() => nav.open({ dialog: "jobs" })}>
        View queue <i className="bi bi-arrow-right" />
      </button>
    </div>
  );
}

/* ================= S1 · KPI Row ================= */

function KpiRow() {
  const { db } = useData();
  const { rd, perms } = useReports();
  const { role } = useRole();

  const complianceCount = rd.definitions.filter((d) => d.category === "compliance").length;
  const completedJobs = rd.jobs.filter((j) => j.status === "completed").length + rd.definitions.filter((d) => d.lastRunAt).length;
  const activeSchedules = rd.schedules.filter((s) => s.status === "active").length;

  const visibleAudit = role === "super"
    ? db.audit.length
    : db.audit.filter((a) => {
      const m = moduleOfAction(a.action);
      if (role === "finance") return m === "finance" || m === "reports";
      if (role === "jobs") return m === "recruiters" || m === "reports";
      if (role === "compliance") return m === "compliance" || m === "teams" || m === "reports";
      return m === "reports";
    }).length;

  const cards = [
    {
      label: "Audit entries",
      value: visibleAudit,
      icon: "bi-journal-lock",
      tone: "navy" as const,
      delta: { dir: "up" as const, text: "immutable · 7y" },
      note: rd.lastChainCheck ? `Verified ${fmtDate(rd.lastChainCheck)}` : "DPA 2019",
    },
    {
      label: "Reports generated",
      value: completedJobs,
      icon: "bi-file-earmark-bar-graph",
      tone: "blue" as const,
      delta: { dir: "up" as const, text: `${rd.definitions.length} templates` },
      note: "Feb 2026 pace",
    },
    {
      label: "HMAC exports sealed",
      value: rd.exportCount,
      icon: "bi-patch-check",
      tone: "gold" as const,
      delta: { dir: "flat" as const, text: "SHA-256 demo" },
      note: "CSV + JSON manifests",
    },
    {
      label: perms.compliance ? "Compliance packs" : "Active schedules",
      value: perms.compliance ? complianceCount : activeSchedules,
      icon: perms.compliance ? "bi-shield-check" : "bi-calendar2-check",
      tone: "green" as const,
      delta: { dir: "up" as const, text: `${activeSchedules} scheduled` },
      note: perms.compliance ? "ODPC / NEA ready" : "EAT automated runs",
    },
  ];

  return (
    <section className="row row-cols-2 row-cols-xl-4 g-3 wm-rpt-kpis wm-reveal" aria-label="Reports and audit indicators">
      {cards.map((c) => (
        <div className="col" key={c.label}>
          <KpiCard {...c} />
        </div>
      ))}
    </section>
  );
}

/* ================= S2 · Org-Wide Audit Trail ================= */

function AuditTrailSection() {
  const { db } = useData();
  const { perms } = useReports();
  const { role } = useRole();
  const nav = useReportsNav();
  const [q, setQ] = useState("");
  const [mod, setMod] = useState("all");
  const [risk, setRisk] = useState("all");
  const [windowDays, setWindowDays] = useState("all");

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    const anchor = new Date("2026-02-18T23:59:59+03:00").getTime();
    const cutoff = windowDays === "all" ? 0 : anchor - Number(windowDays) * 86400000;

    return db.audit
      .filter((a) => {
        const m = moduleOfAction(a.action);
        if (role === "finance" && !["finance", "reports", "recruiters"].includes(m)) return false;
        if (role === "jobs" && !["recruiters", "reports"].includes(m)) return false;
        if (role === "sos" && !["reports", "comms", "compliance"].includes(m)) return false;
        if (mod !== "all" && m !== mod) return false;
        if (risk === "high" && !/clawback|removed|matrix|threshold|suspended|frozen|rejected|deleted|4-eyes/i.test(`${a.action} ${a.reason ?? ""}`)) return false;
        if (risk === "failed" && !/failed|declined|rejected|suspended/i.test(a.action)) return false;
        if (cutoff && new Date(a.at).getTime() < cutoff) return false;
        if (s && !`${a.id} ${a.actor} ${a.role} ${a.action} ${a.entity} ${a.reason ?? ""} ${a.ip}`.toLowerCase().includes(s)) return false;
        return true;
      })
      .sort((a, b) => b.at.localeCompare(a.at));
  }, [db.audit, q, mod, risk, windowDays, role]);

  const columns = useMemo<ColumnDef<AuditEntry>[]>(
    () => [
      {
        id: "at",
        accessorKey: "at",
        header: "Time (EAT)",
        cell: ({ row }) => (
          <div>
            <div className="wm-num fw-semibold" style={{ fontSize: "0.78rem" }}>{fmtDateTime(row.original.at)}</div>
            <div className="wm-muted">{relativeTime(row.original.at)}</div>
          </div>
        ),
      },
      {
        id: "actor",
        accessorKey: "actor",
        header: "Actor",
        cell: ({ row }) => (
          <div className="d-flex align-items-center gap-2">
            <Avatar name={row.original.actor} size="sm" />
            <div>
              <div className="fw-semibold" style={{ fontSize: "0.8rem" }}>{row.original.actor}</div>
              <div className="wm-muted">{row.original.role}</div>
            </div>
          </div>
        ),
      },
      {
        id: "action",
        accessorKey: "action",
        header: "Action & Module",
        cell: ({ row }) => {
          const m = moduleOfAction(row.original.action);
          const meta = MODULE_META[m] ?? MODULE_META.system!;
          return (
            <div className="d-flex flex-column align-items-start gap-1">
              <code className="wm-rpt-action-code">{row.original.action}</code>
              <span className={`wm-badge ${meta.cls}`}>{meta.label}</span>
            </div>
          );
        },
      },
      {
        id: "entity",
        accessorKey: "entity",
        header: "Entity",
        cell: ({ row }) => (
          <div>
            <div className="fw-semibold" style={{ fontSize: "0.8rem" }}>{row.original.entity}</div>
            {row.original.entityId && <div className="wm-code">{row.original.entityId}</div>}
          </div>
        ),
      },
      {
        id: "diff",
        header: "Before / After",
        enableSorting: false,
        cell: ({ row }) => (
          <div className="wm-rpt-diff-inline">
            {row.original.before && <span className="wm-rpt-chip-before">{row.original.before}</span>}
            {row.original.before && row.original.after && <i className="bi bi-arrow-right wm-muted" />}
            {row.original.after && <span className="wm-rpt-chip-after">{row.original.after}</span>}
          </div>
        ),
      },
      {
        id: "ip",
        header: "IP / UA",
        enableSorting: false,
        cell: ({ row }) => (
          <div>
            <div className="wm-code">{row.original.ip}</div>
            <div className="wm-muted">{row.original.ua}</div>
          </div>
        ),
      },
    ],
    []
  );

  if (!perms.auditView) return null;

  return (
    <SectionCard
      id="wm-audit-trail"
      icon="bi-journal-lock"
      title="Org-wide audit trail"
      sub="Immutable append-only log across finance, recruiters, RBAC, compliance, comms, and reports."
      actions={
        <div className="wm-rpt-filters">
          <label className="wm-rpt-search">
            <i className="bi bi-search" />
            <input
              className="form-control form-control-sm"
              placeholder="Search actor, action, entity, IP…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              aria-label="Search audit trail"
            />
          </label>
          <select className="form-select form-select-sm" value={mod} onChange={(e) => setMod(e.target.value)} aria-label="Filter by module">
            <option value="all">All modules</option>
            <option value="finance">Finance</option>
            <option value="recruiters">Recruiters</option>
            <option value="teams">Teams &amp; RBAC</option>
            <option value="compliance">Compliance</option>
            <option value="comms">Comms</option>
            <option value="reports">Reports</option>
          </select>
          <select className="form-select form-select-sm" value={risk} onChange={(e) => setRisk(e.target.value)} aria-label="Filter by risk">
            <option value="all">All events</option>
            <option value="high">High-risk / 4-eyes</option>
            <option value="failed">Failed / rejected</option>
          </select>
          <select className="form-select form-select-sm" value={windowDays} onChange={(e) => setWindowDays(e.target.value)} aria-label="Date window">
            <option value="all">All time</option>
            <option value="7">Last 7d</option>
            <option value="30">Last 30d</option>
            <option value="90">Last 90d</option>
          </select>
          {perms.export && (
            <button className="btn wm-btn-primary btn-sm" onClick={() => nav.open({ dialog: "export", subject: "audit" })}>
              <i className="bi bi-download me-1" /> Export
            </button>
          )}
        </div>
      }
      bodyClass="p-0"
    >
      <ReportTable
        data={filtered}
        columns={columns}
        onRow={(a) => nav.open({ audit: a.id })}
        label="Immutable org-wide audit trail"
        pageSize={8}
        mobile={(a) => {
          const m = moduleOfAction(a.action);
          const meta = MODULE_META[m] ?? MODULE_META.system!;
          return (
            <button className="wm-rpt-m-card" onClick={() => nav.open({ audit: a.id })}>
              <div className="d-flex align-items-center justify-content-between gap-2 w-100">
                <code className="wm-rpt-action-code">{a.action}</code>
                <span className={`wm-badge ${meta.cls}`}>{meta.label}</span>
              </div>
              <strong className="mt-1 d-block">{a.entity}</strong>
              <small className="wm-muted d-block">{a.actor} ({a.role}) · {fmtDateTime(a.at)} EAT</small>
              {a.reason && <small className="wm-muted d-block mt-1">{a.reason}</small>}
            </button>
          );
        }}
      />
    </SectionCard>
  );
}

/* ================= S3 · Financial Reports + Org Curve ================= */

function FinancialReportsSection() {
  const { rd, perms } = useReports();
  const [seriesMode, setSeriesMode] = useState<"all" | "credit" | "payouts">("all");
  if (!perms.financial) return null;

  const list = rd.definitions.filter((d) => d.category === "financial");

  return (
    <SectionCard
      id="wm-financial-reports"
      icon="bi-cash-stack"
      title="Financial reports"
      sub="Portfolio, disbursements, repayments, NPL aging, treasury float, commissions, and SOS emergency pool."
      actions={
        <div className="wm-rpt-pills" role="tablist" aria-label="Financial chart series">
          {(["all", "credit", "payouts"] as const).map((m) => (
            <button
              key={m}
              role="tab"
              aria-selected={seriesMode === m}
              className={seriesMode === m ? "is-active" : ""}
              onClick={() => setSeriesMode(m)}
            >
              {m === "all" ? "All flows" : m === "credit" ? "Loans vs repaid" : "Advances & comm."}
            </button>
          ))}
        </div>
      }
    >
      <div className="wm-rpt-chart-box mb-3">
        <div className="wm-rpt-chart-head">
          <strong>Org money flow · Sep 2025 – Feb 2026 (KES)</strong>
          <div className="d-flex gap-3 flex-wrap">
            {(seriesMode === "all" || seriesMode === "credit") && (
              <>
                <span className="wm-rpt-legend"><span className="wm-rpt-swatch wm-rpt-swatch--blue" /> Disbursements</span>
                <span className="wm-rpt-legend"><span className="wm-rpt-swatch wm-rpt-swatch--green" /> Repayments</span>
              </>
            )}
            {(seriesMode === "all" || seriesMode === "payouts") && (
              <>
                <span className="wm-rpt-legend"><span className="wm-rpt-swatch wm-rpt-swatch--gold" /> Advances</span>
                <span className="wm-rpt-legend"><span className="wm-rpt-swatch wm-rpt-swatch--purple" /> Commissions</span>
              </>
            )}
          </div>
        </div>
        <div style={{ height: 225 }}>
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={MONTHLY_FINANCE_SERIES} margin={{ top: 8, right: 8, left: -6, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={cssVar("--border-subtle")} vertical={false} />
              <XAxis dataKey="month" tick={{ fontSize: 11, fill: cssVar("--text-2") }} axisLine={false} tickLine={false} />
              <YAxis tickFormatter={(v: number) => kesShort(v)} tick={{ fontSize: 11, fill: cssVar("--text-2") }} axisLine={false} tickLine={false} />
              <Tooltip
                formatter={(v) => kes(Number(v))}
                contentStyle={{
                  background: cssVar("--surface-1"),
                  border: `1px solid ${cssVar("--border-subtle")}`,
                  borderRadius: 10,
                  fontSize: "0.78rem",
                }}
              />
              {(seriesMode === "all" || seriesMode === "credit") && (
                <Bar dataKey="disbursements" name="Disbursements" fill={cssVar("--brand-primary")} radius={[4, 4, 0, 0]} barSize={20} />
              )}
              {(seriesMode === "all" || seriesMode === "credit") && (
                <Line type="monotone" dataKey="repayments" name="Repayments" stroke={cssVar("--brand-secondary")} strokeWidth={2.5} dot={{ r: 3 }} />
              )}
              {(seriesMode === "all" || seriesMode === "payouts") && (
                <Bar dataKey="advances" name="Advances" fill={cssVar("--brand-accent")} fillOpacity={0.75} radius={[4, 4, 0, 0]} barSize={14} />
              )}
              {(seriesMode === "all" || seriesMode === "payouts") && (
                <Line type="monotone" dataKey="commissions" name="Commissions" stroke={cssVar("--brand-purple")} strokeWidth={2} dot={{ r: 3 }} />
              )}
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="row g-3">
        {list.map((def) => (
          <div key={def.id} className="col-12 col-md-6 col-xl-4">
            <ReportCard def={def} />
          </div>
        ))}
      </div>
    </SectionCard>
  );
}

/* ================= S4 · Operational Reports ================= */

function OperationalReportsSection() {
  const { rd } = useReports();
  const { role } = useRole();
  const [groupBy, setGroupBy] = useState<"region" | "sector">("region");

  const list = rd.definitions.filter((d) => {
    if (d.category !== "operational") return false;
    if (role === "super" || role === "compliance" || role === "finance") return true;
    return d.allowedRoles.includes(role);
  });

  if (!list.length) return null;
  const chartData = groupBy === "region" ? PLACEMENTS_BY_REGION : PLACEMENTS_BY_SECTOR;

  return (
    <SectionCard
      id="wm-operational-reports"
      icon="bi-speedometer2"
      title="Operational reports"
      sub="Placements by region/sector, verification turnaround SLA, recruiter performance, and SOS response times."
      actions={
        <div className="wm-rpt-pills" role="tablist" aria-label="Placements chart breakdown">
          <button role="tab" aria-selected={groupBy === "region"} className={groupBy === "region" ? "is-active" : ""} onClick={() => setGroupBy("region")}>By region</button>
          <button role="tab" aria-selected={groupBy === "sector"} className={groupBy === "sector" ? "is-active" : ""} onClick={() => setGroupBy("sector")}>By sector</button>
        </div>
      }
    >
      <div className="wm-rpt-chart-box mb-3">
        <div className="wm-rpt-chart-head">
          <strong>Placements vs target · {groupBy === "region" ? "By destination region" : "By sector"}</strong>
          <div className="d-flex gap-3">
            <span className="wm-rpt-legend"><span className="wm-rpt-swatch wm-rpt-swatch--blue" /> Placed</span>
            <span className="wm-rpt-legend"><span className="wm-rpt-swatch wm-rpt-swatch--gold" /> Target</span>
          </div>
        </div>
        <div style={{ height: 210 }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 6, right: 8, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={cssVar("--border-subtle")} vertical={false} />
              <XAxis dataKey="region" tick={{ fontSize: 10.5, fill: cssVar("--text-2") }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: cssVar("--text-2") }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ background: cssVar("--surface-1"), border: `1px solid ${cssVar("--border-subtle")}`, borderRadius: 10, fontSize: "0.78rem" }} />
              <Bar dataKey="placed" name="Placed" fill={cssVar("--brand-primary")} radius={[4, 4, 0, 0]} barSize={24} />
              <Bar dataKey="target" name="Target" fill={cssVar("--brand-accent")} fillOpacity={0.45} radius={[4, 4, 0, 0]} barSize={24} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="row g-3">
        {list.map((def) => (
          <div key={def.id} className="col-12 col-md-6">
            <ReportCard def={def} />
          </div>
        ))}
      </div>
    </SectionCard>
  );
}

/* ================= S5 · Compliance / Regulator Reports ================= */

function ComplianceReportsSection() {
  const { rd, perms } = useReports();
  const { role } = useRole();
  if (!perms.compliance) return null;

  const list = rd.definitions.filter((d) =>
    d.category === "compliance" && (role === "super" || role === "compliance" || d.allowedRoles.includes(role))
  );

  return (
    <SectionCard
      id="wm-compliance-reports"
      icon="bi-shield-check"
      title="Compliance & regulator reports"
      sub="KYC verification register, simulated AML watchlist screening, data access audit, and DPA 2019 consent logs."
      actions={<span className="wm-badge wm-badge--green"><i className="bi bi-patch-check-fill" /> ODPC / NEA Ready</span>}
    >
      <div className="row g-3">
        {list.map((def) => (
          <div key={def.id} className="col-12 col-md-6">
            <ReportCard def={def} />
          </div>
        ))}
      </div>
    </SectionCard>
  );
}

/* ================= Shared Report Card ================= */

function ReportCard({ def }: { def: ReportDefinition }) {
  const { perms, actions, rd } = useReports();
  const nav = useReportsNav();
  const toast = useToast();
  const { flash, emit } = useFlash();
  const isRunning = rd.jobs.some((j) => j.reportId === def.id && j.status === "running");

  const run = () => {
    const job = actions.runReport(def.id, `Manual generation (${def.id})`);
    if (job) {
      emit(def.id, "wm-flash-posted");
      toast.push({
        tone: "info",
        title: `Generating ${def.name}`,
        msg: `Job ${job.id} running · simulated completion in ~1s.`,
      });
    }
  };

  return (
    <article className={`wm-rpt-card ${flash[def.id] ?? ""}`}>
      <div className="wm-rpt-card-top">
        <span className={`wm-rpt-icon wm-rpt-icon--${def.tone}`}><i className={`bi ${def.icon}`} /></span>
        <div className="d-flex align-items-center gap-1 flex-wrap ms-auto">
          {def.badge && <span className="wm-sim">{def.badge}</span>}
          <span className="wm-badge wm-badge--slate">{def.format}</span>
        </div>
      </div>
      <div className="mt-2">
        <h3 className="wm-rpt-card-title">{def.name}</h3>
        <p className="wm-rpt-card-desc">{def.description}</p>
      </div>
      <div className="wm-rpt-card-metric">
        <span>{def.keyMetricLabel}</span>
        <strong className="wm-num">{def.keyMetricValue}</strong>
      </div>
      <div className="wm-rpt-card-foot">
        <small className="wm-muted">
          {def.lastRunAt ? `Run ${relativeTime(def.lastRunAt)}` : "Never run"} · {def.records.toLocaleString("en-KE")} rows
        </small>
        <div className="d-flex align-items-center gap-1">
          <button className="btn wm-btn-ghost btn-sm wm-rpt-btn-xs" onClick={() => nav.open({ report: def.id })}>
            Preview
          </button>
          <button className="btn wm-btn-ghost btn-sm wm-rpt-btn-xs" onClick={run} aria-label={`Run ${def.name}`}>
            <i className={`bi ${isRunning ? "bi-arrow-repeat wm-spin" : "bi-play-fill"}`} />
          </button>
          {perms.export && (
            <button
              className="btn wm-btn-primary btn-sm wm-rpt-btn-xs"
              onClick={() => nav.open({ dialog: "export", subject: def.id })}
              aria-label={`Export ${def.name}`}
            >
              <i className="bi bi-download" />
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

/* ================= S6 · Recruiter Payout Reports (per cycle) ================= */

function PayoutReportsSection() {
  const { db } = useData();
  const { perms } = useReports();
  const nav = useReportsNav();
  if (!perms.payouts) return null;

  const totalSettled = db.payouts.filter((p) => p.status === "settled").reduce((s, p) => s + p.totalKes, 0);
  const totalProcessing = db.payouts.filter((p) => p.status === "processing").reduce((s, p) => s + p.totalKes, 0);
  const totalFailed = db.payouts.filter((p) => p.status === "failed").reduce((s, p) => s + p.totalKes, 0);

  const columns: ColumnDef<Payout>[] = [
    {
      id: "id",
      accessorKey: "id",
      header: "Payout Cycle",
      cell: ({ row }) => (
        <div>
          <div className="fw-semibold wm-code">{row.original.id}</div>
          <div className="wm-muted">{fmtDateTime(row.original.date)} EAT</div>
        </div>
      ),
    },
    {
      id: "channel",
      accessorKey: "channel",
      header: "Rail",
      cell: ({ row }) => (
        <span className="d-inline-flex align-items-center gap-2">
          <i className={`bi ${CHANNEL_META[row.original.channel].icon}`} />
          {CHANNEL_META[row.original.channel].label.split("·")[0]}
        </span>
      ),
    },
    {
      id: "recruiters",
      accessorKey: "recruiters",
      header: "Recruiters / Items",
      cell: ({ row }) => <span className="wm-num">{row.original.recruiters} recruiters · {row.original.items} items</span>,
    },
    {
      id: "totalKes",
      accessorKey: "totalKes",
      header: "Total",
      cell: ({ row }) => <span className="wm-num fw-semibold">{kes(row.original.totalKes)}</span>,
    },
    {
      id: "ref",
      accessorKey: "ref",
      header: "Settlement Ref",
      cell: ({ row }) => <span className="wm-code">{row.original.ref}</span>,
    },
    {
      id: "status",
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => <StatusBadge meta={PAYOUT_STATUS[row.original.status]} />,
    },
    {
      id: "actions",
      header: "",
      enableSorting: false,
      cell: ({ row }) => (
        <ActionsMenu
          label={`Cycle actions for ${row.original.id}`}
          items={[
            { icon: "bi-eye", label: "View breakdown", onClick: () => nav.open({ cycle: row.original.id }) },
            { icon: "bi-download", label: "Export statement (HMAC)", show: perms.export, onClick: () => nav.open({ dialog: "export", subject: `cycle:${row.original.id}` }) },
          ]}
        />
      ),
    },
  ];

  return (
    <SectionCard
      id="wm-payout-reports"
      icon="bi-coin"
      title="Recruiter payout reports"
      sub="Per-cycle statements reconciled with M-Pesa B2C, Equity/KCB EFT and recruiter wallets (R-4)."
      actions={
        <div className="d-flex gap-2 flex-wrap">
          <span className="wm-badge wm-badge--green">Settled {kes(totalSettled)}</span>
          <span className="wm-badge wm-badge--blue">In-flight {kes(totalProcessing)}</span>
          {totalFailed > 0 && <span className="wm-badge wm-badge--red">Held {kes(totalFailed)}</span>}
        </div>
      }
      bodyClass="p-0"
    >
      <ReportTable
        data={db.payouts}
        columns={columns}
        onRow={(p) => nav.open({ cycle: p.id })}
        label="Recruiter payout cycle reports"
        pageSize={8}
        mobile={(p) => (
          <button className="wm-rpt-m-card" onClick={() => nav.open({ cycle: p.id })}>
            <div className="d-flex align-items-center justify-content-between gap-2 w-100">
              <strong className="wm-code">{p.id}</strong>
              <StatusBadge meta={PAYOUT_STATUS[p.status]} />
            </div>
            <div className="d-flex justify-content-between mt-1 w-100">
              <span className="wm-muted">{fmtDate(p.date)} · {CHANNEL_META[p.channel].label.split("·")[0]}</span>
              <strong className="wm-num">{kes(p.totalKes)}</strong>
            </div>
          </button>
        )}
      />
    </SectionCard>
  );
}

/* ================= S7 · Custom Report Builder ================= */

function CustomBuilderSection() {
  const { rd, perms, actions } = useReports();
  const { db } = useData();
  const nav = useReportsNav();
  const toast = useToast();

  const [datasetId, setDatasetId] = useState<string>("financial");
  const [dims, setDims] = useState<string[]>(["Region", "Contract Type", "Month"]);
  const [metrics, setMetrics] = useState<string[]>(["Count", "Total KES"]);
  const [range, setRange] = useState<"7" | "30" | "90" | "all">("90");
  const [format, setFormat] = useState<ReportFormat>("CSV");
  const [presetName, setPresetName] = useState("");

  const dataset = BUILDER_DATASETS.find((d) => d.id === datasetId) ?? BUILDER_DATASETS[0]!;

  const handleDatasetChange = (id: string) => {
    setDatasetId(id);
    const next = BUILDER_DATASETS.find((d) => d.id === id) ?? BUILDER_DATASETS[0]!;
    setDims(next.dimensions.slice(0, 2) as unknown as string[]);
    setMetrics(next.metrics.slice(0, 2) as unknown as string[]);
  };

  const toggleItem = (list: string[], setter: (v: string[]) => void, item: string) => {
    setter(list.includes(item) ? list.filter((x) => x !== item) : [...list, item]);
  };

  const previewRows = useMemo(() => {
    if (datasetId === "audit") {
      return db.audit.slice(0, 5).map((a) => ({
        Actor: a.actor,
        Role: a.role,
        Module: moduleOfAction(a.action),
        Action: a.action,
        Date: fmtDate(a.at),
        Count: 1,
        "Risk Flag Count": /clawback|removed|matrix|suspended|frozen/i.test(a.action) ? 1 : 0,
      }));
    }
    if (datasetId === "payouts") {
      return db.payouts.slice(0, 5).map((p) => ({
        Channel: p.channel.toUpperCase(),
        Status: p.status,
        Recruiter: `${p.recruiters} recruiters`,
        Cycle: p.id,
        Count: 1,
        "Total KES": p.totalKes,
        Items: p.items,
      }));
    }
    if (datasetId === "operational") {
      return PLACEMENTS_BY_REGION.slice(0, 5).map((r, i) => ({
        Region: r.region,
        County: ["Nairobi", "Kisumu", "Mombasa", "Nakuru", "Eldoret"][i] ?? "Nairobi",
        Sector: PLACEMENTS_BY_SECTOR[i]?.region ?? "Hospitality",
        Recruiter: ["Oscar Kipkania", "Faith Chebet", "Rehema Milimo", "Amani Wanjiku", "Collins Kiprop"][i] ?? "Oscar Kipkania",
        Status: "Placed",
        Count: r.placed,
        "Solid %": `${Math.round((r.placed / r.target) * 100)}%`,
        "Avg SLA hrs": r.slaHrs,
      }));
    }
    if (datasetId === "compliance") {
      return [
        { County: "Kisumu", Risk: "Medium", Decision: "Verified", Purpose: "Placement verification", Channel: "WhatsApp", Count: 18, "Verified %": "96%", "Gap Count": 0 },
        { County: "Nairobi", Risk: "Low", Decision: "Verified", Purpose: "Doc sharing", Channel: "Web form", Count: 44, "Verified %": "98%", "Gap Count": 0 },
        { County: "Mombasa", Risk: "High", Decision: "Review", Purpose: "Employer vetting", Channel: "SMS OTP", Count: 9, "Verified %": "89%", "Gap Count": 1 },
        { County: "Uasin Gishu", Risk: "Low", Decision: "Verified", Purpose: "Local cover", Channel: "WhatsApp", Count: 22, "Verified %": "100%", "Gap Count": 0 },
      ];
    }
    return MONTHLY_FINANCE_SERIES.slice(-5).map((m) => ({
      Region: "All Kenya + Abroad",
      "Contract Type": "Mixed (Total/Half/Local)",
      Model: "Fixed / PAYG / Lump",
      Status: "Active",
      Month: m.month,
      Count: Math.round(m.disbursements / 145000),
      "Total KES": m.disbursements,
      "Avg KES": 145000,
      "Repaid %": `${Math.round((m.repayments / m.disbursements) * 100)}%`,
    }));
  }, [datasetId, db.audit, db.payouts]);

  const activeColumns = [...dims, ...metrics];

  const handleSavePreset = () => {
    if (presetName.trim().length < 3) {
      toast.push({ tone: "warning", title: "Enter a preset name (min 3 characters)" });
      return;
    }
    const created = actions.savePreset({
      name: presetName.trim(),
      dataset: datasetId as "audit" | "financial" | "operational" | "compliance" | "payouts",
      dimensions: dims.length ? dims : [dataset.dimensions[0]],
      metrics: metrics.length ? metrics : [dataset.metrics[0]],
      range,
      format,
    });
    if (created) {
      setPresetName("");
      toast.push({ tone: "success", title: "Preset saved", msg: `${created.name} · stored in local workspace.` });
    }
  };

  const handleExport = () => {
    if (!perms.export) {
      toast.push({ tone: "warning", title: "Export permission required" });
      return;
    }
    void actions.exportDataset({
      id: `WM-CUSTOM-${datasetId.toUpperCase()}`,
      name: presetName.trim() || `Custom ${dataset.label}`,
      format,
      rows: previewRows.map((r) =>
        Object.fromEntries(activeColumns.map((col) => [col, (r as Record<string, unknown>)[col] ?? "—"]))
      ),
      reason: `Custom report builder export (${dataset.label}, ${range}d)`,
    }).then((digest) => {
      if (digest) {
        toast.push({ tone: "success", title: "Custom report exported", msg: `${format} · HMAC ${digest.slice(0, 12)}…` });
      }
    });
  };

  if (!perms.builder) return null;

  return (
    <SectionCard
      id="wm-custom-builder"
      icon="bi-sliders"
      title="Custom report builder"
      sub="Pick dimensions, metrics, and date windows — preview live rows before saving or HMAC-exporting."
      actions={<span className="wm-badge wm-badge--purple">{rd.presets.length} saved presets</span>}
    >
      <div className="row g-3">
        <div className="col-12 col-xl-5">
          <div className="wm-rpt-builder-panel">
            <div className="row g-2 mb-3">
              <div className="col-12">
                <label className="wm-rpt-label" htmlFor="wm-bld-ds">Dataset</label>
                <select id="wm-bld-ds" className="form-select form-select-sm" value={datasetId} onChange={(e) => handleDatasetChange(e.target.value)}>
                  {BUILDER_DATASETS.map((d) => <option key={d.id} value={d.id}>{d.label}</option>)}
                </select>
              </div>
              <div className="col-6">
                <label className="wm-rpt-label" htmlFor="wm-bld-range">Date window</label>
                <select id="wm-bld-range" className="form-select form-select-sm" value={range} onChange={(e) => setRange(e.target.value as "7" | "30" | "90" | "all")}>
                  <option value="7">Last 7 days</option>
                  <option value="30">Last 30 days</option>
                  <option value="90">Last 90 days</option>
                  <option value="all">All records</option>
                </select>
              </div>
              <div className="col-6">
                <label className="wm-rpt-label" htmlFor="wm-bld-fmt">Format</label>
                <select id="wm-bld-fmt" className="form-select form-select-sm" value={format} onChange={(e) => setFormat(e.target.value as ReportFormat)}>
                  <option value="CSV">CSV</option>
                  <option value="JSON">JSON</option>
                </select>
              </div>
            </div>

            <div className="mb-3">
              <span className="wm-rpt-label d-block">Dimensions</span>
              <div className="wm-rpt-chip-select">
                {dataset.dimensions.map((d) => (
                  <button
                    key={d}
                    type="button"
                    aria-pressed={dims.includes(d)}
                    className={dims.includes(d) ? "is-on" : ""}
                    onClick={() => toggleItem(dims, setDims, d)}
                  >
                    {dims.includes(d) && <i className="bi bi-check2 me-1" />}
                    {d}
                  </button>
                ))}
              </div>
            </div>

            <div className="mb-3">
              <span className="wm-rpt-label d-block">Metrics</span>
              <div className="wm-rpt-chip-select">
                {dataset.metrics.map((m) => (
                  <button
                    key={m}
                    type="button"
                    aria-pressed={metrics.includes(m)}
                    className={metrics.includes(m) ? "is-on is-metric" : ""}
                    onClick={() => toggleItem(metrics, setMetrics, m)}
                  >
                    {metrics.includes(m) && <i className="bi bi-check2 me-1" />}
                    {m}
                  </button>
                ))}
              </div>
            </div>

            <div className="mb-3">
              <label className="wm-rpt-label" htmlFor="wm-bld-name">Save as preset (optional)</label>
              <div className="d-flex gap-2">
                <input
                  id="wm-bld-name"
                  className="form-control form-control-sm"
                  placeholder="e.g. Q1 Gulf Placements"
                  value={presetName}
                  onChange={(e) => setPresetName(e.target.value)}
                />
                <button className="btn wm-btn-ghost btn-sm flex-shrink-0" onClick={handleSavePreset}>Save</button>
              </div>
            </div>

            <div className="d-flex gap-2 flex-wrap">
              {perms.export && (
                <button className="btn wm-btn-primary btn-sm" onClick={handleExport}>
                  <i className="bi bi-download me-1" /> Export {format} (HMAC)
                </button>
              )}
              {perms.manageSchedule && (
                <button className="btn wm-btn-ghost btn-sm" onClick={() => nav.open({ dialog: "schedule", subject: `new:WM-FIN-01` })}>
                  <i className="bi bi-calendar-plus me-1" /> Schedule
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="col-12 col-xl-7 d-flex flex-column gap-3">
          <div className="wm-rpt-preview-wrap">
            <div className="d-flex align-items-center justify-content-between mb-2">
              <strong style={{ fontSize: "0.84rem" }}>Live preview · {dataset.label}</strong>
              <span className="wm-muted">{previewRows.length} sample rows · {activeColumns.length} cols</span>
            </div>
            {activeColumns.length === 0 ? (
              <Empty icon="bi-layout-three-columns" title="Select at least one column" sub="Choose dimensions or metrics on the left." />
            ) : (
              <div className="wm-rpt-table-wrap wm-scroll">
                <table className="wm-table wm-rpt-preview-tbl">
                  <thead>
                    <tr>{activeColumns.map((col) => <th key={col}>{col}</th>)}</tr>
                  </thead>
                  <tbody>
                    {previewRows.map((row, i) => (
                      <tr key={i}>
                        {activeColumns.map((col) => {
                          const val = (row as Record<string, unknown>)[col];
                          return (
                            <td key={col} className={typeof val === "number" ? "wm-num fw-semibold" : ""}>
                              {typeof val === "number" && col.includes("KES") ? kes(val) : String(val ?? "—")}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="wm-rpt-presets">
            <strong className="wm-rpt-subtitle d-block mb-2">Saved presets</strong>
            <div className="d-flex flex-wrap gap-2">
              {rd.presets.map((p) => (
                <div key={p.id} className="wm-rpt-preset-chip">
                  <button
                    type="button"
                    onClick={() => {
                      setDatasetId(p.dataset);
                      setDims(p.dimensions);
                      setMetrics(p.metrics);
                      setRange(p.range);
                      setFormat(p.format);
                      setPresetName(p.name);
                      toast.push({ tone: "info", title: `Loaded preset`, msg: p.name });
                    }}
                  >
                    <i className="bi bi-bookmark-check me-1" />
                    {p.name}
                  </button>
                  <button
                    type="button"
                    className="wm-rpt-preset-del"
                    aria-label={`Remove ${p.name}`}
                    onClick={() => nav.open({ confirm: `delete-preset:${p.id}` })}
                  >
                    <i className="bi bi-x" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </SectionCard>
  );
}

/* ================= S8 · Scheduled Reports ================= */

function ScheduledReportsSection() {
  const { rd, perms } = useReports();
  const nav = useReportsNav();
  const { flash } = useFlash();
  if (!perms.schedules) return null;

  const columns: ColumnDef<ScheduledReport>[] = [
    {
      id: "name",
      accessorKey: "name",
      header: "Schedule",
      cell: ({ row }) => (
        <div>
          <div className="fw-semibold" style={{ fontSize: "0.82rem" }}>{row.original.name}</div>
          <div className="wm-muted">{row.original.reportName} · <span className="wm-code">{row.original.id}</span></div>
        </div>
      ),
    },
    {
      id: "cadence",
      accessorKey: "cadence",
      header: "Cadence (EAT)",
      cell: ({ row }) => (
        <div>
          <span className="wm-badge wm-badge--blue">{row.original.cadence}</span>
          <div className="wm-muted mt-1">{row.original.dayLabel} · {row.original.timeEat}</div>
        </div>
      ),
    },
    {
      id: "recipients",
      header: "Recipients",
      cell: ({ row }) => (
        <span className="wm-muted">
          <i className="bi bi-envelope me-1" />
          {row.original.recipients.length} recipient{row.original.recipients.length === 1 ? "" : "s"}
        </span>
      ),
    },
    {
      id: "format",
      header: "Format",
      cell: ({ row }) => (
        <span className="d-inline-flex align-items-center gap-1">
          <span className="wm-badge wm-badge--slate">{row.original.format}</span>
          {row.original.hmacSigned && <i className="bi bi-shield-lock-fill wm-rpt-hmac-ic" title="HMAC-SHA256 signed" />}
        </span>
      ),
    },
    {
      id: "nextRunAt",
      accessorKey: "nextRunAt",
      header: "Next Run",
      cell: ({ row }) => <span className="wm-num wm-muted">{fmtDateTime(row.original.nextRunAt)}</span>,
    },
    {
      id: "status",
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => (
        <span className={`wm-badge ${row.original.status === "active" ? "wm-badge--green" : "wm-badge--slate"}`}>
          {row.original.status === "active" ? "Active" : "Paused"}
        </span>
      ),
    },
    {
      id: "actions",
      header: "",
      enableSorting: false,
      cell: ({ row }) => (
        <ActionsMenu
          label={`Schedule actions for ${row.original.name}`}
          items={[
            { icon: "bi-eye", label: "View details", onClick: () => nav.open({ schedule: row.original.id }) },
            { icon: "bi-play-circle", label: "Run now", show: perms.manageSchedule, onClick: () => nav.open({ confirm: `run-sch:${row.original.id}` }) },
            { icon: "bi-pencil-square", label: "Edit schedule", show: perms.manageSchedule, onClick: () => nav.open({ dialog: "schedule", subject: row.original.id }) },
            { icon: row.original.status === "active" ? "bi-pause-circle" : "bi-play-fill", label: row.original.status === "active" ? "Pause" : "Resume", show: perms.manageSchedule, onClick: () => nav.open({ confirm: `${row.original.status === "active" ? "pause" : "resume"}:${row.original.id}` }) },
            { icon: "bi-trash3", label: "Delete schedule", danger: true, show: perms.deleteSchedule, onClick: () => nav.open({ confirm: `delete:${row.original.id}` }) },
          ]}
        />
      ),
    },
  ];

  return (
    <SectionCard
      id="wm-scheduled-reports"
      icon="bi-calendar2-check"
      title="Scheduled reports"
      sub="Automated daily, weekly, and monthly EAT email deliveries via Resend (SIMULATED)."
      actions={
        perms.manageSchedule ? (
          <button className="btn wm-btn-primary btn-sm" onClick={() => nav.open({ dialog: "schedule" })}>
            <i className="bi bi-calendar-plus me-1" /> New schedule
          </button>
        ) : (
          <span className="wm-badge wm-badge--slate">Read only</span>
        )
      }
      bodyClass="p-0"
    >
      <ReportTable
        data={rd.schedules}
        columns={columns}
        onRow={(sch) => nav.open({ schedule: sch.id })}
        label="Scheduled automated reports"
        flash={flash}
        pageSize={8}
        mobile={(sch) => (
          <button className="wm-rpt-m-card" onClick={() => nav.open({ schedule: sch.id })}>
            <div className="d-flex align-items-center justify-content-between gap-2 w-100">
              <strong className="text-start">{sch.name}</strong>
              <span className={`wm-badge ${sch.status === "active" ? "wm-badge--green" : "wm-badge--slate"}`}>{sch.status}</span>
            </div>
            <div className="d-flex justify-content-between mt-1 w-100 wm-muted">
              <span>{sch.cadence} · {sch.dayLabel} {sch.timeEat}</span>
              <span>{sch.format}{sch.hmacSigned ? " · HMAC" : ""}</span>
            </div>
          </button>
        )}
      />
    </SectionCard>
  );
}
