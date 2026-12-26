"use client";

import Link from "@/compat/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type SortingState,
} from "@tanstack/react-table";
import { Bar, BarChart, Cell, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { CountUp } from "@/job-dashboard/components/ui/count-up";
import { useToast } from "@/job-dashboard/components/ui/toast";
import {
  AttributionModal,
  BulkActionsModal,
  ChannelStatementModal,
  ColumnSettingsModal,
  DateRangeModal,
  ExportCenterModal,
  JournalNoteModal,
  KraExportModal,
  PeriodCompareModal,
  ReconcileAllModal,
  ReconciliationImportModal,
  RecordFiltersModal,
  ResolveExceptionModal,
  SavedViewModal,
  SearchRecordsModal,
  TagManagerModal,
} from "@/job-dashboard/components/finance/finance-records-overlays";
import { TransactionDrawer } from "@/job-dashboard/components/finance/finance-overlays";
import { chipStyle, kes } from "@/job-dashboard/lib/format";
import type { FinanceRecord, JournalNote, ReconciliationChannel, ReconciliationException, RecordChannel, RecordType } from "@/job-dashboard/data/finance-records";

const columnHelper = createColumnHelper<FinanceRecord>();

function useInView(threshold = 0.2) {
  const ref = useRef<HTMLDivElement | null>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const node = ref.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setSeen(true);
          observer.disconnect();
        }
      },
      { threshold },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [threshold]);
  return { ref, seen };
}

const typeTone: Record<string, string> = {
  repayment: "--contract-local-first",
  disbursement: "--brand-primary",
  advance: "--brand-accent",
  deposit: "--brand-secondary",
  withdrawal: "--brand-purple",
  pay: "--brand-info",
  "sos-contribution": "--brand-sos",
  transfer: "--app-saved",
  commission: "--app-completed",
  refund: "--brand-warning",
};

const channelTone: Record<string, string> = {
  "M-Pesa": "--brand-secondary",
  bank: "--brand-primary",
  virtual: "--brand-info",
  internal: "--app-saved",
};

const statusTone: Record<string, string> = {
  confirmed: "--brand-secondary",
  pending: "--brand-warning",
  initiated: "--brand-info",
  failed: "--brand-danger",
};

const reconTone: Record<string, string> = {
  SYNCED: "--brand-secondary",
  DRIFT: "--brand-warning",
  STALE: "--brand-info",
};

type ColumnKey = "date" | "type" | "ref" | "counterparty" | "amount" | "channel" | "status" | "balance" | "source" | "recon";

