import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table";
import type { ColumnDef, SortingState } from "@tanstack/react-table";
import { motion } from "framer-motion";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod/v3";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Overlay } from "@/finance-dashboard/components/Overlay";
import { useToast } from "@/finance-dashboard/components/ToastProvider";
import { AddDestinationWizard, SafetyControlsWizard, WithdrawalWizard } from "@/finance-dashboard/components/finance/WithdrawalFlows";
import { feeFor, formatEAT, kes, shortEAT, statusLabel } from "@/finance-dashboard/data/format";
import { nextMonthlyDue } from "@/lib/demo-clock";
import {
  getWithdrawalsDashboard,
  addWithdrawalDestination,
  cancelWithdrawal,
  createWithdrawal,
  exportWithdrawalHistory,
  removeWithdrawalDestination,
  updateWithdrawalSafety,
} from "@/finance-dashboard/services/finance";
import type {
  AddDestinationInput,
  Withdrawal,
  WithdrawalDestination,
  WithdrawalRail,
  WithdrawalSource,
  WithdrawalsDashboardData,
} from "@/finance-dashboard/types/finance";
import pageStyles from "@/finance-dashboard/styles/pages/fin-withdrawals.css-text";

const withdrawalQueryKey = ["finance", "withdrawal-dashboard"] as const;

type PageOverlay =
  | { type: "rail"; railId: WithdrawalRail }
  | { type: "detail"; withdrawalId: string }
  | { type: "receipt"; withdrawalId: string }
  | { type: "destinations" }
  | { type: "destination-info"; destinationId: string }
  | { type: "remove-destination"; destinationId: string }
  | { type: "fee"; withdrawalId?: string; railId?: WithdrawalRail; amountKes?: number }
  | { type: "audit"; eventId?: string }
  | { type: "cancel"; withdrawalId: string }
  | { type: "loan-guard" }
  | { type: "source"; sourceId: WithdrawalSource }
  | { type: "pin" }
  | { type: "export" }
  | { type: "help" }
  | { type: "support" }
  | { type: "safety" }
  | null;

const trendData = [
  { day: "05 Dec", amount: 5200 },
  { day: "06 Dec", amount: 8400 },
  { day: "07 Dec", amount: 5000 },
  { day: "08 Dec", amount: 11700 },
  { day: "09 Dec", amount: 8000 },
  { day: "10 Dec", amount: 15000 },
  { day: "11 Dec", amount: 8500 },
];

const statusFilters = [
  { id: "all", label: "All requests" },
  { id: "pending", label: "In progress" },
  { id: "settled", label: "Settled" },
  { id: "issues", label: "Needs attention" },
] as const;

const sourceLabels: Record<WithdrawalSource, string> = {
  wallet: "Workmo Wallet",
  "virtual-account": "Equity Virtual Account",
  savings: "Journey Savings",
};

const railLabels: Record<WithdrawalRail, string> = {
  mpesa: "M-Pesa",
  "bank-eft": "Bank EFT / PesaLink",
  airtel: "Airtel Money",
  "wallet-transfer": "WORKMO Wallet transfer",
};

const defaultSafety: WithdrawalsDashboardData["safety"] = {
  dailyCapKes: 75_000,
  perTransactionCapKes: 50_000,
  newDestinationHoldHours: 24,
  pauseDuringSos: true,
  twoFactorEnabled: true,
};

const statusTone: Record<Withdrawal["status"], string> = {
  requested: "requested",
  "otp-verified": "pending",
  submitted: "submitted",
  processing: "processing",
  settled: "settled",
  rejected: "failed",
  reversed: "reversed",
};

