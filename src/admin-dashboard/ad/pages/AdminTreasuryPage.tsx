import { useEffect, useMemo, useState } from "react";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { useAdminState } from "../services/stateStore";
import { StatCard } from "../components/shared/StatCard";
import { ProgressRing } from "../components/shared/ProgressRing";
import { SimulatedBadge, SeverityBadge } from "../components/shared/Badges";
import { ActionsMenu } from "../components/shared/ActionsMenu";
import { treasuryFlowSeed, type TreasuryMovement } from "../data/ad8MockData";
import { kes, kesCompact, fmtDate, relativeTime, toCsv, triggerDownload } from "../utils/format";

interface AdminTreasuryPageProps {
  onOpenOverlay: (overlayKey: string, params?: Record<string, string>) => void;
  onNavigate: (path: string) => void;
}

type QueueTab = "all" | "deposit" | "withdrawal" | "transfer";
type VacTab = "all" | "active" | "frozen";

const RAIL_CHIP: Record<string, string> = { mpesa: "wm-chip--success", bank: "wm-chip--primary", virtual: "wm-chip--purple", internal: "wm-chip--slate" };
const STATUS_CHIP: Record<string, string> = { pending: "wm-chip--warning", settled: "wm-chip--success", rejected: "wm-chip--danger", failed: "wm-chip--sos" };