export function FinanceRecordsPage({
  records: initialRecords,
  monthlyFlow,
  byTypeTotals,
  channelStats,
  reconciliationChannels,
  exceptions: initialExceptions,
  notes: initialNotes,
  tags,
  walletBalanceKes,
  source,
}: {
  records: FinanceRecord[];
  monthlyFlow: { month: string; inKes: number; outKes: number; netKes: number }[];
  byTypeTotals: { type: string; count: number; netKes: number }[];
  channelStats: { channel: string; count: number; volumeKes: number; synced: number; total: number; state: string }[];
  reconciliationChannels: ReconciliationChannel[];
  exceptions: ReconciliationException[];
  notes: JournalNote[];
  tags: string[];
  walletBalanceKes: number;
  source: "database" | "mock";
}) {
  const toast = useToast();
  const [records, setRecords] = useState<FinanceRecord[]>(initialRecords);
  const [exceptions, setExceptions] = useState<ReconciliationException[]>(initialExceptions);
  const [notes, setNotes] = useState<JournalNote[]>(initialNotes);
  const [tagList, setTagList] = useState<string[]>(tags);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [sorting, setSorting] = useState<SortingState>([{ id: "date", desc: true }]);

  const [typeFilters, setTypeFilters] = useState<RecordType[]>([]);
  const [statusFilters, setStatusFilters] = useState<string[]>([]);
  const [channelFilters, setChannelFilters] = useState<RecordChannel[]>([]);
  const [dateRange, setDateRange] = useState("All time");
  const [query, setQuery] = useState("");
  const [visibleColumns, setVisibleColumns] = useState<ColumnKey[]>(["date", "type", "ref", "counterparty", "amount", "channel", "status", "balance", "source", "recon"]);

  const [filtersOpen, setFiltersOpen] = useState(false);
  const [rangeOpen, setRangeOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [kraOpen, setKraOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [resolveTarget, setResolveTarget] = useState<ReconciliationException | null>(null);
  const [noteTarget, setNoteTarget] = useState<{ txRef: string; existing: JournalNote | null } | null>(null);
  const [tagsOpen, setTagsOpen] = useState(false);
  const [viewOpen, setViewOpen] = useState(false);
  const [columnsOpen, setColumnsOpen] = useState(false);
  const [channelTarget, setChannelTarget] = useState<{ channel: ReconciliationChannel; stats: { count: number; volumeKes: number; synced: number; total: number } } | null>(null);
  const [attributionTarget, setAttributionTarget] = useState<FinanceRecord | null>(null);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [compareOpen, setCompareOpen] = useState(false);
  const [reconcileAllOpen, setReconcileAllOpen] = useState(false);
  const [txDrawer, setTxDrawer] = useState<FinanceRecord | null>(null);

  const cashflow = useInView();
  const monthlyNet = useInView();
  const typeDonut = useInView();
  const channelHeat = useInView();

  const openExceptions = exceptions.filter((item) => item.status === "open");

  const filtered = useMemo(() => {
    const value = query.trim().toLowerCase();
    return records.filter((record) => {
      if (typeFilters.length > 0 && !typeFilters.includes(record.type)) return false;
      if (statusFilters.length > 0 && !statusFilters.includes(record.status)) return false;
      if (channelFilters.length > 0 && !channelFilters.includes(record.channel)) return false;
      if (value) {
        const haystack = `${record.ref} ${record.counterparty} ${record.sourceLabel} ${record.attributionRef}`.toLowerCase();
        if (!haystack.includes(value)) return false;
      }
      if (dateRange === "This month" && record.dateKey !== "2025-02") return false;
      if (dateRange === "This year" && !record.dateKey.startsWith("2025")) return false;
      if (dateRange === "Last 30 days" && !(record.dateKey === "2025-02" || record.dateKey === "2025-01")) return false;
      return true;
    });
  }, [records, typeFilters, statusFilters, channelFilters, query, dateRange]);

  const totalIn = filtered.filter((record) => record.amountKes > 0).reduce((sum, record) => sum + record.amountKes, 0);
  const totalOut = filtered.filter((record) => record.amountKes < 0).reduce((sum, record) => sum + Math.abs(record.amountKes), 0);
  const thisMonthCount = records.filter((record) => record.dateKey === "2025-02").length;
  const byChannelHeat = useMemo(() => {
    const rows: { channel: string; values: Record<string, number> }[] = [
      { channel: "M-Pesa", values: {} },
      { channel: "bank", values: {} },
      { channel: "virtual", values: {} },
      { channel: "internal", values: {} },
    ];
    records.forEach((record) => {
      const row = rows.find((item) => item.channel === record.channel);
      if (row) row.values[record.type] = (row.values[record.type] ?? 0) + Math.abs(record.amountKes);
    });
    return rows;
  }, [records]);

  const toggleSelect = (id: string) => setSelectedIds((current) => (current.includes(id) ? current.filter((item) => item !== id) : [...current, id]));
  const toggleAll = () => setSelectedIds((current) => (current.length === filtered.length ? [] : filtered.map((record) => record.id)));

  const columns = useMemo(() => {
    const visible = (key: ColumnKey) => visibleColumns.includes(key);
    const cols = [];
    cols.push(
      columnHelper.display({
        id: "select",
        enableSorting: false,
        header: () => (
          <input type="checkbox" aria-label="Select all rows" checked={selectedIds.length > 0 && selectedIds.length === filtered.length} onChange={toggleAll} />
        ),
        cell: ({ row }) => <input type="checkbox" aria-label={`Select ${row.original.ref}`} checked={selectedIds.includes(row.original.id)} onChange={() => toggleSelect(row.original.id)} />,
        size: 36,
      }),
    );
    if (visible("date"))
      cols.push(
        columnHelper.accessor((row) => row.at, {
          id: "date",
          header: "Date (EAT)",
          cell: (info) => <span className="wm-num" style={{ fontSize: "0.75rem" }}>{info.getValue()}</span>,
          size: 140,
        }),
      );
    if (visible("type"))
      cols.push(
        columnHelper.accessor("type", {
          id: "type",
          header: "Type",
          cell: (info) => (
            <span className="wm-chip" style={chipStyle(typeTone[info.getValue()])}>
              {info.getValue().replace("-", " ")}
            </span>
          ),
          size: 130,
        }),
      );
    if (visible("ref"))
      cols.push(
        columnHelper.accessor("ref", {
          id: "ref",
          header: "Reference",
          cell: (info) => <span className="wm-num" style={{ fontSize: "0.75rem", fontWeight: 600 }}>{info.getValue()}</span>,
          size: 170,
        }),
      );
    if (visible("counterparty"))
      cols.push(
        columnHelper.accessor("counterparty", {
          id: "counterparty",
          header: "Counterparty",
          cell: (info) => <span style={{ fontSize: "0.8125rem" }}>{info.getValue()}</span>,
          size: 200,
        }),
      );
    if (visible("amount"))
      cols.push(
        columnHelper.accessor("amountKes", {
          id: "amount",
          header: "Amount",
          cell: (info) => (
            <span className="wm-num" style={{ fontWeight: 700, color: info.getValue() > 0 ? "var(--brand-secondary)" : "var(--text-primary)" }}>
              {info.getValue() > 0 ? "+" : ""}
              {kes(info.getValue())}
            </span>
          ),
          size: 130,
        }),
      );
    if (visible("channel"))
      cols.push(
        columnHelper.accessor("channel", {
          id: "channel",
          header: "Channel",
          cell: (info) => (
            <span className="wm-chip" style={chipStyle(channelTone[info.getValue()])}>
              {info.getValue()}
            </span>
          ),
          size: 100,
        }),
      );
    if (visible("status"))
      cols.push(
        columnHelper.accessor("status", {
          id: "status",
          header: "Status",
          cell: (info) => (
            <span className="wm-chip wm-chip--dot" style={chipStyle(statusTone[info.getValue()])}>
              {info.getValue()}
            </span>
          ),
          size: 110,
        }),
      );
    if (visible("balance"))
      cols.push(
        columnHelper.accessor("balanceAfterKes", {
          id: "balance",
          header: "Balance after",
          cell: (info) => <span className="wm-num">{kes(info.getValue())}</span>,
          size: 130,
        }),
      );
    if (visible("source"))
      cols.push(
        columnHelper.accessor("sourceHref", {
          id: "source",
          header: "Source",
          cell: ({ row }) => (
            <Link href={row.original.sourceHref} className="wm-btn wm-btn--ghost wm-btn--sm px-1" onClick={(event) => event.stopPropagation()}>
              {row.original.sourceLabel}
              <i className="bi bi-arrow-up-right" aria-hidden="true" />
            </Link>
          ),
          size: 180,
        }),
      );
    if (visible("recon"))
      cols.push(
        columnHelper.accessor("reconciled", {
          id: "recon",
          header: "Reconciled",
          cell: (info) => (
            <span className="wm-chip wm-chip--dot" style={chipStyle(reconTone[info.getValue()])}>
              {info.getValue()}
            </span>
          ),
          size: 110,
        }),
      );
    cols.push(
      columnHelper.display({
        id: "actions",
        enableSorting: false,
        header: "Actions",
        cell: ({ row }) => (
          <div className="d-flex flex-wrap gap-1 justify-content-end">
            <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={(event) => { event.stopPropagation(); setTxDrawer(row.original); }}>
              View
            </button>
            <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={(event) => { event.stopPropagation(); setNoteTarget({ txRef: row.original.ref, existing: notes.find((note) => note.txRef === row.original.ref) ?? null }); }}>
              Note
            </button>
          </div>
        ),
        size: 150,
      }),
    );
    return cols;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visibleColumns, selectedIds, filtered.length, notes]);

  const table = useReactTable({
    data: filtered,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: 10 } },
  });

  const columnOptions: { key: ColumnKey; label: string }[] = [
    { key: "date", label: "Date (EAT)" },
    { key: "type", label: "Type" },
    { key: "ref", label: "Reference" },
    { key: "counterparty", label: "Counterparty" },
    { key: "amount", label: "Amount" },
    { key: "channel", label: "Channel" },
    { key: "status", label: "Status" },
    { key: "balance", label: "Balance after" },
    { key: "source", label: "Source" },
    { key: "recon", label: "Reconciled" },
  ];

  const toggleColumn = (key: ColumnKey) =>
    setVisibleColumns((current) => (current.includes(key) ? current.filter((item) => item !== key) : [...current, key]));

  const activeFilters = [`${typeFilters.length} type`, `${statusFilters.length} status`, `${channelFilters.length} channel`].join(" · ");

  return (
    <div className="page-fin-transactions">
      {/* S1 — KPI ROW ------------------------------------------------- */}
      <section className="wm-section wm-reveal" aria-labelledby="f2-kpis">
        <div className="wm-section-head">
          <div>
            <h2 className="wm-section-title" id="f2-kpis">
              <i className="bi bi-receipt" aria-hidden="true" style={{ color: "var(--brand-primary)" }} />
              System of record
            </h2>
            <p className="wm-section-sub">
              Every transaction across wallet, loans, advances, SOS fund and payroll — attributed and exportable · {source === "database" ? "ledger-synced" : "session snapshot"}.
            </p>
          </div>
          <div className="d-flex flex-wrap gap-2">
            <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setSearchOpen(true)}>
              <i className="bi bi-search" aria-hidden="true" />
              Search
            </button>
            <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setExportOpen(true)}>
              <i className="bi bi-download" aria-hidden="true" />
              Export
            </button>
            <Link href="/finance/statements" className="wm-btn wm-btn--ghost wm-btn--sm">
              Statements
              <i className="bi bi-arrow-right" aria-hidden="true" />
            </Link>
          </div>
        </div>
        <div className="wm-kpi-row">
          {[
            { label: "Total in", value: totalIn, tone: "--brand-secondary", note: "All-time credits" },
            { label: "Total out", value: totalOut, tone: "--brand-primary", note: "All-time debits" },
            { label: "Net", value: totalIn - totalOut, tone: totalIn - totalOut >= 0 ? "--brand-secondary" : "--brand-danger", note: "Credits minus debits" },
            { label: "This month", value: thisMonthCount, tone: "--brand-accent", note: "February 2025 count" },
            { label: "Pending reconciliation", value: openExceptions.length, tone: openExceptions.length ? "--brand-warning" : "--brand-secondary", note: "Exceptions awaiting review" },
            { label: "Wallet balance", value: walletBalanceKes, tone: "--brand-info", note: "Live wallet snapshot" },
          ].map((kpi) => (
            <div className="wm-kpi" key={kpi.label}>
              <div className="wm-kpi-label">{kpi.label}</div>
              <div className="wm-kpi-value" style={{ color: `var(${kpi.tone})` }}>
                <CountUp value={kpi.value} prefix={kpi.label === "This month" || kpi.label === "Pending reconciliation" ? "" : "KES "} suffix={kpi.label === "This month" ? " tx" : ""} />
              </div>
              <div className="wm-kpi-note">{kpi.note}</div>
            </div>
          ))}
        </div>
      </section>

      {/* S2 — UNIFIED TRANSACTIONS TABLE ------------------------------ */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="f2-table">
        <div className="wm-section-head">
          <div>
            <h2 className="wm-section-title" id="f2-table">
              <i className="bi bi-table" aria-hidden="true" style={{ color: "var(--brand-primary)" }} />
              Unified transactions
            </h2>
            <p className="wm-section-sub">{filtered.length} of {records.length} records · click a row to open the full lifecycle drawer.</p>
          </div>
          <div className="d-flex flex-wrap gap-2">
            <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setFiltersOpen(true)}>
              <i className="bi bi-funnel" aria-hidden="true" />
              Filters
            </button>
            <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setRangeOpen(true)}>
              <i className="bi bi-calendar3" aria-hidden="true" />
              {dateRange}
            </button>
            <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setColumnsOpen(true)}>
              <i className="bi bi-layout-split" aria-hidden="true" />
              Columns
            </button>
            <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => setViewOpen(true)}>
              <i className="bi bi-bookmark" aria-hidden="true" />
              Save view
            </button>
          </div>
        </div>

        <div className="d-flex flex-wrap align-items-center gap-2 mb-3">
          <span className="wm-chip wm-chip--neutral">{activeFilters}</span>
          <span className="wm-chip wm-chip--neutral">{dateRange}</span>
          {query ? (
            <button type="button" className="wm-chip" style={chipStyle("--brand-primary")} onClick={() => setQuery("")}>
              “{query}”
              <i className="bi bi-x" aria-hidden="true" />
            </button>
          ) : null}
          <span className="wm-chip" style={chipStyle("--brand-accent")}>{selectedIds.length} selected</span>
          {selectedIds.length > 0 ? (
            <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setBulkOpen(true)}>
              <i className="bi bi-check2-square" aria-hidden="true" />
              Bulk actions
            </button>
          ) : null}
          <button
            type="button"
            className="wm-btn wm-btn--ghost wm-btn--sm ms-auto"
            onClick={() => {
              setTypeFilters([]);
              setStatusFilters([]);
              setChannelFilters([]);
              setDateRange("All time");
              setQuery("");
              toast.push("All filters cleared.", "info");
            }}
          >
            Reset
          </button>
        </div>

        <div className="wm-records-table-wrap">
          <table className="wm-table wm-records-table">
            <caption className="visually-hidden">Unified finance transactions with filters, sorting and row actions</caption>
            <thead>
              {table.getHeaderGroups().map((headerGroup) => (
                <tr key={headerGroup.id}>
                  {headerGroup.headers.map((header) => (
                    <th key={header.id} scope="col" style={{ width: header.getSize() }}>
                      {header.isPlaceholder ? null : header.column.getCanSort() ? (
                        <button type="button" className="wm-sort-btn" onClick={header.column.getToggleSortingHandler()}>
                          {flexRender(header.column.columnDef.header, header.getContext())}
                          <i className={`bi ${header.column.getIsSorted() === "asc" ? "bi-sort-down" : header.column.getIsSorted() === "desc" ? "bi-sort-up" : "bi-arrow-down-up"}`} aria-hidden="true" />
                        </button>
                      ) : (
                        flexRender(header.column.columnDef.header, header.getContext())
                      )}
                    </th>
                  ))}
                </tr>
              ))}
            </thead>
            <tbody>
              {table.getRowModel().rows.map((row) => (
                <tr
                  key={row.id}
                  className={`wm-records-row${selectedIds.includes(row.original.id) ? " wm-records-row--selected" : ""}`}
                  onClick={() => setTxDrawer(row.original)}
                >
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} data-label={typeof cell.column.columnDef.header === "string" ? cell.column.columnDef.header : ""}>
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))}
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={columns.length} data-label="">
                    <div className="text-center py-4">
                      <p className="mb-2">No transaction matches these filters.</p>
                      <button
                        type="button"
                        className="wm-btn wm-btn--primary wm-btn--sm"
                        onClick={() => {
                          setTypeFilters([]);
                          setStatusFilters([]);
                          setChannelFilters([]);
                          setQuery("");
                          setDateRange("All time");
                        }}
                      >
                        Clear filters
                      </button>
                    </div>
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>

        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mt-3">
          <span className="wm-muted" style={{ fontSize: "0.75rem" }}>
            Rows {table.getState().pagination.pageIndex * table.getState().pagination.pageSize + 1}–
            {Math.min(filtered.length, (table.getState().pagination.pageIndex + 1) * table.getState().pagination.pageSize)} of {filtered.length}
          </span>
          <div className="d-flex flex-wrap align-items-center gap-2">
            <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" disabled={!table.getCanPreviousPage()} onClick={() => table.previousPage()}>
              <i className="bi bi-chevron-left" aria-hidden="true" />
              Prev
            </button>
            <span className="wm-num" style={{ fontSize: "0.8125rem" }}>
              {table.getState().pagination.pageIndex + 1} / {Math.max(1, table.getPageCount())}
            </span>
            <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" disabled={!table.getCanNextPage()} onClick={() => table.nextPage()}>
              Next
              <i className="bi bi-chevron-right" aria-hidden="true" />
            </button>
            <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => setCompareOpen(true)}>
              <i className="bi bi-graph-up" aria-hidden="true" />
              Compare periods
            </button>
          </div>
        </div>
      </section>

      {/* S3 — ANALYTICS CHARTS ---------------------------------------- */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="f2-charts">
        <div className="wm-section-head">
          <div>
            <h2 className="wm-section-title" id="f2-charts">
              <i className="bi bi-bar-chart-line" aria-hidden="true" style={{ color: "var(--brand-primary)" }} />
              Analytics
            </h2>
            <p className="wm-section-sub">Cashflow curve, monthly net, by-type split and channel heat — all from the same records.</p>
          </div>
          <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setExportOpen(true)}>
            <i className="bi bi-download" aria-hidden="true" />
            Export charts data
          </button>
        </div>

        <div className="wm-chart-grid">
          <div className="wm-card p-3">
            <div className="wm-label mb-1">Cashflow curve · credits vs debits</div>
            <div ref={cashflow.ref} className={`wm-os-draw ${cashflow.seen ? "wm-os-draw--in" : ""}`} style={{ width: "100%", height: 200 }}>
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={monthlyFlow} margin={{ top: 8, right: 8, bottom: 0, left: -18 }}>
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: "var(--text-tertiary)" }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: "var(--text-tertiary)" }} axisLine={false} tickLine={false} />
                  <Tooltip formatter={(value: number, name: string) => [kes(value), name === "inKes" ? "In" : name === "outKes" ? "Out" : "Net"]} contentStyle={{ fontSize: "0.75rem", borderRadius: 10, border: "1px solid var(--border-subtle)" }} />
                  <Line type="monotone" dataKey="inKes" stroke="var(--brand-secondary)" strokeWidth={2.5} dot={{ r: 3 }} />
                  <Line type="monotone" dataKey="outKes" stroke="var(--brand-primary)" strokeWidth={2.5} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="wm-card p-3">
            <div className="wm-label mb-1">Monthly net (KES)</div>
            <div ref={monthlyNet.ref} className={`wm-os-draw ${monthlyNet.seen ? "wm-os-draw--in" : ""}`} style={{ width: "100%", height: 200 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyFlow} margin={{ top: 8, right: 8, bottom: 0, left: -18 }}>
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: "var(--text-tertiary)" }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fontSize: 11, fill: "var(--text-tertiary)" }} axisLine={false} tickLine={false} />
                  <Tooltip formatter={(value: number) => [kes(value), "Net"]} contentStyle={{ fontSize: "0.75rem", borderRadius: 10, border: "1px solid var(--border-subtle)" }} />
                  <Bar dataKey="netKes" radius={[5, 5, 0, 0]} maxBarSize={22}>
                    {monthlyFlow.map((row) => (
                      <Cell key={row.month} fill={row.netKes >= 0 ? "var(--brand-secondary)" : "var(--brand-danger)"} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="wm-card p-3">
            <div className="wm-label mb-1">By type · net contribution</div>
            <div ref={typeDonut.ref} className={`wm-os-draw ${typeDonut.seen ? "wm-os-draw--in" : ""}`} style={{ width: "100%", height: 200 }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={byTypeTotals} dataKey="netKes" nameKey="type" innerRadius={46} outerRadius={74} paddingAngle={2}>
                    {byTypeTotals.map((row) => (
                      <Cell key={row.type} fill={`var(${typeTone[row.type] ?? "--brand-primary"})`} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value: number, name: string) => [kes(value), name]} contentStyle={{ fontSize: "0.75rem", borderRadius: 10, border: "1px solid var(--border-subtle)" }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="d-flex flex-wrap gap-1 mt-1">
              {byTypeTotals.slice(0, 6).map((row) => (
                <span key={row.type} className="wm-chip" style={chipStyle(typeTone[row.type] ?? "--brand-primary")}>
                  {row.type.replace("-", " ")}
                </span>
              ))}
            </div>
          </div>

          <div className="wm-card p-3">
            <div className="wm-label mb-1">Channel heat · volume by type</div>
            <div ref={channelHeat.ref} className={`wm-os-draw ${channelHeat.seen ? "wm-os-draw--in" : ""}`}>
              <div className="wm-heat-grid">
                <div className="wm-heat-cell wm-heat-cell--head">Channel</div>
                {byTypeTotals.slice(0, 5).map((row) => (
                  <div key={row.type} className="wm-heat-cell wm-heat-cell--head" title={row.type.replace("-", " ")}>
                    {row.type.replace("-", " ").slice(0, 6)}
                  </div>
                ))}
                {byChannelHeat.map((row) => (
                  <div key={row.channel} className="wm-heat-cell wm-heat-cell--row">
                    {row.channel}
                  </div>
                ))}
                {byChannelHeat.map((row) =>
                  byTypeTotals.slice(0, 5).map((typeRow) => {
                    const value = row.values[typeRow.type] ?? 0;
                    const pct = Math.min(100, Math.round((value / 88000) * 100));
                    return (
                      <div
                        key={`${row.channel}-${typeRow.type}`}
                        className="wm-heat-cell"
                        title={`${row.channel} · ${typeRow.type.replace("-", " ")} · ${kes(value)}`}
                        style={{ background: value ? `color-mix(in srgb, var(--brand-primary) ${Math.max(12, pct)}%, var(--surface-1))` : "var(--surface-1)", color: pct > 45 ? "var(--text-on-primary)" : "var(--text-secondary)" }}
                      >
                        {value ? kes(value) : "—"}
                      </div>
                    );
                  }),
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* S4 — TRANSACTION DETAIL (drawer) + S5 ATTRIBUTION ------------- */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="f2-attribution">
        <div className="wm-section-head">
          <div>
            <h2 className="wm-section-title" id="f2-attribution">
              <i className="bi bi-diagram-3" aria-hidden="true" style={{ color: "var(--brand-primary)" }} />
              Attribution
            </h2>
            <p className="wm-section-sub">Every credit and debit traces to the loan, advance, application or SOS incident that caused it.</p>
          </div>
          <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setAttributionTarget(records[0] ?? null)}>
            Attribution detail
          </button>
        </div>
        <div className="row g-2">
          {[
            { kind: "loan", label: "Loans & repayments", href: "/finance/repayment", icon: "bi-calendar3", tone: "--contract-local-first" },
            { kind: "advance", label: "Advances", href: "/finance/advances", icon: "bi-cash-stack", tone: "--brand-accent" },
            { kind: "application", label: "Applications", href: "/app/status", icon: "bi-clipboard-check", tone: "--brand-primary" },
            { kind: "sos", label: "SOS fund & claims", href: "/finance/sos-fund", icon: "bi-heart-pulse", tone: "--brand-sos" },
            { kind: "wallet", label: "Wallet activity", href: "/finance/wallet", icon: "bi-wallet2", tone: "--brand-info" },
            { kind: "commission", label: "Commissions", href: "/recruiter/wallet", icon: "bi-people", tone: "--app-completed" },
          ].map((group) => {
            const items = records.filter((record) => record.attributionKind === group.kind);
            const net = items.reduce((sum, record) => sum + record.amountKes, 0);
            return (
              <div className="col-12 col-md-6 col-xl-4" key={group.kind}>
                <div className="wm-card p-3 h-100">
                  <div className="d-flex align-items-center gap-2">
                    <i className={`bi ${group.icon}`} aria-hidden="true" style={{ color: `var(${group.tone})` }} />
                    <span style={{ fontWeight: 600, fontSize: "0.8125rem" }}>{group.label}</span>
                    <span className="wm-chip wm-chip--neutral ms-auto">{items.length} tx</span>
                  </div>
                  <div className="wm-num mt-2" style={{ fontWeight: 700, color: net >= 0 ? "var(--brand-secondary)" : "var(--text-primary)" }}>
                    {net >= 0 ? "+" : ""}
                    {kes(net)}
                  </div>
                  <div className="d-flex flex-wrap gap-1 mt-2">
                    {items.slice(0, 3).map((item) => (
                      <button key={item.id} type="button" className="wm-btn wm-btn--ghost wm-btn--sm px-1" onClick={() => setAttributionTarget(item)}>
                        {item.ref}
                      </button>
                    ))}
                  </div>
                  <Link href={group.href} className="wm-btn wm-btn--outline wm-btn--sm mt-2">
                    Open source page
                    <i className="bi bi-arrow-right" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* S6 — RECONCILIATION ------------------------------------------ */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="f2-recon">
        <div className="wm-section-head">
          <div>
            <h2 className="wm-section-title" id="f2-recon">
              <i className="bi bi-arrow-repeat" aria-hidden="true" style={{ color: "var(--brand-warning)" }} />
              Reconciliation
            </h2>
            <p className="wm-section-sub">Internal ledger against M-Pesa, bank, virtual and internal statements — SYNCED, DRIFT or STALE.</p>
          </div>
          <div className="d-flex flex-wrap gap-2">
            <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setImportOpen(true)}>
              <i className="bi bi-upload" aria-hidden="true" />
              Import statement
            </button>
            <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => setReconcileAllOpen(true)} disabled={openExceptions.length === 0}>
              Resolve all
            </button>
          </div>
        </div>

        <div className="row g-2 mb-3">
          {reconciliationChannels.map((channel) => {
            const stats = channelStats.find((item) => item.channel === channel.kind);
            return (
              <div className="col-12 col-md-6 col-xl-4" key={channel.id}>
                <button type="button" className="wm-card p-3 h-100 w-100 text-start wm-hover-lift" onClick={() => setChannelTarget({ channel, stats: stats ?? { count: 0, volumeKes: 0, synced: 0, total: 0 } })}>
                  <div className="d-flex align-items-center gap-2">
                    <span className="wm-chip wm-chip--dot" style={chipStyle(reconTone[channel.state])}>{channel.state}</span>
                    <span style={{ fontWeight: 600, fontSize: "0.8125rem" }}>{channel.name}</span>
                  </div>
                  <div className="d-flex flex-wrap gap-1 mt-2">
                    <span className="wm-chip wm-chip--neutral">Diff {kes(channel.differenceKes)}</span>
                    <span className="wm-chip wm-chip--neutral">{stats ? `${stats.synced}/${stats.total} lines` : "—"}</span>
                  </div>
                  <div className="wm-num wm-muted mt-2" style={{ fontSize: "0.6875rem" }}>Last import {channel.lastImport}</div>
                </button>
              </div>
            );
          })}
        </div>

        <div className="wm-label mb-1">Exceptions · {openExceptions.length} open</div>
        <div className="table-responsive">
          <table className="wm-table align-middle">
            <caption className="visually-hidden">Reconciliation exceptions with resolve actions</caption>
            <thead>
              <tr>
                <th scope="col">Transaction</th>
                <th scope="col">Issue</th>
                <th scope="col">Amount</th>
                <th scope="col">Detected (EAT)</th>
                <th scope="col">Status</th>
                <th scope="col">Actions</th>
              </tr>
            </thead>
            <tbody>
              {exceptions.map((item) => (
                <tr key={item.id}>
                  <td data-label="Transaction" className="wm-num" style={{ fontSize: "0.75rem", fontWeight: 600 }}>{item.txRef}</td>
                  <td data-label="Issue" style={{ fontSize: "0.8125rem" }}>{item.description}</td>
                  <td data-label="Amount" className="wm-num" style={{ fontWeight: 600 }}>{item.amountKes ? kes(item.amountKes) : "—"}</td>
                  <td data-label="Detected (EAT)" className="wm-num" style={{ fontSize: "0.75rem" }}>{item.detected}</td>
                  <td data-label="Status">
                    <span className="wm-chip wm-chip--dot" style={chipStyle(item.status === "resolved" ? "--brand-secondary" : "--brand-warning")}>{item.status}</span>
                  </td>
                  <td data-label="Actions">
                    <div className="d-flex flex-wrap gap-1 justify-content-end">
                      {item.status === "open" ? (
                        <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setResolveTarget(item)}>Resolve</button>
                      ) : (
                        <span className="wm-muted" style={{ fontSize: "0.75rem" }}>{item.resolution}</span>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* S7 — EXPORT CENTER ------------------------------------------- */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="f2-export">
        <div className="wm-section-head">
          <div>
            <h2 className="wm-section-title" id="f2-export">
              <i className="bi bi-file-earmark-arrow-down" aria-hidden="true" style={{ color: "var(--brand-primary)" }} />
              Export center
            </h2>
            <p className="wm-section-sub">CSV, XLSX or PDF of the records — plus a KRA-ready tax export per financial year.</p>
          </div>
        </div>
        <div className="row g-3">
          {[
            { title: "Records export", detail: "CSV, XLSX or PDF of transactions, ledger entries and attribution.", icon: "bi-filetype-csv", action: "Open export center", onClick: () => setExportOpen(true) },
            { title: "KRA tax export", detail: "Interest, fees and realised income per financial year, in a KRA-friendly layout.", icon: "bi-journal-text", action: "Generate tax export", onClick: () => setKraOpen(true) },
            { title: "Period comparison", detail: "Compare any two months of cashflow side by side.", icon: "bi-graph-up", action: "Compare periods", onClick: () => setCompareOpen(true) },
          ].map((card) => (
            <div className="col-12 col-md-4" key={card.title}>
              <div className="wm-card p-3 h-100">
                <i className={`bi ${card.icon}`} aria-hidden="true" style={{ color: "var(--brand-primary)", fontSize: "1.25rem" }} />
                <div style={{ fontWeight: 600, marginTop: 6 }}>{card.title}</div>
                <p className="mb-2 wm-muted" style={{ fontSize: "0.75rem" }}>{card.detail}</p>
                <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={card.onClick}>{card.action}</button>
              </div>
            </div>
          ))}
        </div>
        <p className="mb-0 mt-2 wm-muted" style={{ fontSize: "0.6875rem" }}>
          <span className="wm-sim-badge me-1">SIMULATED</span> Export files are not created in this build — the reference and row count are returned instead.
        </p>
      </section>

      {/* S8 — JOURNAL NOTES ------------------------------------------- */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="f2-journal">
        <div className="wm-section-head">
          <div>
            <h2 className="wm-section-title" id="f2-journal">
              <i className="bi bi-journal-check" aria-hidden="true" style={{ color: "var(--brand-secondary)" }} />
              Journal notes
            </h2>
            <p className="wm-section-sub">Your per-transaction notes and tags — the why behind the numbers.</p>
          </div>
          <div className="d-flex flex-wrap gap-2">
            <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setTagsOpen(true)}>
              <i className="bi bi-tags" aria-hidden="true" />
              Manage tags
            </button>
            <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => setNoteTarget({ txRef: records[0]?.ref ?? "WM-TXN-2025-1204", existing: null })}>
              <i className="bi bi-journal-plus" aria-hidden="true" />
              Add note
            </button>
          </div>
        </div>
        <div className="wm-label mb-1">{notes.length} notes · {tagList.length} tags available</div>
        <div className="row g-2">
          {notes.map((note) => (
            <div className="col-12 col-md-6 col-xl-4" key={note.id}>
              <div className="wm-card p-3 h-100">
                <div className="d-flex flex-wrap align-items-center gap-1">
                  <span className="wm-num" style={{ fontWeight: 600, fontSize: "0.6875rem" }}>{note.txRef}</span>
                  <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm ms-auto px-1" onClick={() => setNoteTarget({ txRef: note.txRef, existing: note })}>
                    Edit
                  </button>
                </div>
                <p className="mb-2" style={{ fontSize: "0.8125rem" }}>{note.body}</p>
                <div className="d-flex flex-wrap gap-1">
                  {note.tags.map((tag) => (
                    <span key={tag} className="wm-chip wm-chip--neutral">#{tag}</span>
                  ))}
                </div>
                <div className="d-flex flex-wrap gap-1 mt-2">
                  <button
                    type="button"
                    className="wm-btn wm-btn--ghost wm-btn--sm px-1"
                    onClick={async () => {
                      setNotes((current) => current.filter((item) => item.id !== note.id));
                      try {
                        await fetch(`/api/finance/journal?id=${note.id}`, { method: "DELETE" });
                      } catch {
                        // Session state already reflects the deletion.
                      }
                      toast.push("Journal note deleted.", "info");
                    }}
                  >
                    <i className="bi bi-trash3" aria-hidden="true" />
                    Delete
                  </button>
                  <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm px-1" onClick={() => setAttributionTarget(records.find((record) => record.ref === note.txRef) ?? null)}>
                    <i className="bi bi-link-45deg" aria-hidden="true" />
                    Transaction
                  </button>
                </div>
              </div>
            </div>
          ))}
          {notes.length === 0 ? (
            <div className="col-12">
              <div className="p-4 text-center" style={{ border: "1px dashed var(--border-strong)", borderRadius: 12 }}>
                <p className="mb-2">No journal notes yet.</p>
                <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => setNoteTarget({ txRef: records[0]?.ref ?? "WM-TXN-2025-1204", existing: null })}>
                  Add your first note
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </section>

      {/* ————— overlays ————— */}
      <TransactionDrawer open={Boolean(txDrawer)} onClose={() => setTxDrawer(null)} transaction={txDrawer as never} />

      <RecordFiltersModal
        open={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        types={typeFilters}
        statuses={statusFilters}
        channels={channelFilters}
        onChange={(values) => {
          setTypeFilters(values.types);
          setStatusFilters(values.statuses);
          setChannelFilters(values.channels);
        }}
        onReset={() => {
          setTypeFilters([]);
          setStatusFilters([]);
          setChannelFilters([]);
          toast.push("Filters cleared.", "info");
        }}
        resultCount={filtered.length}
      />

      <DateRangeModal
        open={rangeOpen}
        onClose={() => setRangeOpen(false)}
        range={dateRange}
        onApply={(value) => {
          setDateRange(value);
          toast.push(`Date range set to ${value}.`, "info");
        }}
      />

      <SearchRecordsModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        onApply={(value) => {
          setQuery(value);
          toast.push(`Searching records for “${value}”.`, "info");
        }}
      />

      <ExportCenterModal
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        onExported={(ref) => setNotes((current) => current)}
      />

      <KraExportModal open={kraOpen} onClose={() => setKraOpen(false)} onExported={() => undefined} />

      <ReconciliationImportModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onImported={() => toast.push("Channel import recorded in the reconciliation log.", "info")}
      />

      <ResolveExceptionModal
        open={Boolean(resolveTarget)}
        onClose={() => setResolveTarget(null)}
        exception={resolveTarget}
        onResolved={(item) => setExceptions((current) => current.map((row) => (row.id === item.id ? item : row)))}
      />

      <JournalNoteModal
        open={Boolean(noteTarget)}
        onClose={() => setNoteTarget(null)}
        txRef={noteTarget?.txRef ?? ""}
        existing={noteTarget?.existing ?? null}
        tags={tagList}
        onSaved={(note) => setNotes((current) => [note, ...current.filter((item) => item.id !== note.id)])}
      />

      <TagManagerModal open={tagsOpen} onClose={() => setTagsOpen(false)} tags={tagList} onTagsChanged={(count) => setTagList((current) => current.slice(0, count))} />

      <SavedViewModal open={viewOpen} onClose={() => setViewOpen(false)} onSaved={(name) => toast.push(`View “${name}” pinned.`, "success")} />

      <ColumnSettingsModal
        open={columnsOpen}
        onClose={() => setColumnsOpen(false)}
        columns={columnOptions}
        visible={visibleColumns}
        onToggle={(key) => toggleColumn(key as ColumnKey)}
      />

      <ChannelStatementModal
        open={Boolean(channelTarget)}
        onClose={() => setChannelTarget(null)}
        channel={channelTarget?.channel ?? null}
        stats={channelTarget?.stats ?? null}
      />

      <AttributionModal open={Boolean(attributionTarget)} onClose={() => setAttributionTarget(null)} record={attributionTarget} />

      <BulkActionsModal
        open={bulkOpen}
        onClose={() => setBulkOpen(false)}
        selectedCount={selectedIds.length}
        onExport={() => setExportOpen(true)}
        onNote={() => setNoteTarget({ txRef: records[0]?.ref ?? "WM-TXN-2025-1204", existing: null })}
        onReconcile={() => setSelectedIds([])}
      />

      <PeriodCompareModal open={compareOpen} onClose={() => setCompareOpen(false)} flow={monthlyFlow} />

      <ReconcileAllModal
        open={reconcileAllOpen}
        onClose={() => setReconcileAllOpen(false)}
        onConfirmed={() => setExceptions((current) => current.map((item) => (item.status === "open" ? { ...item, status: "resolved" as const, resolution: "System-resolved after worker confirmation" } : item)))}
      />
    </div>
  );
}
