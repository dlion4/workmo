"use client";

import Link from "@/compat/link";
import { useMemo, useState } from "react";
import { CountUp } from "@/job-dashboard/components/ui/count-up";
import { useToast } from "@/job-dashboard/components/ui/toast";
import { chipStyle, kes } from "@/job-dashboard/lib/format";
import {
  depositDestinationMeta,
  depositRailSpecs,
  depositStatusMeta,
  type DepositDestination,
  type DepositRail,
  type DepositRailSpec,
  type DepositRecord,
  type ScheduledDeposit,
} from "@/job-dashboard/data/deposits";
import type { DepositsBundle } from "@/job-dashboard/services/deposits";
import {
  CancelScheduleModal,
  ConfirmPendingModal,
  CreateScheduledDepositWizard,
  DepositDetailDrawer,
  DepositReceiptModal,
  DepositWizard,
  DepositsFilterDrawer,
  DestinationInstructionsModal,
  ExportDepositsModal,
  HelpDepositsModal,
  ProofUploadModal,
  RailDetailModal,
  RetryDepositModal,
  SalaryRedirectWizard,
  ScheduleDetailModal,
  ShareInstructionsModal,
} from "@/job-dashboard/components/finance/deposits-overlays";

const statusTone = (s: string) => depositStatusMeta[s as keyof typeof depositStatusMeta]?.tone ?? "--app-saved";

function isFeb2025(at: string) {
  return at.includes("Feb 2025");
}
function isToday(at: string) {
  return at.startsWith("02 Feb 2025");
}

