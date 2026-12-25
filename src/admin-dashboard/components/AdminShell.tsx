/**
 * WORKMO · AdminShell — navy command sidebar + sticky topbar.
 * Same shell pattern as Jobs/Finance dashboards; for AD-10 the active item is
 * Recruiters and the role chip carries the RBAC role-switcher mock.
 */
import { useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { Link, useLocation, useNavigate } from "@/admin-dashboard/router";
import { ACCOUNTS, SOS_INCIDENTS } from "@/admin-dashboard/data/mock";
import { TEAMS } from "@/admin-dashboard/data/teams";
import { relativeTime } from "@/admin-dashboard/lib/format";
import { useData, useRole } from "@/admin-dashboard/state/store";
import { SidebarControls, useSidebarState, useSidebarDesktop, sidebarMainStyle } from "@/components/sidebar/sidebar-kit";
import { MasterDrawer, useMasterPromptCount, type AdminStats } from "@/components/header/master-drawer";
import { Avatar, useToast } from "./ui";

export const EXTERNAL_DASHBOARDS = {
  finance: "https://01a261a0-bd2d-7971-8069-8d51031a5690.arena.site/finance",
  jobs: "https://01a27573-ac50-717f-8792-6c9857806693.arena.site/",
};

interface NavItem {
  to?: string;
  icon: string;
  label: string;
  count?: string;
  hot?: boolean;
  sos?: boolean;
}
interface NavGroup { label: string; items: NavItem[] }

const NAV: NavGroup[] = [
  { label: "Command", items: [{ to: "/admin", icon: "bi-speedometer2", label: "Command" }] },
  {
    label: "Operations",
    items: [
      { to: "/admin/clients", icon: "bi-people", label: "Clients" },
      { to: "/admin/jobs", icon: "bi-briefcase", label: "Jobs" },
      { to: "/admin/applications", icon: "bi-file-earmark-text", label: "Applications", count: "24" },
      { to: "/admin/contracts", icon: "bi-file-earmark-lock", label: "Contracts" },
    ],
  },
  {
    label: "Money",
    items: [
      { to: "/admin/finance", icon: "bi-cash-stack", label: "Finance" },
      { to: "/admin/loans", icon: "bi-bank2", label: "Loans" },
      { to: "/admin/treasury", icon: "bi-safe2", label: "Treasury" },
    ],
  },
  {
    label: "Response",
    items: [{ to: "/admin/sos", icon: "bi-exclamation-octagon", label: "SOS", count: "2", hot: true, sos: true }],
  },
  {
    label: "Network",
    items: [
      { to: "/admin/recruiters", icon: "bi-person-badge", label: "Recruiters" },
      { to: "/admin/teams", icon: "bi-diagram-3", label: "Teams" },
    ],
  },
  {
    label: "Governance",
    items: [
      { to: "/admin/compliance", icon: "bi-shield-check", label: "Compliance" },
      { to: "/admin/comms", icon: "bi-megaphone", label: "Comms" },
      { to: "/admin/reports", icon: "bi-graph-up-arrow", label: "Reports" },
      { to: "/admin/settings", icon: "bi-gear", label: "Settings" },
    ],
  },
];

const HIDDEN_BY_ROLE: Record<string, string> = {
  recruitment: "recruiter removal, RBAC matrix & compliance",
  finance: "recruiter onboarding, status control & model changes",
  jobs: "recruitment, payout, commission & clawback",
  verification: "finance, recruitment and SOS",
  sos: "finance, jobs and compliance",
  compliance: "finance disbursement and recruitment",
};

export default function AdminShell({ children }: { children: ReactNode }) {
  const [navOpen, setNavOpen] = useState(false);
  const sb = useSidebarState();
  const sbDesktop = useSidebarDesktop();
  const [masterOpen, setMasterOpen] = useState(false);
  const promptsPending = useMasterPromptCount();
  const location = useLocation();
  const navigate = useNavigate();
  const { db, act } = useData();
  const { role, account, active, signIn } = useRole();
  const toast = useToast();

  const [lastPath, setLastPath] = useState(location.pathname);
  if (location.pathname !== lastPath) {
    setLastPath(location.pathname);
    setNavOpen(false);
  }

  const unread = db.notis.filter((n) => !n.read).length;
  const pendingAccess = db.accessRequests.filter((r) => r.status === "pending").length;
  const adminStats: AdminStats = {
    unread,
    pendingReq: pendingAccess,
    recruiters: db.recruiters.length,
    recruits: db.recruits.length,
    commissionsKes: db.commissions.reduce((s, c) => s + c.amountKes, 0),
    payoutsPending: db.payouts.length,
  };
  const roleTeam = role === "super" ? "All teams" : role === "verification" ? "Verification Team"
    : role === "sos" ? "SOS Ops" : `${role[0]!.toUpperCase()}${role.slice(1)} Team`;

  const openTarget = (target: string) => {
    const [kind, id] = target.split(":");
    if (kind === "wizard") void navigate({ to: "/admin/recruiters", search: { wizard: id } });
    else if (kind === "payout") void navigate({ to: "/admin/recruiters", search: { payout: id } });
    else if (kind === "recruiter") void navigate({ to: "/admin/recruiters", search: { recruiter: id } });
    else if (kind === "commission") void navigate({ to: "/admin/recruiters", search: { commission: id } });
  };

  const search = useMemo(() => <TopbarSearch />, []);

  return (
    <div className={`wm-shell-admin${sb.collapsed ? " wm-shell--sb-collapsed" : ""}`}>
      {/* Sidebar (fixed xl+, offcanvas < xl) */}
      <aside
        className={`wm-sidebar ${navOpen ? "is-open" : ""}${sb.collapsed ? " is-collapsed" : ""}`}
        data-sb-theme={sb.theme}
        aria-label="Admin navigation"
      >
        <div className="wm-sidebar-head">
          <div className="wm-logo-mark"><span>W</span></div>
          <div className="wm-logo-text">WORKMO</div>
          <button
            className="btn-close btn-close-white ms-auto d-xl-none"
            aria-label="Close navigation"
            onClick={() => setNavOpen(false)}
          />
        </div>
        <nav className="wm-sidebar-nav wm-scroll">
          {NAV.map((g) => (
            <div key={g.label}>
              <div className="wm-sidebar-label">{g.label}</div>
              {g.items.map((it) => {
                const active =
                  it.to === "/admin"
                    ? location.pathname === "/admin"
                    : location.pathname.startsWith(it.to!);
                return (
                  <Link
                    key={it.label}
                    to={it.to!}
                    className={`wm-nav-item ${active ? "is-active" : ""} ${it.sos ? "is-sos" : ""}`}
                    title={sb.collapsed ? it.label : undefined}
                  >
                    <i className={`bi ${it.icon}`} />
                    <span className="wm-sb-text">{it.label}</span>
                    {(it.count || (it.to === "/admin/teams" && pendingAccess > 0)) && (
                      <span className={`wm-nav-count ${it.hot ? "is-hot" : ""}`}>
                        {it.hot && <span className="wm-dot wm-dot--red wm-pulse me-1" style={{ width: 6, height: 6 }} />}
                        {it.to === "/admin/teams" ? pendingAccess : it.count}
                      </span>
                    )}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>
        <SidebarControls
          theme={sb.theme}
          collapsed={sb.collapsed}
          onTheme={sb.setTheme}
          onToggle={sb.toggleCollapsed}
        />
        <div className="wm-sidebar-foot">
          <div className="wm-sys-card">
            <div className="wm-sys-row"><span className="wm-dot wm-dot--green" /> Ledger synced · double-entry OK</div>
            <div className="wm-sys-row"><span className="wm-dot wm-dot--gold wm-pulse-gold" /> M-Pesa Daraja · SIMULATED</div>
            <div className="wm-sys-row"><span className="wm-dot wm-dot--blue" /> Audit trail · immutable · HMAC</div>
          </div>
          <div className="mt-2 px-1" style={{ fontSize: "0.75rem", color: "var(--sidebar-text)" }}>
            WORKMO Admin v1.0 · {location.pathname === "/admin/settings" ? "AD-15" : location.pathname === "/admin/reports" ? "AD-14" : location.pathname === "/admin/comms" ? "AD-13" : location.pathname === "/admin/compliance" ? "AD-12" : location.pathname === "/admin/teams" ? "AD-11" : "AD-10"} · EAT (UTC+3)
          </div>
        </div>
      </aside>
      {navOpen && <div className="wm-scrim" onClick={() => setNavOpen(false)} />}

      <div className="wm-shell-main" style={sidebarMainStyle(sb.collapsed, sbDesktop)}>
        {/* Topbar */}
        <header className="wm-topbar">
          <button
            className="wm-icon-btn d-xl-none"
            aria-label="Open navigation"
            onClick={() => setNavOpen(true)}
          >
            <i className="bi bi-list" />
          </button>

          <Link to="/admin" className="wm-logo me-1">
            <div className="wm-logo-mark"><span>W</span></div>
            <span className="wm-logo-text d-none d-sm-inline">WORKMO</span>
            <span className="wm-logo-tag d-none d-sm-inline">ADMIN</span>
          </Link>

          {/* Dashboard switcher */}
          <div className="dropdown">
            <button className="wm-switcher" data-bs-toggle="dropdown" aria-expanded="false" aria-label="Admin dashboard switcher">
              <i className="bi bi-grid-2x2-fill" />
              <span className="d-none d-md-inline">Admin</span>
              <i className="bi bi-chevron-down" style={{ fontSize: "0.62rem", opacity: 0.6 }} />
            </button>
            <ul className="dropdown-menu">
              <li><div className="wm-dd-head">Dashboards · one member, four lenses</div></li>
              <li><Link className="dropdown-item is-active" to="/admin"><i className="bi bi-shield-lock" /> Admin (this build)</Link></li>
              <li>
                <a className="dropdown-item" href={EXTERNAL_DASHBOARDS.finance} target="_blank" rel="noreferrer">
                  <i className="bi bi-cash-stack" /> Finance <i className="bi bi-box-arrow-up-right ms-auto" style={{ fontSize: "0.7rem" }} />
                </a>
              </li>
              <li>
                <a className="dropdown-item" href={EXTERNAL_DASHBOARDS.jobs} target="_blank" rel="noreferrer">
                  <i className="bi bi-briefcase" /> Jobs &amp; Services <i className="bi bi-box-arrow-up-right ms-auto" style={{ fontSize: "0.7rem" }} />
                </a>
              </li>
              <li><Link className="dropdown-item" to="/recruiter"><i className="bi bi-person-badge" /> Recruiter (ground)</Link></li>
            </ul>
          </div>

          <div className="d-none d-lg-block ms-1 flex-grow-1" style={{ maxWidth: 340 }}>{active ? search : null}</div>
          <div className="ms-auto" />

          {/* Role chip — RBAC role-switcher mock */}
          <div className="dropdown">
            <button className="wm-rolechip" data-bs-toggle="dropdown" aria-expanded="false" aria-label={`Switch role: ${account.label}`}>
              <i className="bi bi-shield-fill-check" />
              <span className="d-none d-sm-inline">{account.role === "super" ? "Super Admin" : ACCOUNTS.find((a) => a.role === account.role)?.label}</span>
              <span className="d-none d-lg-inline opacity-50">·</span>
              <span className="d-none d-lg-inline" style={{ color: "var(--sidebar-text)", fontWeight: 500 }}>{roleTeam}</span>
              <i className="bi bi-caret-down-fill" />
            </button>
            <ul className="dropdown-menu dropdown-menu-end wm-role-menu" style={{ width: 330, maxHeight: "78vh", overflowY: "auto" }}>
              <li><div className="wm-dd-head">Switch role · pre-filled credentials (RBAC demo)</div></li>
              {ACCOUNTS.map((a) => (
                <li key={a.role}>
                  <button
                    className={`dropdown-item flex-column align-items-start gap-1 ${a.role === account.role ? "is-active" : ""}`}
                    onClick={() => {
                      signIn(a);
                      toast.push({
                        tone: a.role === "super" ? "success" : "info",
                        title: `Signed in as ${a.label}`,
                        msg: a.role === "jobs"
                          ? "Other teams, money and SOS controls are hidden, not disabled."
                          : "RBAC scope applied across the command center.",
                      });
                    }}
                  >
                    <span className="d-flex align-items-center gap-2 w-100">
                      <Avatar name={a.name} size="sm" tone={a.role === "super" ? "navy" : a.role === "finance" ? "green" : a.role === "jobs" ? "blue" : "gold"} />
                      <span className="fw-semibold">{a.label}</span>
                      <span className="ms-auto" style={{ fontSize: "0.7rem", color: "var(--text-3)" }}>{a.name}</span>
                      {a.role === account.role && <i className="bi bi-check-lg text-success" />}
                    </span>
                    <span className="wm-cred ps-4">{a.email} · {a.password}</span>
                  </button>
                </li>
              ))}
              <li><hr className="dropdown-divider" /></li>
              <li>
                <div className="px-3 pb-1" style={{ fontSize: "0.72rem", color: "var(--text-3)" }}>
                  2FA demo code for money actions: <strong style={{ fontFamily: "var(--font-mono)" }}>493021</strong>
                </div>
              </li>
            </ul>
          </div>

          {/* Notifications */}
          <div className="dropdown">
            <button className="wm-icon-btn" data-bs-toggle="dropdown" aria-expanded="false" aria-label={`Notifications, ${unread} unread`}>
              <i className="bi bi-bell" />
              {unread > 0 && <span className="wm-bell-count">{unread}</span>}
            </button>
            <ul className="dropdown-menu dropdown-menu-end" style={{ width: 350 }}>
              <li>
                <div className="d-flex align-items-center px-2 pt-1">
                  <div className="wm-dd-head">Notifications</div>
                  <button
                    className="btn btn-sm ms-auto wm-toast-action"
                    onClick={() => {
                      act.markNotisRead();
                      toast.push({ tone: "info", title: "All notifications marked read" });
                    }}
                  >
                    Mark all read
                  </button>
                </div>
              </li>
              {db.notis.map((n) => (
                <li key={n.id}>
                  <button
                    className="dropdown-item align-items-start"
                    style={{ whiteSpace: "normal" }}
                    onClick={() => openTarget(n.target)}
                  >
                    <i className={`bi ${n.icon} mt-1 ${n.tone === "red" ? "text-danger" : n.tone === "gold" ? "" : n.tone === "green" ? "text-success" : "text-primary"}`}
                      style={n.tone === "gold" ? { color: "var(--brand-accent-dark)" } : undefined}
                    />
                    <span className="d-block">
                      <span className={`d-block ${n.read ? "" : "fw-semibold"}`} style={{ fontSize: "0.8rem" }}>{n.text}</span>
                      <span className="wm-section-sub">{relativeTime(n.at)}{!n.read && <span className="wm-dot wm-dot--blue ms-2" style={{ width: 6, height: 6 }} />}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* SOS ops */}
          <div className="dropdown">
            <button className="wm-sos-btn wm-pulse" data-bs-toggle="dropdown" aria-expanded="false" title="SOS operations · 2 active incidents">
              <i className="bi bi-exclamation-octagon-fill" />
              SOS
              <span className="wm-badge wm-badge--sos" style={{ background: "rgba(225,29,72,0.14)" }}>2</span>
            </button>
            <ul className="dropdown-menu dropdown-menu-end" style={{ width: 340 }}>
              <li><div className="wm-dd-head">Active SOS incidents · ops command</div></li>
              {SOS_INCIDENTS.map((s) => (
                <li key={s.id}>
                  <Link className="dropdown-item flex-column align-items-start gap-1" to="/admin/sos" style={{ whiteSpace: "normal" }}>
                    <span className="d-flex align-items-center gap-2 w-100">
                      <span className={`wm-badge ${s.severity === "critical" ? "wm-badge--red" : "wm-badge--gold"}`}>
                        {s.severity.toUpperCase()}
                      </span>
                      <span className="fw-semibold" style={{ fontSize: "0.8rem" }}>{s.country}</span>
                    </span>
                    <span className="d-block wm-section-sub">{s.summary}</span>
                    <span className="d-block" style={{ fontSize: "0.7rem", color: "var(--text-3)" }}>
                      {s.id} · Agent {s.agent} · ETA {s.eta}
                    </span>
                  </Link>
                </li>
              ))}
              <li><hr className="dropdown-divider" /></li>
              <li>
                <Link className="dropdown-item fw-semibold" to="/admin/sos">
                  <i className="bi bi-arrow-right-circle" /> Open SOS Command (AD-9)
                </Link>
              </li>
            </ul>
          </div>

          {/* Quick-efficiency extras: approvals · treasury · reports */}
          <Link to="/admin/applications" className="wm-icon-btn" aria-label="Applications approval queue" title="Approvals queue">
            <i className="bi bi-check2-square" />
            <span className="wm-bell-count">24</span>
          </Link>
          <Link to="/admin/treasury" className="wm-icon-btn d-none d-md-inline-flex" aria-label="Treasury float" title="Treasury">
            <i className="bi bi-safe2" />
          </Link>
          <Link to="/admin/reports" className="wm-icon-btn d-none d-md-inline-flex" aria-label="Reports and audit export" title="Reports & audit">
            <i className="bi bi-graph-up-arrow" />
          </Link>

          {/* Super-master quick access */}
          <button
            type="button"
            className="wm-icon-btn wm-hdr-master"
            aria-label="Open super-master quick access"
            title="Quick access — approvals, sessions, RBAC, security, SOS, regions"
            onClick={() => setMasterOpen(true)}
          >
            <i className="bi bi-command" />
            {promptsPending > 0 ? <span className="wm-hdr-master__dot" aria-hidden="true" /> : null}
          </button>

          {/* Profile */}
          <div className="dropdown">
            <button className="btn p-0 border-0" data-bs-toggle="dropdown" aria-expanded="false" aria-label={`${account.name.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase()} profile for ${account.name}`}>
              <Avatar name={account.name} tone="navy" />
            </button>
            <ul className="dropdown-menu dropdown-menu-end" style={{ width: 280 }}>
              <li>
                <div className="px-3 py-2">
                  <div className="fw-semibold">{account.name}</div>
                  <div className="wm-section-sub">{account.email}</div>
                  <span className="wm-badge wm-badge--navy mt-2">{ACCOUNTS.find((a) => a.role === account.role)?.label}</span>
                </div>
              </li>
              <li><hr className="dropdown-divider" /></li>
              <li><Link className="dropdown-item" to="/admin/settings"><i className="bi bi-gear" /> Admin settings</Link></li>
              <li><Link className="dropdown-item" to="/admin/reports"><i className="bi-graph-up-arrow" /> Reports &amp; audit export</Link></li>
              <li><Link className="dropdown-item" to="/admin/teams"><i className="bi-diagram-3" /> Teams &amp; RBAC</Link></li>
              <li><hr className="dropdown-divider" /></li>
              <li>
                <button
                  className="dropdown-item is-danger"
                  onClick={() => toast.push({ tone: "warning", title: "Sign-out simulated", msg: "Session kept for the demo — you remain signed in as " + account.name })}
                >
                  <i className="bi bi-box-arrow-right" /> Sign out
                </button>
              </li>
            </ul>
          </div>
        </header>

        {/* RBAC banner — hidden-not-disabled demonstration */}
        {role !== "super" && (
          <div
            className="d-flex align-items-center gap-2 px-3 py-2 flex-wrap"
            style={{
              background: "rgba(255,176,32,0.14)",
              borderBottom: "1px solid rgba(255,176,32,0.4)",
              fontSize: "0.8rem",
              fontWeight: 500,
            }}
          >
            <i className="bi bi-shield-lock-fill" style={{ color: "var(--brand-accent-dark)" }} />
            <span>
              Viewing as <strong>{ACCOUNTS.find((a) => a.role === role)?.label}</strong> — {location.pathname === "/admin/settings" ? "vault credentials, automation, caps, privacy and webhooks" : location.pathname === "/admin/teams" ? "other teams, matrix editing and elevated scope" : HIDDEN_BY_ROLE[role]} controls
              are removed from the UI (RBAC: hidden, never disabled).
            </span>
            <span className="ms-auto wm-section-sub">Switch role via the role chip →</span>
          </div>
        )}

        <main className="wm-content">
          {active ? children : <SuspendedAccess />}
        </main>
      </div>

      <MasterDrawer
        dashboard="admin"
        open={masterOpen}
        onClose={() => setMasterOpen(false)}
        adminStats={adminStats}
        onNavigate={(p) => {
          setMasterOpen(false);
          void navigate({ to: p });
        }}
      />
    </div>
  );
}

function SuspendedAccess() {
  const { signIn } = useRole();
  const toast = useToast();
  return <div className="wm-card wm-reveal mx-auto mt-5" style={{ maxWidth: 560 }}>
    <div className="wm-card-body p-4 p-md-5 text-center">
      <div className="wm-kpi-icon wm-kpi-icon--red mx-auto mb-3"><i className="bi bi-shield-x" /></div>
      <h1 className="h4 fw-bold">Administrator access suspended</h1>
      <p style={{ color: "var(--text-2)" }}>This account cannot open team records or compliance evidence while suspended. The access decision is recorded in the audit trail.</p>
      <button className="btn wm-btn-primary btn-sm" onClick={() => {
        signIn(ACCOUNTS[0]!);
        toast.push({ tone: "info", title: "Super Admin demo role restored" });
      }}>Switch to Super Admin demo</button>
    </div>
  </div>;
}

/* ---------------- Topbar search (recruiters + recruits) ---------------- */

function TopbarSearch() {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const { db } = useData();
  const { role } = useRole();
  const navigate = useNavigate();
  const boxRef = useRef<HTMLDivElement>(null);

  const hits = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (s.length < 2) return [];
    const out: { icon: string; title: string; sub: string; go: () => void }[] = [];
    for (const r of db.recruiters) {
      if (out.length >= 4) break;
      if (`${r.name} ${r.id} ${r.county} ${r.region}`.toLowerCase().includes(s)) {
        out.push({
          icon: "bi-person-badge",
          title: r.name,
          sub: `${r.id} · recruiter · ${r.county}`,
          go: () => void navigate({ to: "/admin/recruiters", search: { recruiter: r.id } }),
        });
      }
    }
    for (const l of db.recruits) {
      if (out.length >= 7) break;
      if (`${l.name} ${l.id} ${l.county}`.toLowerCase().includes(s)) {
        out.push({
          icon: "bi-person-plus",
          title: l.name,
          sub: `${l.id} · recruit · ${l.county}`,
          go: () => void navigate({ to: "/admin/recruiters", search: { recruit: l.id } }),
        });
      }
    }
    for (const m of db.teamMembers) {
      if (out.length >= 8) break;
      if (role !== "super" && m.role !== role) continue;
      if (`${m.name} ${m.id} ${m.email} ${m.scope}`.toLowerCase().includes(s)) {
        out.push({ icon: "bi-person-gear", title: m.name, sub: `${m.id} · team admin · ${m.scope}`,
          go: () => void navigate({ to: "/admin/teams", search: { member: m.id } }) });
      }
    }
    for (const t of TEAMS) {
      if (out.length >= 9) break;
      if (role !== "super" && t.id !== role) continue;
      if (`${t.name} ${t.lead}`.toLowerCase().includes(s)) {
        out.push({ icon: t.icon, title: `${t.name} team`, sub: `${t.lead} · ${t.scope}`,
          go: () => void navigate({ to: "/admin/teams", search: { team: t.id } }) });
      }
    }
    return out;
  }, [q, db, navigate, role]);

  return (
    <div ref={boxRef} className="wm-search">
      <i className="bi bi-search" />
      <input
        value={q}
        placeholder="Search people, teams, WM-IDs..."
        onFocus={() => setOpen(true)}
        onChange={(e) => { setQ(e.target.value); setOpen(true); }}
        onKeyDown={(e) => {
          if (e.key === "Enter" && hits[0]) { hits[0].go(); setOpen(false); setQ(""); }
          if (e.key === "Escape") setOpen(false);
        }}
        onBlur={() => window.setTimeout(() => setOpen(false), 140)}
      />
      {open && q.trim().length >= 2 && (
        <div className="wm-search-panel">
          {hits.length === 0 && (
            <div className="px-3 py-2 wm-section-sub">No matches for “{q.trim()}” across recruiters &amp; recruits.</div>
          )}
          {hits.map((h, i) => (
            <button
              key={`${h.title}-${i}`}
              className="wm-search-item"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => { h.go(); setOpen(false); setQ(""); }}
            >
              <i className={`bi ${h.icon}`} />
              <span>
                <span className="d-block fw-semibold">{h.title}</span>
                <span className="wm-section-sub d-block">{h.sub}</span>
              </span>
              <i className="bi bi-arrow-up-right ms-auto" style={{ fontSize: "0.75rem" }} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
