"use client";

/* J-2 Job listings — 8 sections, card and table views, bulk select, JobBag
   drawer and 17 overlays. Filters live in the URL so every view is shareable. */

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createColumnHelper, type ColumnDef } from "@tanstack/react-table";
import Link from "@/components/ui/wm-link";
import type { ContractType } from "@/types";
import type { AppJobQuery, AppJobRow, JobMode, JobSort } from "@/types/app";
import { DataTable } from "@/components/ui/data-table";
import { ContractChip, RegionChip, SectorChip } from "@/components/ui/badges";
import { useToast } from "@/components/providers";
import { useAppJobs, useJobActions, useSavedFilterSets } from "@/services/hooks";
import { contractByType } from "@/data/contracts";
import { SECTOR_LABEL, fmtDate, kes } from "@/data/format";
import {
  AlertWizard, ApplyWizard, BulkSaveDialog, ClosingModal, ContractPickerModal, EmployerModal, FiltersSheet,
  JobBagSheet, JobDetailSheet, MatchModal, ProfileModal, ReportModal, RequirementsModal, SalaryModal,
  SavedFiltersModal, ShareModal, UnsaveDialog, WithdrawDialog,
} from "@/components/app-jobs/overlays";

const SHEETS = ["detail", "bag", "filters"] as const;
type SheetKind = (typeof SHEETS)[number];
type ModalKind = Exclude<Overlay, SheetKind>;

const TABS: { id: JobMode; label: string; icon: string }[] = [
  { id: "all", label: "All jobs", icon: "bi-grid" },
  { id: "saved", label: "Saved", icon: "bi-bookmark" },
  { id: "applied", label: "Applied", icon: "bi-send" },
  { id: "recommended", label: "Recommended", icon: "bi-stars" },
  { id: "closing", label: "Closing soon", icon: "bi-hourglass-split" },
];

const SORTS: { value: JobSort; label: string }[] = [
  { value: "relevant", label: "Best match" },
  { value: "newest", label: "Newest first" },
  { value: "closing", label: "Closing soonest" },
  { value: "salary-high", label: "Salary: high to low" },
  { value: "salary-low", label: "Salary: low to high" },
];

/* ------------------------------- URL helpers ------------------------------- */

function parseQuery(p: URLSearchParams): AppJobQuery {
  const list = (k: string) => (p.get(k) ?? "").split(",").filter(Boolean);
  const mode = (p.get("mode") ?? "all") as JobMode;
  const sort = (p.get("sort") ?? "relevant") as JobSort;
  const scope = (p.get("scope") ?? "all") as AppJobQuery["scope"];
  return {
    q: p.get("q") ?? "",
    mode: TABS.some((t) => t.id === mode) ? mode : "all",
    scope: ["all", "abroad", "local"].includes(scope) ? scope : "all",
    regions: list("region"),
    sectors: list("sector"),
    contracts: list("contract") as ContractType[],
    minSalaryKes: Number(p.get("min") ?? 0) || 0,
    maxSalaryKes: Number(p.get("max") ?? 0) || Number.MAX_SAFE_INTEGER,
    matchesOnly: p.get("matches") === "1",
    sort: SORTS.some((s) => s.value === sort) ? sort : "relevant",
  };
}

function serialize(q: AppJobQuery): string {
  const p = new URLSearchParams();
  if (q.q) p.set("q", q.q);
  if (q.mode !== "all") p.set("mode", q.mode);
  if (q.scope !== "all") p.set("scope", q.scope);
  if (q.regions.length) p.set("region", q.regions.join(","));
  if (q.sectors.length) p.set("sector", q.sectors.join(","));
  if (q.contracts.length) p.set("contract", q.contracts.join(","));
  if (q.minSalaryKes > 0) p.set("min", String(q.minSalaryKes));
  if (q.maxSalaryKes < Number.MAX_SAFE_INTEGER) p.set("max", String(q.maxSalaryKes));
  if (q.matchesOnly) p.set("matches", "1");
  if (q.sort !== "relevant") p.set("sort", q.sort);
  return p.toString();
}

/* --------------------------------- the page -------------------------------- */

type Overlay =
  | "detail" | "apply" | "contract" | "match" | "requirements" | "employer" | "share" | "report" | "alert"
  | "saved-filters" | "bulk" | "unsave" | "withdraw" | "bag" | "filters" | "salary" | "profile" | "closing";

