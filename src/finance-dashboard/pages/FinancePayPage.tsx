import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table";
import type { Column, ColumnDef, SortingState } from "@tanstack/react-table";
import { Link } from "@/finance-dashboard/router";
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
import { AddPayeeWizard, PayWizard, ScheduledPaymentWizard, SplitPaymentWizard } from "@/finance-dashboard/components/finance/PayFlows";
import { formatEAT, kes, shortEAT } from "@/finance-dashboard/data/format";
import {
  addPayee,
  createPay,
  createScheduledPayment,
  createSplitPayment,
  deleteScheduledPayment,
  exportPayHistory,
  getPayDashboard,
  removePayee,
  updateScheduledPaymentStatus,
} from "@/finance-dashboard/services/pay";
import type {
  PayCategory,
  PayDashboardData,
  PaySource,
  PayStatus,
  PayTransaction,
  Payee,
  PayeeKind,
  ScheduledPayment,
  SplitPaymentBatch,
  WorkmoServicePayment,
} from "@/finance-dashboard/types/finance";
import pageStyles from "@/finance-dashboard/styles/pages/fin-pay.css-text";

const payQueryKey = ["finance", "pay-dashboard"] as const;

type PageOverlay =
  | { type: "payee-detail"; payeeId: string }
  | { type: "payee-remove"; payeeId: string }
  | { type: "transaction-detail"; transactionId: string }
  | { type: "receipt"; transactionId: string }
  | { type: "schedule-detail"; scheduleId: string }
  | { type: "schedule-pause"; scheduleId: string }
  | { type: "schedule-delete"; scheduleId: string }
  | { type: "service-detail"; serviceId: string }
  | { type: "split-detail"; batchId: string }
  | { type: "audit"; eventId?: string }
  | { type: "export" }
  | { type: "help" }
  | { type: "support" }
  | { type: "source"; sourceId: PaySource }
  | { type: "fee"; transactionId?: string; amountKes?: number }
  | { type: "category"; category: PayCategory }
  | { type: "pin" }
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
  { id: "all", label: "All payments" },
  { id: "pending", label: "In progress" },
  { id: "settled", label: "Settled" },
  { id: "issues", label: "Needs attention" },
] as const;

const categoryLabels: Record<PayCategory, string> = {
  bill: "Bill",
  merchant: "Merchant",
  "workmo-service": "WORKMO service",
  member: "Member",
  "airtime-data": "Airtime / data",
};

const categoryIcons: Record<PayCategory, string> = {
  bill: "bi-receipt",
  merchant: "bi-shop",
  "workmo-service": "bi-mortarboard",
  member: "bi-people",
  "airtime-data": "bi-phone",
};

const sourceLabels: Record<PaySource, string> = {
  wallet: "Workmo Wallet",
  "virtual-account": "Equity Virtual Account",
};

const payeeKindLabels: Record<PayeeKind, string> = {
  paybill: "Paybill",
  till: "Till",
  member: "Member",
  merchant: "Merchant",
  airtime: "Airtime",
  service: "Service",
};

const statusTone: Record<PayStatus, string> = {
  requested: "requested",
  processing: "processing",
  settled: "settled",
  failed: "failed",
  reversed: "reversed",
};

function payStatusLabel(status: PayStatus): string {
  const labels: Record<PayStatus, string> = {
    requested: "Requested",
    processing: "Processing",
    settled: "Settled",
    failed: "Failed",
    reversed: "Reversed",
  };
  return labels[status];
}

