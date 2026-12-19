import { useEffect, useMemo, useState } from "react";
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  flexRender,
  createColumnHelper,
  SortingState,
  ColumnDef,
} from "@tanstack/react-table";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { useAdminState } from "../services/stateStore";
import { Loan, Region, ContractType } from "../types";
import { StatCard } from "../components/shared/StatCard";
import {
  ContractBadge,
  LoanStatusChip,
  RegionBadge,
  SeverityBadge,
  SimulatedBadge,
} from "../components/shared/Badges";
import { ProgressRing } from "../components/shared/ProgressRing";
import { ActionsMenu } from "../components/shared/ActionsMenu";
import { financeFlowByRegion } from "../data/ad6MockData";
import {
  kes,
  kesCompact,
  fmtDate,
  relativeTime,
  CONTRACT_LABELS,
  REGION_LABELS,
  contractColorVar,
  regionColorVar,
  toCsv,
  triggerDownload,
} from "../utils/format";

interface AdminFinancePageProps {
  onOpenOverlay: (overlayKey: string, params?: Record<string, string>) => void;
  onNavigate: (path: string) => void;
}

const loanCol = createColumnHelper<Loan>();
type LoanColDef = ColumnDef<Loan, any>;

export function AdminFinancePage({ onOpenOverlay, onNavigate }: AdminFinancePageProps) {
  const {
    loans,
    members,
    advances,
    virtualAccounts,
    pendingSettlements,
    ledgerTransactions,
    financeAlerts,
    recruiters,
    stats,
    roleMeta,
    can,
    flashMap,
    resolveFinanceAlert,
    addToast,
  } = useAdminState();

  const [streamScope, setStreamScope] = useState<"all" | "loans" | "advances" | "commissions">("all");
  const [regionScope, setRegionScope] = useState<"all" | "gulf" | "europe" | "uk" | "local">("all");
  const [portfolioTab, setPortfolioTab] = useState<"loans" | "advances">("loans");
  const [treasuryTab, setTreasuryTab] = useState<"settlements" | "virtual-accounts">("settlements");
  const [sorting, setSorting] = useState<SortingState>([]);

  useEffect(() => {
    document.title = "WORKMO — AD-6 Finance Overview";
  }, []);

  const scopeOk = can("view:finance");
  const canApprove = can("approve:loans");
  const canPayComm = can("pay:commissions");
  const canChangeFig = can("change:figures");
  const canMarkLoanFree = can("mark:loan-free");

  // S1 & S2 derived metrics
  const metrics = useMemo(() => {
    const curMonth = financeFlowByRegion.all[financeFlowByRegion.all.length - 1];
    const overdueKes = loans
      .filter((l) => l.status === "overdue")
      .reduce((s, l) => s + l.balanceKes, 0);
    const totalPrincipal = stats.totalFinancedKes || loans.reduce((s, l) => s + l.principalKes, 0);
    const nplPct = totalPrincipal > 0 ? (overdueKes / totalPrincipal) * 100 : 0;
    const repaidTodayKes = ledgerTransactions
      .filter((t) => t.entryType === "repayment")
      .reduce((s, t) => s + t.amountKes, 0);
    const activeVacCount = virtualAccounts.filter((v) => v.status === "active").length;
    const activeAdvancesCount = advances.filter(
      (a) => a.status === "repaying" || a.status === "overdue" || a.status === "pending"
    ).length;

    return {
      disbursedThisMonth: curMonth.disbursements,
      collectedThisMonth: curMonth.repayments,
      overdueKes,
      nplPct,
      repaidTodayKes,
      activeVacCount,
      activeAdvancesCount,
    };
  }, [loans, ledgerTransactions, virtualAccounts, advances, stats.totalFinancedKes]);

  // S3 chart dataset
  const chartData = financeFlowByRegion[regionScope] || financeFlowByRegion.all;
  const chartSums = useMemo(
    () => ({
      disb: chartData.reduce((s, r) => s + r.disbursements, 0),
      rep: chartData.reduce((s, r) => s + r.repayments, 0),
      adv: chartData.reduce((s, r) => s + r.advances, 0),
      com: chartData.reduce((s, r) => s + r.commissions, 0),
    }),
    [chartData]
  );

  // S4 Portfolio breakdown (by Contract Type · by Region · by Status)
  const portfolioBreakdowns = useMemo(() => {
    const memberMap = new Map(members.map((m) => [m.id, m]));
    const totalPrincipal = loans.reduce((s, l) => s + l.principalKes, 0) || 1;

    const byContractMap = new Map<ContractType, { count: number; kes: number }>();
    const byRegionMap = new Map<Region, { count: number; kes: number }>();
    const byStatusMap = new Map<string, { count: number; kes: number }>();

    loans.forEach((l) => {
      const cPrev = byContractMap.get(l.contractType) || { count: 0, kes: 0 };
      byContractMap.set(l.contractType, { count: cPrev.count + 1, kes: cPrev.kes + l.principalKes });

      const reg = memberMap.get(l.memberId)?.region || "gulf";
      const rPrev = byRegionMap.get(reg) || { count: 0, kes: 0 };
      byRegionMap.set(reg, { count: rPrev.count + 1, kes: rPrev.kes + l.principalKes });

      const sPrev = byStatusMap.get(l.status) || { count: 0, kes: 0 };
      byStatusMap.set(l.status, { count: sPrev.count + 1, kes: sPrev.kes + l.principalKes });
    });

    return {
      totalPrincipal,
      byContract: Array.from(byContractMap.entries()).map(([k, v]) => ({
        key: k,
        label: CONTRACT_LABELS[k],
        color: contractColorVar(k),
        ...v,
      })),
      byRegion: Array.from(byRegionMap.entries()).map(([k, v]) => ({
        key: k,
        label: REGION_LABELS[k],
        color: regionColorVar(k),
        ...v,
      })),
      byStatus: Array.from(byStatusMap.entries()).map(([k, v]) => ({
        key: k,
        label: k.toUpperCase(),
        color:
          k === "settled"
            ? "var(--brand-success)"
            : k === "overdue"
            ? "var(--brand-danger)"
            : k === "repaying"
            ? "var(--brand-accent)"
            : "var(--brand-primary)",
        ...v,
      })),
    };
  }, [loans, members]);

  // S4 TanStack Loans table columns
  const loanColumns: LoanColDef[] = [
    loanCol.accessor("id", {
      header: "Loan Ref",
      cell: ({ row }) => (
        <div>
          <span className="wm-mono fw-bold wm-fs-xs wm-text-brand">{row.original.id}</span>
          <div className="wm-fs-xs wm-text-tertiary">
            {row.original.model.toUpperCase()} · {row.original.termMonths}m
          </div>
        </div>
      ),
    }),
    loanCol.accessor("memberName", {
      header: "Client / Region",
      cell: ({ row }) => {
        const m = members.find((x) => x.id === row.original.memberId);
        return (
          <div>
            <div className="fw-semibold wm-fs-sm">{row.original.memberName}</div>
            <div className="d-flex align-items-center gap-1 mt-1">
              {m && <RegionBadge region={m.region} />}
              <span className="wm-mono wm-fs-xs wm-text-tertiary">{row.original.memberId}</span>
            </div>
          </div>
        );
      },
    }),
    loanCol.accessor("contractType", {
      header: "Contract",
      cell: (i) => <ContractBadge contract={i.getValue()} compact />,
    }),
    loanCol.accessor("principalKes", {
      header: "Principal",
      cell: (i) => <span className="wm-mono fw-semibold wm-fs-xs">{kes(i.getValue())}</span>,
    }),
    loanCol.accessor("balanceKes", {
      header: "Balance",
      cell: ({ row }) => (
        <span
          className={`wm-mono fw-bold wm-fs-xs ${
            row.original.status === "overdue"
              ? "wm-text-danger"
              : row.original.balanceKes === 0
              ? "wm-text-success"
              : ""
          }`}
        >
          {kes(row.original.balanceKes)}
        </span>
      ),
    }),
    loanCol.display({
      id: "progress",
      header: "Repaid",
      cell: ({ row }) => {
        const l = row.original;
        const pct = l.totalRepayableKes > 0 ? (l.repaidKes / l.totalRepayableKes) * 100 : 100;
        return (
          <div className="d-flex align-items-center gap-2">
            <ProgressRing
              percentage={pct}
              size={34}
              strokeWidth={3}
              color={l.status === "overdue" ? "var(--brand-danger)" : "var(--brand-success)"}
            />
            <span className="wm-mono wm-fs-xs">{kes(l.repaidKes)}</span>
          </div>
        );
      },
    }),
    loanCol.accessor("status", {
      header: "Status",
      cell: (i) => <LoanStatusChip status={i.getValue()} />,
    }),
    loanCol.display({
      id: "actions",
      header: () => <span className="d-block text-end">Actions</span>,
      enableSorting: false,
      cell: ({ row }) => {
        const l = row.original;
        return (
          <div className="text-end">
            <ActionsMenu
              compact
              label={`Actions for ${l.id}`}
              items={[
                { label: "Open loan detail", icon: "bi-eye", onClick: () => onOpenOverlay("loan-detail", { id: l.id }) },
                {
                  label: "Approve & disburse (4-Eyes)",
                  icon: "bi-send-check",
                  tone: "success",
                  hidden: !canApprove || l.status !== "approved",
                  onClick: () => onOpenOverlay("approve-loan", { loanId: l.id }),
                },
                {
                  label: "Post repayment",
                  icon: "bi-arrow-down-left-circle",
                  tone: "success",
                  hidden: !canApprove || l.balanceKes === 0,
                  onClick: () => onOpenOverlay("record-repayment", { loanId: l.id }),
                },
                {
                  label: "Change figure (2FA)",
                  icon: "bi-sliders2",
                  separatorBefore: true,
                  hidden: !canChangeFig,
                  onClick: () => onOpenOverlay("change-figure", { loanId: l.id }),
                },
                {
                  label: "Mark loan-free (4-Eyes)",
                  icon: "bi-award",
                  tone: "success",
                  hidden: !canMarkLoanFree || l.balanceKes === 0,
                  onClick: () => onOpenOverlay("confirm-action", { kind: "member-loan-free", id: l.memberId }),
                },
              ]}
            />
          </div>
        );
      },
    }),
  ];

  const loanTable = useReactTable({
    data: loans,
    columns: loanColumns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  const exportFinanceCsv = () => {
    const csv = toCsv(
      loans.map((l) => ({
        loanId: l.id,
        memberId: l.memberId,
        memberName: l.memberName,
        contract: l.contractType,
        principalKes: l.principalKes,
        repaidKes: l.repaidKes,
        balanceKes: l.balanceKes,
        instalmentKes: l.instalmentKes,
        model: l.model,
        termMonths: l.termMonths,
        status: l.status,
      }))
    );
    triggerDownload("workmo-finance-portfolio-ad6.csv", csv, "text/csv;charset=utf-8;");
    addToast("success", "Finance Portfolio CSV Exported", `Downloaded ${loans.length} loan accounts.`);
  };

  return (
    <div className="page-admin-finance">
      {scopeOk && (
        /* S1 — Finance State Ribbon */
        <section className="wm-fin-ribbon" aria-label="Finance state ribbon">
          <div className="wm-fin-ribbon-inner">
            <div className="d-flex align-items-center gap-2">
              <span className="wm-live-dot wm-pulse" />
              <span className="wm-fs-label wm-text-primary">S1 · Finance State</span>
              <span className="wm-fs-xs wm-text-muted d-none d-sm-inline">One Ledger · EAT</span>
            </div>

            <div className="wm-fin-ribbon-pills">
              <button type="button" className="wm-fin-pill wm-fin-pill--accent" onClick={() => onNavigate("/admin/loans")}>
                <i className="bi bi-currency-exchange" />
                <span>Total Financed</span>
                <strong className="wm-mono">{kesCompact(stats.totalFinancedKes)}</strong>
              </button>
              <button type="button" className="wm-fin-pill" onClick={() => onNavigate("/admin/loans")}>
                <i className="bi bi-cash-coin wm-text-warning" />
                <span className="wm-text-tertiary">Outstanding</span>
                <strong className="wm-mono">{kesCompact(stats.outstandingLoansKes)}</strong>
              </button>
              <button type="button" className="wm-fin-pill wm-fin-pill--success" onClick={() => onOpenOverlay("record-repayment")}>
                <i className="bi bi-arrow-down-left-circle-fill" />
                <span>Repaid Today</span>
                <strong className="wm-mono">{kes(metrics.repaidTodayKes)}</strong>
              </button>
              <button type="button" className="wm-fin-pill wm-fin-pill--purple" onClick={() => onOpenOverlay("disburse-advance")}>
                <i className="bi bi-lightning-charge-fill" />
                <span>Advances Out</span>
                <strong className="wm-mono">{kes(stats.advancesOutstandingKes)}</strong>
              </button>
              <button type="button" className="wm-fin-pill" onClick={() => onNavigate("/admin/treasury")}>
                <i className="bi bi-wallet2 wm-text-brand" />
                <span className="wm-text-tertiary">Wallet Pool</span>
                <strong className="wm-mono">{kesCompact(stats.walletPoolKes)}</strong>
              </button>
              <button
                type="button"
                className="wm-fin-pill"
                onClick={() => onOpenOverlay("virtual-account", { id: virtualAccounts[0]?.id || "WM-VAC-000101" })}
              >
                <i className="bi bi-bank wm-text-success" />
                <span className="wm-text-tertiary">Virtual Accts</span>
                <strong className="wm-num">{metrics.activeVacCount} active</strong>
              </button>
              <button type="button" className="wm-fin-pill" onClick={() => onOpenOverlay("pay-commissions")}>
                <i className="bi bi-award-fill wm-text-accent" />
                <span className="wm-text-tertiary">Commissions</span>
                <strong className="wm-mono">{kes(stats.commissionsPayableKes)}</strong>
              </button>
              <button type="button" className="wm-fin-pill wm-fin-pill--sos" onClick={() => onNavigate("/admin/sos")}>
                <i className="bi bi-shield-fill-exclamation" />
                <span>SOS Pool</span>
                <strong className="wm-mono">{kesCompact(stats.sosFundPoolKes)}</strong>
              </button>
            </div>
          </div>
        </section>
      )}

      <div className="wm-page-container">
        {/* Page Header */}
        <div className="wm-page-head">
          <div>
            <div className="wm-breadcrumb">
              <button type="button" onClick={() => onNavigate("/admin")}>Command</button>
              <i className="bi bi-chevron-right" />
              <span>Finance Overview</span>
            </div>
            <h1 className="wm-page-title">
              Finance Overview
              <span className="wm-page-code">AD-6</span>
            </h1>
            <p className="wm-page-subtitle">
              Org-wide financial cockpit — loans, repayments, advances, wallet pool, partner-bank virtual accounts, recruiter commissions &amp; double-entry reconciliation.
            </p>
          </div>
          <div className="d-flex align-items-center gap-2 flex-wrap">
            <span className="wm-chip wm-chip--slate">
              <i className="bi bi-person-badge" /> {roleMeta.title}
            </span>
            {scopeOk && (
              <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={exportFinanceCsv}>
                <i className="bi bi-download" /> Portfolio CSV
              </button>
            )}
            {can("export:audit") && (
              <button
                type="button"
                className="wm-btn wm-btn--outline wm-btn--sm"
                onClick={() => onOpenOverlay("audit-export", { scope: "finance" })}
              >
                <i className="bi bi-file-earmark-binary" /> HMAC Audit
              </button>
            )}
            {canApprove && (
              <button
                type="button"
                className="wm-btn wm-btn--primary wm-btn--sm"
                onClick={() => onOpenOverlay("ledger-reconcile")}
              >
                <i className="bi bi-check2-all" /> Reconcile Ledger
              </button>
            )}
          </div>
        </div>

        {!scopeOk ? (
          <div className="wm-card wm-scope-notice wm-reveal">
            <span className="wm-stat-icon wm-tile--warning mx-auto mb-3" style={{ width: 56, height: 56, fontSize: "1.4rem" }}>
              <i className="bi bi-shield-lock-fill" />
            </span>
            <h2 className="wm-font-display fw-bold fs-4 mb-2">Finance Overview is outside your RBAC scope</h2>
            <p className="wm-fs-sm wm-text-secondary mb-2">
              Signed in as <strong>{roleMeta.title}</strong> ({roleMeta.subtitle}).
            </p>
            <p className="wm-fs-sm wm-text-secondary mb-4">
              Per WORKMO RBAC (§17), institutional financial sections and money-touching actions are completely removed from the DOM for non-finance roles (hidden, never disabled). Use the top-bar role switcher to switch to <strong>Super Admin</strong> or <strong>Finance Admin</strong>.
            </p>
            <div className="d-flex justify-content-center gap-2 flex-wrap">
              <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => onNavigate("/admin")}>
                <i className="bi bi-speedometer2" /> Back to Command (AD-1)
              </button>
              <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => onNavigate("/admin/jobs")}>
                <i className="bi bi-briefcase" /> Jobs (AD-3)
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* S2 — KPI Row (8, count-up) */}
            <section className="mb-4 wm-reveal" aria-label="Finance KPIs">
              <div className="wm-section-head mb-3">
                <div>
                  <h2 className="wm-section-title">
                    <span className="wm-section-tag">S2</span>
                    Monthly Treasury &amp; Portfolio KPIs
                    <span className="wm-chip wm-chip--success">Debits = Credits</span>
                  </h2>
                  <p className="wm-section-sub">
                    Count-up metrics across monthly disbursements, collections, overdue exposure, advances, wallets, commissions, SOS reserve &amp; NPL %.
                  </p>
                </div>
                <SimulatedBadge note="Double-Entry Engine" />
              </div>

              <div className="row row-cols-1 row-cols-sm-2 row-cols-xl-4 g-3">
                <div className="col">
                  <StatCard
                    label="Disbursed This Month"
                    value={metrics.disbursedThisMonth}
                    formatter={kesCompact}
                    delta="+10.5% vs Feb"
                    deltaType="positive"
                    icon="bi-arrow-up-right-circle-fill"
                    tone="primary"
                    subtext={kes(metrics.disbursedThisMonth)}
                    onClick={() => onOpenOverlay("approve-loan")}
                  />
                </div>
                <div className="col">
                  <StatCard
                    label="Collected This Month"
                    value={metrics.collectedThisMonth}
                    formatter={kesCompact}
                    delta="89.4% recovery"
                    deltaType="positive"
                    icon="bi-arrow-down-left-circle-fill"
                    tone="success"
                    subtext={kes(metrics.collectedThisMonth)}
                    onClick={() => onOpenOverlay("record-repayment")}
                  />
                </div>
                <div className="col">
                  <StatCard
                    label="Overdue Exposure"
                    value={metrics.overdueKes}
                    formatter={kes}
                    delta={`${stats.overdueLoansCount} loans past due`}
                    deltaType="urgent"
                    pulse={stats.overdueLoansCount > 0}
                    icon="bi-exclamation-octagon-fill"
                    tone="danger"
                    subtext=">30d arrears"
                    onClick={() => onNavigate("/admin/loans")}
                  />
                </div>
                <div className="col">
                  <StatCard
                    label="Advances Active"
                    value={metrics.activeAdvancesCount}
                    delta={kes(stats.advancesOutstandingKes)}
                    deltaType="neutral"
                    icon="bi-lightning-charge-fill"
                    tone="purple"
                    subtext="1–3 mo bridge"
                    onClick={() => onOpenOverlay("disburse-advance")}
                  />
                </div>
                <div className="col">
                  <StatCard
                    label="Wallet Pool Balance"
                    value={stats.walletPoolKes}
                    formatter={kes}
                    delta={`${metrics.activeVacCount} virtual accts`}
                    deltaType="positive"
                    icon="bi-wallet2"
                    tone="info"
                    subtext="Custody synced"
                    onClick={() => onNavigate("/admin/treasury")}
                  />
                </div>
                <div className="col">
                  <StatCard
                    label="Commissions Due"
                    value={stats.commissionsPayableKes}
                    formatter={kes}
                    delta="10 recruiters"
                    deltaType="positive"
                    icon="bi-award-fill"
                    tone="accent"
                    subtext="Batch ready"
                    onClick={() => onOpenOverlay("pay-commissions")}
                  />
                </div>
                <div className="col">
                  <StatCard
                    label="SOS Fund Pool"
                    value={stats.sosFundPoolKes}
                    formatter={kesCompact}
                    delta={`${stats.activeSosCount} active claims`}
                    deltaType="urgent"
                    icon="bi-shield-fill-exclamation"
                    tone="sos"
                    subtext={kes(stats.sosFundPoolKes)}
                    onClick={() => onNavigate("/admin/sos")}
                  />
                </div>
                <div className="col">
                  <StatCard
                    label="NPL % (Non-Performing)"
                    value={metrics.nplPct}
                    formatter={(v) => `${v.toFixed(1)}%`}
                    delta="Target ≤ 5.0%"
                    deltaType={metrics.nplPct > 10 ? "urgent" : "positive"}
                    icon="bi-percent"
                    tone="warning"
                    subtext="PAR > 30 days"
                    onClick={() => onNavigate("/admin/loans")}
                  />
                </div>
              </div>
            </section>

            {/* S3 — Org Money Curve (Recharts os-draw + per-team & per-region toggles) */}
            <section className="wm-card mb-4 wm-reveal" aria-label="Org money curve">
              <div className="wm-section-head">
                <div>
                  <h2 className="wm-section-title">
                    <span className="wm-section-tag">S3</span>
                    Org Money Curve — Cash Flow Velocity
                    <span className="wm-chip wm-chip--primary">{REGION_LABELS[regionScope === "all" ? "gulf" : regionScope] ? (regionScope === "all" ? "All Regions" : REGION_LABELS[regionScope]) : "All"}</span>
                  </h2>
                  <p className="wm-section-sub">
                    Disbursements vs repayments vs emergency advances vs recruiter commissions over time. Toggle by team stream or placement region.
                  </p>
                </div>
                <div className="d-flex align-items-center gap-2 flex-wrap">
                  <div className="wm-seg" role="group" aria-label="Filter stream">
                    {(
                      [
                        ["all", "All Streams"],
                        ["loans", "Loans"],
                        ["advances", "Advances"],
                        ["commissions", "Commissions"],
                      ] as const
                    ).map(([k, l]) => (
                      <button
                        key={k}
                        type="button"
                        className={`wm-seg-btn ${streamScope === k ? "wm-seg-btn--active" : ""}`}
                        onClick={() => setStreamScope(k)}
                      >
                        {l}
                      </button>
                    ))}
                  </div>
                  <select
                    aria-label="Filter money curve by region"
                    className="wm-select"
                    value={regionScope}
                    onChange={(e) => setRegionScope(e.target.value as typeof regionScope)}
                  >
                    <option value="all">Region: All Corridors</option>
                    <option value="gulf">Gulf (Saudi, UAE, Qatar)</option>
                    <option value="europe">Europe (Germany, Poland)</option>
                    <option value="uk">United Kingdom</option>
                    <option value="local">Kenya / Local</option>
                  </select>
                </div>
              </div>

              <div className="wm-fin-chart-box">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData} margin={{ top: 10, right: 14, left: 0, bottom: 0 }}>
                    <defs>
                      <linearGradient id="ad6Disb" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="var(--brand-primary)" stopOpacity={0.28} />
                        <stop offset="95%" stopColor="var(--brand-primary)" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="ad6Rep" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="var(--brand-success)" stopOpacity={0.28} />
                        <stop offset="95%" stopColor="var(--brand-success)" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="ad6Adv" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="var(--brand-purple)" stopOpacity={0.25} />
                        <stop offset="95%" stopColor="var(--brand-purple)" stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="ad6Com" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="var(--brand-accent)" stopOpacity={0.3} />
                        <stop offset="95%" stopColor="var(--brand-accent)" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--surface-3)" vertical={false} />
                    <XAxis dataKey="month" stroke="var(--text-tertiary)" fontSize={11} tickLine={false} />
                    <YAxis
                      stroke="var(--text-tertiary)"
                      fontSize={11}
                      tickLine={false}
                      tickFormatter={(v) => `${(v / 1_000_000).toFixed(1)}M`}
                    />
                    <Tooltip
                      formatter={(v) => [kes(Number(v)), ""]}
                      contentStyle={{
                        backgroundColor: "var(--surface-1)",
                        border: "1px solid var(--border-strong)",
                        borderRadius: 10,
                        fontSize: 12,
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
                    {(streamScope === "all" || streamScope === "loans") && (
                      <>
                        <Area
                          type="monotone"
                          dataKey="disbursements"
                          name="Loan Disbursements"
                          stroke="var(--brand-primary)"
                          strokeWidth={2.3}
                          fill="url(#ad6Disb)"
                        />
                        <Area
                          type="monotone"
                          dataKey="repayments"
                          name="Repayments Collected"
                          stroke="var(--brand-success)"
                          strokeWidth={2.3}
                          fill="url(#ad6Rep)"
                        />
                      </>
                    )}
                    {(streamScope === "all" || streamScope === "advances") && (
                      <Area
                        type="monotone"
                        dataKey="advances"
                        name="Salary Advances"
                        stroke="var(--brand-purple)"
                        strokeWidth={2}
                        fill="url(#ad6Adv)"
                      />
                    )}
                    {(streamScope === "all" || streamScope === "commissions") && (
                      <Area
                        type="monotone"
                        dataKey="commissions"
                        name="Recruiter Commissions"
                        stroke="var(--brand-accent)"
                        strokeWidth={2}
                        fill="url(#ad6Com)"
                      />
                    )}
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              <div className="row row-cols-2 row-cols-md-4 g-2 mt-3 pt-3 border-top">
                <div className="col">
                  <div className="wm-card--nested">
                    <span className="wm-kv-label">7-Mo Disbursed</span>
                    <span className="wm-kv-value wm-mono">{kes(chartSums.disb)}</span>
                  </div>
                </div>
                <div className="col">
                  <div className="wm-card--nested">
                    <span className="wm-kv-label">7-Mo Collected</span>
                    <span className="wm-kv-value wm-mono wm-text-success">{kes(chartSums.rep)}</span>
                  </div>
                </div>
                <div className="col">
                  <div className="wm-card--nested">
                    <span className="wm-kv-label">7-Mo Advances</span>
                    <span className="wm-kv-value wm-mono wm-text-purple">{kes(chartSums.adv)}</span>
                  </div>
                </div>
                <div className="col">
                  <div className="wm-card--nested">
                    <span className="wm-kv-label">7-Mo Commissions</span>
                    <span className="wm-kv-value wm-mono wm-text-accent">{kes(chartSums.com)}</span>
                  </div>
                </div>
              </div>
            </section>

            {/* S4 — Loan Portfolio Summary (by Contract Type · by Region · by Status + TanStack table → AD-7) */}
            <section className="wm-card mb-4 wm-reveal" aria-label="Loan portfolio summary">
              <div className="wm-section-head">
                <div>
                  <h2 className="wm-section-title">
                    <span className="wm-section-tag">S4</span>
                    Loan &amp; Advance Portfolio Summary
                    <span className="wm-chip wm-chip--primary">{loans.length} loans</span>
                    <span className="wm-chip wm-chip--purple">{advances.length} advances</span>
                  </h2>
                  <p className="wm-section-sub">
                    Portfolio segmentation by contract product, placement region &amp; status. Click any row to open the 5-tab Loan Detail Drawer.
                  </p>
                </div>
                <div className="d-flex align-items-center gap-2 flex-wrap">
                  <div className="wm-seg" role="group" aria-label="Switch portfolio register">
                    <button
                      type="button"
                      className={`wm-seg-btn ${portfolioTab === "loans" ? "wm-seg-btn--active" : ""}`}
                      onClick={() => setPortfolioTab("loans")}
                    >
                      Loans ({loans.length})
                    </button>
                    <button
                      type="button"
                      className={`wm-seg-btn ${portfolioTab === "advances" ? "wm-seg-btn--active" : ""}`}
                      onClick={() => setPortfolioTab("advances")}
                    >
                      Advances ({advances.length})
                    </button>
                  </div>
                  <button type="button" className="wm-link-btn" onClick={() => onNavigate("/admin/loans")}>
                    Open Loans Console (AD-7) <i className="bi bi-arrow-right" />
                  </button>
                </div>
              </div>

              {/* 3 Breakdown Cards */}
              <div className="row row-cols-1 row-cols-lg-3 g-3 mb-3">
                {/* By Contract Type */}
                <div className="col">
                  <div className="wm-port-card">
                    <div>
                      <div className="wm-fs-label wm-text-secondary mb-2">By Contract Type</div>
                      <div className="wm-port-bar mb-2">
                        {portfolioBreakdowns.byContract.map((b) => (
                          <div
                            key={b.key}
                            className="wm-port-seg"
                            style={{
                              width: `${Math.max(6, (b.kes / portfolioBreakdowns.totalPrincipal) * 100)}%`,
                              backgroundColor: b.color,
                            }}
                          />
                        ))}
                      </div>
                      {portfolioBreakdowns.byContract.map((b) => (
                        <div key={b.key} className="wm-port-row">
                          <span className="d-inline-flex align-items-center gap-2">
                            <span className="wm-port-dot" style={{ backgroundColor: b.color }} />
                            <span>{b.label}</span>
                            <span className="wm-text-tertiary">({b.count})</span>
                          </span>
                          <strong className="wm-mono">{kes(b.kes)}</strong>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* By Region */}
                <div className="col">
                  <div className="wm-port-card">
                    <div>
                      <div className="wm-fs-label wm-text-secondary mb-2">By Placement Region</div>
                      <div className="wm-port-bar mb-2">
                        {portfolioBreakdowns.byRegion.map((b) => (
                          <div
                            key={b.key}
                            className="wm-port-seg"
                            style={{
                              width: `${Math.max(6, (b.kes / portfolioBreakdowns.totalPrincipal) * 100)}%`,
                              backgroundColor: b.color,
                            }}
                          />
                        ))}
                      </div>
                      {portfolioBreakdowns.byRegion.map((b) => (
                        <div key={b.key} className="wm-port-row">
                          <span className="d-inline-flex align-items-center gap-2">
                            <span className="wm-port-dot" style={{ backgroundColor: b.color }} />
                            <span>{b.label}</span>
                            <span className="wm-text-tertiary">({b.count})</span>
                          </span>
                          <strong className="wm-mono">{kes(b.kes)}</strong>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* By Status */}
                <div className="col">
                  <div className="wm-port-card">
                    <div>
                      <div className="wm-fs-label wm-text-secondary mb-2">By Loan Status</div>
                      <div className="wm-port-bar mb-2">
                        {portfolioBreakdowns.byStatus.map((b) => (
                          <div
                            key={b.key}
                            className="wm-port-seg"
                            style={{
                              width: `${Math.max(6, (b.kes / portfolioBreakdowns.totalPrincipal) * 100)}%`,
                              backgroundColor: b.color,
                            }}
                          />
                        ))}
                      </div>
                      {portfolioBreakdowns.byStatus.map((b) => (
                        <div key={b.key} className="wm-port-row">
                          <span className="d-inline-flex align-items-center gap-2">
                            <span className="wm-port-dot" style={{ backgroundColor: b.color }} />
                            <span>{b.label}</span>
                            <span className="wm-text-tertiary">({b.count})</span>
                          </span>
                          <strong className="wm-mono">{kes(b.kes)}</strong>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {portfolioTab === "loans" ? (
                <div className="wm-table-wrap wm-table-wrap--stack">
                  <table className="wm-table wm-table--stack">
                    <thead>
                      {loanTable.getHeaderGroups().map((hg) => (
                        <tr key={hg.id}>
                          {hg.headers.map((h) => (
                            <th
                              key={h.id}
                              className={h.column.getCanSort() ? "wm-sortable" : ""}
                              onClick={h.column.getCanSort() ? h.column.getToggleSortingHandler() : undefined}
                            >
                              {flexRender(h.column.columnDef.header, h.getContext())}
                              {h.column.getIsSorted() === "asc" && <i className="bi bi-caret-up-fill ms-1" />}
                              {h.column.getIsSorted() === "desc" && <i className="bi bi-caret-down-fill ms-1" />}
                            </th>
                          ))}
                        </tr>
                      ))}
                    </thead>
                    <tbody>
                      {loanTable.getRowModel().rows.map((row) => (
                        <tr
                          key={row.id}
                          className={`wm-row-clickable ${flashMap[row.original.id] || ""}`}
                          onClick={() => onOpenOverlay("loan-detail", { id: row.original.id })}
                        >
                          {row.getVisibleCells().map((cell) => {
                            const header = cell.column.columnDef.header;
                            return (
                              <td
                                key={cell.id}
                                data-label={typeof header === "string" ? header : cell.column.id}
                                className={cell.column.id === "id" ? "wm-td-head" : ""}
                              >
                                {flexRender(cell.column.columnDef.cell, cell.getContext())}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="wm-table-wrap wm-table-wrap--stack">
                  <table className="wm-table wm-table--stack">
                    <thead>
                      <tr>
                        <th>Advance Ref</th>
                        <th>Member / County</th>
                        <th>Product</th>
                        <th>Amount</th>
                        <th>Balance</th>
                        <th>Term / Rail</th>
                        <th>Status</th>
                        <th className="text-end">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {advances.map((adv) => (
                        <tr key={adv.id} className={flashMap[adv.id] || ""}>
                          <td className="wm-td-head" data-label="Ref">
                            <span className="wm-mono fw-bold wm-fs-xs wm-text-brand">{adv.id}</span>
                          </td>
                          <td data-label="Member">
                            <div className="fw-semibold wm-fs-sm">{adv.memberName}</div>
                            <div className="wm-fs-xs wm-text-tertiary">{adv.county}</div>
                          </td>
                          <td data-label="Product">
                            <span className="wm-fs-xs">{adv.productLabel}</span>
                          </td>
                          <td data-label="Amount">
                            <span className="wm-mono fw-semibold wm-fs-xs">{kes(adv.amountKes)}</span>
                          </td>
                          <td data-label="Balance">
                            <span className="wm-mono fw-bold wm-fs-xs">{kes(adv.balanceKes)}</span>
                          </td>
                          <td data-label="Term / Rail">
                            <span className="wm-fs-xs text-uppercase">
                              {adv.termMonths}m · {adv.channel}
                            </span>
                          </td>
                          <td data-label="Status">
                            <span
                              className={`wm-chip ${
                                adv.status === "settled"
                                  ? "wm-chip--success"
                                  : adv.status === "overdue"
                                  ? "wm-chip--danger"
                                  : adv.status === "pending"
                                  ? "wm-chip--warning"
                                  : "wm-chip--primary"
                              }`}
                            >
                              {adv.status}
                            </span>
                          </td>
                          <td className="text-end" data-label="Action">
                            {adv.status === "pending" && canApprove ? (
                              <button
                                type="button"
                                className="wm-btn wm-btn--success wm-btn--xs"
                                onClick={() => onOpenOverlay("disburse-advance", { id: adv.id })}
                              >
                                Approve &amp; Disburse
                              </button>
                            ) : (
                              <button
                                type="button"
                                className="wm-btn wm-btn--outline wm-btn--xs"
                                onClick={() => onOpenOverlay("client-detail", { id: adv.memberId })}
                              >
                                Client 360°
                              </button>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            {/* S5 — Wallet & Treasury Snapshot (Pool balance · Virtual Accounts · Pending Settlements → AD-8) */}
            <section className="wm-card mb-4 wm-reveal" aria-label="Wallet and treasury snapshot">
              <div className="wm-section-head">
                <div>
                  <h2 className="wm-section-title">
                    <span className="wm-section-tag">S5</span>
                    Wallet &amp; Treasury Snapshot
                    <SimulatedBadge note="Virtual Acct + Daraja" />
                  </h2>
                  <p className="wm-section-sub">
                    Institutional liquidity pools, 10 partner-bank virtual accounts &amp; 10 pending/recent settlement batches.
                  </p>
                </div>
                <div className="d-flex align-items-center gap-2 flex-wrap">
                  <div className="wm-seg" role="group" aria-label="Switch treasury view">
                    <button
                      type="button"
                      className={`wm-seg-btn ${treasuryTab === "settlements" ? "wm-seg-btn--active" : ""}`}
                      onClick={() => setTreasuryTab("settlements")}
                    >
                      Settlements ({pendingSettlements.length})
                    </button>
                    <button
                      type="button"
                      className={`wm-seg-btn ${treasuryTab === "virtual-accounts" ? "wm-seg-btn--active" : ""}`}
                      onClick={() => setTreasuryTab("virtual-accounts")}
                    >
                      Virtual Accounts ({virtualAccounts.length})
                    </button>
                  </div>
                  <button type="button" className="wm-link-btn" onClick={() => onNavigate("/admin/treasury")}>
                    Open Treasury (AD-8) <i className="bi bi-arrow-right" />
                  </button>
                </div>
              </div>

              <div className="wm-pool-banner mb-3">
                <div>
                  <h3>
                    <i className="bi bi-safe2-fill me-2" />
                    WORKMO Institutional Treasury Pools
                  </h3>
                  <div className="wm-fs-xs mt-1" style={{ color: "var(--text-on-navy-muted)" }}>
                    Synced across KCB (522522) · Equity (247247) · Co-op (400200) · NCBA (885100) · Safaricom Daraja B2C
                  </div>
                </div>
                <div className="d-flex gap-2 flex-wrap">
                  <div className="wm-pool-metric">
                    <div className="wm-fs-xs" style={{ color: "var(--text-on-navy-muted)" }}>Operating Pool</div>
                    <div className="wm-mono fw-bold" style={{ color: "var(--text-on-primary)" }}>KES 8,420,000</div>
                  </div>
                  <div className="wm-pool-metric">
                    <div className="wm-fs-xs" style={{ color: "var(--text-on-navy-muted)" }}>M-Pesa B2C Float</div>
                    <div className="wm-mono fw-bold" style={{ color: "var(--brand-accent)" }}>KES 1,180,000</div>
                  </div>
                  <div className="wm-pool-metric">
                    <div className="wm-fs-xs" style={{ color: "var(--text-on-navy-muted)" }}>Member Wallet Pool</div>
                    <div className="wm-mono fw-bold" style={{ color: "var(--brand-secondary-light)" }}>{kes(stats.walletPoolKes)}</div>
                  </div>
                </div>
              </div>

              {treasuryTab === "settlements" ? (
                <div className="wm-table-wrap wm-table-wrap--stack">
                  <table className="wm-table wm-table--stack">
                    <thead>
                      <tr>
                        <th>Settlement / Batch</th>
                        <th>Counterparty</th>
                        <th>Category / Rail</th>
                        <th>Items</th>
                        <th>Amount</th>
                        <th>Status</th>
                        <th className="text-end">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pendingSettlements.map((s) => (
                        <tr key={s.id} className={flashMap[s.id] || ""}>
                          <td className="wm-td-head" data-label="Batch">
                            <div>
                              <div className="wm-mono fw-bold wm-fs-xs wm-text-brand">{s.id}</div>
                              <div className="wm-mono wm-fs-xs wm-text-tertiary">{s.batchRef}</div>
                            </div>
                          </td>
                          <td data-label="Counterparty">
                            <div className="fw-medium wm-fs-xs">{s.counterparty}</div>
                            <div className="wm-fs-xs wm-text-tertiary">{relativeTime(s.createdAt)}</div>
                          </td>
                          <td data-label="Category">
                            <span className="wm-chip wm-chip--sq wm-chip--slate text-uppercase">{s.channel}</span>{" "}
                            <span className="wm-fs-xs text-capitalize">{s.category.replace("-", " ")}</span>
                          </td>
                          <td data-label="Items">
                            <span className="wm-num fw-bold wm-fs-xs">{s.itemsCount}</span>
                          </td>
                          <td data-label="Amount">
                            <span className="wm-mono fw-bold wm-fs-xs">{kes(s.amountKes)}</span>
                          </td>
                          <td data-label="Status">
                            <span
                              className={`wm-chip ${
                                s.status === "settled"
                                  ? "wm-chip--success"
                                  : s.status === "failed"
                                  ? "wm-chip--danger"
                                  : "wm-chip--warning"
                              }`}
                            >
                              {s.status}
                            </span>
                          </td>
                          <td className="text-end" data-label="Action">
                            <button
                              type="button"
                              className={`wm-btn wm-btn--xs ${
                                s.status !== "settled" && canApprove ? "wm-btn--success" : "wm-btn--outline"
                              }`}
                              onClick={() => onOpenOverlay("settlement-detail", { id: s.id })}
                            >
                              {s.status !== "settled" && canApprove ? "Co-Sign & Settle" : "Inspect"}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="wm-table-wrap wm-table-wrap--stack">
                  <table className="wm-table wm-table--stack">
                    <thead>
                      <tr>
                        <th>Virtual Account</th>
                        <th>Member</th>
                        <th>Partner Bank / Paybill</th>
                        <th>Holding Balance</th>
                        <th>Last Credit</th>
                        <th>Salary Redirect</th>
                        <th className="text-end">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {virtualAccounts.map((v) => (
                        <tr
                          key={v.id}
                          className="wm-row-clickable"
                          onClick={() => onOpenOverlay("virtual-account", { id: v.id })}
                        >
                          <td className="wm-td-head" data-label="Virtual Acct">
                            <div className="wm-mono fw-bold wm-fs-xs wm-text-brand">{v.id}</div>
                            <div className="wm-mono wm-fs-xs wm-text-tertiary">{v.accountNoMasked}</div>
                          </td>
                          <td data-label="Member">
                            <div className="fw-semibold wm-fs-sm">{v.memberName}</div>
                            <div className="wm-mono wm-fs-xs wm-text-tertiary">{v.memberId}</div>
                          </td>
                          <td data-label="Bank">
                            <div className="wm-fs-xs fw-medium">{v.bankName}</div>
                            <div className="wm-mono wm-fs-xs wm-text-tertiary">Paybill {v.paybill}</div>
                          </td>
                          <td data-label="Balance">
                            <span className="wm-mono fw-bold wm-fs-xs">{kes(v.balanceKes)}</span>
                          </td>
                          <td data-label="Last Credit">
                            <div className="wm-mono wm-fs-xs wm-text-success">+{kes(v.lastCreditKes)}</div>
                            <div className="wm-fs-xs wm-text-tertiary">{relativeTime(v.lastCreditAt)}</div>
                          </td>
                          <td data-label="Redirect">
                            <span className={`wm-chip ${v.salaryRedirectActive ? "wm-chip--success" : "wm-chip--slate"}`}>
                              {v.salaryRedirectActive ? "Auto-Sweep" : "Manual"}
                            </span>
                          </td>
                          <td className="text-end" data-label="Action" onClick={(e) => e.stopPropagation()}>
                            <button
                              type="button"
                              className="wm-btn wm-btn--outline-primary wm-btn--xs"
                              onClick={() => onOpenOverlay("virtual-account", { id: v.id })}
                            >
                              Inspect <i className="bi bi-arrow-right" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            {/* S6 — Commissions Payable (by Recruiter → AD-10) */}
            <section className="wm-card mb-4 wm-reveal" aria-label="Commissions payable by recruiter">
              <div className="wm-section-head">
                <div>
                  <h2 className="wm-section-title">
                    <span className="wm-section-tag">S6</span>
                    Commissions Payable by Recruiter
                    <span className="wm-chip wm-chip--accent">{kes(stats.commissionsPayableKes)} due</span>
                  </h2>
                  <p className="wm-section-sub">
                    All 10 ground recruiters: per-head (500 KES on solid placement) · monthly recurring (1,200 KES/active abroad client) · referral (+50 KES/active client).
                  </p>
                </div>
                <div className="d-flex align-items-center gap-2 flex-wrap">
                  {canPayComm && stats.commissionsPayableKes > 0 && (
                    <button
                      type="button"
                      className="wm-btn wm-btn--success wm-btn--sm"
                      onClick={() => onOpenOverlay("pay-commissions")}
                    >
                      <i className="bi bi-wallet2" /> Batch Settle ({kes(stats.commissionsPayableKes)})
                    </button>
                  )}
                  <button type="button" className="wm-link-btn" onClick={() => onNavigate("/admin/recruiters")}>
                    Open Recruiters (AD-10) <i className="bi bi-arrow-right" />
                  </button>
                </div>
              </div>

              <div className="wm-table-wrap wm-table-wrap--stack">
                <table className="wm-table wm-table--stack">
                  <thead>
                    <tr>
                      <th>Recruiter / County</th>
                      <th>Commission Model</th>
                      <th>Solid / Recruits</th>
                      <th>Active Referrals</th>
                      <th>Payout Destination</th>
                      <th>Payable Now</th>
                      <th>Paid All-Time</th>
                      <th className="text-end">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recruiters.map((r) => (
                      <tr
                        key={r.id}
                        className="wm-row-clickable"
                        onClick={() => onOpenOverlay("recruiter-detail", { id: r.id })}
                      >
                        <td className="wm-td-head" data-label="Recruiter">
                          <div>
                            <div className="fw-semibold wm-fs-sm">{r.name}</div>
                            <div className="wm-fs-xs wm-text-tertiary">
                              <span className="wm-mono">{r.id}</span> · {r.county}
                            </div>
                          </div>
                        </td>
                        <td data-label="Model">
                          <span
                            className={`wm-chip wm-chip--sq ${
                              r.commissionModel === "per-head" ? "wm-chip--primary" : "wm-chip--purple"
                            }`}
                          >
                            {r.commissionModel === "per-head" ? "500 KES / Head" : "1,200 KES / Mo"}
                          </span>
                        </td>
                        <td data-label="Solid / Leads">
                          <span className="wm-num fw-bold wm-fs-xs">{r.solidCount}</span>
                          <span className="wm-text-tertiary wm-fs-xs"> / {r.recruitsCount}</span>
                        </td>
                        <td data-label="Referrals">
                          <span className="wm-num wm-fs-xs">{r.referralsActive} (+50 KES)</span>
                        </td>
                        <td data-label="Destination">
                          <span className="wm-mono wm-fs-xs">
                            {r.payoutMethod.toUpperCase()} · {r.accountNumber}
                          </span>
                        </td>
                        <td data-label="Payable">
                          <span
                            className={`wm-mono fw-bold wm-fs-xs ${
                              r.commissionsPayableKes > 0 ? "wm-text-accent" : "wm-text-muted"
                            }`}
                          >
                            {kes(r.commissionsPayableKes)}
                          </span>
                        </td>
                        <td data-label="Paid All-Time">
                          <span className="wm-mono wm-fs-xs wm-text-success">{kes(r.commissionsPaidKes)}</span>
                        </td>
                        <td className="text-end" data-label="Action" onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            className="wm-btn wm-btn--outline wm-btn--xs"
                            onClick={() => onOpenOverlay("recruiter-detail", { id: r.id })}
                          >
                            Ledger <i className="bi bi-arrow-right" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* S7 — Finance Alerts (Overdue clusters · Failed collections · Reconciliation drift · Treasury shortfalls) */}
            <section className="wm-card mb-4 wm-reveal" aria-label="Finance alerts">
              <div className="wm-section-head">
                <div>
                  <h2 className="wm-section-title">
                    <span className="wm-section-tag">S7</span>
                    Finance Alerts &amp; Reconciliation Exceptions
                    <span className="wm-chip wm-chip--danger">
                      {financeAlerts.filter((a) => a.status === "open").length} open
                    </span>
                  </h2>
                  <p className="wm-section-sub">
                    Overdue clusters, failed M-Pesa STK collections, external statement drift, and B2C float thresholds.
                  </p>
                </div>
              </div>

              <div className="row row-cols-1 row-cols-md-2 g-3">
                {financeAlerts.map((alt) => {
                  const isOpen = alt.status === "open";
                  const tone = !isOpen
                    ? "wm-fin-alert--resolved"
                    : alt.severity === "critical"
                    ? "wm-fin-alert--critical"
                    : "wm-fin-alert--warning";
                  return (
                    <div className="col" key={alt.id}>
                      <div className={`wm-fin-alert ${tone} ${flashMap[alt.id] || ""}`}>
                        <div>
                          <div className="d-flex align-items-center justify-content-between gap-2 mb-2">
                            <SeverityBadge severity={alt.severity} />
                            <span className="wm-mono wm-fs-xs wm-text-tertiary">
                              {alt.id} · {alt.slaLabel}
                            </span>
                          </div>
                          <h3 className="wm-fs-sm fw-bold mb-1">{alt.title}</h3>
                          <p className="wm-fs-xs wm-text-secondary m-0">{alt.description}</p>
                        </div>
                        <div className="d-flex align-items-center justify-content-between gap-2 pt-2 border-top">
                          <div>
                            <span className="wm-kv-label">Exposure</span>
                            <span className="wm-mono fw-bold wm-fs-sm">{kes(alt.exposureKes)}</span>
                          </div>
                          {isOpen ? (
                            <div className="d-flex gap-1">
                              <button
                                type="button"
                                className="wm-btn wm-btn--primary wm-btn--xs"
                                onClick={() => {
                                  if (alt.category === "reconciliation-drift")
                                    onOpenOverlay("ledger-reconcile", { rail: "mpesa" });
                                  else if (alt.category === "overdue-cluster")
                                    onOpenOverlay("loan-detail", { id: alt.entityRef });
                                  else if (alt.category === "failed-collection")
                                    onOpenOverlay("virtual-account", { id: alt.entityRef });
                                  else onOpenOverlay("settlement-detail", { id: alt.entityRef });
                                }}
                              >
                                Inspect &amp; Act
                              </button>
                              <button
                                type="button"
                                className="wm-btn wm-btn--ghost wm-btn--xs"
                                onClick={() => resolveFinanceAlert(alt.id, "Triaged and resolved in AD-6")}
                              >
                                Resolve
                              </button>
                            </div>
                          ) : (
                            <span className="wm-chip wm-chip--success">
                              <i className="bi bi-check-circle-fill" /> Resolved
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* S8 — Quick Actions + Double-Entry Ledger Stream */}
            <section className="wm-card wm-reveal" aria-label="Finance quick actions and ledger">
              <div className="wm-section-head">
                <div>
                  <h2 className="wm-section-title">
                    <span className="wm-section-tag">S8</span>
                    Finance Quick Actions &amp; Double-Entry Ledger Stream
                    <span className="wm-chip wm-chip--slate">{ledgerTransactions.length} entries</span>
                  </h2>
                  <p className="wm-section-sub">
                    Execute 2FA + 4-eyes financial operations or inspect the immutable double-entry ledger.
                  </p>
                </div>
              </div>

              <div className="row row-cols-2 row-cols-sm-3 row-cols-xl-6 g-2 mb-4">
                {canApprove && (
                  <>
                    <div className="col">
                      <button
                        type="button"
                        className="wm-fin-qa"
                        onClick={() => onOpenOverlay("approve-loan")}
                      >
                        <span className="wm-fin-qa-icon wm-tile--success">
                          <i className="bi bi-cash-stack" />
                        </span>
                        <span>
                          <strong className="d-block wm-fs-xs wm-text-primary">Approve Loan</strong>
                          <span className="d-block wm-fs-xs wm-text-tertiary">4-Eyes disburse</span>
                        </span>
                      </button>
                    </div>
                    <div className="col">
                      <button
                        type="button"
                        className="wm-fin-qa"
                        onClick={() => onOpenOverlay("disburse-advance")}
                      >
                        <span className="wm-fin-qa-icon wm-tile--purple">
                          <i className="bi bi-lightning-charge-fill" />
                        </span>
                        <span>
                          <strong className="d-block wm-fs-xs wm-text-primary">Disburse Advance</strong>
                          <span className="d-block wm-fs-xs wm-text-tertiary">1–3 mo bridge</span>
                        </span>
                      </button>
                    </div>
                    <div className="col">
                      <button
                        type="button"
                        className="wm-fin-qa"
                        onClick={() => onOpenOverlay("record-repayment")}
                      >
                        <span className="wm-fin-qa-icon wm-tile--primary">
                          <i className="bi bi-arrow-down-left-circle-fill" />
                        </span>
                        <span>
                          <strong className="d-block wm-fs-xs wm-text-primary">Post Repayment</strong>
                          <span className="d-block wm-fs-xs wm-text-tertiary">STK / Virtual</span>
                        </span>
                      </button>
                    </div>
                    <div className="col">
                      <button
                        type="button"
                        className="wm-fin-qa"
                        onClick={() => onOpenOverlay("ledger-reconcile")}
                      >
                        <span className="wm-fin-qa-icon wm-tile--info">
                          <i className="bi bi-check2-all" />
                        </span>
                        <span>
                          <strong className="d-block wm-fs-xs wm-text-primary">Reconcile</strong>
                          <span className="d-block wm-fs-xs wm-text-tertiary">Sync statements</span>
                        </span>
                      </button>
                    </div>
                  </>
                )}
                {canPayComm && (
                  <div className="col">
                    <button
                      type="button"
                      className="wm-fin-qa"
                      onClick={() => onOpenOverlay("pay-commissions")}
                    >
                      <span className="wm-fin-qa-icon wm-tile--accent">
                        <i className="bi bi-wallet2" />
                      </span>
                      <span>
                        <strong className="d-block wm-fs-xs wm-text-primary">Pay Commissions</strong>
                        <span className="d-block wm-fs-xs wm-text-tertiary">Recruiter batch</span>
                      </span>
                    </button>
                  </div>
                )}
                {canChangeFig && (
                  <div className="col">
                    <button
                      type="button"
                      className="wm-fin-qa"
                      onClick={() => onOpenOverlay("change-figure")}
                    >
                      <span className="wm-fin-qa-icon wm-tile--warning">
                        <i className="bi bi-sliders2" />
                      </span>
                      <span>
                        <strong className="d-block wm-fs-xs wm-text-primary">Change Figure</strong>
                        <span className="d-block wm-fs-xs wm-text-tertiary">Record authority</span>
                      </span>
                    </button>
                  </div>
                )}
              </div>

              <div className="wm-table-wrap wm-table-wrap--stack">
                <table className="wm-table wm-table--stack">
                  <thead>
                    <tr>
                      <th>Ledger Entry / Ref</th>
                      <th>Counterparty</th>
                      <th>Debit Account</th>
                      <th>Credit Account</th>
                      <th>Amount</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ledgerTransactions.slice(0, 10).map((t) => (
                      <tr key={t.id}>
                        <td className="wm-td-head" data-label="Ledger Ref">
                          <div>
                            <div className="wm-mono fw-bold wm-fs-xs">{t.id}</div>
                            <div className="wm-fs-xs wm-text-tertiary">
                              {t.txnRef} · {fmtDate(t.date)}
                            </div>
                          </div>
                        </td>
                        <td data-label="Counterparty">
                          <div className="fw-medium wm-fs-xs">{t.counterparty}</div>
                          <div className="wm-fs-xs wm-text-tertiary">{t.note}</div>
                        </td>
                        <td data-label="Debit">
                          <span className="wm-mono wm-fs-xs">{t.debitAccount}</span>
                        </td>
                        <td data-label="Credit">
                          <span className="wm-mono wm-fs-xs">{t.creditAccount}</span>
                        </td>
                        <td data-label="Amount">
                          <span className="wm-mono fw-bold wm-fs-xs">{kes(t.amountKes)}</span>
                        </td>
                        <td data-label="Status">
                          <span
                            className={`wm-chip ${
                              t.status === "posted"
                                ? "wm-chip--success"
                                : t.status === "exception"
                                ? "wm-chip--danger"
                                : "wm-chip--warning"
                            }`}
                          >
                            {t.status}
                          </span>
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