export function FinanceWithdrawalsPage() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    const styleElement = document.createElement("style");
    styleElement.dataset.pageStyle = "fin-withdrawals";
    styleElement.textContent = pageStyles;
    document.head.appendChild(styleElement);
    setMounted(true);
    return () => styleElement.remove();
  }, []);

  const queryClient = useQueryClient();
  const { notify } = useToast();
  const historyRef = useRef<HTMLElement>(null);
  const [overlay, setOverlay] = useState<PageOverlay>(null);
  const [withdrawalWizardOpen, setWithdrawalWizardOpen] = useState(false);
  const [withdrawalWizardKey, setWithdrawalWizardKey] = useState(0);
  const [loanGuardReturnToWizard, setLoanGuardReturnToWizard] = useState(false);
  const [destinationWizardOpen, setDestinationWizardOpen] = useState(false);
  const [destinationReturnTo, setDestinationReturnTo] = useState<"withdrawal" | "manager">("manager");
  const [historyTab, setHistoryTab] = useState<"trend" | "audit">("trend");
  const [detailTab, setDetailTab] = useState<"timeline" | "details" | "ledger">("timeline");
  const [statusFilter, setStatusFilter] = useState<(typeof statusFilters)[number]["id"]>("all");
  const [search, setSearch] = useState("");
  const [sorting, setSorting] = useState<SortingState>([{ id: "createdAt", desc: true }]);
  const [toastMenuSelection, setToastMenuSelection] = useState<string | null>(null);

  const { data, isPending, isError, refetch } = useQuery({
    queryKey: withdrawalQueryKey,
    queryFn: getWithdrawalsDashboard,
  });

  const createMutation = useMutation({
    mutationFn: createWithdrawal,
    onSuccess: (withdrawal, variables) => {
      queryClient.setQueryData<WithdrawalsDashboardData>(withdrawalQueryKey, (current) => {
        if (!current) return current;
        const fee = withdrawal.feeKes;
        return {
          ...current,
          withdrawals: [withdrawal, ...current.withdrawals],
          summary: {
            ...current.summary,
            pendingKes: current.summary.pendingKes + withdrawal.amountKes,
            availableKes: Math.max(0, current.summary.availableKes - withdrawal.amountKes - fee),
            updatedAt: withdrawal.createdAt,
          },
          sources: current.sources.map((source) => source.id === variables.source
            ? { ...source, balanceKes: Math.max(0, source.balanceKes - withdrawal.amountKes - fee), availableKes: Math.max(0, source.availableKes - withdrawal.amountKes - fee) }
            : source),
        };
      });
      notify(`${withdrawal.id} created in SIMULATED mode. No funds moved.`, "warning");
      setWithdrawalWizardOpen(false);
      setWithdrawalWizardKey((key) => key + 1);
    },
    onError: (error) => notify(error instanceof Error ? error.message : "The simulated withdrawal could not be created.", "danger"),
  });

  const addDestinationMutation = useMutation({
    mutationFn: ({ input, otp }: { input: AddDestinationInput; otp: string }) => addWithdrawalDestination(input, otp),
    onSuccess: (destination) => {
      queryClient.setQueryData<WithdrawalsDashboardData>(withdrawalQueryKey, (current) => current
        ? { ...current, destinations: [destination, ...current.destinations] }
        : current);
      void queryClient.invalidateQueries({ queryKey: withdrawalQueryKey });
      notify("Destination added to the local whitelist. The 24-hour hold and co-sign remain active.", "warning");
    },
    onError: (error) => notify(error instanceof Error ? error.message : "The destination could not be added.", "danger"),
  });

  const removeDestinationMutation = useMutation({
    mutationFn: removeWithdrawalDestination,
    onSuccess: (_, destinationId) => {
      queryClient.setQueryData<WithdrawalsDashboardData>(withdrawalQueryKey, (current) => current
        ? { ...current, destinations: current.destinations.map((destination) => destination.id === destinationId ? { ...destination, status: "inactive" } : destination) }
        : current);
      setOverlay({ type: "destinations" });
      notify("Destination disabled in this local preview. No payout was changed.", "success");
    },
    onError: (error) => notify(error instanceof Error ? error.message : "The destination could not be removed.", "danger"),
  });

  const safetyMutation = useMutation({
    mutationFn: ({ safety, pin, otp }: { safety: NonNullable<WithdrawalsDashboardData["safety"]>; pin: string; otp: string }) => updateWithdrawalSafety(safety, pin, otp),
    onSuccess: (safety) => {
      queryClient.setQueryData<WithdrawalsDashboardData>(withdrawalQueryKey, (current) => current ? { ...current, safety } : current);
      void queryClient.invalidateQueries({ queryKey: withdrawalQueryKey });
      notify("Safety controls updated in the local preview. 2FA check was simulated.", "success");
    },
    onError: (error) => notify(error instanceof Error ? error.message : "Safety controls could not be updated.", "danger"),
  });

  const cancelMutation = useMutation({
    mutationFn: cancelWithdrawal,
    onSuccess: (withdrawal) => {
      queryClient.setQueryData<WithdrawalsDashboardData>(withdrawalQueryKey, (current) => current
        ? { ...current, withdrawals: current.withdrawals.map((item) => item.id === withdrawal.id ? withdrawal : item), summary: { ...current.summary, pendingKes: Math.max(0, current.summary.pendingKes - withdrawal.amountKes) } }
        : current);
      setOverlay({ type: "detail", withdrawalId: withdrawal.id });
      notify("Request cancelled locally before submission. No money moved.", "success");
    },
    onError: (error) => notify(error instanceof Error ? error.message : "This request needs a support review.", "danger"),
  });

  const exportMutation = useMutation({
    mutationFn: exportWithdrawalHistory,
    onSuccess: (result) => {
      const blob = new Blob([result.csv], { type: "text/csv;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = result.fileName;
      link.click();
      URL.revokeObjectURL(url);
      setOverlay(null);
      notify("CSV exported from local mock data. No server was contacted.", "success");
    },
    onError: () => notify("The local export could not be prepared.", "danger"),
  });

  const openDetail = useCallback((withdrawalId: string) => {
    setDetailTab("timeline");
    setOverlay({ type: "detail", withdrawalId });
  }, []);

  const filteredWithdrawals = useMemo(() => {
    const rows = data?.withdrawals ?? [];
    const normalizedSearch = search.trim().toLowerCase();
    return rows.filter((row) => {
      const isPending = ["requested", "otp-verified", "submitted", "processing"].includes(row.status);
      const isIssue = ["rejected", "reversed"].includes(row.status);
      const filterMatches = statusFilter === "all"
        || (statusFilter === "pending" && isPending)
        || (statusFilter === "settled" && row.status === "settled")
        || (statusFilter === "issues" && isIssue);
      const searchMatches = !normalizedSearch || [
        row.id,
        row.destinationLabel,
        row.destinationMasked,
        row.brokerRef,
        row.ledgerRef,
        row.rail,
      ].some((value) => value.toLowerCase().includes(normalizedSearch));
      return filterMatches && searchMatches;
    });
  }, [data?.withdrawals, search, statusFilter]);

  const columns = useMemo<ColumnDef<Withdrawal>[]>(() => [
    {
      accessorKey: "createdAt",
      header: ({ column }) => <SortHeader column={column} label="Initiated · EAT" />,
      cell: ({ row }) => <div className="wm-table-date"><strong>{shortEAT(row.original.createdAt)}</strong><small>{formatEAT(row.original.createdAt, { day: undefined, month: undefined, year: undefined })} EAT</small></div>,
    },
    {
      accessorKey: "source",
      header: "Source",
      cell: ({ row }) => <span className="wm-source-cell"><i className={`bi ${row.original.source === "wallet" ? "bi-wallet2" : row.original.source === "savings" ? "bi-piggy-bank" : "bi-bank"}`} />{sourceLabels[row.original.source]}</span>,
    },
    {
      accessorKey: "rail",
      header: "Rail",
      cell: ({ row }) => <span className="wm-rail-cell">{railLabels[row.original.rail]}</span>,
    },
    {
      accessorKey: "amountKes",
      header: ({ column }) => <SortHeader column={column} label="Amount" />,
      cell: ({ row }) => <div className="wm-money-cell"><strong>{kes(row.original.amountKes)}</strong><small>Request amount</small></div>,
    },
    {
      accessorKey: "feeKes",
      header: "Fee",
      cell: ({ row }) => <span className="wm-fee-cell">{kes(row.original.feeKes)}</span>,
    },
    {
      accessorKey: "destinationMasked",
      header: "Destination",
      cell: ({ row }) => <div className="wm-destination-cell"><strong>{row.original.destinationLabel}</strong><small>{row.original.destinationMasked}</small></div>,
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => <StatusBadge status={row.original.status} />,
    },
    {
      accessorKey: "brokerRef",
      header: "Broker ref",
      cell: ({ row }) => <code className="wm-ref-code">{row.original.brokerRef}</code>,
    },
    {
      id: "actions",
      header: "",
      cell: ({ row }) => <button type="button" className="wm-table-view" aria-label={`Open ${row.original.id}`} onClick={() => openDetail(row.original.id)}><i className="bi bi-arrow-up-right" /> <span>Details</span></button>,
    },
  ], [openDetail]);

  const table = useReactTable({
    data: filteredWithdrawals,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageIndex: 0, pageSize: 6 } },
  });

  const visibleRows = table.getRowModel().rows.map((row) => row.original);
  const sources = data?.sources ?? [];
  const rails = data?.rails ?? [];
  const destinations = data?.destinations ?? [];
  const summary = data?.summary;
  const safety = data?.safety;
  const activeOverlay = overlay?.type === "safety" ? null : overlay;
  const selectedWithdrawal = overlay && (overlay.type === "detail" || overlay.type === "receipt" || overlay.type === "cancel" || overlay.type === "fee") && overlay.withdrawalId
    ? data?.withdrawals.find((item) => item.id === overlay.withdrawalId)
    : undefined;
  const selectedRail = overlay?.type === "rail" || overlay?.type === "fee"
    ? rails.find((item) => item.id === overlay.railId)
    : undefined;
  const selectedDestination = overlay && (overlay.type === "destination-info" || overlay.type === "remove-destination")
    ? destinations.find((item) => item.id === overlay.destinationId)
    : undefined;
  const selectedSource = overlay?.type === "source" ? sources.find((item) => item.id === overlay.sourceId) : undefined;

  const startWithdrawal = () => {
    if (!data) {
      notify("Withdrawal options are loading. Try again in a moment.", "info");
      return;
    }
    setWithdrawalWizardOpen(true);
  };

  const startAddDestination = (from: "withdrawal" | "manager") => {
    setDestinationReturnTo(from);
    setOverlay(null);
    setWithdrawalWizardOpen(false);
    setDestinationWizardOpen(true);
  };

  const closeDestinationWizard = () => {
    setDestinationWizardOpen(false);
    if (destinationReturnTo === "withdrawal") setWithdrawalWizardOpen(true);
    else setOverlay({ type: "destinations" });
  };

  const openLoanGuard = (fromWizard = false) => {
    setLoanGuardReturnToWizard(fromWizard);
    if (fromWizard) setWithdrawalWizardOpen(false);
    setOverlay({ type: "loan-guard" });
  };

  const closePageOverlay = () => {
    setOverlay(null);
    if (loanGuardReturnToWizard) {
      setLoanGuardReturnToWizard(false);
      setWithdrawalWizardOpen(true);
    }
  };

  const openFilter = (filter: (typeof statusFilters)[number]["id"]) => {
    setStatusFilter(filter);
    const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
    window.setTimeout(() => historyRef.current?.scrollIntoView({ behavior, block: "start" }), 60);
  };

  const selectedDestinationCount = destinations.filter((destination) => destination.status === "active").length;

  const overlayMeta = getOverlayMeta(activeOverlay, selectedWithdrawal, selectedRail, selectedDestination, selectedSource);

  return (
    <div className="page-fin-withdrawals">
      <div className="wm-finance-content">
        <section className="wm-withdrawal-heading wm-reveal">
          <div className="wm-withdrawal-heading__copy">
            <div className="wm-breadcrumb-line"><span>Finance</span><i className="bi bi-chevron-right" /><strong>F-8 · Withdrawals</strong><span className="wm-simulated-badge">RAILS SIMULATED</span></div>
            <h1>Withdrawals</h1>
            <p>Move money to a verified account with clear fees, protected loan funds and a full audit trail.</p>
          </div>
          <div className="wm-withdrawal-heading__actions">
            <button type="button" className="btn btn-light wm-btn-light" onClick={() => setOverlay({ type: "help" })}><i className="bi bi-question-circle me-2" />How it works</button>
            <button type="button" className="btn btn-primary wm-btn-primary" onClick={startWithdrawal} disabled={!data && isPending}><i className="bi bi-plus-lg me-2" />New withdrawal</button>
          </div>
        </section>

        <section className="wm-kpi-grid" aria-label="Withdrawal summary">
          <KpiCard
            icon="bi-box-arrow-up-right"
            tone="blue"
            label="Withdrawn this month"
            value={summary?.withdrawnMonthKes ?? 0}
            detail="Settled requests · December"
            action="View activity"
            onClick={() => openFilter("settled")}
            loading={!summary && isPending}
          />
          <KpiCard
            icon="bi-hourglass-split"
            tone="gold"
            label="Pending"
            value={summary?.pendingKes ?? 0}
            detail="4 requests in progress"
            action="Review pending"
            onClick={() => openFilter("pending")}
            loading={!summary && isPending}
          />
          <KpiCard
            icon="bi-check2-circle"
            tone="green"
            label="Settled today"
            value={summary?.settledTodayKes ?? 0}
            detail="1 local ledger record"
            action="View receipt"
            onClick={() => {
              const latestSettled = data?.withdrawals.find((item) => item.status === "settled");
              if (latestSettled) setOverlay({ type: "receipt", withdrawalId: latestSettled.id });
              else openFilter("settled");
            }}
            loading={!summary && isPending}
          />
          <KpiCard
            icon="bi-exclamation-circle"
            tone="red"
            label="Failed · 7 days"
            value={summary?.failedSevenDays ?? 0}
            isCount
            detail="Review and retry safely"
            action="See issues"
            onClick={() => openFilter("issues")}
            loading={!summary && isPending}
          />
        </section>

        {isError && <div className="wm-query-error"><i className="bi bi-exclamation-triangle" /><span>Withdrawal data could not be loaded.</span><button type="button" onClick={() => void refetch()}>Retry</button></div>}

        <section className="wm-section wm-workflow-section wm-reveal" aria-labelledby="wm-workflow-title">
          <div className="wm-section-heading">
            <div><span className="wm-section-kicker">S2 · Withdrawal wizard</span><h2 id="wm-workflow-title">A clear route from balance to payout.</h2><p>Pick a source, see the fee, verify and review before a request is recorded.</p></div>
            <button type="button" className="wm-text-button" onClick={() => openLoanGuard()}>Loan guard details <i className="bi bi-arrow-up-right" /></button>
          </div>
          <div className="wm-workflow-panel">
            <div className="wm-workflow-steps" aria-label="Withdrawal steps">
              {[
                ["01", "Choose source", "Wallet, virtual account or savings"],
                ["02", "Pick a rail", "M-Pesa, bank or manual flow"],
                ["03", "Secure it", "Wallet PIN and local OTP check"],
                ["04", "Confirm", "Fee, destination and status trail"],
              ].map(([number, title, detail], index) => (
                <div className="wm-workflow-step" key={number}>
                  <span className="wm-workflow-step__number">{number}</span>
                  <div><strong>{title}</strong><small>{detail}</small></div>
                  {index < 3 && <i className="bi bi-chevron-right wm-workflow-step__arrow" aria-hidden="true" />}
                </div>
              ))}
            </div>
            <div className="wm-workflow-summary">
              <div className="wm-workflow-summary__balance"><span className="wm-label">Available after loan guard</span><strong>{summary ? kes(summary.availableKes) : "Loading"}</strong><small>{summary ? `${kes(summary.loanGuardKes)} protected for next instalment` : "Preparing local account data"}</small></div>
              <div className="wm-workflow-summary__actions"><button type="button" className="wm-text-button" onClick={() => setOverlay({ type: "source", sourceId: "wallet" })}>View balances <i className="bi bi-arrow-up-right" /></button><button type="button" className="btn btn-primary wm-btn-primary" onClick={startWithdrawal} disabled={!data && isPending}>Open withdrawal wizard <i className="bi bi-arrow-right ms-2" /></button></div>
            </div>
          </div>
        </section>

        <section className="wm-section wm-rail-section wm-reveal" aria-labelledby="wm-rail-title">
          <div className="wm-section-heading">
            <div><span className="wm-section-kicker">S3 · Rail matrix</span><h2 id="wm-rail-title">Choose a payout route with no surprises.</h2><p>Fees, caps and ETAs are visible before you submit. Manual routes stay available.</p></div>
            <button type="button" className="wm-text-button" onClick={() => setOverlay({ type: "fee", railId: "mpesa", amountKes: 10_000 })}>Compare fees <i className="bi bi-arrow-up-right" /></button>
          </div>
          <div className="wm-rail-grid">
            {isPending && !data ? <RailSkeletons /> : rails.map((rail, index) => (
              <motion.button
                key={rail.id}
                type="button"
                className="wm-rail-card"
                onClick={() => setOverlay({ type: "rail", railId: rail.id })}
                initial={{ opacity: 0, y: 9 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.04, duration: 0.24 }}
              >
                <span className={`wm-rail-card__icon wm-tone-${rail.accent}`}><i className={`bi ${rail.icon}`} /></span>
                <span className="wm-rail-card__head"><strong>{rail.label}</strong><i className="bi bi-arrow-up-right" /></span>
                <span className="wm-rail-card__fee">{rail.feeDescription}</span>
                <span className="wm-rail-card__eta"><i className="bi bi-clock" /> {rail.eta}</span>
                <span className="wm-rail-card__foot"><span>Up to {kes(rail.capKes)}</span><span className={`wm-mini-badge ${rail.status === "manual-flow" ? "wm-mini-badge--warning" : "wm-mini-badge--success"}`}>{rail.status === "manual-flow" ? "Manual flow" : "Ready UI"}</span></span>
              </motion.button>
            ))}
          </div>
          <div className="wm-source-rail-matrix" aria-label="Payout rails by source balance">
            <div className="wm-source-rail-matrix__heading"><div><span className="wm-label">Routes by balance source</span><small>Direct availability and manual fallback stay visible.</small></div><span className="wm-mini-badge wm-mini-badge--warning">Manual paths shown</span></div>
            {sources.map((source) => (
              <div className="wm-source-rail-row" key={source.id}>
                <div className="wm-source-rail-row__source"><strong>{source.label}</strong><small>{kes(source.availableKes)} available after guard</small></div>
                <div className="wm-source-rail-row__routes">
                  {rails.map((rail) => {
                    const supported = rail.sourceSupport.includes(source.id);
                    const manual = rail.status === "manual-flow" || !supported;
                    return (
                      <button key={`${source.id}-${rail.id}`} type="button" className={`wm-route-chip ${manual ? "wm-route-chip--manual" : ""}`} onClick={() => setOverlay({ type: "rail", railId: rail.id })}>
                        <span><strong>{rail.shortName}</strong><small>{manual ? "Manual flow" : "Ready UI"}</small></span>
                        <i className="bi bi-arrow-up-right" aria-hidden="true" />
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
          <div className="wm-rail-matrix-note"><i className="bi bi-info-circle" /><span>Rail status is SIMULATED. Manual review is shown instead of hiding a route when direct processing is unavailable.</span><button type="button" onClick={() => setOverlay({ type: "help" })}>Read rail notes</button></div>
        </section>

        <section ref={historyRef} className="wm-section wm-history-section wm-reveal" aria-labelledby="wm-history-title">
          <div className="wm-section-heading wm-section-heading--table">
            <div><span className="wm-section-kicker">S4 · Withdrawal history</span><h2 id="wm-history-title">Requests and receipts.</h2><p>Every request has a traceable status and local broker reference.</p></div>
            <div className="wm-heading-actions"><button type="button" className="btn btn-light wm-btn-light" onClick={() => setOverlay({ type: "export" })}><i className="bi bi-download me-2" />Export history</button><button type="button" className="btn btn-primary wm-btn-primary" onClick={startWithdrawal}><i className="bi bi-plus-lg me-2" />New withdrawal</button></div>
          </div>

          <div className="wm-history-panel">
            <div className="wm-history-toolbar">
              <div className="wm-filter-tabs" role="tablist" aria-label="Filter withdrawal requests">
                {statusFilters.map((filter) => (
                  <button key={filter.id} type="button" role="tab" aria-selected={statusFilter === filter.id} className={statusFilter === filter.id ? "is-active" : ""} onClick={() => { setStatusFilter(filter.id); table.setPageIndex(0); }}>{filter.label}</button>
                ))}
              </div>
              <label className="wm-search-field"><i className="bi bi-search" aria-hidden="true" /><input aria-label="Search withdrawals" value={search} onChange={(event) => { setSearch(event.target.value); table.setPageIndex(0); }} placeholder="Search reference or destination" />{search && <button type="button" aria-label="Clear search" onClick={() => setSearch("")}><i className="bi bi-x" /></button>}</label>
            </div>

            {isPending && !data ? <WithdrawalTableSkeleton /> : filteredWithdrawals.length === 0 ? (
              <div className="wm-empty-state"><span><i className="bi bi-search" /></span><strong>No withdrawals match those filters.</strong><p>Try another status or search for a different reference.</p><button type="button" className="btn btn-outline-primary btn-sm" onClick={() => { setStatusFilter("all"); setSearch(""); }}>Clear filters</button></div>
            ) : (
              <>
                <div className="table-responsive wm-table-wrap d-none d-md-block">
                  <table className="table wm-withdrawal-table align-middle mb-0">
                    <caption className="visually-hidden">Withdrawal activity with amount, rail, destination, current status and broker reference.</caption>
                    <thead><tr>{table.getHeaderGroups().map((headerGroup) => headerGroup.headers.map((header) => <th key={header.id} scope="col">{header.isPlaceholder ? null : flexRender(header.column.columnDef.header, header.getContext())}</th>))}</tr></thead>
                    <tbody>{table.getRowModel().rows.map((row, index) => <motion.tr key={row.original.id} initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(index, 6) * 0.03 }}>
                      {row.getVisibleCells().map((cell) => <td key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</td>)}
                    </motion.tr>)}</tbody>
                  </table>
                </div>
                <div className="wm-withdrawal-mobile-list d-md-none">
                  {visibleRows.map((row) => <MobileWithdrawalRow key={row.id} withdrawal={row} onOpen={() => openDetail(row.id)} onReceipt={() => setOverlay({ type: "receipt", withdrawalId: row.id })} />)}
                </div>
                <div className="wm-table-footer">
                  <span>Showing <strong>{filteredWithdrawals.length ? table.getState().pagination.pageIndex * table.getState().pagination.pageSize + 1 : 0}–{Math.min((table.getState().pagination.pageIndex + 1) * table.getState().pagination.pageSize, filteredWithdrawals.length)}</strong> of <strong>{filteredWithdrawals.length}</strong> requests</span>
                  <div className="wm-pagination"><button type="button" aria-label="Previous page" disabled={!table.getCanPreviousPage()} onClick={() => table.previousPage()}><i className="bi bi-chevron-left" /></button><span>Page {table.getState().pagination.pageIndex + 1} of {Math.max(1, table.getPageCount())}</span><button type="button" aria-label="Next page" disabled={!table.getCanNextPage()} onClick={() => table.nextPage()}><i className="bi bi-chevron-right" /></button></div>
                </div>
              </>
            )}
          </div>
        </section>

        <section className="wm-section wm-destination-section wm-reveal" aria-labelledby="wm-destinations-title">
          <div className="wm-section-heading">
            <div><span className="wm-section-kicker">S6 · Whitelist manager</span><h2 id="wm-destinations-title">Send only to trusted destinations.</h2><p>New accounts receive a 24-hour cooling period and first-use review.</p></div>
            <button type="button" className="btn btn-light wm-btn-light" onClick={() => setOverlay({ type: "destinations" })}><i className="bi bi-shield-check me-2" />Manage destinations <span className="wm-count-tag">{selectedDestinationCount}</span></button>
          </div>
          <div className="wm-destinations-panel">
            <div className="wm-destinations-summary"><div><span className="wm-label">Verified destinations</span><strong>{selectedDestinationCount} active</strong><small>{destinations.length - selectedDestinationCount} in hold or review</small></div><button type="button" className="wm-text-button" onClick={() => startAddDestination("manager")}>Add destination <i className="bi bi-plus-lg" /></button></div>
            <div className="wm-destination-preview-list">
              {destinations.filter((item) => item.status !== "inactive").slice(0, 4).map((destination) => <DestinationPreviewRow key={destination.id} destination={destination} onClick={() => setOverlay({ type: "destination-info", destinationId: destination.id })} />)}
            </div>
            <div className="wm-destination-footer"><i className="bi bi-shield-lock" /><span>First payout to a new destination may require a finance-team co-sign.</span><button type="button" onClick={() => setOverlay({ type: "help" })}>Security policy</button></div>
          </div>
        </section>

        <section className="wm-section wm-safety-section wm-reveal" aria-labelledby="wm-safety-title">
          <div className="wm-section-heading">
            <div><span className="wm-section-kicker">S7 · Safety controls</span><h2 id="wm-safety-title">Limits that protect your next step.</h2><p>Caps, cooling periods and SOS protection stay visible and require 2FA to change.</p></div>
            <button type="button" className="btn btn-light wm-btn-light" onClick={() => setOverlay({ type: "safety" })}><i className="bi bi-sliders me-2" />Edit controls</button>
          </div>
          <div className="wm-safety-panel">
            <div className="wm-safety-control"><span className="wm-safety-control__icon wm-tone-blue"><i className="bi bi-speedometer2" /></span><div><span className="wm-label">Per 24-hour cap</span><strong>{safety ? kes(safety.dailyCapKes) : "Loading"}</strong><small>Across all payout rails</small></div></div>
            <div className="wm-safety-control"><span className="wm-safety-control__icon wm-tone-gold"><i className="bi bi-arrow-left-right" /></span><div><span className="wm-label">Per-transaction cap</span><strong>{safety ? kes(safety.perTransactionCapKes) : "Loading"}</strong><small>Fee is shown before confirm</small></div></div>
            <div className="wm-safety-control"><span className="wm-safety-control__icon wm-tone-purple"><i className="bi bi-hourglass-split" /></span><div><span className="wm-label">New destination hold</span><strong>{safety ? `${safety.newDestinationHoldHours} hours` : "Loading"}</strong><small>OTP check + first-use review</small></div></div>
            <button type="button" className={`wm-sos-safety ${safety?.pauseDuringSos ? "is-active" : ""}`} onClick={() => setOverlay({ type: "safety" })}>
              <span className="wm-sos-safety__icon"><i className="bi bi-heart-pulse" /></span><span className="wm-sos-safety__copy"><span className="wm-label">SOS protection</span><strong>{safety?.pauseDuringSos ? "Withdrawals pause during SOS" : "Withdrawals allowed during SOS"}</strong><small>2FA-gated setting</small></span><span className="wm-status-dot" />
            </button>
            <div className="wm-safety-bottom"><span><i className="bi bi-shield-lock-fill" /> Wallet PIN and 2-step verification are required for payout controls.</span><button type="button" onClick={() => setOverlay({ type: "pin" })}>Change wallet PIN <i className="bi bi-arrow-up-right" /></button></div>
          </div>
        </section>

        <section className="wm-section wm-history-overview wm-reveal" aria-labelledby="wm-history-overview-title">
          <div className="wm-section-heading">
            <div><span className="wm-section-kicker">S8 · History, exports and audit</span><h2 id="wm-history-overview-title">A record you can follow.</h2><p>Track withdrawal patterns and inspect every local action by reference.</p></div>
            <button type="button" className="btn btn-light wm-btn-light" onClick={() => setOverlay({ type: "export" })}><i className="bi bi-download me-2" />Export records</button>
          </div>
          <div className="wm-audit-panel">
            <div className="wm-audit-panel__header">
              <div className="wm-history-tabs" role="tablist" aria-label="History overview">
                <button type="button" role="tab" aria-selected={historyTab === "trend"} className={historyTab === "trend" ? "is-active" : ""} onClick={() => setHistoryTab("trend")}><i className="bi bi-graph-up-arrow" /> Withdrawal trend</button>
                <button type="button" role="tab" aria-selected={historyTab === "audit"} className={historyTab === "audit" ? "is-active" : ""} onClick={() => setHistoryTab("audit")}><i className="bi bi-journal-text" /> Audit trail</button>
              </div>
              <button type="button" className="wm-period-select" onClick={() => setOverlay({ type: "export" })}>Export range <i className="bi bi-download" /></button>
            </div>
            {historyTab === "trend" ? (
              <div className="wm-trend-layout">
                <div className="wm-trend-chart">
                  <div className="wm-trend-chart__summary"><span className="wm-label">Withdrawal requests · KES</span><strong>{kes(trendData.reduce((sum, item) => sum + item.amount, 0))}</strong><small>7-day activity · EAT</small></div>
                  <div className="wm-chart-wrap">
                    <ResponsiveContainer width="100%" height={220}>
                      <AreaChart data={trendData} margin={{ top: 14, right: 8, left: 0, bottom: 0 }}>
                        <defs><linearGradient id="wmWithdrawFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--brand-primary)" stopOpacity={0.18} /><stop offset="95%" stopColor="var(--brand-primary)" stopOpacity={0.01} /></linearGradient></defs>
                        <CartesianGrid stroke="var(--border-subtle)" vertical={false} strokeDasharray="3 4" />
                        <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: "var(--text-tertiary)", fontSize: 9 }} dy={9} />
                        <YAxis axisLine={false} tickLine={false} tick={{ fill: "var(--text-tertiary)", fontSize: 9 }} tickFormatter={(value: number) => `${Math.round(value / 1000)}k`} width={34} />
                        <Tooltip content={<TrendTooltip />} />
                        <Area type="monotone" dataKey="amount" stroke="var(--brand-primary)" strokeWidth={2} fill="url(#wmWithdrawFill)" activeDot={{ r: 4, strokeWidth: 2, stroke: "var(--surface-1)" }} isAnimationActive={typeof window === "undefined" || !window.matchMedia("(prefers-reduced-motion: reduce)").matches} />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>
                <div className="wm-trend-side">
                  <div className="wm-trend-side__top"><span className="wm-label">Latest update</span><strong>{summary ? formatEAT(summary.updatedAt) : "Loading"}</strong></div>
                  <div className="wm-trend-side__metric"><span>Withdrawals in this view</span><strong>13</strong></div>
                  <div className="wm-trend-side__metric"><span>Median payout fee</span><strong>{kes(68)}</strong></div>
                  <div className="wm-trend-side__metric"><span>Ledger status</span><strong className="wm-ledger-live"><span /> Synced preview</strong></div>
                  <button type="button" className="wm-text-button" onClick={() => { setHistoryTab("audit"); setOverlay({ type: "audit" }); }}>Open audit trail <i className="bi bi-arrow-right" /></button>
                </div>
              </div>
            ) : (
              <div className="wm-audit-list">
                {(data?.audit ?? []).slice(0, 5).map((event) => <AuditPreviewRow key={event.id} event={event} onClick={() => setOverlay({ type: "audit", eventId: event.id })} />)}
                <button type="button" className="wm-audit-list__more" onClick={() => setOverlay({ type: "audit" })}>Open full audit history <i className="bi bi-arrow-right" /></button>
              </div>
            )}
          </div>
          <div className="wm-history-footnote"><i className="bi bi-shield-check" /> Exports use local mock data. Every date is East Africa Time (Africa/Nairobi).</div>
        </section>
      </div>

      <WithdrawalWizard
        key={withdrawalWizardKey}
        open={withdrawalWizardOpen}
        sources={sources}
        rails={rails}
        destinations={destinations}
        onClose={() => setWithdrawalWizardOpen(false)}
        onAddDestination={() => startAddDestination("withdrawal")}
        onOpenLoanGuard={() => openLoanGuard(true)}
        onSubmit={async (values) => { await createMutation.mutateAsync(values); }}
      />

      <AddDestinationWizard
        open={destinationWizardOpen}
        onClose={closeDestinationWizard}
        onAdd={async (input, otp) => { await addDestinationMutation.mutateAsync({ input, otp }); }}
      />

      <SafetyControlsWizard
        open={overlay?.type === "safety"}
        safety={safety ?? defaultSafety}
        onClose={closePageOverlay}
        onSave={(nextSafety, pin, otp) => safetyMutation.mutateAsync({ safety: nextSafety, pin, otp }).then(() => undefined)}
      />

      <Overlay
        open={Boolean(activeOverlay)}
        title={overlayMeta.title}
        eyebrow={overlayMeta.eyebrow}
        description={overlayMeta.description}
        type={overlayMeta.type}
        size={overlayMeta.size}
        onClose={closePageOverlay}
        className={overlay?.type === "receipt" ? "wm-receipt-dialog" : ""}
      >
        {renderPageOverlay({
          overlay: activeOverlay,
          data,
          selectedWithdrawal,
          selectedRail,
          selectedDestination,
          selectedSource,
          detailTab,
          setDetailTab,
          openDetail,
          setOverlay,
          setWithdrawalWizardOpen,
          startAddDestination,
          notify,
          removeDestinationMutation,
          cancelMutation,
          exportMutation,
          safety,
          setToastMenuSelection,
          toastMenuSelection,
        })}
      </Overlay>

      {mounted && <span className="visually-hidden" aria-live="polite">F-8 Withdrawals ready</span>}
    </div>
  );
}

function KpiCard({
  icon,
  tone,
  label,
  value,
  detail,
  action,
  onClick,
  loading,
  isCount = false,
}: {
  icon: string;
  tone: string;
  label: string;
  value: number;
  detail: string;
  action: string;
  onClick: () => void;
  loading?: boolean;
  isCount?: boolean;
}) {
  return (
    <motion.article className={`wm-kpi-card wm-kpi-card--${tone}`} whileHover={{ y: -2 }} transition={{ duration: 0.16 }}>
      <div className="wm-kpi-card__top"><span className={`wm-kpi-card__icon wm-tone-${tone}`}><i className={`bi ${icon}`} aria-hidden="true" /></span><span className="wm-kpi-card__label">{label}</span></div>
      {loading ? <span className="wm-kpi-skeleton" /> : <strong className="wm-kpi-card__value">{isCount ? <AnimatedNumber value={value} /> : <AnimatedKes value={value} />}</strong>}
      <span className="wm-kpi-card__detail">{detail}</span>
      <button type="button" className="wm-kpi-card__action" onClick={onClick}>{action}<i className="bi bi-arrow-right" /></button>
    </motion.article>
  );
}

function AnimatedKes({ value }: { value: number }) {
  const [display, setDisplay] = useState(0);
  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      setDisplay(value);
      return;
    }
    const start = performance.now();
    let frame = 0;
    const update = (now: number) => {
      const progress = Math.min((now - start) / 1200, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(value * eased));
      if (progress < 1) frame = window.requestAnimationFrame(update);
    };
    frame = window.requestAnimationFrame(update);
    return () => window.cancelAnimationFrame(frame);
  }, [value]);
  return <span className="wm-number">{kes(display)}</span>;
}

