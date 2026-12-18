/** AD-11: Teams, role matrix, per-person delegation and four-eyes governance. */
import { useMemo, useState } from "react";
import { Link } from "@/admin-dashboard/router";
import {
  flexRender, getCoreRowModel, getPaginationRowModel, getSortedRowModel, useReactTable,
} from "@tanstack/react-table";
import type { ColumnDef, SortingState } from "@tanstack/react-table";
import { ActionsMenu, Avatar, Empty, KpiCard, SectionCard, StatusBadge } from "@/admin-dashboard/components/ui";
import { FlashProvider, useFlash } from "@/admin-dashboard/components/FlashProvider";
import {
  effectivePermissions, PERMISSION_GROUPS,
  PERMISSIONS, TEAM_ROLES, TEAMS, roleName,
} from "@/admin-dashboard/data/teams";
import type { AccessRequest, TeamMember } from "@/admin-dashboard/data/teams";
import type { AuditEntry } from "@/admin-dashboard/data/mock";
import { fmtDateTime, kes, relativeTime } from "@/admin-dashboard/lib/format";
import { usePageStyle } from "@/admin-dashboard/lib/hooks";
import { useData, useRole } from "@/admin-dashboard/state/store";
import { MemberStatus, Person, RoleLabel, TeamIcon } from "./team-shared";
import { useTeamNav } from "./team-nav";
import TeamOverlays from "./team-overlays";
import styles from "@/admin-dashboard/styles/pages/admin-teams.css-text";

export default function AdminTeams() {
  usePageStyle("admin-teams", styles);
  return (
    <FlashProvider>
      <div className="page-admin-teams">
        <PageHeading />
        <TeamKpis />
        <div className="wm-section-stack">
          <TeamsDirectory />
          <MembersTable />
          <RoleMatrix />
          <DelegationDesk />
          <div className="row g-3">
            <div className="col-12 col-xl-6"><FourEyesSection /></div>
            <div className="col-12 col-xl-6"><AccessQueue /></div>
          </div>
          <TeamAuditSection />
        </div>
        <footer className="wm-team-footer">
          <span><i className="bi bi-shield-lock me-1" /> Immutable actions · reason + 2FA · second approver on RBAC and money controls</span>
          <span className="wm-code">AD-11 / Teams & RBAC / EAT (UTC+3)</span>
        </footer>
        <TeamOverlays />
      </div>
    </FlashProvider>
  );
}

function PageHeading() {
  const { db } = useData();
  const { role } = useRole();
  const nav = useTeamNav();
  const pending = db.accessRequests.filter((r) => r.status === "pending" &&
    (role === "super" || db.teamMembers.find((m) => m.id === r.memberId)?.role === role)).length;

  return (
    <header className="wm-team-heading wm-reveal">
      <div>
        <nav aria-label="Breadcrumb" className="wm-team-breadcrumb">
          <Link to="/admin">Admin</Link><i className="bi bi-chevron-right" />
          <span>Teams & RBAC</span>
        </nav>
        <div className="wm-team-heading-row">
          <h1>Teams & access control</h1>
          <span className="wm-team-live"><span className="wm-dot wm-dot--green" /> Policy engine active <span className="wm-sim">SIMULATED</span></span>
        </div>
        <p>One command layer for people, permissions and four-eyes approvals across WORKMO.</p>
      </div>
      <div className="wm-team-heading-actions">
        <button className="btn wm-btn-ghost btn-sm" onClick={() => document.getElementById("wm-access-requests")?.scrollIntoView({ behavior: "smooth" })}>
          <i className="bi bi-inbox me-1" /> Requests <span className="wm-badge wm-badge--gold ms-1">{pending}</span>
        </button>
        {role === "super" && <>
          <button className="btn wm-btn-ghost btn-sm" onClick={() => nav.open({ dialog: "invite" })}>
            <i className="bi bi-person-plus me-1" /> Invite member
          </button>
          <button className="btn wm-btn-primary btn-sm" onClick={() => nav.open({ dialog: "grant" })}>
            <i className="bi bi-shield-plus me-1" /> Grant access
          </button>
        </>}
      </div>
    </header>
  );
}

