// src/components/shell/RecruiterShell.tsx — Navy sidebar (9 items) + Sticky Topbar
import React, { useEffect, useState } from "react";
import { memberInitials, relativeTime } from "../../data/format";
import { useToast } from "../../hooks/useToast";
import { applyAppearanceToDom, loadAppearance, saveAppearance } from "../../services/settingsStore";
import { recruiterService } from "../../services/recruiterService";
import { SidebarControls, useSidebarState, useSidebarDesktop, sidebarMainStyle } from "@/components/sidebar/sidebar-kit";
import { MasterDrawer, useMasterPromptCount } from "@/components/header/master-drawer";
import type { AppearancePrefs, OnboardingDraft, RecruiterRoute } from "../../types/workmo";

export interface NavItem {
  code: string;
  route: RecruiterRoute;
  label: string;
  icon: string;
  badge?: string;
  badgeTone?: "gold" | "blue" | "green" | "stub";
}

export const RECRUITER_NAV: NavItem[] = [
  { code: "R-1", route: "/recruiter/onboard", label: "Onboarding", icon: "bi-person-vcard-fill", badge: "ACTIVE", badgeTone: "gold" },
  { code: "R-2", route: "/recruiter", label: "Command Center", icon: "bi-grid-1x2-fill", badge: "LIVE", badgeTone: "green" },
  { code: "R-3", route: "/recruiter/recruits", label: "Users Recruited", icon: "bi-people-fill", badge: "LIVE", badgeTone: "green" },
  { code: "R-4", route: "/recruiter/wallet", label: "Payment Wallet", icon: "bi-wallet2", badge: "LIVE", badgeTone: "green" },
  { code: "R-5", route: "/recruiter/referrals", label: "Referrals", icon: "bi-share-fill", badge: "LIVE", badgeTone: "green" },
  { code: "R-6", route: "/recruiter/logs", label: "Records & Logs", icon: "bi-journal-text", badge: "LIVE", badgeTone: "green" },
  { code: "R-7", route: "/recruiter/communications", label: "Communications", icon: "bi-chat-dots-fill", badge: "LIVE", badgeTone: "green" },
  { code: "R-8", route: "/recruiter/support", label: "Support", icon: "bi-life-preserver", badge: "LIVE", badgeTone: "green" },
  { code: "R-9", route: "/recruiter/settings", label: "Account & Settings", icon: "bi-sliders", badge: "LIVE", badgeTone: "green" },
];

/* Sidebar groups — related pages under one mini header (hover for context). */
const RECRUITER_NAV_GROUPS: { label: string; desc: string; routes: RecruiterRoute[] }[] = [
  { label: "Get started", desc: "Finish your recruiter profile to unlock your referral code", routes: ["/recruiter/onboard"] },
  { label: "Overview", desc: "Daily targets, alerts and pipeline health", routes: ["/recruiter"] },
  { label: "Your recruits", desc: "Chase documents, nudge leads and track activations", routes: ["/recruiter/recruits", "/recruiter/referrals"] },
  { label: "Money", desc: "Commissions, payouts, ledger and tax stubs", routes: ["/recruiter/wallet"] },
  { label: "Records", desc: "Every recruiter action, timestamped and exportable", routes: ["/recruiter/logs"] },
  { label: "Connect & account", desc: "Threads with leads and WORKMO, help and preferences", routes: ["/recruiter/communications", "/recruiter/support", "/recruiter/settings"] },
];