function AnimatedNumber({ value }: { value: number }) {
  const [display, setDisplay] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setDisplay(value);
      return;
    }
    const start = performance.now();
    let frame = 0;
    const update = (now: number) => {
      const progress = Math.min((now - start) / 1200, 1);
      setDisplay(Math.round(value * (1 - Math.pow(1 - progress, 3))));
      if (progress < 1) frame = window.requestAnimationFrame(update);
    };
    frame = window.requestAnimationFrame(update);
    return () => window.cancelAnimationFrame(frame);
  }, [value]);
  return <span className="wm-number">{new Intl.NumberFormat("en-KE").format(display)} requests</span>;
}

function SortHeader({ column, label }: { column: { getCanSort: () => boolean; getIsSorted: () => false | "asc" | "desc"; getToggleSortingHandler: () => ((event: unknown) => void) | undefined }; label: string }) {
  if (!column.getCanSort()) return <span>{label}</span>;
  const sorted = column.getIsSorted();
  return <button type="button" className="wm-sort-button" onClick={column.getToggleSortingHandler()}>{label}<i className={`bi ${sorted === "asc" ? "bi-sort-up" : sorted === "desc" ? "bi-sort-down" : "bi-arrow-down-up"}`} /></button>;
}

function StatusBadge({ status }: { status: Withdrawal["status"] }) {
  return <span className={`wm-status-badge wm-status-badge--${statusTone[status]}`}><span />{statusLabel(status)}</span>;
}

