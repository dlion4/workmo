import pageStyles from "@/finance-dashboard/styles/pages/fin-sos-fund.css-text";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate, useRouterState } from "@/finance-dashboard/router";
import {
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table";
import type { ColumnDef, SortingState } from "@tanstack/react-table";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { z } from "zod/v3";
import { Overlay } from "@/finance-dashboard/components/Overlay";
import { useToast } from "@/finance-dashboard/components/ToastProvider";
import { SosClaimPreviewWizard, SosEnrollWizard, SosTopUpWizard } from "@/finance-dashboard/components/finance/SosFundFlows";
import { formatEAT, kes, shortEAT } from "@/finance-dashboard/data/format";
import {
  exportSosFundRecords,
  getSosFundDashboard,
  pauseOrResumeSosMandate,
  retrySosContribution,
  saveSosMandate,
  topUpSosFund,
  triggerSimulatedSosClaim,
  updateEmergencyContact,
} from "@/finance-dashboard/services/sosFund";
import type {
  SosCadence,
  SosClaimRecord,
  SosContribution,
  SosCoverageStatus,
  SosFundDashboardData,
  SosFundingSource,
  SosTierSpec,
} from "@/finance-dashboard/types/finance";

const sosQueryKey = ["finance", "sos-fund-dashboard"] as const;

type OverlayKind =
  | "enroll"
  | "topup"
  | "claim-wizard"
  | "pause"
  | "contrib-detail"
  | "contrib-receipt"
  | "contrib-retry"
  | "claim-detail"
  | "tier-matrix"
  | "calculator"
  | "nok"
  | "policy"
  | "certificate"
  | "audit"
  | "export"
  | "help"
  | "support";

const validOverlays = new Set<OverlayKind>([
  "enroll",
  "topup",
  "claim-wizard",
  "pause",
  "contrib-detail",
  "contrib-receipt",
  "contrib-retry",
  "claim-detail",
  "tier-matrix",
  "calculator",
  "nok",
  "policy",
  "certificate",
  "audit",
  "export",
  "help",
  "support",
]);

function saveCsv(fileName: string, content: string) {
  const url = URL.createObjectURL(new Blob([content], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}

function useCountUp(target: number) {
  const [val, setVal] = useState(0);
  const currentRef = useRef(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      currentRef.current = target;
      setVal(target);
      return;
    }
    const from = currentRef.current;
    const delta = target - from;
    const start = performance.now();
    let frame = 0;
    const step = (now: number) => {
      const p = Math.min((now - start) / 900, 1);
      const next = Math.round(from + delta * (1 - Math.pow(1 - p, 3)));
      currentRef.current = next;
      setVal(next);
      if (p < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [target]);
  return val;
}

function AnimatedKes({ value }: { value: number }) {
  return <span className="wm-num">{kes(useCountUp(value))}</span>;
}

function CoverageChip({ status }: { status: SosCoverageStatus }) {
  const label = status === "active" ? "Coverage active" : status === "grace" ? "30-day grace" : "Coverage inactive";
  return (
    <span className={`wm-cov-chip wm-cov-chip--${status}`}>
      <span className={`wm-cov-chip__dot ${status === "active" ? "wm-pulse" : ""}`} aria-hidden="true" />
      {label}
    </span>
  );
}

function ContribStatusBadge({ status }: { status: SosContribution["status"] }) {
  const icon = status === "posted" ? "bi-check2-circle" : status === "pending" ? "bi-hourglass-split" : "bi-x-circle";
  return (
    <span className={`wm-badge wm-badge--${status}`}>
      <i className={`bi ${icon}`} aria-hidden="true" />
      {status[0].toUpperCase() + status.slice(1)}
    </span>
  );
}

export function FinanceSosFundPage() {
  useEffect(() => {
    const style = document.createElement("style");
    style.dataset.pageStyle = "fin-sos-fund";
    style.textContent = pageStyles;
    document.head.appendChild(style);
    return () => style.remove();
  }, []);


  const rootRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { notify } = useToast();

  const searchStr = useRouterState({ select: (state) => state.location.searchStr });
  const activeSearch = useMemo(() => {
    const params = new URLSearchParams(searchStr);
    const raw = params.get("overlay") as OverlayKind | null;
    return {
      overlay: raw && validOverlays.has(raw) ? raw : null,
      id: params.get("id") ?? undefined,
    };
  }, [searchStr]);

  const setOverlayUrl = useCallback(
    (overlay: OverlayKind | null, id?: string) => {
      void navigate({
        to: "/finance/sos-fund",
        search: overlay ? (id ? { overlay, id } : { overlay }) : {},
        replace: false,
      });
    },
    [navigate],
  );

  const [coverageTab, setCoverageTab] = useState<"curve" | "pillars">("curve");
  const [contribFilter, setContribFilter] = useState<"all" | SosContribution["status"]>("all");
  const [claimTab, setClaimTab] = useState<"all" | "settled" | "in-review">("all");
  const [search, setSearch] = useState("");
  const [sorting, setSorting] = useState<SortingState>([{ id: "date", desc: true }]);
  const [flashRowId, setFlashRowId] = useState<string | null>(null);

  // Quick S3 inline configurator state
  const [draftAmount, setDraftAmount] = useState(1_500);
  const [draftCadence, setDraftCadence] = useState<SosCadence>("monthly");
  const [draftSource, setDraftSource] = useState<SosFundingSource>("wallet");
  const [draftStart, setDraftStart] = useState("2027-01-01");
  const [enrollPrefill, setEnrollPrefill] = useState<{ amount?: number; cadence?: SosCadence }>({});

  const { data, isPending, isError, refetch } = useQuery({
    queryKey: sosQueryKey,
    queryFn: getSosFundDashboard,
  });

  useEffect(() => {
    if (!data) return;
    setDraftAmount(data.mandate.amountKes);
    setDraftCadence(data.mandate.cadence);
    setDraftSource(data.mandate.source);
  }, [data]);

  // IntersectionObserver reveal-on-scroll per §2.3
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const nodes = Array.from(root.querySelectorAll<HTMLElement>(".wm-reveal"));
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) {
      nodes.forEach((n) => n.classList.add("is-visible"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08 },
    );
    nodes.forEach((n) => io.observe(n));
    return () => io.disconnect();
  }, [data]);

  const refreshData = () => void queryClient.invalidateQueries({ queryKey: sosQueryKey });

  const mandateMutation = useMutation({
    mutationFn: saveSosMandate,
    onSuccess: (mandate) => {
      queryClient.setQueryData<SosFundDashboardData>(sosQueryKey, (cur) =>
        cur ? { ...cur, mandate, summary: { ...cur.summary, status: mandate.status } } : cur,
      );
      refreshData();
      setOverlayUrl(null);
      notify(`SOS mandate set to ${kes(mandate.amountKes)} (${mandate.cadence}) — SIMULATED.`, "success");
    },
    onError: (err) => notify(err instanceof Error ? err.message : "Could not save mandate.", "danger"),
  });

  const pauseMutation = useMutation({
    mutationFn: pauseOrResumeSosMandate,
    onSuccess: (res) => {
      queryClient.setQueryData<SosFundDashboardData>(sosQueryKey, (cur) =>
        cur ? { ...cur, mandate: res.mandate, summary: { ...cur.summary, status: res.status } } : cur,
      );
      refreshData();
      setOverlayUrl(null);
      notify(
        res.status === "active"
          ? "SOS coverage mandate resumed."
          : res.status === "grace"
            ? "Mandate paused · 30-day grace protection active."
            : "SOS coverage set to inactive.",
        res.status === "active" ? "success" : "warning",
      );
    },
    onError: (err) => notify(err instanceof Error ? err.message : "Status update failed.", "danger"),
  });

  const topUpMutation = useMutation({
    mutationFn: topUpSosFund,
    onSuccess: (row) => {
      refreshData();
      setFlashRowId(row.id);
      window.setTimeout(() => setFlashRowId(null), 900);
      notify(`${row.id} · ${kes(row.amountKes)} boost posted (SIMULATED).`, "success");
    },
    onError: (err) => notify(err instanceof Error ? err.message : "Top-up failed.", "danger"),
  });

  const retryMutation = useMutation({
    mutationFn: retrySosContribution,
    onSuccess: (row) => {
      refreshData();
      setOverlayUrl(null);
      setFlashRowId(row.id);
      window.setTimeout(() => setFlashRowId(null), 900);
      notify(`${row.id} retried and posted to SOS ledger (SIMULATED).`, "success");
    },
    onError: (err) => notify(err instanceof Error ? err.message : "Retry failed.", "danger"),
  });

  const nokMutation = useMutation({
    mutationFn: updateEmergencyContact,
    onSuccess: (mandate) => {
      queryClient.setQueryData<SosFundDashboardData>(sosQueryKey, (cur) => (cur ? { ...cur, mandate } : cur));
      refreshData();
      setOverlayUrl(null);
      notify(`Emergency contact updated: ${mandate.emergencyContactName}.`, "success");
    },
    onError: (err) => notify(err instanceof Error ? err.message : "Could not update contact.", "danger"),
  });

  const claimMutation = useMutation({
    mutationFn: triggerSimulatedSosClaim,
    onSuccess: (claim) => {
      refreshData();
      notify(`${claim.incidentRef} logged in SIMULATED mode — no live dispatch sent.`, "warning");
    },
    onError: (err) => notify(err instanceof Error ? err.message : "Could not log preview claim.", "danger"),
  });

  const exportMutation = useMutation({
    mutationFn: exportSosFundRecords,
    onSuccess: (res) => {
      saveCsv(res.fileName, res.content);
      refreshData();
      setOverlayUrl(null);
      notify(`SOS records exported · ${res.signature}.`, "success");
    },
    onError: () => notify("Export could not be prepared.", "danger"),
  });

  const summary = data?.summary;
  const mandate = data?.mandate;
  const tiers = data?.tiers ?? [];
  const activeTier: SosTierSpec | undefined =
    tiers.find((t) => t.id === summary?.tierId) ?? tiers[2];
  const loading = isPending && !data;

  const filteredContribs = useMemo(() => {
    const list = data?.contributions ?? [];
    const q = search.trim().toLowerCase();
    return list.filter((row) => {
      const okStatus = contribFilter === "all" || row.status === contribFilter;
      const okQuery =
        !q ||
        [row.id, row.ref, row.sourceLabel, row.note, row.ledgerRef].some((v) => v.toLowerCase().includes(q));
      return okStatus && okQuery;
    });
  }, [data?.contributions, contribFilter, search]);

  const filteredClaims = useMemo(() => {
    const list = data?.claims ?? [];
    if (claimTab === "all") return list;
    return list.filter((c) => c.status === claimTab);
  }, [data?.claims, claimTab]);

  const columns = useMemo<ColumnDef<SosContribution>[]>(
    () => [
      {
        accessorKey: "date",
        header: "Date · EAT",
        cell: ({ row }) => (
          <div className="wm-cell-stack">
            <strong>{shortEAT(row.original.date)}</strong>
            <small>{formatEAT(row.original.date, { day: undefined, month: undefined, year: undefined })} EAT</small>
          </div>
        ),
      },
      {
        accessorKey: "amountKes",
        header: "Amount",
        cell: ({ row }) => (
          <div className="wm-cell-stack">
            <strong className="wm-num wm-pos">+{kes(row.original.amountKes)}</strong>
            <small>{row.original.cadenceLabel}</small>
          </div>
        ),
      },
      {
        accessorKey: "sourceLabel",
        header: "Source",
        cell: ({ row }) => (
          <span className="wm-source-pill">
            <i
              className={`bi ${
                row.original.source === "wallet"
                  ? "bi-wallet2"
                  : row.original.source === "virtual-account"
                    ? "bi-bank"
                    : "bi-phone"
              }`}
              aria-hidden="true"
            />
            {row.original.sourceLabel}
          </span>
        ),
      },
      {
        accessorKey: "status",
        header: "Status",
        cell: ({ row }) => <ContribStatusBadge status={row.original.status} />,
      },
      {
        accessorKey: "ref",
        header: "Reference",
        cell: ({ row }) => <code className="wm-mono">{row.original.ref}</code>,
      },
      {
        id: "actions",
        header: "",
        enableSorting: false,
        cell: ({ row }) => {
          const item = row.original;
          return (
            <div className="wm-row-actions">
              {item.status === "posted" && (
                <button
                  type="button"
                  className="wm-link-btn"
                  onClick={() => setOverlayUrl("contrib-receipt", item.id)}
                >
                  <i className="bi bi-receipt" aria-hidden="true" /> Receipt
                </button>
              )}
              {item.status === "failed" && (
                <button
                  type="button"
                  className="wm-link-btn wm-link-btn--sos"
                  onClick={() => setOverlayUrl("contrib-retry", item.id)}
                >
                  <i className="bi bi-arrow-clockwise" aria-hidden="true" /> Retry
                </button>
              )}
              <button
                type="button"
                className="wm-icon-btn"
                aria-label={`Details for ${item.id}`}
                onClick={() => setOverlayUrl("contrib-detail", item.id)}
              >
                <i className="bi bi-three-dots" aria-hidden="true" />
              </button>
            </div>
          );
        },
      },
    ],
    [setOverlayUrl],
  );

  const table = useReactTable({
    data: filteredContribs,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: 6 } },
  });

  const targetPct = summary ? Math.min(100, Math.round((summary.balanceKes / summary.targetKes) * 100)) : 85;
  const ringCircumference = 2 * Math.PI * 52;
  const ringOffset = ringCircumference * (1 - targetPct / 100);

  const openEnrollWith = (amount?: number, cadence?: SosCadence) => {
    setEnrollPrefill({ amount, cadence });
    setOverlayUrl("enroll");
  };

  const dialogOverlay =
    activeSearch.overlay && !["enroll", "topup", "claim-wizard"].includes(activeSearch.overlay)
      ? activeSearch.overlay
      : null;

  const selectedContrib = activeSearch.id
    ? data?.contributions.find((c) => c.id === activeSearch.id)
    : data?.contributions[0];
  const selectedClaim = activeSearch.id
    ? data?.claims.find((c) => c.id === activeSearch.id)
    : data?.claims[0];
  const selectedPolicy = activeSearch.id
    ? data?.policyClauses.find((p) => p.id === activeSearch.id)
    : undefined;
  const meta = getDialogMeta(dialogOverlay, selectedContrib, selectedClaim, selectedPolicy);

  return (
    <div ref={rootRef} className="page-fin-sos-fund">
      <div className="wm-fin-content">
        {/* S1 — HEADER + COVERAGE STATUS CHIP */}
        <section className="wm-hero wm-reveal" aria-labelledby="wm-sos-h1">
          <div className="wm-hero__main">
            <div className="wm-hero__meta">
              <span className="wm-kicker">F-11 · SOS / Emergency Fund</span>
              {summary && <CoverageChip status={summary.status} />}
              <span className="wm-sim-badge">SOS DISPATCH SIMULATED</span>
            </div>
            <h1 id="wm-sos-h1">
              Your <span className="wm-sos-accent">SOS Emergency Fund.</span>
            </h1>
            <p>
              Small regular contributions build your crisis extraction shield — covering safe transport home, ground
              agents, emergency legal counsel and vetted safe houses when crisis strikes.
            </p>
            <div className="wm-hero__actions">
              <button
                type="button"
                className="btn wm-btn wm-btn--sos"
                disabled={loading}
                onClick={() => openEnrollWith()}
              >
                <i className="bi bi-shield-plus" aria-hidden="true" /> Self-enroll / edit mandate
              </button>
              <button
                type="button"
                className="btn wm-btn wm-btn--outline"
                disabled={loading}
                onClick={() => setOverlayUrl("topup")}
              >
                <i className="bi bi-plus-circle" aria-hidden="true" /> Boost reserve
              </button>
              <button
                type="button"
                className="btn wm-btn wm-btn--outline"
                onClick={() => setOverlayUrl("certificate")}
              >
                <i className="bi bi-patch-check" aria-hidden="true" /> Certificate
              </button>
              <button type="button" className="wm-text-link" onClick={() => setOverlayUrl("help")}>
                <i className="bi bi-question-circle" aria-hidden="true" /> How it works
              </button>
            </div>
          </div>

          <div className="wm-hero__kpis" aria-label="SOS fund highlights">
            <div className="wm-kpi wm-kpi--sos">
              <span className="wm-kpi__label">SOS fund balance</span>
              {loading ? <span className="wm-skeleton wm-skeleton--value" /> : <strong className="wm-kpi__value"><AnimatedKes value={summary?.balanceKes ?? 0} /></strong>}
              <span className="wm-kpi__sub">Target reserve {kes(summary?.targetKes ?? 100_000)}</span>
            </div>
            <div className="wm-kpi wm-kpi--green">
              <span className="wm-kpi__label">Contributions to date</span>
              {loading ? <span className="wm-skeleton wm-skeleton--value" /> : <strong className="wm-kpi__value"><AnimatedKes value={summary?.contributionsToDateKes ?? 0} /></strong>}
              <span className="wm-kpi__sub">{summary?.monthsActive ?? 18} months enrolled</span>
            </div>
            <div className="wm-kpi wm-kpi--blue">
              <span className="wm-kpi__label">Active tier cover cap</span>
              {loading ? <span className="wm-skeleton wm-skeleton--value" /> : <strong className="wm-kpi__value"><AnimatedKes value={activeTier?.maxCoverKes ?? 450_000} /></strong>}
              <span className="wm-kpi__sub">{activeTier?.name ?? "Full Repatriation"} · {activeTier?.responseSla ?? "< 30m"}</span>
            </div>
            <div className="wm-kpi wm-kpi--gold">
              <span className="wm-kpi__label">Claims disbursed</span>
              {loading ? <span className="wm-skeleton wm-skeleton--value" /> : <strong className="wm-kpi__value"><AnimatedKes value={summary?.claimsDisbursedKes ?? 0} /></strong>}
              <span className="wm-kpi__sub">{(data?.claims ?? []).length} historical incidents</span>
            </div>
          </div>
        </section>

        {isError && (
          <div className="wm-alert" role="alert">
            <i className="bi bi-exclamation-triangle" aria-hidden="true" /> SOS fund records could not be loaded.
            <button type="button" onClick={() => void refetch()}>Retry</button>
          </div>
        )}

        {/* S2 — FUND BALANCE + COVERAGE */}
        <section className="wm-panel wm-reveal" aria-labelledby="wm-s2">
          <header className="wm-panel__head">
            <span className="wm-icon-tile wm-tone-sos"><i className="bi bi-heart-pulse" aria-hidden="true" /></span>
            <div>
              <h2 id="wm-s2">Fund balance &amp; coverage</h2>
              <p>Tiered protection scales automatically from Basic (&lt; KES 2,000) to Full Repatriation (&gt; KES 10,000).</p>
            </div>
            <div className="wm-panel__actions">
              <button type="button" className="btn wm-btn wm-btn--outline" onClick={() => setOverlayUrl("calculator")}>
                <i className="bi bi-calculator" aria-hidden="true" /> Calculator
              </button>
              <button type="button" className="btn wm-btn wm-btn--outline" onClick={() => setOverlayUrl("tier-matrix")}>
                <i className="bi bi-table" aria-hidden="true" /> Compare tiers
              </button>
            </div>
          </header>

          <div className="wm-coverage-grid">
            <div className="wm-ring-card">
              <div className="wm-ring-wrap">
                <svg className="wm-ring" width="128" height="128" viewBox="0 0 128 128" role="img" aria-label={`SOS reserve ${targetPct}% of target`}>
                  <circle className="wm-ring__track" cx="64" cy="64" r="52" />
                  <circle
                    className="wm-ring__fill"
                    cx="64"
                    cy="64"
                    r="52"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringOffset}
                  />
                </svg>
                <div className="wm-ring__center">
                  <strong className="wm-num">{targetPct}%</strong>
                  <span>of target</span>
                </div>
              </div>
              <div className="wm-ring-card__info">
                <span className="wm-kicker wm-kicker--sos">Current tier · {activeTier?.name ?? "Full Repatriation"}</span>
                <strong className="wm-ring-card__bal wm-num">{kes(summary?.balanceKes ?? 84_600)}</strong>
                <p>Above KES 10,000 threshold — full repatriation flight, ground escort &amp; safe-house cover active.</p>
                <div className="wm-tier-meter" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={targetPct} aria-label="Reserve progress">
                  <span style={{ width: `${targetPct}%` }} />
                </div>
                <div className="wm-tier-stops">
                  <span>Basic &lt; 2k</span>
                  <span>Standard 2k–10k</span>
                  <span className="is-current">Full &gt; 10k ✓</span>
                </div>
              </div>
            </div>

            <div className="wm-coverage-detail">
              <div className="wm-tabs" role="tablist" aria-label="Coverage view">
                <button type="button" role="tab" aria-selected={coverageTab === "curve"} className={coverageTab === "curve" ? "is-active" : ""} onClick={() => setCoverageTab("curve")}>
                  <i className="bi bi-graph-up" aria-hidden="true" /> 12-month reserve curve
                </button>
                <button type="button" role="tab" aria-selected={coverageTab === "pillars"} className={coverageTab === "pillars" ? "is-active" : ""} onClick={() => setCoverageTab("pillars")}>
                  <i className="bi bi-shield-check" aria-hidden="true" /> What your tier covers (5)
                </button>
              </div>

              {coverageTab === "curve" ? (
                <div className="wm-chart">
                  <ResponsiveContainer width="100%" height={190}>
                    <AreaChart data={data?.balanceSeries ?? []} margin={{ top: 8, right: 10, left: 0, bottom: 0 }}>
                      <defs>
                        <linearGradient id="wmSosFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="var(--brand-sos)" stopOpacity={0.22} />
                          <stop offset="100%" stopColor="var(--brand-sos)" stopOpacity={0.01} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid stroke="var(--border-subtle)" vertical={false} />
                      <XAxis dataKey="month" tickLine={false} axisLine={false} tick={{ fontSize: 11, fill: "var(--text-label)" }} />
                      <YAxis tickLine={false} axisLine={false} width={40} tick={{ fontSize: 11, fill: "var(--text-label)" }} tickFormatter={(v: number) => `${Math.round(v / 1000)}k`} />
                      <Tooltip formatter={(val) => kes(Number(val))} contentStyle={{ fontSize: 12, borderRadius: 10 }} />
                      <Area
                        type="monotone"
                        dataKey="balanceKes"
                        name="SOS Balance"
                        stroke="var(--brand-sos)"
                        strokeWidth={2.2}
                        fill="url(#wmSosFill)"
                        isAnimationActive={typeof window === "undefined" || !window.matchMedia("(prefers-reduced-motion: reduce)").matches}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <ul className="wm-pillar-list">
                  {[
                    ["bi-person-badge", "Agent dispatch", "Dedicated field agent dispatched under 30 mins to your landmark or airport gate."],
                    ["bi-airplane", "Repatriation transport", "Priority one-way air ticket to Nairobi/Mombasa plus county transfer home."],
                    ["bi-briefcase", "Emergency legal", "Court orders, passport recovery & exit-permit counsel with bilingual lawyers."],
                    ["bi-house-heart", "Temporary safe house", "Up to 21 nights vetted shelter, meals and emergency local SIM."],
                    ["bi-telephone-outbound", "Family notification", "Immediate verified update to Faith Chebet (+254 701 ••• 219) & Kenya Embassy."],
                  ].map(([icon, title, desc]) => (
                    <li key={title}>
                      <span className="wm-icon-tile wm-icon-tile--sm wm-tone-sos"><i className={`bi ${icon}`} aria-hidden="true" /></span>
                      <div><strong>{title}</strong><p>{desc}</p></div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </section>

        {/* S3 — SELF-ENROLL / CONTRIBUTION */}
        <section className="wm-panel wm-reveal" aria-labelledby="wm-s3">
          <header className="wm-panel__head">
            <span className="wm-icon-tile wm-tone-blue"><i className="bi bi-calendar2-heart" aria-hidden="true" /></span>
            <div>
              <h2 id="wm-s3">Self-enroll &amp; contribution mandate</h2>
              <p>Set your amount, cadence and collection rail — or pause with a 30-day grace shield.</p>
            </div>
            <div className="wm-panel__actions">
              <button type="button" className="btn wm-btn wm-btn--outline" onClick={() => setOverlayUrl("nok")}>
                <i className="bi bi-person-lines-fill" aria-hidden="true" /> Next of kin
              </button>
              <button type="button" className="btn wm-btn wm-btn--outline" onClick={() => setOverlayUrl("pause")}>
                <i className={`bi ${summary?.status === "active" ? "bi-pause-circle" : "bi-play-circle"}`} aria-hidden="true" />{" "}
                {summary?.status === "active" ? "Pause / grace" : "Resume mandate"}
              </button>
            </div>
          </header>

          <div className="row g-3 align-items-stretch">
            <div className="col-12 col-xl-7">
              <div className="wm-mandate-box">
                <div className="row g-3">
                  <div className="col-sm-6">
                    <label className="wm-label-text" htmlFor="wm-inline-amt">Contribution amount (KES)</label>
                    <input
                      id="wm-inline-amt"
                      inputMode="numeric"
                      className="form-control wm-input wm-num"
                      value={draftAmount}
                      onChange={(e) => setDraftAmount(Number(e.target.value.replace(/\D/g, "")) || 0)}
                    />
                  </div>
                  <div className="col-sm-6">
                    <label className="wm-label-text" htmlFor="wm-inline-cadence">Cadence</label>
                    <select
                      id="wm-inline-cadence"
                      className="form-select wm-input"
                      value={draftCadence}
                      onChange={(e) => setDraftCadence(e.target.value as SosCadence)}
                    >
                      <option value="monthly">Monthly (payroll date)</option>
                      <option value="biweekly">2-weekly (every 14 days)</option>
                      <option value="weekly">Weekly</option>
                    </select>
                  </div>
                  <div className="col-sm-6">
                    <label className="wm-label-text" htmlFor="wm-inline-source">Source rail</label>
                    <select
                      id="wm-inline-source"
                      className="form-select wm-input"
                      value={draftSource}
                      onChange={(e) => setDraftSource(e.target.value as SosFundingSource)}
                    >
                      <option value="wallet">Workmo Wallet · WM-WAL-0001</option>
                      <option value="virtual-account">Equity Virtual Account · ••••4190</option>
                      <option value="mpesa">M-Pesa · +254 712 ••• 980</option>
                    </select>
                  </div>
                  <div className="col-sm-6">
                    <label className="wm-label-text" htmlFor="wm-inline-start">Start / next date</label>
                    <input
                      id="wm-inline-start"
                      type="date"
                      className="form-control wm-input"
                      value={draftStart}
                      onChange={(e) => setDraftStart(e.target.value)}
                    />
                  </div>
                </div>
                <div className="wm-preset-row mt-3 mb-0">
                  {[500, 1_000, 1_500, 2_500, 5_000].map((amt) => (
                    <button key={amt} type="button" className={draftAmount === amt ? "is-active" : ""} onClick={() => setDraftAmount(amt)}>
                      {kes(amt)}
                    </button>
                  ))}
                  <button
                    type="button"
                    className="btn wm-btn wm-btn--sos ms-auto"
                    onClick={() => openEnrollWith(draftAmount || 1_500, draftCadence)}
                  >
                    Review &amp; confirm mandate <i className="bi bi-arrow-right" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>

            <div className="col-12 col-xl-5">
              <div className="wm-mandate-summary">
                <div className="wm-mandate-summary__head">
                  <div>
                    <span className="wm-mono">{mandate?.id ?? "WM-MND-SOS-0081"}</span>
                    <h3>Active mandate &amp; contacts</h3>
                  </div>
                  {summary && <CoverageChip status={summary.status} />}
                </div>
                <dl className="wm-mini-rows">
                  <div><dt>Current plan</dt><dd className="wm-num">{kes(mandate?.amountKes ?? 1_500)} · {mandate?.cadence === "biweekly" ? "2-weekly" : mandate?.cadence ?? "monthly"}</dd></div>
                  <div><dt>Collection rail</dt><dd>{mandate?.sourceMasked ?? "Workmo Wallet"}</dd></div>
                  <div><dt>Next debit</dt><dd>{mandate ? formatEAT(mandate.nextContributionAt, { hour: undefined, minute: undefined }) : "01 Jan 2027"}</dd></div>
                  <div><dt>Next of kin</dt><dd>{mandate?.emergencyContactName} · {mandate?.emergencyContactCounty}</dd></div>
                  <div><dt>Host mission</dt><dd>{mandate?.embassyMission}</dd></div>
                  {mandate?.pauseReason && <div><dt>Pause note</dt><dd>{mandate.pauseReason}</dd></div>}
                </dl>
              </div>
            </div>
          </div>
        </section>

        {/* S4 — CONTRIBUTION HISTORY */}
        <section className="wm-panel wm-reveal" aria-labelledby="wm-s4">
          <header className="wm-panel__head">
            <span className="wm-icon-tile wm-tone-green"><i className="bi bi-clock-history" aria-hidden="true" /></span>
            <div>
              <h2 id="wm-s4">Contribution history</h2>
              <p>{filteredContribs.length} ledger-backed contributions across Wallet, Virtual Account and M-Pesa.</p>
            </div>
            <div className="wm-panel__actions">
              <button type="button" className="btn wm-btn wm-btn--outline" onClick={() => setOverlayUrl("export")}>
                <i className="bi bi-download" aria-hidden="true" /> Export CSV
              </button>
              <button type="button" className="btn wm-btn wm-btn--sos" onClick={() => setOverlayUrl("topup")}>
                <i className="bi bi-plus-lg" aria-hidden="true" /> Top up now
              </button>
            </div>
          </header>

          <div className="wm-toolbar">
            <div className="wm-tabs mb-0" role="tablist" aria-label="Filter contributions">
              {(["all", "posted", "pending", "failed"] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={contribFilter === tab}
                  className={contribFilter === tab ? "is-active" : ""}
                  onClick={() => {
                    setContribFilter(tab);
                    table.setPageIndex(0);
                  }}
                >
                  {tab === "all" ? "All" : tab[0].toUpperCase() + tab.slice(1)}
                </button>
              ))}
            </div>
            <label className="wm-search">
              <i className="bi bi-search" aria-hidden="true" />
              <input
                aria-label="Search contributions"
                placeholder="Search ref or source"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  table.setPageIndex(0);
                }}
              />
              {search && (
                <button type="button" aria-label="Clear search" onClick={() => setSearch("")}>
                  <i className="bi bi-x" aria-hidden="true" />
                </button>
              )}
            </label>
          </div>

          {loading ? (
            <div className="wm-table-skeleton">{[0, 1, 2, 3].map((r) => <span key={r} className="wm-skeleton" />)}</div>
          ) : (
            <>
              <div className="wm-table-wrap d-none d-md-block">
                <table className="table wm-table">
                  <caption className="visually-hidden">SOS fund contribution history</caption>
                  <thead>
                    {table.getHeaderGroups().map((hg) => (
                      <tr key={hg.id}>
                        {hg.headers.map((header) => (
                          <th key={header.id} scope="col">
                            {header.column.getCanSort() ? (
                              <button type="button" className="wm-sort" onClick={header.column.getToggleSortingHandler()}>
                                {flexRender(header.column.columnDef.header, header.getContext())}
                                <i
                                  className={`bi ${
                                    header.column.getIsSorted() === "asc"
                                      ? "bi-sort-up"
                                      : header.column.getIsSorted() === "desc"
                                        ? "bi-sort-down"
                                        : "bi-arrow-down-up"
                                  }`}
                                  aria-hidden="true"
                                />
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
                      <tr key={row.id} className={flashRowId === row.original.id ? "wm-flash-approved" : ""}>
                        {row.getVisibleCells().map((cell) => (
                          <td key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="wm-stack-list d-md-none">
                {table.getRowModel().rows.map(({ original: item }) => (
                  <article key={item.id} className={`wm-stack-card ${flashRowId === item.id ? "wm-flash-approved" : ""}`}>
                    <div className="wm-stack-card__top">
                      <strong>{shortEAT(item.date)} · {item.id}</strong>
                      <ContribStatusBadge status={item.status} />
                    </div>
                    <dl>
                      <div><dt>Amount</dt><dd className="wm-pos">+{kes(item.amountKes)}</dd></div>
                      <div><dt>Balance after</dt><dd>{kes(item.balanceAfterKes)}</dd></div>
                      <div><dt>Source</dt><dd>{item.sourceLabel}</dd></div>
                      <div><dt>Ref</dt><dd>{item.ref}</dd></div>
                    </dl>
                    <div className="wm-stack-card__actions">
                      {item.status === "failed" ? (
                        <button type="button" className="wm-link-btn wm-link-btn--sos" onClick={() => setOverlayUrl("contrib-retry", item.id)}>
                          <i className="bi bi-arrow-clockwise" aria-hidden="true" /> Retry
                        </button>
                      ) : (
                        <button type="button" className="wm-link-btn" onClick={() => setOverlayUrl("contrib-receipt", item.id)}>
                          <i className="bi bi-receipt" aria-hidden="true" /> Receipt
                        </button>
                      )}
                      <button type="button" className="wm-link-btn" onClick={() => setOverlayUrl("contrib-detail", item.id)}>
                        Details <i className="bi bi-arrow-right" aria-hidden="true" />
                      </button>
                    </div>
                  </article>
                ))}
              </div>

              <footer className="wm-table-foot">
                <span>
                  Page {table.getState().pagination.pageIndex + 1} of {Math.max(1, table.getPageCount())} · {filteredContribs.length} records
                </span>
                <div>
                  <button type="button" className="wm-icon-btn" aria-label="Previous page" disabled={!table.getCanPreviousPage()} onClick={() => table.previousPage()}>
                    <i className="bi bi-chevron-left" aria-hidden="true" />
                  </button>
                  <button type="button" className="wm-icon-btn" aria-label="Next page" disabled={!table.getCanNextPage()} onClick={() => table.nextPage()}>
                    <i className="bi bi-chevron-right" aria-hidden="true" />
                  </button>
                </div>
              </footer>
            </>
          )}
        </section>

        {/* S5 — CLAIMS */}
        <section className="wm-panel wm-reveal" aria-labelledby="wm-s5">
          <header className="wm-panel__head">
            <span className="wm-icon-tile wm-tone-sos"><i className="bi bi-life-preserver" aria-hidden="true" /></span>
            <div>
              <h2 id="wm-s5">Claims &amp; crisis disbursements</h2>
              <p>Incidents funded from your SOS reserve — linked to J-10 emergency response cases.</p>
            </div>
            <div className="wm-panel__actions">
              <button type="button" className="btn wm-btn wm-btn--outline" onClick={() => setOverlayUrl("claim-wizard")}>
                <i className="bi bi-shield-exclamation" aria-hidden="true" /> Preview claim flow
              </button>
              <Link className="btn wm-btn wm-btn--outline" to="/app/sos">
                Open J-10 SOS desk <i className="bi bi-arrow-up-right" aria-hidden="true" />
              </Link>
            </div>
          </header>

          <div className="wm-tabs" role="tablist" aria-label="Filter claims">
            {(["all", "settled", "in-review"] as const).map((tab) => (
              <button key={tab} type="button" role="tab" aria-selected={claimTab === tab} className={claimTab === tab ? "is-active" : ""} onClick={() => setClaimTab(tab)}>
                {tab === "all" ? "All claims" : tab === "settled" ? "Settled" : "In review"}
              </button>
            ))}
          </div>

          <div className="row g-3">
            {filteredClaims.map((claim) => (
              <div className="col-12 col-lg-4" key={claim.id}>
                <article className="wm-card wm-claim-card">
                  <div className="wm-claim-card__top">
                    <Link to="/app/sos" className="wm-incident-link">
                      <i className="bi bi-broadcast" aria-hidden="true" /> {claim.incidentRef}
                    </Link>
                    <span className={`wm-badge ${claim.status === "settled" ? "wm-badge--posted" : "wm-badge--pending"}`}>
                      {claim.status === "settled" ? "Settled" : "In review"}
                    </span>
                  </div>
                  <h3>{claim.city}, {claim.country}</h3>
                  <p className="wm-muted">{claim.coveredSummary}</p>
                  <dl className="wm-mini-dl mt-3">
                    <div><dt>Disbursed</dt><dd className="wm-sos-text">{kes(claim.disbursedKes)}</dd></div>
                    <div><dt>Balance after</dt><dd>{kes(claim.balanceAfterKes)}</dd></div>
                    <div><dt>Date</dt><dd>{shortEAT(claim.date)}</dd></div>
                  </dl>
                  <div className="wm-card__actions">
                    <button type="button" className="btn wm-btn wm-btn--outline wm-btn--sm" onClick={() => setOverlayUrl("claim-detail", claim.id)}>
                      Breakdown
                    </button>
                    <Link className="btn wm-btn wm-btn--ghost wm-btn--sm" to="/app/sos">
                      J-10 case <i className="bi bi-arrow-up-right" aria-hidden="true" />
                    </Link>
                  </div>
                </article>
              </div>
            ))}
          </div>
        </section>

        {/* S6 — TIER EXPLAINER */}
        <section className="wm-panel wm-reveal" aria-labelledby="wm-s6">
          <header className="wm-panel__head">
            <span className="wm-icon-tile wm-tone-gold"><i className="bi bi-layers" aria-hidden="true" /></span>
            <div>
              <h2 id="wm-s6">Coverage tier explainer</h2>
              <p>Exactly what each SOS balance tier pays for before and during an extraction.</p>
            </div>
            <div className="wm-panel__actions">
              <button type="button" className="btn wm-btn wm-btn--outline" onClick={() => setOverlayUrl("tier-matrix")}>
                Full matrix
              </button>
            </div>
          </header>

          <div className="row g-3">
            {tiers.map((tier) => {
              const isCurrent = tier.id === summary?.tierId;
              return (
                <div className="col-12 col-lg-4" key={tier.id}>
                  <article className={`wm-card wm-tier-card ${isCurrent ? "is-active-tier" : ""}`}>
                    <div className="wm-claim-card__top">
                      <span className="wm-kicker wm-kicker--sos">{tier.maxBalanceLabel}</span>
                      {isCurrent && <span className="wm-badge wm-badge--sos">Your tier</span>}
                    </div>
                    <h3>{tier.name}</h3>
                    <p className="wm-muted">Cover cap <strong className="wm-num">{kes(tier.maxCoverKes)}</strong> · SLA {tier.responseSla}</p>
                    <dl className="wm-tier-perks">
                      <div><dt><i className="bi bi-airplane" aria-hidden="true" /> Repatriation flight</dt><dd>{tier.perks.repatriationFlight}</dd></div>
                      <div><dt><i className="bi bi-person-check" aria-hidden="true" /> Ground agent</dt><dd>{tier.perks.groundAgent}</dd></div>
                      <div><dt><i className="bi bi-briefcase" aria-hidden="true" /> Emergency legal</dt><dd>{tier.perks.emergencyLegal}</dd></div>
                      <div><dt><i className="bi bi-house-heart" aria-hidden="true" /> Safe house</dt><dd>{tier.perks.safeHouse}</dd></div>
                      <div><dt><i className="bi bi-hospital" aria-hidden="true" /> Medical first-response</dt><dd>{tier.perks.medicalFirstResponse}</dd></div>
                      <div><dt><i className="bi bi-people" aria-hidden="true" /> Family repatriation</dt><dd>{tier.perks.familyRepatriation}</dd></div>
                    </dl>
                    <div className="wm-card__actions">
                      <button type="button" className="btn wm-btn wm-btn--outline wm-btn--sm" onClick={() => setOverlayUrl("calculator")}>
                        Project balance
                      </button>
                    </div>
                  </article>
                </div>
              );
            })}
          </div>
        </section>

        {/* S7 — POLICY LINK (H-9) */}
        <section className="wm-panel wm-reveal" aria-labelledby="wm-s7">
          <header className="wm-panel__head">
            <span className="wm-icon-tile wm-tone-purple"><i className="bi bi-file-earmark-medical" aria-hidden="true" /></span>
            <div>
              <h2 id="wm-s7">SOS fund policy &amp; rules</h2>
              <p>When claims trigger, pooled solidarity limits, 30-day grace and exclusions (H-9).</p>
            </div>
            <div className="wm-panel__actions">
              <button type="button" className="btn wm-btn wm-btn--outline" onClick={() => setOverlayUrl("policy")}>
                Policy summary
              </button>
              <Link className="btn wm-btn wm-btn--primary" to="/policies">
                H-9 SOS policy <i className="bi bi-arrow-up-right" aria-hidden="true" />
              </Link>
            </div>
          </header>

          <div className="row g-3">
            {(data?.policyClauses ?? []).map((clause) => (
              <div className="col-12 col-md-6 col-xl-4" key={clause.id}>
                <button type="button" className="wm-policy-card" onClick={() => setOverlayUrl("policy", clause.id)}>
                  <div className="wm-policy-card__top">
                    <span className="wm-pill">{clause.tag}</span>
                    <i className="bi bi-arrow-up-right" aria-hidden="true" />
                  </div>
                  <h3>{clause.title}</h3>
                  <p>{clause.summary}</p>
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* S8 — CTA ("Trigger an SOS →" J-10) + AUDIT */}
        <section className="wm-sos-cta-band wm-reveal" aria-labelledby="wm-s8-cta">
          <div className="wm-sos-cta-band__copy">
            <span className="wm-kicker wm-kicker--light">24/7 emergency response bus · J-10</span>
            <h2 id="wm-s8-cta">In immediate danger or holding a court/exit order?</h2>
            <p>
              Open the J-10 SOS command desk to share your location, alert SOS Ops + your Kenyan emergency contact,
              and activate your Full Repatriation reserve.
            </p>
          </div>
          <div className="wm-sos-cta-band__actions">
            <Link className="btn wm-btn wm-btn--sos-solid" to="/app/sos">
              <i className="bi bi-shield-exclamation" aria-hidden="true" /> Trigger an SOS →
            </Link>
            <button type="button" className="btn wm-btn wm-btn--light-navy" onClick={() => setOverlayUrl("claim-wizard")}>
              Simulate dispatch preview
            </button>
            <button type="button" className="btn wm-btn wm-btn--light-navy" onClick={() => setOverlayUrl("support")}>
              SOS finance desk
            </button>
          </div>
        </section>

        <section className="wm-panel wm-reveal" aria-labelledby="wm-s8-audit">
          <header className="wm-panel__head">
            <span className="wm-icon-tile wm-tone-blue"><i className="bi bi-journal-check" aria-hidden="true" /></span>
            <div>
              <h2 id="wm-s8-audit">SOS fund audit trail</h2>
              <p>Every mandate edit, contribution, claim settlement and certificate verification.</p>
            </div>
            <div className="wm-panel__actions">
              <button type="button" className="btn wm-btn wm-btn--outline" onClick={() => setOverlayUrl("audit")}>
                Full audit ({(data?.audit ?? []).length})
              </button>
              <button type="button" className="btn wm-btn wm-btn--outline" onClick={() => setOverlayUrl("export")}>
                <i className="bi bi-shield-lock" aria-hidden="true" /> Signed HMAC export
              </button>
            </div>
          </header>

          <ul className="wm-list">
            {(data?.audit ?? []).slice(0, 6).map((ev) => (
              <li key={ev.id}>
                <button type="button" className="wm-list__row" onClick={() => setOverlayUrl("audit", ev.id)}>
                  <span className={`wm-icon-tile wm-icon-tile--sm wm-tone-${ev.tone === "crimson" ? "sos" : ev.tone}`}>
                    <i
                      className={`bi ${
                        ev.tone === "crimson"
                          ? "bi-shield-exclamation"
                          : ev.tone === "green"
                            ? "bi-check2-circle"
                            : ev.tone === "gold"
                              ? "bi-hourglass-split"
                              : "bi-journal-text"
                      }`}
                      aria-hidden="true"
                    />
                  </span>
                  <span className="wm-list__main">
                    <strong>{ev.action}</strong>
                    <small>{ev.detail} · {formatEAT(ev.at, { year: undefined })} EAT</small>
                  </span>
                  <span className="wm-mono wm-list__ref">{ev.ref}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* Multi-step wizards */}
      {mandate && (
        <SosEnrollWizard
          open={activeSearch.overlay === "enroll"}
          mandate={mandate}
          balanceKes={summary?.balanceKes ?? 84_600}
          sources={data?.sources ?? []}
          tiers={tiers}
          initialAmount={enrollPrefill.amount}
          initialCadence={enrollPrefill.cadence}
          onClose={() => setOverlayUrl(null)}
          onSubmit={(input) => mandateMutation.mutateAsync(input).then(() => undefined)}
        />
      )}

      <SosTopUpWizard
        open={activeSearch.overlay === "topup"}
        sources={data?.sources ?? []}
        onClose={() => setOverlayUrl(null)}
        onSubmit={(input) => topUpMutation.mutateAsync(input).then(() => undefined)}
      />

      {activeTier && (
        <SosClaimPreviewWizard
          open={activeSearch.overlay === "claim-wizard"}
          tier={activeTier}
          onClose={() => setOverlayUrl(null)}
          onSubmit={(input) => claimMutation.mutateAsync(input).then(() => undefined)}
        />
      )}

      {/* Remaining 14 modals & drawers */}
      <Overlay
        open={dialogOverlay !== null}
        title={meta.title}
        eyebrow={meta.eyebrow}
        description={meta.description}
        size={meta.size}
        type={meta.type}
        onClose={() => setOverlayUrl(null)}
        className="page-fin-sos-fund"
      >
        {dialogOverlay === "pause" && summary && (
          <PauseMandatePanel
            status={summary.status}
            isPending={pauseMutation.isPending}
            onSubmit={(action, reason) => pauseMutation.mutate({ action, reason })}
            onCancel={() => setOverlayUrl(null)}
          />
        )}

        {dialogOverlay === "contrib-detail" && selectedContrib && (
          <div>
            <div className="wm-amount-head">
              <span>Contribution amount</span>
              <strong className="wm-num wm-pos">+{kes(selectedContrib.amountKes)}</strong>
              <ContribStatusBadge status={selectedContrib.status} />
            </div>
            <dl className="wm-review">
              <div><dt>Entry ID</dt><dd className="wm-mono">{selectedContrib.id}</dd></div>
              <div><dt>Date (EAT)</dt><dd>{formatEAT(selectedContrib.date)} EAT</dd></div>
              <div><dt>Source</dt><dd>{selectedContrib.sourceLabel}</dd></div>
              <div><dt>Channel ref</dt><dd className="wm-mono">{selectedContrib.ref}</dd></div>
              <div><dt>Ledger ref</dt><dd className="wm-mono">{selectedContrib.ledgerRef}</dd></div>
              <div><dt>Balance after</dt><dd className="wm-num">{kes(selectedContrib.balanceAfterKes)}</dd></div>
              <div><dt>Note</dt><dd>{selectedContrib.note}</dd></div>
            </dl>
            <div className="wm-modal-actions">
              {selectedContrib.status === "failed" ? (
                <button type="button" className="btn wm-btn wm-btn--sos" onClick={() => setOverlayUrl("contrib-retry", selectedContrib.id)}>
                  Retry contribution
                </button>
              ) : (
                <button type="button" className="btn wm-btn wm-btn--outline" onClick={() => setOverlayUrl("contrib-receipt", selectedContrib.id)}>
                  <i className="bi bi-receipt" aria-hidden="true" /> Open receipt
                </button>
              )}
              <button type="button" className="btn wm-btn wm-btn--ghost" onClick={() => setOverlayUrl("support")}>
                Need help?
              </button>
            </div>
          </div>
        )}

        {dialogOverlay === "contrib-receipt" && selectedContrib && (
          <div>
            <div className="wm-cert-box">
              <div className="wm-cert-box__head">
                <span className="wm-brand-dot">W</span>
                <div><strong>WORKMO SOS Fund Receipt</strong><small>SIMULATED · preview record</small></div>
              </div>
              <div className="wm-cert-box__amount wm-num">+{kes(selectedContrib.amountKes)}</div>
              <dl className="wm-review">
                <div><dt>Receipt ID</dt><dd className="wm-mono">{selectedContrib.id}</dd></div>
                <div><dt>Date (EAT)</dt><dd>{formatEAT(selectedContrib.date)}</dd></div>
                <div><dt>Source</dt><dd>{selectedContrib.sourceLabel}</dd></div>
                <div><dt>Ledger ref</dt><dd className="wm-mono">{selectedContrib.ledgerRef}</dd></div>
                <div className="is-total"><dt>Fund balance after</dt><dd className="wm-num">{kes(selectedContrib.balanceAfterKes)}</dd></div>
              </dl>
            </div>
            <div className="wm-modal-actions">
              <button
                type="button"
                className="btn wm-btn wm-btn--outline"
                onClick={() => {
                  saveCsv(`${selectedContrib.id}-receipt.csv`, `Receipt,${selectedContrib.id}\r\nAmount KES,${selectedContrib.amountKes}\r\nRef,${selectedContrib.ref}`);
                  notify("Receipt CSV downloaded locally.", "success");
                }}
              >
                <i className="bi bi-download" aria-hidden="true" /> Save CSV
              </button>
              <button type="button" className="btn wm-btn wm-btn--sos" onClick={() => window.print()}>
                <i className="bi bi-printer" aria-hidden="true" /> Print
              </button>
            </div>
          </div>
        )}

        {dialogOverlay === "contrib-retry" && selectedContrib && (
          <div className="wm-confirm">
            <span className="wm-icon-tile wm-icon-tile--lg wm-tone-sos"><i className="bi bi-arrow-clockwise" aria-hidden="true" /></span>
            <p>
              Retry <strong>{selectedContrib.id}</strong> ({kes(selectedContrib.amountKes)}) via {selectedContrib.sourceLabel}? This runs in SIMULATED mode and credits your SOS reserve preview.
            </p>
            <div className="wm-modal-actions">
              <button type="button" className="btn wm-btn wm-btn--ghost" onClick={() => setOverlayUrl(null)}>Cancel</button>
              <button type="button" className="btn wm-btn wm-btn--sos" disabled={retryMutation.isPending} onClick={() => retryMutation.mutate(selectedContrib.id)}>
                {retryMutation.isPending ? <><span className="wm-spin" /> Retrying</> : "Retry in SIMULATED mode"}
              </button>
            </div>
          </div>
        )}

        {dialogOverlay === "claim-detail" && selectedClaim && (
          <div>
            <div className="wm-amount-head">
              <span>Disbursed from SOS fund</span>
              <strong className="wm-num wm-sos-text">{kes(selectedClaim.disbursedKes)}</strong>
              <span className="wm-mono">{selectedClaim.incidentRef}</span>
            </div>
            <dl className="wm-review">
              <div><dt>Location</dt><dd>{selectedClaim.city}, {selectedClaim.country}</dd></div>
              <div><dt>Assigned agent</dt><dd>{selectedClaim.agentAssigned}</dd></div>
              {selectedClaim.lineItems.map((li) => (
                <div key={li.label}><dt>{li.label}</dt><dd className="wm-num">{kes(li.amountKes)}</dd></div>
              ))}
              <div className="is-total"><dt>Fund balance after</dt><dd className="wm-num">{kes(selectedClaim.balanceAfterKes)}</dd></div>
            </dl>
            <ol className="wm-timeline mt-3">
              {selectedClaim.timeline.map((ev) => (
                <li key={`${ev.label}-${ev.at}`}>
                  <span className="wm-timeline__dot" />
                  <div><strong>{ev.label}</strong><small>{formatEAT(ev.at)} EAT · {ev.detail}</small></div>
                </li>
              ))}
            </ol>
            <div className="wm-modal-actions">
              <Link className="btn wm-btn wm-btn--sos" to="/app/sos">
                Open J-10 incident <i className="bi bi-arrow-up-right" aria-hidden="true" />
              </Link>
            </div>
          </div>
        )}

        {dialogOverlay === "tier-matrix" && (
          <div className="table-responsive">
            <table className="table wm-table wm-table--compact">
              <thead>
                <tr>
                  <th scope="col">Protection</th>
                  {tiers.map((t) => <th key={t.id} scope="col">{t.name} ({t.maxBalanceLabel})</th>)}
                </tr>
              </thead>
              <tbody>
                <tr><td>Max crisis cover</td>{tiers.map((t) => <td key={t.id} className="wm-num"><strong>{kes(t.maxCoverKes)}</strong></td>)}</tr>
                <tr><td>Response SLA</td>{tiers.map((t) => <td key={t.id}>{t.responseSla}</td>)}</tr>
                <tr><td>Repatriation flight</td>{tiers.map((t) => <td key={t.id}>{t.perks.repatriationFlight}</td>)}</tr>
                <tr><td>Ground agent</td>{tiers.map((t) => <td key={t.id}>{t.perks.groundAgent}</td>)}</tr>
                <tr><td>Emergency legal</td>{tiers.map((t) => <td key={t.id}>{t.perks.emergencyLegal}</td>)}</tr>
                <tr><td>Safe house</td>{tiers.map((t) => <td key={t.id}>{t.perks.safeHouse}</td>)}</tr>
                <tr><td>Medical first-response</td>{tiers.map((t) => <td key={t.id}>{t.perks.medicalFirstResponse}</td>)}</tr>
                <tr><td>Family repatriation</td>{tiers.map((t) => <td key={t.id}>{t.perks.familyRepatriation}</td>)}</tr>
              </tbody>
            </table>
          </div>
        )}

        {dialogOverlay === "calculator" && (
          <TierCalculatorPanel
            currentBalanceKes={summary?.balanceKes ?? 84_600}
            onApply={(amt, cad) => openEnrollWith(amt, cad)}
          />
        )}

        {dialogOverlay === "nok" && mandate && (
          <NextOfKinForm
            mandate={mandate}
            isPending={nokMutation.isPending}
            onSave={(vals) => nokMutation.mutate(vals)}
          />
        )}

        {dialogOverlay === "policy" && (
          <div className="wm-help">
            {(selectedPolicy ? [selectedPolicy] : data?.policyClauses ?? []).map((clause) => (
              <div key={clause.id} className="wm-help__item">
                <span className="wm-icon-tile wm-tone-purple"><i className="bi bi-shield-check" aria-hidden="true" /></span>
                <div>
                  <span className="wm-kicker">{clause.id} · {clause.tag}</span>
                  <strong>{clause.title}</strong>
                  <p>{clause.summary}</p>
                  <p className="mt-1">{clause.detail}</p>
                </div>
              </div>
            ))}
            <div className="wm-modal-actions">
              <Link className="btn wm-btn wm-btn--primary" to="/policies">
                Open full H-9 policies page <i className="bi bi-arrow-up-right" aria-hidden="true" />
              </Link>
            </div>
          </div>
        )}

        {dialogOverlay === "certificate" && summary && mandate && activeTier && (
          <div>
            <div className="wm-cert-box">
              <div className="wm-cert-box__head">
                <span className="wm-brand-dot wm-brand-dot--sos">SOS</span>
                <div><strong>WORKMO SOS Protection Certificate</strong><small>WM-SOS-CERT-00081 · SIMULATED</small></div>
                <CoverageChip status={summary.status} />
              </div>
              <dl className="wm-review mt-3">
                <div><dt>Member</dt><dd>Oscar Kipkania · WM-MBR-00001</dd></div>
                <div><dt>Coverage tier</dt><dd>{activeTier.name} (cap {kes(activeTier.maxCoverKes)})</dd></div>
                <div><dt>Personal SOS reserve</dt><dd className="wm-num">{kes(summary.balanceKes)}</dd></div>
                <div><dt>Host placement</dt><dd>{mandate.hostCountry}</dd></div>
                <div><dt>Nominated contact</dt><dd>{mandate.emergencyContactName} ({mandate.emergencyContactPhone})</dd></div>
                <div><dt>Verification hash</dt><dd className="wm-mono">hmac:84f0…c91b</dd></div>
              </dl>
            </div>
            <div className="wm-modal-actions">
              <button
                type="button"
                className="btn wm-btn wm-btn--outline"
                onClick={() => {
                  saveCsv("workmo-sos-certificate-00081.csv", `Certificate,WM-SOS-CERT-00081\r\nMember,Oscar Kipkania\r\nTier,${activeTier.name}\r\nBalance KES,${summary.balanceKes}`);
                  notify("Certificate summary saved locally (SIMULATED).", "success");
                }}
              >
                <i className="bi bi-download" aria-hidden="true" /> Download CSV
              </button>
              <button type="button" className="btn wm-btn wm-btn--sos" onClick={() => window.print()}>
                <i className="bi bi-printer" aria-hidden="true" /> Print
              </button>
            </div>
          </div>
        )}

        {dialogOverlay === "audit" && (
          <div>
            <ul className="wm-list">
              {(activeSearch.id ? (data?.audit ?? []).filter((e) => e.id === activeSearch.id) : data?.audit ?? []).map((ev) => (
                <li key={ev.id} className="wm-log-row">
                  <strong>{ev.action}</strong>
                  <small>{ev.detail}</small>
                  <small>{ev.actor} · {formatEAT(ev.at)} EAT · <span className="wm-mono">{ev.ref}</span></small>
                </li>
              ))}
            </ul>
            <div className="wm-modal-actions">
              <button type="button" className="btn wm-btn wm-btn--sos" onClick={() => setOverlayUrl("export")}>
                <i className="bi bi-shield-lock" aria-hidden="true" /> Export signed log
              </button>
            </div>
          </div>
        )}

        {dialogOverlay === "export" && (
          <ExportPanel
            isPending={exportMutation.isPending}
            onExport={(opts) => exportMutation.mutate(opts)}
          />
        )}

        {dialogOverlay === "help" && (
          <div className="wm-help">
            {[
              ["bi-piggy-bank", "1. Small recurring deposits", "Pick monthly, 2-weekly or weekly contributions from Wallet, Virtual Account or M-Pesa."],
              ["bi-layers", "2. Automatic tier upgrades", "Under KES 2,000 = Basic · KES 2,000–10,000 = Standard · Above KES 10,000 = Full Repatriation."],
              ["bi-airplane", "3. Direct crisis extraction", "WORKMO pays airlines, vetted safe houses, field agents and lawyers directly — zero middlemen."],
              ["bi-pause-circle", "4. 30-day grace shield", "Need breathing room? Pause your mandate for up to 30 days without losing your tier."],
            ].map(([icon, title, text]) => (
              <div key={title} className="wm-help__item">
                <span className="wm-icon-tile wm-tone-sos"><i className={`bi ${icon}`} aria-hidden="true" /></span>
                <div><strong>{title}</strong><p>{text}</p></div>
              </div>
            ))}
            <button type="button" className="btn wm-btn wm-btn--sos w-100" onClick={() => openEnrollWith()}>
              Configure my SOS mandate
            </button>
          </div>
        )}

        {dialogOverlay === "support" && (
          <SupportNotePanel
            onSubmitted={(topic) => notify(`SIMULATED: SOS finance note (${topic}) recorded locally; not sent via WhatsApp.`, "warning")}
          />
        )}
      </Overlay>
    </div>
  );
}

function getDialogMeta(
  overlay: OverlayKind | null,
  contrib?: SosContribution,
  claim?: SosClaimRecord,
  policy?: SosFundDashboardData["policyClauses"][number],
): { title: string; eyebrow?: string; description?: string; size?: "sm" | "md" | "lg" | "xl"; type?: "dialog" | "drawer" } {
  switch (overlay) {
    case "pause":
      return { title: "Manage mandate status", eyebrow: "S3 · pause, grace or resume", size: "sm" };
    case "contrib-detail":
      return { title: contrib?.id ?? "Contribution detail", eyebrow: "S4 · SOS ledger entry", type: "drawer" };
    case "contrib-receipt":
      return { title: "SOS contribution receipt", eyebrow: contrib?.id ?? "Receipt", size: "sm" };
    case "contrib-retry":
      return { title: "Retry failed contribution?", eyebrow: contrib?.id, size: "sm" };
    case "claim-detail":
      return { title: claim ? `${claim.city} · ${claim.id}` : "Claim breakdown", eyebrow: "S5 · crisis disbursement", type: "drawer" };
    case "tier-matrix":
      return { title: "SOS coverage tier comparison", eyebrow: "S6 · full protection matrix", size: "xl" };
    case "calculator":
      return { title: "Coverage & reserve calculator", eyebrow: "S2 · tier projection", size: "md" };
    case "nok":
      return { title: "Emergency contact & embassy", eyebrow: "S3 · nominated next of kin", type: "drawer" };
    case "policy":
      return { title: policy?.title ?? "H-9 SOS fund policy", eyebrow: "S7 · terms, caps & exclusions", type: "drawer" };
    case "certificate":
      return { title: "SOS protection certificate", eyebrow: "F-11 · member verification", size: "md" };
    case "audit":
      return { title: "SOS fund audit log", eyebrow: "S8 · immutable trail", type: "drawer" };
    case "export":
      return { title: "Export SOS records", eyebrow: "HMAC-signed CSV", size: "md" };
    case "help":
      return { title: "How the SOS Emergency Fund works", eyebrow: "F-11 · guide", type: "drawer" };
    case "support":
      return { title: "SOS finance desk", eyebrow: "SIMULATED · support adapter", type: "drawer" };
    default:
      return { title: "SOS Emergency Fund" };
  }
}

function PauseMandatePanel({
  status,
  isPending,
  onSubmit,
  onCancel,
}: {
  status: SosCoverageStatus;
  isPending: boolean;
  onSubmit: (action: "pause" | "resume" | "deactivate", reason: string) => void;
  onCancel: () => void;
}) {
  const [reason, setReason] = useState("Between contracts — resume next payroll");
  const [action, setAction] = useState<"pause" | "resume" | "deactivate">(status === "active" ? "pause" : "resume");
  return (
    <div>
      <div className="wm-option-grid">
        {status !== "active" && (
          <button type="button" className={`wm-option ${action === "resume" ? "is-selected" : ""}`} onClick={() => setAction("resume")}>
            <span className="wm-option__copy"><strong>Resume active mandate</strong><small>Restores scheduled auto-debits</small></span>
            <span className="wm-radio" />
          </button>
        )}
        {status === "active" && (
          <button type="button" className={`wm-option ${action === "pause" ? "is-selected" : ""}`} onClick={() => setAction("pause")}>
            <span className="wm-option__copy"><strong>Pause (30-day grace)</strong><small>Keeps your tier active for 30 days</small></span>
            <span className="wm-radio" />
          </button>
        )}
        <button type="button" className={`wm-option ${action === "deactivate" ? "is-selected" : ""}`} onClick={() => setAction("deactivate")}>
          <span className="wm-option__copy"><strong>Set inactive</strong><small>Stops debits until you re-enroll</small></span>
          <span className="wm-radio" />
        </button>
      </div>
      <label className="wm-label-text mt-3" htmlFor="wm-pause-reason">Reason</label>
      <input id="wm-pause-reason" className="form-control wm-input" value={reason} onChange={(e) => setReason(e.target.value)} />
      <div className="wm-modal-actions">
        <button type="button" className="btn wm-btn wm-btn--ghost" onClick={onCancel}>Cancel</button>
        <button type="button" className="btn wm-btn wm-btn--sos" disabled={isPending} onClick={() => onSubmit(action, reason)}>
          {isPending ? <><span className="wm-spin" /> Saving</> : "Update status"}
        </button>
      </div>
    </div>
  );
}

function TierCalculatorPanel({
  currentBalanceKes,
  onApply,
}: {
  currentBalanceKes: number;
  onApply: (amount: number, cadence: SosCadence) => void;
}) {
  const [amount, setAmount] = useState(1_500);
  const [cadence, setCadence] = useState<SosCadence>("monthly");
  const [months, setMonths] = useState(6);
  const mult = cadence === "weekly" ? 4.33 : cadence === "biweekly" ? 2.16 : 1;
  const projected = Math.round(currentBalanceKes + amount * mult * months);
  const tierLabel = projected > 10_000 ? "Full Repatriation" : projected >= 2_000 ? "Standard Extraction" : "Basic Shield";

  return (
    <div>
      <label className="wm-label-text" htmlFor="wm-calc-amt">Contribution per cycle: <strong className="wm-num">{kes(amount)}</strong></label>
      <input id="wm-calc-amt" type="range" min={200} max={10_000} step={100} className="form-range" value={amount} onChange={(e) => setAmount(Number(e.target.value))} />
      <div className="wm-preset-row mt-2">
        {(["monthly", "biweekly", "weekly"] as const).map((c) => (
          <button key={c} type="button" className={cadence === c ? "is-active" : ""} onClick={() => setCadence(c)}>
            {c === "biweekly" ? "2-weekly" : c[0].toUpperCase() + c.slice(1)}
          </button>
        ))}
      </div>
      <label className="wm-label-text" htmlFor="wm-calc-mo">Horizon: <strong className="wm-num">{months} months</strong></label>
      <input id="wm-calc-mo" type="range" min={1} max={24} className="form-range" value={months} onChange={(e) => setMonths(Number(e.target.value))} />
      <dl className="wm-review mt-2">
        <div><dt>Current balance</dt><dd className="wm-num">{kes(currentBalanceKes)}</dd></div>
        <div><dt>Projected in {months} mo</dt><dd className="wm-num">{kes(projected)}</dd></div>
        <div className="is-total"><dt>Projected tier</dt><dd>{tierLabel}</dd></div>
      </dl>
      <div className="wm-modal-actions">
        <button type="button" className="btn wm-btn wm-btn--sos" onClick={() => onApply(amount, cadence)}>
          Apply {kes(amount)} plan <i className="bi bi-arrow-right" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

const nokSchema = z.object({
  emergencyContactName: z.string().trim().min(3, "Enter full name."),
  emergencyContactPhone: z.string().trim().min(9, "Enter +254 phone."),
  emergencyContactRelation: z.string().trim().min(2, "Enter relation."),
  emergencyContactCounty: z.string().trim().min(2, "Enter county."),
  hostCountry: z.string().trim().min(2, "Enter host country."),
});

function NextOfKinForm({
  mandate,
  isPending,
  onSave,
}: {
  mandate: SosFundDashboardData["mandate"];
  isPending: boolean;
  onSave: (vals: z.infer<typeof nokSchema>) => void;
}) {
  const form = useForm<z.infer<typeof nokSchema>>({
    resolver: zodResolver(nokSchema),
    defaultValues: {
      emergencyContactName: mandate.emergencyContactName,
      emergencyContactPhone: mandate.emergencyContactPhone,
      emergencyContactRelation: mandate.emergencyContactRelation,
      emergencyContactCounty: mandate.emergencyContactCounty,
      hostCountry: mandate.hostCountry,
    },
  });
  return (
    <form onSubmit={(e) => void form.handleSubmit(onSave)(e)}>
      <label className="wm-label-text" htmlFor="wm-f-nok-n">Full name</label>
      <input id="wm-f-nok-n" className="form-control wm-input" {...form.register("emergencyContactName")} />
      <label className="wm-label-text mt-3" htmlFor="wm-f-nok-p">Phone (+254)</label>
      <input id="wm-f-nok-p" className="form-control wm-input wm-num" {...form.register("emergencyContactPhone")} />
      <label className="wm-label-text mt-3" htmlFor="wm-f-nok-r">Relationship</label>
      <input id="wm-f-nok-r" className="form-control wm-input" {...form.register("emergencyContactRelation")} />
      <label className="wm-label-text mt-3" htmlFor="wm-f-nok-c">Kenyan county</label>
      <input id="wm-f-nok-c" className="form-control wm-input" {...form.register("emergencyContactCounty")} />
      <label className="wm-label-text mt-3" htmlFor="wm-f-nok-h">Host country &amp; city</label>
      <input id="wm-f-nok-h" className="form-control wm-input" {...form.register("hostCountry")} />
      <p className="wm-note"><i className="bi bi-info-circle" aria-hidden="true" /> SIMULATED · updates your local SOS contact card.</p>
      <div className="wm-modal-actions">
        <button type="submit" className="btn wm-btn wm-btn--sos w-100" disabled={isPending}>
          {isPending ? "Saving..." : "Save emergency contact"}
        </button>
      </div>
    </form>
  );
}

function ExportPanel({
  isPending,
  onExport,
}: {
  isPending: boolean;
  onExport: (opts: { includeClaims: boolean; includeAudit: boolean }) => void;
}) {
  const [includeClaims, setIncludeClaims] = useState(true);
  const [includeAudit, setIncludeAudit] = useState(true);
  return (
    <div>
      <label className="wm-switch-row">
        <span><strong>Include claims &amp; crisis disbursements</strong><small>Appends all J-10 linked SOS claim rows.</small></span>
        <input type="checkbox" className="form-check-input" checked={includeClaims} onChange={(e) => setIncludeClaims(e.target.checked)} />
      </label>
      <label className="wm-switch-row">
        <span><strong>Include HMAC-signed audit log</strong><small>Adds tamper-evident signature footer.</small></span>
        <input type="checkbox" className="form-check-input" checked={includeAudit} onChange={(e) => setIncludeAudit(e.target.checked)} />
      </label>
      <p className="wm-note"><i className="bi bi-info-circle" aria-hidden="true" /> SIMULATED · CSV is generated locally in your browser.</p>
      <div className="wm-modal-actions">
        <button type="button" className="btn wm-btn wm-btn--sos w-100" disabled={isPending} onClick={() => onExport({ includeClaims, includeAudit })}>
          {isPending ? <><span className="wm-spin" /> Signing CSV</> : <><i className="bi bi-download" aria-hidden="true" /> Download signed CSV</>}
        </button>
      </div>
    </div>
  );
}

function SupportNotePanel({ onSubmitted }: { onSubmitted: (topic: string) => void }) {
  const [topic, setTopic] = useState("Contribution or mandate");
  const [msg, setMsg] = useState("Please verify my SOS fund mandate and next collection date.");
  const [done, setDone] = useState(false);
  if (done) {
    return (
      <div className="wm-result wm-result--ok">
        <i className="bi bi-check2-circle" aria-hidden="true" />
        <div>
          <strong>Support note prepared ({topic})</strong>
          <small>SIMULATED · kept in this preview only; no WhatsApp or SMS was sent.</small>
        </div>
      </div>
    );
  }
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        setDone(true);
        onSubmitted(topic);
      }}
    >
      <label className="wm-label-text" htmlFor="wm-sos-sup-t">Topic</label>
      <select id="wm-sos-sup-t" className="form-select wm-input" value={topic} onChange={(e) => setTopic(e.target.value)}>
        <option>Contribution or mandate</option>
        <option>Claim reimbursement check</option>
        <option>Tier threshold question</option>
        <option>Emergency contact verification</option>
      </select>
      <label className="wm-label-text mt-3" htmlFor="wm-sos-sup-m">Message</label>
      <textarea id="wm-sos-sup-m" rows={4} required minLength={8} className="form-control wm-input" value={msg} onChange={(e) => setMsg(e.target.value)} />
      <p className="wm-note"><i className="bi bi-whatsapp" aria-hidden="true" /> SIMULATED · WhatsApp Cloud adapter is in preview mode.</p>
      <button type="submit" className="btn wm-btn wm-btn--sos w-100 mt-3">Prepare simulated support note</button>
    </form>
  );
}