/* S1: numeric org state. Under delegated roles, figures only cover their team. */
function TeamKpis() {
  const { db } = useData();
  const { role } = useRole();
  const members = db.teamMembers.filter((m) => m.status !== "removed" && (role === "super" || m.role === role));
  const pending = db.accessRequests.filter((r) => r.status === "pending" &&
    (role === "super" || members.some((m) => m.id === r.memberId))).length;
  const items = [
    { label: "Operating teams", value: role === "super" ? TEAMS.length : 1, icon: "bi-diagram-3", tone: "navy" as const, note: "org-scoped" },
    { label: "Team members", value: members.length, icon: "bi-people", tone: "blue" as const, note: "with 2FA" },
    { label: "Online now", value: members.filter((m) => m.status === "online").length, icon: "bi-broadcast", tone: "green" as const, note: "EAT" },
    { label: "Active roles", value: role === "super" ? TEAM_ROLES.length : 1, icon: "bi-shield-check", tone: "purple" as const, note: "least privilege" },
    { label: "Access requests", value: pending, icon: "bi-inbox", tone: "gold" as const, note: "awaiting review" },
  ];
  return <section className="row row-cols-2 row-cols-md-3 row-cols-xl-5 g-3 wm-team-kpis wm-reveal" aria-label="Team access indicators">
    {items.map((item) => <div className="col" key={item.label}>
      <KpiCard {...item} delta={item.label === "Access requests" && pending > 0 ? { dir: "flat", text: `${pending} open` } : undefined} />
    </div>)}
  </section>;
}

/* S2: six selectable teams, each showing its real scoped people. */
function TeamsDirectory() {
  const { db } = useData();
  const { role } = useRole();
  const nav = useTeamNav();
  const visible = role === "super" ? TEAMS : TEAMS.filter((t) => t.id === role);
  return <SectionCard id="wm-team-directory" title="Operating teams" icon="bi-diagram-3"
    sub="Six accountable workstreams. Open a team to inspect its lead, assigned scope and effective access."
    actions={<span className="wm-badge wm-badge--slate">{visible.length} in view</span>}
  >
    <div className="row g-3">
      {visible.map((team) => {
        const members = db.teamMembers.filter((m) => m.team === team.id && m.status !== "removed");
        const online = members.filter((m) => m.status === "online").length;
        return <div className="col-12 col-md-6 col-xxl-4" key={team.id}>
          <button type="button" className="wm-team-tile" onClick={() => nav.open({ team: team.id })}>
            <span className="wm-team-tile-top"><TeamIcon id={team.id} /> <span className="wm-team-tile-count">{members.length} members</span></span>
            <strong>{team.name}</strong>
            <span className="wm-team-tile-mission">{team.mission}</span>
            <span className="wm-team-tile-scope">{team.scope}</span>
            <span className="wm-team-tile-bottom">
              <span className="wm-team-tile-people"><span className="wm-team-avatar-stack">{members.slice(0, 3).map((m) => <Avatar key={m.id} name={m.name} size="sm" />)}</span>{team.lead}</span>
              <span className="wm-team-online"><span className="wm-dot wm-dot--green" /> {online} online</span>
              <i className="bi bi-arrow-up-right" />
            </span>
          </button>
        </div>;
      })}
    </div>
  </SectionCard>;
}