function MobileWithdrawalRow({ withdrawal, onOpen, onReceipt }: { withdrawal: Withdrawal; onOpen: () => void; onReceipt: () => void }) {
  return (
    <article className="wm-mobile-withdrawal">
      <div className="wm-mobile-withdrawal__head"><span className="wm-mobile-withdrawal__ref">{withdrawal.id}</span><StatusBadge status={withdrawal.status} /></div>
      <div className="wm-mobile-withdrawal__amount"><strong>{kes(withdrawal.amountKes)}</strong><span>Fee {kes(withdrawal.feeKes)}</span></div>
      <div className="wm-mobile-withdrawal__grid">
        <div data-label="Initiated"><strong>{shortEAT(withdrawal.createdAt)}</strong><small>{formatEAT(withdrawal.createdAt, { day: undefined, month: undefined, year: undefined })} EAT</small></div>
        <div data-label="Rail"><strong>{railLabels[withdrawal.rail]}</strong><small>{sourceLabels[withdrawal.source]}</small></div>
        <div data-label="Destination"><strong>{withdrawal.destinationLabel}</strong><small>{withdrawal.destinationMasked}</small></div>
        <div data-label="Broker ref"><code>{withdrawal.brokerRef}</code></div>
      </div>
      <div className="wm-mobile-withdrawal__actions"><button type="button" onClick={onOpen}>View status <i className="bi bi-arrow-right" /></button>{withdrawal.status === "settled" && <button type="button" onClick={onReceipt}>Receipt <i className="bi bi-file-earmark-arrow-down" /></button>}</div>
    </article>
  );
}