export function JobListingsPage() {
  const router = useRouter();
  const params = useSearchParams();
  const toast = useToast();
  const actions = useJobActions();
  const savedSets = useSavedFilterSets();

  const query = useMemo(() => parseQuery(new URLSearchParams(params.toString())), [params]);
  const jobs = useAppJobs(query);
  const [sheet, setSheet] = useState<SheetKind | null>(null);
  const [modal, setModal] = useState<ModalKind | null>(null);
  const [focus, setFocus] = useState<AppJobRow | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [view, setView] = useState<"cards" | "table">("cards");

  const rows = jobs.data?.rows ?? [];
  const counts = jobs.data?.counts;
  const bagRows = useMemo(() => rows.filter((r) => r.saved), [rows]);
  const recommended = useMemo(() => [...rows].sort((a, b) => b.match.score - a.match.score).slice(0, 3), [rows]);

  const [q, setQ] = useState(query.q);
  const qTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => { setQ(query.q); }, [query.q]);
  useEffect(() => {
    if (q === query.q) return;
    if (qTimer.current) clearTimeout(qTimer.current);
    qTimer.current = setTimeout(() => commit({ q }), 300);
    return () => { if (qTimer.current) clearTimeout(qTimer.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  const commit = (patch: Partial<AppJobQuery>) => {
    const next = { ...query, ...patch };
    const qs = serialize(next);
    router.replace(`/app/jobs${qs ? `?${qs}` : ""}`, { scroll: false });
  };
  const open = (kind: Overlay, row?: AppJobRow) => {
    if (row) setFocus(row);
    if ((SHEETS as readonly string[]).includes(kind)) setSheet(kind as SheetKind);
    else setModal(kind as ModalKind);
  };
  const close = () => setModal(null);
  const closeSheet = () => setSheet(null);

  const onSave = (r: AppJobRow) => {
    if (r.saved) { open("unsave", r); return; }
    actions.save.mutate(r.job.id, { onSuccess: (res) => toast.push({ variant: "sim", title: `Saved to JobBag — SIMULATED (${res.ref})`, body: res.note }) });
  };
  const onApply = (r: AppJobRow) => {
    if (r.appliedState) { open("withdraw", r); return; }
    open("apply", r);
  };

  const col = createColumnHelper<AppJobRow>();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const columns = useMemo<ColumnDef<AppJobRow, any>[]>(() => [
    col.display({
      id: "select", header: "", enableSorting: false,
      cell: (c) => (
        <input type="checkbox" className="form-check-input" aria-label={`Select ${c.row.original.job.title}`}
          checked={selected.includes(c.row.original.job.id)}
          onChange={(e) => setSelected((v) => e.target.checked ? [...v, c.row.original.job.id] : v.filter((x) => x !== c.row.original.job.id))} />
      ),
    }),
    col.accessor((r) => r.job.title, {
      id: "title", header: "Job",
      cell: (c) => (
        <button type="button" className="wm-linkbtn text-start" onClick={() => open("detail", c.row.original)}>
          <span className="fw-semibold">{c.getValue()}</span>
          <span className="d-block text-secondary" style={{ fontSize: "var(--fs-label)" }}>{c.row.original.employerName}</span>
        </button>
      ),
    }),
    col.accessor((r) => r.job.region, { id: "region", header: "Where", cell: (c) => <RegionChip region={c.getValue()} /> }),
    col.accessor((r) => r.job.sector, { id: "sector", header: "Sector", cell: (c) => <SectorChip sector={c.getValue()} /> }),
    col.accessor((r) => r.job.salaryKes, { id: "salary", header: "Salary", meta: { align: "end" }, cell: (c) => <span className="wm-money fw-semibold">{kes(c.getValue())}</span> }),
    col.accessor((r) => r.match.score, { id: "match", header: "Match", meta: { align: "end" }, cell: (c) => <span className="wm-chip wm-num">{c.getValue()}%</span> }),
    col.accessor((r) => r.job.closingDate, { id: "closing", header: "Closes (EAT)", cell: (c) => <span className="wm-num">{fmtDate(c.getValue())}</span> }),
    col.display({
      id: "actions", header: "", enableSorting: false, meta: { align: "end", label: "Actions" },
      cell: (c) => {
        const r = c.row.original;
        return (
          <div className="d-flex gap-1 justify-content-end flex-wrap">
            <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => onSave(r)} aria-label={r.saved ? "Unsave" : "Save"}><i className={`bi ${r.saved ? "bi-bookmark-fill" : "bi-bookmark"}`} aria-hidden="true" /></button>
            <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => open("detail", r)}>View</button>
            <button type="button" className="wm-btn wm-btn--accent wm-btn--sm" onClick={() => onApply(r)}>{r.applied ? "Withdraw" : "Apply"}</button>
          </div>
        );
      },
    }),
  ], [selected]);

  return (
    <div className="wm-j2">
      {/* S1 — header + search */}
      <section className="wm-j2-head">
        <div>
          <span className="wm-label">Jobs & Services · {jobs.data ? `${counts?.all} published` : "loading"}</span>
          <h1 className="wm-j2-head__title">Find your next job.</h1>
          <p className="text-secondary mb-0" style={{ maxWidth: 620 }}>
            {jobs.data ? `Matched against your ${SECTOR_LABEL[jobs.data.profile.sectors[0] as keyof typeof SECTOR_LABEL] ?? "profile"} profile.` : "Matching against your profile…"} Save a job, pick a contract, and WORKMO covers the upfront costs.
          </p>
        </div>
        <div className="wm-j2-head__acts">
          <button type="button" className="wm-btn wm-btn--outline" onClick={() => open("requirements")}><i className="bi bi-file-earmark-check" aria-hidden="true" /> Requirements</button>
          <button type="button" className="wm-btn wm-btn--outline" onClick={() => open("profile")}><i className="bi bi-sliders" aria-hidden="true" /> My profile</button>
          <button type="button" className="wm-btn wm-btn--primary" onClick={() => open("bag")}>
            <i className="bi bi-bookmark-heart" aria-hidden="true" /> JobBag <span className="wm-num">{bagRows.length}</span>
          </button>
        </div>
      </section>

      {/* S2 — filter bar */}
      <section className="wm-j2-filters" aria-label="Filters">
        <div className="wm-j2-search">
          <i className="bi bi-search" aria-hidden="true" />
          <label htmlFor="j2-q" className="visually-hidden">Search jobs by title, employer, country</label>
          <input id="j2-q" type="search" className="form-control" placeholder="Search title, employer or country…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <div className="wm-seg" role="group" aria-label="Where the job is">
          {(["all", "abroad", "local"] as const).map((s) => (
            <button key={s} type="button" className={query.scope === s ? "is-active" : undefined} aria-pressed={query.scope === s} onClick={() => commit({ scope: s })}>
              {s === "all" ? "Everywhere" : s === "abroad" ? "Abroad" : "Kenya"}
            </button>
          ))}
        </div>
        <div className="wm-filter" role="group" aria-label="Destination">
          {(jobs.data?.facets.regions ?? []).slice(0, 6).map((f) => (
            <button key={f.value} type="button" className={`wm-filter__btn${query.regions.includes(f.value) ? " is-active" : ""}`} aria-pressed={query.regions.includes(f.value)}
              onClick={() => commit({ regions: query.regions.includes(f.value) ? query.regions.filter((x) => x !== f.value) : [...query.regions, f.value] })}>
              {f.label}<span className="wm-filter__count wm-num">{f.count}</span>
            </button>
          ))}
        </div>
        <div className="d-flex align-items-center gap-2 flex-wrap ms-xl-auto">
          <label className="wm-opt mb-0"><input type="checkbox" className="form-check-input" checked={query.matchesOnly} onChange={(e) => commit({ matchesOnly: e.target.checked })} /><span className="fw-semibold">Matches me</span></label>
          <label htmlFor="j2-sort" className="wm-label mb-0">Sort</label>
          <select id="j2-sort" className="form-select form-select-sm" style={{ width: 170 }} value={query.sort} onChange={(e) => commit({ sort: e.target.value as JobSort })}>
            {SORTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
          </select>
          <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => open("filters")}><i className="bi bi-funnel" aria-hidden="true" /> All filters</button>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => open("saved-filters")}><i className="bi bi-bookmark" aria-hidden="true" /> Saved views</button>
        </div>
      </section>

      {/* S3 — tabs + view toggle */}
      <section className="wm-j2-tabs" aria-label="Saved and filter tabs">
        <div className="wm-j2-tabbar" role="tablist">
          {TABS.map((t) => (
            <button key={t.id} type="button" role="tab" aria-selected={query.mode === t.id} className={query.mode === t.id ? "is-active" : undefined} onClick={() => commit({ mode: t.id })}>
              <i className={`bi ${t.icon}`} aria-hidden="true" /> {t.label}
              <span className="wm-num wm-j2-tabbar__n">{counts ? counts[t.id] : 0}</span>
            </button>
          ))}
        </div>
        <div className="d-flex gap-2">
          <div className="wm-seg" role="group" aria-label="View">
            <button type="button" className={view === "cards" ? "is-active" : undefined} aria-pressed={view === "cards"} onClick={() => setView("cards")}><i className="bi bi-grid-3x2-gap" aria-hidden="true" /> Cards</button>
            <button type="button" className={view === "table" ? "is-active" : undefined} aria-pressed={view === "table"} onClick={() => setView("table")}><i className="bi bi-table" aria-hidden="true" /> Table</button>
          </div>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => open("closing")}><i className="bi bi-hourglass-split" aria-hidden="true" /> Closing soon</button>
        </div>
      </section>

      {/* bulk bar */}
      {selected.length ? (
        <div className="wm-j2-bulk" role="region" aria-label="Bulk actions">
          <span className="wm-num fw-semibold">{selected.length} selected</span>
          <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => open("bulk")}><i className="bi bi-bookmark-plus" aria-hidden="true" /> Save all</button>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => setSelected([])}>Clear</button>
        </div>
      ) : null}

      {/* S4 + S7 — listings */}
      <section aria-labelledby="j2-list-h">
        <div className="d-flex flex-wrap align-items-end justify-content-between gap-2 mb-3">
          <div>
            <span className="wm-label">S4 · Listings</span>
            <h2 id="j2-list-h" className="h5 mb-0 mt-1">{jobs.isPending ? "Loading jobs…" : `${rows.length} job${rows.length === 1 ? "" : "s"}`}</h2>
          </div>
          {query.mode === "saved" && rows.length ? <span className="wm-chip wm-chip--info">JobBag view · pick a contract on each card</span> : null}
        </div>

        {jobs.isPending ? (
          <div className="row row-cols-1 row-cols-md-2 row-cols-xl-3 g-3" aria-busy="true">
            {Array.from({ length: 6 }).map((_, i) => <div className="col" key={i}><div className="wm-skeleton" style={{ height: 320 }} /></div>)}
          </div>
        ) : rows.length === 0 ? (
          <div className="wm-card wm-j2-empty text-center">
            <span className="wm-avatar wm-avatar--accent mx-auto mb-3 d-flex" style={{ width: 56, height: 56, fontSize: "1.4rem" }} aria-hidden="true"><i className="bi bi-search" /></span>
            <h3 className="h5 mb-2">No jobs match this view</h3>
            <p className="text-secondary mb-3 mx-auto" style={{ maxWidth: 460 }}>Try another tab, widen the salary range, or clear the filters.</p>
            <button type="button" className="wm-btn wm-btn--primary" onClick={() => commit({ regions: [], sectors: [], contracts: [], minSalaryKes: 0, matchesOnly: false, q: "", mode: "all" })}>
              <i className="bi bi-arrow-counterclockwise" aria-hidden="true" /> Clear filters
            </button>
          </div>
        ) : view === "table" ? (
          <DataTable data={rows} columns={columns} caption="Jobs matching your filters" getRowId={(r) => r.job.id} initialSorting={[{ id: "match", desc: true }]} />
        ) : (
          <div className="row row-cols-1 row-cols-md-2 row-cols-xl-3 g-3">
            {rows.map((r) => <JobCard key={r.job.id} row={r} onOpen={() => open("detail", r)} onSave={() => onSave(r)} onApply={() => onApply(r)} onContract={() => open("contract", r)} onMatch={() => open("match", r)} onAlert={() => open("alert", r)} onSalary={() => open("salary", r)} selected={selected.includes(r.job.id)} onSelect={() => setSelected((v) => v.includes(r.job.id) ? v.filter((x) => x !== r.job.id) : [...v, r.job.id])} />)}
          </div>
        )}
      </section>

      {/* S5 — job bag callout */}
      <section className="wm-card wm-j2-bagcta" aria-labelledby="j2-bag-h">
        <div>
          <span className="wm-label">S5 · JobBag</span>
          <h2 id="j2-bag-h" className="h5 mb-1 mt-1">Saved jobs, ready for a contract</h2>
          <p className="text-secondary mb-2">The synchronized flow starts here: save → pick a contract → coverage is computed → apply.</p>
          <div className="d-flex flex-wrap gap-1">
            {bagRows.slice(0, 4).map((r) => <span key={r.job.id} className="wm-chip"><i className="bi bi-bookmark-fill" aria-hidden="true" /> {r.job.title}</span>)}
            {bagRows.length === 0 ? <span className="wm-chip">Nothing saved yet</span> : null}
          </div>
        </div>
        <button type="button" className="wm-btn wm-btn--accent" onClick={() => open("bag")}>
          Open JobBag <span className="wm-num">{bagRows.length}</span> <i className="bi bi-arrow-right" aria-hidden="true" />
        </button>
      </section>

      {/* S6 — abroad requirements hint */}
      <details className="wm-card wm-j2-req">
        <summary>
          <span className="fw-semibold"><i className="bi bi-file-earmark-check me-2 text-primary" aria-hidden="true" />S6 · What abroad jobs need</span>
          <span className="text-secondary" style={{ fontSize: "var(--fs-sm)" }}>By destination — passport, medical, visa, offer letter…</span>
          <i className="bi bi-chevron-down wm-j2-req__chev" aria-hidden="true" />
        </summary>
        <div className="wm-j2-req__body">
          <p className="text-secondary" style={{ fontSize: "var(--fs-sm)" }}>The same checklist appears on every job. Missing items are flagged with due dates, never blocking your application.</p>
          <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => open("requirements")}><i className="bi bi-list-check" aria-hidden="true" /> Open requirements by region</button>
        </div>
      </details>

      {/* S8 — recommended */}
      <section aria-labelledby="j2-rec-h">
        <div className="d-flex flex-wrap align-items-end justify-content-between gap-2 mb-3">
          <div>
            <span className="wm-label">S8 · Recommended for you</span>
            <h2 id="j2-rec-h" className="h5 mb-0 mt-1">Highest matches on the board</h2>
          </div>
          <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => open("profile")}><i className="bi bi-sliders" aria-hidden="true" /> Refine my profile</button>
        </div>
        <div className="row row-cols-1 row-cols-md-3 g-3">
          {recommended.map((r) => <JobCard key={r.job.id} row={r} compact onOpen={() => open("detail", r)} onSave={() => onSave(r)} onApply={() => onApply(r)} onContract={() => open("contract", r)} onMatch={() => open("match", r)} onAlert={() => open("alert", r)} onSalary={() => open("salary", r)} selected={false} onSelect={() => undefined} />)}
        </div>
      </section>

      {/* -------------------------- the 17 overlays -------------------------- */}
      <JobDetailSheet row={sheet === "detail" ? focus : null} saved={focus?.saved ?? false} onClose={closeSheet}
        onApply={() => focus && onApply(focus)} onSave={() => focus && onSave(focus)} onAlert={() => open("alert")} onMatch={() => open("match")}
        onEmployer={() => open("employer")} onShare={() => open("share")} onReport={() => open("report")} onContract={() => open("contract")} />
      <ApplyWizard row={focus} open={modal === "apply"} onClose={close} actions={actions} />
      <ContractPickerModal row={focus} open={modal === "contract"} onClose={close} actions={actions} />
      <MatchModal row={focus} open={modal === "match"} onClose={close} />
      <RequirementsModal open={modal === "requirements"} onClose={close} region={focus?.job.region} />
      <EmployerModal row={focus} open={modal === "employer"} onClose={close} />
      <ShareModal row={focus} open={modal === "share"} onClose={close} />
      <ReportModal row={focus} open={modal === "report"} onClose={close} actions={actions} />
      <AlertWizard row={focus} open={modal === "alert"} onClose={close} actions={actions} />
      <SavedFiltersModal open={modal === "saved-filters"} onClose={close} sets={savedSets.data ?? []} query={serialize(query)}
        actions={actions} onApply={(q) => router.replace(`/app/jobs?${q}`, { scroll: false })} />
      <BulkSaveDialog ids={selected} open={modal === "bulk"} onClose={close} actions={actions} />
      <UnsaveDialog row={focus} open={modal === "unsave"} onClose={close} actions={actions} />
      <WithdrawDialog row={focus} open={modal === "withdraw"} onClose={close} actions={actions} />
      <JobBagSheet open={sheet === "bag"} onClose={closeSheet} rows={bagRows}
        onOpenJob={(r) => { setSheet(null); open("detail", r); }} onContract={(r) => open("contract", r)} onRemove={(r) => open("unsave", r)} onApply={(r) => onApply(r)} />
      <FiltersSheet open={sheet === "filters"} onClose={closeSheet} facets={jobs.data?.facets ?? { regions: [], sectors: [], contracts: [] }} query={query}
        onApply={commit} onOpenSaved={() => setModal("saved-filters")} />
      <SalaryModal row={focus} open={modal === "salary"} onClose={close} />
      <ProfileModal open={modal === "profile"} onClose={close} profile={jobs.data?.profile ?? { regions: [], sectors: [], minSalaryKes: 0, languages: [], licences: [], localOnly: false, county: "Bungoma" }} />
      <ClosingModal open={modal === "closing"} onClose={close} rows={rows} />
    </div>
  );
}