export function AdminTreasuryPage({ onOpenOverlay, onNavigate }: AdminTreasuryPageProps) {
  const {
    treasuryMovements,
    partnerBanks,
    reconBreaks,
    floatLines,
    virtualAccounts,
    stats,
    roleMeta,
    can,
    flashMap,
    refreshPartnerBank,
    resolveReconBreak,
    addToast,
  } = useAdminState();

  const [queueTab, setQueueTab] = useState<QueueTab>("all");
  const [vacTab, setVacTab] = useState<VacTab>("all");
  const [flowScope, setFlowScope] = useState<"all" | "deposits" | "withdrawals">("all");

  useEffect(() => {
    document.title = "WORKMO — AD-8 Wallet & Treasury";
  }, []);

  const scopeOk = can("view:finance");
  const canDecide = can("approve:loans");
  const canPay = can("pay:commissions");
  const canExport = can("export:audit");

  // eslint-disable-next-line react-hooks/purity -- Date.now() filter in useMemo (zip original)
  const today = useMemo(() => treasuryMovements.filter((t) => Date.now() - new Date(t.createdAt).getTime() < 24 * 3600_000), [treasuryMovements]);

  // S1 & S2 metrics
  const metrics = useMemo(() => {
    const pending = treasuryMovements.filter((t) => t.status === "pending");
    const pendingKes = pending.reduce((s, t) => s + t.amountKes, 0);
    const depToday = today.filter((t) => t.kind === "deposit" && t.status === "settled").reduce((s, t) => s + t.amountKes, 0);
    const wdrToday = today.filter((t) => t.kind === "withdrawal" && t.status === "settled").reduce((s, t) => s + t.amountKes, 0);
    const trfToday = today.filter((t) => t.kind === "transfer" && t.status === "settled").reduce((s, t) => s + t.amountKes, 0);
    const bankTotal = partnerBanks.reduce((s, b) => s + b.statementBalanceKes, 0);
    const openBreaks = reconBreaks.filter((r) => r.state === "open").length;
    const floatAvail = floatLines.reduce((s, f) => s + f.availableKes, 0);
    const floatCommitted = floatLines.reduce((s, f) => s + f.committedKes, 0);
    const utilPct = floatAvail > 0 ? (floatCommitted / floatAvail) * 100 : 0;
    const lowFloat = floatLines.filter((f) => f.availableKes - f.committedKes <= f.floorKes);
    const drift = partnerBanks.filter((b) => b.syncStatus !== "SYNCED").length;
    return { pending: pending.length, pendingKes, depToday, wdrToday, trfToday, bankTotal, openBreaks, floatAvail, floatCommitted, utilPct, lowFloat, drift };
  }, [treasuryMovements, partnerBanks, reconBreaks, floatLines, today]);

  // S3 queue
  const queue = useMemo(
    () =>
      treasuryMovements
        .filter((t) => queueTab === "all" || t.kind === queueTab)
        .sort((a, b) => (a.status === "pending" ? 0 : 1) - (b.status === "pending" ? 0 : 1) || new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()),
    [treasuryMovements, queueTab]
  );

  const movementActions = (t: TreasuryMovement) => [
    { label: "Open settlement decision", icon: "bi-shield-check", tone: "success" as const, hidden: !canDecide || t.status !== "pending", onClick: () => onOpenOverlay("treasury-decision", { id: t.id, decision: "settle" }) },
    { label: "Reject movement…", icon: "bi-x-circle", tone: "danger" as const, hidden: !canDecide || t.status !== "pending", onClick: () => onOpenOverlay("treasury-decision", { id: t.id, decision: "reject" }) },
    { label: "Open member wallet", icon: "bi-person-badge", separatorBefore: true, hidden: !can("view:clients"), onClick: () => onOpenOverlay("client-detail", { id: t.memberId }) },
  ];

  // S4 virtual accounts
  const vacRows = useMemo(
    () => virtualAccounts.filter((v) => vacTab === "all" || (vacTab === "active" ? v.status === "active" : v.status === "frozen")),
    [virtualAccounts, vacTab]
  );

  // S8 flow chart
  const flowData = useMemo(
    () => treasuryFlowSeed.map((d) => ({ ...d, net: d.deposits - d.withdrawals })),
    []
  );

  const exportMovementsCsv = () => {
    const csv = toCsv(
      treasuryMovements.map((t) => ({
        id: t.id,
        kind: t.kind,
        member: t.memberName,
        memberId: t.memberId,
        counterparty: t.counterparty,
        rail: t.rail,
        amountKes: t.amountKes,
        feeKes: t.feeKes,
        status: t.status,
        createdAt: fmtDate(t.createdAt),
        decidedBy: t.decidedBy || "",
      }))
    );
    triggerDownload("workmo-treasury-movements-ad8.csv", csv, "text/csv;charset=utf-8;");
    addToast("success", "Movements CSV Exported", `Downloaded ${treasuryMovements.length} treasury movements.`);
  };

  const exportReconCsv = () => {
    const csv = toCsv(
      reconBreaks.map((r) => ({ id: r.id, rail: r.rail, description: r.description, amountKes: r.amountKes, state: r.state, detectedAt: fmtDate(r.detectedAt) }))
    );
    triggerDownload("workmo-reconciliation-ad8.csv", csv, "text/csv;charset=utf-8;");
    addToast("success", "Reconciliation Report Exported", `Downloaded ${reconBreaks.length} reconciliation rows.`);
  };

  return (
    <div className="page-admin-treasury">
      {scopeOk && (
        /* S1 — Treasury State Ribbon */
        <section className="wm-tre-ribbon" aria-label="Treasury state ribbon">
          <div className="wm-tre-ribbon-inner">
            <div className="d-flex align-items-center gap-2">
              <span className="wm-live-dot wm-pulse" />
              <span className="wm-fs-label wm-text-primary">S1 · Treasury State</span>
              <span className="wm-fs-xs wm-text-muted d-none d-sm-inline">Partner banks · Daraja · Virtual custody · EAT</span>
            </div>
            <div className="wm-tre-pills">
              <button type="button" className="wm-tre-pill" onClick={() => onNavigate("/admin/finance")}>
                <i className="bi bi-safe2-fill wm-text-brand" />
                <span className="wm-text-tertiary">Wallet pool</span>
                <strong className="wm-mono">{kesCompact(stats.walletPoolKes)}</strong>
              </button>
              <button type="button" className="wm-tre-pill" onClick={() => onNavigate("/admin/treasury")}>
                <i className="bi bi-bank wm-text-success" />
                <span className="wm-text-tertiary">Partner-bank</span>
                <strong className="wm-mono">{kesCompact(metrics.bankTotal)}</strong>
              </button>
              <button type="button" className="wm-tre-pill" onClick={() => onNavigate("/admin/treasury")}>
                <i className="bi bi-wallet2 wm-text-purple" />
                <span className="wm-text-tertiary">Virtual accts</span>
                <strong className="wm-num">{virtualAccounts.length} held</strong>
              </button>
              <button
                type="button"
                className={`wm-tre-pill ${metrics.pending > 0 ? "wm-tre-pill--warn" : ""}`}
                onClick={() => setQueueTab("all")}
              >
                <i className="bi bi-hourglass-split" />
                <span>Pending settlements</span>
                <strong className="wm-num">{metrics.pending} · {kesCompact(metrics.pendingKes)}</strong>
              </button>
              <button type="button" className="wm-tre-pill" onClick={() => onOpenOverlay("float-floor", { id: "FLT-MPESA" })}>
                <i className="bi bi-droplet-half wm-text-accent" />
                <span className="wm-text-tertiary">M-Pesa float</span>
                <strong className="wm-mono">{kesCompact(floatLines[0]?.availableKes || 0)}</strong>
              </button>
            </div>
          </div>
        </section>
      )}

      <div className="wm-page-container">
        {/* Header */}
        <div className="wm-page-head">
          <div>
            <div className="wm-breadcrumb">
              <button type="button" onClick={() => onNavigate("/admin")}>Command</button>
              <i className="bi bi-chevron-right" />
              <span>Wallet &amp; Treasury</span>
            </div>
            <h1 className="wm-page-title">
              Wallet &amp; Treasury
              <span className="wm-page-code">AD-8</span>
            </h1>
            <p className="wm-page-subtitle">
              The org wallet pool, partner-bank virtual accounts, deposit and withdrawal settlement, reconciliation against statements, float liquidity and recruiter payout runs.
            </p>
          </div>
          <div className="d-flex align-items-center gap-2 flex-wrap">
            <span className="wm-chip wm-chip--slate"><i className="bi bi-person-badge" /> {roleMeta.title}</span>
            <span className="wm-chip wm-chip--warning"><i className="bi bi-shield-lock-fill" /> 2FA + 4-Eyes</span>
            {scopeOk && (
              <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={exportMovementsCsv}>
                <i className="bi bi-download" /> Movements CSV
              </button>
            )}
            {canExport && (
              <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => onOpenOverlay("audit-export", { scope: "finance" })}>
                <i className="bi bi-file-earmark-binary" /> HMAC Audit
              </button>
            )}
            {canDecide && (
              <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => onOpenOverlay("treasury-new", { kind: "deposit" })}>
                <i className="bi bi-plus-lg" /> New Movement
              </button>
            )}
          </div>
        </div>

        {!scopeOk ? (
          <div className="wm-card wm-scope-notice wm-reveal">
            <span className="wm-stat-icon wm-tile--warning mx-auto mb-3" style={{ width: 56, height: 56, fontSize: "1.4rem" }}>
              <i className="bi bi-shield-lock-fill" />
            </span>
            <h2 className="wm-font-display fw-bold fs-4 mb-2">Wallet &amp; Treasury is outside your RBAC scope</h2>
            <p className="wm-fs-sm wm-text-secondary mb-2">
              Signed in as <strong>{roleMeta.title}</strong> ({roleMeta.subtitle}).
            </p>
            <p className="wm-fs-sm wm-text-secondary mb-4">
              Partner-bank balances, settlement decisions, reconciliation and float controls belong to Super Admin and Finance Admin scopes. For every other role these sections are removed from the DOM entirely — hidden, never disabled.
            </p>
            <div className="d-flex justify-content-center gap-2 flex-wrap">
              <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => onNavigate("/admin")}>
                <i className="bi bi-speedometer2" /> Back to Command (AD-1)
              </button>
              <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => onNavigate("/admin/loans")}>
                Loans (AD-7)
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* ═════════ S2 — KPI Row ═════════ */}
            <section className="mb-4 wm-reveal" aria-label="Treasury KPIs">
              <div className="wm-section-head mb-3">
                <div>
                  <h2 className="wm-section-title">
                    <span className="wm-section-tag">S2</span>
                    Today&apos;s Treasury Flow &amp; Reconciliation
                    <span className={`wm-chip ${metrics.openBreaks > 0 ? "wm-chip--warning" : "wm-chip--success"}`}>
                      {metrics.openBreaks > 0 ? `${metrics.openBreaks} break${metrics.openBreaks === 1 ? "" : "s"} open` : "SYNCED"}
                    </span>
                  </h2>
                  <p className="wm-section-sub">Deposits, withdrawals and transfers settled in the last 24 hours, plus reconciliation and float utilisation.</p>
                </div>
                <SimulatedBadge note="Settlement Engine" />
              </div>

              <div className="row row-cols-1 row-cols-sm-2 row-cols-xl-5 g-3">
                <div className="col">
                  <StatCard label="Deposits Today" value={metrics.depToday} formatter={kesCompact} icon="bi-arrow-down-circle-fill" tone="success" delta="Settled 24h" deltaType="positive" subtext={kes(metrics.depToday)} onClick={() => setQueueTab("deposit")} />
                </div>
                <div className="col">
                  <StatCard label="Withdrawals Today" value={metrics.wdrToday} formatter={kesCompact} icon="bi-arrow-up-circle-fill" tone="warning" delta="Settled 24h" deltaType="neutral" subtext={kes(metrics.wdrToday)} onClick={() => setQueueTab("withdrawal")} />
                </div>
                <div className="col">
                  <StatCard label="Transfers Today" value={metrics.trfToday} formatter={kesCompact} icon="bi-arrow-left-right" tone="purple" delta="Internal + rail" deltaType="neutral" subtext={kes(metrics.trfToday)} onClick={() => setQueueTab("transfer")} />
                </div>
                <div className="col">
                  <StatCard label="Reconciliation" value={metrics.openBreaks} icon="bi-check2-all" tone={metrics.openBreaks > 0 ? "warning" : "success"} delta={metrics.drift > 0 ? `${metrics.drift} bank(s) not synced` : "All banks synced"} deltaType={metrics.openBreaks > 0 ? "urgent" : "positive"} subtext="Open breaks" pulse={metrics.openBreaks > 0} />
                </div>
                <div className="col">
                  <StatCard label="Float Utilisation" value={metrics.utilPct} formatter={(v) => `${v.toFixed(1)}%`} icon="bi-speedometer2" tone={metrics.utilPct > 60 ? "warning" : "primary"} delta={kesCompact(metrics.floatCommitted) + " committed"} deltaType={metrics.utilPct > 60 ? "urgent" : "neutral"} subtext={`of ${kesCompact(metrics.floatAvail)} available`} />
                </div>
              </div>
            </section>

            {/* ═════════ S3 — Settlement queue ═════════ */}
            <section className="wm-card mb-4 wm-reveal" aria-label="Settlement queue">
              <div className="wm-section-head">
                <div>
                  <h2 className="wm-section-title">
                    <span className="wm-section-tag">S3</span>
                    Settlement Queue
                    <span className="wm-chip wm-chip--warning">{metrics.pending} pending · {kes(metrics.pendingKes)}</span>
                  </h2>
                  <p className="wm-section-sub">
                    Deposits, withdrawals and transfers awaiting a settlement decision. Settling posts a ledger line and moves the float; rejecting returns the funds with a recorded reason.
                  </p>
                </div>
                <div className="wm-seg" role="group" aria-label="Filter settlement queue">
                  {(["all", "deposit", "withdrawal", "transfer"] as const).map((k) => (
                    <button key={k} type="button" className={`wm-seg-btn text-capitalize ${queueTab === k ? "wm-seg-btn--active" : ""}`} onClick={() => setQueueTab(k)}>
                      {k === "all" ? "All" : k}
                    </button>
                  ))}
                </div>
              </div>

              {queue.length === 0 ? (
                <div className="wm-empty">
                  <i className="bi bi-inbox" />
                  <span className="wm-fs-xs">No movements in this queue.</span>
                </div>
              ) : (
                <div className="wm-table-wrap wm-table-wrap--stack">
                  <table className="wm-table wm-table--stack">
                    <thead>
                      <tr>
                        <th>Movement</th>
                        <th>Member / Counterparty</th>
                        <th>Rail · Fee</th>
                        <th>Amount</th>
                        <th>Status</th>
                        <th className="text-end">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {queue.map((t) => (
                        <tr key={t.id} className={`${flashMap[t.id] || ""}`}>
                          <td className="wm-td-head" data-label="Movement">
                            <div className="wm-mono fw-bold wm-fs-xs wm-text-brand">{t.id}</div>
                            <div className="wm-fs-xs wm-text-tertiary text-capitalize">{t.kind} · {relativeTime(t.createdAt)}</div>
                          </td>
                          <td data-label="Member">
                            <div className="fw-semibold wm-fs-sm">{t.memberName}</div>
                            <div className="wm-fs-xs wm-text-tertiary">{t.counterparty}</div>
                          </td>
                          <td data-label="Rail">
                            <span className={`wm-chip wm-chip--sq ${RAIL_CHIP[t.rail]} text-uppercase`}>{t.rail}</span>
                            <div className="wm-fs-xs wm-text-tertiary mt-1">Fee {kes(t.feeKes)}</div>
                          </td>
                          <td data-label="Amount">
                            <span className="wm-mono fw-bold wm-fs-xs">{kes(t.amountKes)}</span>
                            {t.amountKes >= 50000 && <div className="wm-fs-xs wm-text-danger">4-eyes co-sign</div>}
                          </td>
                          <td data-label="Status">
                            <span className={`wm-chip text-capitalize ${STATUS_CHIP[t.status]}`}>{t.status}</span>
                            <div className="wm-fs-xs wm-text-tertiary mt-1">{t.simulatedOutcome}</div>
                          </td>
                          <td className="text-end" data-label="Action" onClick={(e) => e.stopPropagation()}>
                            {canDecide && t.status === "pending" ? (
                              <div className="d-inline-flex gap-1 flex-wrap justify-content-end">
                                <button type="button" className="wm-btn wm-btn--success wm-btn--xs" onClick={() => onOpenOverlay("treasury-decision", { id: t.id, decision: "settle" })}>
                                  <i className="bi bi-check-circle" /> Settle
                                </button>
                                <button type="button" className="wm-btn wm-btn--outline-danger wm-btn--xs" onClick={() => onOpenOverlay("treasury-decision", { id: t.id, decision: "reject" })}>
                                  Reject
                                </button>
                              </div>
                            ) : (
                              <ActionsMenu compact label={`Actions for ${t.id}`} items={movementActions(t)} />
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            {/* ═════════ S4 — Virtual accounts ledger ═════════ */}
            <section className="wm-card mb-4 wm-reveal" aria-label="Virtual accounts ledger">
              <div className="wm-section-head">
                <div>
                  <h2 className="wm-section-title">
                    <span className="wm-section-tag">S4</span>
                    Virtual Accounts Ledger
                    <span className="wm-chip wm-chip--primary">{virtualAccounts.length} accounts</span>
                    <span className="wm-chip wm-chip--success">{kes(virtualAccounts.reduce((s, v) => s + v.balanceKes, 0))} held</span>
                  </h2>
                  <p className="wm-section-sub">Partner-bank virtual accounts per member: balance, last credit, salary-redirect state and sweep status. Click a tile to open the account drawer.</p>
                </div>
                <div className="wm-seg" role="group" aria-label="Filter virtual accounts">
                  {(["all", "active", "frozen"] as const).map((k) => (
                    <button key={k} type="button" className={`wm-seg-btn text-capitalize ${vacTab === k ? "wm-seg-btn--active" : ""}`} onClick={() => setVacTab(k)}>
                      {k}
                    </button>
                  ))}
                </div>
              </div>
              <div className="row row-cols-1 row-cols-md-2 row-cols-xl-3 g-3">
                {vacRows.map((v) => (
                  <div className="col" key={v.id}>
                    <div className={`wm-vac-tile ${v.status === "frozen" ? "wm-vac-tile--frozen" : ""} ${flashMap[v.id] || ""}`} role="button" tabIndex={0} onClick={() => onOpenOverlay("virtual-account", { id: v.id })} onKeyDown={(e) => { if (e.key === "Enter") onOpenOverlay("virtual-account", { id: v.id }); }}>
                      <div>
                        <div className="d-flex align-items-start justify-content-between gap-2 mb-2">
                          <div className="min-w-0">
                            <div className="fw-bold wm-fs-sm text-truncate">{v.memberName}</div>
                            <div className="wm-mono wm-fs-xs wm-text-tertiary">{v.id} · {v.accountNoMasked}</div>
                          </div>
                          <span className={`wm-chip ${v.status === "active" ? "wm-chip--success" : "wm-chip--danger"}`}>{v.status}</span>
                        </div>
                        <div className="wm-fs-xs wm-text-secondary mb-2">{v.bankName} · Paybill {v.paybill}</div>
                        <div className="wm-kv-label">Holding balance</div>
                        <div className="wm-mono fw-bold fs-6">{kes(v.balanceKes)}</div>
                      </div>
                      <div className="d-flex align-items-center justify-content-between gap-2 pt-2 border-top wm-fs-xs">
                        <span className="wm-text-success wm-mono">+{kes(v.lastCreditKes)}</span>
                        <span className="wm-text-tertiary">{relativeTime(v.lastCreditAt)}</span>
                        <span className={`wm-chip wm-chip--sq ${v.salaryRedirectActive ? "wm-chip--success" : "wm-chip--slate"}`}>{v.salaryRedirectActive ? "Auto-sweep" : "Manual"}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* ═════════ S5 — Reconciliation & partner banks ═════════ */}
            <section className="wm-card mb-4 wm-reveal" aria-label="Reconciliation">
              <div className="wm-section-head">
                <div>
                  <h2 className="wm-section-title">
                    <span className="wm-section-tag">S5</span>
                    Reconciliation &amp; Partner-Bank Sync
                    <span className="wm-chip wm-chip--warning">{metrics.openBreaks} open</span>
                  </h2>
                  <p className="wm-section-sub">Internal ledger vs partner-bank statements and M-Pesa Daraja. SYNCED when balances match; DRIFT or STALE needs a re-pull and a resolution note.</p>
                </div>
                <div className="d-flex gap-2 flex-wrap">
                  {canDecide && (
                    <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => onOpenOverlay("ledger-reconcile", { rail: "all" })}>
                      <i className="bi bi-check2-all" /> Run Reconciliation
                    </button>
                  )}
                  <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={exportReconCsv}>
                    <i className="bi bi-filetype-csv" /> Recon CSV
                  </button>
                </div>
              </div>

              <div className="row row-cols-1 row-cols-md-2 row-cols-xl-3 g-3 mb-3">
                {partnerBanks.map((b) => {
                  const diff = b.statementBalanceKes - b.ledgerBalanceKes;
                  const cls = b.syncStatus === "SYNCED" ? "wm-bank-card--synced" : b.syncStatus === "DRIFT" ? "wm-bank-card--drift" : "wm-bank-card--stale";
                  return (
                    <div className="col" key={b.id}>
                      <div className={`wm-bank-card ${cls} ${flashMap[b.id] || ""}`}>
                        <div>
                          <div className="d-flex align-items-center justify-content-between gap-2 mb-1">
                            <span className="fw-bold wm-fs-sm">{b.bank}</span>
                            <span className={`wm-chip wm-chip--sq ${b.syncStatus === "SYNCED" ? "wm-chip--success" : b.syncStatus === "DRIFT" ? "wm-chip--warning" : "wm-chip--danger"}`}>{b.syncStatus}</span>
                          </div>
                          <div className="wm-mono wm-fs-xs wm-text-tertiary">Paybill {b.paybill} · {b.accountNo}</div>
                        </div>
                        <div className="wm-kv-grid">
                          <div><span className="wm-kv-label">Statement</span><span className="wm-kv-value wm-mono">{kes(b.statementBalanceKes)}</span></div>
                          <div><span className="wm-kv-label">Ledger</span><span className="wm-kv-value wm-mono">{kes(b.ledgerBalanceKes)}</span></div>
                        </div>
                        <div className="d-flex align-items-center justify-content-between gap-2 pt-2 border-top flex-wrap">
                          <span className={`wm-fs-xs ${diff !== 0 ? "wm-text-warning fw-bold" : "wm-text-tertiary"}`}>
                            {diff !== 0 ? `Δ ${kes(diff)}` : "Balanced"} · synced {relativeTime(b.lastSyncedAt)}
                          </span>
                          {canDecide && b.syncStatus !== "SYNCED" && (
                            <button type="button" className="wm-btn wm-btn--outline-primary wm-btn--xs" onClick={() => refreshPartnerBank(b.id)}>
                              <i className="bi bi-arrow-repeat" /> Re-pull
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="d-flex flex-column gap-2">
                {reconBreaks.map((r) => (
                  <div key={r.id} className={`wm-recon-row ${r.state === "resolved" ? "wm-recon-row--resolved" : ""} ${flashMap[r.id] || ""}`}>
                    <div className="min-w-0">
                      <div className="d-flex align-items-center gap-2 flex-wrap">
                        <span className="wm-mono fw-bold wm-fs-xs wm-text-brand">{r.id}</span>
                        <span className="wm-chip wm-chip--sq wm-chip--slate">{r.rail}</span>
                        <span className={`wm-chip wm-chip--sq ${r.state === "open" ? "wm-chip--warning" : "wm-chip--success"}`}>{r.state}</span>
                      </div>
                      <div className="wm-fs-xs wm-text-secondary mt-1">{r.description}</div>
                      <div className="wm-fs-xs wm-text-tertiary">{relativeTime(r.detectedAt)}{r.amountKes > 0 ? ` · ${kes(r.amountKes)}` : ""}</div>
                    </div>
                    {r.state === "open" && canDecide && (
                      <button type="button" className="wm-btn wm-btn--success wm-btn--xs" onClick={() => onOpenOverlay("ledger-reconcile", { rail: r.rail.includes("M-Pesa") ? "mpesa" : r.rail.includes("Virtual") ? "virtual" : "bank" })}>
                        <i className="bi bi-check2" /> Resolve…
                      </button>
                    )}
                    {r.state === "open" && !canDecide && (
                      <span className="wm-fs-xs wm-text-tertiary"><i className="bi bi-lock me-1" />Resolution requires approve:loans</span>
                    )}
                    {r.state === "open" && canDecide && r.amountKes === 0 && (
                      <button type="button" className="wm-btn wm-btn--ghost wm-btn--xs" onClick={() => resolveReconBreak(r.id, "Statement re-pulled and matched; no monetary variance.", "Dr. Lilian Omolo (Finance Lead)")}>
                        Mark resolved
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </section>

            {/* ═════════ S6 — Float & liquidity ═════════ */}
            <section className="wm-card mb-4 wm-reveal" aria-label="Float and liquidity">
              <div className="wm-section-head">
                <div>
                  <h2 className="wm-section-title">
                    <span className="wm-section-tag">S6</span>
                    Float &amp; Liquidity
                    <span className={`wm-chip ${metrics.lowFloat.length > 0 ? "wm-chip--sos" : "wm-chip--success"}`}>
                      {metrics.lowFloat.length > 0 ? `${metrics.lowFloat.length} below floor` : "Headroom healthy"}
                    </span>
                  </h2>
                  <p className="wm-section-sub">Available vs committed funds per rail. Red marker = liquidity floor. Changing a floor is a cap change: 2FA + 4-eyes.</p>
                </div>
              </div>
              <div className="row row-cols-1 row-cols-md-3 g-3">
                {floatLines.map((f) => {
                  const headroom = f.availableKes - f.committedKes;
                  const low = headroom <= f.floorKes;
                  const max = Math.max(f.availableKes, 1);
                  const committedPct = Math.min(100, (f.committedKes / max) * 100);
                  const floorPct = Math.min(100, (f.floorKes / max) * 100);
                  return (
                    <div className="col" key={f.id}>
                      <div className={`wm-float-card ${low ? "wm-float-card--low" : ""}`}>
                        <div className="d-flex align-items-start justify-content-between gap-2">
                          <div className="min-w-0">
                            <div className="fw-bold wm-fs-sm">{f.label}</div>
                            <div className="wm-fs-xs wm-text-tertiary text-uppercase">{f.rail} rail</div>
                          </div>
                          <ProgressRing percentage={(f.committedKes / Math.max(1, f.availableKes)) * 100} size={40} strokeWidth={4} color={low ? "var(--brand-sos)" : "var(--brand-primary)"} />
                        </div>
                        <div>
                          <div className="wm-float-bar" role="img" aria-label={`${f.label} committed ${Math.round(committedPct)} percent`}>
                            <span className="wm-float-committed" style={{ width: `${committedPct}%` }} />
                            <span className="wm-float-floor" style={{ left: `${floorPct}%`, width: 2, background: "var(--brand-sos)", position: "absolute", top: -3, bottom: -3 }} />
                          </div>
                          <div className="d-flex justify-content-between wm-fs-xs mt-2 flex-wrap gap-1">
                            <span>Available <strong className="wm-mono">{kes(f.availableKes)}</strong></span>
                            <span>Committed <strong className="wm-mono">{kes(f.committedKes)}</strong></span>
                          </div>
                        </div>
                        <div className="wm-kv-grid">
                          <div><span className="wm-kv-label">Headroom</span><span className={`wm-kv-value wm-mono ${low ? "wm-text-danger" : ""}`}>{kes(headroom)}</span></div>
                          <div><span className="wm-kv-label">Floor</span><span className="wm-kv-value wm-mono">{kes(f.floorKes)}</span></div>
                        </div>
                        <div className="d-flex align-items-center justify-content-between gap-2 pt-2 border-top flex-wrap">
                          {low ? <SeverityBadge severity="critical" /> : <span className="wm-chip wm-chip--success">Above floor</span>}
                          {canDecide ? (
                            <button type="button" className="wm-btn wm-btn--outline wm-btn--xs" onClick={() => onOpenOverlay("float-floor", { id: f.id })}>
                              <i className="bi bi-sliders2" /> Adjust floor
                            </button>
                          ) : (
                            <span className="wm-fs-xs wm-text-tertiary"><i className="bi bi-lock me-1" />Read-only</span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* ═════════ S7 — Commission payout run ═════════ */}
            <section className="wm-card mb-4 wm-reveal" aria-label="Commission payout run">
              <div className="wm-section-head">
                <div>
                  <h2 className="wm-section-title">
                    <span className="wm-section-tag">S7</span>
                    Commission Payout Run
                    <span className="wm-chip wm-chip--accent">{kes(stats.commissionsPayableKes)} payable</span>
                  </h2>
                  <p className="wm-section-sub">Batch-settles recruiter commissions from the treasury float to ground recruiters (SIMULATED M-Pesa B2C / bank). Per-recruiter detail lives in AD-10.</p>
                </div>
                <div className="d-flex gap-2 flex-wrap">
                  {canPay && stats.commissionsPayableKes > 0 && (
                    <button type="button" className="wm-btn wm-btn--success wm-btn--sm" onClick={() => onOpenOverlay("pay-commissions")}>
                      <i className="bi bi-send-check" /> Run payout batch
                    </button>
                  )}
                  <button type="button" className="wm-link-btn" onClick={() => onNavigate("/admin/recruiters")}>
                    Recruiters (AD-10) <i className="bi bi-arrow-right" />
                  </button>
                </div>
              </div>
              <div className="row g-3">
                <div className="col-12 col-md-4">
                  <div className="wm-card--nested h-100">
                    <span className="wm-kv-label">Payable now</span>
                    <span className="wm-kv-value wm-mono wm-text-accent">{kes(stats.commissionsPayableKes)}</span>
                    <div className="wm-fs-xs wm-text-tertiary mt-1">Across {stats.recruitersOnGround} active recruiters</div>
                  </div>
                </div>
                <div className="col-12 col-md-4">
                  <div className="wm-card--nested h-100">
                    <span className="wm-kv-label">Float after payout</span>
                    <span className="wm-kv-value wm-mono">{kes((floatLines[0]?.availableKes || 0) - stats.commissionsPayableKes)}</span>
                    <div className="wm-fs-xs wm-text-tertiary mt-1">M-Pesa B2C float remaining</div>
                  </div>
                </div>
                <div className="col-12 col-md-4">
                  <div className="wm-card--nested h-100">
                    <span className="wm-kv-label">Rail</span>
                    <span className="wm-kv-value">M-Pesa B2C · Bank EFT</span>
                    <div className="wm-fs-xs wm-text-tertiary mt-1">Co-sign and 2FA required before release</div>
                  </div>
                </div>
              </div>
            </section>

            {/* ═════════ S8 — Flow analytics, audit & exports ═════════ */}
            <section className="wm-card wm-reveal" aria-label="Treasury analytics and audit">
              <div className="wm-section-head">
                <div>
                  <h2 className="wm-section-title">
                    <span className="wm-section-tag">S8</span>
                    Treasury Flow, Audit &amp; Reports
                    <span className="wm-chip wm-chip--slate">{treasuryMovements.length} movements</span>
                  </h2>
                  <p className="wm-section-sub">Seven-day deposits, withdrawals and transfers (EAT), with exports for the regulator and the immutable treasury audit trail.</p>
                </div>
                <div className="d-flex gap-2 flex-wrap">
                  <div className="wm-seg" role="group" aria-label="Flow scope">
                    {(["all", "deposits", "withdrawals"] as const).map((k) => (
                      <button key={k} type="button" className={`wm-seg-btn text-capitalize ${flowScope === k ? "wm-seg-btn--active" : ""}`} onClick={() => setFlowScope(k)}>
                        {k}
                      </button>
                    ))}
                  </div>
                  <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={exportMovementsCsv}>
                    <i className="bi bi-filetype-csv" /> Movements CSV
                  </button>
                  {canExport && (
                    <button type="button" className="wm-btn wm-btn--navy wm-btn--sm" onClick={() => onOpenOverlay("audit-export", { scope: "finance" })}>
                      <i className="bi bi-file-earmark-binary" /> HMAC Audit
                    </button>
                  )}
                </div>
              </div>

              <div className="wm-tre-chart-box mb-3">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={flowData} margin={{ top: 10, right: 14, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="ad8Dep" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="var(--brand-success)" stopOpacity={0.28} />
                        <stop offset="95%" stopColor="var(--brand-success)" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="ad8Wdr" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="var(--brand-accent)" stopOpacity={0.28} />
                        <stop offset="95%" stopColor="var(--brand-accent)" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--surface-3)" vertical={false} />
                    <XAxis dataKey="day" stroke="var(--text-tertiary)" fontSize={11} tickLine={false} />
                    <YAxis stroke="var(--text-tertiary)" fontSize={11} tickLine={false} tickFormatter={(v) => `${(v / 1000).toFixed(0)}K`} />
                    <Tooltip formatter={(v) => [kes(Number(v)), ""]} contentStyle={{ backgroundColor: "var(--surface-1)", border: "1px solid var(--border-strong)", borderRadius: 10, fontSize: 12 }} />
                    <Legend wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
                    {(flowScope === "all" || flowScope === "deposits") && (
                      <Area type="monotone" dataKey="deposits" name="Deposits" stroke="var(--brand-success)" strokeWidth={2.2} fill="url(#ad8Dep)" />
                    )}
                    {(flowScope === "all" || flowScope === "withdrawals") && (
                      <Area type="monotone" dataKey="withdrawals" name="Withdrawals" stroke="var(--brand-accent)" strokeWidth={2.2} fill="url(#ad8Wdr)" />
                    )}
                    {flowScope === "all" && (
                      <Area type="monotone" dataKey="transfers" name="Transfers" stroke="var(--brand-purple)" strokeWidth={2} fillOpacity={0} />
                    )}
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              <div className="wm-table-wrap wm-table-wrap--stack">
                <table className="wm-table wm-table--stack">
                  <thead>
                    <tr>
                      <th>Ref / Time</th>
                      <th>Actor</th>
                      <th>Action</th>
                      <th>Entity</th>
                      <th>Reason</th>
                    </tr>
                  </thead>
                  <tbody>
                    {treasuryMovements.slice(0, 6).map((t) => (
                      <tr key={t.id}>
                        <td className="wm-td-head" data-label="Ref">
                          <div className="wm-mono fw-bold wm-fs-xs">{t.id}</div>
                          <div className="wm-fs-xs wm-text-tertiary">{fmtDate(t.createdAt)}</div>
                        </td>
                        <td data-label="Actor">
                          <div className="fw-medium wm-fs-xs">{t.decidedBy || "Pending decision"}</div>
                        </td>
                        <td data-label="Action">
                          <span className={`wm-chip wm-chip--sq ${STATUS_CHIP[t.status]} text-capitalize`}>{t.status}</span>
                        </td>
                        <td data-label="Entity">
                          <span className="wm-fs-xs">{t.kind} · {kes(t.amountKes)}</span>
                        </td>
                        <td data-label="Reason">
                          <span className="wm-fs-xs wm-text-secondary">{t.reason || t.simulatedOutcome}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}
      </div>
    </div>
  );
}
