/**
 * WORKMO · PAGE AD-10 — Recruiters / Ground Teams (/admin/recruiters)
 * Recruitment-team command center: recruiters table, commission engine
 * (500 KES/head · monthly recurring · 50 KES referrals), payout runs,
 * referrals ledger, leaderboard, audit + clawbacks. RBAC hidden-not-disabled.
 */
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@/admin-dashboard/router";
import {
  flexRender, getCoreRowModel, getPaginationRowModel, getSortedRowModel, useReactTable,
} from "@tanstack/react-table";
import type { ColumnDef, RowSelectionState, SortingState } from "@tanstack/react-table";
import {
  Bar, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";

import pageCss from "@/admin-dashboard/styles/pages/admin-recruiters.css-text";
import { useOverlayNav, usePageStyle } from "@/admin-dashboard/lib/hooks";
import { cssVar, kes, kesShort, maskPhone, relativeTime, fmtDate, fmtDateTime, seeded } from "@/admin-dashboard/lib/format";
import {
  kpisOf, payableOf, queueOf, useData, useRole,
} from "@/admin-dashboard/state/store";
import type { Db } from "@/admin-dashboard/state/store";
import { CHANNEL_META, REGIONS, earningsSeries } from "@/admin-dashboard/data/mock";
import type { Commission, Recruiter } from "@/admin-dashboard/data/mock";
import {
  ActionsMenu, Avatar, COMMISSION_STATUS, Empty, KpiCard, PAYOUT_STATUS,
  RECRUITER_STATUS, SectionCard, StatusBadge,
} from "@/admin-dashboard/components/ui";
import { FlashProvider, useFlash } from "@/admin-dashboard/components/FlashProvider";
import OverlayHost from "./recruiter-overlays";

export default function AdminRecruiters() {
  usePageStyle("admin-recruiters", pageCss);
  return (
    <FlashProvider>
      <div className="page-admin-recruiters">
        <PageHead />
        <AlertsStrip />
        <KpiRow />
        <div className="mt-3 d-grid" style={{ gap: "1rem" }}>
          <RecruitersTable />
          <div className="row g-3">
            <div className="col-12 col-xl-7"><CommissionEngine /></div>
            <div className="col-12 col-xl-5"><ReferralsLedger /></div>
          </div>
          <PayoutRun />
          <div className="row g-3">
            <div className="col-12 col-xl-5"><Leaderboard /></div>
            <div className="col-12 col-xl-7"><AuditSection /></div>
          </div>
        </div>
        <div className="wm-page-foot mt-4">
          <span><i className="bi bi-shield-lock me-1" /> Every action on this floor is audit-logged — actor · before/after · reason · IP · immutable + HMAC export.</span>
          <span className="wm-code">AD-10 · /admin/recruiters · EAT (UTC+3)</span>
        </div>
        <OverlayHost />
      </div>
    </FlashProvider>
  );
}

/* ================= Page head ================= */

function PageHead() {
  const { db } = useData();
  const { can } = useRole();
  const nav = useOverlayNav();
  const k = kpisOf(db);
  const sync = useQuery({
    queryKey: ["wm-admin-sync"],
    queryFn: async () => {
      await new Promise((r) => setTimeout(r, 450));
      return { at: "09:42 EAT", ledger: "SYNCED" };
    },
  });
  return (
    <div className="wm-page-head wm-reveal">
      <div>
        <nav className="wm-crumb" aria-label="breadcrumb">
          <Link to="/admin">Admin</Link>
          <i className="bi bi-chevron-right" />
          <span>Recruiters &amp; Ground Teams</span>
        </nav>
        <h1 className="wm-page-title">Recruiters &amp; Ground Teams</h1>
        <p className="wm-page-sub">
          {db.recruiters.filter((r) => r.status !== "removed").length} recruiters · 7 ground regions ·
          commission engine live — <strong>500 KES/head</strong> · monthly recurring · <strong>50 KES</strong> referral per active client
        </p>
      </div>
      <div className="d-flex align-items-center gap-2 flex-wrap">
        <button
          className="wm-sync-chip"
          onClick={() => void sync.refetch()}
          title="Re-check ledger & M-Pesa sync"
        >
          <span className={`wm-dot wm-dot--green ${sync.isFetching ? "wm-pulse-gold" : ""}`} />
          {sync.isFetching ? "Syncing…" : `Ledger ${sync.data?.ledger ?? "SYNCED"} · ${sync.data?.at ?? "09:42 EAT"}`}
          <i className={`bi bi-arrow-clockwise ${sync.isFetching ? "wm-spin" : ""}`} />
        </button>
        {can("audit.export") && (
          <button className="btn wm-btn-ghost btn-sm px-3" onClick={() => nav.open({ wizard: "export" })}>
            <i className="bi bi-file-earmark-lock me-1" /> Audit export
          </button>
        )}
        {can("payout.run") && (
          <button
            className="btn wm-btn-accent btn-sm px-3"
            onClick={() => nav.open({ wizard: "payout" })}
            disabled={k.queueCount === 0}
            title={k.queueCount === 0 ? "Queue is empty" : undefined}
          >
            <i className="bi bi-cash-coin me-1" /> Run payout · {kes(k.payable)}
          </button>
        )}
        {can("recruiters.onboard") && (
          <button className="btn wm-btn-primary btn-sm px-3" onClick={() => nav.open({ wizard: "onboard" })}>
            <i className="bi bi-person-plus me-1" /> Onboard recruiter
          </button>
        )}
      </div>
    </div>
  );
}

/* ================= Alerts strip ================= */

function AlertsStrip() {
  const { db } = useData();
  const nav = useOverlayNav();
  const queue = queueOf(db);
  const pendingRecs = db.recruiters.filter((r) => r.status === "pending");
  const failed = db.payouts.find((p) => p.status === "failed");
  const held = db.recruiters.filter((r) => r.status === "frozen" || r.status === "suspended");

  const scrollToPayouts = () =>
    document.getElementById("wm-payout-run")?.scrollIntoView({ behavior: "smooth", block: "start" });

  return (
    <div className="wm-alerts wm-reveal" style={{ animationDelay: "40ms" }}>
      <span className="wm-alerts-label"><i className="bi bi-lightning-charge-fill" /> Action needed</span>
      {pendingRecs.length > 0 && (
        <button className="wm-chip wm-chip--gold wm-pulse-gold" onClick={() => nav.open({ confirm: `approve:${pendingRecs[0]!.id}` })}>
          <i className="bi bi-hourglass-split" /> {pendingRecs.length} recruiters awaiting approval
        </button>
      )}
      {failed && (
        <button className="wm-chip wm-chip--hot wm-pulse" onClick={() => nav.open({ payout: failed.id })}>
          <i className="bi bi-exclamation-triangle" /> Payout {failed.id} failed — {kes(failed.totalKes)} held
        </button>
      )}
      {queue.length > 0 && (
        <button className="wm-chip wm-chip--gold" onClick={scrollToPayouts}>
          <i className="bi bi-cash-coin" /> {queue.length} commissions · {kes(queue.reduce((s, c) => s + c.amountKes, 0))} to settle
        </button>
      )}
      {held.map((r) => (
        <button key={r.id} className="wm-chip" onClick={() => nav.open({ recruiter: r.id })}>
          <i className={`bi ${r.status === "frozen" ? "bi-snow2" : "bi-slash-circle"}`} />
          {r.name} {r.status}
        </button>
      ))}
    </div>
  );
}

/* ================= S1 · KPI row ================= */

function KpiRow() {
  const { db } = useData();
  const k = kpisOf(db);
  const spark = useMemo(() => {
    const r = seeded("ad10-kpi");
    return Array.from({ length: 6 }, () => Array.from({ length: 8 }, () => Math.round(r() * 100)));
  }, []);
  const cards = [
    { icon: "bi-person-badge", tone: "navy" as const, label: "Recruiters active", value: k.active, delta: { dir: "up" as const, text: "+2 this month" }, spark: spark[0] },
    { icon: "bi-person-plus", tone: "blue" as const, label: "Recruits this month", value: k.recruitsMonth, delta: { dir: "up" as const, text: "+6 vs Jan pace" }, spark: spark[1] },
    { icon: "bi-award", tone: "green" as const, label: "Solid clients", value: k.solidClients, delta: { dir: "up" as const, text: "+3 this week" }, spark: spark[2] },
    { icon: "bi-cash-coin", tone: "gold" as const, label: "Commissions payable", value: k.payable, format: "kes" as const, delta: { dir: "flat" as const, text: `${k.queueCount} in queue` }, spark: spark[3] },
    { icon: "bi-bank2", tone: "green" as const, label: "Commissions paid · all-time", value: k.paid, format: "kes" as const, delta: { dir: "up" as const, text: "+KES 5.5K Feb" }, spark: spark[4] },
    { icon: "bi-share", tone: "purple" as const, label: "Referrals active", value: k.referralsActive, delta: { dir: "flat" as const, text: "50 KES / active client" }, spark: spark[5] },
  ];
  return (
    <div className="row g-3 wm-reveal" style={{ animationDelay: "80ms" }}>
      {cards.map((c, i) => (
        <div key={c.label} className="col-12 col-sm-6 col-lg-4 col-xxl-2">
          <KpiCard icon={c.icon} tone={c.tone} label={c.label} value={c.value} format={c.format ?? "int"} delta={c.delta} spark={c.spark} note={i === 0 ? "of " + (db.recruiters.filter((r) => r.status !== "removed").length) : undefined} />
        </div>
      ))}
    </div>
  );
}

/* ================= S2 · Recruiters table ================= */

function RecruitersTable() {
  const { db } = useData();
  const { flash } = useFlash();
  const nav = useOverlayNav();
  const [q, setQ] = useState("");
  const [region, setRegion] = useState("all");
  const [status, setStatus] = useState("all");
  const [model, setModel] = useState("all");
  const [sorting, setSorting] = useState<SortingState>([{ id: "payable", desc: true }]);

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    return db.recruiters.filter((r) => {
      if (r.status === "removed") return false;
      if (region !== "all" && r.region !== region) return false;
      if (status !== "all" && r.status !== status) return false;
      if (model !== "all" && r.model !== model) return false;
      if (s && !`${r.name} ${r.id} ${r.county} ${r.region} ${r.referralCode}`.toLowerCase().includes(s)) return false;
      return true;
    });
  }, [db.recruiters, q, region, status, model]);

  const rowsData = useMemo(
    () =>
      filtered.map((r) => ({
        ...r,
        payable: payableOf(db, r.id),
      })),
    [filtered, db]
  );

  const columns = useMemo<ColumnDef<(typeof rowsData)[number]>[]>(
    () => [
      {
        id: "name",
        accessorKey: "name",
        header: "Recruiter",
        cell: ({ row }) => (
          <div className="d-flex align-items-center gap-2">
            <Avatar name={row.original.name} size="sm" />
            <div>
              <div className="fw-semibold">{row.original.name}</div>
              <div className="wm-cell-sub">{row.original.id} · {maskPhone(row.original.phone)}</div>
            </div>
          </div>
        ),
      },
      {
        id: "region",
        accessorKey: "region",
        header: "Region",
        cell: ({ row }) => (
          <div>
            <div>{row.original.region}</div>
            <div className="wm-cell-sub">{row.original.county}</div>
          </div>
        ),
      },
      {
        id: "recruits",
        accessorKey: "recruits",
        header: "Recruits",
        cell: ({ row }) => (
          <span className="wm-num">
            {row.original.recruits}
            {row.original.recruitsThisMonth > 0 && (
              <span className="wm-mini-delta">+{row.original.recruitsThisMonth} mo</span>
            )}
          </span>
        ),
      },
      {
        id: "solid",
        accessorKey: "solid",
        header: "Solid",
        cell: ({ row }) => (
          <span className="wm-num">
            {row.original.solid}
            <span className="wm-cell-sub ms-1">{row.original.solidRate}%</span>
          </span>
        ),
      },
      {
        id: "model",
        accessorKey: "model",
        header: "Model",
        cell: ({ row }) =>
          row.original.model === "per-head" ? (
            <span className="wm-badge wm-badge--outline-gold"><i className="bi bi-person-check" /> 500 / head</span>
          ) : (
            <span className="wm-badge wm-badge--purple"><i className="bi bi-arrow-repeat" /> {kes(row.original.rateKes)}/mo</span>
          ),
      },
      {
        id: "payable",
        accessorKey: "payable",
        header: "Payable",
        cell: ({ row }) => (
          <span className={`wm-num fw-semibold ${row.original.payable > 0 ? "wm-payable-hot" : ""}`}>
            {row.original.payable > 0 ? kes(row.original.payable) : "—"}
            {row.original.status === "frozen" && row.original.payable > 0 && (
              <i className="bi bi-snow2 ms-1" title="Held while frozen" />
            )}
          </span>
        ),
      },
      {
        id: "paidKes",
        accessorKey: "paidKes",
        header: "Paid · all-time",
        cell: ({ row }) => <span className="wm-num">{kes(row.original.paidKes)}</span>,
      },
      {
        id: "status",
        accessorKey: "status",
        header: "Status",
        cell: ({ row }) => <StatusBadge meta={RECRUITER_STATUS[row.original.status]} />,
      },
      {
        id: "actions",
        header: "",
        enableSorting: false,
        cell: ({ row }) => <RowActions r={row.original} />,
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const table = useReactTable({
    data: rowsData,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getRowId: (r) => r.id,
    initialState: { pagination: { pageSize: 8 } },
  });

  const clearFilters = () => { setQ(""); setRegion("all"); setStatus("all"); setModel("all"); };
  const hasFilters = q || region !== "all" || status !== "all" || model !== "all";

  return (
    <SectionCard
      id="wm-recruiters"
      icon="bi-person-badge"
      title="Ground recruiters"
      sub="Absolute command — view, edit, pay, change model, freeze, reinstate, remove. Unauthorized actions are hidden, never disabled."
      actions={
        <>
          <div className="wm-input-icon">
            <i className="bi bi-search" />
            <input className="form-control form-control-sm" placeholder="Search name, ID, county…" value={q} onChange={(e) => setQ(e.target.value)} style={{ width: 200 }} />
          </div>
          <select className="form-select form-select-sm" style={{ width: 130 }} value={region} onChange={(e) => setRegion(e.target.value)} aria-label="Region filter">
            <option value="all">All regions</option>
            {REGIONS.map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
          <select className="form-select form-select-sm" style={{ width: 120 }} value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status filter">
            <option value="all">All statuses</option>
            <option value="active">Active</option>
            <option value="pending">Pending</option>
            <option value="frozen">Frozen</option>
            <option value="suspended">Suspended</option>
          </select>
          <select className="form-select form-select-sm d-none d-md-block" style={{ width: 130 }} value={model} onChange={(e) => setModel(e.target.value)} aria-label="Model filter">
            <option value="all">All models</option>
            <option value="per-head">Per-head 500</option>
            <option value="recurring">Recurring</option>
          </select>
        </>
      }
      bodyClass="p-0"
    >
      {/* Desktop / tablet table */}
      <div className="d-none d-md-block wm-scroll" style={{ overflowX: "auto" }}>
        <table className="wm-table">
          <thead>
            {table.getHeaderGroups().map((hg) => (
              <tr key={hg.id}>
                {hg.headers.map((h) => (
                  <th
                    key={h.id}
                    className={h.column.getCanSort() ? "is-sortable" : ""}
                    onClick={h.column.getToggleSortingHandler()}
                    aria-sort={h.column.getIsSorted() ? (h.column.getIsSorted() === "asc" ? "ascending" : "descending") : undefined}
                  >
                    {flexRender(h.column.columnDef.header, h.getContext())}
                    {h.column.getIsSorted() === "asc" && <i className="bi bi-arrow-up-short ms-1" />}
                    {h.column.getIsSorted() === "desc" && <i className="bi bi-arrow-down-short ms-1" />}
                  </th>
                ))}
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.map((row) => (
              <tr
                key={row.id}
                className={`wm-row-link ${flash[row.original.id] ?? ""}`}
                onClick={() => nav.open({ recruiter: row.original.id })}
              >
                {row.getVisibleCells().map((cell) => (
                  <td key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</td>
                ))}
              </tr>
            ))}
            {table.getRowModel().rows.length === 0 && (
              <tr><td colSpan={9}><Empty icon="bi-funnel" title="No recruiters match" sub="Adjust or clear the filters above.">{hasFilters && <button className="btn wm-btn-ghost btn-sm" onClick={clearFilters}>Clear filters</button>}</Empty></td></tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Mobile stacked cards */}
      <div className="d-md-none p-3 d-grid" style={{ gap: 10 }}>
        {table.getRowModel().rows.map((row) => {
          const r = row.original;
          return (
            <button key={r.id} className={`wm-m-card ${flash[r.id] ?? ""}`} onClick={() => nav.open({ recruiter: r.id })}>
              <div className="d-flex align-items-center gap-2">
                <Avatar name={r.name} size="sm" />
                <div className="text-start">
                  <div className="fw-semibold">{r.name}</div>
                  <div className="wm-cell-sub">{r.id} · {r.region}</div>
                </div>
                <span className="ms-auto"><StatusBadge meta={RECRUITER_STATUS[r.status]} /></span>
              </div>
              <div className="wm-m-grid">
                <span>Recruits <strong>{r.recruits}</strong></span>
                <span>Solid <strong>{r.solid}</strong></span>
                <span>Payable <strong>{r.payable > 0 ? kes(r.payable) : "—"}</strong></span>
                <span>Paid <strong>{kesShort(r.paidKes)}</strong></span>
              </div>
              <div className="d-flex align-items-center gap-2 mt-2">
                {r.model === "per-head"
                  ? <span className="wm-badge wm-badge--outline-gold">500 / head</span>
                  : <span className="wm-badge wm-badge--purple">{kes(r.rateKes)}/mo</span>}
                <span className="ms-auto" onClick={(e) => e.stopPropagation()}><RowActions r={r} /></span>
              </div>
            </button>
          );
        })}
        {table.getRowModel().rows.length === 0 && (
          <Empty icon="bi-funnel" title="No recruiters match" sub="Adjust or clear the filters.">{hasFilters && <button className="btn wm-btn-ghost btn-sm" onClick={clearFilters}>Clear filters</button>}</Empty>
        )}
      </div>

      <div className="wm-card-foot d-flex align-items-center gap-2 flex-wrap">
        <span className="wm-section-sub">
          {filtered.length} recruiter{filtered.length === 1 ? "" : "s"} · page {table.getState().pagination.pageIndex + 1} of {Math.max(1, table.getPageCount())}
        </span>
        <div className="ms-auto d-flex align-items-center gap-2">
          <select
            className="form-select form-select-sm"
            style={{ width: 90 }}
            value={table.getState().pagination.pageSize}
            onChange={(e) => table.setPageSize(Number(e.target.value))}
            aria-label="Rows per page"
          >
            {[8, 12, 20].map((n) => <option key={n} value={n}>{n} / page</option>)}
          </select>
          <button className="btn wm-btn-ghost btn-sm" onClick={() => table.previousPage()} disabled={!table.getCanPreviousPage()}>
            <i className="bi bi-chevron-left" />
          </button>
          <button className="btn wm-btn-ghost btn-sm" onClick={() => table.nextPage()} disabled={!table.getCanNextPage()}>
            <i className="bi bi-chevron-right" />
          </button>
        </div>
      </div>
    </SectionCard>
  );
}

function RowActions({ r }: { r: Recruiter & { payable: number } }) {
  const { can } = useRole();
  const nav = useOverlayNav();
  return (
    <ActionsMenu
      label={`Actions for ${r.name}`}
      items={[
        { icon: "bi-eye", label: "View profile", onClick: () => nav.open({ recruiter: r.id }) },
        { icon: "bi-pencil-square", label: "Edit recruiter", show: can("recruiters.edit"), onClick: () => nav.open({ edit: r.id }) },
        { icon: "bi-cash-coin", label: `Pay now · ${kes(r.payable)}`, show: can("payout.run") && r.payable > 0 && r.status !== "frozen", onClick: () => nav.open({ wizard: "payout", for: r.id }) },
        { icon: "bi-arrow-left-right", label: "Change commission model", show: can("recruiters.model"), onClick: () => nav.open({ confirm: `model:${r.id}` }) },
        { icon: "bi-check2-circle", label: "Approve & activate", show: can("recruiters.approve") && r.status === "pending", onClick: () => nav.open({ confirm: `approve:${r.id}` }) },
        { icon: "bi-snow2", label: "Freeze recruiter", show: can("recruiters.freeze") && r.status === "active", onClick: () => nav.open({ confirm: `freeze:${r.id}` }) },
        { icon: "bi-sun", label: "Reinstate (unfreeze)", show: can("recruiters.freeze") && (r.status === "frozen" || r.status === "suspended"), onClick: () => nav.open({ confirm: `unfreeze:${r.id}` }) },
        { icon: "bi-trash3", label: "Remove recruiter", danger: true, show: can("recruiters.remove") && r.status !== "pending", onClick: () => nav.open({ confirm: `remove:${r.id}` }) },
      ]}
    />
  );
}

/* ================= S4 · Commission engine ================= */

export function EngineChart({ r, height = 230 }: { r: Recruiter; height?: number }) {
  const data = useMemo(() => earningsSeries(r), [r]);
  return (
    <div style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 6, right: 8, left: -14, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={cssVar("--border-subtle")} vertical={false} />
          <XAxis dataKey="week" tick={{ fontSize: 11, fill: cssVar("--text-3") }} axisLine={false} tickLine={false} />
          <YAxis tickFormatter={(v: number) => kesShort(v)} tick={{ fontSize: 11, fill: cssVar("--text-3") }} axisLine={false} tickLine={false} />
          <Tooltip
            formatter={(v) => kes(Number(v))}
            contentStyle={{
              background: cssVar("--surface-1"), border: `1px solid ${cssVar("--border-subtle")}`,
              borderRadius: 10, fontSize: "0.78rem", fontFamily: "var(--font-ui)",
            }}
          />
          <Bar dataKey="projected" name="Projected" fill={cssVar("--brand-accent")} fillOpacity={0.45} radius={[4, 4, 0, 0]} barSize={16} />
          <Line dataKey="actual" name="Actual" stroke={cssVar("--brand-primary")} strokeWidth={2.5} dot={false} />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

function CommissionEngine() {
  const { db } = useData();
  const { can } = useRole();
  const nav = useOverlayNav();
  const active = db.recruiters.filter((r) => r.status !== "removed" && r.status !== "pending");
  const [selId, setSelId] = useState("WM-RCT-0001");
  const r = db.recruiters.find((x) => x.id === selId) ?? active[0]!;

  return (
    <SectionCard
      id="wm-engine"
      icon="bi-gear-wide-connected"
      title="Commission engine"
      sub="Per recruiter: model · rate · placed · recurring active clients · projected vs actual · payout schedule."
      actions={
        <select className="form-select form-select-sm" style={{ width: 190 }} value={r.id} onChange={(e) => setSelId(e.target.value)} aria-label="Select recruiter">
          {active.map((x) => <option key={x.id} value={x.id}>{x.name} · {x.id}</option>)}
        </select>
      }
    >
      <div className="row g-3">
        <div className="col-12 col-md-5">
          <div className="wm-rules">
            <div className="wm-rule"><i className="bi bi-person-check wm-rule-icon wm-rule-icon--gold" /><div><strong>Per-head</strong> — 500 KES credited the moment a recruit turns <em>solid</em> (job officially acquired).</div></div>
            <div className="wm-rule"><i className="bi bi-arrow-repeat wm-rule-icon wm-rule-icon--purple" /><div><strong>Recurring</strong> — monthly KES for each abroad-active client the recruiter placed (recruiter-elected, locked).</div></div>
            <div className="wm-rule"><i className="bi bi-share wm-rule-icon wm-rule-icon--blue" /><div><strong>Referral</strong> — 50 KES per active client brought by a referred recruiter, recurring while the client stays active.</div></div>
            <div className="wm-rule"><i className="bi bi-arrow-counterclockwise wm-rule-icon wm-rule-icon--red" /><div><strong>Clawback</strong> — on fraud or withdrawn placement; deducted from the next cycle, 4-eyes + audit.</div></div>
          </div>
        </div>
        <div className="col-12 col-md-7">
          <div className="wm-engine-profile">
            <div className="d-flex align-items-center gap-2 flex-wrap">
              <Avatar name={r.name} />
              <div>
                <div className="fw-semibold">{r.name}</div>
                <div className="wm-cell-sub">{r.region} · joined {fmtDate(r.joinedAt)}</div>
              </div>
              <span className="ms-auto">
                {r.model === "per-head"
                  ? <span className="wm-badge wm-badge--outline-gold">per-head · 500 KES</span>
                  : <span className="wm-badge wm-badge--purple">recurring · {kes(r.rateKes)}/mo</span>}
              </span>
            </div>
            <dl className="wm-def mt-3">
              <dt>Recruits placed</dt><dd>{r.recruits} total · {r.solid} solid ({r.solidRate}%)</dd>
              <dt>Recurring base</dt><dd>{r.activeAbroad} abroad-active clients{r.model === "recurring" ? ` → ${kes(r.activeAbroad * r.rateKes)}/mo` : " (per-head model)"}</dd>
              <dt>Payout schedule</dt><dd>{r.paymentForm === "instant" ? "Instant on every solid credit" : "Monthly cycle — next run 28 Feb 2026"}</dd>
              <dt>Pay channel</dt><dd><i className="bi bi-lock-fill me-1 wm-lock-icon" />{r.payDetail} <span className="wm-cell-sub">(locked — change via request)</span></dd>
            </dl>
          </div>
          <div className="d-flex align-items-center gap-3 mt-2 mb-1">
            <span className="wm-legend"><span className="wm-legend-swatch wm-legend-swatch--gold" /> Projected</span>
            <span className="wm-legend"><span className="wm-legend-swatch wm-legend-swatch--blue" /> Actual</span>
            {can("recruiters.view") && (
              <button className="wm-toast-action ms-auto" onClick={() => nav.open({ recruiter: r.id, tab: "earnings" })}>
                Full earnings <i className="bi bi-arrow-right" />
              </button>
            )}
          </div>
          <EngineChart r={r} />
        </div>
      </div>
    </SectionCard>
  );
}

/* ================= S5 · Payout run ================= */

function PayoutRun() {
  const { db } = useData();
  const { flash } = useFlash();
  const { can } = useRole();
  const nav = useOverlayNav();
  const [rowSelection, setRowSelection] = useState<RowSelectionState>({});
  const queue = useMemo(() => queueOf(db), [db]);

  const columns = useMemo<ColumnDef<Commission>[]>(
    () => [
      {
        id: "select",
        header: ({ table }) =>
          can("payout.run") ? (
            <input
              type="checkbox"
              className="form-check-input"
              checked={table.getIsAllRowsSelected()}
              ref={(el) => { if (el) el.indeterminate = table.getIsSomeRowsSelected(); }}
              onChange={table.getToggleAllRowsSelectedHandler()}
              aria-label="Select all"
            />
          ) : null,
        cell: ({ row }) =>
          can("payout.run") ? (
            <input
              type="checkbox"
              className="form-check-input"
              checked={row.getIsSelected()}
              disabled={!row.getCanSelect()}
              onChange={row.getToggleSelectedHandler()}
              onClick={(e) => e.stopPropagation()}
              aria-label={`Select ${row.original.id}`}
            />
          ) : null,
        enableSorting: false,
      },
      {
        id: "commission",
        accessorKey: "id",
        header: "Commission",
        cell: ({ row }) => (
          <div>
            <div className="fw-semibold">{row.original.id}</div>
            <div className="wm-cell-sub">{row.original.recruitName}</div>
          </div>
        ),
      },
      {
        id: "recruiter",
        header: "Recruiter",
        cell: ({ row }) => {
          const r = db.recruiters.find((x) => x.id === row.original.recruiterId);
          return (
            <button className="wm-link-cell" onClick={(e) => { e.stopPropagation(); nav.open({ recruiter: row.original.recruiterId }); }}>
              {r?.name ?? row.original.recruiterId}
            </button>
          );
        },
      },
      {
        id: "trigger",
        header: "Trigger",
        cell: ({ row }) => <TriggerBadge trigger={row.original.trigger} />,
      },
      {
        id: "amountKes",
        accessorKey: "amountKes",
        header: "Amount",
        cell: ({ row }) => <span className="wm-num fw-semibold">{kes(row.original.amountKes)}</span>,
      },
      {
        id: "age",
        header: "Age",
        cell: ({ row }) => <span className="wm-cell-sub">{relativeTime(row.original.date)}</span>,
      },
      {
        id: "status",
        accessorKey: "status",
        header: "Status",
        cell: ({ row }) => <StatusBadge meta={COMMISSION_STATUS[row.original.status]} />,
      },
      {
        id: "view",
        header: "",
        enableSorting: false,
        cell: ({ row }) => (
          <button className="wm-icon-btn" style={{ width: 30, height: 30 }} aria-label={`View ${row.original.id}`}
            onClick={(e) => { e.stopPropagation(); nav.open({ commission: row.original.id }); }}>
            <i className="bi bi-arrow-up-right" style={{ fontSize: "0.8rem" }} />
          </button>
        ),
      },
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [db.recruiters, can]
  );

  const queueTable = useReactTable({
    data: queue,
    columns,
    state: { rowSelection },
    onRowSelectionChange: setRowSelection,
    getCoreRowModel: getCoreRowModel(),
    getRowId: (c) => c.id,
    enableRowSelection: () => can("payout.run"),
  });

  const selected = queueTable.getSelectedRowModel().rows.map((r) => r.original);
  const selectedTotal = selected.reduce((s, c) => s + c.amountKes, 0);

  return (
    <SectionCard
      id="wm-payout-run"
      icon="bi-send-check"
      title="Payout run"
      sub="Batch-settle commissions to recruiter wallets (R-4), M-Pesa B2C or bank EFT — every settlement posts to the ledger."
      actions={<span className="wm-sim">Simulated · ledger posting on</span>}
      bodyClass="p-0"
    >
      <div className="row g-0">
        <div className="col-12 col-lg-7" style={{ borderRight: "1px solid var(--border-subtle)" }}>
          <div className="wm-queue-head">
            <span className="fw-semibold" style={{ fontSize: "0.84rem" }}>Settlement queue</span>
            <span className="wm-section-sub">{queue.length} items · {kes(queue.reduce((s, c) => s + c.amountKes, 0))}</span>
            {can("payout.run") && queue.length > 0 && (
              <button
                className="wm-toast-action ms-auto"
                onClick={() => {
                  queueTable.toggleAllRowsSelected(true);
                }}
              >
                Select all
              </button>
            )}
          </div>
          <div className="wm-scroll" style={{ overflowX: "auto" }}>
            <table className="wm-table">
              <thead>
                {queueTable.getHeaderGroups().map((hg) => (
                  <tr key={hg.id}>
                    {hg.headers.map((h) => (
                      <th key={h.id}>{flexRender(h.column.columnDef.header, h.getContext())}</th>
                    ))}
                  </tr>
                ))}
              </thead>
              <tbody>
                {queueTable.getRowModel().rows.map((row) => (
                  <tr
                    key={row.id}
                    className={`wm-row-link ${row.getIsSelected() ? "is-selected" : ""} ${flash[row.original.id] ?? ""}`}
                    onClick={() => nav.open({ commission: row.original.id })}
                  >
                    {row.getVisibleCells().map((cell) => (
                      <td key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</td>
                    ))}
                  </tr>
                ))}
                {queue.length === 0 && (
                  <tr><td colSpan={8}><Empty icon="bi-check2-all" title="Queue is clear" sub="New commissions land here the moment a recruit turns solid or a recurring cycle ticks." /></td></tr>
                )}
              </tbody>
            </table>
          </div>
          {can("payout.run") && queue.length > 0 && (
            <div className="wm-queue-bar">
              <span className="wm-section-sub">
                <strong className="text-body">{selected.length}</strong> selected · <strong className="text-body">{kes(selectedTotal)}</strong>
                {selectedTotal > 2000 && <span className="wm-badge wm-badge--gold ms-2"><i className="bi bi-people-fill" /> 4-eyes co-sign required</span>}
              </span>
              <button
                className="btn wm-btn-accent btn-sm px-3"
                disabled={selected.length === 0}
                onClick={() => nav.open({ wizard: "payout", sel: selected.map((c) => c.id).join(",") })}
              >
                <i className="bi bi-send-check me-1" /> Pay selected
              </button>
            </div>
          )}
          {!can("payout.run") && (
            <div className="wm-queue-bar">
              <span className="wm-section-sub"><i className="bi bi-lock-fill me-1 wm-lock-icon" /> Your role can view the queue — settlement controls are hidden (RBAC).</span>
            </div>
          )}
        </div>
        <div className="col-12 col-lg-5">
          <div className="wm-queue-head">
            <span className="fw-semibold" style={{ fontSize: "0.84rem" }}>Payout history</span>
            <span className="wm-section-sub">{db.payouts.length} runs</span>
          </div>
          <div className="wm-history">
            {db.payouts.map((p) => (
              <button key={p.id} className={`wm-history-row ${flash[p.id] ?? ""}`} onClick={() => nav.open({ payout: p.id })}>
                <span className={`wm-history-icon ${p.status === "failed" ? "wm-history-icon--red" : p.status === "processing" ? "wm-history-icon--blue" : "wm-history-icon--green"}`}>
                  <i className={`bi ${CHANNEL_META[p.channel].icon}`} />
                </span>
                <span className="wm-history-main">
                  <span className="d-flex align-items-center gap-2">
                    <strong style={{ fontSize: "0.82rem" }}>{p.id}</strong>
                    <StatusBadge meta={PAYOUT_STATUS[p.status]} />
                  </span>
                  <span className="wm-cell-sub d-block">
                    {fmtDateTime(p.date)} · {p.recipients.length} recruiters · {p.items} items · {CHANNEL_META[p.channel].label.split("·")[0]}
                  </span>
                </span>
                <span className="wm-num fw-semibold">{kes(p.totalKes)}</span>
                <i className="bi bi-chevron-right wm-cell-sub" />
              </button>
            ))}
          </div>
          {db.payouts.some((p) => p.status === "failed") && can("payout.run") && (
            <div className="wm-card-foot">
              <button
                className="btn wm-btn-danger btn-sm w-100"
                onClick={() => {
                  const f = db.payouts.find((p) => p.status === "failed");
                  if (f) nav.open({ confirm: `retry:${f.id}` });
                }}
              >
                <i className="bi bi-arrow-clockwise me-1" /> Retry failed run WM-PAY-2026-0029
              </button>
            </div>
          )}
        </div>
      </div>
    </SectionCard>
  );
}

function TriggerBadge({ trigger }: { trigger: Commission["trigger"] }) {
  if (trigger === "solid") return <span className="wm-badge wm-badge--green"><i className="bi bi-award" /> Solid · head</span>;
  if (trigger === "recurring") return <span className="wm-badge wm-badge--purple"><i className="bi bi-arrow-repeat" /> Recurring</span>;
  return <span className="wm-badge wm-badge--blue"><i className="bi bi-share" /> Referral</span>;
}

/* ================= S6 · Referrals ledger ================= */

function ReferralsLedger() {
  const { db } = useData();
  const nav = useOverlayNav();
  const total = db.referrals.reduce((s, r) => s + r.earningsKes, 0);
  const activeClients = db.referrals.reduce((s, r) => s + r.activeClients, 0);
  return (
    <SectionCard
      id="wm-referrals"
      icon="bi-share"
      title="Referrals ledger"
      sub="50 KES per active client brought by a referred recruiter — recurring while the client stays active. Attribution chain locked."
      actions={<span className="wm-badge wm-badge--blue">{activeClients} attributed clients · {kes(total)} earned</span>}
      bodyClass="p-0"
    >
      <div className="wm-scroll" style={{ overflowX: "auto" }}>
        <table className="wm-table">
          <thead>
            <tr>
              <th>Chain</th>
              <th>Since</th>
              <th>Active clients</th>
              <th>Earnings</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {db.referrals.map((rf) => {
              const referrer = db.recruiters.find((r) => r.id === rf.referrerId);
              return (
                <tr key={rf.id} className="wm-row-link" onClick={() => referrer && nav.open({ recruiter: referrer.id, tab: "referrals" })}>
                  <td>
                    <div className="wm-chain">
                      <span className="wm-chain-node">
                        <Avatar name={referrer?.name ?? "??"} size="sm" /> {referrer?.name ?? rf.referrerId}
                      </span>
                      <i className="bi bi-arrow-right wm-chain-arrow" />
                      <span className={`wm-chain-node ${rf.referredRecruiterId ? "" : "wm-chain-node--dim"}`}>{rf.referredName}</span>
                    </div>
                    <div className="wm-cell-sub mt-1">{rf.id}{rf.referredRecruiterId ? ` → ${rf.referredRecruiterId}` : ""}</div>
                  </td>
                  <td className="wm-cell-sub">{fmtDate(rf.since)}</td>
                  <td><span className="wm-num fw-semibold">{rf.activeClients}</span> <span className="wm-cell-sub">× 50</span></td>
                  <td><span className={`wm-num ${rf.earningsKes > 0 ? "fw-semibold wm-payable-hot" : "wm-cell-sub"}`}>{rf.earningsKes > 0 ? kes(rf.earningsKes) : "—"}</span></td>
                  <td>
                    {rf.status === "active"
                      ? <span className="wm-badge wm-badge--green"><i className="bi bi-broadcast" /> Active</span>
                      : <span className="wm-badge wm-badge--slate">Paused</span>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </SectionCard>
  );
}

/* ================= S7 · Leaderboard ================= */

function Leaderboard() {
  const { db } = useData();
  const nav = useOverlayNav();
  const [tab, setTab] = useState<"placements" | "solid" | "region">("placements");
  const pool = db.recruiters.filter((r) => r.status === "active");

  const byPlacements = [...pool].sort((a, b) => b.placementsThisMonth - a.placementsThisMonth);
  const bySolid = [...pool].sort((a, b) => b.solidRate - a.solidRate);
  const regions = useMemo(() => {
    const m = new Map<string, { placements: number; recruiters: number }>();
    for (const r of pool) {
      const cur = m.get(r.region) ?? { placements: 0, recruiters: 0 };
      cur.placements += r.placementsThisMonth;
      cur.recruiters += 1;
      m.set(r.region, cur);
    }
    return [...m.entries()].sort((a, b) => b[1].placements - a[1].placements);
  }, [pool]);
  const maxRegion = Math.max(1, ...regions.map(([, v]) => v.placements));

  const podium = tab === "placements" ? byPlacements.slice(0, 3) : bySolid.slice(0, 3);
  const rest = tab === "placements" ? byPlacements.slice(3) : bySolid.slice(3);
  const maxVal = tab === "placements" ? Math.max(1, ...pool.map((r) => r.placementsThisMonth)) : 100;
  const valOf = (r: Recruiter) => (tab === "placements" ? r.placementsThisMonth : r.solidRate);

  return (
    <SectionCard
      id="wm-leaderboard"
      icon="bi-trophy"
      title="Performance leaderboard"
      sub="February 2026 — placements, solid-rate and regional coverage across the ground network."
      bodyClass="p-0"
      actions={
        <div className="wm-pill-tabs">
          <button className={`wm-pill-tab ${tab === "placements" ? "is-active" : ""}`} onClick={() => setTab("placements")}>Placements</button>
          <button className={`wm-pill-tab ${tab === "solid" ? "is-active" : ""}`} onClick={() => setTab("solid")}>Solid rate</button>
          <button className={`wm-pill-tab ${tab === "region" ? "is-active" : ""}`} onClick={() => setTab("region")}>By region</button>
        </div>
      }
    >
      {tab !== "region" ? (
        <div className="p-3">
          <div className="wm-podium">
            {podium.map((r, i) => (
              <button key={r.id} className={`wm-podium-card wm-podium-card--${i + 1}`} onClick={() => nav.open({ recruiter: r.id, tab: "earnings" })}>
                <span className="wm-podium-rank">{i === 0 ? <i className="bi bi-trophy-fill" /> : i + 1}</span>
                <Avatar name={r.name} size={i === 0 ? "lg" : "md"} />
                <span className="wm-podium-name">{r.name}</span>
                <span className="wm-cell-sub">{r.region}</span>
                <span className="wm-podium-val">
                  {tab === "placements" ? `${valOf(r)} placed` : `${valOf(r)}% solid`}
                </span>
              </button>
            ))}
          </div>
          <div className="wm-rank-list mt-3">
            {rest.map((r, i) => (
              <button key={r.id} className="wm-rank-row" onClick={() => nav.open({ recruiter: r.id, tab: "earnings" })}>
                <span className="wm-rank-no">{i + 4}</span>
                <Avatar name={r.name} size="sm" />
                <span className="wm-rank-name">{r.name}<span className="wm-cell-sub ms-2">{r.region}</span></span>
                <span className="wm-rank-bar"><span className="wm-rank-fill" style={{ width: `${(valOf(r) / maxVal) * 100}%` }} /></span>
                <span className="wm-rank-val">{tab === "placements" ? valOf(r) : `${valOf(r)}%`}</span>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="p-3">
          {regions.map(([region, v]) => (
            <div key={region} className="wm-region-row">
              <div className="d-flex align-items-center gap-2 mb-1">
                <i className="bi bi-geo-alt-fill wm-region-pin" />
                <span className="fw-semibold" style={{ fontSize: "0.84rem" }}>{region}</span>
                <span className="wm-cell-sub">{v.recruiters} recruiter{v.recruiters === 1 ? "" : "s"}</span>
                <span className="ms-auto wm-num fw-semibold">{v.placements} placed</span>
              </div>
              <div className="wm-progress"><div className="wm-progress-bar wm-region-fill" style={{ width: `${(v.placements / maxRegion) * 100}%` }} /></div>
            </div>
          ))}
          <div className="wm-lock-note mt-3">
            <i className="bi bi-info-circle" />
            <span>Coverage gap: <strong>Eastern</strong> runs light — onboarding Halima Abdalla (Garissa) closes the North-East gap.</span>
          </div>
        </div>
      )}
    </SectionCard>
  );
}

/* ================= S8 · Audit + clawbacks ================= */

const AUDIT_ICON: [string, string][] = [
  ["onboarded", "bi-person-plus"], ["frozen", "bi-snow2"], ["suspended", "bi-slash-circle"],
  ["removed", "bi-x-circle"], ["approved", "bi-check-circle"], ["clawback", "bi-arrow-counterclockwise"],
  ["settled", "bi-cash-coin"], ["failed", "bi-exclamation-triangle"], ["model-changed", "bi-arrow-left-right"],
  ["grant", "bi-shield-plus"], ["export", "bi-download"], ["change-request", "bi-pencil-square"],
  ["marked-solid", "bi-award"], ["retried", "bi-arrow-clockwise"], ["edited", "bi-pencil"],
];

function auditIcon(action: string): string {
  return AUDIT_ICON.find(([k]) => action.includes(k))?.[1] ?? "bi-activity";
}

function AuditSection() {
  const { db } = useData();
  const { flash } = useFlash();
  const { can } = useRole();
  const nav = useOverlayNav();
  const [tab, setTab] = useState<"trail" | "clawbacks">("trail");
  const [showAll, setShowAll] = useState(false);

  const trail = showAll ? db.audit : db.audit.slice(0, 7);
  const clawbacks = db.commissions.filter((c) => c.status === "clawed-back");
  const candidates = db.commissions.filter((c) => c.status === "paid" && c.trigger === "solid").slice(0, 2);

  const openEntity = (id?: string) => {
    if (!id) return;
    if (id.startsWith("WM-RCT")) nav.open({ recruiter: id });
    else if (id.startsWith("WM-COM")) nav.open({ commission: id });
    else if (id.startsWith("WM-PAY")) nav.open({ payout: id });
    else if (id.startsWith("WM-LED")) nav.open({ recruit: id });
  };

  return (
    <SectionCard
      id="wm-audit"
      icon="bi-shield-check"
      title="Audit & clawbacks"
      sub="Immutable trail — actor · action · entity · before/after · reason · timestamp · IP/UA. HMAC-sealed exports."
      actions={
        <>
          <div className="wm-pill-tabs">
            <button className={`wm-pill-tab ${tab === "trail" ? "is-active" : ""}`} onClick={() => setTab("trail")}>Audit trail <span className="wm-badge wm-badge--slate">{db.audit.length}</span></button>
            <button className={`wm-pill-tab ${tab === "clawbacks" ? "is-active" : ""}`} onClick={() => setTab("clawbacks")}>Clawbacks <span className="wm-badge wm-badge--red">{clawbacks.length}</span></button>
          </div>
          {can("audit.export") && (
            <button className="btn wm-btn-ghost btn-sm px-3" onClick={() => nav.open({ wizard: "export" })}>
              <i className="bi bi-file-earmark-lock me-1" /> HMAC export
            </button>
          )}
        </>
      }
      bodyClass="p-0"
    >
      {tab === "trail" ? (
        <div className="wm-audit-list">
          {trail.map((a) => (
            <div key={a.id} className="wm-audit-row">
              <span className="wm-audit-icon"><i className={`bi ${auditIcon(a.action)}`} /></span>
              <div className="wm-audit-main">
                <div className="d-flex align-items-center gap-2 flex-wrap">
                  <code className="wm-audit-action">{a.action}</code>
                  <button className="wm-link-cell" onClick={() => openEntity(a.entityId)} disabled={!a.entityId}>
                    {a.entity}
                  </button>
                  <span className="wm-cell-sub">{a.id}</span>
                </div>
                {(a.before || a.after) && (
                  <div className="wm-audit-diff">
                    {a.before && <span className="wm-diff-chip wm-diff-chip--before">{a.before}</span>}
                    {a.before && a.after && <i className="bi bi-arrow-right wm-cell-sub" />}
                    {a.after && <span className="wm-diff-chip wm-diff-chip--after">{a.after}</span>}
                  </div>
                )}
                {a.reason && <div className="wm-cell-sub mt-1"><i className="bi bi-chat-left-text me-1" />{a.reason}</div>}
              </div>
              <div className="wm-audit-meta">
                <span className="wm-badge wm-badge--slate">{a.actor} · {a.role}</span>
                <span className="wm-cell-sub">{fmtDateTime(a.at)} · {relativeTime(a.at)}</span>
                <span className="wm-code">{a.ip} · {a.ua}</span>
              </div>
            </div>
          ))}
          <div className="wm-card-foot text-center">
            <button className="wm-toast-action" onClick={() => setShowAll((s) => !s)}>
              {showAll ? "Collapse trail" : `Show all ${db.audit.length} entries`} <i className={`bi bi-chevron-${showAll ? "up" : "down"}`} />
            </button>
          </div>
        </div>
      ) : (
        <div className="p-3 d-grid" style={{ gap: 12 }}>
          <div className="wm-lock-note">
            <i className="bi bi-arrow-counterclockwise" />
            <span>Clawback reverses a credited commission on fraud or withdrawn placement — deducts from the recruiter ledger, requires reason + 2FA + 4-eyes, and is immutable once posted.</span>
          </div>
          {clawbacks.map((c) => (
            <div key={c.id} className={`wm-claw-card ${flash[c.id] ?? ""}`}>
              <div className="d-flex align-items-center gap-2 flex-wrap">
                <span className="wm-badge wm-badge--red"><i className="bi bi-arrow-counterclockwise" /> Clawed back</span>
                <strong style={{ fontSize: "0.84rem" }}>{c.id}</strong>
                <span className="wm-cell-sub">{recruiterNameOf(db, c.recruiterId)}</span>
                <span className="ms-auto wm-num fw-semibold text-danger">−{kes(c.amountKes)}</span>
              </div>
              <div className="wm-cell-sub mt-1">{c.recruitName}</div>
              {c.note && <div className="wm-cell-sub mt-1"><i className="bi bi-chat-left-text me-1" />{c.note}</div>}
            </div>
          ))}
          <div className="wm-section-sub fw-semibold mt-1" style={{ fontSize: "0.72rem", letterSpacing: "0.06em", textTransform: "uppercase" }}>
            Eligible for clawback (paid · solid trigger)
          </div>
          {candidates.map((c) => (
            <div key={c.id} className="wm-claw-card">
              <div className="d-flex align-items-center gap-2 flex-wrap">
                <span className="wm-badge wm-badge--green"><i className="bi bi-check-circle" /> Paid</span>
                <strong style={{ fontSize: "0.84rem" }}>{c.id}</strong>
                <span className="wm-cell-sub">{recruiterNameOf(db, c.recruiterId)}</span>
                <span className="ms-auto wm-num fw-semibold">{kes(c.amountKes)}</span>
              </div>
              <div className="wm-cell-sub mt-1">{c.recruitName}</div>
              {can("commissions.approve") && (
                <button className="btn wm-btn-danger btn-sm mt-2" onClick={() => nav.open({ confirm: `clawback:${c.id}` })}>
                  <i className="bi bi-arrow-counterclockwise me-1" /> Claw back…
                </button>
              )}
            </div>
          ))}
          {candidates.length === 0 && <Empty icon="bi-check2-all" title="No eligible commissions" sub="Nothing paid on a solid trigger in the window." />}
        </div>
      )}
    </SectionCard>
  );
}

function recruiterNameOf(db: Db, id: string): string {
  return db.recruiters.find((r) => r.id === id)?.name ?? id;
}


