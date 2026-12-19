import { useMemo, useState } from "react";
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  flexRender,
  createColumnHelper,
  SortingState,
  ColumnDef,
} from "@tanstack/react-table";
import { useAdminState } from "../../services/stateStore";
import { Application } from "../../types";
import { ActionsMenu, ActionMenuItem } from "../shared/ActionsMenu";
import { ProgressRing } from "../shared/ProgressRing";
import { RegionBadge, ContractBadge, AppStatusChip } from "../shared/Badges";
import { fmtShortDate, kes } from "../../utils/format";
import { buildChecklist, displayVerifier, factorCounts, slaFor } from "../../utils/verification";
import { SlaChip } from "./SlaChip";
import { REGION_LABELS } from "../../utils/format";

interface ApplicationsTableProps {
  onOpenOverlay: (overlayKey: string, params?: Record<string, string>) => void;
}

const columnHelper = createColumnHelper<Application>();
type Col = ColumnDef<Application, any>;

export function ApplicationsTable({ onOpenOverlay }: ApplicationsTableProps) {
  const { applications, localCoverRequests, sponsorCases, can, rectifyApplication, flashMap } = useAdminState();

  const [search, setSearch] = useState("");
  const [stateFilter, setStateFilter] = useState("all");
  const [regionFilter, setRegionFilter] = useState("all");
  const [contractFilter, setContractFilter] = useState("all");
  const [verifierFilter, setVerifierFilter] = useState("all");
  const [slaFilter, setSlaFilter] = useState("all");
  const [sorting, setSorting] = useState<SortingState>([]);

  const canVerify = can("verify:applications");
  const canViewClients = can("view:clients");
  const canViewJobs = can("view:jobs");

  const checklistFor = (app: Application) =>
    buildChecklist(app, {
      localCover: localCoverRequests.find((l) => l.applicationId === app.id),
      sponsorCase: sponsorCases.find((s) => s.applicationId === app.id),
    });

  const verifiers = useMemo(
    () => Array.from(new Set(applications.map((a) => displayVerifier(a)))),
    [applications]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return applications.filter((app) => {
      if (
        q &&
        ![app.id, app.memberId, app.memberName, app.jobTitle, app.jobId, app.country, app.memberPhone, app.memberCounty]
          .join(" ")
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      if (stateFilter !== "all" && app.state !== stateFilter) return false;
      if (regionFilter !== "all" && app.region !== regionFilter) return false;
      if (contractFilter !== "all" && app.contractType !== contractFilter) return false;
      if (verifierFilter !== "all" && displayVerifier(app) !== verifierFilter) return false;
      if (slaFilter !== "all" && slaFor(app).status !== slaFilter) return false;
      return true;
    });
  }, [applications, search, stateFilter, regionFilter, contractFilter, verifierFilter, slaFilter]);

  const hasFilters =
    Boolean(search) || stateFilter !== "all" || regionFilter !== "all" || contractFilter !== "all" ||
    verifierFilter !== "all" || slaFilter !== "all";

  const clearFilters = () => {
    setSearch("");
    setStateFilter("all");
    setRegionFilter("all");
    setContractFilter("all");
    setVerifierFilter("all");
    setSlaFilter("all");
  };

  const rowActions = (app: Application): ActionMenuItem[] => {
    const openState = app.state === "submitted" || app.state === "verifying";
    return [
      { label: "Open verification detail", icon: "bi-eye", onClick: () => onOpenOverlay("app-detail", { id: app.id }) },
      { label: "Run Verify Wizard", icon: "bi-shield-check", hidden: !canVerify, onClick: () => onOpenOverlay("verify-wizard", { id: app.id }) },
      {
        label: "Request information",
        icon: "bi-question-circle",
        separatorBefore: true,
        hidden: !canVerify || !openState,
        onClick: () => onOpenOverlay("request-info", { id: app.id }),
      },
      {
        label: "Approve application",
        icon: "bi-check-circle",
        tone: "success",
        hidden: !canVerify || !openState,
        onClick: () => rectifyApplication(app.id, "approved", "Quick approved from applications table"),
      },
      {
        label: "Reject application…",
        icon: "bi-x-circle",
        tone: "danger",
        hidden: !canVerify || !openState,
        onClick: () => onOpenOverlay("verify-wizard", { id: app.id, step: "3", decision: "rejected" }),
      },
      {
        label: "Assign verifier",
        icon: "bi-person-check",
        separatorBefore: true,
        hidden: !canVerify,
        onClick: () => onOpenOverlay("assign-verifier", { id: app.id }),
      },
      {
        label: "Open client 360°",
        icon: "bi-person-badge",
        separatorBefore: true,
        hidden: !canViewClients,
        onClick: () => onOpenOverlay("client-detail", { id: app.memberId }),
      },
      {
        label: "Open job posting",
        icon: "bi-briefcase",
        hidden: !canViewJobs,
        onClick: () => onOpenOverlay("job-detail", { id: app.jobId }),
      },
    ];
  };

  const columns: Col[] = [
    columnHelper.accessor("id", {
      header: "Ref / Submitted",
      cell: ({ row }) => {
        const app = row.original;
        return (
          <div>
            <div className="d-flex align-items-center gap-1 flex-wrap">
              <span className="wm-mono fw-bold wm-fs-xs wm-text-brand">{app.id}</span>
              {app.flagged && <span className="wm-chip wm-chip--sos wm-pulse">SLA</span>}
            </div>
            <div className="wm-fs-xs wm-text-tertiary">{fmtShortDate(app.createdAt)}</div>
          </div>
        );
      },
    }),
    columnHelper.display({
      id: "client",
      header: "Client",
      cell: ({ row }) => {
        const app = row.original;
        return (
          <div>
            <div className="fw-semibold wm-fs-sm">{app.memberName}</div>
            <div className="wm-fs-xs wm-text-tertiary">
              <span className="wm-mono">{app.memberId}</span> · {app.memberCounty}
            </div>
          </div>
        );
      },
    }),
    columnHelper.display({
      id: "job",
      header: "Job / Location",
      cell: ({ row }) => {
        const app = row.original;
        return (
          <div className="min-w-0">
            <div className="fw-medium wm-fs-xs text-truncate" title={app.jobTitle}>{app.jobTitle}</div>
            <div className="d-flex align-items-center gap-1 flex-wrap mt-1">
              <RegionBadge region={app.region} />
              <span className="wm-fs-xs wm-text-tertiary">{app.country}</span>
            </div>
          </div>
        );
      },
    }),
    columnHelper.display({
      id: "contract",
      header: "Contract",
      cell: ({ row }) => {
        const app = row.original;
        return (
          <div>
            <ContractBadge contract={app.contractType} compact />
            <div className="wm-fs-xs wm-text-tertiary mt-1">Financed <span className="wm-mono fw-semibold wm-text-primary">{kes(app.workmoFinancedKes)}</span></div>
          </div>
        );
      },
    }),
    columnHelper.accessor("state", {
      header: "State",
      cell: (info) => <AppStatusChip state={info.getValue()} />,
    }),
    columnHelper.display({
      id: "verifier",
      header: "Verifier",
      cell: ({ row }) => {
        const name = displayVerifier(row.original);
        return name === "Unassigned" ? (
          <span className="wm-chip wm-chip--warning">Unassigned</span>
        ) : (
          <div>
            <div className="fw-medium wm-fs-xs">{name}</div>
            <div className="wm-fs-xs wm-text-tertiary">{row.original.recruiterName ? `Recruiter: ${row.original.recruiterName}` : "Direct applicant"}</div>
          </div>
        );
      },
    }),
    columnHelper.display({
      id: "factors",
      header: "Factors",
      cell: ({ row }) => {
        const app = row.original;
        const fc = factorCounts(checklistFor(app));
        const pct = fc.total ? (fc.verified / fc.total) * 100 : 0;
        return (
          <div className="d-flex align-items-center gap-2">
            <ProgressRing
              percentage={pct}
              size={34}
              strokeWidth={3}
              color={fc.rejected ? "var(--brand-danger)" : fc.pending ? "var(--brand-accent)" : "var(--brand-success)"}
            />
            <div>
              <div className="wm-num fw-bold wm-fs-xs">{fc.verified}/{fc.total}</div>
              <div className="wm-fs-xs wm-text-tertiary">{fc.pending} pending</div>
            </div>
            <div className="ms-1"><SlaChip app={app} /></div>
          </div>
        );
      },
    }),
    columnHelper.display({
      id: "actions",
      header: () => <span className="d-block text-end">Actions</span>,
      enableSorting: false,
      cell: ({ row }) => (
        <div className="text-end">
          <ActionsMenu items={rowActions(row.original)} compact label={`Actions for ${row.original.id}`} />
        </div>
      ),
    }),
  ];

  const table = useReactTable({
    data: filtered,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  return (
    <section className="mb-4 wm-reveal" aria-label="Applications table">
      {/* S3 Filter bar */}
      <div className="wm-filter-bar mb-3">
        <div className="wm-filter-row">
          <span className="wm-section-tag">S3</span>
          <div className="wm-search-wrap">
            <i className="bi bi-search" aria-hidden="true" />
            <input
              type="search"
              className="wm-search-input"
              placeholder="Search ref, client, phone, county, job, country…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search applications"
            />
          </div>
          <span className="wm-fs-xs wm-text-tertiary ms-auto wm-num">
            Showing <strong>{filtered.length}</strong> of {applications.length}
          </span>
        </div>
        <div className="wm-filter-row">
          <select aria-label="Filter by state" className="wm-select" value={stateFilter} onChange={(e) => setStateFilter(e.target.value)}>
            <option value="all">State: All</option>
            {["submitted", "verifying", "approved", "rejected", "contracted", "secured", "frozen"].map((s) => (
              <option key={s} value={s}>{s[0].toUpperCase() + s.slice(1)}</option>
            ))}
          </select>
          <select aria-label="Filter by region" className="wm-select" value={regionFilter} onChange={(e) => setRegionFilter(e.target.value)}>
            <option value="all">Region: All</option>
            {Object.entries(REGION_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          <select aria-label="Filter by contract" className="wm-select" value={contractFilter} onChange={(e) => setContractFilter(e.target.value)}>
            <option value="all">Contract: All</option>
            <option value="total-cover">Total Cover</option>
            <option value="half-half">Half-Half</option>
            <option value="customizable">Customizable</option>
            <option value="user-covers-all">Self-Funded</option>
            <option value="sponsored">Sponsored</option>
            <option value="endowment">Endowment</option>
            <option value="local-first">Local First-Month</option>
          </select>
          <select aria-label="Filter by verifier" className="wm-select" value={verifierFilter} onChange={(e) => setVerifierFilter(e.target.value)}>
            <option value="all">Verifier: All</option>
            {verifiers.map((v) => <option key={v} value={v}>{v}</option>)}
          </select>
          <select aria-label="Filter by SLA" className="wm-select" value={slaFilter} onChange={(e) => setSlaFilter(e.target.value)}>
            <option value="all">SLA: All</option>
            <option value="ok">On track</option>
            <option value="warning">At risk</option>
            <option value="breach">Breached</option>
            <option value="decided">Decided</option>
          </select>
          {hasFilters && (
            <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={clearFilters}>
              <i className="bi bi-x-circle" /> Reset
            </button>
          )}
        </div>
      </div>

      {/* S3 Applications Table */}
      <div className="wm-card">
        <div className="wm-section-head">
          <div>
            <h2 className="wm-section-title">
              <span className="wm-section-tag">S3</span>
              Applications Register
              <span className="wm-chip wm-chip--primary">{filtered.length}</span>
            </h2>
            <p className="wm-section-sub">
              Click a row to open the 5-tab Verification Detail Drawer. Row actions adapt to your RBAC scope — unauthorized actions are not rendered.
            </p>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="wm-empty">
            <i className="bi bi-file-earmark-x" />
            <div className="fw-semibold wm-text-primary">No applications match these filters</div>
            <button type="button" className="wm-btn wm-btn--outline wm-btn--sm mt-1" onClick={clearFilters}>Clear Filters</button>
          </div>
        ) : (
          <div className="wm-table-wrap wm-table-wrap--stack">
            <table className="wm-table wm-table--stack">
              <thead>
                {table.getHeaderGroups().map((hg) => (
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
                {table.getRowModel().rows.map((row) => {
                  const app = row.original;
                  return (
                    <tr
                      key={row.id}
                      className={`wm-row-clickable ${flashMap[app.id] || ""}`}
                      onClick={() => onOpenOverlay("app-detail", { id: app.id })}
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
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
