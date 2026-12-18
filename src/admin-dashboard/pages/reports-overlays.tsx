/**
 * WORKMO · AD-14 URL-addressable overlays — Audit Drawer, Report Preview Drawer,
 * Payout Cycle Drawer, Schedule Drawer, HMAC Export Wizard, Schedule Modal,
 * Job Monitor Modal, and guarded Confirm dialogs (reason + 2FA + 4-eyes).
 */
import { useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { DEMO_2FA } from "@/admin-dashboard/data/mock";
import { CHANNEL_META } from "@/admin-dashboard/data/mock";
import {
  MONTHLY_FINANCE_SERIES, PLACEMENTS_BY_REGION, moduleOfAction,
} from "@/admin-dashboard/data/reports";
import type { Cadence, ReportFormat } from "@/admin-dashboard/data/reports";
import { cssVar, fmtDate, fmtDateTime, kes, kesShort, relativeTime } from "@/admin-dashboard/lib/format";
import { hmacManifest } from "@/admin-dashboard/lib/compliance-utils";
import { useData, useRole } from "@/admin-dashboard/state/store";
import { useReports, useReportsNav, useReportsSearch } from "@/admin-dashboard/state/reports";
import {
  Avatar, ConfirmFlow, Drawer, Empty, Modal, PAYOUT_STATUS, StatusBadge, Steps, useToast,
} from "@/admin-dashboard/components/ui";
import { useFlash } from "@/admin-dashboard/components/FlashProvider";
import { CATEGORY_META, JobBadge, MODULE_META } from "./reports-shared";

export default function ReportsOverlays() {
  return (
    <>
      <AuditDrawer />
      <ReportDrawer />
      <CycleDrawer />
      <ScheduleDrawer />
      <ExportWizard />
      <ScheduleModal />
      <JobsModal />
      <ConfirmHost />
    </>
  );
}

function DrawerHead({ icon, title, sub, onClose }: { icon: ReactNode; title: string; sub: string; onClose: () => void }) {
  return (
    <div className="wm-rpt-drawer-head">
      <div className="flex-shrink-0">{icon}</div>
      <div className="flex-grow-1 min-w-0">
        <h2>{title}</h2>
        <span>{sub}</span>
      </div>
      <button className="btn-close ms-auto" onClick={onClose} aria-label="Close drawer" />
    </div>
  );
}

/* ================= Audit Entry Drawer (?audit=WM-AUD-...) ================= */

function AuditDrawer() {
  const s = useReportsSearch();
  const nav = useReportsNav();
  const { db } = useData();
  const { perms } = useReports();
  const toast = useToast();
  const [verifiedHash, setVerifiedHash] = useState("");
  const entry = db.audit.find((a) => a.id === s.audit);

  useEffect(() => { setVerifiedHash(""); }, [s.audit]);
  if (!entry || !perms.auditView) return null;

  const mod = moduleOfAction(entry.action);
  const meta = MODULE_META[mod] ?? MODULE_META.system!;

  const verify = async () => {
    try {
      const digest = await hmacManifest(JSON.stringify(entry));
      setVerifiedHash(digest);
      toast.push({ tone: "success", title: "Entry seal verified", msg: `${entry.id} · HMAC-SHA256 intact (SIMULATED)` });
    } catch {
      toast.push({ tone: "danger", title: "Web Crypto unavailable", msg: "Verify on HTTPS or localhost." });
    }
  };

  return (
    <Drawer
      open
      onClose={nav.close}
      label={`Audit entry ${entry.id}`}
      large
      footer={
        <div className="wm-rpt-drawer-actions">
          <button className="btn wm-btn-ghost btn-sm" onClick={() => void verify()}>
            <i className="bi bi-patch-check me-1" /> Verify seal
          </button>
          {perms.export && (
            <button
              className="btn wm-btn-primary btn-sm ms-auto"
              onClick={() => nav.open({ dialog: "export", subject: `entry:${entry.id}` })}
            >
              <i className="bi bi-download me-1" /> Export entry
            </button>
          )}
        </div>
      }
    >
      <div className="wm-drawer-head">
        <DrawerHead
          icon={<span className="wm-rpt-icon wm-rpt-icon--navy wm-rpt-icon--lg"><i className={`bi ${meta.icon}`} /></span>}
          title={entry.action}
          sub={`${entry.id} · immutable audit record`}
          onClose={nav.close}
        />
        <div className="d-flex align-items-center gap-2 flex-wrap mt-2">
          <span className={`wm-badge ${meta.cls}`}>{meta.label}</span>
          <span className="wm-badge wm-badge--slate"><i className="bi bi-lock-fill" /> Append-only</span>
        </div>
      </div>
      <div className="wm-drawer-body wm-scroll">
        <dl className="wm-def">
          <dt>Actor</dt><dd>{entry.actor} · <span className="wm-badge wm-badge--slate">{entry.role}</span></dd>
          <dt>Entity</dt><dd>{entry.entity}{entry.entityId ? ` (${entry.entityId})` : ""}</dd>
          <dt>Timestamp</dt><dd>{fmtDateTime(entry.at)} EAT · {relativeTime(entry.at)}</dd>
          <dt>Network stub</dt><dd className="wm-code">{entry.ip}</dd>
          <dt>User agent</dt><dd className="wm-code">{entry.ua}</dd>
        </dl>
        {(entry.before || entry.after) && (
          <div className="mt-4">
            <h3 className="wm-rpt-subtitle">State change (before → after)</h3>
            <div className="wm-diff">
              <div className="wm-diff-cell wm-diff-before">{entry.before ?? "No prior state"}</div>
              <div className="wm-diff-arrow"><i className="bi bi-arrow-right" /></div>
              <div className="wm-diff-cell wm-diff-after">{entry.after ?? "No replacement"}</div>
            </div>
          </div>
        )}
        <div className="mt-4">
          <h3 className="wm-rpt-subtitle">Recorded reason</h3>
          <p className="wm-rpt-quote">{entry.reason ?? "No reason string recorded."}</p>
        </div>
        {verifiedHash && (
          <div className="wm-rpt-hash mt-3">
            <i className="bi bi-shield-fill-check" />
            <div>
              <strong>HMAC-SHA256 entry seal verified (demo key)</strong>
              <code>{verifiedHash}</code>
            </div>
          </div>
        )}
        <div className="wm-lock-note mt-3">
          <i className="bi bi-lock-fill" />
          <span>Immutable record retained 7 years under Kenya DPA 2019. Neither admins nor Super Admin can edit or delete audit entries.</span>
        </div>
      </div>
    </Drawer>
  );
}

/* ================= Report Preview Drawer (?report=WM-...) ================= */

function ReportDrawer() {
  const s = useReportsSearch();
  const nav = useReportsNav();
  const { rd, perms, actions } = useReports();
  const toast = useToast();
  const { emit } = useFlash();
  const def = rd.definitions.find((d) => d.id === s.report);
  const tab = s.tab ?? "preview";
  if (!def) return null;

  const jobs = rd.jobs.filter((j) => j.reportId === def.id);
  const cat = CATEGORY_META[def.category];

  const runNow = () => {
    const job = actions.runReport(def.id, `Manual run from preview drawer (${def.id})`);
    if (job) {
      emit(def.id, "wm-flash-posted");
      toast.push({
        tone: "info",
        title: `Generating ${def.name}`,
        msg: `Job ${job.id} queued · simulated run completes in ~1s.`,
      });
    }
  };

  return (
    <Drawer
      open
      onClose={nav.close}
      label={`Report ${def.name}`}
      large
      footer={
        <div className="wm-rpt-drawer-actions">
          <button className="btn wm-btn-ghost btn-sm" onClick={runNow}>
            <i className="bi bi-play-circle me-1" /> Run job
          </button>
          {perms.manageSchedule && (
            <button
              className="btn wm-btn-ghost btn-sm"
              onClick={() => nav.open({ dialog: "schedule", subject: `new:${def.id}` })}
            >
              <i className="bi bi-calendar-plus me-1" /> Schedule
            </button>
          )}
          {perms.export && (
            <button
              className="btn wm-btn-primary btn-sm ms-auto"
              onClick={() => nav.open({ dialog: "export", subject: def.id })}
            >
              <i className="bi bi-download me-1" /> HMAC Export
            </button>
          )}
        </div>
      }
    >
      <div className="wm-drawer-head">
        <DrawerHead
          icon={<span className={`wm-rpt-icon wm-rpt-icon--${def.tone} wm-rpt-icon--lg`}><i className={`bi ${def.icon}`} /></span>}
          title={def.name}
          sub={`${def.id} · ${def.records.toLocaleString("en-KE")} rows · owner ${def.owner}`}
          onClose={nav.close}
        />
        <div className="d-flex align-items-center gap-2 flex-wrap mt-2">
          <span className={`wm-badge ${cat.cls}`}>{cat.label}</span>
          <span className="wm-badge wm-badge--slate">{def.format}</span>
          {def.badge && <span className="wm-sim">{def.badge}</span>}
        </div>
        <div className="wm-tabs mt-3" role="tablist" aria-label="Report drawer tabs">
          {[
            { id: "preview", label: "Data preview" },
            { id: "chart", label: "Visual" },
            { id: "jobs", label: `Run history (${jobs.length})` },
          ].map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={tab === t.id}
              className={`wm-tab ${tab === t.id ? "is-active" : ""}`}
              onClick={() => nav.tab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>
      <div className="wm-drawer-body wm-scroll">
        {tab === "preview" && (
          <>
            <p className="wm-rpt-desc">{def.description}</p>
            <div className="wm-rpt-stat-strip mb-3">
              <div><strong>{def.keyMetricValue}</strong><small>{def.keyMetricLabel}</small></div>
              <div><strong>{def.records.toLocaleString("en-KE")}</strong><small>Total rows</small></div>
              <div><strong>{def.lastRunAt ? relativeTime(def.lastRunAt) : "Never"}</strong><small>Last run</small></div>
            </div>
            <div className="wm-rpt-table-wrap wm-scroll">
              <table className="wm-table wm-rpt-preview-tbl">
                <thead>
                  <tr>{def.columns.map((c) => <th key={c}>{c}</th>)}</tr>
                </thead>
                <tbody>
                  {def.sampleRows.map((row, idx) => (
                    <tr key={idx}>
                      {def.columns.map((col) => (
                        <td key={col} className={typeof row[col] === "number" ? "wm-num fw-semibold" : ""}>
                          {typeof row[col] === "number" && col.includes("KES") ? kes(row[col] as number) : String(row[col] ?? "—")}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {def.lastDigest && (
              <div className="wm-rpt-hash mt-3">
                <i className="bi bi-patch-check-fill" />
                <div>
                  <strong>Latest export digest</strong>
                  <code>{def.lastDigest}</code>
                </div>
              </div>
            )}
          </>
        )}
        {tab === "chart" && (
          <div>
            <h3 className="wm-rpt-subtitle">Snapshot chart</h3>
            <div style={{ height: 240 }}>
              <ResponsiveContainer width="100%" height="100%">
                {def.category === "financial" ? (
                  <BarChart data={MONTHLY_FINANCE_SERIES} margin={{ top: 8, right: 8, left: -10, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={cssVar("--border-subtle")} vertical={false} />
                    <XAxis dataKey="month" tick={{ fontSize: 11, fill: cssVar("--text-2") }} axisLine={false} tickLine={false} />
                    <YAxis tickFormatter={(v: number) => kesShort(v)} tick={{ fontSize: 11, fill: cssVar("--text-2") }} axisLine={false} tickLine={false} />
                    <Tooltip formatter={(v) => kes(Number(v))} contentStyle={{ background: cssVar("--surface-1"), border: `1px solid ${cssVar("--border-subtle")}`, borderRadius: 10, fontSize: "0.78rem" }} />
                    <Bar dataKey="disbursements" name="Disbursements" fill={cssVar("--brand-primary")} radius={[4, 4, 0, 0]} />
                    <Bar dataKey="repayments" name="Repayments" fill={cssVar("--brand-secondary")} radius={[4, 4, 0, 0]} />
                  </BarChart>
                ) : (
                  <BarChart data={PLACEMENTS_BY_REGION} margin={{ top: 8, right: 8, left: -10, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke={cssVar("--border-subtle")} vertical={false} />
                    <XAxis dataKey="region" tick={{ fontSize: 10, fill: cssVar("--text-2") }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: cssVar("--text-2") }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={{ background: cssVar("--surface-1"), border: `1px solid ${cssVar("--border-subtle")}`, borderRadius: 10, fontSize: "0.78rem" }} />
                    <Bar dataKey="placed" name="Placed" fill={cssVar("--brand-primary")} radius={[4, 4, 0, 0]} />
                    <Bar dataKey="target" name="Target" fill={cssVar("--brand-accent")} fillOpacity={0.55} radius={[4, 4, 0, 0]} />
                  </BarChart>
                )}
              </ResponsiveContainer>
            </div>
          </div>
        )}
        {tab === "jobs" && (
          <div className="wm-rpt-list">
            {jobs.length === 0 ? (
              <Empty icon="bi-hourglass" title="No jobs recorded yet" sub="Run this report to capture job metadata and digests." />
            ) : (
              jobs.map((j) => (
                <div key={j.id} className="wm-rpt-list-row">
                  <JobBadge status={j.status} />
                  <span className="flex-grow-1 min-w-0">
                    <strong>{j.id} · {j.format}</strong>
                    <small>{fmtDateTime(j.startedAt)} EAT · {j.requestedBy} · {j.records} rows</small>
                    {j.digest && <code className="d-block">{j.digest}</code>}
                  </span>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </Drawer>
  );
}

/* ================= Payout Cycle Drawer (?cycle=WM-PAY-...) ================= */

function CycleDrawer() {
  const s = useReportsSearch();
  const nav = useReportsNav();
  const { db } = useData();
  const { perms } = useReports();
  const p = db.payouts.find((x) => x.id === s.cycle);
  if (!p || !perms.payouts) return null;

  return (
    <Drawer
      open
      onClose={nav.close}
      label={`Payout cycle ${p.id}`}
      footer={
        perms.export ? (
          <button className="btn wm-btn-primary btn-sm" onClick={() => nav.open({ dialog: "export", subject: `cycle:${p.id}` })}>
            <i className="bi bi-download me-1" /> Export cycle statement (HMAC)
          </button>
        ) : undefined
      }
    >
      <div className="wm-drawer-head">
        <DrawerHead
          icon={<span className="wm-rpt-icon wm-rpt-icon--gold wm-rpt-icon--lg"><i className={`bi ${CHANNEL_META[p.channel].icon}`} /></span>}
          title={`Payout Cycle · ${p.id}`}
          sub={`${fmtDateTime(p.date)} EAT · ${CHANNEL_META[p.channel].label}`}
          onClose={nav.close}
        />
        <div className="d-flex align-items-center gap-2 mt-2">
          <StatusBadge meta={PAYOUT_STATUS[p.status]} />
          <span className="wm-code">{p.ref}</span>
        </div>
      </div>
      <div className="wm-drawer-body wm-scroll">
        <dl className="wm-def">
          <dt>Total settled</dt><dd className="wm-num fw-semibold">{kes(p.totalKes)}</dd>
          <dt>Recruiters</dt><dd>{p.recipients.length} paid · {p.items} commission items</dd>
          <dt>Ledger entry</dt><dd>DR Commissions Expense · CR {p.channel === "mpesa" ? "M-Pesa B2C Float" : p.channel === "bank" ? "Bank Settlement" : "Recruiter Wallet Pool"}</dd>
          <dt>Settlement ref</dt><dd className="wm-code">{p.ref}</dd>
        </dl>
        {p.note && <div className="wm-lock-note mt-3"><i className="bi bi-info-circle" /><span>{p.note}</span></div>}
        <h3 className="wm-rpt-subtitle mt-4">Recipients in this cycle</h3>
        <div className="wm-rpt-list">
          {p.recipients.map((rec) => (
            <div key={rec.recruiterId} className="wm-rpt-list-row">
              <Avatar name={rec.name} size="sm" />
              <span className="flex-grow-1 min-w-0">
                <strong>{rec.name}</strong>
                <small>{rec.recruiterId} · {rec.detail}</small>
              </span>
              <span className="wm-num fw-semibold">{kes(rec.amountKes)}</span>
            </div>
          ))}
        </div>
      </div>
    </Drawer>
  );
}

/* ================= Schedule Detail Drawer (?schedule=WM-SCH-...) ================= */

function ScheduleDrawer() {
  const s = useReportsSearch();
  const nav = useReportsNav();
  const { rd, perms } = useReports();
  const sch = rd.schedules.find((x) => x.id === s.schedule);
  if (!sch || !perms.schedules) return null;

  return (
    <Drawer
      open
      onClose={nav.close}
      label={`Schedule ${sch.name}`}
      footer={
        perms.manageSchedule ? (
          <div className="wm-rpt-drawer-actions">
            <button className="btn wm-btn-primary btn-sm" onClick={() => nav.open({ confirm: `run-sch:${sch.id}` })}>
              <i className="bi bi-play-circle me-1" /> Run now
            </button>
            <button className="btn wm-btn-ghost btn-sm" onClick={() => nav.open({ dialog: "schedule", subject: sch.id })}>
              <i className="bi bi-pencil-square me-1" /> Edit
            </button>
            <button
              className="btn wm-btn-ghost btn-sm"
              onClick={() => nav.open({ confirm: `${sch.status === "active" ? "pause" : "resume"}:${sch.id}` })}
            >
              <i className={`bi ${sch.status === "active" ? "bi-pause-circle" : "bi-play-fill"} me-1`} />
              {sch.status === "active" ? "Pause" : "Resume"}
            </button>
            {perms.deleteSchedule && (
              <button className="btn wm-btn-danger btn-sm ms-auto" onClick={() => nav.open({ confirm: `delete:${sch.id}` })}>
                <i className="bi bi-trash3 me-1" /> Delete
              </button>
            )}
          </div>
        ) : undefined
      }
    >
      <div className="wm-drawer-head">
        <DrawerHead
          icon={<span className="wm-rpt-icon wm-rpt-icon--blue wm-rpt-icon--lg"><i className="bi bi-calendar2-check" /></span>}
          title={sch.name}
          sub={`${sch.id} · ${sch.reportName}`}
          onClose={nav.close}
        />
        <div className="d-flex align-items-center gap-2 flex-wrap mt-2">
          <span className={`wm-badge ${sch.status === "active" ? "wm-badge--green" : "wm-badge--slate"}`}>
            {sch.status === "active" ? "Active" : "Paused"}
          </span>
          <span className="wm-badge wm-badge--blue">{sch.cadence} · {sch.timeEat} EAT</span>
          {sch.hmacSigned && <span className="wm-badge wm-badge--navy"><i className="bi bi-shield-lock" /> HMAC</span>}
        </div>
      </div>
      <div className="wm-drawer-body wm-scroll">
        <dl className="wm-def">
          <dt>Source report</dt><dd>{sch.reportName} (<span className="wm-code">{sch.reportId}</span>)</dd>
          <dt>Cadence</dt><dd>{sch.dayLabel} at {sch.timeEat} EAT</dd>
          <dt>Format</dt><dd>{sch.format} {sch.hmacSigned ? "· HMAC-SHA256 signed" : ""}</dd>
          <dt>Next run</dt><dd>{fmtDateTime(sch.nextRunAt)} EAT</dd>
          <dt>Last run</dt><dd>{sch.lastRunAt ? fmtDateTime(sch.lastRunAt) + " EAT" : "Pending"} ({sch.lastStatus})</dd>
          <dt>Owner</dt><dd>{sch.owner}</dd>
        </dl>
        <h3 className="wm-rpt-subtitle mt-4">Email recipients (SIMULATED · Resend)</h3>
        <div className="d-flex flex-wrap gap-2">
          {sch.recipients.map((em) => (
            <span key={em} className="wm-badge wm-badge--slate"><i className="bi bi-envelope" /> {em}</span>
          ))}
        </div>
      </div>
    </Drawer>
  );
}

/* ================= HMAC Export Wizard (?dialog=export&subject=...) ================= */

function ExportWizard() {
  const s = useReportsSearch();
  const nav = useReportsNav();
  const { db } = useData();
  const { rd, perms, actions } = useReports();
  const toast = useToast();
  const open = s.dialog === "export" && perms.export;

  const [step, setStep] = useState(0);
  const [format, setFormat] = useState<ReportFormat>("CSV");
  const [reason, setReason] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [digest, setDigest] = useState("");
  const [err, setErr] = useState("");

  useEffect(() => {
    if (open) {
      setStep(0);
      setFormat("CSV");
      setReason("");
      setCode("");
      setBusy(false);
      setDigest("");
      setErr("");
    }
  }, [open, s.subject]);

  const target = useMemo(() => {
    const sub = s.subject ?? "audit";
    if (sub === "audit") {
      return { id: "WM-AUDIT-ALL", name: "Org-Wide Immutable Audit Trail", rows: db.audit as unknown as Record<string, unknown>[] };
    }
    if (sub.startsWith("entry:")) {
      const id = sub.slice(6);
      const found = db.audit.filter((a) => a.id === id);
      return { id, name: `Audit Entry ${id}`, rows: found as unknown as Record<string, unknown>[] };
    }
    if (sub.startsWith("cycle:")) {
      const id = sub.slice(6);
      const p = db.payouts.find((x) => x.id === id);
      return { id, name: `Payout Cycle ${id}`, rows: (p?.recipients ?? []) as unknown as Record<string, unknown>[] };
    }
    const def = rd.definitions.find((d) => d.id === sub);
    if (def) {
      return { id: def.id, name: def.name, rows: def.sampleRows as unknown as Record<string, unknown>[] };
    }
    return { id: "WM-AUDIT-ALL", name: "Org-Wide Immutable Audit Trail", rows: db.audit as unknown as Record<string, unknown>[] };
  }, [s.subject, db.audit, db.payouts, rd.definitions]);

  if (!open) return null;

  const runExport = async () => {
    if (reason.trim().length < 6) { setErr("Give a reason (min 6 chars) — it lands in the immutable audit trail."); return; }
    if (code !== DEMO_2FA) { setErr(`2FA code incorrect — demo code is ${DEMO_2FA}.`); return; }
    setErr("");
    setBusy(true);
    try {
      const hash = await actions.exportDataset({
        id: target.id,
        name: target.name,
        format,
        rows: target.rows,
        reason: reason.trim(),
      });
      if (hash) {
        setDigest(hash);
        setStep(2);
        toast.push({
          tone: "success",
          title: `Export sealed & downloaded`,
          msg: `${target.name} · ${target.rows.length} rows · ${format} · HMAC-SHA256 demo seal`,
        });
      }
    } catch {
      setErr("Web Crypto requires HTTPS or localhost.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open
      onClose={nav.close}
      title="HMAC-SHA256 Export"
      subtitle="Tamper-evident regulator-ready download · Kenya DPA 2019."
      icon="bi-file-earmark-lock"
      tone="navy"
      size="md"
      footer={
        step === 0 ? (
          <>
            <button className="btn wm-btn-ghost btn-sm" onClick={nav.close}>Cancel</button>
            <button className="btn wm-btn-primary btn-sm" onClick={() => setStep(1)}>
              Authorize export <i className="bi bi-arrow-right ms-1" />
            </button>
          </>
        ) : step === 1 ? (
          <>
            <button className="btn wm-btn-ghost btn-sm" onClick={() => setStep(0)}>Back</button>
            <button className="btn wm-btn-primary btn-sm" disabled={busy} onClick={() => void runExport()}>
              <i className={`bi ${busy ? "bi-arrow-repeat wm-spin" : "bi-download"} me-1`} />
              {busy ? "Signing..." : `Sign & download ${format}`}
            </button>
          </>
        ) : (
          <button className="btn wm-btn-primary btn-sm" onClick={nav.close}>Done</button>
        )
      }
    >
      <Steps current={step} labels={["Configure", "Authorize", "Sealed"]} />
      {step === 0 && (
        <div className="wm-rpt-form-stack">
          <div className="wm-rpt-review">
            <div><span>Dataset</span><strong>{target.name}</strong></div>
            <div><span>Reference</span><strong className="wm-code">{target.id}</strong></div>
            <div><span>Rows</span><strong>{target.rows.length}</strong></div>
            <div><span>Integrity</span><strong>HMAC-SHA256 (Web Crypto)</strong></div>
          </div>
          <div>
            <label className="wm-rpt-label" htmlFor="wm-exp-fmt">File format</label>
            <select id="wm-exp-fmt" className="form-select" value={format} onChange={(e) => setFormat(e.target.value as ReportFormat)}>
              <option value="CSV">CSV (regulator / spreadsheet)</option>
              <option value="JSON">JSON (with signed manifest)</option>
            </select>
          </div>
          <div className="wm-lock-note">
            <i className="bi bi-shield-lock" />
            <span>Phase 1 signs client-side using a public demo key (`WM-DEMO-01`). Production holds signing keys on the server.</span>
          </div>
        </div>
      )}
      {step === 1 && (
        <div className="wm-rpt-form-stack">
          <div>
            <label className="wm-rpt-label" htmlFor="wm-exp-reason">Export purpose / reason</label>
            <textarea
              id="wm-exp-reason"
              className="form-control"
              rows={2}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="e.g. Monthly ODPC regulator filing pack"
            />
          </div>
          <div>
            <label className="wm-rpt-label" htmlFor="wm-exp-2fa">2FA code</label>
            <input
              id="wm-exp-2fa"
              className="form-control wm-2fa-input"
              inputMode="numeric"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
              placeholder="000000"
            />
            <div className="wm-2fa-hint mt-1">
              Demo authenticator code: <button type="button" onClick={() => setCode(DEMO_2FA)}>{DEMO_2FA}</button>
            </div>
          </div>
          {err && <div className="text-danger wm-rpt-err">{err}</div>}
        </div>
      )}
      {step === 2 && (
        <div className="wm-rpt-form-stack text-center py-2">
          <div className="wm-rpt-done-seal"><i className="bi bi-patch-check-fill" /></div>
          <h3 className="h6 fw-bold mb-0">File sealed &amp; downloaded</h3>
          <p className="wm-section-sub mb-0">{target.name} · {target.rows.length} rows · {format}</p>
          <div className="wm-rpt-hash text-start">
            <i className="bi bi-key" />
            <div>
              <strong>HMAC-SHA256 digest (demo key)</strong>
              <code>{digest}</code>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}

/* ================= Schedule Create / Edit Modal (?dialog=schedule) ================= */

const scheduleSchema = z.object({
  name: z.string().trim().min(4, "Give the schedule a descriptive name."),
  reportId: z.string().min(1, "Select a report."),
  cadence: z.enum(["daily", "weekly", "monthly"]),
  timeEat: z.string().regex(/^\d{2}:\d{2}$/, "Use HH:MM (EAT)."),
  dayLabel: z.string().trim().min(3, "Specify delivery day."),
  format: z.enum(["CSV", "JSON"]),
  recipients: z.string().trim().min(5, "Enter at least one @workmo.co.ke email."),
  hmacSigned: z.boolean(),
  reason: z.string().trim().min(6, "Reason required for audit log."),
});
type ScheduleForm = z.infer<typeof scheduleSchema>;

function ScheduleModal() {
  const s = useReportsSearch();
  const nav = useReportsNav();
  const { rd, perms, actions } = useReports();
  const toast = useToast();
  const open = s.dialog === "schedule" && perms.manageSchedule;

  const isNewPrefill = (s.subject ?? "").startsWith("new:");
  const existing = !isNewPrefill ? rd.schedules.find((x) => x.id === s.subject) : undefined;
  const prefillReportId = isNewPrefill ? s.subject!.slice(4) : existing?.reportId ?? rd.definitions[0]!.id;

  const form = useForm<ScheduleForm>({
    resolver: zodResolver(scheduleSchema),
    defaultValues: {
      name: "",
      reportId: prefillReportId,
      cadence: "weekly",
      timeEat: "08:00",
      dayLabel: "Mondays",
      format: "CSV",
      recipients: "admin@workmo.co.ke",
      hmacSigned: true,
      reason: "",
    },
  });
  const { register, reset, handleSubmit, formState: { errors } } = form;

  useEffect(() => {
    if (!open) return;
    if (existing) {
      reset({
        name: existing.name,
        reportId: existing.reportId,
        cadence: existing.cadence,
        timeEat: existing.timeEat,
        dayLabel: existing.dayLabel,
        format: existing.format,
        recipients: existing.recipients.join(", "),
        hmacSigned: existing.hmacSigned,
        reason: "",
      });
    } else {
      const def = rd.definitions.find((d) => d.id === prefillReportId);
      reset({
        name: def ? `Scheduled ${def.name}` : "",
        reportId: prefillReportId,
        cadence: "weekly",
        timeEat: "08:00",
        dayLabel: "Mondays",
        format: def?.format ?? "CSV",
        recipients: "admin@workmo.co.ke, finance@workmo.co.ke",
        hmacSigned: true,
        reason: "",
      });
    }
  }, [open, s.subject]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!open) return null;

  const submit = (v: ScheduleForm) => {
    const emails = v.recipients.split(",").map((x) => x.trim()).filter(Boolean);
    const saved = actions.saveSchedule(
      {
        id: existing?.id,
        name: v.name,
        reportId: v.reportId,
        cadence: v.cadence as Cadence,
        timeEat: v.timeEat,
        dayLabel: v.dayLabel,
        format: v.format as ReportFormat,
        recipients: emails,
        hmacSigned: v.hmacSigned,
      },
      v.reason
    );
    if (saved) {
      toast.push({
        tone: "success",
        title: existing ? "Schedule updated" : "Schedule created",
        msg: `${saved.name} · ${saved.cadence} ${saved.timeEat} EAT · ${emails.length} recipient(s) (SIMULATED)`,
      });
      nav.close();
    }
  };

  return (
    <Modal
      open
      onClose={nav.close}
      title={existing ? "Edit scheduled report" : "Schedule automated report"}
      subtitle="Daily, weekly or monthly EAT delivery via Resend (SIMULATED)."
      icon="bi-calendar-plus"
      tone="blue"
      size="md"
      footer={
        <>
          <button className="btn wm-btn-ghost btn-sm" onClick={nav.close}>Cancel</button>
          <button className="btn wm-btn-primary btn-sm" onClick={() => void handleSubmit(submit)()}>
            <i className="bi bi-check2-circle me-1" /> {existing ? "Save schedule" : "Create schedule"}
          </button>
        </>
      }
    >
      <div className="row g-3">
        <div className="col-12">
          <label className="wm-rpt-label" htmlFor="wm-sch-name">Schedule name</label>
          <input id="wm-sch-name" className={`form-control ${errors.name ? "is-invalid" : ""}`} {...register("name")} />
          {errors.name && <div className="invalid-feedback d-block">{errors.name.message}</div>}
        </div>
        <div className="col-12">
          <label className="wm-rpt-label" htmlFor="wm-sch-rpt">Source report</label>
          <select id="wm-sch-rpt" className="form-select" {...register("reportId")}>
            {rd.definitions.map((d) => <option key={d.id} value={d.id}>{d.name} ({d.id})</option>)}
          </select>
        </div>
        <div className="col-6 col-md-4">
          <label className="wm-rpt-label" htmlFor="wm-sch-cad">Cadence</label>
          <select id="wm-sch-cad" className="form-select" {...register("cadence")}>
            <option value="daily">Daily</option>
            <option value="weekly">Weekly</option>
            <option value="monthly">Monthly</option>
          </select>
        </div>
        <div className="col-6 col-md-4">
          <label className="wm-rpt-label" htmlFor="wm-sch-time">Time (EAT)</label>
          <input id="wm-sch-time" type="time" className="form-control" {...register("timeEat")} />
        </div>
        <div className="col-12 col-md-4">
          <label className="wm-rpt-label" htmlFor="wm-sch-fmt">Format</label>
          <select id="wm-sch-fmt" className="form-select" {...register("format")}>
            <option value="CSV">CSV</option>
            <option value="JSON">JSON</option>
          </select>
        </div>
        <div className="col-12 col-md-6">
          <label className="wm-rpt-label" htmlFor="wm-sch-day">Delivery day label</label>
          <input id="wm-sch-day" className="form-control" placeholder="e.g. Mondays / 1st of month" {...register("dayLabel")} />
        </div>
        <div className="col-12 col-md-6 d-flex align-items-end">
          <label className="form-check mb-2">
            <input type="checkbox" className="form-check-input" {...register("hmacSigned")} />
            <span style={{ fontSize: "0.82rem" }}>Attach HMAC-SHA256 manifest</span>
          </label>
        </div>
        <div className="col-12">
          <label className="wm-rpt-label" htmlFor="wm-sch-rec">Recipients (comma-separated)</label>
          <input id="wm-sch-rec" className={`form-control ${errors.recipients ? "is-invalid" : ""}`} {...register("recipients")} />
          {errors.recipients && <div className="invalid-feedback d-block">{errors.recipients.message}</div>}
        </div>
        <div className="col-12">
          <label className="wm-rpt-label" htmlFor="wm-sch-rsn">Reason</label>
          <textarea id="wm-sch-rsn" rows={2} className={`form-control ${errors.reason ? "is-invalid" : ""}`} placeholder="Why is this automated report needed?" {...register("reason")} />
          {errors.reason && <div className="invalid-feedback d-block">{errors.reason.message}</div>}
        </div>
      </div>
    </Modal>
  );
}

/* ================= Report Jobs Monitor Modal (?dialog=jobs) ================= */

function JobsModal() {
  const s = useReportsSearch();
  const nav = useReportsNav();
  const { rd } = useReports();
  if (s.dialog !== "jobs") return null;

  return (
    <Modal
      open
      onClose={nav.close}
      title="Report jobs queue"
      subtitle={`${rd.jobs.length} recent & active generation jobs`}
      icon="bi-cpu"
      tone="navy"
      size="lg"
      footer={<button className="btn wm-btn-primary btn-sm" onClick={nav.close}>Close</button>}
    >
      <div className="wm-rpt-list">
        {rd.jobs.map((j) => (
          <button
            key={j.id}
            className="wm-rpt-list-row"
            onClick={() => nav.open({ report: j.reportId, tab: "jobs" })}
          >
            <JobBadge status={j.status} />
            <span className="flex-grow-1 min-w-0">
              <strong>{j.reportName} <span className="wm-code ms-1">{j.id}</span></strong>
              <small>{j.requestedBy} · {fmtDateTime(j.startedAt)} EAT · {j.format} · {j.records} rows</small>
              {j.digest && <code className="d-block">{j.digest}</code>}
            </span>
            <i className="bi bi-chevron-right wm-muted" />
          </button>
        ))}
      </div>
    </Modal>
  );
}

/* ================= Guarded Confirm Flows (?confirm=kind:id) ================= */

function ConfirmHost() {
  const s = useReportsSearch();
  const nav = useReportsNav();
  const { rd, perms, actions } = useReports();
  const { account } = useRole();
  const toast = useToast();
  const { emit } = useFlash();
  if (!s.confirm) return null;

  const [kind, ...rest] = s.confirm.split(":");
  const id = rest.join(":");
  const sch = rd.schedules.find((x) => x.id === id);
  const preset = rd.presets.find((x) => x.id === id);

  if (kind === "verify-chain") {
    return (
      <ConfirmFlow
        open
        onClose={nav.close}
        config={{
          title: "Verify audit chain integrity",
          icon: "bi-shield-check",
          tone: "green",
          entity: "Org-wide immutable audit trail",
          entitySub: "Recompute SHA-256 verification seal across all logged events.",
          before: rd.lastChainCheck ? `Last verified ${fmtDate(rd.lastChainCheck)}` : "Unverified window",
          after: "PASS · chain integrity attested (SIMULATED)",
          reasonPlaceholder: "e.g. Monthly DPA 2019 integrity check before regulator export",
          submitLabel: "Verify chain",
        }}
        onSubmit={(reason) => {
          void actions.verifyAuditChain(reason).then((digest) => {
            if (digest) {
              toast.push({ tone: "success", title: "Audit chain intact", msg: `Zero tampered blocks · HMAC ${digest.slice(0, 12)}…` });
            }
            nav.close();
          });
        }}
      />
    );
  }

  if (sch && kind === "run-sch" && perms.manageSchedule) {
    return (
      <ConfirmFlow
        open
        onClose={nav.close}
        config={{
          title: "Run scheduled report now",
          icon: "bi-play-circle",
          tone: "blue",
          entity: `${sch.name} · ${sch.id}`,
          entitySub: `${sch.recipients.length} recipient(s) · ${sch.format}`,
          before: sch.lastRunAt ? `Last run ${fmtDateTime(sch.lastRunAt)}` : "Never run",
          after: "Queued immediately (SIMULATED delivery)",
          reasonPlaceholder: "e.g. Ad-hoc board request prior to Monday schedule",
          submitLabel: "Run now",
        }}
        onSubmit={(reason) => {
          const job = actions.runScheduleNow(sch.id, reason);
          if (job) {
            emit(sch.id, "wm-flash-posted");
            toast.push({ tone: "info", title: `Schedule triggered`, msg: `${sch.name} · Job ${job.id} running` });
          }
          nav.close();
        }}
      />
    );
  }

  if (sch && (kind === "pause" || kind === "resume") && perms.manageSchedule) {
    const pause = kind === "pause";
    return (
      <ConfirmFlow
        open
        onClose={nav.close}
        config={{
          title: pause ? "Pause scheduled report" : "Resume scheduled report",
          icon: pause ? "bi-pause-circle" : "bi-play-circle",
          tone: pause ? "gold" : "green",
          entity: `${sch.name} · ${sch.id}`,
          before: `status: ${sch.status}`,
          after: `status: ${pause ? "paused" : "active"}`,
          reasonPlaceholder: pause ? "e.g. Pause while updating recipient distribution list" : "e.g. Distribution list verified; resume cadence",
          submitLabel: pause ? "Pause schedule" : "Resume schedule",
        }}
        onSubmit={(reason) => {
          if (actions.toggleScheduleStatus(sch.id, pause ? "paused" : "active", reason)) {
            emit(sch.id, "wm-flash-posted");
            toast.push({ tone: "success", title: pause ? "Schedule paused" : "Schedule resumed", msg: sch.name });
          }
          nav.close();
        }}
      />
    );
  }

  if (sch && kind === "delete" && perms.deleteSchedule) {
    return (
      <ConfirmFlow
        open
        onClose={nav.close}
        config={{
          title: "Delete scheduled report",
          icon: "bi-trash3",
          tone: "red",
          entity: `${sch.name} · ${sch.id}`,
          entitySub: "Historical exports and audit logs remain immutable.",
          before: `${sch.cadence} ${sch.timeEat} EAT`,
          after: "Schedule deleted",
          requireCosign: true,
          excludedSigner: account.name,
          reasonPlaceholder: "e.g. Replaced by unified monthly board pack",
          submitLabel: "Delete schedule",
        }}
        onSubmit={(reason, cosigner) => {
          if (actions.deleteSchedule(sch.id, reason, cosigner ?? "—")) {
            toast.push({ tone: "warning", title: "Schedule deleted", msg: `${sch.name} · 4-eyes co-signed` });
          }
          nav.close();
        }}
      />
    );
  }

  if (preset && kind === "delete-preset" && perms.builder) {
    return (
      <ConfirmFlow
        open
        onClose={nav.close}
        config={{
          title: "Remove saved preset",
          icon: "bi-trash3",
          tone: "red",
          entity: preset.name,
          before: `${preset.dataset} preset`,
          after: "Removed from builder presets",
          reasonPlaceholder: "e.g. Superseded by quarterly template",
          submitLabel: "Remove preset",
        }}
        onSubmit={(reason) => {
          if (actions.deletePreset(preset.id, reason)) {
            toast.push({ tone: "warning", title: "Preset removed", msg: preset.name });
          }
          nav.close();
        }}
      />
    );
  }

  return null;
}