function DestinationPreviewRow({ destination, onClick }: { destination: WithdrawalDestination; onClick: () => void }) {
  return (
    <button type="button" className="wm-destination-preview-row" onClick={onClick}>
      <span className={`wm-destination-preview-row__icon ${destination.kind === "bank" ? "is-bank" : ""}`}><i className={`bi ${destination.kind === "bank" ? "bi-bank" : destination.kind === "workmo-wallet" ? "bi-wallet2" : "bi-phone"}`} /></span>
      <span className="wm-destination-preview-row__copy"><strong>{destination.label}</strong><small>{destination.provider} · {destination.maskedValue}</small></span>
      <span className={`wm-mini-badge ${destination.status === "active" ? "wm-mini-badge--success" : "wm-mini-badge--warning"}`}>{statusLabel(destination.status)}</span>
      <i className="bi bi-chevron-right wm-destination-preview-row__arrow" />
    </button>
  );
}

function AuditPreviewRow({ event, onClick }: { event: WithdrawalsDashboardData["audit"][number]; onClick: () => void }) {
  return (
    <button type="button" className="wm-audit-row" onClick={onClick}>
      <span className={`wm-audit-row__icon wm-audit-row__icon--${event.tone}`}><i className={`bi ${event.tone === "red" ? "bi-exclamation-triangle" : event.tone === "green" ? "bi-check2" : event.tone === "gold" ? "bi-hourglass-split" : "bi-arrow-left-right"}`} /></span>
      <span className="wm-audit-row__copy"><strong>{event.action}</strong><small>{event.detail}</small></span>
      <span className="wm-audit-row__time">{formatEAT(event.at, { year: undefined })} EAT</span>
      <i className="bi bi-arrow-up-right wm-audit-row__arrow" />
    </button>
  );
}

function RailSkeletons() {
  return <div className="wm-rail-grid">{[0, 1, 2, 3].map((item) => <div className="wm-rail-card wm-rail-card--skeleton" key={item}><span /><span /><span /><span /></div>)}</div>;
}

function WithdrawalTableSkeleton() {
  return <div className="wm-table-skeleton" aria-label="Loading withdrawals">{[0, 1, 2, 3].map((item) => <div key={item}><span /><span /><span /><span /></div>)}</div>;
}

function TrendTooltip({ active, payload, label }: { active?: boolean; payload?: Array<{ value: number }>; label?: string }) {
  if (!active || !payload?.length) return null;
  return <div className="wm-chart-tooltip"><span>{label} · EAT</span><strong>{kes(payload[0].value)}</strong></div>;
}

function getOverlayMeta(
  overlay: PageOverlay,
  withdrawal?: Withdrawal,
  rail?: WithdrawalsDashboardData["rails"][number],
  destination?: WithdrawalDestination,
  source?: WithdrawalsDashboardData["sources"][number],
) {
  if (!overlay) return { title: "Withdrawal details", eyebrow: "F-8", description: "", type: "dialog" as const, size: "md" as const };
  switch (overlay.type) {
    case "detail": return { title: withdrawal?.id ?? "Withdrawal request", eyebrow: "S5 · withdrawal detail", description: "Follow the request status, channel references and ledger record.", type: "drawer" as const, size: "md" as const };
    case "rail": return { title: rail?.label ?? "Payout rail", eyebrow: "S3 · rail details", description: "Fee, timing, caps and source support for this route.", type: "dialog" as const, size: "md" as const };
    case "receipt": return { title: "Withdrawal receipt", eyebrow: "SIMULATED · local record", description: "Print or save this receipt using your browser. It is not proof of a real transfer.", type: "dialog" as const, size: "sm" as const };
    case "destinations": return { title: "Verified destinations", eyebrow: "S6 · whitelist manager", description: "Add, review or remove payout destinations. First-use protection stays active.", type: "drawer" as const, size: "md" as const };
    case "destination-info": return { title: destination?.label ?? "Destination details", eyebrow: "Whitelist record", description: "Verification state, account details and first-use protection.", type: "dialog" as const, size: "sm" as const };
    case "remove-destination": return { title: "Remove destination?", eyebrow: "Confirm change", description: "New withdrawal requests will no longer be able to use this destination.", type: "dialog" as const, size: "sm" as const };
    case "fee": return { title: "Fee preview", eyebrow: "Clear before you confirm", description: "Fees shown are local estimates and may differ after the live rail is connected.", type: "dialog" as const, size: "sm" as const };
    case "audit": return { title: overlay.eventId ? "Audit event" : "Withdrawal audit trail", eyebrow: "S8 · history and exports", description: "Every action below is from the local WORKMO preview data.", type: "drawer" as const, size: "md" as const };
    case "cancel": return { title: "Cancel withdrawal request?", eyebrow: "Before submission only", description: "A submitted payout cannot be cancelled automatically. Support review is required.", type: "dialog" as const, size: "sm" as const };
    case "loan-guard": return { title: "Your loan guard", eyebrow: "Protected repayment balance", description: "WORKMO keeps the next due instalment outside your withdrawable balance.", type: "dialog" as const, size: "sm" as const };
    case "source": return { title: source?.label ?? "Funding source", eyebrow: "Withdrawable balance", description: "Available balance is calculated after protected obligations.", type: "dialog" as const, size: "sm" as const };
    case "pin": return { title: "Change wallet PIN", eyebrow: "Security check · simulated", description: "For this preview, changes are local and do not update a real wallet credential.", type: "dialog" as const, size: "sm" as const };
    case "export": return { title: "Export withdrawal history", eyebrow: "Local CSV export", description: "Choose a range and records to include. The file is generated from local mock data.", type: "dialog" as const, size: "md" as const };
    case "help": return { title: "How withdrawals work", eyebrow: "F-8 · guide", description: "A quick guide to rails, fees, loan protection and destination holds.", type: "drawer" as const, size: "md" as const };
    case "support": return { title: "Request finance support", eyebrow: "SIMULATED · support adapter", description: "Record a local support handoff without sending messages or calling a service.", type: "drawer" as const, size: "md" as const };
    case "safety": return { title: "Safety controls", eyebrow: "2-step verification", description: "Edit withdrawal limits and SOS protection.", type: "dialog" as const, size: "lg" as const };
  }
}

interface OverlayRenderProps {
  overlay: PageOverlay;
  data?: WithdrawalsDashboardData;
  selectedWithdrawal?: Withdrawal;
  selectedRail?: WithdrawalsDashboardData["rails"][number];
  selectedDestination?: WithdrawalDestination;
  selectedSource?: WithdrawalsDashboardData["sources"][number];
  detailTab: "timeline" | "details" | "ledger";
  setDetailTab: (tab: "timeline" | "details" | "ledger") => void;
  openDetail: (id: string) => void;
  setOverlay: (overlay: PageOverlay) => void;
  setWithdrawalWizardOpen: (open: boolean) => void;
  startAddDestination: (from: "withdrawal" | "manager") => void;
  notify: (message: string, tone?: "info" | "success" | "warning" | "danger") => void;
  removeDestinationMutation: { mutate: (id: string) => void; isPending: boolean };
  cancelMutation: { mutate: (id: string) => void; isPending: boolean };
  exportMutation: { mutate: (options: { includeAudit: boolean; range: "30-days" | "90-days" | "all" }) => void; isPending: boolean };
  safety?: WithdrawalsDashboardData["safety"];
  setToastMenuSelection: (value: string | null) => void;
  toastMenuSelection: string | null;
}