export function RecruiterShell({
  activeRoute,
  onNavigate,
  onOpenSos,
  onOpenDraftHistory,
  draft,
  completenessPct,
  children,
}: {
  activeRoute: RecruiterRoute;
  onNavigate: (route: RecruiterRoute) => void;
  onOpenSos: () => void;
  onOpenDraftHistory: () => void;
  draft: OnboardingDraft;
  completenessPct: number;
  children: React.ReactNode;
}) {
  const { pushToast } = useToast();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark">(() => loadAppearance().theme);
  const sb = useSidebarState();
  const sbDesktop = useSidebarDesktop();
  const [unreadComms, setUnreadComms] = useState(0);
  const [masterOpen, setMasterOpen] = useState(false);
  const promptsPending = useMasterPromptCount();

  const activeNav = RECRUITER_NAV.find((n) => n.route === activeRoute) ?? RECRUITER_NAV[0];

  useEffect(() => {
    let alive = true;
    recruiterService
      .listThreads()
      .then((threads) => {
        if (alive) {
          setUnreadComms(threads.reduce((s, t) => (t.archived ? s : s + t.unread), 0));
        }
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [activeRoute]);

  useEffect(() => {
    applyAppearanceToDom(loadAppearance());
    const onAppearance = (ev: Event) => {
      const detail = (ev as CustomEvent<AppearancePrefs>).detail;
      if (detail?.theme) setTheme(detail.theme);
    };
    window.addEventListener("wm-appearance-change", onAppearance);
    return () => window.removeEventListener("wm-appearance-change", onAppearance);
  }, []);

  useEffect(() => {
    document.title = `WORKMO · ${activeNav.label} (${activeNav.code})`;
  }, [activeNav.code, activeNav.label]);

  const toggleTheme = () => {
    const current = loadAppearance();
    const nextTheme: "light" | "dark" = theme === "light" ? "dark" : "light";
    saveAppearance({ ...current, theme: nextTheme });
    setTheme(nextTheme);
    pushToast("info", `Switched to ${nextTheme} appearance`, "WORKMO tokens applied across the shell.");
  };

  const renderSidebarContent = (isMobile: boolean) => (
    <>
      <div className="wm-brand-wrap">
        <div className="d-flex align-items-center gap-2 min-w-0">
          <div className="wm-brand-mark" aria-hidden="true">
            <svg width="20" height="20" viewBox="0 0 36 36" fill="none">
              <path d="M6 10l4.5 16h3.2l2.3-9.5 2.3 9.5h3.2L26 10h-3.4l-2.1 10-2.5-10h-4l-2.5 10-2.1-10H6z" fill="#FFB020" />
              <circle cx="29" cy="8" r="3.2" fill="#38BDF8" />
            </svg>
          </div>
          <div className="min-w-0">
            <div className="wm-brand-name">WORKMO</div>
            <div className="wm-brand-sub">Recruiter Portal</div>
          </div>
        </div>
        {isMobile && (
          <button
            type="button"
            className="btn-close btn-close-white btn-sm"
            aria-label="Close navigation menu"
            onClick={() => setMobileNavOpen(false)}
          />
        )}
      </div>

      <div className="wm-sidebar-section-label">Ground Team</div>

      {RECRUITER_NAV_GROUPS.map((group) => (
        <div className="wm-nav-group" key={group.label}>
          <span className="wm-nav-grouplabel" title={group.desc} tabIndex={0}>
            {group.label}
          </span>
          <ul className="wm-nav-list" role="navigation" aria-label={`Recruiter navigation — ${group.label}`}>
            {RECRUITER_NAV.filter((item) => group.routes.includes(item.route)).map((item) => {
              const isActive = item.route === activeRoute;
              return (
                <li key={item.route}>
                  <button
                    type="button"
                    className={`wm-nav-btn ${isActive ? "is-active" : ""}`}
                    onClick={() => {
                      onNavigate(item.route);
                      if (isMobile) setMobileNavOpen(false);
                    }}
                    aria-current={isActive ? "page" : undefined}
                    title={sb.collapsed ? item.label : undefined}
                  >
                    <i className={`bi ${item.icon}`} aria-hidden="true" />
                    <span className="text-truncate">{item.label}</span>
                    {item.route === "/recruiter/communications" && unreadComms > 0 && (
                      <span className="wm-sb-count">{unreadComms > 99 ? "99+" : unreadComms}</span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ))}

      <SidebarControls
        theme={sb.theme}
        collapsed={sb.collapsed}
        onTheme={sb.setTheme}
        onToggle={sb.toggleCollapsed}
      />

      <div className="wm-sidebar-footer">
        <div className="wm-sidebar-recruiter-card">
          <div className="d-flex align-items-center gap-2 mb-2">
            <div
              className="rounded-circle d-inline-flex align-items-center justify-content-center fw-bold flex-shrink-0"
              style={{
                width: 34,
                height: 34,
                background: "rgba(255,176,32,0.18)",
                color: "var(--brand-accent)",
                fontSize: "0.78rem",
              }}
            >
              {memberInitials(draft.fullName || "New Recruiter")}
            </div>
            <div className="min-w-0">
              <div className="fw-semibold text-white small text-truncate">
                {draft.fullName || "Prospective Recruiter"}
              </div>
              <div className="text-white-50 wm-tabular" style={{ fontSize: "0.68rem" }}>
                {draft.recruiterId ? draft.recruiterId : "Onboarding · Draft Mode"}
              </div>
            </div>
          </div>
          <div className="progress" style={{ height: 5, background: "rgba(255,255,255,0.12)" }}>
            <div
              className="progress-bar"
              role="progressbar"
              style={{
                width: `${draft.submittedAt ? 100 : completenessPct}%`,
                background: draft.submittedAt ? "var(--brand-secondary)" : "var(--brand-accent)",
              }}
              aria-valuenow={draft.submittedAt ? 100 : completenessPct}
              aria-valuemin={0}
              aria-valuemax={100}
            />
          </div>
          <div className="d-flex justify-content-between align-items-center mt-2" style={{ fontSize: "0.68rem" }}>
            <span className="text-white-50">
              {draft.submittedAt ? "Account Verified (Sim)" : `Profile ${completenessPct}% ready`}
            </span>
            <button
              type="button"
              className="btn btn-link p-0 text-decoration-none fw-semibold"
              style={{ color: "var(--brand-accent)", fontSize: "0.68rem" }}
              onClick={onOpenDraftHistory}
            >
              Snapshots
            </button>
          </div>
        </div>
      </div>
    </>
  );

  return (
    <div className={`wm-shell${sb.collapsed ? " wm-shell--sb-collapsed" : ""}`}>
      {/* Desktop fixed navy sidebar */}
      <aside
        className={`wm-sidebar d-none d-xl-flex${sb.collapsed ? " is-collapsed" : ""}`}
        data-sb-theme={sb.theme}
        aria-label="Sidebar"
      >
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile offcanvas navy sidebar */}
      {mobileNavOpen && (
        <div
          className="wm-sidebar-mobile-backdrop d-xl-none"
          onClick={() => setMobileNavOpen(false)}
        />
      )}
      <aside
        className={`wm-sidebar wm-sidebar--mobile d-xl-none ${mobileNavOpen ? "is-open" : ""}${
          sb.collapsed ? " is-collapsed" : ""
        }`}
        data-sb-theme={sb.theme}
      >
        {renderSidebarContent(true)}
      </aside>

      {/* Main content — inline margin so the body always follows the rail */}
      <div className="wm-main" style={sidebarMainStyle(sb.collapsed, sbDesktop)}>
        <header className="wm-topbar">
          <div className="wm-topbar-left">
            <button
              type="button"
              className="wm-topbar-icon-btn d-xl-none"
              aria-label="Open navigation menu"
              onClick={() => setMobileNavOpen(true)}
            >
              <i className="bi bi-list fs-5" />
            </button>

            <div className="min-w-0">
              <div className="d-flex align-items-center gap-2">
                <span className="fw-bold text-truncate" style={{ fontFamily: "var(--font-display)", fontSize: "0.98rem" }}>
                  {activeNav.label}
                </span>
              </div>
              <div className="text-secondary d-none d-md-flex align-items-center gap-2" style={{ fontSize: "0.73rem" }}>
                <span>{activeNav.route}</span>
                <span>·</span>
                <span className="d-inline-flex align-items-center gap-1">
                  <i className="bi bi-cloud-check text-success" />
                  Draft autosaved {relativeTime(draft.lastSavedAt)}
                </span>
              </div>
            </div>
          </div>

          <div className="wm-topbar-right">
            {/* Dashboard Switcher */}
            <div className="position-relative d-none d-sm-block">
              <button
                type="button"
                className="wm-btn wm-btn-ghost wm-btn-sm"
                onClick={() => {
                  setSwitcherOpen((v) => !v);
                  setNotifOpen(false);
                }}
              >
                <i className="bi bi-grid-3x3-gap-fill text-primary" />
                <span className="d-none d-md-inline">Recruiter</span>
                <i className="bi bi-chevron-down small" />
              </button>
              {switcherOpen && (
                <>
                  <div className="position-fixed top-0 start-0 w-100 h-100" style={{ zIndex: 1039 }} onClick={() => setSwitcherOpen(false)} />
                  <div className="wm-dropdown-panel">
                    <div className="px-2 py-1 text-secondary fw-bold text-uppercase" style={{ fontSize: "0.66rem", letterSpacing: "0.06em" }}>
                      Switch WORKMO Dashboard
                    </div>
                    {[
                      { id: "recruiter", label: "Recruiter Portal", note: "Current · R-1 → R-9", icon: "bi-people-fill", active: true },
                      { id: "jobs", label: "Jobs & Services (J-1)", note: "Worker placement portal", icon: "bi-briefcase-fill", active: false },
                      { id: "finance", label: "Financial (F-1)", note: "Wallet, loans & virtual acct", icon: "bi-bank2", active: false },
                      { id: "admin", label: "Super Admin (AD-1)", note: "Verification & RBAC", icon: "bi-shield-lock-fill", active: false },
                    ].map((d) => (
                      <button
                        key={d.id}
                        type="button"
                        className="wm-dropdown-item"
                        onClick={() => {
                          setSwitcherOpen(false);
                          if (d.active) {
                            onNavigate("/recruiter");
                          } else {
                            pushToast(
                              "info",
                              `${d.label} is outside the recruiter build scope`,
                              "Jobs, Finance and Admin dashboards are separate builds."
                            );
                          }
                        }}
                      >
                        <i className={`bi ${d.icon} ${d.active ? "text-primary" : "text-secondary"}`} />
                        <div>
                          <div className={d.active ? "fw-bold text-primary" : ""}>{d.label}</div>
                          <div className="text-secondary" style={{ fontSize: "0.68rem" }}>{d.note}</div>
                        </div>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>

            {/* Quick-efficiency extras: pipeline · wallet · referrals */}
            <button
              type="button"
              className="wm-topbar-icon-btn d-none d-sm-inline-flex"
              aria-label="Users recruited pipeline"
              title="Pipeline"
              onClick={() => onNavigate("/recruiter/recruits")}
            >
              <i className="bi bi-people-fill" />
            </button>
            <button
              type="button"
              className="wm-topbar-icon-btn d-none d-sm-inline-flex"
              aria-label="Payment wallet"
              title="Wallet"
              onClick={() => onNavigate("/recruiter/wallet")}
            >
              <i className="bi bi-wallet2" />
            </button>
            <button
              type="button"
              className="wm-topbar-icon-btn d-none d-sm-inline-flex"
              aria-label="Referrals"
              title="Referrals"
              onClick={() => onNavigate("/recruiter/referrals")}
            >
              <i className="bi bi-share-fill" />
            </button>

            {/* Super-master quick access */}
            <button
              type="button"
              className="wm-topbar-icon-btn wm-hdr-master"
              aria-label="Open super-master quick access"
              title="Quick access — calendar, pending, durations, safety, integrity"
              onClick={() => setMasterOpen(true)}
            >
              <i className="bi bi-command" />
              {promptsPending > 0 ? <span className="wm-hdr-master__dot" aria-hidden="true" /> : null}
            </button>

            {/* Theme toggle */}
            <button
              type="button"
              className="wm-topbar-icon-btn d-none d-sm-inline-flex"
              aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
              onClick={toggleTheme}
            >
              <i className={`bi ${theme === "light" ? "bi-moon-stars" : "bi-sun-fill text-warning"}`} />
            </button>

            {/* Log out — close the demo session and go to the site home */}
            <button
              type="button"
              className="wm-topbar-icon-btn"
              aria-label="Log out and return to the WORKMO home page"
              title="Log out"
              onClick={() => {
                pushToast("info", "Signed out", "Recruiter demo session closed. Redirecting to the WORKMO home page…");
                window.setTimeout(() => window.location.assign("/"), 450);
              }}
            >
              <i className="bi bi-box-arrow-right" />
            </button>

            {/* Notifications Bell */}
            <div className="position-relative">
              <button
                type="button"
                className="wm-topbar-icon-btn"
                aria-label="Notifications"
                onClick={() => {
                  setNotifOpen((v) => !v);
                  setSwitcherOpen(false);
                }}
              >
                <i className="bi bi-bell" />
                <span
                  className="position-absolute rounded-circle wm-pulse"
                  style={{ width: 8, height: 8, top: 7, right: 7, background: "var(--brand-accent)" }}
                />
              </button>
              {notifOpen && (
                <>
                  <div className="position-fixed top-0 start-0 w-100 h-100" style={{ zIndex: 1039 }} onClick={() => setNotifOpen(false)} />
                  <div className="wm-dropdown-panel" style={{ minWidth: 290 }}>
                    <div className="px-2 py-1 d-flex justify-content-between align-items-center border-bottom mb-1 pb-2">
                      <span className="fw-bold small">Activity Notices</span>
                      <span className="badge rounded-pill text-bg-light">3 new</span>
                    </div>
                    {[
                      { icon: "bi-shield-lock text-warning", title: "Payment details lock policy", body: "Submitted M-Pesa & bank details require Admin approval to edit." },
                      { icon: "bi-award text-success", title: "Sample lead solid credit", body: "Faith Chebet Korir turned solid — KES 500 demo flash." },
                      { icon: "bi-file-earmark-check text-primary", title: "Draft synced locally", body: "Reloading preserves your exact step & fields." },
                    ].map((n) => (
                      <button
                        key={n.title}
                        type="button"
                        className="wm-dropdown-item align-items-start"
                        onClick={() => {
                          setNotifOpen(false);
                          pushToast("info", n.title, n.body);
                        }}
                      >
                        <i className={`bi ${n.icon} mt-1`} />
                        <div>
                          <div className="fw-semibold" style={{ fontSize: "0.78rem" }}>{n.title}</div>
                          <div className="text-secondary" style={{ fontSize: "0.7rem" }}>{n.body}</div>
                        </div>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>

            {/* Always-visible SOS button */}
            <button
              type="button"
              className="wm-sos-btn"
              onClick={onOpenSos}
              aria-label="Open SOS emergency protocol"
            >
              <i className="bi bi-exclamation-octagon-fill" />
              <span>SOS</span>
            </button>
          </div>
        </header>

        <main className="wm-content">{children}</main>
      </div>

      <MasterDrawer
        dashboard="recruiter"
        open={masterOpen}
        onClose={() => setMasterOpen(false)}
        onNavigate={(p) => {
          setMasterOpen(false);
          onNavigate(p as RecruiterRoute);
        }}
      />
    </div>
  );
}
