"use client";

import Link from "@/compat/link";
import { useMemo, useState } from "react";
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
  type SortingState,
} from "@tanstack/react-table";
import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { CountUp } from "@/job-dashboard/components/ui/count-up";
import { useToast } from "@/job-dashboard/components/ui/toast";
import {
  AdvanceDetailDrawer,
  ApplyAdvanceWizard,
  CancelAdvanceModal,
  RepayAdvanceWizard,
  RestructureAdvanceWizard,
  SimulateDisburseModal,
  type AdvanceDrawerTab,
} from "@/job-dashboard/components/finance/advances-overlays";
import {
  AdvanceAuditModal,
  AdvanceReceiptModal,
  AdvancesFilterDrawer,
  AutoDeductModal,
  BoostLimitModal,
  ColumnPickerModal,
  DisputeAdvanceModal,
  EligibilityBreakdownModal,
  ExportAdvancesModal,
  FeeScheduleModal,
  GuardrailsPolicyModal,
  ProductCompareModal,
  QuickSimulatorModal,
} from "@/job-dashboard/components/finance/advances-extra-modals";
import { chipStyle, kes } from "@/job-dashboard/lib/format";
import {
  advanceStatusMeta,
  computeAdvanceQuote,
  type AdvanceAuditItem,
  type AdvanceProduct,
  type AdvanceProductKey,
  type AdvanceRecord,
  type AdvanceStatus,
  type AutoDeductConfig,
  type EligibilityProfile,
  type GuardrailRule,
  type LimitBoostItem,
} from "@/job-dashboard/data/advances";

const columnHelper = createColumnHelper<AdvanceRecord>();
type ColKey = "ref" | "product" | "amount" | "term" | "instalment" | "nextDue" | "balance" | "status";

const ALL_COLUMNS: { key: ColKey; label: string }[] = [
  { key: "ref", label: "Ref" },
  { key: "product", label: "Product" },
  { key: "amount", label: "Amount" },
  { key: "term", label: "Term" },
  { key: "instalment", label: "Instalment" },
  { key: "nextDue", label: "Next due (EAT)" },
  { key: "balance", label: "Balance" },
  { key: "status", label: "Status" },
];

function RingMeter({
  value,
  max = 100,
  size = 108,
  stroke = 10,
  colorVar = "--brand-purple",
  centerText,
  subText,
  ariaLabel,
}: {
  value: number;
  max?: number;
  size?: number;
  stroke?: number;
  colorVar?: string;
  centerText: string;
  subText?: string;
  ariaLabel: string;
}) {
  const pct = max > 0 ? Math.min(100, Math.max(0, (value / max) * 100)) : 0;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className="wm-ring" style={{ width: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={ariaLabel}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--surface-3)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={`var(${colorVar})`}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct / 100)}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          className="wm-ring-arc"
        />
        <text
          x={size / 2}
          y={subText ? size / 2 + 1 : size / 2 + 5}
          textAnchor="middle"
          style={{ fontFamily: "var(--font-numeric)", fontSize: size >= 100 ? "19px" : "14px", fontWeight: 700, fill: "var(--text-primary)" }}
        >
          {centerText}
        </text>
        {subText ? (
          <text
            x={size / 2}
            y={size / 2 + 16}
            textAnchor="middle"
            style={{ fontFamily: "var(--font-sans)", fontSize: "9.5px", fontWeight: 600, fill: "var(--text-tertiary)", textTransform: "uppercase", letterSpacing: "0.06em" }}
          >
            {subText}
          </text>
        ) : null}
      </svg>
    </div>
  );
}

