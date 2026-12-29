import pageStyles from "@/finance-dashboard/styles/pages/fin-statements.css-text";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { flexRender, getCoreRowModel, getPaginationRowModel, getSortedRowModel, useReactTable } from "@tanstack/react-table";
import type { ColumnDef, SortingState } from "@tanstack/react-table";
import { Link } from "@/finance-dashboard/router";
import { motion } from "framer-motion";
import { useEffect, useMemo, useState } from "react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Overlay } from "@/finance-dashboard/components/Overlay";
import { useToast } from "@/finance-dashboard/components/ToastProvider";
import { StatementGeneratorWizard, TaxExportWizard } from "@/finance-dashboard/components/finance/StatementFlows";
import { formatEAT, kes, shortEAT } from "@/finance-dashboard/data/format";
import { CrossLinkChip } from "@/components/shared/cross-link-chip";
import { LEGACY_LOAN, WORK_LOAN } from "@/data/loans";
import {
  completeStatement,
  createShareLink,
  downloadStatement,
  exportAccessLog,
  exportTaxSummary,
  generateStatement,
  getStatementsDashboard,
  retryStatement,
  verifyStatement,
} from "@/finance-dashboard/services/statements";
import type {
  LoanStatement,
  MonthlyAccountStatement,
  SosFundStatementRow,
  Statement,
  StatementAccessEvent,
  StatementAccount,
  StatementsDashboardData,
} from "@/finance-dashboard/types/finance";

const queryKey = ["finance", "statements-dashboard"] as const;

type PageOverlay =
  | { type: "detail"; id: string }
  | { type: "preview"; id: string }
  | { type: "download"; id: string }
  | { type: "share"; id: string }
  | { type: "verify"; id: string }
  | { type: "retry"; id: string }
  | { type: "loan"; id: string }
  | { type: "va-month"; id: string }
  | { type: "sos-row"; id: string }
  | { type: "access"; id?: string }
  | { type: "hmac-export" }
  | { type: "compare" }
  | { type: "help" }
  | { type: "support" }
  | null;

const accountShort: Record<StatementAccount, string> = { wallet: "Wallet", "virtual-account": "Virtual account", loan: "Loan", "sos-fund": "SOS fund" };
const accountIcon: Record<StatementAccount, string> = { wallet: "bi-wallet2", "virtual-account": "bi-bank", loan: "bi-cash-stack", "sos-fund": "bi-heart-pulse" };
const accountFilters = ["all", "wallet", "virtual-account", "loan", "sos-fund"] as const;

function saveFile(fileName: string, content: string, mime = "text/csv;charset=utf-8") {
  const url = URL.createObjectURL(new Blob([content], { type: mime }));
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}

function useCountUp(value: number) {
  const [display, setDisplay] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setDisplay(value);
      return;
    }
    const start = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      const progress = Math.min((now - start) / 1100, 1);
      setDisplay(Math.round(value * (1 - Math.pow(1 - progress, 3))));
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value]);
  return display;
}

function CountUp({ value, suffix = "" }: { value: number; suffix?: string }) {
  return <>{new Intl.NumberFormat("en-KE").format(useCountUp(value))}{suffix}</>;
}

function StatusBadge({ status }: { status: Statement["status"] }) {
  const icon = status === "ready" ? "bi-check2-circle" : status === "failed" ? "bi-x-circle" : "bi-arrow-repeat";
  return <span className={`wm-badge wm-badge--${status}`}><i className={`bi ${icon} ${status === "generating" || status === "queued" ? "wm-spin-icon" : ""}`} />{status === "queued" ? "Queued" : status[0].toUpperCase() + status.slice(1)}</span>;
}