function renderPageOverlay(props: OverlayRenderProps) {
  const {
    overlay,
    data,
    selectedWithdrawal,
    selectedRail,
    selectedDestination,
    selectedSource,
    detailTab,
    setDetailTab,
    openDetail,
    setOverlay,
    setWithdrawalWizardOpen,
    startAddDestination,
    notify,
    removeDestinationMutation,
    cancelMutation,
    exportMutation,
    setToastMenuSelection,
    toastMenuSelection,
  } = props;
  if (!overlay || overlay.type === "safety") return null;

  switch (overlay.type) {
    case "rail":
      return selectedRail ? <RailDetail rail={selectedRail} onFee={() => setOverlay({ type: "fee", railId: selectedRail.id, amountKes: 10_000 })} onStart={() => { setOverlay(null); setWithdrawalWizardOpen(true); }} /> : <div className="wm-empty-inline">Rail details are loading.</div>;

    case "detail":
      if (!selectedWithdrawal) return <div className="wm-empty-inline">This withdrawal record is no longer available.</div>;
      return <WithdrawalDetailPanel withdrawal={selectedWithdrawal} tab={detailTab} setTab={setDetailTab} onReceipt={() => setOverlay({ type: "receipt", withdrawalId: selectedWithdrawal.id })} onFee={() => setOverlay({ type: "fee", withdrawalId: selectedWithdrawal.id, railId: selectedWithdrawal.rail, amountKes: selectedWithdrawal.amountKes })} onCancel={() => setOverlay({ type: "cancel", withdrawalId: selectedWithdrawal.id })} onSupport={() => setOverlay({ type: "support" })} />;

    case "receipt":
      if (!selectedWithdrawal) return <div className="wm-empty-inline">Receipt is unavailable.</div>;
      return <ReceiptPanel withdrawal={selectedWithdrawal} notify={notify} />;

    case "destinations":
      return <DestinationManager destinations={data?.destinations ?? []} onAdd={() => startAddDestination("manager")} onDetails={(id) => setOverlay({ type: "destination-info", destinationId: id })} onRemove={(id) => setOverlay({ type: "remove-destination", destinationId: id })} />;

    case "destination-info":
      return selectedDestination ? <DestinationDetails destination={selectedDestination} onRemove={() => setOverlay({ type: "remove-destination", destinationId: selectedDestination.id })} /> : <div className="wm-empty-inline">Destination record is unavailable.</div>;

    case "remove-destination":
      return selectedDestination ? <RemoveDestinationConfirm destination={selectedDestination} onCancel={() => setOverlay({ type: "destinations" })} onConfirm={() => removeDestinationMutation.mutate(selectedDestination.id)} isPending={removeDestinationMutation.isPending} /> : null;

    case "fee": {
      const rail = selectedRail ?? data?.rails.find((item) => item.id === overlay.railId) ?? data?.rails[0];
      const amount = overlay.amountKes ?? selectedWithdrawal?.amountKes ?? 10_000;
      return rail ? <FeeBreakdown rail={rail} amountKes={amount} onStart={() => { setOverlay(null); setWithdrawalWizardOpen(true); }} /> : <div className="wm-empty-inline">Fee details are loading.</div>;
    }

    case "audit": {
      const events = data?.audit ?? [];
      const selected = overlay.eventId ? events.find((event) => event.id === overlay.eventId) : undefined;
      return <AuditDrawer events={events} selected={selected} onWithdrawal={(id) => openDetail(id)} />;
    }

    case "cancel":
      return selectedWithdrawal ? <CancelWithdrawalConfirm withdrawal={selectedWithdrawal} onCancel={() => setOverlay({ type: "detail", withdrawalId: selectedWithdrawal.id })} onConfirm={() => cancelMutation.mutate(selectedWithdrawal.id)} isPending={cancelMutation.isPending} onSupport={() => setOverlay({ type: "support" })} /> : null;

    case "loan-guard":
      return <LoanGuardDetails summary={data?.summary} sources={data?.sources ?? []} />;

    case "source":
      return selectedSource ? <SourceDetails source={selectedSource} onStart={() => { setOverlay(null); setWithdrawalWizardOpen(true); }} /> : <div className="wm-empty-inline">Account details are loading.</div>;

    case "pin":
      return <PinChangeForm notify={notify} />;

    case "export":
      return <ExportOptions onExport={(options) => exportMutation.mutate(options)} isPending={exportMutation.isPending} />;

    case "help":
      return <HelpDrawer onLoanGuard={() => setOverlay({ type: "loan-guard" })} onFees={() => setOverlay({ type: "fee", railId: "mpesa", amountKes: 10_000 })} onWhitelist={() => setOverlay({ type: "destinations" })} onSupport={() => setOverlay({ type: "support" })} />;

    case "support":
      return <SupportForm onSubmit={(topic) => { notify(`SIMULATED: support note about ${topic} was not sent.`, "warning"); setToastMenuSelection(topic); }} sentTopic={toastMenuSelection} onReset={() => setToastMenuSelection(null)} />;

  }
}

function RailDetail({ rail, onFee, onStart }: { rail: WithdrawalsDashboardData["rails"][number]; onFee: () => void; onStart: () => void }) {
  return (
    <div className="wm-rail-detail">
      <div className="wm-rail-detail__hero"><span className={`wm-rail-card__icon wm-tone-${rail.accent}`}><i className={`bi ${rail.icon}`} /></span><div><h3>{rail.label}</h3><p>{rail.description}</p></div><span className={`wm-mini-badge ${rail.status === "manual-flow" ? "wm-mini-badge--warning" : "wm-mini-badge--success"}`}>{rail.status === "manual-flow" ? "Manual flow" : "Ready UI"}</span></div>
      <div className="wm-detail-metrics"><div><span>Fee preview</span><strong>{rail.feeDescription}</strong></div><div><span>Arrival estimate</span><strong>{rail.eta}</strong></div><div><span>Per-request cap</span><strong>{kes(rail.capKes)}</strong></div><div><span>Available from</span><strong>{rail.sourceSupport.map((source) => sourceLabels[source]).join(", ")}</strong></div></div>
      <div className="wm-simulated-note"><i className="bi bi-info-circle" /> {rail.status === "manual-flow" ? "This route remains visible. In production, a person reviews the payout instead of an unavailable direct rail." : "The rail adapter is SIMULATED. A preview request records a local reference only."}</div>
      <div className="wm-overlay-actions"><button type="button" className="btn btn-light wm-btn-light" onClick={onFee}>Preview fee</button><button type="button" className="btn btn-primary wm-btn-primary" onClick={onStart}>Open withdrawal wizard <i className="bi bi-arrow-right ms-2" /></button></div>
    </div>
  );
}

function WithdrawalDetailPanel({
  withdrawal,
  tab,
  setTab,
  onReceipt,
  onFee,
  onCancel,
  onSupport,
}: {
  withdrawal: Withdrawal;
  tab: "timeline" | "details" | "ledger";
  setTab: (tab: "timeline" | "details" | "ledger") => void;
  onReceipt: () => void;
  onFee: () => void;
  onCancel: () => void;
  onSupport: () => void;
}) {
  const canCancel = withdrawal.status === "requested" || withdrawal.status === "otp-verified";
  return (
    <div className="wm-withdrawal-detail">
      <div className="wm-detail-amount"><span className="wm-label">Requested amount</span><strong>{kes(withdrawal.amountKes)}</strong><span><StatusBadge status={withdrawal.status} /></span></div>
      <div className="wm-detail-tabs" role="tablist" aria-label="Withdrawal detail sections">
        {(["timeline", "details", "ledger"] as const).map((item) => <button key={item} type="button" role="tab" aria-selected={tab === item} className={tab === item ? "is-active" : ""} onClick={() => setTab(item)}>{item === "timeline" ? "Status timeline" : item === "details" ? "Transfer details" : "Ledger refs"}</button>)}
      </div>
      {tab === "timeline" && <div className="wm-status-timeline">{withdrawal.timeline.map((event, index) => <div key={`${event.label}-${event.at}-${index}`} className={`wm-timeline-event wm-timeline-event--${event.state}`}><span className="wm-timeline-event__marker">{event.state === "complete" ? <i className="bi bi-check2" /> : event.state === "error" ? <i className="bi bi-x" /> : <span />}</span><div><strong>{event.label}</strong><p>{event.detail}</p><small>{formatEAT(event.at)} EAT</small></div></div>)}</div>}
      {tab === "details" && <div className="wm-detail-data-grid"><DetailData label="Requested at" value={`${formatEAT(withdrawal.createdAt)} EAT`} /><DetailData label="From" value={sourceLabels[withdrawal.source]} /><DetailData label="Rail" value={railLabels[withdrawal.rail]} /><DetailData label="Destination" value={`${withdrawal.destinationLabel} · ${withdrawal.destinationMasked}`} /><DetailData label="Amount" value={kes(withdrawal.amountKes)} /><DetailData label="Fee" value={kes(withdrawal.feeKes)} /><DetailData label="Estimated arrival" value={withdrawal.eta} /></div>}
      {tab === "ledger" && <div className="wm-detail-data-grid"><DetailData label="WORKMO transaction" value={withdrawal.id} /><DetailData label="Broker reference" value={withdrawal.brokerRef} mono /><DetailData label="Ledger entry" value={withdrawal.ledgerRef} mono /><div className="wm-simulated-note wm-detail-full"><i className="bi bi-info-circle" /> Preview references are locally generated and are not payment-provider receipts.</div></div>}
      <div className="wm-detail-action-grid">
        {withdrawal.status === "settled" && <button type="button" className="btn btn-primary wm-btn-primary" onClick={onReceipt}><i className="bi bi-file-earmark-arrow-down me-2" />Receipt</button>}
        <button type="button" className="btn btn-light wm-btn-light" onClick={onFee}><i className="bi bi-receipt me-2" />Fee breakdown</button>
        {canCancel ? <button type="button" className="btn btn-outline-danger" onClick={onCancel}><i className="bi bi-x-circle me-2" />Cancel request</button> : <button type="button" className="btn btn-light wm-btn-light" onClick={onSupport}><i className="bi bi-chat-square-text me-2" />Request review</button>}
      </div>
    </div>
  );
}

function DetailData({ label, value, mono = false }: { label: string; value: string; mono?: boolean }) {
  return <div className="wm-detail-data"><span>{label}</span><strong className={mono ? "wm-mono" : ""}>{value}</strong></div>;
}