export function AdvancesPage({
  eligibility,
  products,
  initialAdvances,
  initialAutoDeduct,
  guardrails,
  boostItems,
  utilizationChart,
  initialAudit,
  source,
  syncedAt,
}: {
  eligibility: EligibilityProfile;
  products: AdvanceProduct[];
  initialAdvances: AdvanceRecord[];
  initialAutoDeduct: AutoDeductConfig;
  guardrails: GuardrailRule[];
  boostItems: LimitBoostItem[];
  utilizationChart: { month: string; borrowedKes: number; repaidKes: number }[];
  initialAudit: AdvanceAuditItem[];
  source: "database" | "mock";
  syncedAt: string;
}) {
  const toast = useToast();
  const [advances, setAdvances] = useState<AdvanceRecord[]>(initialAdvances);
  const [autoDeduct, setAutoDeduct] = useState<AutoDeductConfig>(initialAutoDeduct);
  const [audit, setAudit] = useState<AdvanceAuditItem[]>(initialAudit);
  const [flashId, setFlashId] = useState<string | null>(null);
  const [newRowId, setNewRowId] = useState<string | null>(null);
  const [autoBusy, setAutoBusy] = useState(false);

  // S3 quick-start strip controls
  const [quickProdKey, setQuickProdKey] = useState<AdvanceProductKey>("quick-1m");
  const [quickAmt, setQuickAmt] = useState(50000);
  const [quickTerm, setQuickTerm] = useState(1);

  // S4 TanStack table state
  const [sorting, setSorting] = useState<SortingState>([]);
  const [searchText, setSearchText] = useState("");
  const [prodFilter, setProdFilter] = useState<AdvanceProductKey | "all">("all");
  const [statusFilters, setStatusFilters] = useState<AdvanceStatus[]>([]);
  const [channelFilter, setChannelFilter] = useState("all");
  const [visibleCols, setVisibleCols] = useState<ColKey[]>(["ref", "product", "amount", "term", "instalment", "nextDue", "balance", "status"]);

  // S5 inline spotlight selection
  const [spotlightId, setSpotlightId] = useState<string>(initialAdvances.find((a) => a.status === "repaying")?.id ?? initialAdvances[0]?.id ?? "");

  // 19 Overlay states
  const [applyWiz, setApplyWiz] = useState<{ open: boolean; productKey: AdvanceProductKey; amountKes?: number; termMonths?: number }>({
    open: false,
    productKey: "quick-1m",
  });
  const [drawerState, setDrawerState] = useState<{ advanceId: string | null; tab: AdvanceDrawerTab }>({ advanceId: null, tab: "summary" });
  const [repayState, setRepayState] = useState<{ advance: AdvanceRecord | null; amountKes?: number }>({ advance: null });
  const [restructureTarget, setRestructureTarget] = useState<AdvanceRecord | null>(null);
  const [disburseTarget, setDisburseTarget] = useState<AdvanceRecord | null>(null);
  const [cancelTarget, setCancelTarget] = useState<AdvanceRecord | null>(null);
  const [eligibilityOpen, setEligibilityOpen] = useState(false);
  const [simulatorOpen, setSimulatorOpen] = useState(false);
  const [compareOpen, setCompareOpen] = useState(false);
  const [feeProduct, setFeeProduct] = useState<AdvanceProduct | null>(null);
  const [autoDeductOpen, setAutoDeductOpen] = useState(false);
  const [receiptTarget, setReceiptTarget] = useState<AdvanceRecord | null>(null);
  const [filterOpen, setFilterOpen] = useState(false);
  const [colsOpen, setColsOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [guardrailsOpen, setGuardrailsOpen] = useState(false);
  const [disputeTarget, setDisputeTarget] = useState<AdvanceRecord | null>(null);
  const [boostOpen, setBoostOpen] = useState(false);
  const [auditTarget, setAuditTarget] = useState<AdvanceAuditItem | null>(null);

  const triggerFlash = (id: string, isNew = false) => {
    setFlashId(id);
    if (isNew) setNewRowId(id);
    window.setTimeout(() => setFlashId((cur) => (cur === id ? null : cur)), 950);
    if (isNew) window.setTimeout(() => setNewRowId((cur) => (cur === id ? null : cur)), 1200);
  };

  // Live eligibility & metrics
  const fundedAdvances = useMemo(
    () => advances.filter((a) => a.status === "disbursed" || a.status === "repaying" || a.status === "overdue"),
    [advances],
  );
  const pendingAdvances = useMemo(
    () => advances.filter((a) => a.status === "applied" || a.status === "approved"),
    [advances],
  );
  const fundedBalanceKes = useMemo(() => fundedAdvances.reduce((sum, a) => sum + a.balanceKes, 0), [fundedAdvances]);
  const availableLimitKes = Math.max(0, eligibility.grossCeilingKes - fundedBalanceKes);
  const overdueAdvance = fundedAdvances.find((a) => a.status === "overdue");
  const nextDueAdvance = overdueAdvance ?? fundedAdvances[0] ?? pendingAdvances[0];

  const quickProd = products.find((p) => p.key === quickProdKey) ?? products[1];
  const quickCap = Math.max(quickProd.minKes, Math.min(quickProd.eligibleMaxKes, availableLimitKes));
  const clampedQuickAmt = Math.min(Math.max(quickAmt, quickProd.minKes), quickCap);
  const quickQuote = computeAdvanceQuote(quickProd, clampedQuickAmt, quickTerm);

  const spotlight = advances.find((a) => a.id === spotlightId) ?? fundedAdvances[0] ?? advances[0];
  const drawerAdvance = advances.find((a) => a.id === drawerState.advanceId) ?? null;

  const filteredAdvances = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return advances.filter((row) => {
      if (prodFilter !== "all" && row.productKey !== prodFilter) return false;
      if (statusFilters.length > 0 && !statusFilters.includes(row.status)) return false;
      if (channelFilter !== "all" && row.channel !== channelFilter) return false;
      if (q && !`${row.ref} ${row.product} ${row.purpose} ${row.channel} ${row.ledgerRef}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [advances, prodFilter, statusFilters, channelFilter, searchText]);

  const columns = useMemo(() => {
    const has = (k: ColKey) => visibleCols.includes(k);
    const list = [];
    if (has("ref")) {
      list.push(
        columnHelper.accessor("ref", {
          header: "Ref",
          cell: ({ row }) => (
            <div>
              <div className="wm-num" style={{ fontWeight: 700, fontSize: "0.78rem" }}>{row.original.ref}</div>
              <div className="wm-muted wm-num" style={{ fontSize: "0.68rem" }}>{row.original.channel}</div>
            </div>
          ),
        }),
      );
    }
    if (has("product")) {
      list.push(
        columnHelper.accessor("product", {
          header: "Product",
          cell: ({ row }) => (
            <div>
              <div style={{ fontWeight: 600, fontSize: "0.8125rem" }}>{row.original.product}</div>
              <div className="wm-muted text-truncate" style={{ fontSize: "0.6875rem", maxWidth: 170 }}>{row.original.purpose}</div>
            </div>
          ),
        }),
      );
    }
    if (has("amount")) {
      list.push(
        columnHelper.accessor("amountKes", {
          header: "Amount",
          cell: (info) => <span className="wm-num" style={{ fontWeight: 600 }}>{kes(info.getValue())}</span>,
        }),
      );
    }
    if (has("term")) {
      list.push(
        columnHelper.accessor("termMonths", {
          header: "Term",
          cell: ({ row }) => <span className="wm-chip wm-chip--neutral">{row.original.termLabel}</span>,
        }),
      );
    }
    if (has("instalment")) {
      list.push(
        columnHelper.accessor("instalmentKes", {
          header: "Instalment",
          cell: (info) => <span className="wm-num">{kes(info.getValue())}</span>,
        }),
      );
    }
    if (has("nextDue")) {
      list.push(
        columnHelper.accessor("nextDue", {
          header: "Next due",
          cell: (info) => <span className="wm-num" style={{ fontSize: "0.75rem" }}>{info.getValue().replace(" · 07:00 EAT", "")}</span>,
        }),
      );
    }
    if (has("balance")) {
      list.push(
        columnHelper.accessor("balanceKes", {
          header: "Balance",
          cell: (info) => (
            <span className="wm-num" style={{ fontWeight: 700, color: info.getValue() > 0 ? "var(--text-primary)" : "var(--brand-secondary)" }}>
              {kes(info.getValue())}
            </span>
          ),
        }),
      );
    }
    if (has("status")) {
      list.push(
        columnHelper.accessor("status", {
          header: "Status",
          cell: ({ row }) => {
            const meta = advanceStatusMeta[row.original.status];
            return (
              <span className="wm-chip wm-chip--dot" style={chipStyle(meta.tone)}>
                {meta.label}
              </span>
            );
          },
        }),
      );
    }
    list.push(
      columnHelper.display({
        id: "actions",
        header: "Actions",
        enableSorting: false,
        cell: ({ row }) => {
          const item = row.original;
          const repayable = item.status === "disbursed" || item.status === "repaying" || item.status === "overdue";
          const pending = item.status === "applied" || item.status === "approved";
          return (
            <div className="d-flex flex-wrap gap-1 justify-content-end" onClick={(e) => e.stopPropagation()}>
              <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setDrawerState({ advanceId: item.id, tab: "summary" })}>
                View
              </button>
              {repayable ? (
                <>
                  <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => setRepayState({ advance: item })}>
                    Repay
                  </button>
                  <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => setRestructureTarget(item)}>
                    Restructure
                  </button>
                </>
              ) : pending ? (
                <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setDisburseTarget(item)}>
                  Disburse
                </button>
              ) : (
                <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => setReceiptTarget(item)}>
                  Receipt
                </button>
              )}
            </div>
          );
        },
      }),
    );
    return list;
  }, [visibleCols]);

  const table = useReactTable({
    data: filteredAdvances,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: 8 } },
  });

  const handleQuickAutoToggle = async () => {
    setAutoBusy(true);
    const nextEnabled = !autoDeduct.enabled;
    try {
      const response = await fetch("/api/finance/advances/auto-deduct", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          enabled: nextEnabled,
          primaryRail: autoDeduct.primaryRail,
          fallbackRail: autoDeduct.fallbackRail,
          reminderHoursBefore: autoDeduct.reminderHoursBefore,
          sweepOnPayday: autoDeduct.sweepOnPayday,
        }),
      });
      const payload = (await response.json()) as { ok: boolean; autoDeduct?: AutoDeductConfig; audit?: AdvanceAuditItem };
      if (payload.ok && payload.autoDeduct) {
        setAutoDeduct(payload.autoDeduct);
        if (payload.audit) setAudit((cur) => [payload.audit as AdvanceAuditItem, ...cur]);
        toast.push(`Auto-deduct ${nextEnabled ? "enabled" : "paused"} (SIMULATED).`, "success");
      }
    } catch {
      toast.push("Could not toggle auto-deduct.", "warn");
    } finally {
      setAutoBusy(false);
    }
  };

  const replaceAdvance = (updated: AdvanceRecord, auditEntry: AdvanceAuditItem, flash = true) => {
    setAdvances((cur) => cur.map((a) => (a.id === updated.id ? updated : a)));
    setAudit((cur) => [auditEntry, ...cur]);
    setSpotlightId(updated.id);
    if (flash) triggerFlash(updated.id);
  };

  const spotlightPie = spotlight
    ? [
        { name: "Repaid", value: Math.max(0, spotlight.repaidKes), color: "var(--brand-secondary)" },
        { name: "Balance", value: Math.max(0, spotlight.balanceKes), color: spotlight.status === "overdue" ? "var(--brand-danger)" : "var(--brand-purple)" },
      ]
    : [];

  return (
    <div className="page-fin-advances">
      {/* S1 — HEADER + ELIGIBILITY METER */}
      <section className="wm-section wm-reveal wm-adv-hero" aria-labelledby="f5-heading">
        <div className="wm-adv-hero-grid">
          <div style={{ minWidth: 0 }}>
            <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
              <span className="wm-label" style={{ color: "var(--brand-purple)" }}>F-5 · Advances &amp; quick loans</span>
              <span className="wm-chip wm-chip--dot" style={chipStyle("--brand-purple")}>{eligibility.tier}</span>
              <span className="wm-chip wm-chip--neutral">{source === "database" ? "Ledger-synced" : "Cached"} · {syncedAt.replace(" · ", " ")}</span>
            </div>
            <h1 id="f5-heading" className="wm-adv-headline">
              You can borrow up to{" "}
              <span className="wm-adv-ceiling">
                <CountUp value={availableLimitKes} prefix="KES " />
              </span>
            </h1>
            <p className="wm-muted mb-3" style={{ maxWidth: "56ch", fontSize: "0.875rem" }}>
              Calculated from {kes(eligibility.netSalaryKes)}/mo net salary, {kes(eligibility.normalLoanRepayKes)}/mo normal repayment, clean history, and {kes(eligibility.sosFundBalanceKes)} SOS reserve.
            </p>
            <div className="d-flex flex-wrap gap-2 mb-3">
              <button
                type="button"
                className="wm-btn wm-btn--purple"
                onClick={() => setApplyWiz({ open: true, productKey: quickProdKey, amountKes: clampedQuickAmt, termMonths: quickTerm })}
              >
                <i className="bi bi-lightning-charge-fill" aria-hidden="true" />
                Apply for advance
              </button>
              <button type="button" className="wm-btn wm-btn--outline" onClick={() => setSimulatorOpen(true)}>
                <i className="bi bi-calculator" aria-hidden="true" />
                Simulator
              </button>
              <button type="button" className="wm-btn wm-btn--outline" onClick={() => setEligibilityOpen(true)}>
                <i className="bi bi-speedometer2" aria-hidden="true" />
                Score details
              </button>
              <button type="button" className="wm-btn wm-btn--ghost" onClick={() => setBoostOpen(true)}>
                <i className="bi bi-graph-up-arrow" aria-hidden="true" />
                Boost limit
              </button>
            </div>
            <div className="d-flex flex-wrap gap-1">
              {eligibility.factors.map((f) => (
                <button
                  key={f.key}
                  type="button"
                  className="wm-chip"
                  style={{ ...chipStyle(f.tone), cursor: "pointer" }}
                  onClick={() => setEligibilityOpen(true)}
                >
                  {f.label}: {f.score}/{f.maxScore}
                </button>
              ))}
            </div>
          </div>

          <div className="wm-adv-meter-card">
            <RingMeter
              value={eligibility.score}
              max={100}
              size={112}
              stroke={10}
              colorVar="--brand-purple"
              centerText={`${eligibility.score}`}
              subText="of 100"
              ariaLabel={`Eligibility score ${eligibility.score} out of 100`}
            />
            <div className="flex-grow-1" style={{ minWidth: 0 }}>
              <div className="wm-label">Ceiling utilization</div>
              <div className="wm-num" style={{ fontWeight: 700, fontSize: "0.9375rem" }}>
                {kes(fundedBalanceKes)} / {kes(eligibility.grossCeilingKes)}
              </div>
              <div className="mt-2 mb-2" style={{ height: 7, borderRadius: 99, background: "var(--surface-3)", overflow: "hidden" }}>
                <div
                  style={{
                    height: "100%",
                    width: `${Math.min(100, Math.round((fundedBalanceKes / eligibility.grossCeilingKes) * 100))}%`,
                    background: "var(--brand-purple)",
                    transition: "width 400ms var(--ease-out)",
                  }}
                />
              </div>
              <div className="d-flex justify-content-between wm-muted wm-num" style={{ fontSize: "0.6875rem" }}>
                <span>{fundedAdvances.length}/{eligibility.maxActiveFunded} funded</span>
                <span>{kes(availableLimitKes)} free</span>
              </div>
            </div>
          </div>
        </div>

        <div className="wm-kpi-row mt-4">
          <div className="wm-kpi">
            <div className="wm-kpi-label">Available limit</div>
            <div className="wm-kpi-value" style={{ color: "var(--brand-purple)" }}>
              <CountUp value={availableLimitKes} prefix="KES " />
            </div>
            <div className="wm-kpi-note">Gross {kes(eligibility.grossCeilingKes)} ceiling</div>
          </div>
          <div className="wm-kpi">
            <div className="wm-kpi-label">Active funded</div>
            <div className="wm-kpi-value">
              <CountUp value={fundedAdvances.length} suffix={` / ${eligibility.maxActiveFunded}`} />
            </div>
            <div className="wm-kpi-note">{pendingAdvances.length} awaiting disburse</div>
          </div>
          <div className="wm-kpi">
            <div className="wm-kpi-label">Total balance</div>
            <div className="wm-kpi-value">
              <CountUp value={fundedBalanceKes} prefix="KES " />
            </div>
            <div className="wm-kpi-note">{overdueAdvance ? "1 in 5-day grace" : "All on schedule"}</div>
          </div>
          <div className="wm-kpi">
            <div className="wm-kpi-label">Next due</div>
            <div className="wm-kpi-value" style={{ color: overdueAdvance ? "var(--brand-danger)" : undefined }}>
              {nextDueAdvance ? <CountUp value={nextDueAdvance.status === "overdue" ? nextDueAdvance.balanceKes : nextDueAdvance.instalmentKes} prefix="KES " /> : "KES 0"}
            </div>
            <div className="wm-kpi-note">{nextDueAdvance ? nextDueAdvance.nextDue.replace(" · 07:00 EAT", "") : "Clear"}</div>
          </div>
        </div>
      </section>

      {/* S2 — ADVANCE PRODUCTS (4 cards) */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="f5-products">
        <div className="wm-section-head">
          <div>
            <h2 className="wm-section-title" id="f5-products">
              <i className="bi bi-grid-1x2-fill" aria-hidden="true" style={{ color: "var(--brand-purple)" }} />
              Advance products
            </h2>
            <p className="wm-section-sub">Zero early-repayment penalty and 5-day grace across every product.</p>
          </div>
          <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setCompareOpen(true)}>
            <i className="bi bi-columns-gap" aria-hidden="true" />
            Compare all 4
          </button>
        </div>

        <div className="row g-3 wm-stagger">
          {products.map((product) => {
            const cap = Math.min(product.eligibleMaxKes, availableLimitKes);
            const eligible = cap >= product.minKes && fundedAdvances.length < eligibility.maxActiveFunded;
            return (
              <div className="col-12 col-sm-6 col-xl-3" key={product.key}>
                <article className="wm-card p-3 h-100 d-flex flex-column wm-hover-lift wm-product-card" style={{ borderTopColor: `var(${product.tone})` }}>
                  <div className="d-flex align-items-center justify-content-between gap-2">
                    <span className="wm-prod-icon" style={{ color: `var(${product.tone})` }}>
                      <i className={`bi ${product.icon}`} aria-hidden="true" />
                    </span>
                    <span className="wm-chip wm-chip--dot" style={chipStyle(eligible ? "--brand-secondary" : "--brand-warning")}>
                      {eligible ? `Up to ${kes(cap)}` : "Cap reached"}
                    </span>
                  </div>
                  <h3 style={{ fontSize: "1rem", margin: "10px 0 2px" }}>{product.name}</h3>
                  <p className="wm-muted mb-2" style={{ fontSize: "0.75rem" }}>{product.tagline}</p>

                  <div className="wm-prod-specs my-2">
                    <div className="d-flex justify-content-between">
                      <span className="wm-muted">Rate / Fee</span>
                      <strong className="wm-num">{product.monthlyRatePct}%/mo · {product.flatFeePct}%</strong>
                    </div>
                    <div className="d-flex justify-content-between">
                      <span className="wm-muted">Term</span>
                      <strong className="wm-num">{product.termLabel}</strong>
                    </div>
                    <div className="d-flex justify-content-between">
                      <span className="wm-muted">Range</span>
                      <strong className="wm-num">{kes(product.minKes)}–{kes(product.maxKes)}</strong>
                    </div>
                    <div className="d-flex justify-content-between">
                      <span className="wm-muted">Speed</span>
                      <strong>{product.speedLabel}</strong>
                    </div>
                  </div>

                  <div className="wm-muted mb-3" style={{ fontSize: "0.6875rem" }}>
                    <i className="bi bi-check2 me-1" aria-hidden="true" style={{ color: "var(--brand-secondary)" }} />
                    {product.repayRule}
                  </div>

                  <div className="d-flex gap-1 mt-auto pt-2" style={{ borderTop: "1px solid var(--border-subtle)" }}>
                    <button
                      type="button"
                      className="wm-btn wm-btn--purple wm-btn--sm flex-grow-1"
                      onClick={() => setApplyWiz({ open: true, productKey: product.key, amountKes: Math.min(product.example.amountKes, Math.max(product.minKes, cap)), termMonths: product.example.termMonths })}
                    >
                      Apply <i className="bi bi-arrow-right" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      className="wm-btn wm-btn--outline wm-btn--sm"
                      onClick={() => setFeeProduct(product)}
                      aria-label={`View ${product.name} fee breakdown`}
                    >
                      Fees
                    </button>
                  </div>
                </article>
              </div>
            );
          })}
        </div>
      </section>

      {/* S3 — INTERACTIVE APPLY LAUNCHER (opens 6-step wizard) */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="f5-quick-apply">
        <div className="wm-section-head">
          <div>
            <h2 className="wm-section-title" id="f5-quick-apply">
              <i className="bi bi-sliders2" aria-hidden="true" style={{ color: "var(--brand-purple)" }} />
              Quick quote &amp; 6-step apply wizard
            </h2>
            <p className="wm-section-sub">Size your advance, preview exact repayment, then authorize with Wallet PIN + 2FA.</p>
          </div>
          <button
            type="button"
            className="wm-btn wm-btn--outline wm-btn--sm"
            onClick={() => {
              setQuickProdKey("quick-1m");
              setQuickAmt(Math.min(50000, availableLimitKes));
              setQuickTerm(1);
              toast.push("Loaded 50k in 1 month example (on 150k/mo salary).", "info");
            }}
          >
            <i className="bi bi-magic" aria-hidden="true" />
            Preset: 50k · 1 mo
          </button>
        </div>

        <div className="wm-quick-grid">
          <div className="wm-card p-3 d-flex flex-column gap-3">
            <div className="row g-2">
              <div className="col-12 col-sm-7">
                <label className="wm-label" htmlFor="qa-prod">Product</label>
                <select
                  id="qa-prod"
                  className="form-select mt-1"
                  value={quickProdKey}
                  onChange={(e) => {
                    const key = e.target.value as AdvanceProductKey;
                    setQuickProdKey(key);
                    const p = products.find((x) => x.key === key);
                    if (p && !p.termOptionsMonths.includes(quickTerm)) setQuickTerm(p.termOptionsMonths[0]);
                  }}
                >
                  {products.map((p) => <option key={p.key} value={p.key}>{p.name} ({p.termLabel})</option>)}
                </select>
              </div>
              <div className="col-12 col-sm-5">
                <label className="wm-label" htmlFor="qa-term">Term</label>
                <div id="qa-term" className="d-flex gap-1 mt-1">
                  {quickProd.termOptionsMonths.map((m) => (
                    <button
                      key={m}
                      type="button"
                      className={`wm-btn wm-btn--sm flex-grow-1 ${quickTerm === m ? "wm-btn--purple" : "wm-btn--outline"}`}
                      onClick={() => setQuickTerm(m)}
                    >
                      {m} mo
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div>
              <div className="d-flex justify-content-between align-items-baseline">
                <label className="wm-label" htmlFor="qa-slider">Borrow amount</label>
                <span className="wm-num" style={{ fontWeight: 700, fontSize: "1.0625rem" }}>{kes(clampedQuickAmt)}</span>
              </div>
              <input
                id="qa-slider"
                type="range"
                className="form-range mt-1"
                min={quickProd.minKes}
                max={quickCap}
                step={1000}
                value={clampedQuickAmt}
                onChange={(e) => setQuickAmt(Number(e.target.value))}
              />
              <div className="d-flex justify-content-between wm-muted wm-num" style={{ fontSize: "0.6875rem" }}>
                <span>{kes(quickProd.minKes)}</span>
                <span>Ceiling {kes(quickCap)}</span>
              </div>
            </div>
          </div>

          <div className="wm-quote-panel">
            <div className="wm-label" style={{ color: "var(--brand-accent)" }}>Instant quote · {quickProd.name}</div>
            <div className="wm-num mt-1" style={{ fontSize: "1.75rem", fontWeight: 700, color: "var(--text-on-primary)" }}>
              {kes(quickQuote.instalmentKes)}
              <span style={{ fontSize: "0.8125rem", fontWeight: 500, color: "var(--text-on-navy-muted)" }}> / mo × {quickQuote.termMonths}</span>
            </div>
            <div className="row g-2 mt-2" style={{ fontSize: "0.75rem", color: "var(--text-on-navy-soft)" }}>
              <div className="col-4"><div className="wm-label" style={{ color: "var(--text-on-navy-muted)" }}>Fee</div><strong className="wm-num">{kes(quickQuote.feeKes)}</strong></div>
              <div className="col-4"><div className="wm-label" style={{ color: "var(--text-on-navy-muted)" }}>Interest</div><strong className="wm-num">{kes(quickQuote.interestKes)}</strong></div>
              <div className="col-4"><div className="wm-label" style={{ color: "var(--text-on-navy-muted)" }}>Total</div><strong className="wm-num">{kes(quickQuote.totalRepayableKes)}</strong></div>
            </div>
            <div className="wm-num mt-2" style={{ fontSize: "0.75rem", color: "var(--text-on-navy-muted)" }}>
              First due: {quickQuote.firstDueDate}
            </div>
            <div className="d-flex flex-wrap gap-2 mt-3">
              <button
                type="button"
                className="wm-btn wm-btn--gold wm-btn--sm"
                onClick={() => setApplyWiz({ open: true, productKey: quickProdKey, amountKes: clampedQuickAmt, termMonths: quickTerm })}
              >
                Launch 6-step wizard <i className="bi bi-arrow-right" aria-hidden="true" />
              </button>
              <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setFeeProduct(quickProd)}>
                Fee breakdown
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* S4 — ACTIVE ADVANCES TABLE (TanStack Table v8 · 12 mocks) */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="f5-table">
        <div className="wm-section-head">
          <div>
            <h2 className="wm-section-title" id="f5-table">
              <i className="bi bi-table" aria-hidden="true" style={{ color: "var(--brand-primary)" }} />
              Advances &amp; quick loans ledger
            </h2>
            <p className="wm-section-sub">{filteredAdvances.length} of {advances.length} records · click any row for the 4-tab detail drawer.</p>
          </div>
          <div className="d-flex flex-wrap gap-2">
            <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setFilterOpen(true)}>
              <i className="bi bi-funnel" aria-hidden="true" />
              Filters
            </button>
            <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setColsOpen(true)}>
              <i className="bi bi-layout-three-columns" aria-hidden="true" />
              Columns
            </button>
            <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => setExportOpen(true)}>
              <i className="bi bi-download" aria-hidden="true" />
              Export
            </button>
          </div>
        </div>

        <div className="d-flex flex-wrap align-items-center gap-2 mb-3">
          <div className="position-relative flex-grow-1" style={{ minWidth: 200, maxWidth: 320 }}>
            <i className="bi bi-search position-absolute" aria-hidden="true" style={{ left: 11, top: 10, color: "var(--text-tertiary)", fontSize: "0.8125rem" }} />
            <input
              className="form-control"
              style={{ paddingLeft: 32 }}
              placeholder="Search ref, product, purpose…"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              aria-label="Search advances"
            />
          </div>
          {(["all", "applied", "approved", "disbursed", "repaying", "overdue", "settled"] as const).map((st) => {
            const active = st === "all" ? statusFilters.length === 0 : statusFilters.length === 1 && statusFilters[0] === st;
            return (
              <button
                key={st}
                type="button"
                className={`wm-btn wm-btn--sm ${active ? "wm-btn--navy" : "wm-btn--outline"}`}
                onClick={() => setStatusFilters(st === "all" ? [] : [st])}
              >
                {st === "all" ? "All" : advanceStatusMeta[st].label}
              </button>
            );
          })}
        </div>

        <div className="table-responsive">
          <table className="wm-table align-middle">
            <caption className="visually-hidden">Advances and quick loans with status and actions</caption>
            <thead>
              {table.getHeaderGroups().map((hg) => (
                <tr key={hg.id}>
                  {hg.headers.map((header) => (
                    <th key={header.id} scope="col">
                      {header.column.getCanSort() ? (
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
              {table.getRowModel().rows.map((row) => {
                const isFlash = flashId === row.original.id;
                const isNew = newRowId === row.original.id;
                return (
                  <tr
                    key={row.id}
                    className={`${isFlash ? "wm-flash-posted " : ""}${isNew ? "wm-row-in " : ""}wm-adv-row`}
                    onClick={() => {
                      setSpotlightId(row.original.id);
                      setDrawerState({ advanceId: row.original.id, tab: "summary" });
                    }}
                  >
                    {row.getVisibleCells().map((cell) => (
                      <td key={cell.id} data-label={typeof cell.column.columnDef.header === "string" ? cell.column.columnDef.header : ""}>
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </td>
                    ))}
                  </tr>
                );
              })}
              {filteredAdvances.length === 0 ? (
                <tr>
                  <td colSpan={columns.length} data-label="">
                    <div className="text-center py-4">
                      <p className="mb-2 wm-muted">No advances match those filters.</p>
                      <button
                        type="button"
                        className="wm-btn wm-btn--primary wm-btn--sm"
                        onClick={() => {
                          setSearchText("");
                          setProdFilter("all");
                          setStatusFilters([]);
                          setChannelFilter("all");
                        }}
                      >
                        Reset filters
                      </button>
                    </div>
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>

        <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mt-3">
          <span className="wm-muted wm-num" style={{ fontSize: "0.75rem" }}>
            Page {table.getState().pagination.pageIndex + 1} of {Math.max(1, table.getPageCount())} · {filteredAdvances.length} rows
          </span>
          <div className="d-flex gap-2">
            <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" disabled={!table.getCanPreviousPage()} onClick={() => table.previousPage()}>
              <i className="bi bi-chevron-left" aria-hidden="true" /> Prev
            </button>
            <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" disabled={!table.getCanNextPage()} onClick={() => table.nextPage()}>
              Next <i className="bi bi-chevron-right" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      {/* S5 — ADVANCE DETAIL SPOTLIGHT (4-tab drawer shortcuts) */}
      {spotlight ? (
        <section className="wm-section wm-reveal mt-3" aria-labelledby="f5-spotlight">
          <div className="wm-section-head">
            <div>
              <h2 className="wm-section-title" id="f5-spotlight">
                <i className="bi bi-layout-sidebar-inset-reverse" aria-hidden="true" style={{ color: "var(--brand-purple)" }} />
                Active spotlight · {spotlight.ref}
              </h2>
              <p className="wm-section-sub">Inspect Summary, Schedule, Repayments, or Audit inside the detail drawer.</p>
            </div>
            <div className="d-flex flex-wrap gap-1">
              {(["summary", "schedule", "repayments", "audit"] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  className="wm-btn wm-btn--outline wm-btn--sm"
                  onClick={() => setDrawerState({ advanceId: spotlight.id, tab })}
                >
                  {tab.charAt(0).toUpperCase() + tab.slice(1)}
                </button>
              ))}
            </div>
          </div>

          <div className={`row g-3 align-items-center${flashId === spotlight.id ? " wm-flash-posted" : ""}`}>
            <div className="col-12 col-md-4 col-lg-3">
              <div style={{ width: "100%", height: 150 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={spotlightPie} dataKey="value" nameKey="name" innerRadius={42} outerRadius={64} paddingAngle={2}>
                      {spotlightPie.map((entry) => <Cell key={entry.name} fill={entry.color} />)}
                    </Pie>
                    <Tooltip formatter={(val: number) => [kes(val), ""]} contentStyle={{ fontSize: "0.75rem", borderRadius: 10 }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
            <div className="col-12 col-md-8 col-lg-9">
              <div className="d-flex flex-wrap align-items-center gap-2 mb-2">
                <strong style={{ fontSize: "1rem" }}>{spotlight.product}</strong>
                <span className="wm-chip wm-chip--dot" style={chipStyle(advanceStatusMeta[spotlight.status].tone)}>
                  {advanceStatusMeta[spotlight.status].label}
                </span>
                <span className="wm-chip wm-chip--neutral">{spotlight.ledgerRef}</span>
              </div>
              <div className="row g-2">
                <div className="col-6 col-sm-3"><div className="wm-label">Principal</div><div className="wm-num" style={{ fontWeight: 700 }}>{kes(spotlight.amountKes)}</div></div>
                <div className="col-6 col-sm-3"><div className="wm-label">Repaid</div><div className="wm-num" style={{ fontWeight: 700, color: "var(--brand-secondary)" }}>{kes(spotlight.repaidKes)}</div></div>
                <div className="col-6 col-sm-3"><div className="wm-label">Balance</div><div className="wm-num" style={{ fontWeight: 700 }}>{kes(spotlight.balanceKes)}</div></div>
                <div className="col-6 col-sm-3"><div className="wm-label">Next due</div><div className="wm-num" style={{ fontSize: "0.8125rem", fontWeight: 600 }}>{spotlight.nextDue.replace(" · 07:00 EAT", "")}</div></div>
              </div>
            </div>
          </div>
        </section>
      ) : null}

      {/* S6 — REPAY FLOW */}
      <section id="s6-repay" className="wm-section wm-reveal mt-3" aria-labelledby="f5-repay">
        <div className="wm-section-head">
          <div>
            <h2 className="wm-section-title" id="f5-repay">
              <i className="bi bi-cash-coin" aria-hidden="true" style={{ color: "var(--brand-secondary)" }} />
              Quick repay
            </h2>
            <p className="wm-section-sub">Instant ledger credit with Wallet PIN confirmation — zero early settlement fee.</p>
          </div>
          <Link href="/finance/repayment" className="wm-btn wm-btn--ghost wm-btn--sm">
            Main loan plan (F-3) <i className="bi bi-arrow-right" aria-hidden="true" />
          </Link>
        </div>

        {fundedAdvances.length === 0 ? (
          <div className="p-4 text-center wm-card" style={{ background: "var(--surface-2)" }}>
            <i className="bi bi-check-circle-fill" style={{ color: "var(--brand-secondary)", fontSize: "1.4rem" }} aria-hidden="true" />
            <p className="mb-0 mt-1 wm-muted">No open advance balances — full borrowing limit unlocked.</p>
          </div>
        ) : (
          <div className="row g-3">
            {fundedAdvances.map((adv) => {
              const pct = Math.round((adv.repaidKes / Math.max(1, adv.totalRepayableKes)) * 100);
              const isOver = adv.status === "overdue";
              return (
                <div className="col-12 col-lg-4" key={adv.id}>
                  <div className={`wm-card p-3 h-100 d-flex flex-column${isOver ? " wm-adv-overdue" : ""}${flashId === adv.id ? " wm-flash-posted" : ""}`}>
                    <div className="d-flex align-items-center gap-3">
                      <RingMeter
                        value={pct}
                        size={72}
                        stroke={7}
                        colorVar={isOver ? "--brand-danger" : "--brand-secondary"}
                        centerText={`${pct}%`}
                        ariaLabel={`${adv.ref} ${pct}% repaid`}
                      />
                      <div style={{ minWidth: 0 }}>
                        <div className="wm-num" style={{ fontSize: "0.75rem", fontWeight: 700 }}>{adv.ref}</div>
                        <div style={{ fontWeight: 600, fontSize: "0.875rem" }}>{adv.product}</div>
                        <div className="wm-num" style={{ fontWeight: 700, color: isOver ? "var(--brand-danger)" : "var(--text-primary)" }}>
                          {kes(adv.balanceKes)} left
                        </div>
                        <div className="wm-muted wm-num" style={{ fontSize: "0.6875rem" }}>
                          {isOver ? `Grace day ${adv.daysOverdue ?? 2} of 5 · KES 0 fee` : `Due ${adv.nextDue.replace(" · 07:00 EAT", "")}`}
                        </div>
                      </div>
                    </div>
                    <div className="d-flex flex-wrap gap-1 mt-3 pt-2" style={{ borderTop: "1px solid var(--border-subtle)" }}>
                      <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => setRepayState({ advance: adv, amountKes: adv.balanceKes })}>
                        Clear {kes(adv.balanceKes)}
                      </button>
                      {adv.balanceKes > 5000 ? (
                        <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setRepayState({ advance: adv, amountKes: 5000 })}>
                          KES 5,000
                        </button>
                      ) : null}
                      <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm ms-auto" onClick={() => setRestructureTarget(adv)}>
                        Extend
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* S7 — AUTO-DEDUCT TOGGLE */}
      <section id="s7-autodeduct" className="wm-section wm-reveal mt-3" aria-labelledby="f5-auto">
        <div className="wm-autodeduct-band">
          <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
            <div>
              <div className="d-flex flex-wrap align-items-center gap-2">
                <h2 className="wm-section-title mb-0" id="f5-auto">
                  <i className="bi bi-arrow-repeat" aria-hidden="true" style={{ color: "var(--brand-purple)" }} />
                  Auto-deduct on due date
                </h2>
                <span className="wm-chip wm-chip--dot" style={chipStyle(autoDeduct.enabled ? "--brand-secondary" : "--brand-warning")}>
                  {autoDeduct.enabled ? "Active" : "Paused"}
                </span>
                <span className="wm-sim-badge">SIMULATED</span>
              </div>
              <p className="wm-muted mb-0 mt-1" style={{ fontSize: "0.8125rem" }}>
                Primary: <strong>{autoDeduct.primaryRail}</strong> · Fallback: <strong>{autoDeduct.fallbackRail}</strong> · Remind {autoDeduct.reminderHoursBefore}h prior · Last run {autoDeduct.lastRunAt}.
              </p>
            </div>
            <div className="d-flex flex-wrap align-items-center gap-2">
              <button
                type="button"
                className={`wm-switch-btn${autoDeduct.enabled ? " wm-switch-btn--on" : ""}`}
                onClick={() => void handleQuickAutoToggle()}
                disabled={autoBusy}
                aria-pressed={autoDeduct.enabled}
              >
                <span className="wm-switch-knob" />
                <span>{autoDeduct.enabled ? "On" : "Off"}</span>
              </button>
              <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setAutoDeductOpen(true)}>
                <i className="bi bi-sliders" aria-hidden="true" />
                Configure rails
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* S8 — HISTORY + GUARDRAILS + AUDIT */}
      <section className="wm-section wm-reveal mt-3" aria-labelledby="f5-guardrails">
        <div className="wm-section-head">
          <div>
            <h2 className="wm-section-title" id="f5-guardrails">
              <i className="bi bi-shield-check" aria-hidden="true" style={{ color: "var(--brand-primary)" }} />
              History, guardrails &amp; audit
            </h2>
            <p className="wm-section-sub">6-month advance flow, responsible lending caps, and immutable EAT audit log.</p>
          </div>
          <div className="d-flex flex-wrap gap-2">
            <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setGuardrailsOpen(true)}>
              Policy rules
            </button>
            <Link href="/finance/transactions" className="wm-btn wm-btn--ghost wm-btn--sm">
              Full ledger (F-2) <i className="bi bi-arrow-right" aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div className="row g-3 mb-3">
          <div className="col-12 col-lg-5">
            <div className="wm-card p-3 h-100">
              <div className="wm-label mb-1">6-month borrowed vs repaid</div>
              <div style={{ width: "100%", height: 196 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={utilizationChart} margin={{ top: 8, right: 6, bottom: 0, left: -18 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--surface-3)" vertical={false} />
                    <XAxis dataKey="month" tick={{ fontSize: 11, fill: "var(--text-tertiary)" }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: "var(--text-tertiary)" }} axisLine={false} tickLine={false} />
                    <Tooltip formatter={(val: number, name: string) => [kes(val), name === "borrowedKes" ? "Borrowed" : "Repaid"]} contentStyle={{ fontSize: "0.75rem", borderRadius: 10 }} />
                    <Bar dataKey="borrowedKes" fill="var(--brand-purple)" radius={[4, 4, 0, 0]} maxBarSize={18} />
                    <Bar dataKey="repaidKes" fill="var(--brand-secondary)" radius={[4, 4, 0, 0]} maxBarSize={18} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div className="col-12 col-lg-7">
            <div className="row g-2 h-100">
              {guardrails.map((rule) => (
                <div className="col-12 col-sm-6" key={rule.id}>
                  <button type="button" className="wm-card p-3 h-100 w-100 text-start wm-hover-lift" onClick={() => setGuardrailsOpen(true)} style={{ cursor: "pointer" }}>
                    <div className="d-flex align-items-center gap-2">
                      <i className={`bi ${rule.icon}`} aria-hidden="true" style={{ color: "var(--brand-purple)" }} />
                      <strong style={{ fontSize: "0.8125rem" }}>{rule.title}</strong>
                    </div>
                    <div className="d-flex align-items-center gap-2 mt-1">
                      <span className="wm-num" style={{ fontWeight: 700, fontSize: "0.8125rem" }}>{rule.limit}</span>
                      <span className="wm-chip wm-chip--dot ms-auto" style={chipStyle(rule.status === "ok" ? "--brand-secondary" : rule.status === "watch" ? "--brand-warning" : "--brand-primary")}>
                        {rule.status}
                      </span>
                    </div>
                    <div className="wm-muted mt-1" style={{ fontSize: "0.6875rem" }}>{rule.detail}</div>
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="wm-label mb-1">Audit trail · {audit.length} events</div>
        <div className="table-responsive">
          <table className="wm-table align-middle">
            <caption className="visually-hidden">Advance history and audit trail</caption>
            <thead>
              <tr>
                <th scope="col">When (EAT)</th>
                <th scope="col">Action</th>
                <th scope="col">Ref</th>
                <th scope="col">Actor</th>
                <th scope="col">Detail</th>
                <th scope="col">View</th>
              </tr>
            </thead>
            <tbody>
              {audit.slice(0, 10).map((entry) => (
                <tr key={entry.id}>
                  <td data-label="When (EAT)" className="wm-num" style={{ fontSize: "0.75rem" }}>{entry.at}</td>
                  <td data-label="Action" style={{ fontWeight: 600, fontSize: "0.8125rem" }}>{entry.action}</td>
                  <td data-label="Ref" className="wm-num" style={{ fontSize: "0.75rem" }}>{entry.ref}</td>
                  <td data-label="Actor" style={{ fontSize: "0.75rem" }}>{entry.actor}</td>
                  <td data-label="Detail" className="wm-muted" style={{ fontSize: "0.75rem" }}>{entry.detail}</td>
                  <td data-label="View">
                    <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setAuditTarget(entry)}>Open</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Quick cross-dashboard & demo auth navigation strip */}
        <div className="wm-nav-strip mt-3">
          <span className="wm-label" style={{ color: "var(--text-on-navy-muted)" }}>Quick links</span>
          <Link href="/finance" className="wm-btn wm-btn--outline wm-btn--sm">F-1 Overview</Link>
          <Link href="/finance/account" className="wm-btn wm-btn--outline wm-btn--sm">F-4 Virtual account</Link>
          <Link href="/finance/wallet" className="wm-btn wm-btn--outline wm-btn--sm">F-6 Wallet</Link>
          <Link href="/finance/sos-fund" className="wm-btn wm-btn--outline wm-btn--sm">F-11 SOS fund</Link>
          <Link href="/app/employers" className="wm-btn wm-btn--outline wm-btn--sm">Jobs dashboard</Link>
          <Link href="/auth/signin" className="wm-btn wm-btn--gold wm-btn--sm ms-auto">
            <i className="bi bi-box-arrow-in-right" aria-hidden="true" />
            Auth &amp; demo logins
          </Link>
        </div>
      </section>

      {/* ————— 19 OVERLAYS (wizards, drawers, large/medium/small modals) ————— */}
      <ApplyAdvanceWizard
        open={applyWiz.open}
        onClose={() => setApplyWiz((cur) => ({ ...cur, open: false }))}
        products={products}
        availableLimitKes={availableLimitKes}
        activeFundedCount={fundedAdvances.length}
        maxActiveFunded={eligibility.maxActiveFunded}
        initialProductKey={applyWiz.productKey}
        initialAmountKes={applyWiz.amountKes}
        initialTermMonths={applyWiz.termMonths}
        onApplied={(advance, auditEntry) => {
          setAdvances((cur) => [advance, ...cur]);
          setAudit((cur) => [auditEntry, ...cur]);
          setSpotlightId(advance.id);
          triggerFlash(advance.id, true);
        }}
      />

      <AdvanceDetailDrawer
        open={Boolean(drawerAdvance)}
        advance={drawerAdvance}
        initialTab={drawerState.tab}
        onClose={() => setDrawerState((cur) => ({ ...cur, advanceId: null }))}
        onRepay={(adv) => {
          setDrawerState((cur) => ({ ...cur, advanceId: null }));
          setRepayState({ advance: adv });
        }}
        onRestructure={(adv) => {
          setDrawerState((cur) => ({ ...cur, advanceId: null }));
          setRestructureTarget(adv);
        }}
        onSimulateDisburse={(adv) => {
          setDrawerState((cur) => ({ ...cur, advanceId: null }));
          setDisburseTarget(adv);
        }}
        onCancel={(adv) => {
          setDrawerState((cur) => ({ ...cur, advanceId: null }));
          setCancelTarget(adv);
        }}
        onReceipt={(adv) => setReceiptTarget(adv)}
        onDispute={(adv) => setDisputeTarget(adv)}
      />

      <RepayAdvanceWizard
        open={Boolean(repayState.advance)}
        advance={repayState.advance}
        initialAmountKes={repayState.amountKes}
        onClose={() => setRepayState({ advance: null })}
        onRepaid={(updated, _txRef, auditEntry) => replaceAdvance(updated, auditEntry, true)}
      />

      <RestructureAdvanceWizard
        open={Boolean(restructureTarget)}
        advance={restructureTarget}
        onClose={() => setRestructureTarget(null)}
        onRestructured={(updated, auditEntry) => replaceAdvance(updated, auditEntry, true)}
      />

      <SimulateDisburseModal
        open={Boolean(disburseTarget)}
        advance={disburseTarget}
        onClose={() => setDisburseTarget(null)}
        onUpdated={(updated, auditEntry, disbursed) => replaceAdvance(updated, auditEntry, disbursed)}
      />

      <CancelAdvanceModal
        open={Boolean(cancelTarget)}
        advance={cancelTarget}
        onClose={() => setCancelTarget(null)}
        onCancelled={(updated, auditEntry) => replaceAdvance(updated, auditEntry, false)}
      />

      <EligibilityBreakdownModal
        open={eligibilityOpen}
        onClose={() => setEligibilityOpen(false)}
        eligibility={eligibility}
        fundedBalanceKes={fundedBalanceKes}
        availableLimitKes={availableLimitKes}
        onOpenBoost={() => setBoostOpen(true)}
      />

      <QuickSimulatorModal
        open={simulatorOpen}
        onClose={() => setSimulatorOpen(false)}
        products={products}
        defaultSalaryKes={eligibility.netSalaryKes}
        defaultObligationKes={eligibility.normalLoanRepayKes}
        onApplyFromSim={(productKey, amountKes, termMonths) => setApplyWiz({ open: true, productKey, amountKes, termMonths })}
      />

      <ProductCompareModal
        open={compareOpen}
        onClose={() => setCompareOpen(false)}
        products={products}
        onPick={(productKey) => setApplyWiz({ open: true, productKey })}
      />

      <FeeScheduleModal open={Boolean(feeProduct)} onClose={() => setFeeProduct(null)} product={feeProduct} />

      <AutoDeductModal
        open={autoDeductOpen}
        onClose={() => setAutoDeductOpen(false)}
        config={autoDeduct}
        onSaved={(next, auditEntry) => {
          setAutoDeduct(next);
          setAudit((cur) => [auditEntry, ...cur]);
        }}
      />

      <AdvanceReceiptModal open={Boolean(receiptTarget)} advance={receiptTarget} onClose={() => setReceiptTarget(null)} />

      <AdvancesFilterDrawer
        open={filterOpen}
        onClose={() => setFilterOpen(false)}
        product={prodFilter}
        statuses={statusFilters}
        channel={channelFilter}
        onChange={(vals) => {
          setProdFilter(vals.product);
          setStatusFilters(vals.statuses);
          setChannelFilter(vals.channel);
        }}
        onReset={() => {
          setProdFilter("all");
          setStatusFilters([]);
          setChannelFilter("all");
          setSearchText("");
        }}
        resultCount={filteredAdvances.length}
      />

      <ColumnPickerModal
        open={colsOpen}
        onClose={() => setColsOpen(false)}
        columns={ALL_COLUMNS}
        visible={visibleCols}
        onToggle={(key) => {
          const k = key as ColKey;
          setVisibleCols((cur) => (cur.includes(k) ? (cur.length > 2 ? cur.filter((x) => x !== k) : cur) : [...cur, k]));
        }}
      />

      <ExportAdvancesModal open={exportOpen} onClose={() => setExportOpen(false)} count={filteredAdvances.length} />

      <GuardrailsPolicyModal open={guardrailsOpen} onClose={() => setGuardrailsOpen(false)} rules={guardrails} />

      <DisputeAdvanceModal open={Boolean(disputeTarget)} advance={disputeTarget} onClose={() => setDisputeTarget(null)} />

      <BoostLimitModal
        open={boostOpen}
        onClose={() => setBoostOpen(false)}
        items={boostItems}
        onClearOverdue={() => {
          if (overdueAdvance) setRepayState({ advance: overdueAdvance, amountKes: overdueAdvance.balanceKes });
          else toast.push("Overdue advance already cleared.", "success");
        }}
      />

      <AdvanceAuditModal open={Boolean(auditTarget)} entry={auditTarget} onClose={() => setAuditTarget(null)} />
    </div>
  );
}
