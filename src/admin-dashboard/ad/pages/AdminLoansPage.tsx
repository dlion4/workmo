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
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { useAdminState } from "../services/stateStore";
import { ContractType, Loan, LoanCollection, Region } from "../types";
import { StatCard } from "../components/shared/StatCard";
import { ContractBadge, LoanStatusChip, RegionBadge, SimulatedBadge } from "../components/shared/Badges";
import { ProgressRing } from "../components/shared/ProgressRing";
import { ActionsMenu, ActionMenuItem } from "../components/shared/ActionsMenu";
import { ad7LegacyClearanceCerts, ad7SettledThisMonthIds, LOAN_COSIGN_THRESHOLD_KES, nplTrendSeed } from "../data/ad7MockData";
import {
  kes,
  fmtShortDate,
  fmtDate,
  relativeTime,
  CONTRACT_LABELS,
  REGION_LABELS,
  contractColorVar,
  regionColorVar,
  toCsv,
  triggerDownload,
} from "../utils/format";

interface AdminLoansPageProps {
  onOpenOverlay: (overlayKey: string, params?: Record<string, string>) => void;
  onNavigate: (path: string) => void;
}

const ACTIVE_STATUSES: Loan["status"][] = ["disbursed", "repaying", "overdue"];
const PENDING_STATUSES: Loan["status"][] = ["applied", "approved"];
const COLLECTION_RISK: Record<LoanCollection["status"], number> = {
  missed: 0,
  grace: 1,
  retrying: 2,
  scheduled: 3,
  collected: 4,
  "not-started": 5,
};

const loanColumnHelper = createColumnHelper<Loan>();
type LoanColDef = ColumnDef<Loan, any>;