export function FinancePayPage() {
  useEffect(() => {
    const styleElement = document.createElement("style");
    styleElement.dataset.pageStyle = "fin-pay";
    styleElement.textContent = pageStyles;
    document.head.appendChild(styleElement);
    return () => styleElement.remove();
  }, []);

  const queryClient = useQueryClient();
  const { notify } = useToast();
  const transactionsRef = useRef<HTMLElement>(null);
  const payeesRef = useRef<HTMLElement>(null);
  const scheduledRef = useRef<HTMLElement>(null);
  const [overlay, setOverlay] = useState<PageOverlay>(null);
  const [payWizardOpen, setPayWizardOpen] = useState(false);
  const [payWizardKey, setPayWizardKey] = useState(0);
  const [payeeWizardOpen, setPayeeWizardOpen] = useState(false);
  const [scheduledWizardOpen, setScheduledWizardOpen] = useState(false);
  const [splitWizardOpen, setSplitWizardOpen] = useState(false);
  const [prefill, setPrefill] = useState<{ category?: PayCategory; payeeId?: string; amount?: number; note?: string }>({});
  const [historyTab, setHistoryTab] = useState<"trend" | "audit">("trend");
  const [detailTab, setDetailTab] = useState<"timeline" | "details" | "ledger">("timeline");
  const [statusFilter, setStatusFilter] = useState<(typeof statusFilters)[number]["id"]>("all");
  const [search, setSearch] = useState("");
  const [sorting, setSorting] = useState<SortingState>([{ id: "createdAt", desc: true }]);
  const [supportTopic, setSupportTopic] = useState<string | null>(null);

  const { data, isPending, isError, refetch } = useQuery({
    queryKey: payQueryKey,
    queryFn: getPayDashboard,
  });

  const createPayMutation = useMutation({
    mutationFn: createPay,
    onSuccess: (transaction, variables) => {
      queryClient.setQueryData<PayDashboardData>(payQueryKey, (current) => {
        if (!current) return current;
        return {
          ...current,
          transactions: [transaction, ...current.transactions],
          summary: {
            ...current.summary,
            pendingKes: current.summary.pendingKes + transaction.amountKes,
            availableKes: Math.max(0, current.summary.availableKes - transaction.amountKes),
            updatedAt: transaction.createdAt,
          },
          sources: current.sources.map((source) => source.id === variables.source
            ? { ...source, balanceKes: Math.max(0, source.balanceKes - transaction.amountKes), availableKes: Math.max(0, source.availableKes - transaction.amountKes) }
            : source),
        };
      });
      notify(`${transaction.id} created in SIMULATED mode. No funds moved.`, "warning");
      setPayWizardOpen(false);
      setPayWizardKey((key) => key + 1);
    },
    onError: (error) => notify(error instanceof Error ? error.message : "The simulated payment could not be created.", "danger"),
  });

  const addPayeeMutation = useMutation({
    mutationFn: addPayee,
    onSuccess: (payee) => {
      queryClient.setQueryData<PayDashboardData>(payQueryKey, (current) => current
        ? { ...current, payees: [payee, ...current.payees], summary: { ...current.summary, merchantsAvailable: current.summary.merchantsAvailable + 1 } }
        : current);
      notify("Payee added to the local directory. First-use review remains active.", "warning");
    },
    onError: (error) => notify(error instanceof Error ? error.message : "The payee could not be added.", "danger"),
  });

  const removePayeeMutation = useMutation({
    mutationFn: removePayee,
    onSuccess: (_, payeeId) => {
      queryClient.setQueryData<PayDashboardData>(payQueryKey, (current) => current
        ? {
            ...current,
            payees: current.payees.map((payee) => payee.id === payeeId ? { ...payee, status: "inactive" } : payee),
            scheduled: current.scheduled.map((schedule) => schedule.payeeId === payeeId ? { ...schedule, status: "review" } : schedule),
          }
        : current);
      setOverlay(null);
      notify("Payee disabled in this local preview. Existing records remain.", "success");
    },
    onError: (error) => notify(error instanceof Error ? error.message : "The payee could not be removed.", "danger"),
  });

  const createScheduledMutation = useMutation({
    mutationFn: createScheduledPayment,
    onSuccess: (schedule) => {
      queryClient.setQueryData<PayDashboardData>(payQueryKey, (current) => current
        ? { ...current, scheduled: [schedule, ...current.scheduled], summary: { ...current.summary, scheduledNextKes: current.summary.scheduledNextKes + schedule.amountKes } }
        : current);
      notify("Scheduled payment saved in the local preview. No recurring charge was created.", "success");
    },
    onError: (error) => notify(error instanceof Error ? error.message : "The scheduled payment could not be saved.", "danger"),
  });

  const updateScheduledMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: ScheduledPayment["status"] }) => updateScheduledPaymentStatus(id, status),
    onSuccess: (schedule) => {
      queryClient.setQueryData<PayDashboardData>(payQueryKey, (current) => current
        ? { ...current, scheduled: current.scheduled.map((item) => item.id === schedule.id ? schedule : item) }
        : current);
      setOverlay({ type: "schedule-detail", scheduleId: schedule.id });
      notify(schedule.status === "paused" ? "Scheduled payment paused in the local preview." : "Scheduled payment resumed in the local preview.", "success");
    },
    onError: (error) => notify(error instanceof Error ? error.message : "The scheduled payment could not be updated.", "danger"),
  });

  const deleteScheduledMutation = useMutation({
    mutationFn: deleteScheduledPayment,
    onSuccess: (_, scheduleId) => {
      queryClient.setQueryData<PayDashboardData>(payQueryKey, (current) => {
        if (!current) return current;
        const removed = current.scheduled.find((item) => item.id === scheduleId);
        return {
          ...current,
          scheduled: current.scheduled.filter((item) => item.id !== scheduleId),
          summary: { ...current.summary, scheduledNextKes: Math.max(0, current.summary.scheduledNextKes - (removed?.amountKes ?? 0)) },
        };
      });
      setOverlay(null);
      notify("Scheduled payment removed from the local preview.", "success");
    },
    onError: (error) => notify(error instanceof Error ? error.message : "The scheduled payment could not be removed.", "danger"),
  });

  const createSplitMutation = useMutation({
    mutationFn: createSplitPayment,
    onSuccess: (batch) => {
      queryClient.setQueryData<PayDashboardData>(payQueryKey, (current) => {
        if (!current) return current;
        return {
          ...current,
          splitBatches: [batch, ...current.splitBatches],
          transactions: [...batch.transactions, ...current.transactions],
          summary: {
            ...current.summary,
            pendingKes: current.summary.pendingKes + batch.totalKes,
            availableKes: Math.max(0, current.summary.availableKes - batch.totalKes),
            updatedAt: batch.createdAt,
          },
          sources: current.sources.map((source) => source.id === batch.source
            ? { ...source, balanceKes: Math.max(0, source.balanceKes - batch.totalKes), availableKes: Math.max(0, source.availableKes - batch.totalKes) }
            : source),
        };
      });
      notify(`${batch.id} created in SIMULATED mode. No funds moved.`, "warning");
      setSplitWizardOpen(false);
    },
    onError: (error) => notify(error instanceof Error ? error.message : "The split payment could not be created.", "danger"),
  });

  const exportMutation = useMutation({
    mutationFn: exportPayHistory,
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

  const openDetail = useCallback((transactionId: string) => {
    setDetailTab("timeline");
    setOverlay({ type: "transaction-detail", transactionId });
  }, []);

  const openPayWizard = (nextPrefill: typeof prefill = {}) => {
    if (!data) {
      notify("Payment options are loading. Try again in a moment.", "info");
      return;
    }
    setPrefill(nextPrefill);
    setPayWizardOpen(true);
  };

  const scrollTo = (ref: React.RefObject<HTMLElement | null>) => {
    const behavior = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
    window.setTimeout(() => ref.current?.scrollIntoView({ behavior, block: "start" }), 60);
  };

  const openFilter = (filter: (typeof statusFilters)[number]["id"]) => {
    setStatusFilter(filter);
    scrollTo(transactionsRef);
  };

  const filteredTransactions = useMemo(() => {
    const rows = data?.transactions ?? [];
    const normalizedSearch = search.trim().toLowerCase();
    return rows.filter((row) => {
      const isPending = ["requested", "processing"].includes(row.status);
      const isIssue = ["failed", "reversed"].includes(row.status);
      const filterMatches = statusFilter === "all"
        || (statusFilter === "pending" && isPending)
        || (statusFilter === "settled" && row.status === "settled")
        || (statusFilter === "issues" && isIssue);
      const searchMatches = !normalizedSearch || [
        row.id,
        row.payeeName,
        row.accountRef,
        row.reference,
        row.ledgerRef,
        row.category,
      ].some((value) => value.toLowerCase().includes(normalizedSearch));
      return filterMatches && searchMatches;
    });
  }, [data?.transactions, search, statusFilter]);

  const columns = useMemo<ColumnDef<PayTransaction>[]>(() => [
    {
      accessorKey: "createdAt",
      header: ({ column }) => <SortHeader column={column} label="Date · EAT" />,
      cell: ({ row }) => <div className="wm-table-date"><strong>{shortEAT(row.original.createdAt)}</strong><small>{formatEAT(row.original.createdAt, { day: undefined, month: undefined, year: undefined })} EAT</small></div>,
    },
    {
      accessorKey: "payeeName",
      header: "Payee",
      cell: ({ row }) => <div className="wm-payee-cell"><strong>{row.original.payeeName}</strong><small>{payeeKindLabels[row.original.payeeKind]} · {row.original.accountRef}</small></div>,
    },
    {
      accessorKey: "category",
      header: "Category",
      cell: ({ row }) => <span className="wm-category-chip"><i className={`bi ${categoryIcons[row.original.category]}`} />{categoryLabels[row.original.category]}</span>,
    },
    {
      accessorKey: "amountKes",
      header: ({ column }) => <SortHeader column={column} label="Amount" />,
      cell: ({ row }) => <div className="wm-money-cell"><strong>{kes(row.original.amountKes)}</strong><small>Fee {kes(row.original.feeKes)}</small></div>,
    },
    {
      accessorKey: "source",
      header: "Source",
      cell: ({ row }) => <span className="wm-source-cell"><i className={`bi ${row.original.source === "wallet" ? "bi-wallet2" : "bi-bank"}`} />{sourceLabels[row.original.source]}</span>,
    },
    {
      accessorKey: "reference",
      header: "Ref",
      cell: ({ row }) => <code className="wm-ref-code">{row.original.reference}</code>,
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => <StatusBadge status={row.original.status} />,
    },
    {
      id: "actions",
      header: "",
      cell: ({ row }) => (
        <div className="wm-table-actions">
          <button type="button" className="wm-table-view" aria-label={`Open ${row.original.id}`} onClick={() => openDetail(row.original.id)}><i className="bi bi-arrow-up-right" /> <span>Details</span></button>
          <button type="button" className="wm-table-view" aria-label={`Receipt for ${row.original.id}`} onClick={() => setOverlay({ type: "receipt", transactionId: row.original.id })}><i className="bi bi-file-earmark-arrow-down" /> <span>Receipt</span></button>
        </div>
      ),
    },
  ], [openDetail]);

  const table = useReactTable({
    data: filteredTransactions,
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
  const payees = data?.payees ?? [];
  const transactions = data?.transactions ?? [];
  const scheduled = data?.scheduled ?? [];
  const services = data?.services ?? [];
  const splitBatches = data?.splitBatches ?? [];
  const summary = data?.summary;
  const activePayees = payees.filter((payee) => payee.status === "active").length;
  const selectedTransaction = overlay && (overlay.type === "transaction-detail" || overlay.type === "receipt" || overlay.type === "fee") && overlay.transactionId
    ? transactions.find((item) => item.id === overlay.transactionId)
    : undefined;
  const selectedPayee = overlay && (overlay.type === "payee-detail" || overlay.type === "payee-remove")
    ? payees.find((item) => item.id === overlay.payeeId)
    : undefined;
  const selectedSchedule = overlay && (overlay.type === "schedule-detail" || overlay.type === "schedule-pause" || overlay.type === "schedule-delete")
    ? scheduled.find((item) => item.id === overlay.scheduleId)
    : undefined;
  const selectedService = overlay?.type === "service-detail" ? services.find((item) => item.id === overlay.serviceId) : undefined;
  const selectedBatch = overlay?.type === "split-detail" ? splitBatches.find((item) => item.id === overlay.batchId) : undefined;
  const selectedSource = overlay?.type === "source" ? sources.find((item) => item.id === overlay.sourceId) : undefined;
  const overlayMeta = getOverlayMeta(overlay, selectedTransaction, selectedPayee, selectedSchedule, selectedService, selectedBatch, selectedSource);

  return (
    <div className="page-fin-pay">
      <div className="wm-finance-content">
        <section className="wm-pay-heading wm-reveal">
          <div className="wm-pay-heading__copy">
            <div className="wm-breadcrumb-line"><span>Finance</span><i className="bi bi-chevron-right" /><strong>F-9 · Pay</strong><span className="wm-simulated-badge">RAILS SIMULATED</span></div>
            <h1>Pay</h1>
            <p>Pay bills, merchants, WORKMO services, members and airtime from your wallet.</p>
          </div>
          <div className="wm-pay-heading__actions">
            <button type="button" className="btn btn-light wm-btn-light" onClick={() => setOverlay({ type: "help" })}><i className="bi bi-question-circle me-2" />How it works</button>
            <button type="button" className="btn btn-primary wm-btn-primary" onClick={() => openPayWizard()} disabled={!data && isPending}><i className="bi bi-plus-lg me-2" />New payment</button>
          </div>
        </section>

        <section className="wm-kpi-grid" aria-label="Payment summary">
          <KpiCard icon="bi-receipt" tone="blue" label="Paid this month" value={summary?.paidMonthKes ?? 0} detail="Settled payments · December" action="View settled" onClick={() => openFilter("settled")} loading={!summary && isPending} />
          <KpiCard icon="bi-hourglass-split" tone="gold" label="Pending" value={summary?.pendingKes ?? 0} detail="Requests in progress" action="Review pending" onClick={() => openFilter("pending")} loading={!summary && isPending} />
          <KpiCard icon="bi-shop" tone="green" label="Merchants available" value={summary?.merchantsAvailable ?? 0} isCount detail="Verified payees and tills" action="Open directory" onClick={() => scrollTo(payeesRef)} loading={!summary && isPending} />
          <KpiCard icon="bi-calendar2-check" tone="purple" label="Scheduled next" value={summary?.scheduledNextKes ?? 0} detail="Recurring bills due" action="View schedule" onClick={() => scrollTo(scheduledRef)} loading={!summary && isPending} />
        </section>

        {isError && <div className="wm-query-error"><i className="bi bi-exclamation-triangle" /><span>Payment data could not be loaded.</span><button type="button" onClick={() => void refetch()}>Retry</button></div>}

        <section className="wm-section wm-pay-wizard-section wm-reveal" aria-labelledby="wm-pay-wizard-title">
          <div className="wm-section-heading">
            <div><span className="wm-section-kicker">S2 · Pay wizard</span><h2 id="wm-pay-wizard-title">Pay in six clear steps.</h2><p>Choose a category, recipient, amount and source. Confirm with your wallet PIN.</p></div>
            <button type="button" className="wm-text-button" onClick={() => setOverlay({ type: "source", sourceId: "wallet" })}>View balances <i className="bi bi-arrow-up-right" /></button>
          </div>
          <div className="wm-pay-workflow-panel">
            <div className="wm-pay-category-strip">
              {(Object.keys(categoryLabels) as PayCategory[]).map((category) => (
                <button key={category} type="button" className="wm-pay-category-chip" onClick={() => setOverlay({ type: "category", category })}>
                  <span className={`wm-pay-category-chip__icon wm-tone-${category === "bill" ? "blue" : category === "merchant" ? "green" : category === "workmo-service" ? "purple" : category === "member" ? "gold" : "orange"}`}><i className={`bi ${categoryIcons[category]}`} /></span>
                  <span><strong>{categoryLabels[category]}</strong><small>{category === "bill" ? "Paybills and utilities" : category === "merchant" ? "Tills and checkout" : category === "workmo-service" ? "Training and docs" : category === "member" ? "WORKMO members" : "Airtime and bundles"}</small></span>
                  <i className="bi bi-arrow-up-right" />
                </button>
              ))}
            </div>
            <div className="wm-pay-workflow-summary">
              <div className="wm-pay-workflow-summary__balance"><span className="wm-label">Available to pay</span><strong>{summary ? kes(summary.availableKes) : "Loading"}</strong><small>Wallet and virtual account after protection</small></div>
              <div className="wm-pay-workflow-summary__actions"><Link className="wm-text-button" to="/finance/withdrawals">Withdrawals <i className="bi bi-arrow-up-right" /></Link><button type="button" className="btn btn-primary wm-btn-primary" onClick={() => openPayWizard()} disabled={!data && isPending}>Open pay wizard <i className="bi bi-arrow-right ms-2" /></button></div>
            </div>
          </div>
        </section>

        <section ref={payeesRef} className="wm-section wm-payee-section wm-reveal" aria-labelledby="wm-payee-title">
          <div className="wm-section-heading">
            <div><span className="wm-section-kicker">S3 · Payee directory</span><h2 id="wm-payee-title">Saved payees, ready to pay.</h2><p>Paybills, tills, members, merchants and WORKMO services in one list.</p></div>
            <button type="button" className="btn btn-light wm-btn-light" onClick={() => setPayeeWizardOpen(true)}><i className="bi bi-plus-lg me-2" />Add payee</button>
          </div>
          <div className="wm-payee-panel">
            <div className="wm-payee-summary"><div><span className="wm-label">Verified payees</span><strong>{activePayees} active</strong><small>{payees.length - activePayees} in review or removed</small></div><button type="button" className="wm-text-button" onClick={() => setPayeeWizardOpen(true)}>Add a payee <i className="bi bi-plus-lg" /></button></div>
            <div className="wm-payee-grid">
              {isPending && !data ? <PayeeSkeletons /> : payees.filter((payee) => payee.status !== "inactive").map((payee, index) => (
                <motion.article key={payee.id} className="wm-payee-card" initial={{ opacity: 0, y: 9 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(index, 8) * 0.035, duration: 0.24 }}>
                  <div className="wm-payee-card__top"><span className="wm-payee-card__icon"><i className={`bi ${payee.kind === "paybill" ? "bi-receipt" : payee.kind === "till" ? "bi-shop" : payee.kind === "member" ? "bi-people" : payee.kind === "service" ? "bi-mortarboard" : "bi-phone"}`} /></span><span className={`wm-mini-badge ${payee.status === "active" && payee.verified ? "wm-mini-badge--success" : "wm-mini-badge--warning"}`}>{payee.status === "active" && payee.verified ? "Verified" : "Review"}</span></div>
                  <h3>{payee.name}</h3>
                  <p>{payee.provider} · {payee.maskedIdentifier}</p>
                  <div className="wm-payee-card__meta"><span>{payeeKindLabels[payee.kind]}</span><span>{kes(payee.monthlyLimitKes)} limit</span></div>
                  <div className="wm-payee-card__actions"><button type="button" className="btn btn-primary wm-btn-primary btn-sm" disabled={payee.status !== "active" || !payee.verified} onClick={() => openPayWizard({ category: payee.category, payeeId: payee.id, note: payee.note })}><i className="bi bi-send me-1" />Pay</button><button type="button" className="btn btn-light wm-btn-light btn-sm" onClick={() => setOverlay({ type: "payee-detail", payeeId: payee.id })}>Details</button></div>
                </motion.article>
              ))}
            </div>
            <div className="wm-payee-footer"><i className="bi bi-shield-lock" /><span>New payees need a first-use review before payment.</span><button type="button" onClick={() => setOverlay({ type: "help" })}>Security policy</button></div>
          </div>
        </section>

        <section ref={transactionsRef} className="wm-section wm-transactions-section wm-reveal" aria-labelledby="wm-transactions-title">
          <div className="wm-section-heading wm-section-heading--table">
            <div><span className="wm-section-kicker">S4 · Transactions</span><h2 id="wm-transactions-title">Payments and receipts.</h2><p>Every payment has a traceable status and local reference.</p></div>
            <div className="wm-heading-actions"><button type="button" className="btn btn-light wm-btn-light" onClick={() => setOverlay({ type: "export" })}><i className="bi bi-download me-2" />Export</button><button type="button" className="btn btn-primary wm-btn-primary" onClick={() => openPayWizard()}><i className="bi bi-plus-lg me-2" />New payment</button></div>
          </div>
          <div className="wm-transactions-panel">
            <div className="wm-history-toolbar">
              <div className="wm-filter-tabs" role="tablist" aria-label="Filter payments">
                {statusFilters.map((filter) => <button key={filter.id} type="button" role="tab" aria-selected={statusFilter === filter.id} className={statusFilter === filter.id ? "is-active" : ""} onClick={() => { setStatusFilter(filter.id); table.setPageIndex(0); }}>{filter.label}</button>)}
              </div>
              <label className="wm-search-field"><i className="bi bi-search" aria-hidden="true" /><input aria-label="Search payments" value={search} onChange={(event) => { setSearch(event.target.value); table.setPageIndex(0); }} placeholder="Search payee or reference" />{search && <button type="button" aria-label="Clear search" onClick={() => setSearch("")}><i className="bi bi-x" /></button>}</label>
            </div>
            {isPending && !data ? <TransactionTableSkeleton /> : filteredTransactions.length === 0 ? (
              <div className="wm-empty-state"><span><i className="bi bi-search" /></span><strong>No payments match those filters.</strong><p>Try another status or search for a different reference.</p><button type="button" className="btn btn-outline-primary btn-sm" onClick={() => { setStatusFilter("all"); setSearch(""); }}>Clear filters</button></div>
            ) : (
              <>
                <div className="table-responsive wm-table-wrap d-none d-md-block">
                  <table className="table wm-pay-table align-middle mb-0">
                    <caption className="visually-hidden">Wallet payment transactions with payee, category, amount, source, reference, status and receipt actions.</caption>
                    <thead><tr>{table.getHeaderGroups().map((headerGroup) => headerGroup.headers.map((header) => <th key={header.id} scope="col">{header.isPlaceholder ? null : flexRender(header.column.columnDef.header, header.getContext())}</th>))}</tr></thead>
                    <tbody>{table.getRowModel().rows.map((row, index) => <motion.tr key={row.original.id} initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(index, 6) * 0.03 }}>{row.getVisibleCells().map((cell) => <td key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</td>)}</motion.tr>)}</tbody>
                  </table>
                </div>
                <div className="wm-pay-mobile-list d-md-none">
                  {visibleRows.map((row) => <MobilePayRow key={row.id} transaction={row} onOpen={() => openDetail(row.id)} onReceipt={() => setOverlay({ type: "receipt", transactionId: row.id })} />)}
                </div>
                <div className="wm-table-footer">
                  <span>Showing <strong>{filteredTransactions.length ? table.getState().pagination.pageIndex * table.getState().pagination.pageSize + 1 : 0}–{Math.min((table.getState().pagination.pageIndex + 1) * table.getState().pagination.pageSize, filteredTransactions.length)}</strong> of <strong>{filteredTransactions.length}</strong> payments</span>
                  <div className="wm-pagination"><button type="button" aria-label="Previous page" disabled={!table.getCanPreviousPage()} onClick={() => table.previousPage()}><i className="bi bi-chevron-left" /></button><span>Page {table.getState().pagination.pageIndex + 1} of {Math.max(1, table.getPageCount())}</span><button type="button" aria-label="Next page" disabled={!table.getCanNextPage()} onClick={() => table.nextPage()}><i className="bi bi-chevron-right" /></button></div>
                </div>
              </>
            )}
          </div>
        </section>

        <section ref={scheduledRef} className="wm-section wm-scheduled-section wm-reveal" aria-labelledby="wm-scheduled-title">
          <div className="wm-section-heading">
            <div><span className="wm-section-kicker">S5 · Scheduled payments</span><h2 id="wm-scheduled-title">Recurring bills, handled early.</h2><p>Pause, resume or remove a schedule before the next due date.</p></div>
            <button type="button" className="btn btn-light wm-btn-light" onClick={() => setScheduledWizardOpen(true)}><i className="bi bi-calendar-plus me-2" />Schedule payment</button>
          </div>
          <div className="wm-scheduled-panel">
            <div className="wm-scheduled-summary"><div><span className="wm-label">Next scheduled total</span><strong>{summary ? kes(summary.scheduledNextKes) : "Loading"}</strong><small>{scheduled.filter((item) => item.status === "active").length} active schedules</small></div><button type="button" className="wm-text-button" onClick={() => setScheduledWizardOpen(true)}>New schedule <i className="bi bi-plus-lg" /></button></div>
            <div className="wm-scheduled-list">
              {isPending && !data ? <ScheduledSkeletons /> : scheduled.map((schedule) => (
                <article className="wm-scheduled-row" key={schedule.id}>
                  <span className={`wm-scheduled-row__icon wm-tone-${schedule.status === "active" ? "green" : schedule.status === "paused" ? "gold" : "blue"}`}><i className={`bi ${categoryIcons[schedule.category]}`} /></span>
                  <div className="wm-scheduled-row__copy"><strong>{schedule.payeeName}</strong><small>{categoryLabels[schedule.category]} · {sourceLabels[schedule.source]}</small><small>Next due {shortEAT(schedule.nextDueAt)} · {schedule.cadence}</small></div>
                  <div className="wm-scheduled-row__amount"><strong>{kes(schedule.amountKes)}</strong><span className={`wm-mini-badge ${schedule.status === "active" ? "wm-mini-badge--success" : schedule.status === "paused" ? "wm-mini-badge--warning" : "wm-mini-badge--neutral"}`}>{schedule.status}</span></div>
                  <div className="wm-scheduled-row__actions">
                    <button type="button" className="btn btn-primary wm-btn-primary btn-sm" onClick={() => openPayWizard({ category: schedule.category, payeeId: schedule.payeeId, amount: schedule.amountKes, note: schedule.note })}><i className="bi bi-send me-1" />Pay now</button>
                    <button type="button" className="btn btn-light wm-btn-light btn-sm" onClick={() => setOverlay({ type: "schedule-detail", scheduleId: schedule.id })}>Details</button>
                    <button type="button" className="btn btn-light wm-btn-light btn-sm" onClick={() => setOverlay({ type: "schedule-pause", scheduleId: schedule.id })}>{schedule.status === "paused" ? "Resume" : "Pause"}</button>
                    <button type="button" className="btn btn-outline-danger btn-sm" onClick={() => setOverlay({ type: "schedule-delete", scheduleId: schedule.id })}><i className="bi bi-trash3" /></button>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="wm-section wm-service-section wm-reveal" aria-labelledby="wm-service-title">
          <div className="wm-section-heading">
            <div><span className="wm-section-kicker">S6 · WORKMO service payments</span><h2 id="wm-service-title">Pay for a service from J-4.</h2><p>Amounts and payees are prefilled. Confirm with your wallet PIN.</p></div>
            <Link className="wm-text-button" to="/app">Open Jobs &amp; Services <i className="bi bi-arrow-up-right" /></Link>
          </div>
          <div className="wm-service-grid">
            {isPending && !data ? <ServiceSkeletons /> : services.map((service, index) => (
              <motion.article key={service.id} className="wm-service-card" initial={{ opacity: 0, y: 9 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: Math.min(index, 8) * 0.035, duration: 0.24 }}>
                <div className="wm-service-card__top"><span className={`wm-service-card__icon wm-tone-${service.accent}`}><i className={`bi ${service.icon}`} /></span><span className={`wm-mini-badge ${service.status === "ready" ? "wm-mini-badge--success" : service.status === "review" ? "wm-mini-badge--warning" : "wm-mini-badge--neutral"}`}>{service.status === "ready" ? "Ready" : service.status === "review" ? "Review" : "Included"}</span></div>
                <h3>{service.title}</h3>
                <p>{service.description}</p>
                <div className="wm-service-card__meta"><span>{service.eta}</span><strong>{kes(service.amountKes)}</strong></div>
                <div className="wm-service-card__actions"><button type="button" className="btn btn-primary wm-btn-primary btn-sm" disabled={service.status !== "ready"} onClick={() => openPayWizard({ category: "workmo-service", payeeId: service.payeeId, amount: service.amountKes, note: service.title })}><i className="bi bi-send me-1" />Pay</button><button type="button" className="btn btn-light wm-btn-light btn-sm" onClick={() => setOverlay({ type: "service-detail", serviceId: service.id })}>Details</button></div>
              </motion.article>
            ))}
          </div>
        </section>

        <section className="wm-section wm-split-section wm-reveal" aria-labelledby="wm-split-title">
          <div className="wm-section-heading">
            <div><span className="wm-section-kicker">S7 · Split payment</span><h2 id="wm-split-title">One batch, multiple payees.</h2><p>Add payees, check the total and confirm once with your wallet PIN.</p></div>
            <button type="button" className="btn btn-primary wm-btn-primary" onClick={() => setSplitWizardOpen(true)}><i className="bi bi-diagram-3 me-2" />New split payment</button>
          </div>
          <div className="wm-split-panel">
            <div className="wm-split-summary"><div><span className="wm-label">Batches in this preview</span><strong>{splitBatches.length} created</strong><small>Each batch creates local transaction records.</small></div><button type="button" className="wm-text-button" onClick={() => setSplitWizardOpen(true)}>Build a batch <i className="bi bi-arrow-right" /></button></div>
            {splitBatches.length === 0 ? (
              <div className="wm-split-empty"><span><i className="bi bi-diagram-3" /></span><strong>No split batches yet.</strong><p>Create a batch with at least two verified payees.</p><button type="button" className="btn btn-outline-primary btn-sm" onClick={() => setSplitWizardOpen(true)}>Start split payment</button></div>
            ) : (
              <div className="wm-split-list">
                {splitBatches.map((batch) => (
                  <article className="wm-split-row" key={batch.id}>
                    <span className="wm-split-row__icon"><i className="bi bi-diagram-3" /></span>
                    <div className="wm-split-row__copy"><strong>{batch.id}</strong><small>{batch.items.length} payees · {sourceLabels[batch.source]}</small><small>{formatEAT(batch.createdAt)} EAT · {batch.reference}</small></div>
                    <div className="wm-split-row__amount"><strong>{kes(batch.totalKes)}</strong><StatusBadge status={batch.status} /></div>
                    <button type="button" className="btn btn-light wm-btn-light btn-sm" onClick={() => setOverlay({ type: "split-detail", batchId: batch.id })}>Details</button>
                  </article>
                ))}
              </div>
            )}
          </div>
        </section>

        <section className="wm-section wm-history-section wm-reveal" aria-labelledby="wm-history-title">
          <div className="wm-section-heading">
            <div><span className="wm-section-kicker">S8 · History, receipts and audit</span><h2 id="wm-history-title">A record you can follow.</h2><p>Track payment patterns and inspect every local action by reference.</p></div>
            <button type="button" className="btn btn-light wm-btn-light" onClick={() => setOverlay({ type: "export" })}><i className="bi bi-download me-2" />Export records</button>
          </div>
          <div className="wm-audit-panel">
            <div className="wm-audit-panel__header">
              <div className="wm-history-tabs" role="tablist" aria-label="History overview">
                <button type="button" role="tab" aria-selected={historyTab === "trend"} className={historyTab === "trend" ? "is-active" : ""} onClick={() => setHistoryTab("trend")}><i className="bi bi-graph-up-arrow" /> Payment trend</button>
                <button type="button" role="tab" aria-selected={historyTab === "audit"} className={historyTab === "audit" ? "is-active" : ""} onClick={() => setHistoryTab("audit")}><i className="bi bi-journal-text" /> Audit trail</button>
              </div>
              <button type="button" className="wm-period-select" onClick={() => setOverlay({ type: "export" })}>Export range <i className="bi bi-download" /></button>
            </div>
            {historyTab === "trend" ? (
              <div className="wm-trend-layout">
                <div className="wm-trend-chart">
                  <div className="wm-trend-chart__summary"><span className="wm-label">Payment requests · KES</span><strong>{kes(trendData.reduce((sum, item) => sum + item.amount, 0))}</strong><small>7-day activity · EAT</small></div>
                  <div className="wm-chart-wrap">
                    <ResponsiveContainer width="100%" height={220}>
                      <AreaChart data={trendData} margin={{ top: 14, right: 8, left: 0, bottom: 0 }}>
                        <defs><linearGradient id="wmPayFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--brand-primary)" stopOpacity={0.18} /><stop offset="95%" stopColor="var(--brand-primary)" stopOpacity={0.01} /></linearGradient></defs>
                        <CartesianGrid stroke="var(--border-subtle)" vertical={false} strokeDasharray="3 4" />
                        <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: "var(--text-tertiary)", fontSize: 9 }} dy={9} />
                        <YAxis axisLine={false} tickLine={false} tick={{ fill: "var(--text-tertiary)", fontSize: 9 }} tickFormatter={(value: number) => `${Math.round(value / 1000)}k`} width={34} />
                        <Tooltip content={<TrendTooltip />} />
                        <Area type="monotone" dataKey="amount" stroke="var(--brand-primary)" strokeWidth={2} fill="url(#wmPayFill)" activeDot={{ r: 4, strokeWidth: 2, stroke: "var(--surface-1)" }} isAnimationActive={!window.matchMedia("(prefers-reduced-motion: reduce)").matches} />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>
                <div className="wm-trend-side">
                  <div className="wm-trend-side__top"><span className="wm-label">Latest update</span><strong>{summary ? formatEAT(summary.updatedAt) : "Loading"}</strong></div>
                  <div className="wm-trend-side__metric"><span>Payments in this view</span><strong>{transactions.length}</strong></div>
                  <div className="wm-trend-side__metric"><span>Wallet fee</span><strong>{kes(0)}</strong></div>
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

      <PayWizard
        key={payWizardKey}
        open={payWizardOpen}
        sources={sources}
        payees={payees}
        initialCategory={prefill.category}
        initialPayeeId={prefill.payeeId}
        initialAmount={prefill.amount}
        initialNote={prefill.note}
        onClose={() => setPayWizardOpen(false)}
        onAddPayee={() => { setPayWizardOpen(false); setPayeeWizardOpen(true); }}
        onSubmit={(values) => createPayMutation.mutateAsync(values).then(() => undefined)}
      />

      <AddPayeeWizard
        open={payeeWizardOpen}
        onClose={() => setPayeeWizardOpen(false)}
        onAdd={(input) => addPayeeMutation.mutateAsync(input).then(() => undefined)}
      />

      <ScheduledPaymentWizard
        open={scheduledWizardOpen}
        sources={sources}
        payees={payees}
        onClose={() => setScheduledWizardOpen(false)}
        onSave={(input) => createScheduledMutation.mutateAsync(input).then(() => undefined)}
      />

      <SplitPaymentWizard
        open={splitWizardOpen}
        sources={sources}
        payees={payees}
        onClose={() => setSplitWizardOpen(false)}
        onSubmit={(input) => createSplitMutation.mutateAsync(input).then(() => undefined)}
      />

      <Overlay
        open={Boolean(overlay)}
        title={overlayMeta.title}
        eyebrow={overlayMeta.eyebrow}
        description={overlayMeta.description}
        type={overlayMeta.type}
        size={overlayMeta.size}
        onClose={() => setOverlay(null)}
        className={overlay?.type === "receipt" ? "wm-receipt-dialog" : ""}
      >
        {renderPageOverlay({
          overlay,
          data,
          selectedTransaction,
          selectedPayee,
          selectedSchedule,
          selectedService,
          selectedBatch,
          selectedSource,
          detailTab,
          setDetailTab,
          openDetail,
          setOverlay,
          openPayWizard,
          setPayeeWizardOpen,
          setScheduledWizardOpen,
          setSplitWizardOpen,
          notify,
          removePayeeMutation,
          updateScheduledMutation,
          deleteScheduledMutation,
          exportMutation,
          supportTopic,
          setSupportTopic,
        })}
      </Overlay>
    </div>
  );
}

function KpiCard({ icon, tone, label, value, detail, action, onClick, loading, isCount = false }: { icon: string; tone: string; label: string; value: number; detail: string; action: string; onClick: () => void; loading?: boolean; isCount?: boolean }) {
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
  return <span className="wm-number">{new Intl.NumberFormat("en-KE").format(display)} payees</span>;
}

function SortHeader({ column, label }: { column: Column<PayTransaction, unknown>; label: string }) {
  if (!column.getCanSort()) return <span>{label}</span>;
  const sorted = column.getIsSorted();
  return <button type="button" className="wm-sort-button" onClick={column.getToggleSortingHandler()}>{label}<i className={`bi ${sorted === "asc" ? "bi-sort-up" : sorted === "desc" ? "bi-sort-down" : "bi-arrow-down-up"}`} /></button>;
}

function StatusBadge({ status }: { status: PayStatus }) {
  return <span className={`wm-status-badge wm-status-badge--${statusTone[status]}`}><span />{payStatusLabel(status)}</span>;
}

function MobilePayRow({ transaction, onOpen, onReceipt }: { transaction: PayTransaction; onOpen: () => void; onReceipt: () => void }) {
  return (
    <article className="wm-mobile-pay">
      <div className="wm-mobile-pay__head"><span className="wm-mobile-pay__ref">{transaction.id}</span><StatusBadge status={transaction.status} /></div>
      <div className="wm-mobile-pay__amount"><strong>{kes(transaction.amountKes)}</strong><span>{categoryLabels[transaction.category]}</span></div>
      <div className="wm-mobile-pay__grid">
        <div data-label="Date"><strong>{shortEAT(transaction.createdAt)}</strong><small>{formatEAT(transaction.createdAt, { day: undefined, month: undefined, year: undefined })} EAT</small></div>
        <div data-label="Payee"><strong>{transaction.payeeName}</strong><small>{transaction.accountRef}</small></div>
        <div data-label="Source"><strong>{sourceLabels[transaction.source]}</strong><small>Fee {kes(transaction.feeKes)}</small></div>
        <div data-label="Reference"><code>{transaction.reference}</code></div>
      </div>
      <div className="wm-mobile-pay__actions"><button type="button" onClick={onOpen}>View status <i className="bi bi-arrow-right" /></button><button type="button" onClick={onReceipt}>Receipt <i className="bi bi-file-earmark-arrow-down" /></button></div>
    </article>
  );
}

function AuditPreviewRow({ event, onClick }: { event: PayDashboardData["audit"][number]; onClick: () => void }) {
  return (
    <button type="button" className="wm-audit-row" onClick={onClick}>
      <span className={`wm-audit-row__icon wm-audit-row__icon--${event.tone}`}><i className={`bi ${event.tone === "red" ? "bi-exclamation-triangle" : event.tone === "green" ? "bi-check2" : event.tone === "gold" ? "bi-hourglass-split" : "bi-arrow-left-right"}`} /></span>
      <span className="wm-audit-row__copy"><strong>{event.action}</strong><small>{event.detail}</small></span>
      <span className="wm-audit-row__time">{formatEAT(event.at, { year: undefined })} EAT</span>
      <i className="bi bi-arrow-up-right wm-audit-row__arrow" />
    </button>
  );
}

function PayeeSkeletons() {
  return <div className="wm-payee-grid">{[0, 1, 2, 3].map((item) => <div className="wm-payee-card wm-payee-card--skeleton" key={item}><span /><span /><span /><span /></div>)}</div>;
}

function TransactionTableSkeleton() {
  return <div className="wm-table-skeleton" aria-label="Loading payments">{[0, 1, 2, 3].map((item) => <div key={item}><span /><span /><span /><span /></div>)}</div>;
}

function ScheduledSkeletons() {
  return <div className="wm-scheduled-list">{[0, 1, 2].map((item) => <div className="wm-scheduled-row wm-scheduled-row--skeleton" key={item}><span /><span /><span /></div>)}</div>;
}

function ServiceSkeletons() {
  return <div className="wm-service-grid">{[0, 1, 2, 3].map((item) => <div className="wm-service-card wm-service-card--skeleton" key={item}><span /><span /><span /><span /></div>)}</div>;
}

function TrendTooltip({ active, payload, label }: { active?: boolean; payload?: Array<{ value: number }>; label?: string }) {
  if (!active || !payload?.length) return null;
  return <div className="wm-chart-tooltip"><span>{label} · EAT</span><strong>{kes(payload[0].value)}</strong></div>;
}

function getOverlayMeta(
  overlay: PageOverlay,
  transaction?: PayTransaction,
  payee?: Payee,
  schedule?: ScheduledPayment,
  service?: WorkmoServicePayment,
  batch?: SplitPaymentBatch,
  source?: PayDashboardData["sources"][number],
) {
  if (!overlay) return { title: "Payment details", eyebrow: "F-9", description: "", type: "dialog" as const, size: "md" as const };
  switch (overlay.type) {
    case "payee-detail": return { title: payee?.name ?? "Payee details", eyebrow: "S3 · payee directory", description: "Verification state, limits and payment actions.", type: "drawer" as const, size: "md" as const };
    case "payee-remove": return { title: "Remove payee?", eyebrow: "Confirm change", description: "New payments will no longer be able to use this payee.", type: "dialog" as const, size: "sm" as const };
    case "transaction-detail": return { title: transaction?.id ?? "Payment request", eyebrow: "S4 · payment detail", description: "Follow the payment status, account reference and ledger record.", type: "drawer" as const, size: "md" as const };
    case "receipt": return { title: "Payment receipt", eyebrow: "SIMULATED · local record", description: "Print or save this receipt using your browser. It is not proof of a real transfer.", type: "dialog" as const, size: "sm" as const };
    case "schedule-detail": return { title: schedule?.payeeName ?? "Scheduled payment", eyebrow: "S5 · recurring bill", description: "Next due date, source and schedule controls.", type: "drawer" as const, size: "md" as const };
    case "schedule-pause": return { title: schedule?.status === "paused" ? "Resume schedule?" : "Pause schedule?", eyebrow: "Confirm change", description: "The next local payment will follow the updated schedule state.", type: "dialog" as const, size: "sm" as const };
    case "schedule-delete": return { title: "Remove schedule?", eyebrow: "Confirm change", description: "This recurring payment will be removed from the local preview.", type: "dialog" as const, size: "sm" as const };
    case "service-detail": return { title: service?.title ?? "WORKMO service", eyebrow: "S6 · service payment", description: "Prefilled service amount, payee and timing.", type: "dialog" as const, size: "md" as const };
    case "split-detail": return { title: batch?.id ?? "Split payment batch", eyebrow: "S7 · batch detail", description: "Payees, amounts and batch reference.", type: "drawer" as const, size: "md" as const };
    case "audit": return { title: overlay.eventId ? "Audit event" : "Payment audit trail", eyebrow: "S8 · history and exports", description: "Every action below is from the local WORKMO preview data.", type: "drawer" as const, size: "md" as const };
    case "export": return { title: "Export payment history", eyebrow: "Local CSV export", description: "Choose a range and records to include. The file is generated from local mock data.", type: "dialog" as const, size: "md" as const };
    case "help": return { title: "How payments work", eyebrow: "F-9 · guide", description: "A quick guide to payees, fees, schedules and split payments.", type: "drawer" as const, size: "md" as const };
    case "support": return { title: "Request finance support", eyebrow: "SIMULATED · support adapter", description: "Record a local support handoff without sending messages or calling a service.", type: "drawer" as const, size: "md" as const };
    case "source": return { title: source?.label ?? "Funding source", eyebrow: "Available balance", description: "Available balance is calculated after protected obligations.", type: "dialog" as const, size: "sm" as const };
    case "fee": return { title: "Fee preview", eyebrow: "Clear before you confirm", description: "Wallet payments have no platform fee in this preview.", type: "dialog" as const, size: "sm" as const };
    case "category": return { title: categoryLabels[overlay.category], eyebrow: "Payment category", description: "What this category covers and how to pay.", type: "dialog" as const, size: "sm" as const };
    case "pin": return { title: "Change wallet PIN", eyebrow: "Security check · simulated", description: "For this preview, changes are local and do not update a real wallet credential.", type: "dialog" as const, size: "sm" as const };
  }
}

interface OverlayRenderProps {
  overlay: PageOverlay;
  data?: PayDashboardData;
  selectedTransaction?: PayTransaction;
  selectedPayee?: Payee;
  selectedSchedule?: ScheduledPayment;
  selectedService?: WorkmoServicePayment;
  selectedBatch?: SplitPaymentBatch;
  selectedSource?: PayDashboardData["sources"][number];
  detailTab: "timeline" | "details" | "ledger";
  setDetailTab: (tab: "timeline" | "details" | "ledger") => void;
  openDetail: (id: string) => void;
  setOverlay: (overlay: PageOverlay) => void;
  openPayWizard: (prefill?: { category?: PayCategory; payeeId?: string; amount?: number; note?: string }) => void;
  setPayeeWizardOpen: (open: boolean) => void;
  setScheduledWizardOpen: (open: boolean) => void;
  setSplitWizardOpen: (open: boolean) => void;
  notify: (message: string, tone?: "info" | "success" | "warning" | "danger") => void;
  removePayeeMutation: { mutate: (id: string) => void; isPending: boolean };
  updateScheduledMutation: { mutate: (input: { id: string; status: ScheduledPayment["status"] }) => void; isPending: boolean };
  deleteScheduledMutation: { mutate: (id: string) => void; isPending: boolean };
  exportMutation: { mutate: (options: { includeAudit: boolean; range: "30-days" | "90-days" | "all" }) => void; isPending: boolean };
  supportTopic: string | null;
  setSupportTopic: (topic: string | null) => void;
}

function renderPageOverlay(props: OverlayRenderProps) {
  const {
    overlay,
    data,
    selectedTransaction,
    selectedPayee,
    selectedSchedule,
    selectedService,
    selectedBatch,
    selectedSource,
    detailTab,
    setDetailTab,
    openDetail,
    setOverlay,
    openPayWizard,
    setPayeeWizardOpen,
    setScheduledWizardOpen,
    setSplitWizardOpen,
    notify,
    removePayeeMutation,
    updateScheduledMutation,
    deleteScheduledMutation,
    exportMutation,
    supportTopic,
    setSupportTopic,
  } = props;
  if (!overlay) return null;

  switch (overlay.type) {
    case "payee-detail":
      return selectedPayee ? <PayeeDetails payee={selectedPayee} onPay={() => { setOverlay(null); openPayWizard({ category: selectedPayee.category, payeeId: selectedPayee.id, note: selectedPayee.note }); }} onRemove={() => setOverlay({ type: "payee-remove", payeeId: selectedPayee.id })} onSupport={() => setOverlay({ type: "support" })} /> : <div className="wm-empty-inline">Payee record is unavailable.</div>;
    case "payee-remove":
      return selectedPayee ? <RemovePayeeConfirm payee={selectedPayee} onCancel={() => setOverlay({ type: "payee-detail", payeeId: selectedPayee.id })} onConfirm={() => removePayeeMutation.mutate(selectedPayee.id)} isPending={removePayeeMutation.isPending} /> : null;
    case "transaction-detail":
      if (!selectedTransaction) return <div className="wm-empty-inline">This payment record is no longer available.</div>;
      return <TransactionDetailPanel transaction={selectedTransaction} tab={detailTab} setTab={setDetailTab} onReceipt={() => setOverlay({ type: "receipt", transactionId: selectedTransaction.id })} onFee={() => setOverlay({ type: "fee", transactionId: selectedTransaction.id, amountKes: selectedTransaction.amountKes })} onSupport={() => setOverlay({ type: "support" })} />;
    case "receipt":
      if (!selectedTransaction) return <div className="wm-empty-inline">Receipt is unavailable.</div>;
      return <ReceiptPanel transaction={selectedTransaction} notify={notify} />;
    case "schedule-detail":
      return selectedSchedule ? <ScheduleDetails schedule={selectedSchedule} onPay={() => { setOverlay(null); openPayWizard({ category: selectedSchedule.category, payeeId: selectedSchedule.payeeId, amount: selectedSchedule.amountKes, note: selectedSchedule.note }); }} onPause={() => setOverlay({ type: "schedule-pause", scheduleId: selectedSchedule.id })} onDelete={() => setOverlay({ type: "schedule-delete", scheduleId: selectedSchedule.id })} onSupport={() => setOverlay({ type: "support" })} /> : <div className="wm-empty-inline">Schedule record is unavailable.</div>;
    case "schedule-pause":
      return selectedSchedule ? <SchedulePauseConfirm schedule={selectedSchedule} onCancel={() => setOverlay({ type: "schedule-detail", scheduleId: selectedSchedule.id })} onConfirm={() => updateScheduledMutation.mutate({ id: selectedSchedule.id, status: selectedSchedule.status === "paused" ? "active" : "paused" })} isPending={updateScheduledMutation.isPending} /> : null;
    case "schedule-delete":
      return selectedSchedule ? <ScheduleDeleteConfirm schedule={selectedSchedule} onCancel={() => setOverlay({ type: "schedule-detail", scheduleId: selectedSchedule.id })} onConfirm={() => deleteScheduledMutation.mutate(selectedSchedule.id)} isPending={deleteScheduledMutation.isPending} /> : null;
    case "service-detail":
      return selectedService ? <ServiceDetails service={selectedService} onPay={() => { setOverlay(null); openPayWizard({ category: "workmo-service", payeeId: selectedService.payeeId, amount: selectedService.amountKes, note: selectedService.title }); }} onSupport={() => setOverlay({ type: "support" })} /> : <div className="wm-empty-inline">Service record is unavailable.</div>;
    case "split-detail":
      return selectedBatch ? <SplitBatchDetails batch={selectedBatch} transactions={data?.transactions ?? []} onOpenTransaction={(id) => openDetail(id)} /> : <div className="wm-empty-inline">Batch record is unavailable.</div>;
    case "audit": {
      const events = data?.audit ?? [];
      const selected = overlay.eventId ? events.find((event) => event.id === overlay.eventId) : undefined;
      return <AuditDrawer events={events} selected={selected} onTransaction={(id) => openDetail(id)} />;
    }
    case "export":
      return <ExportOptions onExport={(options) => exportMutation.mutate(options)} isPending={exportMutation.isPending} />;
    case "help":
      return <HelpDrawer onCategory={(category) => setOverlay({ type: "category", category })} onPayees={() => setPayeeWizardOpen(true)} onSchedule={() => setScheduledWizardOpen(true)} onSplit={() => setSplitWizardOpen(true)} onSupport={() => setOverlay({ type: "support" })} />;
    case "support":
      return <SupportForm onSubmit={(topic) => { notify(`SIMULATED: support note about ${topic} was not sent.`, "warning"); setSupportTopic(topic); }} sentTopic={supportTopic} onReset={() => setSupportTopic(null)} />;
    case "source":
      return selectedSource ? <SourceDetails source={selectedSource} onPay={() => { setOverlay(null); openPayWizard(); }} /> : <div className="wm-empty-inline">Account details are loading.</div>;
    case "fee": {
      const amount = overlay.amountKes ?? selectedTransaction?.amountKes ?? 1000;
      return <FeeBreakdown amountKes={amount} onPay={() => { setOverlay(null); openPayWizard(); }} />;
    }
    case "category":
      return <CategoryDetails category={overlay.category} onPay={() => { setOverlay(null); openPayWizard({ category: overlay.category }); }} onPayees={() => { setOverlay(null); setPayeeWizardOpen(true); }} />;
    case "pin":
      return <PinChangeForm notify={notify} />;
  }
}

function PayeeDetails({ payee, onPay, onRemove, onSupport }: { payee: Payee; onPay: () => void; onRemove: () => void; onSupport: () => void }) {
  return (
    <div className="wm-payee-details">
      <div className="wm-payee-details__hero"><span className="wm-payee-card__icon"><i className={`bi ${payee.kind === "paybill" ? "bi-receipt" : payee.kind === "till" ? "bi-shop" : payee.kind === "member" ? "bi-people" : payee.kind === "service" ? "bi-mortarboard" : "bi-phone"}`} /></span><div><strong>{payee.provider}</strong><span>{payee.maskedIdentifier}</span></div><span className={`wm-mini-badge ${payee.status === "active" && payee.verified ? "wm-mini-badge--success" : "wm-mini-badge--warning"}`}>{payee.status === "active" && payee.verified ? "Verified" : "Review"}</span></div>
      <div className="wm-detail-data-grid"><DetailData label="Payee type" value={payeeKindLabels[payee.kind]} /><DetailData label="Category" value={categoryLabels[payee.category]} /><DetailData label="Monthly limit" value={kes(payee.monthlyLimitKes)} /><DetailData label="Added (EAT)" value={formatEAT(payee.addedAt)} /><DetailData label="Note" value={payee.note} /><DetailData label="Verification" value={payee.verified ? "Checked in preview" : "Review not complete"} /></div>
      <div className="wm-overlay-actions"><button type="button" className="btn btn-primary wm-btn-primary" disabled={payee.status !== "active" || !payee.verified} onClick={onPay}><i className="bi bi-send me-2" />Pay this payee</button><button type="button" className="btn btn-light wm-btn-light" onClick={onSupport}>Support</button>{!payee.isDefault && payee.status !== "inactive" && <button type="button" className="btn btn-outline-danger" onClick={onRemove}><i className="bi bi-trash3 me-2" />Remove</button>}</div>
    </div>
  );
}

function RemovePayeeConfirm({ payee, onCancel, onConfirm, isPending }: { payee: Payee; onCancel: () => void; onConfirm: () => void; isPending: boolean }) {
  return (
    <div className="wm-confirm-panel"><span className="wm-confirm-panel__icon wm-confirm-panel__icon--danger"><i className="bi bi-trash3" /></span><h3>Remove {payee.name}?</h3><p>{payee.provider} · {payee.maskedIdentifier} will be excluded from new payments. Existing records stay in the ledger.</p><div className="wm-simulated-note"><i className="bi bi-info-circle" /> Removal is stored in the local preview only. The default payee cannot be removed.</div><div className="wm-overlay-actions"><button type="button" className="btn btn-light wm-btn-light" onClick={onCancel}>Keep payee</button><button type="button" className="btn btn-danger" onClick={onConfirm} disabled={isPending}>{isPending ? "Updating" : "Remove payee"}</button></div></div>
  );
}

function TransactionDetailPanel({ transaction, tab, setTab, onReceipt, onFee, onSupport }: { transaction: PayTransaction; tab: "timeline" | "details" | "ledger"; setTab: (tab: "timeline" | "details" | "ledger") => void; onReceipt: () => void; onFee: () => void; onSupport: () => void }) {
  return (
    <div className="wm-transaction-detail">
      <div className="wm-detail-amount"><span className="wm-label">Payment amount</span><strong>{kes(transaction.amountKes)}</strong><span><StatusBadge status={transaction.status} /></span></div>
      <div className="wm-detail-tabs" role="tablist" aria-label="Payment detail sections">
        {(["timeline", "details", "ledger"] as const).map((item) => <button key={item} type="button" role="tab" aria-selected={tab === item} className={tab === item ? "is-active" : ""} onClick={() => setTab(item)}>{item === "timeline" ? "Status timeline" : item === "details" ? "Payment details" : "Ledger refs"}</button>)}
      </div>
      {tab === "timeline" && <div className="wm-status-timeline">{transaction.timeline.map((event, index) => <div key={`${event.label}-${event.at}-${index}`} className={`wm-timeline-event wm-timeline-event--${event.state}`}><span className="wm-timeline-event__marker">{event.state === "complete" ? <i className="bi bi-check2" /> : event.state === "error" ? <i className="bi bi-x" /> : <span />}</span><div><strong>{event.label}</strong><p>{event.detail}</p><small>{formatEAT(event.at)} EAT</small></div></div>)}</div>}
      {tab === "details" && <div className="wm-detail-data-grid"><DetailData label="Requested at" value={`${formatEAT(transaction.createdAt)} EAT`} /><DetailData label="Payee" value={`${transaction.payeeName} · ${transaction.accountRef}`} /><DetailData label="Category" value={categoryLabels[transaction.category]} /><DetailData label="Source" value={sourceLabels[transaction.source]} /><DetailData label="Amount" value={kes(transaction.amountKes)} /><DetailData label="Fee" value={kes(transaction.feeKes)} /><DetailData label="Note" value={transaction.note} /></div>}
      {tab === "ledger" && <div className="wm-detail-data-grid"><DetailData label="WORKMO transaction" value={transaction.id} /><DetailData label="Payment reference" value={transaction.reference} mono /><DetailData label="Ledger entry" value={transaction.ledgerRef} mono /><div className="wm-simulated-note wm-detail-full"><i className="bi bi-info-circle" /> Preview references are locally generated and are not payment-provider receipts.</div></div>}
      <div className="wm-detail-action-grid"><button type="button" className="btn btn-primary wm-btn-primary" onClick={onReceipt}><i className="bi bi-file-earmark-arrow-down me-2" />Receipt</button><button type="button" className="btn btn-light wm-btn-light" onClick={onFee}><i className="bi bi-receipt me-2" />Fee breakdown</button><button type="button" className="btn btn-light wm-btn-light" onClick={onSupport}><i className="bi bi-chat-square-text me-2" />Support</button></div>
    </div>
  );
}

function DetailData({ label, value, mono = false }: { label: string; value: string; mono?: boolean }) {
  return <div className="wm-detail-data"><span>{label}</span><strong className={mono ? "wm-mono" : ""}>{value}</strong></div>;
}

function ReceiptPanel({ transaction, notify }: { transaction: PayTransaction; notify: (message: string, tone?: "info" | "success" | "warning" | "danger") => void }) {
  const copyReference = async () => {
    if (!navigator.clipboard) {
      notify(`Reference ${transaction.id} is visible for manual copying.`, "warning");
      return;
    }
    try {
      await navigator.clipboard.writeText(transaction.id);
      notify("WORKMO reference copied to clipboard.", "success");
    } catch {
      notify(`Reference ${transaction.id} is visible for manual copying.`, "warning");
    }
  };

  return (
    <div className="wm-receipt-panel">
      <div className="wm-print-receipt">
        <div className="wm-print-receipt__brand"><span className="wm-brand-mark">W</span><div><strong>WORKMO</strong><small>Financial dashboard</small></div></div>
        <div className="wm-print-receipt__flag"><i className="bi bi-info-circle" /> SIMULATED RECEIPT · NO MONEY MOVED</div>
        <div className="wm-print-receipt__amount"><span>Payment amount</span><strong>{kes(transaction.amountKes)}</strong><small>Fee {kes(transaction.feeKes)}</small></div>
        <div className="wm-print-receipt__rows"><DetailData label="Status" value={payStatusLabel(transaction.status)} /><DetailData label="Date (EAT)" value={formatEAT(transaction.createdAt)} /><DetailData label="Payee" value={`${transaction.payeeName} · ${transaction.accountRef}`} /><DetailData label="Category" value={categoryLabels[transaction.category]} /><DetailData label="WORKMO reference" value={transaction.id} mono /><DetailData label="Payment reference" value={transaction.reference} mono /><DetailData label="Ledger reference" value={transaction.ledgerRef} mono /></div>
        <p className="wm-print-receipt__foot">This is a product preview record. It is not proof of settlement from a bank, mobile-money provider or merchant.</p>
      </div>
      <div className="wm-overlay-actions"><button type="button" className="btn btn-light wm-btn-light" onClick={() => window.print()}><i className="bi bi-printer me-2" />Print / save as PDF</button><button type="button" className="btn btn-outline-primary" onClick={() => void copyReference()}>Copy reference <i className="bi bi-copy ms-1" /></button></div>
    </div>
  );
}

function ScheduleDetails({ schedule, onPay, onPause, onDelete, onSupport }: { schedule: ScheduledPayment; onPay: () => void; onPause: () => void; onDelete: () => void; onSupport: () => void }) {
  return (
    <div className="wm-schedule-details">
      <div className="wm-detail-amount"><span className="wm-label">Recurring amount</span><strong>{kes(schedule.amountKes)}</strong><span className={`wm-mini-badge ${schedule.status === "active" ? "wm-mini-badge--success" : schedule.status === "paused" ? "wm-mini-badge--warning" : "wm-mini-badge--neutral"}`}>{schedule.status}</span></div>
      <div className="wm-detail-data-grid mt-3"><DetailData label="Payee" value={schedule.payeeName} /><DetailData label="Category" value={categoryLabels[schedule.category]} /><DetailData label="Source" value={sourceLabels[schedule.source]} /><DetailData label="Frequency" value={schedule.cadence} /><DetailData label="Next due (EAT)" value={formatEAT(schedule.nextDueAt)} /><DetailData label="Last paid (EAT)" value={schedule.lastPaidAt ? formatEAT(schedule.lastPaidAt) : "Not paid yet"} /><DetailData label="Note" value={schedule.note} /></div>
      <div className="wm-simulated-note mt-3"><i className="bi bi-info-circle" /> SIMULATED · no recurring payment is created with a bank or merchant.</div>
      <div className="wm-detail-action-grid"><button type="button" className="btn btn-primary wm-btn-primary" onClick={onPay}><i className="bi bi-send me-2" />Pay now</button><button type="button" className="btn btn-light wm-btn-light" onClick={onPause}>{schedule.status === "paused" ? "Resume" : "Pause"}</button><button type="button" className="btn btn-outline-danger" onClick={onDelete}><i className="bi bi-trash3 me-2" />Remove</button><button type="button" className="btn btn-light wm-btn-light" onClick={onSupport}>Support</button></div>
    </div>
  );
}

function SchedulePauseConfirm({ schedule, onCancel, onConfirm, isPending }: { schedule: ScheduledPayment; onCancel: () => void; onConfirm: () => void; isPending: boolean }) {
  return (
    <div className="wm-confirm-panel"><span className="wm-confirm-panel__icon wm-confirm-panel__icon--warning"><i className={`bi ${schedule.status === "paused" ? "bi-play-circle" : "bi-pause-circle"}`} /></span><h3>{schedule.status === "paused" ? "Resume this schedule?" : "Pause this schedule?"}</h3><p>{schedule.payeeName} · {kes(schedule.amountKes)} · next due {shortEAT(schedule.nextDueAt)}.</p><div className="wm-simulated-note"><i className="bi bi-info-circle" /> The change is stored in the local preview only.</div><div className="wm-overlay-actions"><button type="button" className="btn btn-light wm-btn-light" onClick={onCancel}>Keep schedule</button><button type="button" className="btn btn-primary wm-btn-primary" onClick={onConfirm} disabled={isPending}>{isPending ? "Updating" : schedule.status === "paused" ? "Resume schedule" : "Pause schedule"}</button></div></div>
  );
}

function ScheduleDeleteConfirm({ schedule, onCancel, onConfirm, isPending }: { schedule: ScheduledPayment; onCancel: () => void; onConfirm: () => void; isPending: boolean }) {
  return (
    <div className="wm-confirm-panel"><span className="wm-confirm-panel__icon wm-confirm-panel__icon--danger"><i className="bi bi-trash3" /></span><h3>Remove this schedule?</h3><p>{schedule.payeeName} · {kes(schedule.amountKes)} · {schedule.cadence}.</p><div className="wm-simulated-note"><i className="bi bi-info-circle" /> Existing payment records remain in the ledger.</div><div className="wm-overlay-actions"><button type="button" className="btn btn-light wm-btn-light" onClick={onCancel}>Keep schedule</button><button type="button" className="btn btn-danger" onClick={onConfirm} disabled={isPending}>{isPending ? "Removing" : "Remove schedule"}</button></div></div>
  );
}

function ServiceDetails({ service, onPay, onSupport }: { service: WorkmoServicePayment; onPay: () => void; onSupport: () => void }) {
  return (
    <div className="wm-service-details">
      <div className="wm-service-details__hero"><span className={`wm-service-card__icon wm-tone-${service.accent}`}><i className={`bi ${service.icon}`} /></span><div><h3>{service.title}</h3><p>{service.description}</p></div></div>
      <div className="wm-detail-metrics"><div><span>Prefilled amount</span><strong>{kes(service.amountKes)}</strong></div><div><span>Payee</span><strong>{service.payeeName}</strong></div><div><span>Timing</span><strong>{service.eta}</strong></div><div><span>Status</span><strong>{service.status}</strong></div></div>
      <div className="wm-simulated-note"><i className="bi bi-info-circle" /> Paying opens the F-9 wizard with this service prefilled. No payment is made until you confirm.</div>
      <div className="wm-overlay-actions"><button type="button" className="btn btn-light wm-btn-light" onClick={onSupport}>Support</button><button type="button" className="btn btn-primary wm-btn-primary" disabled={service.status !== "ready"} onClick={onPay}><i className="bi bi-send me-2" />Pay this service</button></div>
    </div>
  );
}

function SplitBatchDetails({ batch, transactions, onOpenTransaction }: { batch: SplitPaymentBatch; transactions: PayTransaction[]; onOpenTransaction: (id: string) => void }) {
  const batchTransactions = transactions.filter((transaction) => transaction.reference.startsWith(batch.reference));
  return (
    <div className="wm-split-details">
      <div className="wm-detail-amount"><span className="wm-label">Batch total</span><strong>{kes(batch.totalKes)}</strong><span><StatusBadge status={batch.status} /></span></div>
      <div className="wm-detail-data-grid mt-3"><DetailData label="Batch reference" value={batch.reference} mono /><DetailData label="Ledger reference" value={batch.ledgerRef} mono /><DetailData label="Source" value={sourceLabels[batch.source]} /><DetailData label="Created (EAT)" value={formatEAT(batch.createdAt)} /></div>
      <div className="wm-split-details__items">
        {batch.items.map((item, index) => (
          <div className="wm-split-details__item" key={`${item.id}-${index}`}><span className="wm-split-details__index">{index + 1}</span><div><strong>{item.payeeName}</strong><small>{item.note || categoryLabels[item.category]}</small></div><span>{kes(item.amountKes)}</span>{batchTransactions[index] && <button type="button" onClick={() => onOpenTransaction(batchTransactions[index].id)}>Open <i className="bi bi-arrow-up-right" /></button>}</div>
        ))}
      </div>
      <div className="wm-simulated-note"><i className="bi bi-info-circle" /> Batch records are local only. No payment rail was contacted.</div>
    </div>
  );
}

function AuditDrawer({ events, selected, onTransaction }: { events: PayDashboardData["audit"]; selected?: PayDashboardData["audit"][number]; onTransaction: (id: string) => void }) {
  const list = selected ? [selected] : events;
  return (
    <div className="wm-audit-drawer">
      {selected && <div className="wm-audit-event-card"><span className="wm-label">{selected.id}</span><h3>{selected.action}</h3><p>{selected.detail}</p><div className="wm-detail-data-grid"><DetailData label="Actor" value={selected.actor} /><DetailData label="Time (EAT)" value={formatEAT(selected.at)} /><DetailData label="Reference" value={selected.ref} mono /></div></div>}
      <div className="wm-audit-drawer__list">{list.map((event) => <div className="wm-audit-detail-row" key={event.id}><span className={`wm-audit-row__icon wm-audit-row__icon--${event.tone}`}><i className={`bi ${event.tone === "red" ? "bi-exclamation-triangle" : event.tone === "green" ? "bi-check2" : event.tone === "gold" ? "bi-hourglass-split" : "bi-arrow-left-right"}`} /></span><div><strong>{event.action}</strong><p>{event.detail}</p><small>{event.actor} · {formatEAT(event.at)} EAT · <code>{event.ref}</code></small></div>{event.ref.startsWith("WM-TXN") && <button type="button" onClick={() => onTransaction(event.ref)}>Open payment <i className="bi bi-arrow-up-right" /></button>}</div>)}</div>
    </div>
  );
}

function SourceDetails({ source, onPay }: { source: PayDashboardData["sources"][number]; onPay: () => void }) {
  const ratio = source.balanceKes ? Math.round((source.protectedKes / source.balanceKes) * 100) : 0;
  return (
    <div className="wm-source-details"><div className="wm-source-details__balance"><span className="wm-label">{source.label}</span><strong>{kes(source.balanceKes)}</strong><small>{source.description}</small></div><div className="wm-source-progress"><span><i style={{ width: `${ratio}%` }} /></span><small>{kes(source.protectedKes)} protected · {kes(source.availableKes)} available</small></div><p>Only the available balance can be selected in the pay wizard. Fees are checked against the same amount.</p><button type="button" className="btn btn-primary wm-btn-primary w-100" onClick={onPay}>Pay from this source <i className="bi bi-arrow-right ms-2" /></button></div>
  );
}

function FeeBreakdown({ amountKes, onPay }: { amountKes: number; onPay: () => void }) {
  return (
    <div className="wm-fee-breakdown">
      <div className="wm-fee-breakdown__amount"><span>Payment amount</span><strong>{kes(amountKes)}</strong></div>
      <div className="wm-fee-line"><span>Wallet platform fee</span><strong>{kes(0)}</strong></div>
      <div className="wm-fee-line"><span>Merchant or paybill fee</span><strong>{kes(0)}</strong></div>
      <div className="wm-fee-line wm-fee-line--total"><span>Total debit</span><strong>{kes(amountKes)}</strong></div>
      <div className="wm-fee-breakdown__rule"><span>Calculation</span><strong>Wallet payments · no fee in preview</strong></div>
      <div className="wm-simulated-note"><i className="bi bi-info-circle" /> Fee is a displayed estimate in this simulated UI, not a final charge or transaction.</div>
      <button type="button" className="btn btn-primary wm-btn-primary w-100 mt-3" onClick={onPay}>Open pay wizard <i className="bi bi-arrow-right ms-2" /></button>
    </div>
  );
}

function CategoryDetails({ category, onPay, onPayees }: { category: PayCategory; onPay: () => void; onPayees: () => void }) {
  const copy: Record<PayCategory, string> = {
    bill: "Pay utilities, county bills and bank paybills with an account reference.",
    merchant: "Pay a till or merchant checkout. Keep the till number for your receipt.",
    "workmo-service": "Pay for WORKMO training, documents, transport and support services.",
    member: "Send money to a verified WORKMO member wallet.",
    "airtime-data": "Buy Safaricom or Airtel airtime and data bundles.",
  };
  return (
    <div className="wm-category-details"><span className="wm-category-details__icon"><i className={`bi ${categoryIcons[category]}`} /></span><h3>{categoryLabels[category]}</h3><p>{copy[category]}</p><div className="wm-simulated-note"><i className="bi bi-info-circle" /> Payments are simulated. No money moves to a bank, merchant or member.</div><div className="wm-overlay-actions"><button type="button" className="btn btn-light wm-btn-light" onClick={onPayees}>Add payee</button><button type="button" className="btn btn-primary wm-btn-primary" onClick={onPay}>Pay now <i className="bi bi-arrow-right ms-2" /></button></div></div>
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

function HelpDrawer({ onCategory, onPayees, onSchedule, onSplit, onSupport }: { onCategory: (category: PayCategory) => void; onPayees: () => void; onSchedule: () => void; onSplit: () => void; onSupport: () => void }) {
  const questions = [
    { title: "What can I pay for?", text: "Bills, merchants, WORKMO services, members and airtime or data.", action: "See categories", onClick: () => onCategory("bill") },
    { title: "Why is a payee in review?", text: "A first-use review protects against payments to the wrong account.", action: "Add a payee", onClick: onPayees },
    { title: "Can I automate a bill?", text: "Yes. Schedule a recurring payment and pause it any time.", action: "Schedule a bill", onClick: onSchedule },
    { title: "Can I pay several people at once?", text: "Yes. Build a split batch and confirm once with your wallet PIN.", action: "Start split payment", onClick: onSplit },
  ];
  return <div className="wm-help-drawer">{questions.map((item) => <div className="wm-help-item" key={item.title}><span className="wm-label">Payment safety</span><h3>{item.title}</h3><p>{item.text}</p><button type="button" onClick={item.onClick}>{item.action} <i className="bi bi-arrow-right" /></button></div>)}<div className="wm-help-contact"><strong>Need a human review?</strong><p>Raise a local support note with your payment reference.</p><button type="button" className="btn btn-primary wm-btn-primary w-100" onClick={onSupport}>Open support request <i className="bi bi-arrow-right ms-2" /></button></div></div>;
}

const supportSchema = z.object({ topic: z.string().min(1, "Choose a topic."), reference: z.string().max(40), note: z.string().min(10, "Add at least 10 characters.").max(300, "Use 300 characters or fewer.") });

function SupportForm({ onSubmit, sentTopic, onReset }: { onSubmit: (topic: string) => void; sentTopic: string | null; onReset: () => void }) {
  const form = useForm<z.infer<typeof supportSchema>>({ resolver: zodResolver(supportSchema), defaultValues: { topic: "Payment status", reference: "", note: "Please review my payment reference and explain the current local status." } });
  const submit = form.handleSubmit((values) => onSubmit(values.topic));
  if (sentTopic) return <div className="wm-support-simulated"><span className="wm-confirm-panel__icon"><i className="bi bi-chat-square-check" /></span><h3>Support note prepared</h3><p>Topic: {sentTopic}</p><div className="wm-simulated-note"><i className="bi bi-info-circle" /> SIMULATED · The note stayed in this browser preview. It was not sent to WhatsApp or email.</div><button type="button" className="btn btn-outline-primary w-100 mt-3" onClick={() => { form.reset({ topic: "Payment status", reference: "", note: "Please review my payment reference and explain the current local status." }); onReset(); }}>Write another note</button></div>;
  return <form className="wm-support-form" onSubmit={(event) => void submit(event)}><label className="form-label wm-form-label" htmlFor="wm-support-topic">Topic</label><select id="wm-support-topic" className="form-select" {...form.register("topic")}><option>Payment status</option><option>Payee verification</option><option>Receipt or audit record</option><option>Scheduled payment</option></select><label className="form-label wm-form-label mt-3" htmlFor="wm-support-reference">Reference (optional)</label><input id="wm-support-reference" className="form-control" {...form.register("reference")} placeholder="WM-TXN-2026-01861" /><label className="form-label wm-form-label mt-3" htmlFor="wm-support-note">Message</label><textarea id="wm-support-note" className="form-control" rows={4} {...form.register("note")} />{form.formState.errors.note && <div className="wm-form-error"><i className="bi bi-exclamation-circle" />{form.formState.errors.note.message}</div>}<div className="wm-simulated-note mt-3"><i className="bi bi-info-circle" /> No WhatsApp, SMS or email message is sent in this preview.</div><button type="submit" className="btn btn-primary wm-btn-primary w-100 mt-3">Prepare simulated support note</button></form>;
}