/* --------------------------------- job card -------------------------------- */

function JobCard({ row, onOpen, onSave, onApply, onContract, onMatch, onAlert, onSalary, selected, onSelect, compact = false }: {
  row: AppJobRow; onOpen: () => void; onSave: () => void; onApply: () => void; onContract: () => void; onMatch: () => void; onAlert: () => void; onSalary: () => void;
  selected: boolean; onSelect: () => void; compact?: boolean;
}) {
  const score = row.match.score;
  const tone = score >= 80 ? "wm-chip--ok" : score >= 60 ? "wm-chip--info" : "wm-chip--warn";
  return (
    <article className={`wm-card wm-j2-card wm-hover-lift h-100 d-flex flex-column${row.newToday ? " wm-j2-card--new" : ""}`}>
      <div className="d-flex align-items-start justify-content-between gap-2 mb-2">
        {compact ? <span className="wm-chip wm-num">{score}% match</span> : (
          <label className="wm-opt mb-0"><input type="checkbox" className="form-check-input" checked={selected} onChange={onSelect} aria-label={`Select ${row.job.title}`} /><span className="visually-hidden">Select</span></label>
        )}
        <div className="d-flex flex-wrap gap-1 justify-content-end">
          <span className={`wm-chip ${tone}`}><i className="bi bi-bullseye" aria-hidden="true" /> {score}%</span>
          {row.newToday ? <span className="wm-chip wm-chip--ok">New today</span> : null}
        </div>
      </div>
      <h3 className="h6 mb-1">{row.job.title}</h3>
      <div className="text-secondary mb-2" style={{ fontSize: "var(--fs-sm)" }}>{row.employerName} · {row.job.city}, {row.job.country}</div>
      <div className="d-flex flex-wrap gap-1 mb-2">
        <RegionChip region={row.job.region} />
        <SectorChip sector={row.job.sector} />
        {row.contract ? <span className="wm-chip wm-chip--ok">{contractByType(row.contract)?.label}</span> : null}
      </div>
      <button type="button" className="wm-j2-card__salary text-start" onClick={onSalary}>
        <span className="wm-money fw-bold" style={{ color: "var(--brand-primary)" }}>{kes(row.job.salaryKes)}</span>
        <span className="text-secondary wm-num ms-2" style={{ fontSize: "var(--fs-sm)" }}>{row.job.salaryNative}</span>
      </button>
      <div className="d-flex flex-wrap gap-1 my-2">
        {row.job.contractEligible.slice(0, 2).map((c) => { const cc = contractByType(c); return cc ? <ContractChip key={c} type={c} label={cc.label} /> : null; })}
        <span className="wm-chip wm-num">{row.job.requirements.length} docs</span>
      </div>
      <div className="text-secondary mb-3 mt-auto" style={{ fontSize: "var(--fs-sm)" }} suppressHydrationWarning>
        Closes {fmtDate(row.job.closingDate)}
      </div>
      <div className="d-flex flex-wrap gap-1">
        <button type="button" className="wm-btn wm-btn--outline wm-btn--sm flex-fill" onClick={onOpen}>View</button>
        <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={onMatch} aria-label="Why this match"><i className="bi bi-bullseye" aria-hidden="true" /></button>
        <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={onAlert} aria-label="Set deadline alert"><i className="bi bi-bell" aria-hidden="true" /></button>
        <button type="button" className={`wm-btn wm-btn--outline wm-btn--sm${row.saved ? " is-saved" : ""}`} onClick={onSave} aria-label={row.saved ? "Unsave" : "Save"}><i className={`bi ${row.saved ? "bi-bookmark-fill" : "bi-bookmark"}`} aria-hidden="true" /></button>
        <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onContract} aria-label="Pick a contract"><i className="bi bi-ui-checks-grid" aria-hidden="true" /></button>
        <button type="button" className="wm-btn wm-btn--accent wm-btn--sm flex-fill" onClick={onApply}>{row.applied ? "Withdraw" : "Apply"}</button>
      </div>
    </article>
  );
}