export function DepositsPage({ bundle }: { bundle: DepositsBundle }) {
  const toast = useToast();
  const [records, setRecords] = useState<DepositRecord[]>(bundle.records);
  const [schedules, setSchedules] = useState<ScheduledDeposit[]>(bundle.schedules);
  const [salaryRedirect, setSalaryRedirect] = useState(bundle.salaryRedirect);
  const [flashId, setFlashId] = useState<string | null>(null);

  // filters
  const [statusFilter, setStatusFilter] = useState<DepositRecord["status"] | "all">("all");
  const [railFilter, setRailFilter] = useState<DepositRail | "all">("all");
  const [destFilter, setDestFilter] = useState<DepositDestination | "all">("all");
  const [query, setQuery] = useState("");

  // overlays
  const [wizardOpen, setWizardOpen] = useState(false);
  const [wizardDest, setWizardDest] = useState<DepositDestination>("wallet");
  const [wizardRail, setWizardRail] = useState<DepositRail>("mpesa-stk");
  const [wizardAmount, setWizardAmount] = useState<number>(5000);
  const [detailRecord, setDetailRecord] = useState<DepositRecord | null>(null);
  const [railModal, setRailModal] = useState<{ rail: DepositRailSpec; destination: DepositDestination } | null>(null);
  const [salaryOpen, setSalaryOpen] = useState(false);
  const [scheduleWizardOpen, setScheduleWizardOpen] = useState(false);
  const [scheduleDetail, setScheduleDetail] = useState<ScheduledDeposit | null>(null);
  const [cancelScheduleTarget, setCancelScheduleTarget] = useState<ScheduledDeposit | null>(null);
  const [retryTarget, setRetryTarget] = useState<DepositRecord | null>(null);
  const [confirmTarget, setConfirmTarget] = useState<DepositRecord | null>(null);
  const [filterOpen, setFilterOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [receiptTarget, setReceiptTarget] = useState<DepositRecord | null>(null);
  const [shareDest, setShareDest] = useState<DepositDestination | null>(null);
  const [helpOpen, setHelpOpen] = useState(false);
  const [proofTarget, setProofTarget] = useState<DepositRecord | null>(null);
  const [instructionsDest, setInstructionsDest] = useState<DepositDestination | null>(null);

  const pulse = (id: string) => {
    setFlashId(id);
    window.setTimeout(() => setFlashId((cur) => (cur === id ? null : cur)), 950);
  };

  const kpis = useMemo(() => {
    const monthConfirmed = records.filter((r) => r.status === "confirmed" && isFeb2025(r.at));
    const depositedThisMonth = monthConfirmed.reduce((s, r) => s + r.netKes, 0);
    const pending = records.filter((r) => r.status === "pending" || r.status === "initiated");
    const pendingKes = pending.reduce((s, r) => s + r.amountKes, 0);
    const confirmedToday = records.filter((r) => r.status === "confirmed" && isToday(r.at));
    const confirmedTodayKes = confirmedToday.reduce((s, r) => s + r.netKes, 0);
    const failed = records.filter((r) => r.status === "failed");
    return {
      depositedThisMonth,
      monthCount: monthConfirmed.length,
      pendingCount: pending.length,
      pendingKes,
      confirmedTodayCount: confirmedToday.length,
      confirmedTodayKes,
      failedCount: failed.length,
    };
  }, [records]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return records.filter((r) => {
      if (statusFilter !== "all" && r.status !== statusFilter) return false;
      if (railFilter !== "all" && r.rail !== railFilter) return false;
      if (destFilter !== "all" && r.destination !== destFilter) return false;
      if (q && !`${r.ref} ${r.counterparty} ${r.railLabel} ${r.channelRef} ${r.note} ${r.ledgerRef}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [records, statusFilter, railFilter, destFilter, query]);

  const failedRecords = useMemo(() => records.filter((r) => r.status === "failed"), [records]);

  const openWizard = (dest: DepositDestination = "wallet", rail?: DepositRail, amount?: number) => {
    setWizardDest(dest);
    setWizardRail(rail ?? (dest === "virtual" ? "bank-eft" : "mpesa-stk"));
    setWizardAmount(amount ?? 5000);
    setWizardOpen(true);
  };

  const handleCreated = (record: DepositRecord) => {
    setRecords((cur) => [record, ...cur]);
    pulse(record.id);
  };

  const handleConfirmed = (record: DepositRecord) => {
    setRecords((cur) => cur.map((r) => (r.id === record.id ? record : r)));
    setDetailRecord((cur) => (cur?.id === record.id ? record : cur));
    pulse(record.id);
  };

  const handleRetried = (newRecord: DepositRecord) => {
    setRecords((cur) => {
      const next = cur.map((r) =>
        r.status === "failed" && r.rail === newRecord.rail && r.amountKes === newRecord.amountKes && r.canRetry
          ? { ...r, canRetry: false, failureAction: `Retried as ${newRecord.ref}.` }
          : r,
      );
      return [newRecord, ...next];
    });
    pulse(newRecord.id);
  };

  const handleScheduleCreated = (s: ScheduledDeposit) => {
    setSchedules((cur) => [s, ...cur]);
  };

  const handleScheduleToggle = async (s: ScheduledDeposit) => {
    const nextStatus = s.status === "active" ? "paused" : "active";
    setSchedules((cur) => cur.map((x) => (x.id === s.id ? { ...x, status: nextStatus, nextRun: nextStatus === "paused" ? "Paused by member" : x.nextRun } : x)));
    try {
      await fetch("/api/finance/deposits/scheduled", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: s.id, status: nextStatus }) });
    } catch {
      // session state is fine
    }
    toast.push(`${s.title} ${nextStatus}.`, "info");
  };

  const activeFilterCount = [statusFilter !== "all", railFilter !== "all", destFilter !== "all"].filter(Boolean).length;

  return (
    <div className="page-fin-deposits">
      {/* S1 — HEADER + KPI */}
      <section className="wm-section wm-reveal wm-dep-hero" aria-labelledby="f7-heading">
        <div className="wm-dep-hero-grid">
          <div>
            <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
              <span className="wm-label" style={{ color: "var(--brand-secondary)" }}>F-7 · Deposits</span>
              <span className="wm-chip wm-chip--neutral">{bundle.source === "database" ? "Ledger-synced" : "Cached"} · {bundle.syncedAt.replace(" · ", " ")}</span>
              <span className="wm-sim-badge">RAILS SIMULATED</span>
            </div>
            <h1 id="f7-heading" style={{ fontSize: "clamp(1.6rem, 3vw, 2.2rem)", margin: "0 0 8px" }}>
              Fund your account
            </h1>
            <p className="wm-muted mb-3" style={{ maxWidth: "56ch", fontSize: "0.875rem" }}>
              M-Pesa STK, bank EFT, cash agent, salary redirect, or member P2P — into your Workmo Wallet or Equity Virtual Account.
            </p>
            <div className="d-flex flex-wrap gap-2">
              <button type="button" className="wm-btn wm-btn--primary" onClick={() => openWizard("wallet", "mpesa-stk")}>
                <i className="bi bi-plus-lg" aria-hidden="true" /> New deposit
              </button>
              <button type="button" className="wm-btn wm-btn--outline" onClick={() => setInstructionsDest("wallet")}>
                <i className="bi bi-qr-code" aria-hidden="true" /> Paybill &amp; instructions
              </button>
              <button type="button" className="wm-btn wm-btn--ghost" onClick={() => setHelpOpen(true)}>
                <i className="bi bi-question-circle" aria-hidden="true" /> How it works
              </button>
            </div>
          </div>

          <div className="wm-dep-kpi-panel">
            <div className="row g-2">
              <div className="col-6">
                <div className="wm-kpi">
                  <div className="wm-kpi-label">Deposited this month</div>
                  <div className="wm-kpi-value" style={{ fontSize: "1.2rem", color: "var(--brand-secondary)" }}>
                    <CountUp value={kpis.depositedThisMonth} prefix="KES " />
                  </div>
                  <div className="wm-kpi-note">{kpis.monthCount} confirmed</div>
                </div>
              </div>
              <div className="col-6">
                <div className="wm-kpi">
                  <div className="wm-kpi-label">Pending</div>
                  <div className="wm-kpi-value" style={{ fontSize: "1.2rem", color: "var(--brand-warning)" }}>
                    <CountUp value={kpis.pendingKes} prefix="KES " />
                  </div>
                  <div className="wm-kpi-note">{kpis.pendingCount} awaiting confirmation</div>
                </div>
              </div>
              <div className="col-6">
                <div className="wm-kpi">
                  <div className="wm-kpi-label">Confirmed today</div>
                  <div className="wm-kpi-value" style={{ fontSize: "1.2rem" }}>
                    <CountUp value={kpis.confirmedTodayKes} prefix="KES " />
                  </div>
                  <div className="wm-kpi-note">{kpis.confirmedTodayCount} posted today</div>
                </div>
              </div>
              <div className="col-6">
                <div className="wm-kpi">
                  <div className="wm-kpi-label">Failed (needs action)</div>
                  <div className="wm-kpi-value" style={{ fontSize: "1.2rem", color: kpis.failedCount ? "var(--brand-danger)" : "var(--text-secondary)" }}>
                    <CountUp value={kpis.failedCount} />
                  </div>
                  <div className="wm-kpi-note">{kpis.failedCount ? "Retry from Failed recovery" : "All clear"}</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* S2 — DEPOSIT WIZARD ENTRY */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="f7-wizard">
        <div className="wm-section-head">
          <div>
            <h2 className="wm-section-title" id="f7-wizard">
              <i className="bi bi-lightning-charge" aria-hidden="true" style={{ color: "var(--brand-accent)" }} />
              Quick deposit
            </h2>
            <p className="wm-section-sub">Pick a rail and fund your wallet or virtual account in 5 steps.</p>
          </div>
          <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => openWizard()}>
            Open deposit wizard <i className="bi bi-arrow-right" aria-hidden="true" />
          </button>
        </div>

        <div className="row g-2 wm-stagger">
          {bundle.rails.map((r) => (
            <div className="col-6 col-md-4 col-xl" key={r.rail}>
              <button
                type="button"
                className="wm-quick-tile wm-hover-lift"
                onClick={() => openWizard(r.destinations[0], r.rail)}
              >
                <i className={`bi ${r.icon}`} style={{ color: `var(${r.tone})` }} aria-hidden="true" />
                <strong>{r.label}</strong>
                <small>{r.eta}</small>
              </button>
            </div>
          ))}
        </div>

        <div className="wm-dep-quick-amounts mt-3">
          <span className="wm-label">Quick amounts</span>
          <div className="d-flex flex-wrap gap-2">
            {[1000, 2500, 5000, 10000, 25000, 50000].map((v) => (
              <button key={v} type="button" className="wm-btn wm-btn--outline wm-btn--sm wm-num" onClick={() => openWizard("wallet", "mpesa-stk", v)}>
                {kes(v)}
              </button>
            ))}
          </div>
          <span className="wm-muted" style={{ fontSize: "0.6875rem" }}>Opens M-Pesa STK to wallet — change rail/amount inside.</span>
        </div>
      </section>

      {/* S3 — RAIL MATRIX */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="f7-rails">
        <div className="wm-section-head">
          <div>
            <h2 className="wm-section-title" id="f7-rails">
              <i className="bi bi-grid-3x3-gap" aria-hidden="true" style={{ color: "var(--brand-primary)" }} />
              Rail matrix
            </h2>
            <p className="wm-section-sub">Available rails per destination with fees, ETAs, caps, and capability status.</p>
          </div>
        </div>

        <div className="row g-3">
          {(["wallet", "virtual"] as DepositDestination[]).map((dest) => {
            const meta = depositDestinationMeta[dest];
            const rails = bundle.rails.filter((r) => r.destinations.includes(dest));
            return (
              <div className="col-12 col-xl-6" key={dest}>
                <div className="wm-card p-3 h-100">
                  <div className="d-flex align-items-center gap-2 mb-3">
                    <i className={`bi ${meta.icon}`} style={{ color: "var(--brand-primary)", fontSize: "1.1rem" }} aria-hidden="true" />
                    <div>
                      <strong style={{ fontSize: "0.9375rem" }}>{meta.label}</strong>
                      <div className="wm-num wm-muted" style={{ fontSize: "0.6875rem" }}>{meta.account}</div>
                    </div>
                    <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm ms-auto" onClick={() => setInstructionsDest(dest)}>
                      <i className="bi bi-info-circle" aria-hidden="true" /> Details
                    </button>
                  </div>
                  <div className="d-flex flex-column gap-2">
                    {rails.map((r) => (
                      <button key={r.rail} type="button" className="wm-rail-row text-start" onClick={() => setRailModal({ rail: r, destination: dest })}>
                        <i className={`bi ${r.icon}`} style={{ color: `var(${r.tone})` }} aria-hidden="true" />
                        <div className="flex-grow-1" style={{ minWidth: 0 }}>
                          <div className="d-flex align-items-center gap-2 flex-wrap">
                            <strong style={{ fontSize: "0.8125rem" }}>{r.label}</strong>
                            <span className="wm-sim-badge">{r.badge}</span>
                          </div>
                          <div className="wm-muted" style={{ fontSize: "0.6875rem" }}>{r.eta} · {r.feeLabel} · cap {kes(r.maxKes)}</div>
                        </div>
                        <i className="bi bi-chevron-right wm-muted" aria-hidden="true" />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* S4 — DEPOSITS TABLE */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="f7-table">
        <div className="wm-section-head">
          <div>
            <h2 className="wm-section-title" id="f7-table">
              <i className="bi bi-table" aria-hidden="true" style={{ color: "var(--brand-primary)" }} />
              Deposits
            </h2>
            <p className="wm-section-sub">{filtered.length} of {records.length} records · click a row for lifecycle, ledger &amp; proof.</p>
          </div>
          <div className="d-flex flex-wrap gap-2">
            <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setFilterOpen(true)}>
              <i className="bi bi-funnel" aria-hidden="true" /> Filter{activeFilterCount ? ` (${activeFilterCount})` : ""}
            </button>
            <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => setExportOpen(true)}>
              <i className="bi bi-download" aria-hidden="true" /> Export
            </button>
          </div>
        </div>

        <div className="d-flex flex-wrap gap-2 mb-3">
          <input className="form-control" style={{ maxWidth: 300 }} placeholder="Search ref, counterparty, channel…" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search deposits" />
          {(["all", "confirmed", "pending", "failed"] as const).map((s) => (
            <button key={s} type="button" className={`wm-btn wm-btn--sm ${statusFilter === s ? "wm-btn--navy" : "wm-btn--outline"}`} onClick={() => setStatusFilter(s)}>
              {s === "all" ? "All" : depositStatusMeta[s].label}
            </button>
          ))}
        </div>

        <div className="table-responsive">
          <table className="wm-table align-middle">
            <caption className="visually-hidden">Deposit records</caption>
            <thead>
              <tr>
                <th scope="col">Date (EAT)</th>
                <th scope="col">Destination</th>
                <th scope="col">Rail</th>
                <th scope="col">Amount</th>
                <th scope="col">Fee</th>
                <th scope="col">Ref</th>
                <th scope="col">Status</th>
                <th scope="col">Ledger</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((r) => {
                const st = depositStatusMeta[r.status];
                return (
                  <tr key={r.id} className={`${r.id === flashId ? "wm-flash-received " : ""}wm-dep-row`} onClick={() => setDetailRecord(r)}>
                    <td data-label="Date (EAT)" className="wm-num" style={{ fontSize: "0.75rem" }}>{r.at}</td>
                    <td data-label="Destination" style={{ fontSize: "0.75rem" }}>{depositDestinationMeta[r.destination].label}</td>
                    <td data-label="Rail"><span className="wm-chip wm-chip--neutral">{r.railLabel}</span></td>
                    <td data-label="Amount" className="wm-num" style={{ fontWeight: 700, color: "var(--brand-secondary)" }}>+{kes(r.amountKes)}</td>
                    <td data-label="Fee" className="wm-num wm-muted">{kes(r.feeKes)}</td>
                    <td data-label="Ref" className="wm-num" style={{ fontSize: "0.75rem" }}>{r.ref}</td>
                    <td data-label="Status">
                      <span className={`wm-chip wm-chip--dot${r.status === "pending" ? " wm-pulse" : ""}`} style={chipStyle(st.tone)}>{st.label}</span>
                    </td>
                    <td data-label="Ledger" className="wm-num" style={{ fontSize: "0.6875rem" }}>{r.ledgerRef}</td>
                    <td data-label="Actions">
                      <div className="d-flex gap-1 justify-content-end" onClick={(e) => e.stopPropagation()}>
                        <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setDetailRecord(r)}>View</button>
                        {r.status === "failed" && r.canRetry ? <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => setRetryTarget(r)}>Retry</button> : null}
                        {r.status === "pending" ? <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setConfirmTarget(r)}>Confirm</button> : null}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 ? (
                <tr><td colSpan={9} data-label=""><div className="text-center py-4"><p className="mb-2 wm-muted">No deposits match those filters.</p><button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => { setStatusFilter("all"); setRailFilter("all"); setDestFilter("all"); setQuery(""); }}>Reset filters</button></div></td></tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </section>

      {/* S6 — SALARY REDIRECT SETUP */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="f7-salary">
        <div className="wm-section-head">
          <div>
            <h2 className="wm-section-title" id="f7-salary">
              <i className="bi bi-building-check" aria-hidden="true" style={{ color: "var(--brand-accent)" }} />
              Salary redirect
            </h2>
            <p className="wm-section-sub">Route employer payroll into your WORKMO account and auto-sweep repayments.</p>
          </div>
          <div className="d-flex flex-wrap gap-2">
            <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => setSalaryOpen(true)}>
              <i className="bi bi-plus-lg" aria-hidden="true" /> {salaryRedirect.status === "confirmed" ? "Update mandate" : "Set up redirect"}
            </button>
            <Link href="/finance/account" className="wm-btn wm-btn--ghost wm-btn--sm">Virtual account (F-4) <i className="bi bi-arrow-right" aria-hidden="true" /></Link>
          </div>
        </div>

        <div className="wm-card p-3">
          <div className="d-flex flex-wrap align-items-center gap-2 mb-2">
            <strong style={{ fontSize: "0.9375rem" }}>{salaryRedirect.employer}</strong>
            <span className="wm-muted" style={{ fontSize: "0.75rem" }}>{salaryRedirect.role} · {salaryRedirect.country}</span>
            <span className={`wm-chip wm-chip--dot ms-auto`} style={chipStyle(salaryRedirect.status === "confirmed" ? "--brand-secondary" : salaryRedirect.status === "paused" ? "--app-saved" : "--brand-warning")}>
              {salaryRedirect.status.replace("-", " ")}
            </span>
          </div>
          <div className="row g-2">
            <div className="col-6 col-md-3"><div className="wm-label">Share</div><div className="wm-num" style={{ fontWeight: 700 }}>{salaryRedirect.sharePct}% ({kes(salaryRedirect.expectedKes)})</div></div>
            <div className="col-6 col-md-3"><div className="wm-label">Payday</div><div style={{ fontWeight: 600, fontSize: "0.875rem" }}>{salaryRedirect.payday}</div></div>
            <div className="col-6 col-md-3"><div className="wm-label">Destination</div><div style={{ fontWeight: 600, fontSize: "0.875rem" }}>{salaryRedirect.destinationLabel}</div></div>
            <div className="col-6 col-md-3"><div className="wm-label">Auto-repay</div><div style={{ fontWeight: 600, fontSize: "0.875rem", color: salaryRedirect.autoRepay ? "var(--brand-secondary)" : "var(--text-secondary)" }}>{salaryRedirect.autoRepay ? "Enabled" : "Off"}</div></div>
          </div>
          <div className="wm-muted mt-2" style={{ fontSize: "0.6875rem" }}>Mandate {salaryRedirect.ref} · employer confirmation {salaryRedirect.status === "confirmed" ? "received" : "pending"} (SIMULATED).</div>
        </div>
      </section>

      {/* S7 — SCHEDULED DEPOSITS */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="f7-scheduled">
        <div className="wm-section-head">
          <div>
            <h2 className="wm-section-title" id="f7-scheduled">
              <i className="bi bi-calendar-event" aria-hidden="true" style={{ color: "var(--brand-accent)" }} />
              Scheduled deposits
            </h2>
            <p className="wm-section-sub">Recurring top-ups and salary redirects · {schedules.length} rules.</p>
          </div>
          <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => setScheduleWizardOpen(true)}>
            <i className="bi bi-plus-lg" aria-hidden="true" /> New schedule
          </button>
        </div>

        <div className="table-responsive">
          <table className="wm-table align-middle">
            <caption className="visually-hidden">Scheduled recurring deposits</caption>
            <thead>
              <tr>
                <th scope="col">Schedule</th>
                <th scope="col">Destination</th>
                <th scope="col">Rail</th>
                <th scope="col">Amount</th>
                <th scope="col">Cadence</th>
                <th scope="col">Next run</th>
                <th scope="col">Status</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {schedules.map((s) => (
                <tr key={s.id}>
                  <td data-label="Schedule">
                    <div style={{ fontWeight: 600, fontSize: "0.8125rem" }}>{s.title}</div>
                    <div className="wm-num wm-muted" style={{ fontSize: "0.6875rem" }}>{s.ref} · {s.runsCompleted} runs</div>
                  </td>
                  <td data-label="Destination" style={{ fontSize: "0.75rem" }}>{depositDestinationMeta[s.destination].label}</td>
                  <td data-label="Rail"><span className="wm-chip wm-chip--neutral">{s.railLabel}</span></td>
                  <td data-label="Amount" className="wm-num" style={{ fontWeight: 700 }}>{kes(s.amountKes)}</td>
                  <td data-label="Cadence" style={{ fontSize: "0.75rem" }}>{s.cadence}</td>
                  <td data-label="Next run" className="wm-num" style={{ fontSize: "0.75rem" }}>{s.nextRun}</td>
                  <td data-label="Status"><span className="wm-chip wm-chip--dot" style={chipStyle(s.status === "active" ? "--brand-secondary" : "--app-saved")}>{s.status}</span></td>
                  <td data-label="Actions">
                    <div className="d-flex gap-1 justify-content-end">
                      <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => void handleScheduleToggle(s)}>{s.status === "active" ? "Pause" : "Resume"}</button>
                      <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => setScheduleDetail(s)}>Inspect</button>
                    </div>
                  </td>
                </tr>
              ))}
              {schedules.length === 0 ? (
                <tr><td colSpan={8} data-label=""><div className="text-center py-4"><p className="mb-2 wm-muted">No scheduled deposits yet.</p><button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => setScheduleWizardOpen(true)}>Create schedule</button></div></td></tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </section>

      {/* S8 — FAILED RECOVERY */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="f7-failed">
        <div className="wm-section-head">
          <div>
            <h2 className="wm-section-title" id="f7-failed">
              <i className="bi bi-exclamation-triangle" aria-hidden="true" style={{ color: "var(--brand-danger)" }} />
              Failed recovery
            </h2>
            <p className="wm-section-sub">Stuck or failed deposits with a clear reason and a one-click retry.</p>
          </div>
          <Link href="/finance/support" className="wm-btn wm-btn--outline wm-btn--sm">Broker support <i className="bi bi-arrow-right" aria-hidden="true" /></Link>
        </div>

        {failedRecords.length === 0 ? (
          <div className="wm-card p-4 text-center" style={{ background: "var(--surface-2)" }}>
            <i className="bi bi-check-circle-fill" style={{ color: "var(--brand-secondary)", fontSize: "1.5rem" }} aria-hidden="true" />
            <p className="mb-0 mt-2 wm-muted">No failed deposits. All rails clear.</p>
          </div>
        ) : (
          <div className="row g-3">
            {failedRecords.map((r) => (
              <div className="col-12 col-lg-6" key={r.id}>
                <div className="wm-card p-3 h-100" style={{ borderLeft: "4px solid var(--brand-danger)" }}>
                  <div className="d-flex flex-wrap align-items-center gap-2">
                    <span className="wm-num" style={{ fontWeight: 700 }}>{r.ref}</span>
                    <span className="wm-chip wm-chip--dot" style={chipStyle("--brand-danger")}>Failed</span>
                    <span className="wm-num ms-auto" style={{ fontWeight: 700 }}>{kes(r.amountKes)}</span>
                  </div>
                  <div className="wm-muted mt-1" style={{ fontSize: "0.75rem" }}>{r.railLabel} · {r.destinationLabel} · {r.at}</div>
                  <div className="mt-2" style={{ fontSize: "0.8125rem", fontWeight: 600 }}>{r.failureReason ?? "Unknown failure."}</div>
                  {r.failureAction ? <div className="wm-muted mt-1" style={{ fontSize: "0.75rem" }}>{r.failureAction}</div> : null}
                  <div className="d-flex flex-wrap gap-2 mt-3">
                    {r.canRetry ? <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => setRetryTarget(r)}>Retry deposit</button> : <span className="wm-chip wm-chip--neutral">Retry created</span>}
                    <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setDetailRecord(r)}>View details</button>
                    <Link href="/finance/support" className="wm-btn wm-btn--ghost wm-btn--sm">Support</Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Overlays */}
      <DepositWizard open={wizardOpen} onClose={() => setWizardOpen(false)} initialDestination={wizardDest} initialRail={wizardRail} initialAmountKes={wizardAmount} onCreated={handleCreated} />
      <DepositDetailDrawer open={Boolean(detailRecord)} onClose={() => setDetailRecord(null)} record={detailRecord} onRetry={(r) => { setDetailRecord(null); setRetryTarget(r); }} onConfirm={(r) => { setDetailRecord(null); setConfirmTarget(r); }} onReceipt={(r) => setReceiptTarget(r)} onProof={(r) => setProofTarget(r)} />
      <RailDetailModal open={Boolean(railModal)} onClose={() => setRailModal(null)} rail={railModal?.rail ?? null} destination={railModal?.destination ?? "wallet"} onUse={(rail, dest) => { setRailModal(null); openWizard(dest, rail); }} />
      <SalaryRedirectWizard open={salaryOpen} onClose={() => setSalaryOpen(false)} initial={salaryRedirect} onSaved={(next) => setSalaryRedirect((cur) => ({ ...cur, ...next }))} />
      <CreateScheduledDepositWizard open={scheduleWizardOpen} onClose={() => setScheduleWizardOpen(false)} onCreated={handleScheduleCreated} />
      <ScheduleDetailModal open={Boolean(scheduleDetail)} onClose={() => setScheduleDetail(null)} schedule={scheduleDetail} onToggle={(s) => { void handleScheduleToggle(s); setScheduleDetail((cur) => cur && cur.id === s.id ? { ...cur, status: s.status === "active" ? "paused" : "active" } : cur); }} />
      <RetryDepositModal open={Boolean(retryTarget)} onClose={() => setRetryTarget(null)} record={retryTarget} onRetried={handleRetried} />
      <ConfirmPendingModal open={Boolean(confirmTarget)} onClose={() => setConfirmTarget(null)} record={confirmTarget} onConfirmed={handleConfirmed} />
      <DepositsFilterDrawer open={filterOpen} onClose={() => setFilterOpen(false)} status={statusFilter} rail={railFilter} destination={destFilter} onChange={(v) => { setStatusFilter(v.status); setRailFilter(v.rail); setDestFilter(v.destination); }} onReset={() => { setStatusFilter("all"); setRailFilter("all"); setDestFilter("all"); setQuery(""); }} resultCount={filtered.length} />
      <ExportDepositsModal open={exportOpen} onClose={() => setExportOpen(false)} count={filtered.length} />
      <DepositReceiptModal open={Boolean(receiptTarget)} onClose={() => setReceiptTarget(null)} record={receiptTarget} />
      <ShareInstructionsModal open={Boolean(shareDest)} onClose={() => setShareDest(null)} destination={shareDest ?? "wallet"} />
      <HelpDepositsModal open={helpOpen} onClose={() => setHelpOpen(false)} />
      <ProofUploadModal open={Boolean(proofTarget)} onClose={() => setProofTarget(null)} record={proofTarget} />
      <DestinationInstructionsModal open={Boolean(instructionsDest)} onClose={() => setInstructionsDest(null)} destination={instructionsDest ?? "wallet"} onCopy={(label, value) => { navigator.clipboard?.writeText(value); toast.push(`${label} copied.`, "success"); }} onSimulate={() => { setInstructionsDest(null); openWizard(instructionsDest ?? "wallet", "mpesa-stk"); }} />
      <CancelScheduleModal open={Boolean(cancelScheduleTarget)} onClose={() => setCancelScheduleTarget(null)} schedule={cancelScheduleTarget} onCancelled={(s) => { void handleScheduleToggle(s); }} />
    </div>
  );
}