export function FinanceStatementsPage() {
  useEffect(() => {
    const style = document.createElement("style");
    style.dataset.pageStyle = "fin-statements";
    style.textContent = pageStyles;
    document.head.appendChild(style);
    return () => style.remove();
  }, []);


  const queryClient = useQueryClient();
  const { notify } = useToast();
  const [overlay, setOverlay] = useState<PageOverlay>(null);
  const [generatorOpen, setGeneratorOpen] = useState(false);
  const [generatorAccount, setGeneratorAccount] = useState<StatementAccount>("wallet");
  const [taxOpen, setTaxOpen] = useState(false);
  const [quickAccount, setQuickAccount] = useState<StatementAccount>("wallet");
  const [quickPeriod, setQuickPeriod] = useState("2026-11");
  const [filter, setFilter] = useState<(typeof accountFilters)[number]>("all");
  const [sorting, setSorting] = useState<SortingState>([]);
  const [previewId, setPreviewId] = useState("WM-STM-2026-0111");
  const [flashId, setFlashId] = useState<string | null>(null);
  const [shareResult, setShareResult] = useState<string | null>(null);
  const [verifyResult, setVerifyResult] = useState<{ ok: boolean; note: string } | null>(null);
  const [verifyInput, setVerifyInput] = useState("");
  const [shareHours, setShareHours] = useState(48);
  const [supportSent, setSupportSent] = useState(false);

  const { data, isPending, isError, refetch } = useQuery({ queryKey, queryFn: getStatementsDashboard });

  const patch = (updater: (current: StatementsDashboardData) => StatementsDashboardData) =>
    queryClient.setQueryData<StatementsDashboardData>(queryKey, (current) => (current ? updater(current) : current));

  const upsert = (statement: Statement) =>
    patch((current) => ({
      ...current,
      statements: current.statements.some((item) => item.id === statement.id)
        ? current.statements.map((item) => (item.id === statement.id ? statement : item))
        : [statement, ...current.statements],
    }));

  const completeMutation = useMutation({
    mutationFn: completeStatement,
    onSuccess: (statement) => {
      upsert(statement);
      patch((current) => ({ ...current, summary: { ...current.summary, queued: Math.max(0, current.summary.queued - 1), generatedYear: current.summary.generatedYear + 1 } }));
      setFlashId(statement.id);
      window.setTimeout(() => setFlashId(null), 900);
    },
  });

  const generateMutation = useMutation({
    mutationFn: generateStatement,
    onSuccess: (statement) => {
      upsert(statement);
      patch((current) => ({ ...current, summary: { ...current.summary, queued: current.summary.queued + 1 } }));
      setGeneratorOpen(false);
      setPreviewId(statement.id);
      notify(`${statement.id} queued (SIMULATED). Ready in a few seconds.`, "warning");
      window.setTimeout(() => completeMutation.mutate(statement.id), 2400);
    },
    onError: (error) => notify(error instanceof Error ? error.message : "Statement could not be queued.", "danger"),
  });

  const retryMutation = useMutation({
    mutationFn: retryStatement,
    onSuccess: (statement) => {
      upsert(statement);
      setOverlay(null);
      notify(`${statement.id} re-queued (SIMULATED).`, "warning");
      window.setTimeout(() => completeMutation.mutate(statement.id), 2400);
    },
    onError: (error) => notify(error instanceof Error ? error.message : "Retry failed.", "danger"),
  });

  const downloadMutation = useMutation({
    mutationFn: ({ id, format }: { id: string; format: "pdf" | "xlsx" }) => downloadStatement(id, format),
    onSuccess: (file) => {
      saveFile(file.fileName, file.content, file.mime);
      setOverlay(null);
      notify("Statement saved from local data (SIMULATED document).", "success");
    },
    onError: (error) => notify(error instanceof Error ? error.message : "Download failed.", "danger"),
  });

  const shareMutation = useMutation({
    mutationFn: ({ id, hours }: { id: string; hours: number }) => createShareLink(id, hours),
    onSuccess: (result) => {
      setShareResult(result.url);
      notify(`Share link prepared · expires in ${result.expires}. Nothing was sent.`, "warning");
    },
    onError: () => notify("Share link could not be prepared.", "danger"),
  });

  const verifyMutation = useMutation({
    mutationFn: ({ id, hmac }: { id: string; hmac: string }) => verifyStatement(id, hmac),
    onSuccess: (result) => {
      setVerifyResult(result);
      notify(result.note, result.ok ? "success" : "danger");
    },
  });

  const taxMutation = useMutation({
    mutationFn: exportTaxSummary,
    onSuccess: (file) => {
      saveFile(file.fileName, file.content);
      notify("KRA summary CSV saved (SIMULATED, not filed).", "success");
    },
    onError: (error) => notify(error instanceof Error ? error.message : "Export failed.", "danger"),
  });

  const auditMutation = useMutation({
    mutationFn: exportAccessLog,
    onSuccess: (file) => {
      saveFile(file.fileName, file.content);
      setOverlay(null);
      notify(`Access log exported · ${file.signature}.`, "success");
    },
    onError: () => notify("Access log export failed.", "danger"),
  });

  const statements = useMemo(() => data?.statements ?? [], [data?.statements]);
  const filtered = useMemo(() => (filter === "all" ? statements : statements.filter((item) => item.account === filter)), [statements, filter]);
  const preview = statements.find((item) => item.id === previewId) ?? statements.find((item) => item.status === "ready");
  const find = (id: string) => statements.find((item) => item.id === id);

  const openOverlay = (next: PageOverlay) => {
    setShareResult(null);
    setVerifyResult(null);
    setVerifyInput("");
    setSupportSent(false);
    setOverlay(next);
  };

  const openGenerator = (account: StatementAccount = "wallet") => {
    setGeneratorAccount(account);
    setGeneratorOpen(true);
  };

  const quickGenerate = () => {
    const [year, month] = quickPeriod.split("-").map(Number);
    const last = new Date(year, month, 0).getDate();
    generateMutation.mutate({ account: quickAccount, from: `${quickPeriod}-01`, to: `${quickPeriod}-${String(last).padStart(2, "0")}`, format: "pdf", includeVerification: true });
  };

  const columns = useMemo<ColumnDef<Statement>[]>(() => [
    { accessorKey: "periodLabel", header: "Period", cell: ({ row }) => <div className="wm-cell-stack"><strong>{row.original.periodLabel}</strong><small>{row.original.id}</small></div> },
    { accessorKey: "account", header: "Account", cell: ({ row }) => <span className="wm-account-chip"><i className={`bi ${accountIcon[row.original.account]}`} />{accountShort[row.original.account]}</span> },
    { accessorKey: "openingKes", header: "Opening", cell: ({ getValue }) => <span className="wm-num">{kes(getValue<number>())}</span> },
    { accessorKey: "closingKes", header: "Closing", cell: ({ getValue }) => <strong className="wm-num">{kes(getValue<number>())}</strong> },
    { accessorKey: "txCount", header: "Tx", cell: ({ getValue }) => <span className="wm-num">{getValue<number>()}</span> },
    { accessorKey: "status", header: "Status", cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    {
      id: "actions",
      header: "",
      enableSorting: false,
      cell: ({ row }) => {
        const item = row.original;
        return (
          <div className="wm-row-actions">
            {item.status === "ready" && <button type="button" className="wm-link-btn" onClick={() => downloadMutation.mutate({ id: item.id, format: "pdf" })}><i className="bi bi-filetype-pdf" />PDF</button>}
            {item.status === "ready" && <button type="button" className="wm-link-btn" onClick={() => downloadMutation.mutate({ id: item.id, format: "xlsx" })}><i className="bi bi-filetype-xlsx" />XLSX</button>}
            {item.status === "failed" && <button type="button" className="wm-link-btn wm-link-btn--danger" onClick={() => openOverlay({ type: "retry", id: item.id })}><i className="bi bi-arrow-clockwise" />Retry</button>}
            <button type="button" className="wm-icon-btn" aria-label={`Open ${item.id}`} onClick={() => openOverlay({ type: "detail", id: item.id })}><i className="bi bi-three-dots" /></button>
          </div>
        );
      },
    },
  ], [downloadMutation]);

  const table = useReactTable({
    data: filtered,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: 8 } },
  });

  const summary = data?.summary;
  const loading = isPending && !data;

  return (
    <div className="page-fin-statements">
      <div className="wm-fin-content">
        {/* S1 — HEADER + GENERATOR */}
        <section className="wm-hero wm-reveal" aria-labelledby="wm-stm-title">
          <div className="wm-hero__main">
            <div className="wm-hero__meta">
              <span className="wm-kicker">F-10 · Statements</span>
              <span className="wm-pill"><i className="bi bi-shield-check" /> Ledger-synced · {summary ? formatEAT(summary.updatedAt) : "loading"} EAT</span>
              <span className="wm-sim-badge">EXPORTS SIMULATED</span>
            </div>
            <h1 id="wm-stm-title">Statements &amp; records</h1>
            <p>Opening balance, every transaction, closing balance — per account and period.</p>
            <div className="wm-generator" role="group" aria-label="Quick statement generator">
              <label className="wm-generator__field">
                <span>Account</span>
                <select className="form-select wm-input" value={quickAccount} onChange={(event) => setQuickAccount(event.target.value as StatementAccount)}>
                  {(Object.keys(accountShort) as StatementAccount[]).map((account) => <option key={account} value={account}>{accountShort[account]}</option>)}
                </select>
              </label>
              <label className="wm-generator__field">
                <span>Period</span>
                <input type="month" className="form-control wm-input" value={quickPeriod} max="2026-12" onChange={(event) => setQuickPeriod(event.target.value || "2026-11")} />
              </label>
              <button type="button" className="btn wm-btn wm-btn--primary" disabled={generateMutation.isPending || loading} onClick={quickGenerate}>
                {generateMutation.isPending ? <><span className="wm-spin" /> Queuing</> : <>Generate statement <i className="bi bi-arrow-right" /></>}
              </button>
            </div>
            <div className="wm-hero__links">
              <button type="button" className="btn wm-btn wm-btn--outline" onClick={() => openGenerator()}><i className="bi bi-sliders" /> Custom range</button>
              <button type="button" className="wm-text-link" onClick={() => openOverlay({ type: "help" })}><i className="bi bi-question-circle" /> How it works</button>
            </div>
          </div>
          <div className="wm-hero__kpis">
            {[
              { label: "Generated this year", value: summary?.generatedYear ?? 0, sub: "All accounts", tone: "blue" },
              { label: "Last statement", text: summary?.lastStatement ?? "—", sub: "Issued 4 Dec 2026", tone: "green" },
              { label: "Queued", value: summary?.queued ?? 0, sub: "Generating now", tone: "gold" },
              { label: "Broker-verified", value: summary?.verifiedPct ?? 0, suffix: "%", sub: "Matched to channel history", tone: "purple" },
            ].map((kpi) => (
              <div key={kpi.label} className={`wm-kpi wm-kpi--${kpi.tone}`}>
                <span className="wm-kpi__label">{kpi.label}</span>
                {loading ? <span className="wm-skeleton wm-skeleton--value" /> : <strong className="wm-kpi__value">{kpi.text ?? <CountUp value={kpi.value ?? 0} suffix={kpi.suffix} />}</strong>}
                <span className="wm-kpi__sub">{kpi.sub}</span>
              </div>
            ))}
          </div>
        </section>

        {isError && <div className="wm-alert"><i className="bi bi-exclamation-triangle" /> Statements could not be loaded. <button type="button" onClick={() => void refetch()}>Retry</button></div>}

        {/* S2 — STATEMENTS TABLE */}
        <section className="wm-panel wm-reveal" aria-labelledby="wm-s2">
          <header className="wm-panel__head">
            <span className="wm-icon-tile wm-tone-blue"><i className="bi bi-files" /></span>
            <div><h2 id="wm-s2">Statements</h2><p>{filtered.length} statements · PDF summary or XLSX ledger.</p></div>
            <div className="wm-panel__actions">
              <button type="button" className="btn wm-btn wm-btn--outline" onClick={() => openOverlay({ type: "compare" })}><i className="bi bi-arrow-left-right" /> Compare</button>
              <button type="button" className="btn wm-btn wm-btn--primary" onClick={() => openGenerator()}><i className="bi bi-plus-lg" /> New statement</button>
            </div>
          </header>
          <div className="wm-tabs" role="tablist" aria-label="Filter by account">
            {accountFilters.map((item) => (
              <button key={item} type="button" role="tab" aria-selected={filter === item} className={filter === item ? "is-active" : ""} onClick={() => { setFilter(item); table.setPageIndex(0); }}>
                {item === "all" ? "All" : accountShort[item]}
              </button>
            ))}
          </div>
          {loading ? (
            <div className="wm-table-skeleton">{[0, 1, 2, 3, 4].map((row) => <span key={row} className="wm-skeleton" />)}</div>
          ) : (
            <>
              <div className="wm-table-wrap d-none d-md-block">
                <table className="table wm-table">
                  <thead>
                    {table.getHeaderGroups().map((group) => (
                      <tr key={group.id}>
                        {group.headers.map((header) => (
                          <th key={header.id} scope="col">
                            {header.column.getCanSort() ? (
                              <button type="button" className="wm-sort" onClick={header.column.getToggleSortingHandler()}>
                                {flexRender(header.column.columnDef.header, header.getContext())}
                                <i className={`bi ${header.column.getIsSorted() === "asc" ? "bi-sort-up" : header.column.getIsSorted() === "desc" ? "bi-sort-down" : "bi-arrow-down-up"}`} />
                              </button>
                            ) : flexRender(header.column.columnDef.header, header.getContext())}
                          </th>
                        ))}
                      </tr>
                    ))}
                  </thead>
                  <tbody>
                    {table.getRowModel().rows.map((row) => (
                      <tr key={row.id} className={flashId === row.original.id ? "wm-flash-posted" : ""}>
                        {row.getVisibleCells().map((cell) => <td key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</td>)}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="wm-stack-list d-md-none">
                {table.getRowModel().rows.map(({ original: item }) => (
                  <article key={item.id} className={`wm-stack-card ${flashId === item.id ? "wm-flash-posted" : ""}`}>
                    <div className="wm-stack-card__top"><strong>{item.periodLabel}</strong><StatusBadge status={item.status} /></div>
                    <dl>
                      <div><dt>Account</dt><dd>{accountShort[item.account]}</dd></div>
                      <div><dt>Transactions</dt><dd>{item.txCount}</dd></div>
                      <div><dt>Opening</dt><dd>{kes(item.openingKes)}</dd></div>
                      <div><dt>Closing</dt><dd>{kes(item.closingKes)}</dd></div>
                    </dl>
                    <div className="wm-stack-card__actions">
                      {item.status === "ready" && <button type="button" className="wm-link-btn" onClick={() => openOverlay({ type: "download", id: item.id })}><i className="bi bi-download" />Download</button>}
                      {item.status === "failed" && <button type="button" className="wm-link-btn wm-link-btn--danger" onClick={() => openOverlay({ type: "retry", id: item.id })}><i className="bi bi-arrow-clockwise" />Retry</button>}
                      <button type="button" className="wm-link-btn" onClick={() => openOverlay({ type: "detail", id: item.id })}>Details <i className="bi bi-arrow-right" /></button>
                    </div>
                  </article>
                ))}
              </div>
              <footer className="wm-table-foot">
                <span>Page {table.getState().pagination.pageIndex + 1} of {Math.max(1, table.getPageCount())}</span>
                <div>
                  <button type="button" className="wm-icon-btn" aria-label="Previous page" disabled={!table.getCanPreviousPage()} onClick={() => table.previousPage()}><i className="bi bi-chevron-left" /></button>
                  <button type="button" className="wm-icon-btn" aria-label="Next page" disabled={!table.getCanNextPage()} onClick={() => table.nextPage()}><i className="bi bi-chevron-right" /></button>
                </div>
              </footer>
            </>
          )}
        </section>

        {/* S3 — STATEMENT PREVIEW */}
        <section className="wm-panel wm-reveal" aria-labelledby="wm-s3">
          <header className="wm-panel__head">
            <span className="wm-icon-tile wm-tone-green"><i className="bi bi-file-earmark-text" /></span>
            <div><h2 id="wm-s3">Statement preview</h2><p>Opening → deposits → withdrawals → repayments → fees → closing.</p></div>
            <div className="wm-panel__actions">
              <select className="form-select wm-input wm-input--compact" aria-label="Choose statement to preview" value={preview?.id ?? ""} onChange={(event) => setPreviewId(event.target.value)}>
                {statements.filter((item) => item.status === "ready").map((item) => <option key={item.id} value={item.id}>{accountShort[item.account]} · {item.periodLabel}</option>)}
              </select>
              {preview && <button type="button" className="btn wm-btn wm-btn--outline" onClick={() => openOverlay({ type: "preview", id: preview.id })}><i className="bi bi-arrows-fullscreen" /> Full view</button>}
            </div>
          </header>
          {preview ? <PreviewBody statement={preview} onVerify={() => openOverlay({ type: "verify", id: preview.id })} onShare={() => openOverlay({ type: "share", id: preview.id })} onDownload={() => openOverlay({ type: "download", id: preview.id })} /> : <div className="wm-skeleton wm-skeleton--block" />}
        </section>

        {/* S4 — LOAN STATEMENTS */}
        <section className="wm-panel wm-reveal" aria-labelledby="wm-s4">
          <header className="wm-panel__head">
            <span className="wm-icon-tile wm-tone-gold"><i className="bi bi-cash-stack" /></span>
            <div><h2 id="wm-s4">Loan statements</h2><p>Disbursement → repayments → interest → balance → settlement.</p></div>
            <div className="wm-panel__actions"><Link className="btn wm-btn wm-btn--outline" to="/finance/repayment">Repayment plan <i className="bi bi-arrow-up-right" /></Link></div>
          </header>
          <div className="row g-3">
            <JobFinancingBanner />
            {(data?.loans ?? []).map((loan) => (
              <div className="col-12 col-lg-4" key={loan.id}>
                <article className="wm-card wm-loan-card">
                  <div className="wm-loan-card__top"><span className="wm-mono">{loan.id}</span><span className={`wm-badge wm-badge--${loan.status === "settled" ? "ready" : loan.status === "overdue" ? "failed" : "queued"}`}>{loan.status[0].toUpperCase() + loan.status.slice(1)}</span></div>
                  <h3>{loan.title}</h3>
                  <p className="wm-muted">{loan.contract}</p>
                  <div className="wm-progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round((loan.repaidKes / (loan.principalKes + loan.interestKes)) * 100)} aria-label="Repaid"><span style={{ width: `${Math.min(100, (loan.repaidKes / (loan.principalKes + loan.interestKes)) * 100)}%` }} /></div>
                  <dl className="wm-mini-dl">
                    <div><dt>Principal</dt><dd>{kes(loan.principalKes)}</dd></div>
                    <div><dt>Repaid</dt><dd>{kes(loan.repaidKes)}</dd></div>
                    <div><dt>Balance</dt><dd>{kes(loan.balanceKes)}</dd></div>
                  </dl>
                  <div className="wm-card__actions">
                    <button type="button" className="btn wm-btn wm-btn--outline wm-btn--sm" onClick={() => openOverlay({ type: "loan", id: loan.id })}>Timeline</button>
                    <button type="button" className="btn wm-btn wm-btn--primary wm-btn--sm" onClick={() => openGenerator("loan")}>Statement</button>
                  </div>
                </article>
              </div>
            ))}
            {loading && [0, 1, 2].map((item) => <div className="col-12 col-lg-4" key={item}><div className="wm-skeleton wm-skeleton--card" /></div>)}
          </div>
        </section>

        <div className="row g-3 wm-split-row">
          {/* S5 — VIRTUAL ACCOUNT STATEMENTS */}
          <section className="col-12 col-xl-7" aria-labelledby="wm-s5">
            <div className="wm-panel wm-panel--fill wm-reveal">
              <header className="wm-panel__head">
                <span className="wm-icon-tile wm-tone-green"><i className="bi bi-bank" /></span>
                <div><h2 id="wm-s5">Virtual account</h2><p>Equity ••••4190 · full monthly statements.</p></div>
                <div className="wm-panel__actions"><Link className="wm-text-link" to="/finance/account">F-4 activity <i className="bi bi-arrow-right" /></Link></div>
              </header>
              <div className="wm-chart">
                <ResponsiveContainer width="100%" height={170}>
                  <AreaChart data={[...(data?.virtualMonths ?? [])].reverse()} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                    <defs><linearGradient id="wmVaFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="var(--brand-secondary)" stopOpacity={0.2} /><stop offset="100%" stopColor="var(--brand-secondary)" stopOpacity={0} /></linearGradient></defs>
                    <CartesianGrid stroke="var(--border-subtle)" vertical={false} />
                    <XAxis dataKey="month" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "var(--text-tertiary)" }} />
                    <YAxis tickLine={false} axisLine={false} width={38} tick={{ fontSize: 11, fill: "var(--text-tertiary)" }} tickFormatter={(value: number) => `${Math.round(value / 1000)}k`} />
                    <Tooltip formatter={(value) => kes(Number(value))} contentStyle={{ fontSize: 12, borderRadius: 10 }} />
                    <Area type="monotone" dataKey="closingKes" name="Closing" stroke="var(--brand-secondary)" strokeWidth={2} fill="url(#wmVaFill)" isAnimationActive={typeof window === "undefined" || !window.matchMedia("(prefers-reduced-motion: reduce)").matches} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
              <ul className="wm-list">
                {(data?.virtualMonths ?? []).map((month) => (
                  <li key={month.id}>
                    <button type="button" className="wm-list__row" onClick={() => openOverlay({ type: "va-month", id: month.id })}>
                      <span className="wm-list__main"><strong>{month.month}</strong><small>{month.txCount} transactions</small></span>
                      <span className="wm-list__num wm-pos">+{kes(month.creditsKes)}</span>
                      <span className="wm-list__num wm-neg">−{kes(month.debitsKes)}</span>
                      <i className="bi bi-chevron-right" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          {/* S6 — SOS FUND STATEMENTS */}
          <section className="col-12 col-xl-5" aria-labelledby="wm-s6">
            <div className="wm-panel wm-panel--fill wm-reveal">
              <header className="wm-panel__head">
                <span className="wm-icon-tile wm-tone-red"><i className="bi bi-heart-pulse" /></span>
                <div><h2 id="wm-s6">SOS fund</h2><p>Contributions, claims and balance.</p></div>
                <div className="wm-panel__actions"><Link className="wm-text-link" to="/finance/sos-fund">F-11 <i className="bi bi-arrow-right" /></Link></div>
              </header>
              <div className="wm-sos-total"><span>Balance</span><strong className="wm-num">{kes(data?.sosRows[0]?.balanceKes ?? 0)}</strong><small>KES 1,500 monthly · full repatriation cover</small></div>
              <ul className="wm-list">
                {(data?.sosRows ?? []).map((row) => (
                  <li key={row.id}>
                    <button type="button" className="wm-list__row" onClick={() => openOverlay({ type: "sos-row", id: row.id })}>
                      <span className={`wm-dot wm-dot--${row.kind}`} />
                      <span className="wm-list__main"><strong>{row.label}</strong><small>{shortEAT(`${row.date}T09:00:00+03:00`)} · {row.id}</small></span>
                      <span className={`wm-list__num ${row.kind === "claim" ? "wm-neg" : "wm-pos"}`}>{row.kind === "claim" ? "−" : "+"}{kes(row.amountKes)}</span>
                    </button>
                  </li>
                ))}
              </ul>
              <button type="button" className="btn wm-btn wm-btn--outline w-100 mt-auto" onClick={() => openGenerator("sos-fund")}><i className="bi bi-file-earmark-plus" /> SOS fund statement</button>
            </div>
          </section>
        </div>

        {/* S7 — TAX / KRA EXPORT */}
        <section className="wm-panel wm-reveal" aria-labelledby="wm-s7">
          <header className="wm-panel__head">
            <span className="wm-icon-tile wm-tone-purple"><i className="bi bi-receipt-cutoff" /></span>
            <div><h2 id="wm-s7">Tax / KRA export</h2><p>Interest, fees and savings income per year.</p></div>
            <div className="wm-panel__actions"><button type="button" className="btn wm-btn wm-btn--primary" onClick={() => setTaxOpen(true)}><i className="bi bi-download" /> Export summary</button></div>
          </header>
          <div className="row g-3">
            {(data?.taxYears ?? []).map((year) => (
              <div className="col-12 col-md-6" key={year.year}>
                <article className="wm-card wm-tax-card">
                  <div className="wm-tax-card__top"><h3>{year.year}</h3><span className={`wm-badge wm-badge--${year.status === "ready" ? "ready" : "queued"}`}>{year.status === "ready" ? "Year closed" : "Year to date"}</span></div>
                  <dl className="wm-mini-dl wm-mini-dl--four">
                    <div><dt>Interest paid</dt><dd>{kes(year.interestPaidKes)}</dd></div>
                    <div><dt>Fees</dt><dd>{kes(year.feesPaidKes)}</dd></div>
                    <div><dt>Savings interest</dt><dd>{kes(year.savingsInterestKes)}</dd></div>
                    <div><dt>Net realized</dt><dd className="wm-neg">{kes(year.realizedKes)}</dd></div>
                  </dl>
                </article>
              </div>
            ))}
          </div>
          <p className="wm-note mt-3"><i className="bi bi-info-circle" /> Summary only. Not filed with KRA iTax — confirm with a tax adviser.</p>
        </section>

        {/* S8 — AUDIT */}
        <section className="wm-panel wm-reveal" aria-labelledby="wm-s8">
          <header className="wm-panel__head">
            <span className="wm-icon-tile wm-tone-blue"><i className="bi bi-journal-check" /></span>
            <div><h2 id="wm-s8">Access log</h2><p>Who viewed, downloaded or shared a statement.</p></div>
            <div className="wm-panel__actions">
              <button type="button" className="btn wm-btn wm-btn--outline" onClick={() => openOverlay({ type: "access" })}>Full log</button>
              <button type="button" className="btn wm-btn wm-btn--primary" onClick={() => openOverlay({ type: "hmac-export" })}><i className="bi bi-shield-lock" /> HMAC export</button>
            </div>
          </header>
          <ul className="wm-list">
            {(data?.access ?? []).slice(0, 6).map((event) => (
              <li key={event.id}>
                <button type="button" className="wm-list__row" onClick={() => openOverlay({ type: "access", id: event.id })}>
                  <span className={`wm-icon-tile wm-icon-tile--sm wm-tone-${event.tone === "gold" ? "gold" : event.tone === "green" ? "green" : event.tone === "red" ? "red" : "blue"}`}><i className={`bi ${event.channel === "share" ? "bi-share" : event.channel === "export" ? "bi-download" : event.channel === "system" ? "bi-cpu" : "bi-eye"}`} /></span>
                  <span className="wm-list__main"><strong>{event.action}</strong><small>{event.actor} · {formatEAT(event.at, { year: undefined })} EAT</small></span>
                  <span className="wm-mono wm-list__ref">{event.ref}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <StatementGeneratorWizard open={generatorOpen} initialAccount={generatorAccount} onClose={() => setGeneratorOpen(false)} onSubmit={(input) => generateMutation.mutateAsync(input).then(() => undefined)} />
      <TaxExportWizard open={taxOpen} years={data?.taxYears ?? []} onClose={() => setTaxOpen(false)} onExport={(year) => taxMutation.mutateAsync(year).then(() => undefined)} />

      <Overlay open={overlay !== null} {...overlayMeta(overlay, data)} onClose={() => setOverlay(null)}>
        {overlay?.type === "detail" && find(overlay.id) && (() => {
          const item = find(overlay.id)!;
          return (
            <div className="wm-drawer-body">
              <div className="wm-amount-head"><span>Closing balance</span><strong className="wm-num">{kes(item.closingKes)}</strong><StatusBadge status={item.status} /></div>
              <dl className="wm-review">
                <div><dt>Account</dt><dd>{item.accountLabel}</dd></div>
                <div><dt>Period</dt><dd>{item.from} → {item.to}</dd></div>
                <div><dt>Opening</dt><dd>{kes(item.openingKes)}</dd></div>
                <div><dt>Transactions</dt><dd>{item.txCount}</dd></div>
                <div><dt>Generated</dt><dd>{formatEAT(item.generatedAt)} EAT</dd></div>
                <div><dt>Signature</dt><dd className="wm-mono">{item.hmac}</dd></div>
              </dl>
              <div className="wm-action-grid">
                <button type="button" className="btn wm-btn wm-btn--outline" disabled={item.status !== "ready"} onClick={() => { setPreviewId(item.id); openOverlay({ type: "preview", id: item.id }); }}><i className="bi bi-eye" /> Preview</button>
                <button type="button" className="btn wm-btn wm-btn--outline" disabled={item.status !== "ready"} onClick={() => openOverlay({ type: "download", id: item.id })}><i className="bi bi-download" /> Download</button>
                <button type="button" className="btn wm-btn wm-btn--outline" disabled={item.status !== "ready"} onClick={() => openOverlay({ type: "share", id: item.id })}><i className="bi bi-share" /> Share</button>
                <button type="button" className="btn wm-btn wm-btn--outline" disabled={item.status !== "ready"} onClick={() => openOverlay({ type: "verify", id: item.id })}><i className="bi bi-patch-check" /> Verify</button>
              </div>
              {item.status === "failed" && <button type="button" className="btn wm-btn wm-btn--danger w-100 mt-3" onClick={() => openOverlay({ type: "retry", id: item.id })}>Retry generation</button>}
              <button type="button" className="wm-text-link mt-3" onClick={() => openOverlay({ type: "support" })}><i className="bi bi-life-preserver" /> Report a problem</button>
            </div>
          );
        })()}

        {overlay?.type === "preview" && find(overlay.id) && <PreviewBody statement={find(overlay.id)!} expanded onVerify={() => openOverlay({ type: "verify", id: overlay.id })} onShare={() => openOverlay({ type: "share", id: overlay.id })} onDownload={() => openOverlay({ type: "download", id: overlay.id })} />}

        {overlay?.type === "download" && (
          <div className="wm-option-grid wm-option-grid--two">
            {([["pdf", "PDF summary", "bi-filetype-pdf", "Signed, print-ready"], ["xlsx", "XLSX ledger", "bi-filetype-xlsx", "Every transaction row"]] as const).map(([format, label, icon, note]) => (
              <button key={format} type="button" className="wm-option" disabled={downloadMutation.isPending} onClick={() => downloadMutation.mutate({ id: overlay.id, format })}>
                <span className="wm-icon-tile wm-tone-blue"><i className={`bi ${icon}`} /></span>
                <span className="wm-option__copy"><strong>{label}</strong><small>{note}</small></span>
                <i className="bi bi-download" />
              </button>
            ))}
            <p className="wm-note wm-span-2"><i className="bi bi-info-circle" /> SIMULATED · saves a CSV built from local data.</p>
          </div>
        )}

        {overlay?.type === "share" && (
          <div>
            <span className="wm-label-text">Link expiry</span>
            <div className="wm-preset-row">{[24, 48, 168].map((hours) => <button key={hours} type="button" className={shareHours === hours ? "is-active" : ""} onClick={() => setShareHours(hours)}>{hours === 168 ? "7 days" : `${hours} hours`}</button>)}</div>
            {shareResult ? (
              <div className="wm-result wm-result--ok"><i className="bi bi-link-45deg" /><div><strong>Link prepared</strong><span className="wm-mono">{shareResult}</span><small>Not sent. Copy it to a recipient you trust.</small></div></div>
            ) : (
              <p className="wm-note"><i className="bi bi-info-circle" /> SIMULATED · no WhatsApp or email message is sent.</p>
            )}
            <div className="wm-modal-actions">
              <button type="button" className="btn wm-btn wm-btn--ghost" onClick={() => setOverlay(null)}>Close</button>
              <button type="button" className="btn wm-btn wm-btn--primary" disabled={shareMutation.isPending} onClick={() => shareMutation.mutate({ id: overlay.id, hours: shareHours })}>{shareMutation.isPending ? <><span className="wm-spin" /> Preparing</> : "Create link"}</button>
            </div>
          </div>
        )}

        {overlay?.type === "verify" && (
          <div>
            <label className="wm-label-text" htmlFor="wm-hmac">Signature on the document</label>
            <input id="wm-hmac" className="form-control wm-input wm-mono" value={verifyInput} onChange={(event) => setVerifyInput(event.target.value)} placeholder={find(overlay.id)?.hmac} />
            <button type="button" className="wm-text-link mt-2" onClick={() => setVerifyInput(find(overlay.id)?.hmac ?? "")}>Use this statement's signature</button>
            {verifyResult && <div className={`wm-result ${verifyResult.ok ? "wm-result--ok" : "wm-result--bad"}`}><i className={`bi ${verifyResult.ok ? "bi-patch-check" : "bi-x-octagon"}`} /><div><strong>{verifyResult.ok ? "Verified" : "Not verified"}</strong><small>{verifyResult.note}</small></div></div>}
            <div className="wm-modal-actions">
              <button type="button" className="btn wm-btn wm-btn--ghost" onClick={() => setOverlay(null)}>Close</button>
              <button type="button" className="btn wm-btn wm-btn--primary" disabled={!verifyInput || verifyMutation.isPending} onClick={() => verifyMutation.mutate({ id: overlay.id, hmac: verifyInput })}>{verifyMutation.isPending ? <><span className="wm-spin" /> Checking</> : "Verify"}</button>
            </div>
          </div>
        )}

        {overlay?.type === "retry" && (
          <div className="wm-confirm">
            <span className="wm-icon-tile wm-icon-tile--lg wm-tone-gold"><i className="bi bi-arrow-clockwise" /></span>
            <p>The bank feed had a gap for this period. Retry builds the statement again from the ledger.</p>
            <div className="wm-modal-actions">
              <button type="button" className="btn wm-btn wm-btn--ghost" onClick={() => setOverlay(null)}>Cancel</button>
              <button type="button" className="btn wm-btn wm-btn--primary" disabled={retryMutation.isPending} onClick={() => retryMutation.mutate(overlay.id)}>{retryMutation.isPending ? <><span className="wm-spin" /> Retrying</> : "Retry generation"}</button>
            </div>
          </div>
        )}

        {overlay?.type === "loan" && <LoanTimeline loan={data?.loans.find((loan) => loan.id === overlay.id)} onStatement={() => { setOverlay(null); openGenerator("loan"); }} />}
        {overlay?.type === "va-month" && <MonthDetail month={data?.virtualMonths.find((month) => month.id === overlay.id)} onStatement={() => { setOverlay(null); openGenerator("virtual-account"); }} />}
        {overlay?.type === "sos-row" && <SosDetail row={data?.sosRows.find((row) => row.id === overlay.id)} />}
        {overlay?.type === "access" && <AccessLog events={data?.access ?? []} selectedId={overlay.id} />}

        {overlay?.type === "hmac-export" && (
          <div>
            <p className="wm-body-text">Exports the access log as CSV with an HMAC signature line, so tampering is detectable.</p>
            <p className="wm-note"><i className="bi bi-info-circle" /> SIMULATED signature from local data.</p>
            <div className="wm-modal-actions">
              <button type="button" className="btn wm-btn wm-btn--ghost" onClick={() => setOverlay(null)}>Cancel</button>
              <button type="button" className="btn wm-btn wm-btn--primary" disabled={auditMutation.isPending} onClick={() => auditMutation.mutate()}>{auditMutation.isPending ? <><span className="wm-spin" /> Signing</> : <>Export signed log <i className="bi bi-download" /></>}</button>
            </div>
          </div>
        )}

        {overlay?.type === "compare" && <CompareView statements={statements.filter((item) => item.status === "ready" && item.account === "wallet")} />}

        {overlay?.type === "help" && (
          <div className="wm-help">
            {[
              ["bi-lightning", "Generate", "Pick an account and month. The job is queued and ready in seconds."],
              ["bi-patch-check", "Verify", "Broker-verified lines match M-Pesa or bank history. Every file carries an HMAC signature."],
              ["bi-share", "Share", "Create an expiring link for a landlord, bank or family member."],
              ["bi-receipt-cutoff", "Tax", "Export yearly interest and fees as a KRA summary."],
            ].map(([icon, title, text]) => (
              <div key={title} className="wm-help__item"><span className="wm-icon-tile wm-tone-blue"><i className={`bi ${icon}`} /></span><div><strong>{title}</strong><p>{text}</p></div></div>
            ))}
            <button type="button" className="btn wm-btn wm-btn--primary w-100" onClick={() => { setOverlay(null); openGenerator(); }}>Generate a statement</button>
          </div>
        )}

        {overlay?.type === "support" && (
          supportSent ? (
            <div className="wm-result wm-result--ok"><i className="bi bi-chat-square-check" /><div><strong>Support note prepared</strong><small>SIMULATED · kept in this browser. No WhatsApp or email sent.</small></div></div>
          ) : (
            <form onSubmit={(event) => { event.preventDefault(); setSupportSent(true); notify("SIMULATED: support note was not sent.", "warning"); }}>
              <label className="wm-label-text" htmlFor="wm-support-topic">Topic</label>
              <select id="wm-support-topic" className="form-select wm-input"><option>Wrong balance</option><option>Missing transaction</option><option>Generation failed</option></select>
              <label className="wm-label-text mt-3" htmlFor="wm-support-msg">Message</label>
              <textarea id="wm-support-msg" className="form-control wm-input" rows={3} defaultValue="Please check my statement for this period." required minLength={10} />
              <button type="submit" className="btn wm-btn wm-btn--primary w-100 mt-3">Prepare note</button>
            </form>
          )
        )}
      </Overlay>
    </div>
  );
}

function overlayMeta(overlay: PageOverlay, data?: StatementsDashboardData): { title: string; eyebrow?: string; description?: string; size?: "sm" | "md" | "lg" | "xl"; type?: "dialog" | "drawer" } {
  if (!overlay) return { title: "Statement" };
  const statement = "id" in overlay && overlay.id ? data?.statements.find((item) => item.id === overlay.id) : undefined;
  switch (overlay.type) {
    case "detail": return { title: statement?.id ?? "Statement", eyebrow: "S2 · statement", type: "drawer" };
    case "preview": return { title: statement ? `${accountShort[statement.account]} · ${statement.periodLabel}` : "Preview", eyebrow: "S3 · full preview", size: "xl" };
    case "download": return { title: "Download statement", eyebrow: statement?.id, size: "md" };
    case "share": return { title: "Share statement", eyebrow: statement?.id, description: "An expiring, read-only link.", size: "md" };
    case "verify": return { title: "Verify signature", eyebrow: statement?.id, size: "sm" };
    case "retry": return { title: "Retry generation?", eyebrow: statement?.id, size: "sm" };
    case "loan": return { title: data?.loans.find((loan) => loan.id === overlay.id)?.title ?? "Loan statement", eyebrow: `S4 · ${overlay.id}`, type: "drawer" };
    case "va-month": return { title: data?.virtualMonths.find((month) => month.id === overlay.id)?.month ?? "Month", eyebrow: "S5 · virtual account", size: "md" };
    case "sos-row": return { title: "SOS fund entry", eyebrow: overlay.id, size: "sm" };
    case "access": return { title: overlay.id ? "Access event" : "Access log", eyebrow: "S8 · audit", type: "drawer" };
    case "hmac-export": return { title: "Signed log export", eyebrow: "S8 · HMAC", size: "sm" };
    case "compare": return { title: "Compare wallet periods", eyebrow: "S2 · compare", size: "lg" };
    case "help": return { title: "How statements work", eyebrow: "F-10 · guide", type: "drawer" };
    case "support": return { title: "Statement support", eyebrow: "SIMULATED", type: "drawer" };
  }
}

function PreviewBody({ statement, expanded = false, onVerify, onShare, onDownload }: { statement: Statement; expanded?: boolean; onVerify: () => void; onShare: () => void; onDownload: () => void }) {
  const max = Math.max(...statement.lines.map((line) => line.amountKes), 1);
  return (
    <div className={`wm-preview ${expanded ? "wm-preview--expanded" : ""}`}>
      <div className="wm-preview__doc">
        <div className="wm-preview__head">
          <div><span className="wm-brand-dot">W</span><strong>WORKMO statement</strong></div>
          {statement.brokerVerified ? <span className="wm-badge wm-badge--ready"><i className="bi bi-patch-check" />Broker-verified</span> : <span className="wm-badge wm-badge--neutral"><i className="bi bi-journal" />Ledger only</span>}
        </div>
        <dl className="wm-preview__meta">
          <div><dt>Account</dt><dd>{statement.accountLabel}</dd></div>
          <div><dt>Period</dt><dd>{statement.from} → {statement.to}</dd></div>
          <div><dt>Statement</dt><dd className="wm-mono">{statement.id}</dd></div>
        </dl>
        <ol className="wm-flow">
          {statement.lines.map((line) => {
            const isBalance = line.label === "Opening balance" || line.label === "Closing balance";
            const negative = line.label === "Withdrawals" || line.label === "Repayments" || line.label === "Fees";
            return (
              <li key={line.label} className={isBalance ? "is-balance" : ""}>
                <span className="wm-flow__label">{line.label}{!isBalance && <small>{line.count} tx</small>}</span>
                <span className="wm-flow__bar"><span className={negative ? "is-out" : isBalance ? "is-balance" : "is-in"} style={{ width: `${Math.max(4, (line.amountKes / max) * 100)}%` }} /></span>
                <strong className="wm-num">{negative ? "−" : isBalance ? "" : "+"}{kes(line.amountKes)}</strong>
              </li>
            );
          })}
        </ol>
        <p className="wm-preview__foot"><span className="wm-mono">{statement.hmac}</span> · SIMULATED document, not a bank statement.</p>
      </div>
      <div className="wm-preview__actions">
        <button type="button" className="btn wm-btn wm-btn--primary" onClick={onDownload}><i className="bi bi-download" /> Download</button>
        <button type="button" className="btn wm-btn wm-btn--outline" onClick={onShare}><i className="bi bi-share" /> Share</button>
        <button type="button" className="btn wm-btn wm-btn--outline" onClick={onVerify}><i className="bi bi-patch-check" /> Verify</button>
      </div>
    </div>
  );
}

/* S-1/S-2 · Active job financing surfaced from the unified loan registry — the
   loan Jobs shows on the placement status, visible here with a deep link back. */
function JobFinancingBanner() {
  const link = WORK_LOAN.linkage;
  if (link.kind !== "job") return null;
  return (
    <div className="col-12">
      <div className="wm-card" style={{ border: "1px dashed rgba(100,116,139,0.55)", background: "var(--surface-1, rgba(148,163,184,0.08))" }}>
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-1">
          <strong style={{ fontSize: "0.85rem" }}><i className="bi bi-briefcase-fill me-1" />Active job financing — {WORK_LOAN.id}</strong>
          <CrossLinkChip href="/app/status" icon="bi-geo-alt" label={`Job · ${link.applicationId} · ${link.employerName}`} title="Open the placement status on the Jobs dashboard" solid />
        </div>
        <p className="wm-muted" style={{ fontSize: "0.75rem", marginBottom: 0 }}>
          {link.jobTitle} · {link.city}, {link.country} · departs {shortEAT(link.placementStart)} · salary {kes(link.monthlySalaryKes)}/mo · balance {kes(WORK_LOAN.balanceKes)} · repayments start: {link.repaymentTrigger}
        </p>
      </div>
    </div>
  );
}

function LoanTimeline({ loan, onStatement }: { loan?: LoanStatement; onStatement: () => void }) {
  if (!loan) return <p className="wm-body-text">Loan not found.</p>;
  return (
    <div className="wm-drawer-body">
      <div className="wm-amount-head"><span>Balance</span><strong className="wm-num">{kes(loan.balanceKes)}</strong><span className="wm-muted">{loan.contract}</span></div>
      {loan.id === LEGACY_LOAN.id && LEGACY_LOAN.linkage.kind === "legacy" ? (
        <p className="wm-note" style={{ marginTop: 0 }}><i className="bi bi-person-badge me-1" />{LEGACY_LOAN.linkage.note}</p>
      ) : null}
      <ol className="wm-timeline">
        {loan.events.map((event) => (
          <li key={`${event.date}-${event.label}`} className={`is-${event.kind}`}>
            <span className="wm-timeline__dot" />
            <div><strong>{event.label}</strong><small>{shortEAT(`${event.date}T09:00:00+03:00`)} · balance {kes(event.balanceKes)}</small></div>
            <span className="wm-num">{event.kind === "repayment" || event.kind === "settlement" ? "−" : "+"}{kes(event.amountKes)}</span>
          </li>
        ))}
      </ol>
      <button type="button" className="btn wm-btn wm-btn--primary w-100" onClick={onStatement}>Generate loan statement</button>
    </div>
  );
}

function MonthDetail({ month, onStatement }: { month?: MonthlyAccountStatement; onStatement: () => void }) {
  if (!month) return <p className="wm-body-text">Month not found.</p>;
  return (
    <div>
      <dl className="wm-review">
        <div><dt>Credits</dt><dd className="wm-pos">+{kes(month.creditsKes)}</dd></div>
        <div><dt>Debits</dt><dd className="wm-neg">−{kes(month.debitsKes)}</dd></div>
        <div><dt>Transactions</dt><dd>{month.txCount}</dd></div>
        <div className="is-total"><dt>Closing balance</dt><dd>{kes(month.closingKes)}</dd></div>
      </dl>
      <div className="wm-modal-actions"><Link className="btn wm-btn wm-btn--outline" to="/finance/account">Open F-4</Link><button type="button" className="btn wm-btn wm-btn--primary" onClick={onStatement}>Monthly statement</button></div>
    </div>
  );
}

function SosDetail({ row }: { row?: SosFundStatementRow }) {
  if (!row) return <p className="wm-body-text">Entry not found.</p>;
  return (
    <dl className="wm-review">
      <div><dt>Type</dt><dd>{row.kind === "claim" ? "Claim" : "Contribution"}</dd></div>
      <div><dt>Description</dt><dd>{row.label}</dd></div>
      <div><dt>Date</dt><dd>{shortEAT(`${row.date}T09:00:00+03:00`)}</dd></div>
      <div><dt>Amount</dt><dd className={row.kind === "claim" ? "wm-neg" : "wm-pos"}>{kes(row.amountKes)}</dd></div>
      <div className="is-total"><dt>Fund balance after</dt><dd>{kes(row.balanceKes)}</dd></div>
    </dl>
  );
}

function AccessLog({ events, selectedId }: { events: StatementAccessEvent[]; selectedId?: string }) {
  const list = selectedId ? events.filter((event) => event.id === selectedId) : events;
  return (
    <ul className="wm-list wm-list--plain">
      {list.map((event) => (
        <li key={event.id} className="wm-log-row">
          <strong>{event.action}</strong>
          <small>{event.actor} · {formatEAT(event.at)} EAT · {event.channel}</small>
          <span className="wm-mono">{event.ref} · {event.id}</span>
        </li>
      ))}
    </ul>
  );
}

function CompareView({ statements }: { statements: Statement[] }) {
  const [a, b] = statements;
  if (!a || !b) return <p className="wm-body-text">Two ready wallet statements are needed.</p>;
  return (
    <div className="table-responsive">
      <table className="table wm-table wm-table--compact">
        <thead><tr><th scope="col">Line</th><th scope="col">{a.periodLabel}</th><th scope="col">{b.periodLabel}</th><th scope="col">Change</th></tr></thead>
        <tbody>
          {a.lines.map((line, index) => {
            const other = b.lines[index]?.amountKes ?? 0;
            const diff = line.amountKes - other;
            return <tr key={line.label}><td>{line.label}</td><td className="wm-num">{kes(line.amountKes)}</td><td className="wm-num">{kes(other)}</td><td className={`wm-num ${diff >= 0 ? "wm-pos" : "wm-neg"}`}>{diff >= 0 ? "+" : "−"}{kes(Math.abs(diff))}</td></tr>;
          })}
        </tbody>
      </table>
      <motion.p className="wm-note" initial={{ opacity: 0 }} animate={{ opacity: 1 }}><i className="bi bi-info-circle" /> Compares the two latest ready wallet statements.</motion.p>
    </div>
  );
}