function MemberActions({ member }: { member: TeamMember }) {
  const { role } = useRole();
  const nav = useTeamNav();
  return <ActionsMenu label={`Actions for ${member.name}`} items={[
    { icon: "bi-person-vcard", label: "View profile", onClick: () => nav.open({ member: member.id }) },
    { icon: "bi-shield-plus", label: "Edit permissions", show: role === "super" && member.role !== "super", onClick: () => nav.open({ dialog: "grant", subject: member.id }) },
    { icon: "bi-journal-text", label: "View access history", onClick: () => nav.open({ member: member.id, tab: "activity" }) },
    { icon: "bi-slash-circle", label: "Suspend access", show: role === "super" && member.role !== "super" && member.status !== "suspended", onClick: () => nav.open({ confirm: `suspend:${member.id}` }) },
    { icon: "bi-arrow-counterclockwise", label: "Reinstate access", show: role === "super" && member.status === "suspended", onClick: () => nav.open({ confirm: `reinstate:${member.id}` }) },
    { icon: "bi-person-x", label: "Remove from team", show: role === "super" && member.role !== "super", danger: true, onClick: () => nav.open({ confirm: `remove:${member.id}` }) },
  ]} />;
}

/* S3: TanStack Table with sorting, filtering, pagination and stacked mobile rows. */
function MembersTable() {
  const { db } = useData();
  const { role, matrix } = useRole();
  const nav = useTeamNav();
  const { flash } = useFlash();
  const [query, setQuery] = useState("");
  const [teamFilter, setTeamFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sorting, setSorting] = useState<SortingState>([{ id: "name", desc: false }]);

  const filtered = useMemo(() => db.teamMembers.filter((member) => {
    if (member.status === "removed" || (role !== "super" && member.role !== role)) return false;
    if (teamFilter !== "all" && member.team !== teamFilter) return false;
    if (statusFilter !== "all" && member.status !== statusFilter) return false;
    const needle = query.trim().toLowerCase();
    return !needle || `${member.name} ${member.email} ${member.id} ${member.scope} ${roleName(member.role)}`.toLowerCase().includes(needle);
  }), [db.teamMembers, role, teamFilter, statusFilter, query]);

  const columns = useMemo<ColumnDef<TeamMember>[]>(() => [
    { id: "name", accessorKey: "name", header: "Team member", cell: ({ row }) => <Person member={row.original} /> },
    { id: "role", accessorKey: "role", header: "Role / team", cell: ({ row }) => <div className="wm-team-table-role">
      <RoleLabel role={row.original.role} /><small>{row.original.team === "command" ? "Command" : TEAMS.find((t) => t.id === row.original.team)?.name}</small>
    </div> },
    { id: "scope", accessorKey: "scope", header: "Assigned scope", cell: ({ row }) => <span className="wm-team-scope-text">{row.original.scope}</span> },
    { id: "permissions", header: "Effective access", enableSorting: false, cell: ({ row }) => {
      const names = effectivePermissions(row.original, matrix).map((key) => PERMISSIONS.find((p) => p.key === key)!.short);
      return <span className="wm-access-summary">{names.slice(0, 2).join(" · ")}{names.length > 2 ? ` +${names.length - 2}` : ""}</span>;
    } },
    { id: "status", accessorKey: "status", header: "Status", cell: ({ row }) => <MemberStatus status={row.original.status} /> },
    { id: "lastSeen", accessorKey: "lastSeen", header: "Last seen", cell: ({ row }) => <span className="wm-muted-text">{relativeTime(row.original.lastSeen)}</span> },
    { id: "actions", header: "", enableSorting: false, cell: ({ row }) => <MemberActions member={row.original} /> },
  ], [matrix]);

  const table = useReactTable({ data: filtered, columns, state: { sorting }, onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(), getSortedRowModel: getSortedRowModel(), getPaginationRowModel: getPaginationRowModel(),
    getRowId: (row) => row.id, initialState: { pagination: { pageSize: 8 } } });

  const resetFilters = () => { setQuery(""); setTeamFilter("all"); setStatusFilter("all"); };
  const hasFilters = query !== "" || teamFilter !== "all" || statusFilter !== "all";
  return <SectionCard id="wm-team-members" title="Team members" icon="bi-people"
    sub="Named administrators, constrained by role, individual grants and operating scope."
    actions={<div className="wm-team-filters">
      <label className="wm-team-filter-search"><i className="bi bi-search" />
        <input className="form-control form-control-sm" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search name, scope, ID..." aria-label="Search team members" />
      </label>
      {role === "super" && <select className="form-select form-select-sm" aria-label="Filter members by team" value={teamFilter} onChange={(e) => setTeamFilter(e.target.value)}>
        <option value="all">All teams</option>{TEAMS.map((t) => <option value={t.id} key={t.id}>{t.name}</option>)}
      </select>}
      <select className="form-select form-select-sm" aria-label="Filter members by status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
        <option value="all">All statuses</option><option value="online">Online</option><option value="away">Away</option>
        <option value="offline">Offline</option><option value="suspended">Suspended</option>
      </select>
    </div>}
    bodyClass="p-0"
  >
    <div className="wm-team-table-viewport wm-scroll d-none d-md-block">
      <table className="wm-table wm-member-table"><thead>{table.getHeaderGroups().map((group) => <tr key={group.id}>
        {group.headers.map((h) => <th key={h.id} className={h.column.getCanSort() ? "is-sortable" : ""}
          onClick={h.column.getToggleSortingHandler()}
          aria-sort={h.column.getIsSorted() ? h.column.getIsSorted() === "asc" ? "ascending" : "descending" : undefined}>
          {flexRender(h.column.columnDef.header, h.getContext())}{h.column.getIsSorted() === "asc" ? <i className="bi bi-arrow-up-short ms-1" /> : h.column.getIsSorted() === "desc" ? <i className="bi bi-arrow-down-short ms-1" /> : null}
        </th>)}
      </tr>)}</thead><tbody>
        {table.getRowModel().rows.map((row) => <tr key={row.id} className={`wm-click-row ${flash[row.original.id] ?? ""}`}
          onClick={() => nav.open({ member: row.original.id })}>
          {row.getVisibleCells().map((cell) => <td key={cell.id}>{flexRender(cell.column.columnDef.cell, cell.getContext())}</td>)}
        </tr>)}
        {filtered.length === 0 && <tr><td colSpan={7}><Empty icon="bi-search" title="No matching team members" sub="Adjust your filters to see another part of the team." />
          {hasFilters && <button className="btn wm-btn-ghost btn-sm d-block mx-auto mt-2" onClick={resetFilters}>Clear filters</button>}</td></tr>}
      </tbody></table>
    </div>
    <div className="wm-team-mobile-members d-md-none">
      {table.getRowModel().rows.map((row) => {
        const m = row.original;
        return <div className={`wm-team-mobile-row ${flash[m.id] ?? ""}`} key={m.id}>
          <button className="wm-team-mobile-main" onClick={() => nav.open({ member: m.id })}>
            <Person member={m} compact /><MemberStatus status={m.status} />
            <span className="wm-team-mobile-meta">{roleName(m.role)} · {m.scope}</span>
            <span className="wm-team-mobile-access">{effectivePermissions(m, matrix).length} permissions · {relativeTime(m.lastSeen)}</span>
          </button>
          <MemberActions member={m} />
        </div>;
      })}
      {filtered.length === 0 && <Empty icon="bi-search" title="No matching team members" sub="Try another name, team or status.">
        {hasFilters && <button className="btn wm-btn-ghost btn-sm" onClick={resetFilters}>Clear filters</button>}
      </Empty>}
    </div>
    <div className="wm-card-foot wm-team-pagination">
      <span>{filtered.length} member{filtered.length !== 1 ? "s" : ""} · page {table.getState().pagination.pageIndex + 1} / {Math.max(1, table.getPageCount())}</span>
      <div><select className="form-select form-select-sm" aria-label="Rows per page" value={table.getState().pagination.pageSize} onChange={(e) => table.setPageSize(Number(e.target.value))}>
        {[8, 16, 32].map((n) => <option value={n} key={n}>{n} / page</option>)}
      </select>
      <button className="btn wm-btn-ghost btn-sm" disabled={!table.getCanPreviousPage()} aria-label="Previous page" onClick={() => table.previousPage()}><i className="bi bi-chevron-left" /></button>
      <button className="btn wm-btn-ghost btn-sm" disabled={!table.getCanNextPage()} aria-label="Next page" onClick={() => table.nextPage()}><i className="bi bi-chevron-right" /></button></div>
    </div>
  </SectionCard>;
}