export function AdminLoansPage({ onOpenOverlay, onNavigate }: AdminLoansPageProps) {
  const {
    loans,
    members,
    loanCollections,
    ledgerTransactions,
    auditEntries,
    stats,
    roleMeta,
    role,
    can,
    flashMap,
    retryLoanCollection,
    grantCollectionGrace,
    addToast,
  } = useAdminState();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [contractFilter, setContractFilter] = useState("all");
  const [regionFilter, setRegionFilter] = useState("all");
  const [sorting, setSorting] = useState<SortingState>([]);

  useEffect(() => {
    document.title = "WORKMO — AD-7 Loans & Repayments";
  }, []);

  const scopeOk = can("view:finance");
  const canApprove = can("approve:loans");
  const canMarkFree = can("mark:loan-free");
  const canChangeFig = can("change:figures");
  const canViewClients = can("view:clients");

  const memberMap = useMemo(() => new Map(members.map((m) => [m.id, m])), [members]);

  // S1 — KPI computation
  const metrics = useMemo(() => {
    const activeLoans = loans.filter((l) => ACTIVE_STATUSES.includes(l.status));
    const outstandingKes = activeLoans.reduce((s, l) => s + l.balanceKes, 0);
    const overdueKes = loans.filter((l) => l.status === "overdue").reduce((s, l) => s + l.balanceKes, 0);
    const base = stats.totalFinancedKes || loans.reduce((s, l) => s + l.principalKes, 0) || 1;
    const nplPct = (overdueKes / base) * 100;
    const settledThisMonth = loans.filter(
      (l) =>
        l.status === "settled" &&
        (l.clearedAt
          ? Date.now() - new Date(l.clearedAt).getTime() <= 30 * 86_400_000
          : ad7SettledThisMonthIds.includes(l.id))
    ).length;
    const pendingQueue = loans.filter((l) => PENDING_STATUSES.includes(l.status));
    const recoveryBase = loans.reduce((s, l) => s + l.totalRepayableKes, 0) || 1;
    const recoveryPct = (loans.reduce((s, l) => s + l.repaidKes, 0) / recoveryBase) * 100;

    return {
      activeCount: activeLoans.length,
      disbursedCount: loans.filter((l) => l.status === "disbursed").length,
      repayingCount: loans.filter((l) => l.status === "repaying").length,
      overdueCount: loans.filter((l) => l.status === "overdue").length,
      writtenOffCount: loans.filter((l) => l.status === "written-off").length,
      declinedCount: loans.filter((l) => l.status === "declined").length,
      outstandingKes,
      overdueKes,
      nplPct,
      settledThisMonth,
      pendingQueue,
      pendingRequestedKes: pendingQueue.reduce((s, l) => s + l.principalKes, 0),
      recoveryPct,
      certifiedCount: loans.filter((l) => l.clearanceCertNo || ad7LegacyClearanceCerts[l.id]).length,
      totalRepaidKes: loans.reduce((s, l) => s + l.repaidKes, 0),
    };
  }, [loans, stats.totalFinancedKes]);

  // S2 — filter
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return loans.filter((l) => {
      const m = memberMap.get(l.memberId);
      if (
        q &&
        ![l.id, l.memberName, l.memberId, l.recruiterName || "", CONTRACT_LABELS[l.contractType], l.status, m?.county || ""]
          .join(" ")
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      if (statusFilter !== "all" && l.status !== statusFilter) return false;
      if (contractFilter !== "all" && l.contractType !== contractFilter) return false;
      if (regionFilter !== "all" && (m?.region || "gulf") !== regionFilter) return false;
      return true;
    });
  }, [loans, search, statusFilter, contractFilter, regionFilter, memberMap]);

  const hasFilters =
    Boolean(search) || statusFilter !== "all" || contractFilter !== "all" || regionFilter !== "all";
  const clearFilters = () => {
    setSearch("");
    setStatusFilter("all");
    setContractFilter("all");
    setRegionFilter("all");
  };

  // S4/S6/S7 working sets
  const eligibleForWorkout = useMemo(
    () => loans.filter((l) => ACTIVE_STATUSES.includes(l.status) && l.balanceKes > 0),
    [loans]
  );
  const eligibleForLoanFree = useMemo(
    () => loans.filter((l) => ACTIVE_STATUSES.includes(l.status) && !l.clearanceCertNo && l.status !== "declined"),
    [loans]
  );
  const certifiedLoans = useMemo(
    () => loans.filter((l) => Boolean(l.clearanceCertNo || ad7LegacyClearanceCerts[l.id])),
    [loans]
  );

  const rowActions = (l: Loan): ActionMenuItem[] => {
    const activeFacility = ACTIVE_STATUSES.includes(l.status);
    const inQueue = PENDING_STATUSES.includes(l.status);
    return [
      { label: "View loan detail", icon: "bi-eye", onClick: () => onOpenOverlay("loan-detail", { id: l.id }) },
      {
        label: "Approve & disburse…", icon: "bi-check-circle", tone: "success", separatorBefore: true,
        hidden: !canApprove || !inQueue,
        onClick: () => onOpenOverlay("loan-decision", { id: l.id, decision: "approve" }),
      },
      {
        label: "Decline application…", icon: "bi-x-circle", tone: "danger",
        hidden: !canApprove || !inQueue,
        onClick: () => onOpenOverlay("loan-decision", { id: l.id, decision: "decline" }),
      },
      {
        label: "Post repayment", icon: "bi-arrow-down-left-circle", tone: "success",
        hidden: !canApprove || inQueue || l.balanceKes <= 0,
        onClick: () => onOpenOverlay("record-repayment", { loanId: l.id }),
      },
      {
        label: "Restructure…", icon: "bi-arrow-repeat", tone: "warning", separatorBefore: true,
        hidden: !canApprove || !activeFacility || l.balanceKes <= 0,
        onClick: () => onOpenOverlay("loan-restructure", { id: l.id }),
      },
      {
        label: "Write-off…", icon: "bi-journal-x", tone: "danger",
        hidden: !canApprove || !activeFacility || l.balanceKes <= 0,
        onClick: () => onOpenOverlay("loan-writeoff", { id: l.id }),
      },
      {
        label: "Mark loan-free (4-Eyes)", icon: "bi-award-fill", tone: "success", separatorBefore: true,
        hidden: !canMarkFree || !activeFacility || Boolean(l.clearanceCertNo),
        onClick: () => onOpenOverlay("loan-free", { id: l.id }),
      },
      {
        label: "Change figure (2FA)", icon: "bi-sliders2",
        hidden: !canChangeFig,
        onClick: () => onOpenOverlay("change-figure", { loanId: l.id }),
      },
      {
        label: "Open client 360°", icon: "bi-person-badge", separatorBefore: true,
        hidden: !canViewClients,
        onClick: () => onOpenOverlay("client-detail", { id: l.memberId }),
      },
    ];
  };

  // S2 — TanStack Loans table
  const loanColumns: LoanColDef[] = useMemo(
    () => [
      loanColumnHelper.accessor("id", {
        header: "Loan Ref",
        cell: ({ row }) => (
          <div>
            <span className="wm-mono fw-bold wm-fs-xs wm-text-brand">{row.original.id}</span>
            <div className="wm-fs-xs wm-text-tertiary">
              {row.original.model.toUpperCase()} · {row.original.termMonths || 0}m
            </div>
          </div>
        ),
      }),
      loanColumnHelper.accessor("memberName", {
        header: "Client / Recruiter",
        cell: ({ row }) => {
          const l = row.original;
          const m = memberMap.get(l.memberId);
          return (
            <div>
              <div className="fw-semibold wm-fs-sm">{l.memberName}</div>
              <div className="wm-fs-xs wm-text-tertiary">
                <span className="wm-mono">{l.memberId}</span> · {m?.county || "—"}
              </div>
              <div className="d-flex align-items-center gap-1 mt-1 flex-wrap">
                {m && <RegionBadge region={m.region} />}
                <span className="wm-fs-xs wm-text-tertiary">{l.recruiterName || m?.recruiterName || "Direct"}</span>
              </div>
            </div>
          );
        },
      }),
      loanColumnHelper.accessor("contractType", {
        header: "Contract",
        cell: (info) => <ContractBadge contract={info.getValue()} compact />,
      }),
      loanColumnHelper.accessor("principalKes", {
        header: "Principal / Repaid",
        cell: ({ row }) => (
          <div>
            <div className="wm-mono fw-semibold wm-fs-xs">{kes(row.original.principalKes)}</div>
            <div className="wm-fs-xs wm-text-tertiary">
              Repaid <span className="wm-mono wm-text-success">{kes(row.original.repaidKes)}</span>
            </div>
          </div>
        ),
      }),
      loanColumnHelper.accessor("balanceKes", {
        header: "Balance",
        cell: ({ row }) => {
          const l = row.original;
          return (
            <span
              className={`wm-mono fw-bold wm-fs-xs ${
                l.status === "overdue" ? "wm-text-danger" : l.balanceKes === 0 ? "wm-text-success" : ""
              }`}
            >
              {kes(l.balanceKes)}
            </span>
          );
        },
      }),
      loanColumnHelper.accessor("nextInstalmentAt", {
        header: "Next Due (EAT)",
        cell: ({ row }) => {
          const l = row.original;
          const inQueue = PENDING_STATUSES.includes(l.status);
          return (
            <div>
              <div className="wm-fs-xs">{inQueue ? "Awaiting disbursement" : fmtShortDate(l.nextInstalmentAt)}</div>
              <div className="wm-fs-xs wm-text-tertiary">
                {l.instalmentKes > 0 ? `Instalment ${kes(l.instalmentKes)}` : "No instalment"}
              </div>
            </div>
          );
        },
      }),
      loanColumnHelper.accessor("status", {
        header: "Status",
        cell: (info) => <LoanStatusChip status={info.getValue()} />,
      }),
      loanColumnHelper.display({
        id: "actions",
        header: () => <span className="d-block text-end">Actions</span>,
        enableSorting: false,
        cell: ({ row }) => (
          <div className="text-end">
            <ActionsMenu items={rowActions(row.original)} compact label={`Actions for ${row.original.id}`} />
          </div>
        ),
      }),
      // eslint-disable-next-line react-hooks/exhaustive-deps
    ],
    [role, can, canApprove, canMarkFree, canChangeFig, canViewClients, memberMap]
  );

  const loanTable = useReactTable({
    data: filtered,
    columns: loanColumns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  // S5 — Collection monitoring rows (risk-first ordering)
  const collectionRows = useMemo(
    () =>
      loans
        .map((loan) => ({ loan, coll: loanCollections.find((c) => c.loanId === loan.id) }))
        .filter((x): x is { loan: Loan; coll: LoanCollection } => Boolean(x.coll))
        .sort(
          (a, b) =>
            COLLECTION_RISK[a.coll.status] - COLLECTION_RISK[b.coll.status] ||
            b.coll.missedPayments - a.coll.missedPayments
        ),
    [loans, loanCollections]
  );

  // S8 — Analytics
  const analytics = useMemo(() => {
    const byContractMap = new Map<ContractType, number>();
    const byRegionMap = new Map<Region, number>();
    const byStatusMap = new Map<string, number>();
    loans.forEach((l) => {
      byStatusMap.set(l.status, (byStatusMap.get(l.status) || 0) + 1);
      if (ACTIVE_STATUSES.includes(l.status) && l.balanceKes > 0) {
        byContractMap.set(l.contractType, (byContractMap.get(l.contractType) || 0) + l.balanceKes);
        const reg = memberMap.get(l.memberId)?.region || "gulf";
        byRegionMap.set(reg, (byRegionMap.get(reg) || 0) + l.balanceKes);
      }
    });
    const total = Array.from(byContractMap.values()).reduce((s, v) => s + v, 0) || 1;
    return {
      byContract: Array.from(byContractMap.entries()).map(([k, v]) => ({
        key: k, label: CONTRACT_LABELS[k], color: contractColorVar(k), kes: v,
      })),
      byRegion: Array.from(byRegionMap.entries()).map(([k, v]) => ({
        key: k, label: REGION_LABELS[k], color: regionColorVar(k), kes: v,
      })),
      byStatus: Array.from(byStatusMap.entries()).map(([k, v]) => ({
        key: k, label: k[0].toUpperCase() + k.slice(1), count: v,
      })),
      total,
    };
  }, [loans, memberMap]);

  const trend = useMemo(
    () => [
      ...nplTrendSeed,
      {
        month: "Mar",
        nplPct: Number(metrics.nplPct.toFixed(1)),
        recoveryPct: Number(metrics.recoveryPct.toFixed(1)),
        overdueKes: metrics.overdueKes,
      },
    ],
    [metrics.nplPct, metrics.recoveryPct, metrics.overdueKes]
  );

  const loanAudit = useMemo(() => auditEntries.filter((a) => a.entity === "Loan"), [auditEntries]);

  // Exports
  const exportLoansCsv = () => {
    const csv = toCsv(
      filtered.map((l) => ({
        loanId: l.id,
        memberId: l.memberId,
        memberName: l.memberName,
        contract: l.contractType,
        principalKes: l.principalKes,
        repaidKes: l.repaidKes,
        balanceKes: l.balanceKes,
        writtenOffKes: l.writtenOffKes || 0,
        instalmentKes: l.instalmentKes,
        model: l.model,
        termMonths: l.termMonths,
        status: l.status,
        nextInstalmentAt: PENDING_STATUSES.includes(l.status) ? "Awaiting disbursement" : fmtShortDate(l.nextInstalmentAt),
        clearanceCertNo: l.clearanceCertNo || "",
      }))
    );
    triggerDownload("workmo-loans-ad7.csv", csv, "text/csv;charset=utf-8;");
    addToast("success", "Loans CSV Exported", `Downloaded ${filtered.length} loan accounts from the AD-7 register.`);
  };

  const exportCollectionsCsv = () => {
    const csv = toCsv(
      collectionRows.map(({ loan, coll }) => ({
        loanId: coll.loanId,
        client: coll.memberName,
        county: memberMap.get(coll.memberId)?.county || "",
        mode: coll.mode,
        channel: coll.channel,
        status: coll.status,
        amountDueKes: coll.amountDueKes,
        attempts: coll.attempts,
        missedPayments: coll.missedPayments,
        lastOutcome: coll.lastOutcome,
        nextRetryAt: coll.nextRetryAt ? fmtShortDate(coll.nextRetryAt) : "",
        graceEndsAt: coll.graceEndsAt ? fmtShortDate(coll.graceEndsAt) : "",
        loanStatus: loan.status,
      }))
    );
    triggerDownload("workmo-loan-collections-ad7.csv", csv, "text/csv;charset=utf-8;");
    addToast("success", "Collections CSV Exported", `Downloaded ${collectionRows.length} collection records.`);
  };

  return (
    <div className="page-admin-loans">
      <div className="wm-page-container">
        {/* Header */}
        <div className="wm-page-head">
          <div>
            <div className="wm-breadcrumb">
              <button type="button" onClick={() => onNavigate("/admin")}>Command</button>
              <i className="bi bi-chevron-right" />
              <span>Loans &amp; Repayments</span>
            </div>
            <h1 className="wm-page-title">
              Loans &amp; Repayments
              <span className="wm-page-code">AD-7</span>
            </h1>
            <p className="wm-page-subtitle">
              Administer every loan facility — approve, disburse, monitor collections, restructure, write off, and certify clients loan-free with 2FA, 4-eyes co-sign, and immutable audit.
            </p>
          </div>
          <div className="d-flex align-items-center gap-2 flex-wrap">
            <span className="wm-chip wm-chip--slate"><i className="bi bi-person-badge" /> {roleMeta.title}</span>
            <span className="wm-chip wm-chip--warning"><i className="bi bi-shield-lock-fill" /> 2FA + 4-Eyes</span>
            {scopeOk && (
              <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={exportLoansCsv}>
                <i className="bi bi-download" /> Loans CSV
              </button>
            )}
            {can("export:audit") && (
              <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => onOpenOverlay("audit-export", { scope: "loans" })}>
                <i className="bi bi-file-earmark-binary" /> HMAC Audit
              </button>
            )}
            {canApprove && metrics.pendingQueue.length > 0 && (
              <button
                type="button"
                className="wm-btn wm-btn--primary wm-btn--sm"
                onClick={() => onOpenOverlay("loan-decision", { id: metrics.pendingQueue[0].id, decision: "approve" })}
              >
                <i className="bi bi-check2-circle" /> Decide Next Loan
              </button>
            )}
          </div>
        </div>

        {!scopeOk ? (
          <div className="wm-card wm-scope-notice wm-reveal">
            <span className="wm-stat-icon wm-tile--warning mx-auto mb-3" style={{ width: 56, height: 56, fontSize: "1.4rem" }}>
              <i className="bi bi-shield-lock-fill" />
            </span>
            <h2 className="wm-font-display fw-bold fs-4 mb-2">Loans &amp; Repayments is outside your RBAC scope</h2>
            <p className="wm-fs-sm wm-text-secondary mb-2">
              Signed in as <strong>{roleMeta.title}</strong> ({roleMeta.subtitle}).
            </p>
            <p className="wm-fs-sm wm-text-secondary mb-4">
              Loan approvals, disbursements, restructures, write-offs and loan-free certifications belong to Super Admin and Finance Admin scopes. For every other role these sections and controls are removed from the DOM entirely — hidden, never disabled.
            </p>
            <div className="d-flex justify-content-center gap-2 flex-wrap">
              <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => onNavigate("/admin")}>
                <i className="bi bi-speedometer2" /> Back to Command (AD-1)
              </button>
              <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => onNavigate("/admin/finance")}>
                Finance Overview (AD-6)
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* ═════════ S1 — KPI Row ═════════ */}
            <section className="mb-4 wm-reveal" aria-label="Loan portfolio KPIs">
              <div className="wm-section-head mb-3">
                <div>
                  <h2 className="wm-section-title">
                    <span className="wm-section-tag">S1</span>
                    Loan Portfolio KPIs
                    <span className="wm-chip wm-chip--slate">{loans.length} facilities</span>
                    {metrics.writtenOffCount > 0 && <span className="wm-chip wm-chip--slate">{metrics.writtenOffCount} written off</span>}
                    {metrics.declinedCount > 0 && <span className="wm-chip wm-chip--danger">{metrics.declinedCount} declined</span>}
                  </h2>
                  <p className="wm-section-sub">Active loans, outstanding principal + charges, collections performance, NPL, and month-to-date settlements.</p>
                </div>
                <SimulatedBadge note="One Ledger · Loans" />
              </div>

              <div className="row row-cols-1 row-cols-sm-2 row-cols-xl-3 row-cols-xxl-6 g-3">
                <div className="col">
                  <StatCard
                    label="Active Loans"
                    value={metrics.activeCount}
                    icon="bi-collection-fill"
                    tone="primary"
                    delta="Disbursed + repaying"
                    deltaType="neutral"
                    subtext={`${metrics.pendingQueue.length} awaiting decision`}
                    onClick={() => setStatusFilter("repaying")}
                  />
                </div>
                <div className="col">
                  <StatCard
                    label="Outstanding KES"
                    value={metrics.outstandingKes}
                    formatter={kes}
                    icon="bi-cash-stack"
                    tone="warning"
                    delta="Principal + charges"
                    deltaType="neutral"
                    subtext={`${metrics.activeCount} active facilities`}
                  />
                </div>
                <div className="col">
                  <StatCard
                    label="Repaying"
                    value={metrics.repayingCount}
                    icon="bi-arrow-repeat"
                    tone="accent"
                    delta="On schedule"
                    deltaType="positive"
                    subtext="Sweep · STK · bank"
                    onClick={() => setStatusFilter("repaying")}
                  />
                </div>
                <div className="col">
                  <StatCard
                    label="Overdue"
                    value={metrics.overdueCount}
                    icon="bi-exclamation-octagon-fill"
                    tone="danger"
                    delta={kes(metrics.overdueKes)}
                    deltaType="urgent"
                    pulse={metrics.overdueCount > 0}
                    subtext="Collections active"
                    onClick={() => setStatusFilter("overdue")}
                  />
                </div>
                <div className="col">
                  <StatCard
                    label="NPL % (Non-Performing)"
                    value={metrics.nplPct}
                    formatter={(v) => `${v.toFixed(1)}%`}
                    icon="bi-percent"
                    tone="purple"
                    delta="Target ≤ 5.0%"
                    deltaType={metrics.nplPct > 5 ? "urgent" : "positive"}
                    subtext="Overdue / financed all-time"
                  />
                </div>
                <div className="col">
                  <StatCard
                    label="Settled This Month"
                    value={metrics.settledThisMonth}
                    icon="bi-patch-check-fill"
                    tone="success"
                    delta={`${metrics.certifiedCount} certified`}
                    deltaType="positive"
                    subtext="Loan-free certificates"
                    onClick={() => setStatusFilter("settled")}
                  />
                </div>
              </div>
            </section>

            {/* ═════════ S2 — Filter bar ═════════ */}
            <div className="wm-filter-bar mb-3 wm-reveal" role="search" aria-label="Filter loans">
              <div className="wm-filter-row">
                <span className="wm-section-tag">S2</span>
                <div className="wm-search-wrap">
                  <i className="bi bi-search" aria-hidden="true" />
                  <input
                    type="search"
                    className="wm-search-input"
                    placeholder="Search loan ref, client, WM-MBR ID, recruiter, county, contract…"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    aria-label="Search loans"
                  />
                </div>
                <span className="wm-fs-xs wm-text-tertiary ms-auto wm-num">
                  Showing <strong>{filtered.length}</strong> of {loans.length}
                </span>
              </div>
              <div className="wm-filter-row">
                <select aria-label="Filter by status" className="wm-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                  <option value="all">Status: All</option>
                  <option value="applied">Applied</option>
                  <option value="approved">Approved</option>
                  <option value="disbursed">Disbursed</option>
                  <option value="repaying">Repaying</option>
                  <option value="overdue">Overdue</option>
                  <option value="settled">Settled</option>
                  <option value="written-off">Written off</option>
                  <option value="declined">Declined</option>
                </select>
                <select aria-label="Filter by contract type" className="wm-select" value={contractFilter} onChange={(e) => setContractFilter(e.target.value)}>
                  <option value="all">Contract: All</option>
                  {(Object.keys(CONTRACT_LABELS) as ContractType[]).map((c) => (
                    <option key={c} value={c}>{CONTRACT_LABELS[c]}</option>
                  ))}
                </select>
                <select aria-label="Filter by placement region" className="wm-select" value={regionFilter} onChange={(e) => setRegionFilter(e.target.value)}>
                  <option value="all">Region: All</option>
                  {(Object.keys(REGION_LABELS) as Region[]).map((r) => (
                    <option key={r} value={r}>{REGION_LABELS[r]}</option>
                  ))}
                </select>
                {hasFilters && (
                  <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={clearFilters}>
                    <i className="bi bi-x-circle" /> Reset
                  </button>
                )}
              </div>
            </div>

            {/* ═════════ S2 — Loans table ═════════ */}
            <section className="wm-card mb-4 wm-reveal" aria-label="Loans register">
              <div className="wm-section-head">
                <div>
                  <h2 className="wm-section-title">
                    <span className="wm-section-tag">S2</span>
                    Loans Register
                    <span className="wm-chip wm-chip--primary">{filtered.length} accounts</span>
                  </h2>
                  <p className="wm-section-sub">
                    Click any row to open the 6-tab Loan Detail Drawer (S3). Row actions adapt to your RBAC scope — unauthorized actions are not rendered.
                  </p>
                </div>
                <button type="button" className="wm-link-btn" onClick={() => onOpenOverlay("loan-detail", { id: filtered[0]?.id || loans[0].id })}>
                  Open first loan <i className="bi bi-arrow-right" />
                </button>
              </div>

              {filtered.length === 0 ? (
                <div className="wm-empty">
                  <i className="bi bi-cash-stack" />
                  <div className="fw-semibold wm-text-primary">No loans match these filters</div>
                  <button type="button" className="wm-btn wm-btn--outline wm-btn--sm mt-1" onClick={clearFilters}>Clear Filters</button>
                </div>
              ) : (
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
                            const label = typeof header === "string" ? header : cell.column.id;
                            return (
                              <td key={cell.id} data-label={label} className={cell.column.id === "id" ? "wm-td-head" : ""}>
                                {flexRender(cell.column.columnDef.cell, cell.getContext())}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            {/* ═════════ S4 — Approval queue ═════════ */}
            <section className="wm-card mb-4 wm-reveal" aria-label="Loan approval queue">
              <div className="wm-section-head">
                <div>
                  <h2 className="wm-section-title">
                    <span className="wm-section-tag">S4</span>
                    Loan Approval Queue
                    <span className="wm-chip wm-chip--warning">{metrics.pendingQueue.length} pending</span>
                    <span className="wm-chip wm-chip--slate">Requested {kes(metrics.pendingRequestedKes)}</span>
                  </h2>
                  <p className="wm-section-sub">
                    Approve → choose channel (SIMULATED) → ledger posted; or decline with a mandatory reason. Every decision is gated by 2FA + 4-eyes co-sign and lands in the audit trail.
                  </p>
                </div>
                {canApprove && metrics.pendingQueue.length > 0 && (
                  <button
                    type="button"
                    className="wm-btn wm-btn--success wm-btn--sm"
                    onClick={() => onOpenOverlay("loan-decision", { id: metrics.pendingQueue[0].id, decision: "approve" })}
                  >
                    <i className="bi bi-shield-check" /> Decide next application
                  </button>
                )}
              </div>

              {metrics.pendingQueue.length === 0 ? (
                <div className="wm-empty">
                  <i className="bi bi-check2-all wm-text-success" />
                  <div className="fw-semibold wm-text-primary">Approval queue is clear</div>
                  <span className="wm-fs-xs">All applications have been decided. New requests appear here the moment AD-4 approves an application.</span>
                </div>
              ) : (
                <div className="row row-cols-1 row-cols-md-2 row-cols-xl-3 g-3">
                  {metrics.pendingQueue.map((l) => {
                    const m = memberMap.get(l.memberId);
                    const needsCosign = l.principalKes >= LOAN_COSIGN_THRESHOLD_KES;
                    return (
                      <div className="col" key={l.id}>
                        <div className={`wm-approval-card ${needsCosign ? "wm-approval-card--cosign" : ""} ${flashMap[l.id] || ""}`}>
                          <div>
                            <div className="d-flex align-items-start justify-content-between gap-2 mb-2 flex-wrap">
                              <div>
                                <span className="wm-mono fw-bold wm-fs-xs wm-text-brand">{l.id}</span>
                                <div className="wm-fs-xs wm-text-tertiary">
                                  {l.model.toUpperCase()} · {l.termMonths || 0} months
                                </div>
                              </div>
                              <div className="d-flex align-items-center gap-1 flex-wrap">
                                <LoanStatusChip status={l.status} />
                                <ContractBadge contract={l.contractType} compact />
                              </div>
                            </div>

                            <div className="fw-bold wm-fs-sm">{l.memberName}</div>
                            <div className="wm-fs-xs wm-text-tertiary mb-2">
                              <span className="wm-mono">{l.memberId}</span> · {m?.county || "—"} · Recruiter: {l.recruiterName || m?.recruiterName || "Direct"}
                            </div>

                            <div className="wm-card--nested wm-kv-grid mb-2">
                              <div>
                                <span className="wm-kv-label">Principal</span>
                                <span className="wm-kv-value wm-mono">{kes(l.principalKes)}</span>
                              </div>
                              <div>
                                <span className="wm-kv-label">Monthly instalment</span>
                                <span className="wm-kv-value wm-mono">{l.instalmentKes > 0 ? kes(l.instalmentKes) : "Lump-sum / none"}</span>
                              </div>
                              <div>
                                <span className="wm-kv-label">Total repayable</span>
                                <span className="wm-kv-value wm-mono">{kes(l.totalRepayableKes)}</span>
                              </div>
                              <div>
                                <span className="wm-kv-label">Requested rail</span>
                                <span className="wm-kv-value text-uppercase">{l.disbursementChannel}</span>
                              </div>
                            </div>

                            <div className="d-flex align-items-center gap-1 flex-wrap">
                              {needsCosign && <span className="wm-risk-chip"><i className="bi bi-people-fill" /> 4-eyes co-sign required</span>}
                              {l.coSignRequired && needsCosign && <span className="wm-chip wm-chip--warning">Co-sign flagged</span>}
                              {!needsCosign && <span className="wm-chip wm-chip--slate">Below co-sign threshold</span>}
                              <span className="wm-chip wm-chip--slate">First due {fmtShortDate(l.nextInstalmentAt)}</span>
                            </div>
                          </div>

                          <div className="d-flex align-items-center justify-content-between gap-2 pt-2 border-top flex-wrap">
                            <button
                              type="button"
                              className="wm-btn wm-btn--outline wm-btn--xs"
                              onClick={() => onOpenOverlay("loan-detail", { id: l.id })}
                            >
                              <i className="bi bi-eye" /> View
                            </button>
                            {canApprove ? (
                              <div className="d-flex gap-1 flex-wrap">
                                <button
                                  type="button"
                                  className="wm-btn wm-btn--outline-danger wm-btn--xs"
                                  onClick={() => onOpenOverlay("loan-decision", { id: l.id, decision: "decline" })}
                                >
                                  Decline
                                </button>
                                <button
                                  type="button"
                                  className="wm-btn wm-btn--success wm-btn--xs"
                                  onClick={() => onOpenOverlay("loan-decision", { id: l.id, decision: "approve" })}
                                >
                                  <i className="bi bi-check-circle" /> Approve &amp; Disburse
                                </button>
                              </div>
                            ) : (
                              <span className="wm-fs-xs wm-text-tertiary">
                                <i className="bi bi-lock me-1" />Decision requires approve:loans
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* ═════════ S5 — Collection monitoring ═════════ */}
            <section className="wm-card mb-4 wm-reveal" aria-label="Collection monitoring">
              <div className="wm-section-head">
                <div>
                  <h2 className="wm-section-title">
                    <span className="wm-section-tag">S5</span>
                    Collection Monitoring
                    <span className="wm-chip wm-chip--sos">{collectionRows.filter((r) => r.coll.status === "missed").length} missed</span>
                    <span className="wm-chip wm-chip--info">{collectionRows.filter((r) => r.coll.status === "grace").length} on grace</span>
                    <SimulatedBadge note="Auto-Debit · STK" />
                  </h2>
                  <p className="wm-section-sub">
                    Auto-collection mode and STK outcomes per facility, missed-payment counters and grace periods. Retries and grace grants are logged; use “Post repayment” to record money actually received.
                  </p>
                </div>
              </div>

              <div className="wm-table-wrap wm-table-wrap--stack">
                <table className="wm-table wm-table--stack">
                  <thead>
                    <tr>
                      <th>Client / Facility</th>
                      <th>Mode</th>
                      <th>Collection status</th>
                      <th>Attempts / Missed</th>
                      <th>Last outcome</th>
                      <th>Grace / Next retry</th>
                      <th className="text-end">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {collectionRows.map(({ loan, coll }) => {
                      const m = memberMap.get(loan.memberId);
                      const graceOrRetry = coll.graceEndsAt
                        ? `Grace until ${fmtShortDate(coll.graceEndsAt)}`
                        : coll.nextRetryAt
                        ? `Next ${fmtShortDate(coll.nextRetryAt)}`
                        : "—";
                      return (
                        <tr
                          key={loan.id}
                          className={`wm-row-clickable ${coll.status === "missed" ? "wm-coll-row--missed" : coll.status === "grace" ? "wm-coll-row--grace" : ""} ${flashMap[loan.id] || ""}`}
                          onClick={() => onOpenOverlay("loan-detail", { id: loan.id })}
                        >
                          <td className="wm-td-head" data-label="Client / Facility">
                            <div className="fw-semibold wm-fs-sm">{loan.memberName}</div>
                            <div className="wm-fs-xs wm-text-tertiary">
                              <span className="wm-mono">{loan.id}</span> · {m?.county || "—"}
                            </div>
                          </td>
                          <td data-label="Mode">
                            <span className="wm-chip wm-chip--sq wm-chip--slate text-uppercase">{coll.mode.replace("-", " ")}</span>
                            <div className="wm-fs-xs wm-text-tertiary mt-1 text-uppercase">
                              {coll.channel} · {coll.amountDueKes > 0 ? kes(coll.amountDueKes) : "no debit"}
                            </div>
                          </td>
                          <td data-label="Status">
                            <span className={`wm-coll-chip wm-coll-chip--${coll.status}`}>
                              {coll.status === "missed" && <span className="wm-live-dot wm-live-dot--sos wm-pulse" />}
                              {coll.status.replace("-", " ")}
                            </span>
                            <div className="wm-fs-xs wm-text-tertiary mt-1">
                              Loan: {loan.status}
                            </div>
                          </td>
                          <td data-label="Attempts / Missed">
                            <span className="wm-num fw-bold wm-fs-xs">{coll.attempts}</span>
                            <span className="wm-fs-xs wm-text-tertiary"> attempts</span>
                            <div className={`wm-fs-xs ${coll.missedPayments > 0 ? "wm-text-danger fw-bold" : "wm-text-tertiary"}`}>
                              {coll.missedPayments} missed payment{coll.missedPayments === 1 ? "" : "s"}
                            </div>
                          </td>
                          <td data-label="Last outcome">
                            <div className="wm-fs-xs wm-text-secondary" style={{ maxWidth: 340 }}>{coll.lastOutcome}</div>
                            <div className="wm-fs-xs wm-text-tertiary">
                              {coll.lastAttemptAt ? relativeTime(coll.lastAttemptAt) : "No attempt yet"}
                            </div>
                          </td>
                          <td data-label="Grace / Next retry">
                            <span className="wm-fs-xs">{graceOrRetry}</span>
                          </td>
                          <td className="text-end" data-label="Action" onClick={(e) => e.stopPropagation()}>
                            {canApprove ? (
                              coll.status === "missed" || coll.status === "retrying" ? (
                                <div className="d-inline-flex gap-1 flex-wrap justify-content-end">
                                  <button
                                    type="button"
                                    className="wm-btn wm-btn--outline-primary wm-btn--xs"
                                    onClick={() => retryLoanCollection(loan.id)}
                                  >
                                    <i className="bi bi-arrow-repeat" /> Retry {coll.channel === "mpesa" ? "STK" : "debit"}
                                  </button>
                                  {coll.status === "missed" && (
                                    <button
                                      type="button"
                                      className="wm-btn wm-btn--outline wm-btn--xs"
                                      onClick={() => grantCollectionGrace(loan.id, 7)}
                                    >
                                      Grant 7-day grace
                                    </button>
                                  )}
                                </div>
                              ) : coll.status === "not-started" ? (
                                <button
                                  type="button"
                                  className="wm-btn wm-btn--success wm-btn--xs"
                                  onClick={() => onOpenOverlay("loan-decision", { id: loan.id, decision: "approve" })}
                                >
                                  Decide application
                                </button>
                              ) : (
                                <span className="wm-fs-xs wm-text-tertiary">On track</span>
                              )
                            ) : (
                              <span className="wm-fs-xs wm-text-tertiary"><i className="bi bi-lock me-1" />Read-only</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>

            {/* ═════════ S6 — Restructure / Write-off ═════════ */}
            <section className="wm-card mb-4 wm-reveal" aria-label="Restructure and write-off">
              <div className="wm-section-head">
                <div>
                  <h2 className="wm-section-title">
                    <span className="wm-section-tag">S6</span>
                    Restructure / Write-Off
                    <span className="wm-chip wm-chip--warning">Reason · 2FA · Audit · Co-sign</span>
                  </h2>
                  <p className="wm-section-sub">
                    Re-amortise an active facility over a new term, or charge an unrecoverable balance to Bad Debt. Term extensions ≥ 6 months and write-offs ≥ KES 50,000 require 4-eyes co-sign.
                  </p>
                </div>
              </div>

              {!canApprove ? (
                <div className="wm-callout wm-callout--warning">
                  <i className="bi bi-shield-lock flex-shrink-0" />
                  <span>
                    Restructure and write-off are money-touching powers reserved for Finance Admin / Super Admin (approve:loans). The controls are removed from this view for {roleMeta.title}.
                  </span>
                </div>
              ) : eligibleForWorkout.length === 0 ? (
                <div className="wm-empty">
                  <i className="bi bi-check2-all wm-text-success" />
                  <div className="fw-semibold wm-text-primary">No active balances to work out</div>
                  <span className="wm-fs-xs">Every disbursed facility is settled, written off or closed.</span>
                </div>
              ) : (
                <>
                  <div className="row row-cols-1 row-cols-md-2 g-3 mb-3">
                    <div className="col">
                      <button
                        type="button"
                        className="wm-action-tile"
                        onClick={() => onOpenOverlay("loan-restructure", { id: eligibleForWorkout[0].id })}
                      >
                        <span className="wm-action-tile-icon wm-tile--warning"><i className="bi bi-arrow-repeat" /></span>
                        <strong className="wm-fs-sm">Restructure a facility</strong>
                        <span className="wm-fs-xs wm-text-secondary">
                          Extend the term, lower the instalment and re-amortise the outstanding balance. Instalments already paid stay untouched; 4-eyes co-sign is enforced for extensions ≥ 6 months.
                        </span>
                        <span className="wm-fs-xs wm-text-brand fw-semibold">
                          Open restructure wizard <i className="bi bi-arrow-right" />
                        </span>
                      </button>
                    </div>
                    <div className="col">
                      <button
                        type="button"
                        className="wm-action-tile"
                        onClick={() => onOpenOverlay("loan-writeoff", { id: eligibleForWorkout[eligibleForWorkout.length - 1].id })}
                      >
                        <span className="wm-action-tile-icon wm-tile--danger"><i className="bi bi-journal-x" /></span>
                        <strong className="wm-fs-sm">Write off a balance</strong>
                        <span className="wm-fs-xs wm-text-secondary">
                          Full or partial write-off charged to <strong>5600 · Bad Debt Write-Off</strong> with a matching ledger entry. Amounts at or above {kes(50000)} require 4-eyes co-sign.
                        </span>
                        <span className="wm-fs-xs wm-text-brand fw-semibold">
                          Open write-off wizard <i className="bi bi-arrow-right" />
                        </span>
                      </button>
                    </div>
                  </div>

                  <div className="wm-table-wrap wm-table-wrap--stack">
                    <table className="wm-table wm-table--stack">
                      <thead>
                        <tr>
                          <th>Client / Facility</th>
                          <th>Balance</th>
                          <th>Instalment</th>
                          <th>Term / Model</th>
                          <th>Restructures</th>
                          <th className="text-end">Workout action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {eligibleForWorkout.map((l) => (
                          <tr key={l.id} className={flashMap[l.id] || ""}>
                            <td className="wm-td-head" data-label="Client / Facility">
                              <div className="fw-semibold wm-fs-sm">{l.memberName}</div>
                              <div className="wm-fs-xs wm-text-tertiary">
                                <span className="wm-mono">{l.id}</span> · {CONTRACT_LABELS[l.contractType]}
                              </div>
                            </td>
                            <td data-label="Balance">
                              <span className={`wm-mono fw-bold wm-fs-xs ${l.status === "overdue" ? "wm-text-danger" : ""}`}>{kes(l.balanceKes)}</span>
                              {(l.writtenOffKes || 0) > 0 && (
                                <div className="wm-fs-xs wm-text-tertiary">written off {kes(l.writtenOffKes || 0)}</div>
                              )}
                            </td>
                            <td data-label="Instalment">
                              <span className="wm-mono wm-fs-xs">{l.instalmentKes > 0 ? kes(l.instalmentKes) : "Lump-sum"}</span>
                            </td>
                            <td data-label="Term / Model">
                              <span className="wm-fs-xs">{l.termMonths || 0}m · {l.model.toUpperCase()}</span>
                            </td>
                            <td data-label="Restructures">
                              <span className="wm-num fw-bold wm-fs-xs">{l.restructureCount || 0}</span>
                              {(l.restructureCount || 0) > 0 && l.lastRestructuredAt && (
                                <div className="wm-fs-xs wm-text-tertiary">{relativeTime(l.lastRestructuredAt)}</div>
                              )}
                            </td>
                            <td className="text-end" data-label="Action">
                              <div className="d-inline-flex gap-1 flex-wrap justify-content-end">
                                <button
                                  type="button"
                                  className="wm-btn wm-btn--outline-primary wm-btn--xs"
                                  onClick={() => onOpenOverlay("loan-restructure", { id: l.id })}
                                >
                                  <i className="bi bi-arrow-repeat" /> Restructure…
                                </button>
                                <button
                                  type="button"
                                  className="wm-btn wm-btn--outline-danger wm-btn--xs"
                                  onClick={() => onOpenOverlay("loan-writeoff", { id: l.id })}
                                >
                                  <i className="bi bi-journal-x" /> Write-Off…
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </section>

            {/* ═════════ S7 — Mark Loan-Free (absolute power) ═════════ */}
            <section className="wm-card mb-4 wm-reveal" aria-label="Mark client loan-free">
              <div className="wm-section-head">
                <div>
                  <h2 className="wm-section-title">
                    <span className="wm-section-tag">S7</span>
                    Mark Client Loan-Free — Absolute Power
                    <span className="wm-chip wm-chip--purple">2FA + 4-Eyes</span>
                    <span className="wm-chip wm-chip--success">{metrics.certifiedCount} certified</span>
                  </h2>
                  <p className="wm-section-sub">
                    Clears the outstanding balance of a facility, certifies the client loan-free, and issues a clearance certificate. Every action is permanently stamped with actor, co-signer, reason and IP.
                  </p>
                </div>
              </div>

              <div className="wm-cert-banner mb-3">
                <div>
                  <h3><i className="bi bi-award-fill me-2" />Clear a client. Certify it. Audit it.</h3>
                  <div className="wm-fs-xs mt-1" style={{ color: "var(--text-on-navy-muted)" }}>
                    Certificate format <span className="wm-mono">WM-CLR-{new Date().getFullYear()}-####</span> · zeroes the balance, moves the loan to settled and the client to loan-free.
                  </div>
                </div>
                {canMarkFree && eligibleForLoanFree.length > 0 ? (
                  <button
                    type="button"
                    className="wm-btn wm-btn--accent wm-btn--sm"
                    onClick={() => onOpenOverlay("loan-free", { id: eligibleForLoanFree[0].id })}
                  >
                    <i className="bi bi-patch-check-fill" /> Certify a client loan-free
                  </button>
                ) : (
                  <span className="wm-chip wm-chip--accent">
                    {canMarkFree ? "No eligible loan accounts" : "Super Admin scope only"}
                  </span>
                )}
              </div>

              {(canMarkFree || canApprove) && eligibleForLoanFree.length > 0 && (
                <div className="wm-table-wrap wm-table-wrap--stack mb-3">
                  <table className="wm-table wm-table--stack">
                    <thead>
                      <tr>
                        <th>Client / Facility</th>
                        <th>Balance</th>
                        <th>Status</th>
                        <th>Instalments left</th>
                        <th className="text-end">Certify</th>
                      </tr>
                    </thead>
                    <tbody>
                      {eligibleForLoanFree.map((l) => (
                        <tr key={l.id} className={flashMap[l.id] || ""}>
                          <td className="wm-td-head" data-label="Client / Facility">
                            <div className="fw-semibold wm-fs-sm">{l.memberName}</div>
                            <div className="wm-fs-xs wm-text-tertiary">
                              <span className="wm-mono">{l.id}</span> · {CONTRACT_LABELS[l.contractType]}
                            </div>
                          </td>
                          <td data-label="Balance">
                            <span className="wm-mono fw-bold wm-fs-xs wm-text-danger">{kes(l.balanceKes)}</span>
                          </td>
                          <td data-label="Status"><LoanStatusChip status={l.status} /></td>
                          <td data-label="Instalments left">
                            <span className="wm-num fw-bold wm-fs-xs">
                              {l.instalmentKes > 0 ? Math.max(0, l.termMonths - Math.floor(l.repaidKes / l.instalmentKes)) : 0}
                            </span>
                          </td>
                          <td className="text-end" data-label="Certify">
                            {canMarkFree ? (
                              <button
                                type="button"
                                className="wm-btn wm-btn--success wm-btn--xs"
                                onClick={() => onOpenOverlay("loan-free", { id: l.id })}
                              >
                                <i className="bi bi-award-fill" /> Mark Loan-Free…
                              </button>
                            ) : (
                              <span className="wm-fs-xs wm-text-tertiary"><i className="bi bi-lock me-1" />Super Admin only</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="wm-fs-label wm-text-secondary mb-2">Certified loan-free clients</div>
              {certifiedLoans.length === 0 ? (
                <div className="wm-empty">
                  <i className="bi bi-patch-check" />
                  <span className="wm-fs-xs">No certificates issued yet. Certify a client above and the certificate appears here with its WM-CLR number.</span>
                </div>
              ) : (
                <div className="row row-cols-1 row-cols-md-2 row-cols-xl-3 g-3">
                  {certifiedLoans.map((l) => {
                    const legacy = ad7LegacyClearanceCerts[l.id];
                    const certNo = l.clearanceCertNo || legacy?.certNo || "";
                    const clearedAt = l.clearedAt || legacy?.clearedAt || l.nextInstalmentAt;
                    return (
                      <div className="col" key={l.id}>
                        <div className={`wm-cert-card ${flashMap[l.id] || ""}`}>
                          <div>
                            <div className="d-flex align-items-center justify-content-between gap-2 mb-2 flex-wrap">
                              <span className="wm-chip wm-chip--success"><i className="bi bi-patch-check-fill" /> Certified loan-free</span>
                              <span className="wm-mono wm-fs-xs wm-text-tertiary">{l.id}</span>
                            </div>
                            <div className="wm-cert-no">{certNo}</div>
                            <div className="fw-bold wm-fs-sm mt-1">{l.memberName}</div>
                            <div className="wm-fs-xs wm-text-tertiary">
                              <span className="wm-mono">{l.memberId}</span> · {CONTRACT_LABELS[l.contractType]}
                            </div>
                          </div>
                          <div className="d-flex align-items-center justify-content-between gap-2 pt-2 border-top flex-wrap">
                            <div className="wm-fs-xs wm-text-secondary">
                              Cleared {fmtShortDate(clearedAt)} · balance {kes(0)} · <strong>settled</strong>
                            </div>
                            {canViewClients && (
                              <button
                                type="button"
                                className="wm-btn wm-btn--outline wm-btn--xs"
                                onClick={() => onOpenOverlay("client-detail", { id: l.memberId })}
                              >
                                Client 360°
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* ═════════ S8 — Portfolio analytics + exports ═════════ */}
            <section className="wm-card wm-reveal" aria-label="Portfolio analytics and exports">
              <div className="wm-section-head">
                <div>
                  <h2 className="wm-section-title">
                    <span className="wm-section-tag">S8</span>
                    Portfolio Analytics &amp; Exports
                    <span className="wm-chip wm-chip--primary">{loans.length} facilities</span>
                    <span className="wm-chip wm-chip--success">Recovery {metrics.recoveryPct.toFixed(1)}%</span>
                  </h2>
                  <p className="wm-section-sub">
                    NPL trend and recovery rate over seven months, outstanding exposure by contract, region and status, plus CSV and HMAC audit exports.
                  </p>
                </div>
                <div className="d-flex align-items-center gap-2 flex-wrap">
                  <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={exportLoansCsv}>
                    <i className="bi bi-filetype-csv" /> Loans CSV
                  </button>
                  <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={exportCollectionsCsv}>
                    <i className="bi bi-filetype-csv" /> Collections CSV
                  </button>
                  {can("export:audit") && (
                    <button type="button" className="wm-btn wm-btn--navy wm-btn--sm" onClick={() => onOpenOverlay("audit-export", { scope: "loans" })}>
                      <i className="bi bi-file-earmark-binary" /> HMAC Audit Export
                    </button>
                  )}
                </div>
              </div>

              <div className="row g-3 mb-3">
                <div className="col-12 col-lg-7">
                  <div className="wm-card--nested h-100">
                    <div className="d-flex align-items-center justify-content-between gap-2 mb-2 flex-wrap">
                      <span className="wm-fs-label wm-text-secondary">NPL % trend vs recovery rate (7 months)</span>
                      <div className="d-flex align-items-center gap-2">
                        <ProgressRing percentage={metrics.recoveryPct} size={38} strokeWidth={3.5} color="var(--brand-success)" />
                        <span className="wm-fs-xs wm-text-tertiary">Recovery</span>
                      </div>
                    </div>
                    <div className="wm-loan-chart-box">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={trend} margin={{ top: 10, right: 14, left: -12, bottom: 0 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="var(--surface-3)" vertical={false} />
                          <XAxis dataKey="month" stroke="var(--text-tertiary)" fontSize={11} tickLine={false} />
                          <YAxis stroke="var(--text-tertiary)" fontSize={11} tickLine={false} tickFormatter={(v) => `${v}%`} domain={[0, 100]} />
                          <Tooltip
                            formatter={(v) => [`${Number(v).toFixed(1)}%`, ""]}
                            contentStyle={{
                              backgroundColor: "var(--surface-1)",
                              border: "1px solid var(--border-strong)",
                              borderRadius: 10,
                              fontSize: 12,
                            }}
                          />
                          <Legend wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
                          <Line type="monotone" dataKey="nplPct" name="NPL % (PAR)" stroke="var(--brand-sos)" strokeWidth={2.4} dot={{ r: 3 }} />
                          <Line type="monotone" dataKey="recoveryPct" name="Recovery rate %" stroke="var(--brand-success)" strokeWidth={2.2} dot={{ r: 3 }} />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                    <div className="row row-cols-3 g-2 mt-2">
                      <div className="col">
                        <span className="wm-kv-label">Overdue exposure</span>
                        <span className="wm-kv-value wm-mono">{kes(metrics.overdueKes)}</span>
                      </div>
                      <div className="col">
                        <span className="wm-kv-label">Total repaid</span>
                        <span className="wm-kv-value wm-mono wm-text-success">{kes(metrics.totalRepaidKes)}</span>
                      </div>
                      <div className="col">
                        <span className="wm-kv-label">Pending approvals</span>
                        <span className="wm-kv-value wm-mono">{kes(metrics.pendingRequestedKes)}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="col-12 col-lg-5">
                  <div className="wm-card--nested mb-3">
                    <div className="wm-fs-label wm-text-secondary mb-2">Outstanding balance by contract type</div>
                    <div className="wm-breakdown-bar" aria-label="Outstanding balance by contract type">
                      {analytics.byContract.map((b) => (
                        <div
                          key={b.key}
                          className="wm-breakdown-seg"
                          style={{ width: `${Math.max(4, (b.kes / analytics.total) * 100)}%`, backgroundColor: b.color }}
                          title={`${b.label}: ${kes(b.kes)}`}
                        />
                      ))}
                    </div>
                    {analytics.byContract.map((b) => (
                      <div key={b.key} className="wm-breakdown-row">
                        <span className="d-inline-flex align-items-center gap-2">
                          <span className="wm-breakdown-dot" style={{ backgroundColor: b.color }} />
                          <span>{b.label}</span>
                        </span>
                        <strong className="wm-mono">{kes(b.kes)}</strong>
                      </div>
                    ))}
                  </div>

                  <div className="wm-card--nested mb-3">
                    <div className="wm-fs-label wm-text-secondary mb-2">Outstanding balance by placement region</div>
                    <div className="wm-breakdown-bar" aria-label="Outstanding balance by region">
                      {analytics.byRegion.map((b) => (
                        <div
                          key={b.key}
                          className="wm-breakdown-seg"
                          style={{ width: `${Math.max(4, (b.kes / analytics.total) * 100)}%`, backgroundColor: b.color }}
                          title={`${b.label}: ${kes(b.kes)}`}
                        />
                      ))}
                    </div>
                    {analytics.byRegion.map((b) => (
                      <div key={b.key} className="wm-breakdown-row">
                        <span className="d-inline-flex align-items-center gap-2">
                          <span className="wm-breakdown-dot" style={{ backgroundColor: b.color }} />
                          <span>{b.label}</span>
                        </span>
                        <strong className="wm-mono">{kes(b.kes)}</strong>
                      </div>
                    ))}
                  </div>

                  <div className="wm-card--nested">
                    <div className="wm-fs-label wm-text-secondary mb-2">Facilities by status</div>
                    <div className="d-flex flex-wrap gap-1">
                      {analytics.byStatus.map((b) => (
                        <span key={b.key} className="wm-chip wm-chip--slate wm-chip--sq">
                          {b.label} <strong className="wm-num ms-1">{b.count}</strong>
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="wm-section-head mb-2 pt-2 border-top">
                <div>
                  <h3 className="wm-section-title" style={{ fontSize: "0.98rem" }}>
                    Loan Audit Trail
                    <span className="wm-chip wm-chip--slate">{loanAudit.length} entries</span>
                  </h3>
                  <p className="wm-section-sub">Approvals, disbursements, restructures, write-offs, loan-free certifications and collection actions.</p>
                </div>
                <span className="wm-fs-xs wm-text-tertiary d-none d-md-inline">Immutable · actor · before/after · reason · timestamp · IP</span>
              </div>

              {loanAudit.length === 0 ? (
                <div className="wm-empty">
                  <i className="bi bi-journal-text" />
                  <span className="wm-fs-xs">No loan audit entries yet. Decisions made in AD-7 will appear here instantly.</span>
                </div>
              ) : (
                <div className="wm-table-wrap wm-table-wrap--stack">
                  <table className="wm-table wm-table--stack">
                    <thead>
                      <tr>
                        <th>Ref / Time</th>
                        <th>Actor</th>
                        <th>Action</th>
                        <th>Entity</th>
                        <th>Before / After</th>
                        <th>Reason</th>
                      </tr>
                    </thead>
                    <tbody>
                      {loanAudit.slice(0, 8).map((a) => (
                        <tr key={a.id}>
                          <td className="wm-td-head" data-label="Ref">
                            <div>
                              <div className="wm-mono fw-bold wm-fs-xs">{a.id}</div>
                              <div className="wm-fs-xs wm-text-tertiary">{fmtDate(a.timestamp)}</div>
                            </div>
                          </td>
                          <td data-label="Actor">
                            <div className="fw-medium wm-fs-xs">{a.actor}</div>
                            <div className="wm-fs-xs wm-text-tertiary">{a.actorRole}</div>
                          </td>
                          <td data-label="Action">
                            <span className="wm-chip wm-chip--sq wm-chip--primary">{a.action}</span>
                          </td>
                          <td data-label="Entity">
                            <span className="wm-mono wm-fs-xs">{a.entityId}</span>
                          </td>
                          <td data-label="Before / After">
                            <div className="wm-diff">
                              {a.beforeValue && <span className="wm-diff-before">− {a.beforeValue}</span>}
                              {a.afterValue && <span className="wm-diff-after">+ {a.afterValue}</span>}
                            </div>
                          </td>
                          <td data-label="Reason">
                            <span className="wm-fs-xs wm-text-secondary">{a.reason}</span>
                            {a.coSignedBy && (
                              <div className="wm-fs-xs wm-text-tertiary">
                                <i className="bi bi-people-fill me-1" />Co-signed: {a.coSignedBy}
                              </div>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <p className="wm-fs-xs wm-text-tertiary mt-3 mb-0">
              <i className="bi bi-info-circle me-1" />
              S3 (6-tab loan detail drawer) and the decision, restructure, write-off and loan-free modals are all deep-linkable via search params — Back closes them and a reload restores them.
              {ledgerTransactions.length > 0 ? ` ${ledgerTransactions.length} posted ledger entries back these facilities.` : ""}
            </p>
          </>
        )}
      </div>
    </div>
  );
}
