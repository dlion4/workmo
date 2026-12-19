import { useEffect, useMemo, useState } from "react";
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  flexRender,
  createColumnHelper,
  SortingState,
} from "@tanstack/react-table";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { useAdminState } from "../services/stateStore";
import { Job, Region } from "../types";
import { StatCard } from "../components/shared/StatCard";
import {
  RegionBadge,
  SectorBadge,
  ContractBadge,
  JobStatusChip,
  AppStatusChip,
  SimulatedBadge,
} from "../components/shared/Badges";
import { ActionsMenu } from "../components/shared/ActionsMenu";
import {
  kes,
  fmtShortDate,
  fmtDate,
  relativeTime,
  daysUntil,
  REGION_LABELS,
  SECTOR_LABELS,
  regionColorVar,
  toCsv,
  triggerDownload,
} from "../utils/format";

interface AdminJobsPageProps {
  onOpenOverlay: (overlayKey: string, params?: Record<string, string>) => void;
  onNavigate: (path: string) => void;
}

const col = createColumnHelper<Job>();

export function AdminJobsPage({ onOpenOverlay, onNavigate }: AdminJobsPageProps) {
  const {
    jobs,
    employers,
    applications,
    feedSources,
    feedItems,
    auditEntries,
    flashMap,
    role,
    can,
    duplicateJob,
    setJobStatus,
    bulkSetJobStatus,
    moveFeaturedJob,
    unfeatureJob,
    syncFeedSource,
    publishFeedItem,
    rejectFeedItem,
    addToast,
  } = useAdminState();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [regionFilter, setRegionFilter] = useState("all");
  const [sectorFilter, setSectorFilter] = useState("all");
  const [contractFilter, setContractFilter] = useState("all");
  const [employerFilter, setEmployerFilter] = useState("all");
  const [viewMode, setViewMode] = useState<"table" | "cards">("table");
  const [sorting, setSorting] = useState<SortingState>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [drillJobId, setDrillJobId] = useState<string>(jobs[0]?.id || "WM-JOB-0401");
  const [empFilter, setEmpFilter] = useState<"all" | "compliant" | "renewal-due" | "under-review">("all");

  useEffect(() => {
    document.title = "WORKMO — AD-3 Jobs Management";
  }, []);

  // S1 KPIs & distributions
  const kpis = useMemo(() => {
    const published = jobs.filter((j) => j.status === "published");
    const closingSoon = published.filter((j) => {
      const d = daysUntil(j.closingDate);
      return d >= 0 && d <= 14;
    }).length;
    const totalApps = jobs.reduce((s, j) => s + j.applicationsCount, 0);
    const avgApps = jobs.length ? Math.round(totalApps / jobs.length) : 0;
    const regions = new Set(published.map((j) => j.region)).size;
    const sectors = new Set(published.map((j) => j.sector)).size;
    const openSeats = published.reduce((s, j) => s + Math.max(0, j.positionsOpen - j.positionsFilled), 0);

    const byRegion: { region: Region; count: number }[] = [];
    const rMap = new Map<Region, number>();
    jobs.forEach((j) => rMap.set(j.region, (rMap.get(j.region) || 0) + 1));
    rMap.forEach((count, region) => byRegion.push({ region, count }));
    byRegion.sort((a, b) => b.count - a.count);

    return { active: published.length, regions, sectors, closingSoon, avgApps, openSeats, byRegion };
  }, [jobs]);

  // S2 Filtering
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return jobs.filter((j) => {
      if (q && ![j.title, j.id, j.country, j.city, j.employerName, j.sector].some((v) => v.toLowerCase().includes(q))) return false;
      if (statusFilter !== "all" && j.status !== statusFilter) return false;
      if (regionFilter !== "all" && j.region !== regionFilter) return false;
      if (sectorFilter !== "all" && j.sector !== sectorFilter) return false;
      if (contractFilter !== "all" && !j.contractEligible.includes(contractFilter as Job["contractEligible"][number])) return false;
      if (employerFilter !== "all" && j.employerId !== employerFilter) return false;
      return true;
    });
  }, [jobs, search, statusFilter, regionFilter, sectorFilter, contractFilter, employerFilter]);

  const hasFilters = Boolean(search || statusFilter !== "all" || regionFilter !== "all" || sectorFilter !== "all" || contractFilter !== "all" || employerFilter !== "all");
  const clearFilters = () => {
    setSearch(""); setStatusFilter("all"); setRegionFilter("all"); setSectorFilter("all"); setContractFilter("all"); setEmployerFilter("all");
  };

  const toggleSelect = (id: string) => setSelectedIds((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  const allSelected = filtered.length > 0 && filtered.every((j) => selectedIds.includes(j.id));
  const toggleAll = () => setSelectedIds(allSelected ? [] : filtered.map((j) => j.id));

  const jobActions = (j: Job) => [
    { label: "View Job Detail", icon: "bi-eye", onClick: () => onOpenOverlay("job-detail", { id: j.id }) },
    { label: "Edit in Builder", icon: "bi-pencil-square", hidden: !can("manage:jobs"), onClick: () => onOpenOverlay("job-builder", { id: j.id }) },
    { label: "Duplicate Listing", icon: "bi-copy", hidden: !can("manage:jobs"), onClick: () => duplicateJob(j.id) },
    { label: j.featured ? "Update Boost" : "Boost / Feature", icon: "bi-star-fill", tone: "warning" as const, separatorBefore: true, hidden: !can("boost:jobs") || j.status === "closed", onClick: () => onOpenOverlay("boost-job", { id: j.id }) },
    { label: j.status === "published" ? "Close Job" : "Publish Job", icon: j.status === "published" ? "bi-archive" : "bi-broadcast", tone: j.status === "published" ? "warning" as const : "success" as const, hidden: !can("manage:jobs"), onClick: () => j.status === "published" ? onOpenOverlay("confirm-action", { kind: "job-close", id: j.id }) : setJobStatus(j.id, "published", "Published from AD-3 table") },
    { label: "Remove Job", icon: "bi-trash3", tone: "danger" as const, separatorBefore: true, hidden: !can("delete:jobs"), onClick: () => onOpenOverlay("confirm-action", { kind: "job-remove", id: j.id }) },
  ];

  const columns = useMemo(() => [
    col.display({
      id: "select",
      header: () => <input type="checkbox" className="form-check-input" checked={allSelected} onChange={toggleAll} aria-label="Select all jobs" />,
      cell: ({ row }) => (
        <input
          type="checkbox"
          className="form-check-input"
          checked={selectedIds.includes(row.original.id)}
          onChange={() => toggleSelect(row.original.id)}
          onClick={(e) => e.stopPropagation()}
          aria-label={`Select ${row.original.title}`}
        />
      ),
    }),
    col.accessor("title", {
      header: "Job / Employer",
      cell: ({ row }) => {
        const j = row.original;
        return (
          <div className="min-w-0">
            <div className="d-flex align-items-center gap-1 flex-wrap">
              <span className="fw-semibold wm-fs-sm">{j.title}</span>
              {j.featured && <span className="wm-chip wm-chip--accent"><i className="bi bi-star-fill" /> #{j.featuredRank}</span>}
            </div>
            <div className="wm-fs-xs wm-text-tertiary">
              <span className="wm-mono">{j.id}</span> · {j.employerName}
            </div>
          </div>
        );
      },
    }),
    col.accessor("sector", {
      header: "Sector",
      cell: (info) => <SectorBadge sector={info.getValue()} />,
    }),
    col.accessor("region", {
      header: "Region / Country",
      cell: ({ row }) => (
        <div>
          <RegionBadge region={row.original.region} />
          <div className="wm-fs-xs wm-text-tertiary mt-1">{row.original.city}, {row.original.country}</div>
        </div>
      ),
    }),
    col.accessor("salaryKes", {
      header: "Salary",
      cell: ({ row }) => (
        <div>
          <div className="wm-mono fw-bold wm-fs-xs">{kes(row.original.salaryKes)}</div>
          <div className="wm-fs-xs wm-text-tertiary">{row.original.salaryNative}</div>
        </div>
      ),
    }),
    col.display({
      id: "contracts",
      header: "Contracts",
      cell: ({ row }) => (
        <div className="d-flex flex-wrap gap-1" style={{ maxWidth: 190 }}>
          {row.original.contractEligible.slice(0, 2).map((c) => <ContractBadge key={c} contract={c} compact />)}
          {row.original.contractEligible.length > 2 && (
            <span className="wm-chip wm-chip--slate">+{row.original.contractEligible.length - 2}</span>
          )}
        </div>
      ),
    }),
    col.accessor("closingDate", {
      header: "Closing (EAT)",
      cell: ({ row }) => {
        const d = daysUntil(row.original.closingDate);
        const urgent = row.original.status === "published" && d >= 0 && d <= 10;
        return (
          <div>
            <div className={`wm-fs-xs ${urgent ? "wm-closing-urgent" : ""}`}>{fmtShortDate(row.original.closingDate)}</div>
            <div className="wm-fs-xs wm-text-tertiary">
              {d < 0 ? "Closed" : `${d}d left`}
            </div>
          </div>
        );
      },
    }),
    col.accessor("status", {
      header: "Status",
      cell: (info) => <JobStatusChip status={info.getValue()} />,
    }),
    col.accessor("applicationsCount", {
      header: "Apps / Seats",
      cell: ({ row }) => (
        <div>
          <span className="wm-num fw-bold wm-fs-sm">{row.original.applicationsCount}</span>
          <span className="wm-fs-xs wm-text-tertiary"> apps</span>
          <div className="wm-fs-xs wm-text-tertiary wm-num">{row.original.positionsFilled}/{row.original.positionsOpen} filled</div>
        </div>
      ),
    }),
    col.display({
      id: "actions",
      header: () => <span className="d-block text-end">Actions</span>,
      cell: ({ row }) => (
        <div className="text-end">
          <ActionsMenu items={jobActions(row.original)} compact label={`Actions for ${row.original.title}`} />
        </div>
      ),
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
  ], [allSelected, selectedIds, can, role]);

  const table = useReactTable({
    data: filtered,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  // S5 Drilldown
  const drillJob = jobs.find((j) => j.id === drillJobId) || jobs[0];
  const drillApps = useMemo(() => applications.filter((a) => a.jobId === drillJob?.id), [applications, drillJob]);
  const topJobsChart = useMemo(
    () => [...jobs].sort((a, b) => b.applicationsCount - a.applicationsCount).slice(0, 7).map((j) => ({
      code: j.id.replace("WM-JOB-", "#"),
      title: j.title,
      apps: j.applicationsCount,
      filled: j.positionsFilled,
    })),
    [jobs]
  );

  // S7 Featured Queue
  const featuredJobs = useMemo(
    () => jobs.filter((j) => j.featured).sort((a, b) => (a.featuredRank ?? 99) - (b.featuredRank ?? 99)),
    [jobs]
  );

  // S8 Jobs Audit
  const jobsAudit = useMemo(
    () => auditEntries.filter((a) => a.entity === "Job" || a.entity === "Employer" || a.entity === "JobFeed"),
    [auditEntries]
  );

  const visibleEmployers = employers.filter((e) => empFilter === "all" || e.complianceStatus === empFilter);
  const queuedFeeds = feedItems.filter((i) => i.status === "queued");

  const exportJobsCsv = () => {
    const csv = toCsv(filtered.map((j) => ({
      id: j.id, title: j.title, sector: j.sector, region: j.region, country: j.country, city: j.city,
      employer: j.employerName, salaryNative: j.salaryNative, salaryKes: j.salaryKes,
      contracts: j.contractEligible.join("|"), status: j.status, scope: j.publishScope,
      positionsOpen: j.positionsOpen, positionsFilled: j.positionsFilled, applications: j.applicationsCount,
      closingDate: fmtShortDate(j.closingDate), featured: j.featured,
    })));
    triggerDownload("workmo-jobs-ad3.csv", csv, "text/csv;charset=utf-8;");
    addToast("success", "Jobs CSV Exported", `Downloaded ${filtered.length} job listings.`);
  };

  return (
    <div className="page-admin-jobs">
      <div className="wm-page-container">
        {/* Header */}
        <div className="wm-page-head">
          <div>
            <div className="wm-breadcrumb">
              <button type="button" onClick={() => onNavigate("/admin")}>Command</button>
              <i className="bi bi-chevron-right" />
              <span>Jobs Management</span>
            </div>
            <h1 className="wm-page-title">
              Jobs Management
              <span className="wm-page-code">AD-3</span>
            </h1>
            <p className="wm-page-subtitle">
              Post, edit, boost, and retire local &amp; abroad job listings, manage vetted partner employers, and ingest external feeds.
            </p>
          </div>
          <div className="d-flex align-items-center gap-2 flex-wrap">
            <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={exportJobsCsv}>
              <i className="bi bi-download" /> Export CSV
            </button>
            {can("manage:employers") && (
              <button type="button" className="wm-btn wm-btn--outline-primary wm-btn--sm" onClick={() => onOpenOverlay("employer-form")}>
                <i className="bi bi-building-add" /> Add Employer
              </button>
            )}
            {can("manage:jobs") && (
              <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => onOpenOverlay("job-builder")}>
                <i className="bi bi-plus-lg" /> Post New Job
              </button>
            )}
          </div>
        </div>

        {/* S1 — KPI Row + Region Breakdown */}
        <section className="mb-4 wm-reveal">
          <div className="row row-cols-2 row-cols-md-3 row-cols-xl-6 g-3 mb-3">
            <div className="col"><StatCard label="Active Jobs" value={kpis.active} icon="bi-broadcast" tone="success" delta={`${jobs.length} total`} deltaType="positive" /></div>
            <div className="col"><StatCard label="Regions Active" value={kpis.regions} icon="bi-globe-europe-africa" tone="primary" delta="Abroad + Local" deltaType="neutral" /></div>
            <div className="col"><StatCard label="Sectors Active" value={kpis.sectors} icon="bi-layers-fill" tone="purple" delta="12 supported" deltaType="neutral" /></div>
            <div className="col"><StatCard label="Closing Soon" value={kpis.closingSoon} icon="bi-hourglass-split" tone="warning" delta="≤ 14 days" deltaType={kpis.closingSoon > 0 ? "urgent" : "neutral"} pulse={kpis.closingSoon > 2} /></div>
            <div className="col"><StatCard label="Avg Apps / Job" value={kpis.avgApps} icon="bi-people-fill" tone="info" delta="+11% wk" deltaType="positive" /></div>
            <div className="col"><StatCard label="Open Seats" value={kpis.openSeats} icon="bi-person-workspace" tone="accent" delta={`${featuredJobs.length} boosted`} deltaType="positive" /></div>
          </div>

          <div className="wm-card py-3">
            <div className="d-flex align-items-center justify-content-between gap-2 flex-wrap mb-2">
              <span className="wm-fs-label wm-text-secondary">S1 · Distribution by Region</span>
              <div className="d-flex flex-wrap gap-3 wm-fs-xs">
                {kpis.byRegion.map((b) => (
                  <span key={b.region} className="d-inline-flex align-items-center gap-1">
                    <span style={{ width: 8, height: 8, borderRadius: 99, backgroundColor: regionColorVar(b.region), display: "inline-block" }} />
                    <span className="wm-text-secondary">{REGION_LABELS[b.region]}</span>
                    <strong className="wm-num">{b.count}</strong>
                  </span>
                ))}
              </div>
            </div>
            <div className="wm-breakdown-bar" aria-label="Jobs by region bar">
              {kpis.byRegion.map((b) => (
                <div
                  key={b.region}
                  className="wm-breakdown-seg"
                  style={{ width: `${(b.count / jobs.length) * 100}%`, backgroundColor: regionColorVar(b.region) }}
                  title={`${REGION_LABELS[b.region]}: ${b.count}`}
                />
              ))}
            </div>
          </div>
        </section>

        {/* S2 — Filter Bar + Jobs Table (TanStack) */}
        <section className="wm-filter-bar mb-3 wm-reveal">
          <div className="wm-filter-row">
            <span className="wm-section-tag">S2</span>
            <div className="wm-search-wrap">
              <i className="bi bi-search" />
              <input
                type="search"
                className="wm-search-input"
                placeholder="Search title, WM-JOB ID, country, city, employer…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <div className="wm-seg" role="group" aria-label="Jobs view mode">
              <button type="button" className={`wm-seg-btn ${viewMode === "table" ? "wm-seg-btn--active" : ""}`} onClick={() => setViewMode("table")}>
                <i className="bi bi-table me-1" />Table
              </button>
              <button type="button" className={`wm-seg-btn ${viewMode === "cards" ? "wm-seg-btn--active" : ""}`} onClick={() => setViewMode("cards")}>
                <i className="bi bi-grid-3x3-gap me-1" />Cards
              </button>
            </div>
          </div>
          <div className="wm-filter-row">
            <select aria-label="Filter status" className="wm-select" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="all">Status: All</option>
              <option value="published">Published</option>
              <option value="draft">Draft</option>
              <option value="closed">Closed</option>
            </select>
            <select aria-label="Filter region" className="wm-select" value={regionFilter} onChange={(e) => setRegionFilter(e.target.value)}>
              <option value="all">Region: All</option>
              {Object.entries(REGION_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
            <select aria-label="Filter sector" className="wm-select" value={sectorFilter} onChange={(e) => setSectorFilter(e.target.value)}>
              <option value="all">Sector: All</option>
              {Object.entries(SECTOR_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
            <select aria-label="Filter contract" className="wm-select" value={contractFilter} onChange={(e) => setContractFilter(e.target.value)}>
              <option value="all">Contract: All</option>
              <option value="total-cover">Total Cover</option>
              <option value="half-half">Half-Half</option>
              <option value="customizable">Customizable</option>
              <option value="user-covers-all">Self-Funded</option>
              <option value="sponsored">Sponsored</option>
              <option value="endowment">Endowment</option>
              <option value="local-first">Local 1st-Mo</option>
            </select>
            <select aria-label="Filter employer" className="wm-select" value={employerFilter} onChange={(e) => setEmployerFilter(e.target.value)}>
              <option value="all">Employer: All</option>
              {employers.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
            </select>
            {hasFilters && (
              <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={clearFilters}>
                <i className="bi bi-x-circle" /> Reset
              </button>
            )}
            <span className="wm-fs-xs wm-text-tertiary ms-auto wm-num">
              <strong>{filtered.length}</strong> of {jobs.length} jobs
            </span>
          </div>
        </section>

        <section className="wm-card mb-4 wm-reveal">
          {filtered.length === 0 ? (
            <div className="wm-empty">
              <i className="bi bi-briefcase" />
              <div className="fw-semibold wm-text-primary">No jobs match these filters</div>
              <button type="button" className="wm-btn wm-btn--outline wm-btn--sm mt-1" onClick={clearFilters}>Clear Filters</button>
            </div>
          ) : viewMode === "table" ? (
            <div className="wm-table-wrap wm-table-wrap--stack">
              <table className="wm-table wm-table--stack">
                <thead>
                  {table.getHeaderGroups().map((hg) => (
                    <tr key={hg.id}>
                      {hg.headers.map((h) => (
                        <th
                          key={h.id}
                          className={h.column.getCanSort() ? "wm-sortable" : ""}
                          onClick={h.column.getToggleSortingHandler()}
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
                  {table.getRowModel().rows.map((row) => {
                    const j = row.original;
                    return (
                      <tr
                        key={row.id}
                        className={`wm-row-clickable ${selectedIds.includes(j.id) ? "wm-row-selected" : ""} ${flashMap[j.id] || ""}`}
                        onClick={() => onOpenOverlay("job-detail", { id: j.id })}
                      >
                        {row.getVisibleCells().map((cell) => {
                          const label = typeof cell.column.columnDef.header === "string" ? cell.column.columnDef.header : cell.column.id;
                          return (
                            <td key={cell.id} data-label={label} className={cell.column.id === "title" ? "wm-td-head" : ""}>
                              {flexRender(cell.column.columnDef.cell, cell.getContext())}
                            </td>
                          );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="row row-cols-1 row-cols-md-2 row-cols-xl-3 g-3">
              {filtered.map((j) => (
                <div className="col" key={j.id}>
                  <div
                    className={`wm-job-card ${j.featured ? "wm-job-card--featured" : ""} ${j.status === "closed" ? "wm-job-card--closed" : ""} ${flashMap[j.id] || ""}`}
                    onClick={() => onOpenOverlay("job-detail", { id: j.id })}
                  >
                    <div>
                      <div className="d-flex align-items-start justify-content-between gap-2 mb-2">
                        <div className="d-flex align-items-center gap-1 flex-wrap">
                          <span className="wm-mono wm-fs-xs wm-text-tertiary">{j.id}</span>
                          <JobStatusChip status={j.status} />
                          {j.boostBadge && <span className="wm-chip wm-chip--accent">{j.boostBadge}</span>}
                        </div>
                        <ActionsMenu items={jobActions(j)} compact />
                      </div>
                      <h3 className="wm-fs-sm fw-bold mb-1">{j.title}</h3>
                      <div className="wm-fs-xs wm-text-secondary mb-2">{j.employerName} · {j.city}, {j.country}</div>
                      <div className="d-flex flex-wrap gap-1 mb-2">
                        <RegionBadge region={j.region} />
                        <SectorBadge sector={j.sector} />
                      </div>
                      <div className="d-flex flex-wrap gap-1 mb-3">
                        {j.contractEligible.map((c) => <ContractBadge key={c} contract={c} compact />)}
                      </div>
                    </div>
                    <div className="d-flex align-items-center justify-content-between pt-2 border-top wm-fs-xs">
                      <div>
                        <strong className="wm-mono wm-text-primary">{kes(j.salaryKes)}</strong>
                        <span className="wm-text-tertiary"> ({j.salaryNative})</span>
                      </div>
                      <span className="wm-num wm-text-secondary"><strong>{j.applicationsCount}</strong> apps</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {selectedIds.length > 0 && can("manage:jobs") && (
            <div className="wm-bulk-bar">
              <div className="d-flex align-items-center gap-2 wm-fs-sm">
                <span className="wm-chip wm-chip--accent wm-num">{selectedIds.length} selected</span>
                <span style={{ color: "var(--text-on-navy-muted)" }}>Bulk job actions</span>
              </div>
              <div className="d-flex gap-2 flex-wrap">
                <button type="button" className="wm-btn wm-btn--success wm-btn--xs" onClick={() => { bulkSetJobStatus(selectedIds, "published", "Bulk publish"); setSelectedIds([]); }}>
                  <i className="bi bi-broadcast" /> Publish
                </button>
                <button type="button" className="wm-btn wm-btn--warning wm-btn--xs" onClick={() => { bulkSetJobStatus(selectedIds, "draft", "Bulk move to draft"); setSelectedIds([]); }}>
                  <i className="bi bi-pencil" /> Draft
                </button>
                <button type="button" className="wm-btn wm-btn--danger wm-btn--xs" onClick={() => { bulkSetJobStatus(selectedIds, "closed", "Bulk close"); setSelectedIds([]); }}>
                  <i className="bi bi-archive" /> Close
                </button>
                <button type="button" className="wm-btn wm-btn--outline wm-btn--xs" onClick={() => setSelectedIds([])}>Clear</button>
              </div>
            </div>
          )}
        </section>

        {/* S3 — Job Builder Wizard Launcher */}
        {can("manage:jobs") && (
          <section className="wm-builder-banner mb-4 wm-reveal">
            <div className="d-flex align-items-start justify-content-between gap-3 flex-wrap">
              <div>
                <div className="d-flex align-items-center gap-2 mb-1">
                  <span className="wm-chip wm-chip--accent">S3 · 6-Step Job Builder</span>
                  <span className="wm-fs-xs" style={{ color: "var(--text-on-navy-muted)" }}>Auto-generates WM-JOB-####</span>
                </div>
                <h3>Create &amp; Publish Region-Aware Job Listings</h3>
                <p className="wm-fs-xs m-0 mt-1" style={{ color: "var(--text-on-navy-muted)" }}>
                  Details · Region-aware requirements checklist (GAMCA, COE, LMIA, Schengen, CoS) · Eligible contracts · Salary · Employer &amp; closing · Scope &amp; publish.
                </p>
              </div>
              <button type="button" className="wm-btn wm-btn--accent" onClick={() => onOpenOverlay("job-builder")}>
                <i className="bi bi-magic" /> Open Job Builder
              </button>
            </div>
            <div className="d-flex flex-wrap gap-2">
              <button type="button" className="wm-template-chip" onClick={() => onOpenOverlay("job-builder", { template: "gulf-construction" })}>
                <i className="bi bi-hammer" /> Gulf Construction
              </button>
              <button type="button" className="wm-template-chip" onClick={() => onOpenOverlay("job-builder", { template: "eu-healthcare" })}>
                <i className="bi bi-heart-pulse" /> Europe Healthcare
              </button>
              <button type="button" className="wm-template-chip" onClick={() => onOpenOverlay("job-builder", { template: "japan-factory" })}>
                <i className="bi bi-cpu" /> Japan SSW-1 Factory
              </button>
              <button type="button" className="wm-template-chip" onClick={() => onOpenOverlay("job-builder", { template: "local-first" })}>
                <i className="bi bi-geo-alt" /> Kenya Local 1st-Month
              </button>
            </div>
          </section>
        )}

        {/* S4 — Employer Relations */}
        <section className="wm-card mb-4 wm-reveal">
          <div className="wm-section-head">
            <div>
              <h2 className="wm-section-title">
                <span className="wm-section-tag">S4</span>
                Employer Relations
                <span className="wm-chip wm-chip--primary">{employers.length} partners</span>
              </h2>
              <p className="wm-section-sub">Vetted global &amp; local employers — licenses, work terms, placement counts, and contract templates.</p>
            </div>
            <div className="d-flex align-items-center gap-2 flex-wrap">
              <div className="wm-seg">
                {(["all", "compliant", "renewal-due", "under-review"] as const).map((k) => (
                  <button key={k} type="button" className={`wm-seg-btn text-capitalize ${empFilter === k ? "wm-seg-btn--active" : ""}`} onClick={() => setEmpFilter(k)}>
                    {k === "renewal-due" ? "Renewal" : k === "under-review" ? "Review" : k}
                  </button>
                ))}
              </div>
              <button type="button" className="wm-link-btn" onClick={() => onNavigate("/admin/compliance")}>
                AD-12 <i className="bi bi-arrow-right" />
              </button>
            </div>
          </div>

          <div className="row row-cols-1 row-cols-md-2 row-cols-xl-3 g-3">
            {visibleEmployers.map((emp) => (
              <div className="col" key={emp.id}>
                <div className="wm-employer-card" onClick={() => onOpenOverlay("employer-detail", { id: emp.id })}>
                  <div>
                    <div className="d-flex align-items-start justify-content-between gap-2 mb-2">
                      <div className="min-w-0">
                        <div className="fw-bold wm-fs-sm d-flex align-items-center gap-1">
                          <span className="text-truncate">{emp.name}</span>
                          {emp.verified && <i className="bi bi-patch-check-fill wm-text-brand" title="Verified employer" />}
                        </div>
                        <div className="wm-fs-xs wm-text-tertiary">{emp.city}, {emp.country} · <span className="wm-mono">{emp.licenseNo}</span></div>
                      </div>
                      <span className={`wm-chip ${emp.complianceStatus === "compliant" ? "wm-chip--success" : emp.complianceStatus === "renewal-due" ? "wm-chip--warning" : "wm-chip--info"}`}>
                        {emp.complianceStatus === "renewal-due" ? "Renewal Due" : emp.complianceStatus === "under-review" ? "Under Review" : "Compliant"}
                      </span>
                    </div>
                    <div className="d-flex flex-wrap gap-1 mb-2">
                      <RegionBadge region={emp.region} />
                      <SectorBadge sector={emp.sector} />
                    </div>
                    <p className="wm-fs-xs wm-text-secondary m-0">{emp.termsSummary}</p>
                  </div>
                  <div className="d-flex align-items-center justify-content-between pt-2 border-top wm-fs-xs">
                    <span className="wm-num"><strong>{emp.placementCount}</strong> placed · <strong>{emp.activeJobsCount}</strong> live</span>
                    <span className="wm-text-accent fw-bold"><i className="bi bi-star-fill me-1" />{emp.rating.toFixed(1)}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* S5 — Applications Per Job Drilldown */}
        <section className="wm-card mb-4 wm-reveal">
          <div className="wm-section-head">
            <div>
              <h2 className="wm-section-title">
                <span className="wm-section-tag">S5</span>
                Applications Per Job Drilldown
              </h2>
              <p className="wm-section-sub">Inspect applicant pipeline, verification state, and recruiter attribution per posting.</p>
            </div>
            <select
              aria-label="Select job to inspect applicants"
              className="wm-select"
              value={drillJob?.id || ""}
              onChange={(e) => setDrillJobId(e.target.value)}
            >
              {jobs.map((j) => (
                <option key={j.id} value={j.id}>{j.id} — {j.title} ({j.applicationsCount} apps)</option>
              ))}
            </select>
          </div>

          <div className="row g-3">
            <div className="col-12 col-lg-5">
              <div className="wm-card--nested h-100">
                <div className="wm-fs-label wm-text-secondary mb-2">Top Postings by Demand</div>
                <div className="wm-drill-chart">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={topJobsChart} margin={{ top: 6, right: 8, left: -18, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--surface-3)" vertical={false} />
                      <XAxis dataKey="code" stroke="var(--text-tertiary)" fontSize={11} tickLine={false} />
                      <YAxis stroke="var(--text-tertiary)" fontSize={11} tickLine={false} />
                      <Tooltip
                        contentStyle={{ backgroundColor: "var(--surface-1)", border: "1px solid var(--border-strong)", borderRadius: 8, fontSize: 12 }}
                      />
                      <Bar dataKey="apps" name="Applications" fill="var(--brand-primary)" radius={[5, 5, 0, 0]} />
                      <Bar dataKey="filled" name="Filled" fill="var(--brand-secondary)" radius={[5, 5, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
            <div className="col-12 col-lg-7">
              <div className="d-flex align-items-center justify-content-between mb-2">
                <div className="fw-bold wm-fs-sm">{drillJob?.title} <span className="wm-mono wm-fs-xs wm-text-tertiary">({drillJob?.id})</span></div>
                <span className="wm-chip wm-chip--primary wm-num">{drillApps.length} linked records</span>
              </div>
              {drillApps.length === 0 ? (
                <div className="wm-card--nested wm-empty">
                  <i className="bi bi-people" />
                  <span className="wm-fs-xs">No active Phase-1 applicant records linked yet ({drillJob?.applicationsCount} historical aggregate).</span>
                </div>
              ) : (
                <div className="wm-table-wrap">
                  <table className="wm-table">
                    <thead>
                      <tr>
                        <th>Applicant</th>
                        <th>State</th>
                        <th>Contract</th>
                        <th>Recruiter</th>
                        <th className="text-end">Financed</th>
                      </tr>
                    </thead>
                    <tbody>
                      {drillApps.map((a) => (
                        <tr key={a.id} className="wm-row-clickable" onClick={() => onOpenOverlay("app-detail", { id: a.id })}>
                          <td>
                            <div className="fw-semibold wm-fs-xs">{a.memberName}</div>
                            <div className="wm-mono wm-fs-xs wm-text-tertiary">{a.id}</div>
                          </td>
                          <td><AppStatusChip state={a.state} /></td>
                          <td><ContractBadge contract={a.contractType} compact /></td>
                          <td className="wm-fs-xs wm-text-secondary">{a.recruiterName || "Direct"}</td>
                          <td className="text-end wm-mono fw-semibold wm-fs-xs">{kes(a.workmoFinancedKes)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* S6 — Job Feed Importer */}
        {can("import:feeds") && (
          <section className="wm-card mb-4 wm-reveal">
            <div className="wm-section-head">
              <div>
                <h2 className="wm-section-title">
                  <span className="wm-section-tag">S6</span>
                  Job Feed Importer
                  <SimulatedBadge note="SIMULATED · Feed Adapter" />
                  <span className="wm-chip wm-chip--warning">{queuedFeeds.length} queued</span>
                </h2>
                <p className="wm-section-sub">Partner employer RSS / REST / XML ingest → review queue → publish straight to the board.</p>
              </div>
              <button
                type="button"
                className="wm-btn wm-btn--outline-primary wm-btn--sm"
                onClick={() => feedSources.forEach((s) => syncFeedSource(s.id))}
              >
                <i className="bi bi-arrow-repeat" /> Sync All Feeds
              </button>
            </div>

            <div className="row row-cols-1 row-cols-md-2 row-cols-xl-3 g-2 mb-3">
              {feedSources.map((src) => (
                <div className="col" key={src.id}>
                  <div className="wm-feed-card">
                    <div className="min-w-0">
                      <div className="fw-semibold wm-fs-xs d-flex align-items-center gap-1">
                        <span className="text-truncate">{src.name}</span>
                        <span className="wm-chip wm-chip--slate">{src.endpointType}</span>
                      </div>
                      <div className="wm-fs-xs wm-text-tertiary mt-1">
                        Synced {relativeTime(src.lastSyncedAt)} · <strong>{src.itemsQueued}</strong> queued
                      </div>
                    </div>
                    <button
                      type="button"
                      className="wm-btn wm-btn--soft wm-btn--xs"
                      onClick={() => syncFeedSource(src.id)}
                    >
                      {src.status === "syncing" ? <span className="spinner-border spinner-border-sm" /> : <><i className="bi bi-arrow-clockwise" /> Sync</>}
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {queuedFeeds.length === 0 ? (
              <div className="wm-card--nested wm-empty">
                <i className="bi bi-check2-all wm-text-success" />
                <span className="wm-fs-xs">All ingested feed items have been reviewed.</span>
              </div>
            ) : (
              <div className="wm-table-wrap wm-table-wrap--stack">
                <table className="wm-table wm-table--stack">
                  <thead>
                    <tr>
                      <th>Listing / Ref</th>
                      <th>Source</th>
                      <th>Region / Sector</th>
                      <th>Salary</th>
                      <th>Seats</th>
                      <th className="text-end">Review</th>
                    </tr>
                  </thead>
                  <tbody>
                    {queuedFeeds.map((item) => (
                      <tr key={item.id}>
                        <td className="wm-td-head" data-label="Listing">
                          <div>
                            <div className="fw-semibold wm-fs-sm">{item.title}</div>
                            <div className="wm-fs-xs wm-text-tertiary">{item.employerName} · <span className="wm-mono">{item.externalRef}</span></div>
                          </div>
                        </td>
                        <td data-label="Source"><span className="wm-fs-xs wm-text-secondary">{item.sourceName}</span></td>
                        <td data-label="Region">
                          <div className="d-flex flex-wrap gap-1 justify-content-md-start justify-content-end">
                            <RegionBadge region={item.region} />
                            <SectorBadge sector={item.sector} />
                          </div>
                        </td>
                        <td data-label="Salary">
                          <div className="wm-mono fw-bold wm-fs-xs">{kes(item.salaryKes)}</div>
                          <div className="wm-fs-xs wm-text-tertiary">{item.salaryNative}</div>
                        </td>
                        <td data-label="Seats"><span className="wm-num fw-semibold wm-fs-xs">{item.positionsOpen}</span></td>
                        <td className="text-end" data-label="Review">
                          <div className="d-inline-flex gap-1 flex-wrap justify-content-end">
                            <button type="button" className="wm-btn wm-btn--outline wm-btn--xs" onClick={() => onOpenOverlay("feed-review", { id: item.id })}>
                              Inspect
                            </button>
                            <button type="button" className="wm-btn wm-btn--success wm-btn--xs" onClick={() => publishFeedItem(item.id, false)}>
                              Publish
                            </button>
                            <button type="button" className="wm-btn wm-btn--outline-danger wm-btn--xs" onClick={() => rejectFeedItem(item.id, "Dismissed from review queue")}>
                              Reject
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}

        {/* S7 — Featured / Priority Queue */}
        <section className="wm-card mb-4 wm-reveal">
          <div className="wm-section-head">
            <div>
              <h2 className="wm-section-title">
                <span className="wm-section-tag">S7</span>
                Featured &amp; Priority Queue
                <span className="wm-chip wm-chip--accent">{featuredJobs.length} boosted</span>
              </h2>
              <p className="wm-section-sub">Controls homepage (H-1) &amp; worker job board (H-5 / J-2) carousel ordering.</p>
            </div>
            {can("boost:jobs") && (
              <button type="button" className="wm-btn wm-btn--accent wm-btn--sm" onClick={() => onOpenOverlay("boost-job")}>
                <i className="bi bi-star-fill" /> Boost a Job
              </button>
            )}
          </div>

          <div className="d-flex flex-column gap-2">
            {featuredJobs.map((j, idx) => (
              <div key={j.id} className="wm-priority-row">
                <div className="d-flex align-items-center gap-3 min-w-0">
                  <span className="wm-rank-badge">#{j.featuredRank ?? idx + 1}</span>
                  <div className="min-w-0">
                    <div className="d-flex align-items-center gap-2 flex-wrap">
                      <strong className="wm-fs-sm">{j.title}</strong>
                      {j.boostBadge && <span className="wm-chip wm-chip--accent">{j.boostBadge}</span>}
                      <RegionBadge region={j.region} />
                    </div>
                    <div className="wm-fs-xs wm-text-secondary mt-1">
                      <span className="wm-mono">{j.id}</span> · {j.employerName} · <strong className="wm-mono">{kes(j.salaryKes)}</strong> · {j.applicationsCount} apps
                      {j.boostExpiresAt && <> · Boost ends {fmtShortDate(j.boostExpiresAt)}</>}
                    </div>
                  </div>
                </div>
                {can("boost:jobs") && (
                  <div className="d-flex align-items-center gap-1">
                    {idx > 0 && (
                      <button type="button" className="wm-btn wm-btn--outline wm-btn--xs" onClick={() => moveFeaturedJob(j.id, -1)} aria-label="Move up">
                        <i className="bi bi-arrow-up" />
                      </button>
                    )}
                    {idx < featuredJobs.length - 1 && (
                      <button type="button" className="wm-btn wm-btn--outline wm-btn--xs" onClick={() => moveFeaturedJob(j.id, 1)} aria-label="Move down">
                        <i className="bi bi-arrow-down" />
                      </button>
                    )}
                    <button type="button" className="wm-btn wm-btn--outline-danger wm-btn--xs" onClick={() => unfeatureJob(j.id)}>
                      Remove
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* S8 — Audit + Exports */}
        {can("view:audit") && (
          <section className="wm-card wm-reveal">
            <div className="wm-section-head">
              <div>
                <h2 className="wm-section-title">
                  <span className="wm-section-tag">S8</span>
                  Jobs Audit Trail &amp; Exports
                  <span className="wm-chip wm-chip--slate">{jobsAudit.length} entries</span>
                </h2>
                <p className="wm-section-sub">Immutable record of job creations, edits, boosts, closures, employer vetting, and feed imports.</p>
              </div>
              <div className="d-flex gap-2 flex-wrap">
                <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={exportJobsCsv}>
                  <i className="bi bi-filetype-csv" /> Jobs CSV
                </button>
                {can("export:audit") && (
                  <button type="button" className="wm-btn wm-btn--navy wm-btn--sm" onClick={() => onOpenOverlay("audit-export", { scope: "jobs" })}>
                    <i className="bi bi-file-earmark-binary" /> HMAC Audit Export
                  </button>
                )}
              </div>
            </div>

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
                  {jobsAudit.slice(0, 8).map((a) => (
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
                      <td data-label="Action"><span className="wm-chip wm-chip--sq wm-chip--primary">{a.action}</span></td>
                      <td data-label="Entity"><span className="wm-mono wm-fs-xs">{a.entityId}</span></td>
                      <td data-label="Diff">
                        <div className="wm-diff">
                          {a.beforeValue && <span className="wm-diff-before">− {a.beforeValue}</span>}
                          {a.afterValue && <span className="wm-diff-after">+ {a.afterValue}</span>}
                        </div>
                      </td>
                      <td data-label="Reason"><span className="wm-fs-xs wm-text-secondary">{a.reason}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