/* S4: inherited role permissions; changes happen only inside a guarded editor. */
function RoleMatrix() {
  const { role, matrix } = useRole();
  const nav = useTeamNav();
  const roles = role === "super" ? TEAM_ROLES : TEAM_ROLES.filter((r) => r.id === role);
  return <SectionCard id="wm-role-matrix" title="Role permission matrix" icon="bi-grid-3x3-gap"
    sub="Default access per role. Individual exceptions live on member profiles; no greyed-out actions in the working UI."
    actions={role === "super" ? <button className="btn wm-btn-ghost btn-sm" onClick={() => nav.open({ dialog: "matrix", role: "jobs" })}>
      <i className="bi bi-pencil-square me-1" /> Edit matrix
    </button> : <span className="wm-badge wm-badge--blue">Your role only</span>}
    bodyClass="p-0"
  >
    <div className="wm-matrix-scroll wm-scroll">
      <table className="wm-matrix-table" aria-label="Role permission matrix">
        <thead><tr><th scope="col">Permission</th>{roles.map((r) => <th scope="col" key={r.id}>
          {role === "super" && r.id !== "super" ? <button className="wm-matrix-role" onClick={() => nav.open({ dialog: "matrix", role: r.id })}>
            <i className={`bi ${r.icon}`} /> <span>{r.short}</span> <i className="bi bi-pencil ms-1 wm-matrix-edit-icon" />
          </button> : <span className="wm-matrix-role wm-matrix-role--fixed"><i className={`bi ${r.icon}`} /> {r.short}</span>}
        </th>)}</tr></thead>
        <tbody>{PERMISSION_GROUPS.map((group) => <FragmentGroup key={group.label} label={group.label} columns={roles.length + 1}>
          {group.permissions.map((key) => {
            const p = PERMISSIONS.find((entry) => entry.key === key)!;
            return <tr key={key}>
              <th scope="row"><span className="wm-matrix-permission">{p.label}{p.risk === "high" && <i className="bi bi-shield-lock ms-1" title="Sensitive permission" />}</span></th>
              {roles.map((r) => {
                const on = matrix[r.id].includes(key);
                return <td key={r.id}>
                  {role === "super" && r.id !== "super" ? <button type="button" className={`wm-matrix-cell ${on ? "is-granted" : "is-excluded"}`}
                    aria-label={`${r.label}: ${p.label} ${on ? "granted" : "not granted"}. Edit role.`}
                    onClick={() => nav.open({ dialog: "matrix", role: r.id, subject: key })}>
                    <i className={`bi ${on ? "bi-check-lg" : "bi-dash"}`} /><span className="visually-hidden">{on ? "Granted" : "Excluded"}</span>
                  </button> : <span className={`wm-matrix-cell ${on ? "is-granted" : "is-excluded"}`}>
                    <i className={`bi ${on ? "bi-check-lg" : "bi-dash"}`} /><span className="visually-hidden">{on ? "Granted" : "Excluded"}</span>
                  </span>}
                </td>;
              })}
            </tr>;
          })}
        </FragmentGroup>)}</tbody>
      </table>
    </div>
    <div className="wm-matrix-caption">
      <span><i className="bi bi-lock-fill me-1" /> Super Admin is immutable. Matrix edits require reason, 2FA and a second approver.</span>
      <button className="wm-team-text-action" onClick={() => nav.open({ dialog: "preview", role: role === "super" ? "jobs" : role })}>
        Preview effective access <i className="bi bi-arrow-right" />
      </button>
    </div>
  </SectionCard>;
}