function ReceiptPanel({ withdrawal, notify }: { withdrawal: Withdrawal; notify: (message: string, tone?: "info" | "success" | "warning" | "danger") => void }) {
  const copyReference = async () => {
    if (!navigator.clipboard) {
      notify(`Reference ${withdrawal.id} is visible for manual copying.`, "warning");
      return;
    }
    try {
      await navigator.clipboard.writeText(withdrawal.id);
      notify("WORKMO reference copied to clipboard.", "success");
    } catch {
      notify(`Reference ${withdrawal.id} is visible for manual copying.`, "warning");
    }
  };

  return (
    <div className="wm-receipt-panel">
      <div className="wm-print-receipt">
        <div className="wm-print-receipt__brand"><span className="wm-brand-mark">W</span><div><strong>WORKMO</strong><small>Financial dashboard</small></div></div>
        <div className="wm-print-receipt__flag"><i className="bi bi-info-circle" /> SIMULATED RECEIPT · NO MONEY MOVED</div>
        <div className="wm-print-receipt__amount"><span>Withdrawal amount</span><strong>{kes(withdrawal.amountKes)}</strong><small>Fee {kes(withdrawal.feeKes)}</small></div>
        <div className="wm-print-receipt__rows"><DetailData label="Status" value={statusLabel(withdrawal.status)} /><DetailData label="Date (EAT)" value={formatEAT(withdrawal.createdAt)} /><DetailData label="Destination" value={`${withdrawal.destinationLabel} · ${withdrawal.destinationMasked}`} /><DetailData label="Rail" value={railLabels[withdrawal.rail]} /><DetailData label="WORKMO reference" value={withdrawal.id} mono /><DetailData label="Broker reference" value={withdrawal.brokerRef} mono /><DetailData label="Ledger reference" value={withdrawal.ledgerRef} mono /></div>
        <p className="wm-print-receipt__foot">This is a product preview record. It is not proof of settlement from a bank or mobile-money provider.</p>
      </div>
      <div className="wm-overlay-actions"><button type="button" className="btn btn-light wm-btn-light" onClick={() => window.print()}><i className="bi bi-printer me-2" />Print / save as PDF</button><button type="button" className="btn btn-outline-primary" onClick={() => void copyReference()}>Copy reference <i className="bi bi-copy ms-1" /></button></div>
    </div>
  );
}

function DestinationManager({ destinations, onAdd, onDetails, onRemove }: { destinations: WithdrawalDestination[]; onAdd: () => void; onDetails: (id: string) => void; onRemove: (id: string) => void }) {
  const active = destinations.filter((item) => item.status === "active").length;
  const inReview = destinations.filter((item) => item.status === "cooling" || item.status === "pending-review").length;
  return (
    <div className="wm-destination-manager">
      <div className="wm-destination-manager__stats"><div><span className="wm-label">Active</span><strong>{active}</strong></div><div><span className="wm-label">Hold / review</span><strong>{inReview}</strong></div><div><span className="wm-label">Removed</span><strong>{destinations.filter((item) => item.status === "inactive").length}</strong></div></div>
      <div className="wm-simulated-note"><i className="bi bi-shield-lock" /> Every new payout destination has a 24-hour hold. First use may require a finance co-sign.</div>
      <div className="wm-destination-manager__list">{destinations.map((destination) => <div className="wm-destination-manager__row" key={destination.id}>
        <span className="wm-destination-preview-row__icon"><i className={`bi ${destination.kind === "bank" ? "bi-bank" : destination.kind === "workmo-wallet" ? "bi-wallet2" : "bi-phone"}`} /></span>
        <span className="wm-destination-preview-row__copy"><strong>{destination.label}</strong><small>{destination.provider} · {destination.accountName} · {destination.maskedValue}</small><small>Added {formatEAT(destination.addedAt)} EAT</small></span>
        <span className={`wm-mini-badge ${destination.status === "active" ? "wm-mini-badge--success" : destination.status === "inactive" ? "wm-mini-badge--neutral" : "wm-mini-badge--warning"}`}>{statusLabel(destination.status)}</span>
        <div className="wm-destination-manager__actions"><button type="button" aria-label={`Details for ${destination.label}`} onClick={() => onDetails(destination.id)}><i className="bi bi-three-dots" /></button>{!destination.isDefault && destination.status !== "inactive" && <button type="button" aria-label={`Remove ${destination.label}`} onClick={() => onRemove(destination.id)}><i className="bi bi-trash3" /></button>}</div>
      </div>)}</div>
      <button type="button" className="btn btn-primary wm-btn-primary w-100 mt-3" onClick={onAdd}><i className="bi bi-plus-lg me-2" />Add a destination</button>
    </div>
  );
}

function DestinationDetails({ destination, onRemove }: { destination: WithdrawalDestination; onRemove: () => void }) {
  return (
    <div className="wm-destination-details">
      <div className="wm-destination-details__hero"><span className="wm-destination-preview-row__icon"><i className={`bi ${destination.kind === "bank" ? "bi-bank" : destination.kind === "workmo-wallet" ? "bi-wallet2" : "bi-phone"}`} /></span><div><strong>{destination.provider}</strong><span>{destination.maskedValue}</span></div></div>
      <div className="wm-detail-data-grid"><DetailData label="Label" value={destination.label} /><DetailData label="Account name" value={destination.accountName} /><DetailData label="Verification" value={destination.verified ? "OTP checked in preview" : "Review not complete"} /><DetailData label="Current state" value={statusLabel(destination.status)} /><DetailData label="Added (EAT)" value={formatEAT(destination.addedAt)} /><DetailData label="Safety note" value={destination.note} /></div>
      {destination.status !== "active" && <div className="wm-simulated-note"><i className="bi bi-hourglass-split" /> This destination cannot receive a withdrawal until its hold and review are complete.</div>}
      {!destination.isDefault && destination.status !== "inactive" && <button type="button" className="btn btn-outline-danger w-100 mt-3" onClick={onRemove}><i className="bi bi-trash3 me-2" />Remove destination</button>}
    </div>
  );
}

function RemoveDestinationConfirm({ destination, onCancel, onConfirm, isPending }: { destination: WithdrawalDestination; onCancel: () => void; onConfirm: () => void; isPending: boolean }) {
  return (
    <div className="wm-confirm-panel"><span className="wm-confirm-panel__icon wm-confirm-panel__icon--danger"><i className="bi bi-trash3" /></span><h3>Remove {destination.label}?</h3><p>{destination.provider} ending {destination.maskedValue.slice(-3)} will be excluded from new withdrawals. Existing withdrawal records stay in the ledger.</p><div className="wm-simulated-note"><i className="bi bi-info-circle" /> Removal is stored in the local preview only. The default payout destination cannot be removed.</div><div className="wm-overlay-actions"><button type="button" className="btn btn-light wm-btn-light" onClick={onCancel}>Keep destination</button><button type="button" className="btn btn-danger" onClick={onConfirm} disabled={isPending}>{isPending ? "Updating" : "Remove destination"}</button></div></div>
  );
}

function FeeBreakdown({ rail, amountKes, onStart }: { rail: WithdrawalsDashboardData["rails"][number]; amountKes: number; onStart: () => void }) {
  const fee = feeFor(amountKes, rail.id);
  return (
    <div className="wm-fee-breakdown">
      <div className="wm-fee-breakdown__amount"><span>Withdrawal amount</span><strong>{kes(amountKes)}</strong></div>
      <div className="wm-fee-line"><span>{rail.label} handling fee</span><strong>{kes(fee)}</strong></div>
      <div className="wm-fee-line"><span>Platform fee</span><strong>{kes(0)}</strong></div>
      <div className="wm-fee-line wm-fee-line--total"><span>Total debit</span><strong>{kes(amountKes + fee)}</strong></div>
      <div className="wm-fee-breakdown__rule"><span>Calculation</span><strong>{rail.feeDescription}</strong></div>
      <div className="wm-fee-breakdown__rule"><span>Arrival estimate</span><strong>{rail.eta}</strong></div>
      <div className="wm-simulated-note"><i className="bi bi-info-circle" /> Fee is a displayed estimate in this simulated UI, not a final charge or transaction.</div>
      <button type="button" className="btn btn-primary wm-btn-primary w-100 mt-3" onClick={onStart}>Open withdrawal wizard <i className="bi bi-arrow-right ms-2" /></button>
    </div>
  );
}

function AuditDrawer({ events, selected, onWithdrawal }: { events: WithdrawalsDashboardData["audit"]; selected?: WithdrawalsDashboardData["audit"][number]; onWithdrawal: (id: string) => void }) {
  const list = selected ? [selected] : events;
  return (
    <div className="wm-audit-drawer">
      {selected && <div className="wm-audit-event-card"><span className="wm-label">{selected.id}</span><h3>{selected.action}</h3><p>{selected.detail}</p><div className="wm-detail-data-grid"><DetailData label="Actor" value={selected.actor} /><DetailData label="Time (EAT)" value={formatEAT(selected.at)} /><DetailData label="Reference" value={selected.ref} mono /></div></div>}
      <div className="wm-audit-drawer__list">{list.map((event) => <div className="wm-audit-detail-row" key={event.id}><span className={`wm-audit-row__icon wm-audit-row__icon--${event.tone}`}><i className={`bi ${event.tone === "red" ? "bi-exclamation-triangle" : event.tone === "green" ? "bi-check2" : event.tone === "gold" ? "bi-hourglass-split" : "bi-arrow-left-right"}`} /></span><div><strong>{event.action}</strong><p>{event.detail}</p><small>{event.actor} · {formatEAT(event.at)} EAT · <code>{event.ref}</code></small></div>{event.ref.startsWith("WM-TXN") && <button type="button" onClick={() => onWithdrawal(event.ref)}>Open request <i className="bi bi-arrow-up-right" /></button>}</div>)}</div>
    </div>
  );
}

