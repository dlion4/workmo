import { useEffect, useMemo, useState } from "react";
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  flexRender,
  createColumnHelper,
  SortingState,
} from "@tanstack/react-table";
import { useAdminState } from "../services/stateStore";
import { Member } from "../types";
import { StatCard } from "../components/shared/StatCard";
import {
  RegionBadge,
  ContractBadge,
  AppStatusChip,
  MemberStatusChip,
  LoanStatusChip,
  VerificationChip,
  MemberAvatar,
} from "../components/shared/Badges";
import { ActionsMenu } from "../components/shared/ActionsMenu";
import { kes, maskPhone, relativeTime, fmtDate, toCsv, triggerDownload } from "../utils/format";

interface AdminClientsPageProps {
  onOpenOverlay: (overlayKey: string, params?: Record<string, string>) => void;
  onNavigate: (path: string) => void;
}

const col = createColumnHelper<Member>();

export function AdminClientsPage({ onOpenOverlay, onNavigate }: AdminClientsPageProps) {
  const { members, recruiters, changeRequests, auditEntries, flashMap, role, can, bulkUpdateMemberStatus, addToast } = useAdminState();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [regionFilter, setRegionFilter] = useState("all");
  const [contractFilter, setContractFilter] = useState("all");
  const [recruiterFilter, setRecruiterFilter] = useState("all");
  const [appStateFilter, setAppStateFilter] = useState("all");
  const [verifFilter, setVerifFilter] = useState("all");
  const [viewMode, setViewMode] = useState<"table" | "cards">("table");
  const [sorting, setSorting] = useState<SortingState>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [crFilter, setCrFilter] = useState<"all" | "pending" | "approved" | "rejected">("all");
  const [powerTargetId, setPowerTargetId] = useState<string>(members[0]?.id || "");

  useEffect(() => {
    document.title = "WORKMO — AD-2 Clients Console";
  }, []);

  // S1 KPIs
  const kpis = useMemo(() => ({
    total: members.length,
    active: members.filter((m) => m.status === "active").length,
    abroad: members.filter((m) => m.region !== "local").length,
    repaying: members.filter((m) => m.loanStatus === "repaying" || m.loanStatus === "overdue").length,
    loanFree: members.filter((m) => m.status === "loan-free" || m.status === "completed").length,
    frozenLocked: members.filter((m) => m.status === "frozen" || m.status === "locked" || m.status === "suspended").length,
  }), [members]);

  // S2 Filtering
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return members.filter((m) => {
      if (q && ![m.name, m.id, m.phone, m.county, m.email, m.nationalId, m.country].some((v) => v.toLowerCase().includes(q))) return false;
      if (statusFilter !== "all" && m.status !== statusFilter) return false;
      if (regionFilter !== "all" && m.region !== regionFilter) return false;
      if (contractFilter !== "all" && m.contractType !== contractFilter) return false;
      if (recruiterFilter !== "all" && m.recruiterId !== recruiterFilter) return false;
      if (appStateFilter !== "all" && m.applicationState !== appStateFilter) return false;
      if (verifFilter !== "all" && m.verificationState !== verifFilter) return false;
      return true;
    });
  }, [members, search, statusFilter, regionFilter, contractFilter, recruiterFilter, appStateFilter, verifFilter]);

  const hasFilters = Boolean(search || statusFilter !== "all" || regionFilter !== "all" || contractFilter !== "all" || recruiterFilter !== "all" || appStateFilter !== "all" || verifFilter !== "all");
  const clearFilters = () => {
    setSearch(""); setStatusFilter("all"); setRegionFilter("all"); setContractFilter("all");
    setRecruiterFilter("all"); setAppStateFilter("all"); setVerifFilter("all");
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };
  const allSelected = filtered.length > 0 && filtered.every((m) => selectedIds.includes(m.id));
  const toggleAll = () => {
    setSelectedIds(allSelected ? [] : filtered.map((m) => m.id));
  };

  const rowActions = (m: Member) => [
    { label: "View 360° Profile", icon: "bi-eye", onClick: () => onOpenOverlay("client-detail", { id: m.id }) },
    { label: "Edit Client", icon: "bi-pencil", hidden: !can("edit:clients"), onClick: () => onOpenOverlay("edit-client", { id: m.id }) },
    { label: "Onboard / Assist", icon: "bi-person-plus", hidden: !can("onboard:clients"), onClick: () => onOpenOverlay("onboard-client") },
    { label: "Change Figure", icon: "bi-sliders2", separatorBefore: true, hidden: !can("change:figures"), onClick: () => onOpenOverlay("change-figure", { memberId: m.id }) },
    { label: "Correct / Rectify", icon: "bi-wrench-adjustable", hidden: !can("rectify:records"), onClick: () => onOpenOverlay("rectify-record", { id: m.id }) },
    { label: m.status === "locked" ? "Reinstate Login" : "Lock Login", icon: m.status === "locked" ? "bi-unlock" : "bi-lock", tone: "warning" as const, separatorBefore: true, hidden: !can("status:clients"), onClick: () => onOpenOverlay("confirm-action", { kind: m.status === "locked" ? "member-active" : "member-locked", id: m.id }) },
    { label: m.status === "frozen" ? "Unfreeze Account" : "Freeze Wallet & Apps", icon: "bi-snow", tone: "warning" as const, hidden: !can("status:clients"), onClick: () => onOpenOverlay("confirm-action", { kind: m.status === "frozen" ? "member-active" : "member-frozen", id: m.id }) },
    { label: "Mark Complete", icon: "bi-patch-check", tone: "success" as const, hidden: !can("status:clients"), onClick: () => onOpenOverlay("confirm-action", { kind: "member-completed", id: m.id }) },
    { label: "Mark Loan-Free (4-Eyes)", icon: "bi-award", tone: "success" as const, hidden: !can("mark:loan-free"), onClick: () => onOpenOverlay("confirm-action", { kind: "member-loan-free", id: m.id }) },
    { label: "Remove Client", icon: "bi-trash3", tone: "danger" as const, separatorBefore: true, hidden: !can("delete:clients"), onClick: () => onOpenOverlay("confirm-action", { kind: "member-remove", id: m.id }) },
  ];

  // S3 TanStack Table columns
  const columns = useMemo(() => {
    const base = [
      col.display({
        id: "select",
        header: () => (
          <input type="checkbox" className="form-check-input" checked={allSelected} onChange={toggleAll} aria-label="Select all clients" />
        ),
        cell: ({ row }) => (
          <input
            type="checkbox"
            className="form-check-input"
            checked={selectedIds.includes(row.original.id)}
            onChange={() => toggleSelect(row.original.id)}
            onClick={(e) => e.stopPropagation()}
            aria-label={`Select ${row.original.name}`}
          />
        ),
      }),
      col.accessor("name", {
        header: "Client",
        cell: ({ row }) => {
          const m = row.original;
          return (
            <div className="d-flex align-items-center gap-2">
              <MemberAvatar
                initials={m.avatarInitials}
                size="sm"
                tone={m.status === "locked" ? "danger" : m.status === "loan-free" ? "success" : "navy"}
              />
              <div className="min-w-0">
                <div className="fw-semibold wm-fs-sm text-truncate">{m.name}</div>
                <div className="wm-mono wm-fs-xs wm-text-tertiary">{m.id} · {m.county}</div>
              </div>
            </div>
          );
        },
      }),
      col.accessor("phone", {
        header: "Phone",
        cell: (info) => <span className="wm-mono wm-fs-xs">{maskPhone(info.getValue())}</span>,
      }),
      col.accessor("region", {
        header: "Region",
        cell: ({ row }) => (
          <div>
            <RegionBadge region={row.original.region} />
            <div className="wm-fs-xs wm-text-tertiary mt-1">{row.original.country}</div>
          </div>
        ),
      }),
      col.accessor("applicationState", {
        header: "App State",
        cell: (info) => <AppStatusChip state={info.getValue()} />,
      }),
      col.accessor("contractType", {
        header: "Contract",
        cell: (info) => <ContractBadge contract={info.getValue()} compact />,
      }),
      col.accessor("status", {
        header: "Status",
        cell: (info) => <MemberStatusChip status={info.getValue()} />,
      }),
    ];

    if (can("view:finance")) {
      base.push(
        col.accessor("loanStatus", {
          header: "Loan",
          cell: (info) => <LoanStatusChip status={info.getValue()} />,
        }) as typeof base[number],
        col.accessor("walletBalanceKes", {
          header: "Wallet",
          cell: (info) => <span className="wm-mono fw-semibold wm-fs-xs">{kes(info.getValue())}</span>,
        }) as typeof base[number]
      );
    }

    base.push(
      col.accessor("recruiterName", {
        header: "Recruiter",
        cell: (info) => <span className="wm-fs-xs wm-text-secondary">{info.getValue() || "Direct"}</span>,
      }) as typeof base[number],
      col.accessor("lastActive", {
        header: "Active",
        cell: (info) => <span className="wm-fs-xs wm-text-tertiary">{relativeTime(info.getValue())}</span>,
      }) as typeof base[number],
      col.display({
        id: "actions",
        header: () => <span className="d-block text-end">Actions</span>,
        cell: ({ row }) => (
          <div className="text-end">
            <ActionsMenu items={rowActions(row.original)} compact label={`Actions for ${row.original.name}`} />
          </div>
        ),
      }) as typeof base[number]
    );

    return base;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allSelected, selectedIds, can, role]);

  const table = useReactTable({
    data: filtered,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  const clientAudit = useMemo(
    () => auditEntries.filter((a) => a.entity === "Member" || a.entity === "ChangeRequest" || a.entity === "Loan"),
    [auditEntries]
  );

  const visibleCRs = changeRequests.filter((c) => crFilter === "all" || c.status === crFilter);
  const powerTarget = members.find((m) => m.id === powerTargetId) || members[0];

  const exportClientsCsv = () => {
    const csv = toCsv(filtered.map((m) => ({
      id: m.id, name: m.name, phone: m.phone, county: m.county, country: m.country,
      region: m.region, status: m.status, verification: m.verificationState,
      applicationState: m.applicationState, contract: m.contractType, loanStatus: m.loanStatus,
      walletKes: m.walletBalanceKes, financedKes: m.totalFinancedKes, repaidKes: m.totalRepaidKes,
      recruiter: m.recruiterName || "Direct",
    })));
    triggerDownload("workmo-clients-ad2.csv", csv, "text/csv;charset=utf-8;");
    addToast("success", "CSV Exported", `Downloaded ${filtered.length} client records.`);
  };

  return (
    <div className="page-admin-clients">
      <div className="wm-page-container">
        {/* Header */}
        <div className="wm-page-head">
          <div>
            <div className="wm-breadcrumb">
              <button type="button" onClick={() => onNavigate("/admin")}>Command</button>
              <i className="bi bi-chevron-right" />
              <span>Clients</span>
            </div>
            <h1 className="wm-page-title">
              Clients Console
              <span className="wm-page-code">AD-2</span>
            </h1>
            <p className="wm-page-subtitle">
              Absolute-power member directory — onboard, edit, rectify, adjust figures, lock/freeze, mark loan-free, and review money-routing requests.
            </p>
          </div>
          <div className="d-flex align-items-center gap-2 flex-wrap">
            <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={exportClientsCsv}>
              <i className="bi bi-download" /> Export CSV
            </button>
            {can("onboard:clients") && (
              <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => onOpenOverlay("onboard-client")}>
                <i className="bi bi-person-plus-fill" /> Onboard Client
              </button>
            )}
          </div>
        </div>

        {/* S1 — KPI Row (6) */}
        <section className="mb-4 wm-reveal">
          <div className="row row-cols-2 row-cols-md-3 row-cols-xl-6 g-3">
            <div className="col"><StatCard label="Total Clients" value={kpis.total} icon="bi-people-fill" tone="primary" delta="All records" deltaType="neutral" /></div>
            <div className="col"><StatCard label="Active" value={kpis.active} icon="bi-check-circle-fill" tone="success" delta="In good standing" deltaType="positive" /></div>
            <div className="col"><StatCard label="Abroad" value={kpis.abroad} icon="bi-airplane-fill" tone="info" delta="6 regions" deltaType="neutral" /></div>
            <div className="col"><StatCard label="Repaying" value={kpis.repaying} icon="bi-arrow-repeat" tone="accent" delta="Active loans" deltaType="urgent" /></div>
            <div className="col"><StatCard label="Loan-Free" value={kpis.loanFree} icon="bi-award-fill" tone="secondary" delta="Cleared" deltaType="positive" /></div>
            <div className="col"><StatCard label="Frozen / Locked" value={kpis.frozenLocked} icon="bi-lock-fill" tone="danger" delta="Hold" deltaType={kpis.frozenLocked > 0 ? "negative" : "neutral"} /></div>
          </div>
        </section>

        {/* S2 — Filter Bar */}
        <section className="wm-filter-bar mb-4 wm-reveal" aria-label="Client filters">
          <div className="wm-filter-row">
            <span className="wm-section-tag">S2</span>
            <div className="wm-search-wrap">
              <i className="bi bi-search" />
              <input
                type="search"
                className="wm-search-input"
                placeholder="Search name, WM-MBR ID, phone, county, National ID…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <div className="wm-seg" role="group" aria-label="View mode">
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
              <option value="active">Active</option>
              <option value="locked">Locked</option>
              <option value="frozen">Frozen</option>
              <option value="completed">Completed</option>
              <option value="loan-free">Loan-Free</option>
            </select>
            <select aria-label="Filter region" className="wm-select" value={regionFilter} onChange={(e) => setRegionFilter(e.target.value)}>
              <option value="all">Region: All</option>
              <option value="gulf">Gulf</option>
              <option value="europe">Europe</option>
              <option value="uk">UK</option>
              <option value="japan">Japan</option>
              <option value="canada">Canada</option>
              <option value="local">Kenya / Local</option>
            </select>
            <select aria-label="Filter contract" className="wm-select" value={contractFilter} onChange={(e) => setContractFilter(e.target.value)}>
              <option value="all">Contract: All</option>
              <option value="total-cover">Total Cover</option>
              <option value="half-half">Half-Half</option>
              <option value="customizable">Customizable</option>
              <option value="sponsored">Sponsored</option>
              <option value="endowment">Endowment</option>
              <option value="local-first">Local 1st-Mo</option>
            </select>
            <select aria-label="Filter recruiter" className="wm-select" value={recruiterFilter} onChange={(e) => setRecruiterFilter(e.target.value)}>
              <option value="all">Recruiter: All</option>
              {recruiters.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
            </select>
            <select aria-label="Filter application state" className="wm-select" value={appStateFilter} onChange={(e) => setAppStateFilter(e.target.value)}>
              <option value="all">App State: All</option>
              <option value="submitted">Submitted</option>
              <option value="verifying">Verifying</option>
              <option value="approved">Approved</option>
              <option value="contracted">Contracted</option>
              <option value="secured">Secured</option>
              <option value="working">Working</option>
              <option value="repaying">Repaying</option>
              <option value="completed">Completed</option>
              <option value="rejected">Rejected</option>
              <option value="frozen">Frozen</option>
            </select>
            <select aria-label="Filter verification" className="wm-select" value={verifFilter} onChange={(e) => setVerifFilter(e.target.value)}>
              <option value="all">KYC: All</option>
              <option value="verified">Verified</option>
              <option value="pending">Pending</option>
              <option value="flagged">Flagged</option>
            </select>
            {hasFilters && (
              <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={clearFilters}>
                <i className="bi bi-x-circle" /> Reset
              </button>
            )}
            <span className="wm-fs-xs wm-text-tertiary ms-auto wm-num">
              Showing <strong>{filtered.length}</strong> of {members.length}
            </span>
          </div>
        </section>

        {/* S3 — Clients Table (TanStack) / Cards */}
        <section className="wm-card mb-4 wm-reveal">
          <div className="wm-section-head">
            <div>
              <h2 className="wm-section-title">
                <span className="wm-section-tag">S3</span>
                Clients Directory
                <span className="wm-chip wm-chip--primary">{filtered.length}</span>
              </h2>
              <p className="wm-section-sub">Click any row to open the 360° Client Detail Drawer (S4). Use row menu for absolute-power actions.</p>
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="wm-empty">
              <i className="bi bi-person-x" />
              <div className="fw-semibold wm-text-primary">No matching clients</div>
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
                    const m = row.original;
                    const isSel = selectedIds.includes(m.id);
                    return (
                      <tr
                        key={row.id}
                        className={`wm-row-clickable ${isSel ? "wm-row-selected" : ""} ${flashMap[m.id] || ""}`}
                        onClick={() => onOpenOverlay("client-detail", { id: m.id })}
                      >
                        {row.getVisibleCells().map((cell) => {
                          const label = typeof cell.column.columnDef.header === "string" ? cell.column.columnDef.header : cell.column.id;
                          return (
                            <td
                              key={cell.id}
                              data-label={label}
                              className={cell.column.id === "name" ? "wm-td-head" : ""}
                            >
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
              {filtered.map((m) => (
                <div className="col" key={m.id}>
                  <div
                    className={`wm-client-card wm-client-card--${m.status} ${flashMap[m.id] || ""}`}
                    onClick={() => onOpenOverlay("client-detail", { id: m.id })}
                  >
                    <div>
                      <div className="d-flex align-items-start justify-content-between gap-2 mb-2">
                        <div className="d-flex align-items-center gap-2 min-w-0">
                          <MemberAvatar initials={m.avatarInitials} tone={m.status === "locked" ? "danger" : m.status === "loan-free" ? "success" : "navy"} />
                          <div className="min-w-0">
                            <div className="fw-bold wm-fs-sm text-truncate">{m.name}</div>
                            <div className="wm-mono wm-fs-xs wm-text-tertiary">{m.id} · {m.county}</div>
                          </div>
                        </div>
                        <ActionsMenu items={rowActions(m)} compact />
                      </div>
                      <div className="d-flex flex-wrap gap-1 mb-2">
                        <MemberStatusChip status={m.status} />
                        <VerificationChip state={m.verificationState} />
                        <RegionBadge region={m.region} />
                      </div>
                      <div className="wm-fs-xs wm-text-secondary mb-2">
                        <i className="bi bi-briefcase me-1" />{m.jobTitle || "Awaiting match"} · {m.country}
                      </div>
                      <div className="d-flex flex-wrap gap-1 mb-3">
                        <AppStatusChip state={m.applicationState} />
                        <ContractBadge contract={m.contractType} compact />
                      </div>
                    </div>
                    <div className="d-flex align-items-center justify-content-between pt-2 border-top wm-fs-xs">
                      {can("view:finance") ? (
                        <div>
                          <span className="wm-text-tertiary">Wallet: </span>
                          <strong className="wm-mono">{kes(m.walletBalanceKes)}</strong>
                        </div>
                      ) : (
                        <span className="wm-mono wm-text-tertiary">{maskPhone(m.phone)}</span>
                      )}
                      <span className="wm-text-tertiary">{relativeTime(m.lastActive)}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Sticky Bulk Actions Bar */}
          {selectedIds.length > 0 && can("status:clients") && (
            <div className="wm-bulk-bar">
              <div className="d-flex align-items-center gap-2 wm-fs-sm">
                <span className="wm-chip wm-chip--accent wm-num">{selectedIds.length} selected</span>
                <span style={{ color: "var(--text-on-navy-muted)" }}>Bulk status control</span>
              </div>
              <div className="d-flex align-items-center gap-2 flex-wrap">
                <button type="button" className="wm-btn wm-btn--success wm-btn--xs" onClick={() => { bulkUpdateMemberStatus(selectedIds, "active", "Bulk reinstate"); setSelectedIds([]); }}>
                  <i className="bi bi-check-circle" /> Reinstate
                </button>
                <button type="button" className="wm-btn wm-btn--warning wm-btn--xs" onClick={() => { bulkUpdateMemberStatus(selectedIds, "frozen", "Bulk compliance freeze"); setSelectedIds([]); }}>
                  <i className="bi bi-snow" /> Freeze
                </button>
                <button type="button" className="wm-btn wm-btn--danger wm-btn--xs" onClick={() => { bulkUpdateMemberStatus(selectedIds, "locked", "Bulk security lock"); setSelectedIds([]); }}>
                  <i className="bi bi-lock" /> Lock
                </button>
                <button type="button" className="wm-btn wm-btn--outline wm-btn--xs" onClick={() => setSelectedIds([])}>
                  Clear
                </button>
              </div>
            </div>
          )}
        </section>

        {/* S5 — Onboard / Edit Wizard Launcher */}
        {can("onboard:clients") && (
          <section className="wm-onboard-banner mb-4 wm-reveal">
            <div>
              <div className="d-flex align-items-center gap-2 mb-1">
                <span className="wm-chip wm-chip--accent">S5 · 6-Step Wizard</span>
                <span className="wm-fs-xs" style={{ color: "var(--text-on-navy-muted)" }}>Mirrors A-3 onboarding</span>
              </div>
              <h3>Admin-Assisted Client Onboarding &amp; Edit</h3>
              <p className="wm-fs-xs m-0 mt-1" style={{ color: "var(--text-on-navy-muted)" }}>
                Register walk-in workers or edit existing profiles: Identity · KYC · Region &amp; Job · Contract · Finance · Review.
              </p>
            </div>
            <div className="d-flex gap-2 flex-wrap">
              <button type="button" className="wm-btn wm-btn--accent" onClick={() => onOpenOverlay("onboard-client")}>
                <i className="bi bi-person-plus-fill" /> Launch Onboard Wizard
              </button>
              {powerTarget && (
                <button type="button" className="wm-btn wm-btn--outline" onClick={() => onOpenOverlay("edit-client", { id: powerTarget.id })}>
                  <i className="bi bi-pencil-square" /> Edit {powerTarget.name.split(" ")[0]}
                </button>
              )}
            </div>
          </section>
        )}

        {/* S6 — Status Actions Panel (Absolute Power) */}
        {(can("status:clients") || can("change:figures") || can("rectify:records")) && powerTarget && (
          <section className="wm-card mb-4 wm-reveal">
            <div className="wm-section-head">
              <div>
                <h2 className="wm-section-title">
                  <span className="wm-section-tag">S6</span>
                  Absolute-Power Status Actions
                  <span className="wm-chip wm-chip--warning">2FA + Audit</span>
                </h2>
                <p className="wm-section-sub">Select a client and execute a governed status transition or record rectification.</p>
              </div>
              <div className="d-flex align-items-center gap-2">
                <label htmlFor="wm-power-target" className="wm-fs-xs fw-semibold wm-text-secondary">Target:</label>
                <select
                  id="wm-power-target"
                  className="wm-select"
                  value={powerTarget.id}
                  onChange={(e) => setPowerTargetId(e.target.value)}
                >
                  {members.map((m) => (
                    <option key={m.id} value={m.id}>{m.name} ({m.id}) — {m.status}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="row row-cols-2 row-cols-md-3 row-cols-xl-6 g-2">
              {can("status:clients") && (
                <>
                  <div className="col">
                    <button type="button" className="wm-power-tile" onClick={() => onOpenOverlay("confirm-action", { kind: "member-locked", id: powerTarget.id })}>
                      <span className="wm-power-icon wm-tile--danger"><i className="bi bi-lock-fill" /></span>
                      <strong className="wm-fs-xs">Lock Login</strong>
                      <span className="wm-fs-xs wm-text-tertiary">Freeze auth access</span>
                    </button>
                  </div>
                  <div className="col">
                    <button type="button" className="wm-power-tile" onClick={() => onOpenOverlay("confirm-action", { kind: "member-frozen", id: powerTarget.id })}>
                      <span className="wm-power-icon wm-tile--info"><i className="bi bi-snow" /></span>
                      <strong className="wm-fs-xs">Freeze Account</strong>
                      <span className="wm-fs-xs wm-text-tertiary">Wallet + apps hold</span>
                    </button>
                  </div>
                  <div className="col">
                    <button type="button" className="wm-power-tile" onClick={() => onOpenOverlay("confirm-action", { kind: "member-completed", id: powerTarget.id })}>
                      <span className="wm-power-icon wm-tile--primary"><i className="bi bi-patch-check-fill" /></span>
                      <strong className="wm-fs-xs">Mark Complete</strong>
                      <span className="wm-fs-xs wm-text-tertiary">Journey finished</span>
                    </button>
                  </div>
                </>
              )}
              {can("mark:loan-free") && (
                <div className="col">
                  <button type="button" className="wm-power-tile" onClick={() => onOpenOverlay("confirm-action", { kind: "member-loan-free", id: powerTarget.id })}>
                    <span className="wm-power-icon wm-tile--success"><i className="bi bi-award-fill" /></span>
                    <strong className="wm-fs-xs">Mark Loan-Free</strong>
                    <span className="wm-fs-xs wm-text-tertiary">4-eyes + 2FA</span>
                  </button>
                </div>
              )}
              {can("rectify:records") && (
                <div className="col">
                  <button type="button" className="wm-power-tile" onClick={() => onOpenOverlay("rectify-record", { id: powerTarget.id })}>
                    <span className="wm-power-icon wm-tile--warning"><i className="bi bi-wrench-adjustable" /></span>
                    <strong className="wm-fs-xs">Rectify / Correct</strong>
                    <span className="wm-fs-xs wm-text-tertiary">Fix field + reason</span>
                  </button>
                </div>
              )}
              {can("change:figures") && (
                <div className="col">
                  <button type="button" className="wm-power-tile" onClick={() => onOpenOverlay("change-figure", { memberId: powerTarget.id })}>
                    <span className="wm-power-icon wm-tile--purple"><i className="bi bi-sliders2" /></span>
                    <strong className="wm-fs-xs">Change Figure</strong>
                    <span className="wm-fs-xs wm-text-tertiary">Loan / term / bal</span>
                  </button>
                </div>
              )}
            </div>
          </section>
        )}

        {/* S7 — Change-Request Approvals */}
        {can("approve:change-requests") && (
          <section className="wm-card mb-4 wm-reveal">
            <div className="wm-section-head">
              <div>
                <h2 className="wm-section-title">
                  <span className="wm-section-tag">S7</span>
                  Change-Request Approvals
                  <span className="wm-chip wm-chip--warning">
                    {changeRequests.filter((c) => c.status === "pending").length} pending
                  </span>
                </h2>
                <p className="wm-section-sub">Admin-gated mobile, bank, and wallet-PIN changes from J-15 / F-4. Old value stays active until approved.</p>
              </div>
              <div className="wm-seg">
                {(["all", "pending", "approved", "rejected"] as const).map((k) => (
                  <button key={k} type="button" className={`wm-seg-btn text-capitalize ${crFilter === k ? "wm-seg-btn--active" : ""}`} onClick={() => setCrFilter(k)}>
                    {k}
                  </button>
                ))}
              </div>
            </div>

            <div className="row row-cols-1 row-cols-md-2 row-cols-xl-3 g-3">
              {visibleCRs.map((cr) => (
                <div className="col" key={cr.id}>
                  <div className={`wm-cr-card ${cr.status === "pending" ? "wm-cr-card--pending" : ""}`}>
                    <div>
                      <div className="d-flex align-items-center justify-content-between gap-2 mb-2">
                        <span className="wm-mono wm-fs-xs fw-bold wm-text-brand">{cr.id}</span>
                        <span className={`wm-chip ${cr.status === "pending" ? "wm-chip--warning" : cr.status === "approved" ? "wm-chip--success" : "wm-chip--danger"}`}>
                          {cr.status}
                        </span>
                      </div>
                      <div className="fw-bold wm-fs-sm">{cr.memberName}</div>
                      <div className="wm-fs-xs wm-text-tertiary mb-2">{cr.fieldLabel} · from {cr.sourcePage} · {relativeTime(cr.submittedAt)}</div>
                      <div className="wm-diff mb-2">
                        <span className="wm-diff-before">− {cr.oldValue}</span>
                        <span className="wm-diff-after">+ {cr.newValue}</span>
                      </div>
                      <p className="wm-fs-xs wm-text-secondary m-0">{cr.reason}</p>
                    </div>
                    <div className="d-flex align-items-center justify-content-between pt-2 border-top">
                      <span className={`wm-chip ${cr.otpVerified ? "wm-chip--success" : "wm-chip--danger"}`}>
                        <i className={`bi ${cr.otpVerified ? "bi-shield-check" : "bi-shield-x"}`} />
                        {cr.otpVerified ? "OTP Verified" : "No OTP"}
                      </span>
                      <button type="button" className="wm-btn wm-btn--outline-primary wm-btn--xs" onClick={() => onOpenOverlay("change-request", { id: cr.id })}>
                        {cr.status === "pending" ? "Review" : "Details"}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* S8 — Client Audit Trail */}
        {can("view:audit") && (
          <section className="wm-card wm-reveal">
            <div className="wm-section-head">
              <div>
                <h2 className="wm-section-title">
                  <span className="wm-section-tag">S8</span>
                  Client Audit Trail
                  <span className="wm-chip wm-chip--slate">{clientAudit.length} entries</span>
                </h2>
                <p className="wm-section-sub">Immutable log of every status change, figure adjustment, rectification, and change-request decision.</p>
              </div>
              {can("export:audit") && (
                <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => onOpenOverlay("audit-export", { scope: "clients" })}>
                  <i className="bi bi-file-earmark-binary" /> HMAC Export
                </button>
              )}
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
                  {clientAudit.slice(0, 8).map((a) => (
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