function FragmentGroup({ label, columns, children }: { label: string; columns: number; children: React.ReactNode }) {
  return <>{/* tbody cannot contain a div; rows remain keyboard- and screen-reader-friendly. */}
    <tr className="wm-matrix-group"><th colSpan={columns} scope="rowgroup">{label}</th></tr>{children}
  </>;
}

/* S5: launch point for the individual delegation wizard. */
function DelegationDesk() {
  const { role } = useRole();
  const nav = useTeamNav();
  if (role !== "super") return null;
  return <section className="wm-delegation wm-reveal" id="wm-permission-grants">
    <div className="wm-delegation-icon"><i className="bi bi-person-lock" /></div>
    <div className="wm-delegation-copy">
      <span className="wm-delegation-eyebrow">INDIVIDUAL DELEGATION</span>
      <h2>Give the right person the right reach.</h2>
      <p>Choose a role, narrow its operating scope, then fine-tune permissions. Every grant is co-signed and audited.</p>
    </div>
    <button className="btn wm-btn-accent" onClick={() => nav.open({ dialog: "grant" })}>
      <i className="bi bi-shield-plus me-1" /> Grant a permission
    </button>
  </section>;
}

/* S6: always-enforced rules, not toggleable safety decorations. */
function FourEyesSection() {
  const { db } = useData();
  const { role } = useRole();
  const nav = useTeamNav();
  if (role !== "super") return null;
  return <SectionCard id="wm-four-eyes" title="Four-eyes rules" icon="bi-shield-lock"
    sub="Critical changes are not executable with one signature. These safeguards cannot be switched off."
    actions={<span className="wm-badge wm-badge--green"><i className="bi bi-check-circle-fill" /> {db.guardrails.length} enforced</span>}
    bodyClass="p-0"
  >
    <div className="wm-guardrail-list">{db.guardrails.map((rule) => <button key={rule.id} className="wm-guardrail-row" onClick={() => nav.open({ rule: rule.id })}>
      <span className={`wm-team-symbol wm-team-symbol--${rule.severity === "critical" ? "red" : "navy"}`}><i className={`bi ${rule.icon}`} /></span>
      <span className="wm-guardrail-main"><strong>{rule.action}</strong><small>{rule.thresholdKes ? `Above ${kes(rule.thresholdKes)}` : rule.scope}</small></span>
      <span className="wm-guardrail-signers"><i className="bi bi-people me-1" /> {rule.signer}</span>
      <i className="bi bi-chevron-right wm-muted-text" />
    </button>)}</div>
    <div className="wm-card-foot wm-guardrail-foot"><i className="bi bi-info-circle me-1" /> 2FA on every money-touching config. Co-sign on channel, cap, write-off, large disbursement and RBAC changes.</div>
  </SectionCard>;
}