function CancelWithdrawalConfirm({ withdrawal, onCancel, onConfirm, isPending, onSupport }: { withdrawal: Withdrawal; onCancel: () => void; onConfirm: () => void; isPending: boolean; onSupport: () => void }) {
  const canCancel = withdrawal.status === "requested" || withdrawal.status === "otp-verified";
  return (
    <div className="wm-confirm-panel"><span className="wm-confirm-panel__icon wm-confirm-panel__icon--warning"><i className="bi bi-arrow-counterclockwise" /></span><h3>{canCancel ? "Cancel before submission?" : "This request needs review."}</h3><p>{withdrawal.id} · {kes(withdrawal.amountKes)} to {withdrawal.destinationMasked}.</p><div className="wm-simulated-note"><i className="bi bi-info-circle" /> {canCancel ? "A local reversal will be recorded. No money has moved in this preview." : "The rail request is already submitted. This preview cannot cancel a live payout."}</div><div className="wm-overlay-actions"><button type="button" className="btn btn-light wm-btn-light" onClick={onCancel}>Keep request</button>{canCancel ? <button type="button" className="btn btn-danger" onClick={onConfirm} disabled={isPending}>{isPending ? "Cancelling" : "Cancel request"}</button> : <button type="button" className="btn btn-primary wm-btn-primary" onClick={onSupport}>Open support request</button>}</div></div>
  );
}

function LoanGuardDetails({ summary, sources }: { summary?: WithdrawalsDashboardData["summary"]; sources: WithdrawalsDashboardData["sources"] }) {
  return (
    <div className="wm-guard-details"><div className="wm-guard-total"><span className="wm-guard-total__icon"><i className="bi bi-shield-lock" /></span><div><span className="wm-label">Next instalment protected</span><strong>{summary ? kes(summary.loanGuardKes) : kes(15_000)}</strong><small>Due {nextMonthlyDue(14, "fixed plan · EAT")}</small></div></div><p>WORKMO keeps the next scheduled repayment outside your withdrawable balance. This helps avoid a payout that leaves your loan short.</p><div className="wm-guard-source-list">{sources.map((source) => <div key={source.id}><span>{source.label}</span><strong>{kes(source.protectedKes)} protected</strong></div>)}</div><div className="wm-simulated-note"><i className="bi bi-info-circle" /> This preview uses local figures. It does not move, reserve or collect real funds.</div></div>
  );
}

function SourceDetails({ source, onStart }: { source: WithdrawalsDashboardData["sources"][number]; onStart: () => void }) {
  const ratio = source.balanceKes ? Math.round((source.protectedKes / source.balanceKes) * 100) : 0;
  return (
    <div className="wm-source-details"><div className="wm-source-details__balance"><span className="wm-label">{source.label}</span><strong>{kes(source.balanceKes)}</strong><small>{source.description}</small></div><div className="wm-source-progress"><span><i style={{ width: `${ratio}%` }} /></span><small>{kes(source.protectedKes)} protected · {kes(source.availableKes)} available</small></div><p>Only the available balance can be selected in the withdrawal wizard. Fees are checked against the same amount.</p><button type="button" className="btn btn-primary wm-btn-primary w-100" onClick={onStart}>Withdraw from this source <i className="bi bi-arrow-right ms-2" /></button></div>
  );
}

const pinSchema = z.object({
  currentPin: z.string().regex(/^\d{4}$/, "Enter the current 4-digit PIN."),
  newPin: z.string().regex(/^\d{4}$/, "New PIN must be 4 digits."),
  confirmPin: z.string().regex(/^\d{4}$/, "Re-enter the new PIN."),
}).refine((values) => values.newPin === values.confirmPin, { message: "PINs do not match.", path: ["confirmPin"] });

function PinChangeForm({ notify }: { notify: (message: string, tone?: "info" | "success" | "warning" | "danger") => void }) {
  const form = useForm<z.infer<typeof pinSchema>>({ resolver: zodResolver(pinSchema), defaultValues: { currentPin: "", newPin: "", confirmPin: "" } });
  const [done, setDone] = useState(false);
  const submit = form.handleSubmit(() => {
    setDone(true);
    notify("SIMULATED: wallet PIN was not changed. No credential was stored.", "warning");
  });
  if (done) return <div className="wm-confirm-panel"><span className="wm-confirm-panel__icon"><i className="bi bi-shield-check" /></span><h3>PIN preview checked</h3><p>No wallet credential was changed. Connect a real identity and 2FA service before enabling this action.</p></div>;
  return <form className="wm-pin-change-form" onSubmit={(event) => void submit(event)}><div className="wm-simulated-note"><i className="bi bi-info-circle" /> Demo form only. Enter any 4 digits to preview the confirmation state.</div>{(["currentPin", "newPin", "confirmPin"] as const).map((name, index) => <div className="wm-row-form" key={name}><label className="form-label wm-form-label" htmlFor={`wm-${name}`}>{["Current wallet PIN", "New wallet PIN", "Confirm new PIN"][index]}</label><input id={`wm-${name}`} type="password" inputMode="numeric" autoComplete="off" maxLength={4} className="form-control wm-pin-input" {...form.register(name)} />{form.formState.errors[name]?.message && <div className="wm-form-error"><i className="bi bi-exclamation-circle" />{form.formState.errors[name]?.message}</div>}</div>)}<button type="submit" className="btn btn-primary wm-btn-primary w-100 mt-3">Check simulated PIN change <i className="bi bi-arrow-right ms-2" /></button></form>;
}

function ExportOptions({ onExport, isPending }: { onExport: (options: { includeAudit: boolean; range: "30-days" | "90-days" | "all" }) => void; isPending: boolean }) {
  const [range, setRange] = useState<"30-days" | "90-days" | "all">("30-days");
  const [includeAudit, setIncludeAudit] = useState(true);
  return (
    <div className="wm-export-options"><span className="wm-label">Date range</span><div className="wm-export-range" role="tablist" aria-label="Export date range">{([["30-days", "30 days"], ["90-days", "90 days"], ["all", "All records"]] as const).map(([value, label]) => <button key={value} type="button" role="tab" aria-selected={range === value} className={range === value ? "is-active" : ""} onClick={() => setRange(value)}>{label}</button>)}</div><label className="wm-export-check"><input type="checkbox" checked={includeAudit} onChange={(event) => setIncludeAudit(event.target.checked)} /><span><strong>Include audit trail</strong><small>Appends local actor, action and reference records to the CSV.</small></span></label><div className="wm-export-format"><span className="wm-export-format__icon"><i className="bi bi-filetype-csv" /></span><span><strong>CSV · spreadsheet ready</strong><small>Generated on this device from mock data only.</small></span></div><div className="wm-simulated-note"><i className="bi bi-info-circle" /> No bank statement, identity data or server records are requested.</div><button type="button" className="btn btn-primary wm-btn-primary w-100 mt-3" onClick={() => onExport({ includeAudit, range })} disabled={isPending}>{isPending ? "Preparing file" : "Download local CSV"}<i className="bi bi-download ms-2" /></button></div>
  );
}

function HelpDrawer({ onLoanGuard, onFees, onWhitelist, onSupport }: { onLoanGuard: () => void; onFees: () => void; onWhitelist: () => void; onSupport: () => void }) {
  const questions = [
    { title: "Why can I withdraw less than my balance?", text: "The next loan instalment and any required minimum balance stay protected.", action: "See loan guard", onClick: onLoanGuard },
    { title: "When does the payout arrive?", text: "Each rail shows an estimated arrival time before you confirm. Manual routes are labelled.", action: "Compare fees and ETAs", onClick: onFees },
    { title: "Why is a new account on hold?", text: "A 24-hour hold plus a first-use review protects against redirected payouts.", action: "Manage destinations", onClick: onWhitelist },
  ];
  return <div className="wm-help-drawer">{questions.map((item) => <div className="wm-help-item" key={item.title}><span className="wm-label">Withdrawal safety</span><h3>{item.title}</h3><p>{item.text}</p><button type="button" onClick={item.onClick}>{item.action} <i className="bi bi-arrow-right" /></button></div>)}<div className="wm-help-contact"><strong>Need a human review?</strong><p>Raise a local support note with your withdrawal reference.</p><button type="button" className="btn btn-primary wm-btn-primary w-100" onClick={onSupport}>Open support request <i className="bi bi-arrow-right ms-2" /></button></div></div>;
}

const supportSchema = z.object({ topic: z.string().min(1, "Choose a topic."), reference: z.string().max(40), note: z.string().min(10, "Add at least 10 characters.").max(300, "Use 300 characters or fewer.") });

function SupportForm({ onSubmit, sentTopic, onReset }: { onSubmit: (topic: string) => void; sentTopic: string | null; onReset: () => void }) {
  const form = useForm<z.infer<typeof supportSchema>>({ resolver: zodResolver(supportSchema), defaultValues: { topic: "Withdrawal status", reference: "", note: "Please review my withdrawal reference and explain the current local status." } });
  const submit = form.handleSubmit((values) => onSubmit(values.topic));
  if (sentTopic) return <div className="wm-support-simulated"><span className="wm-confirm-panel__icon"><i className="bi bi-chat-square-check" /></span><h3>Support note prepared</h3><p>Topic: {sentTopic}</p><div className="wm-simulated-note"><i className="bi bi-info-circle" /> SIMULATED · The note stayed in this browser preview. It was not sent to WhatsApp or email.</div><button type="button" className="btn btn-outline-primary w-100 mt-3" onClick={() => { form.reset({ topic: "Withdrawal status", reference: "", note: "Please review my withdrawal reference and explain the current local status." }); onReset(); }}>Write another note</button></div>;
  return <form className="wm-support-form" onSubmit={(event) => void submit(event)}><label className="form-label wm-form-label" htmlFor="wm-support-topic">Topic</label><select id="wm-support-topic" className="form-select" {...form.register("topic")}><option>Withdrawal status</option><option>Fee or rail question</option><option>Destination verification</option><option>Receipt or audit record</option></select><label className="form-label wm-form-label mt-3" htmlFor="wm-support-reference">Reference (optional)</label><input id="wm-support-reference" className="form-control" {...form.register("reference")} placeholder="WM-TXN-2026-01845" /><label className="form-label wm-form-label mt-3" htmlFor="wm-support-note">Message</label><textarea id="wm-support-note" className="form-control" rows={4} {...form.register("note")} />{form.formState.errors.note && <div className="wm-form-error"><i className="bi bi-exclamation-circle" />{form.formState.errors.note.message}</div>}<div className="wm-simulated-note mt-3"><i className="bi bi-info-circle" /> No WhatsApp, SMS or email message is sent in this preview.</div><button type="submit" className="btn btn-primary wm-btn-primary w-100 mt-3">Prepare simulated support note</button></form>;
}