/* S7: access requests are actionable and all 10 records remain inspectable. */
function AccessQueue() {
  const { db } = useData();
  const { role } = useRole();
  const [view, setView] = useState<"pending" | "history">("pending");
  const visible = db.accessRequests.filter((r) => role === "super" || db.teamMembers.find((m) => m.id === r.memberId)?.role === role);
  const list = visible.filter((r) => view === "pending" ? r.status === "pending" : r.status !== "pending");
  return <SectionCard id="wm-access-requests" title="Access requests" icon="bi-inbox"
    sub="Elevated scope must have a named reason, a decision and a second set of eyes."
    actions={<div className="wm-team-tabs" role="tablist" aria-label="Access request status">
      <button role="tab" aria-selected={view === "pending"} className={view === "pending" ? "is-active" : ""} onClick={() => setView("pending")}>Pending <span>{visible.filter((r) => r.status === "pending").length}</span></button>
      <button role="tab" aria-selected={view === "history"} className={view === "history" ? "is-active" : ""} onClick={() => setView("history")}>History <span>{visible.filter((r) => r.status !== "pending").length}</span></button>
    </div>}
    bodyClass="p-0"
  >
    {list.length ? <div className="wm-request-list">{list.map((request) => <RequestRow key={request.id} request={request} />)}</div>
      : <Empty icon="bi-check2-circle" title={view === "pending" ? "No pending requests" : "No reviewed requests"}
          sub={view === "pending" ? "All requests in this scope have been reviewed." : "Decisions appear here with their full audit reason."} />}
    <div className="wm-card-foot wm-request-foot">{visible.length} requests recorded · {view === "pending" ? "oldest reviewed first" : "decisions retained for 7 years"}</div>
  </SectionCard>;
}

function RequestRow({ request }: { request: AccessRequest }) {
  const { db } = useData();
  const { role } = useRole();
  const nav = useTeamNav();
  const member = db.teamMembers.find((m) => m.id === request.memberId);
  const permission = PERMISSIONS.find((p) => p.key === request.permission)!;
  const badge = request.status === "pending" ? { label: "Pending", cls: "wm-badge--gold" }
    : request.status === "approved" ? { label: "Approved", cls: "wm-badge--green" } : { label: "Declined", cls: "wm-badge--red" };
  return <div className="wm-request-row">
    <button className="wm-request-main" onClick={() => nav.open({ request: request.id })}>
      <Avatar name={member?.name ?? "Team admin"} size="sm" />
      <span className="wm-request-copy"><strong>{member?.name ?? request.memberId}</strong>
        <small><b>{permission.label}</b> · {request.scope}</small>
        <small>{relativeTime(request.submittedAt)} · {request.id}</small>
      </span>
      <StatusBadge meta={badge} />
    </button>
    {role === "super" && request.status === "pending" && <div className="wm-request-controls">
      <button className="wm-team-text-action" onClick={() => nav.open({ confirm: `approve-request:${request.id}` })}>Review <i className="bi bi-arrow-right" /></button>
    </div>}
  </div>;
}

/* S8: the immutable, real-data audit of grants, denials and safeguards. */
function TeamAuditSection() {
  const { db } = useData();
  const { role } = useRole();
  const nav = useTeamNav();
  const [all, setAll] = useState(false);
  if (role !== "super") return null;
  const entries = db.audit.filter((a) => /^(access\.|rbac\.|team\.|guardrail\.)/.test(a.action))
    .sort((a, b) => b.at.localeCompare(a.at));
  const items = all ? entries : entries.slice(0, 7);
  return <SectionCard id="wm-team-audit" title="Permission audit" icon="bi-journal-check"
    sub="Immutable actor, action, entity, before / after, reason, EAT timestamp and IP / UA stub."
    actions={<button className="btn wm-btn-ghost btn-sm" onClick={() => nav.open({ dialog: "export" })}>
      <i className="bi bi-download me-1" /> HMAC export <span className="wm-sim ms-1">SIMULATED</span>
    </button>}
    bodyClass="p-0"
  >
    <div className="wm-team-audit-list">{items.map((item) => <AuditRow key={item.id} entry={item} />)}</div>
    <div className="wm-card-foot wm-team-audit-foot">
      <span>{entries.length} access events · retain 7 years (Kenya DPA 2019)</span>
      <button className="wm-team-text-action" onClick={() => setAll((v) => !v)}>{all ? "Show recent only" : "Show entire trail"} <i className={`bi bi-chevron-${all ? "up" : "down"}`} /></button>
    </div>
  </SectionCard>;
}

function AuditRow({ entry }: { entry: AuditEntry }) {
  const nav = useTeamNav();
  const isRisk = /declined|suspended|removed/.test(entry.action);
  return <button className="wm-team-audit-row" onClick={() => nav.open({ dialog: "audit", subject: entry.id })}>
    <span className={`wm-team-audit-icon ${isRisk ? "is-risk" : ""}`}><i className={`bi ${isRisk ? "bi-shield-exclamation" : "bi-shield-check"}`} /></span>
    <span className="wm-team-audit-copy"><span><strong>{entry.action}</strong> <em>{entry.entity}</em></span>
      <small>{entry.before && entry.after ? `${entry.before}  →  ${entry.after}` : entry.after ?? "Access event logged"}</small>
      <small>{entry.actor} · {entry.role} · {fmtDateTime(entry.at)} EAT</small>
    </span>
    <i className="bi bi-arrow-up-right wm-muted-text" />
  </button>;
}
