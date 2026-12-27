import { Link, useRouterState } from "@/finance-dashboard/router";
import { useState, type ReactNode } from "react";
import { Overlay } from "@/finance-dashboard/components/Overlay";
import { useToast } from "@/finance-dashboard/components/ToastProvider";
import { SidebarControls, useSidebarState, useSidebarDesktop, sidebarMainStyle } from "@/components/sidebar/sidebar-kit";
import { MasterDrawer, useMasterPromptCount } from "@/components/header/master-drawer";
import { useNavigate } from "@/finance-dashboard/router";
import { financeNotifications } from "@/finance-dashboard/data/notifications";
import { commsThreads } from "@/finance-dashboard/data/communications";

const financeLinks = [
  { label: "Finance center", code: "F-1", icon: "bi-speedometer2", path: "/finance" },
  { label: "Transactions", code: "F-2", icon: "bi-arrow-left-right", path: "/finance/transactions" },
  { label: "Repayment", code: "F-3", icon: "bi-calendar2-check", path: "/finance/repayment" },
  { label: "Virtual account", code: "F-4", icon: "bi-bank", path: "/finance/account" },
  { label: "Advances", code: "F-5", icon: "bi-cash-coin", path: "/finance/advances" },
  { label: "Wallet", code: "F-6", icon: "bi-wallet2", path: "/finance/wallet" },
  { label: "Deposits", code: "F-7", icon: "bi-box-arrow-in-down", path: "/finance/deposits" },
  { label: "Withdrawals", code: "F-8", icon: "bi-box-arrow-up-right", path: "/finance/withdrawals" },
  { label: "Pay", code: "F-9", icon: "bi-phone", path: "/finance/pay" },
  { label: "Statements", code: "F-10", icon: "bi-file-earmark-text", path: "/finance/statements" },
  { label: "SOS fund", code: "F-11", icon: "bi-heart-pulse", path: "/finance/sos-fund" },
  { label: "Linked accounts", code: "F-12", icon: "bi-link-45deg", path: "/finance/linked" },
  { label: "Finance comms", code: "F-13", icon: "bi-chat-dots", path: "/finance/communications" },
  { label: "Notifications", code: "F-14", icon: "bi-bell", path: "/finance/notifications" },
  { label: "Finance settings", code: "F-15", icon: "bi-sliders", path: "/finance/settings" },
  { label: "Support", code: "F-16", icon: "bi-life-preserver", path: "/finance/support" },
  { label: "Salary & remittances", code: "F-17", icon: "bi-cash-coin", path: "/finance/salary" },
  { label: "Protection center", code: "F-18", icon: "bi-shield-check", path: "/finance/protection" },
] as const;

const demoEmail = "oscar.kipkania@gmail.com";
const demoPassword = "WorkmoDemo1";

/* Sidebar groups — related pages under one mini header (hover for context). */
const FINANCE_NAV_GROUPS: { label: string; desc: string; paths: string[] }[] = [
  { label: "Overview", desc: "Balances, inflow and everything at a glance", paths: ["/finance"] },
  { label: "Move money", desc: "Send, receive and track every shilling", paths: ["/finance/pay", "/finance/transactions", "/finance/deposits", "/finance/withdrawals", "/finance/salary"] },
  { label: "Loans & protection", desc: "Repayments, advances and the SOS fund", paths: ["/finance/repayment", "/finance/advances", "/finance/sos-fund", "/finance/protection"] },
  { label: "Accounts & statements", desc: "Virtual account, wallet, linked accounts and statements", paths: ["/finance/account", "/finance/wallet", "/finance/linked", "/finance/statements"] },
  { label: "Inbox & support", desc: "Messages, notifications and help", paths: ["/finance/communications", "/finance/notifications", "/finance/support"] },
  { label: "Settings", desc: "Limits, mandates and preferences", paths: ["/finance/settings"] },
];

const authLinks = [
  { label: "Create account", path: "/auth/signup" },
  { label: "Sign in", path: "/auth/signin" },
  { label: "Onboarding", path: "/auth/onboard" },
  { label: "Choose dashboard", path: "/auth/choose-dashboard" },
  { label: "Forgot password", path: "/auth/forgot-password" },
  { label: "Reset password", path: "/auth/reset-password" },
  { label: "Verify OTP", path: "/auth/verify-otp" },
  { label: "Two-step security", path: "/auth/2fa" },
] as const;

const routeTitles: Record<string, string> = {
  "/finance": "Command center",
  "/finance/transactions": "Transactions",
  "/finance/repayment": "Repayment",
  "/finance/account": "Virtual account",
  "/finance/advances": "Advances",
  "/finance/wallet": "Wallet",
  "/finance/deposits": "Deposits",
  "/finance/withdrawals": "Withdrawals",
  "/finance/pay": "Pay",
  "/finance/statements": "Statements",
  "/finance/salary": "Salary & remittances",
  "/finance/protection": "Protection center",
  "/finance/sos-fund": "SOS fund",
  "/finance/linked": "Linked accounts",
  "/finance/communications": "Finance communications",
  "/finance/notifications": "Notifications",
  "/finance/settings": "Finance settings",
  "/finance/support": "Finance support",
  "/app/sos": "SOS / Emergency desk",
  "/policies": "Policies (H-9)",
};

type ShellOverlay = "access" | "workspace" | "notifications" | "sos" | "profile" | "support" | null;

function copyToClipboard(value: string, label: string, notify: (message: string, tone?: "info" | "success" | "warning" | "danger") => void) {
  if (!navigator.clipboard) {
    notify(`${label} is visible above for manual copying.`, "warning");
    return;
  }
  void navigator.clipboard.writeText(value)
    .then(() => notify(`${label} copied to clipboard.`, "success"))
    .catch(() => notify(`${label} is visible above for manual copying.`, "warning"));
}

export function FinanceShell({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const { notify } = useToast();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [overlay, setOverlay] = useState<ShellOverlay>(null);
  const [sosReviewed, setSosReviewed] = useState(false);
  const sb = useSidebarState();
  const sbDesktop = useSidebarDesktop();
  const [masterOpen, setMasterOpen] = useState(false);
  const promptsPending = useMasterPromptCount();
  const navigate = useNavigate();
  const goDrawer = (p: string) => {
    setMasterOpen(false);
    navigate({ to: p });
  };
  const unreadNotifs = financeNotifications.filter((n) => !n.read && !n.archived).length;
  const unreadComms = commsThreads.reduce((s, t) => s + t.unread, 0);
  const pageTitle = routeTitles[pathname] ?? (pathname.startsWith("/auth/") ? "Account access" : "WORKMO preview");

  const closeOverlay = () => setOverlay(null);

  return (
    <div className="wm-app-shell">
      <button
        type="button"
        className="wm-sidebar-backdrop"
        data-open={mobileNavOpen}
        aria-label="Close navigation"
        onClick={() => setMobileNavOpen(false)}
      />
      <aside
        className={`wm-sidebar${sb.collapsed ? " is-collapsed" : ""}`}
        data-sb-theme={sb.theme}
        data-open={mobileNavOpen}
        aria-label="Financial dashboard navigation"
      >
        <Link to="/finance/sos-fund" className="wm-sidebar__brand" onClick={() => setMobileNavOpen(false)}>
          <span className="wm-brand-mark" aria-hidden="true">W</span>
          <span>
            <span className="wm-brand-name">WORKMO</span>
            <span className="wm-brand-caption">Financial dashboard</span>
          </span>
        </Link>

        <div className="wm-sidebar__scroll">
          <div className="wm-sidebar__label">Financial</div>
          <nav className="wm-sidebar__nav" aria-label="Financial pages">
            {FINANCE_NAV_GROUPS.map((group) => (
              <div className="wm-nav-group" key={group.label}>
                <span className="wm-nav-grouplabel" title={group.desc} tabIndex={0}>
                  {group.label}
                </span>
                {financeLinks
                  .filter((item) => group.paths.includes(item.path))
                  .map((item) => (
                    <Link
                      key={item.path}
                      to={item.path}
                      className="wm-sidebar__link"
                      data-active={pathname === item.path}
                      aria-current={pathname === item.path ? "page" : undefined}
                      onClick={() => setMobileNavOpen(false)}
                      title={sb.collapsed ? item.label : undefined}
                    >
                      <i className={`bi ${item.icon}`} aria-hidden="true" />
                      <span className="wm-sb-text">{item.label}</span>
                      {item.path === "/finance/notifications" && unreadNotifs > 0 && (
                        <span className="wm-sb-count">{unreadNotifs > 99 ? "99+" : unreadNotifs}</span>
                      )}
                      {item.path === "/finance/communications" && unreadComms > 0 && (
                        <span className="wm-sb-count">{unreadComms > 99 ? "99+" : unreadComms}</span>
                      )}
                    </Link>
                  ))}
              </div>
            ))}
          </nav>
        </div>

        <SidebarControls
          theme={sb.theme}
          collapsed={sb.collapsed}
          onTheme={sb.setTheme}
          onToggle={sb.toggleCollapsed}
        />
        <div className="wm-sidebar__footer">
          <button className="wm-user-switcher" type="button" onClick={() => setOverlay("profile")}>
            <span className="wm-user-avatar" aria-hidden="true">BO</span>
            <span className="flex-grow-1 min-w-0">
              <span className="wm-user-name">Oscar Kipkania</span>
              <span className="wm-user-balance">Wallet · KES 18,450</span>
            </span>
            <span className="wm-pin-indicator"><i className="bi bi-shield-check" aria-hidden="true" /> PIN</span>
          </button>
        </div>
      </aside>

      <div className="wm-main" style={sidebarMainStyle(sb.collapsed, sbDesktop)}>
        <header className="wm-topbar">
          <div className="wm-topbar__left">
            <button
              type="button"
              className="wm-mobile-menu-button"
              aria-label="Open navigation"
              aria-expanded={mobileNavOpen}
              onClick={() => setMobileNavOpen(true)}
            >
              <i className="bi bi-list" aria-hidden="true" />
            </button>
            <div>
              <span className="wm-topbar__eyebrow">Financial</span>
              <span className="wm-topbar__title">{pageTitle}</span>
            </div>
          </div>
          <div className="wm-topbar__right">
            <button type="button" className="wm-topbar__button wm-workspace-switch" aria-label="Jobs & Services dashboard Switch" onClick={() => setOverlay("workspace")}>
              <i className="bi bi-briefcase" aria-hidden="true" />
              <span>Jobs &amp; Services dashboard</span>
              <span className="wm-switch-tag">Switch</span>
            </button>
            <button type="button" className="wm-topbar__button wm-finance-tag" onClick={() => setOverlay("access")}>
              <i className="bi bi-wallet2" aria-hidden="true" /> Finance <i className="bi bi-chevron-down" aria-hidden="true" />
            </button>
            {/* Quick-efficiency extras: send · statements · due dates */}
            <Link to="/finance/pay" className="wm-topbar__button wm-topbar__button--icon" aria-label="Quick send money" title="Quick send">
              <i className="bi bi-qr-code" aria-hidden="true" />
            </Link>
            <Link to="/finance/statements" className="wm-topbar__button wm-topbar__button--icon" aria-label="Statements" title="Statements">
              <i className="bi bi-file-earmark-bar-graph" aria-hidden="true" />
            </Link>
            <Link to="/finance/repayment" className="wm-topbar__button wm-topbar__button--icon" aria-label="Due dates and repayment" title="Due dates">
              <i className="bi bi-calendar2-check" aria-hidden="true" />
            </Link>
            <button type="button" className="wm-topbar__button wm-topbar__button--icon" aria-label="Open notifications, 4 unread" onClick={() => setOverlay("notifications")}>
              <i className="bi bi-bell" aria-hidden="true" />
              <span className="wm-topbar__count" aria-hidden="true">4</span>
            </button>
            <button type="button" className="wm-topbar__button wm-topbar__button--sos" aria-label="SOS" onClick={() => setOverlay("sos")}>
              <i className="bi bi-shield-exclamation" aria-hidden="true" /> <span>SOS</span>
            </button>
            <button
              type="button"
              className="wm-topbar__button wm-topbar__button--icon wm-hdr-master"
              aria-label="Open super-master quick access"
              title="Quick access — money calendar, pending, durations, safety, integrity"
              onClick={() => setMasterOpen(true)}
            >
              <i className="bi bi-command" aria-hidden="true" />
              {promptsPending > 0 ? <span className="wm-hdr-master__dot" aria-hidden="true" /> : null}
            </button>
            <button type="button" className="wm-topbar__button wm-profile-button" onClick={() => setOverlay("profile")}>
              <span className="wm-profile-initials" aria-hidden="true">OK</span>
              <span className="visually-hidden">Open profile and demo access</span>
            </button>
            <button
              type="button"
              className="wm-topbar__button wm-topbar__button--icon"
              aria-label="Log out and return to sign in"
              title="Log out"
              onClick={() => {
                notify("Signed out — demo session closed. Redirecting to sign in…", "success");
                window.setTimeout(() => window.location.assign("/auth/signin"), 450);
              }}
            >
              <i className="bi bi-box-arrow-right" aria-hidden="true" />
            </button>
          </div>
        </header>

        <main className="wm-main__content">
          {children}
        </main>
      </div>

      <Overlay
        open={overlay === "access" || overlay === "profile"}
        title={overlay === "profile" ? "Oscar Kipkania" : "Preview access"}
        eyebrow="Demo profile · local only"
        description="Use these prefilled demo details to move between the auth flow and dashboard previews. No account is created or authenticated."
        type="drawer"
        onClose={closeOverlay}
      >
        <div className="wm-access-summary">
          <span className="wm-user-avatar wm-user-avatar--large">BO</span>
          <div>
            <strong>Oscar Kipkania</strong>
            <span>Member · Kakamega County</span>
          </div>
        </div>
        <div className="wm-demo-credentials">
          <div className="wm-demo-credentials__head">
            <span className="wm-label">Demo credentials</span>
            <span className="wm-simulated-badge">SIMULATED</span>
          </div>
          <label className="wm-demo-field">
            <span>Username</span>
            <span><code>{demoEmail}</code><button type="button" aria-label="Copy demo username" onClick={() => copyToClipboard(demoEmail, "Demo username", notify)}><i className="bi bi-copy" /></button></span>
          </label>
          <label className="wm-demo-field">
            <span>Password</span>
            <span><code>{demoPassword}</code><button type="button" aria-label="Copy demo password" onClick={() => copyToClipboard(demoPassword, "Demo password", notify)}><i className="bi bi-copy" /></button></span>
          </label>
          <p className="wm-help-copy mb-0">These credentials are public preview values. Never reuse them for a real account.</p>
        </div>
        <div className="wm-overlay-section-title">Auth pages</div>
        <div className="wm-access-link-grid">
          {authLinks.map((item) => (
            <Link key={item.path} className="wm-access-link" to={item.path} onClick={closeOverlay}>
              <span>{item.label}</span><i className="bi bi-arrow-up-right" aria-hidden="true" />
            </Link>
          ))}
        </div>
        <div className="wm-overlay-section-title">Dashboard previews</div>
        <div className="wm-access-link-grid">
          <Link className="wm-access-link" to="/finance/withdrawals" onClick={closeOverlay}><span>Finance · F-8 Withdrawals</span><i className="bi bi-arrow-up-right" /></Link>
          <Link className="wm-access-link" to="/finance/pay" onClick={closeOverlay}><span>Finance · F-9 Pay</span><i className="bi bi-arrow-up-right" /></Link>
          <Link className="wm-access-link" to="/finance/statements" onClick={closeOverlay}><span>Finance · F-10 Statements</span><i className="bi bi-arrow-up-right" /></Link>
          <Link className="wm-access-link" to="/finance/sos-fund" onClick={closeOverlay}><span>Finance · F-11 SOS Fund</span><i className="bi bi-arrow-up-right" /></Link>
          <Link className="wm-access-link" to="/finance/linked" onClick={closeOverlay}><span>Finance · F-12 Linked</span><i className="bi bi-arrow-up-right" /></Link>
          <Link className="wm-access-link" to="/finance/communications" onClick={closeOverlay}><span>Finance · F-13 Comms</span><i className="bi bi-arrow-up-right" /></Link>
          <Link className="wm-access-link" to="/finance/notifications" onClick={closeOverlay}><span>Finance · F-14 Notifications</span><i className="bi bi-arrow-up-right" /></Link>
          <Link className="wm-access-link" to="/finance/settings" onClick={closeOverlay}><span>Finance · F-15 Settings</span><i className="bi bi-arrow-up-right" /></Link>
          <Link className="wm-access-link" to="/finance/support" onClick={closeOverlay}><span>Finance · F-16 Support</span><i className="bi bi-arrow-up-right" /></Link>
          <Link className="wm-access-link" to="/app" onClick={closeOverlay}><span>Jobs &amp; Services</span><i className="bi bi-arrow-up-right" /></Link>
          <Link className="wm-access-link" to="/admin" onClick={closeOverlay}><span>Admin</span><i className="bi bi-arrow-up-right" /></Link>
          <Link className="wm-access-link" to="/recruiter" onClick={closeOverlay}><span>Recruiter</span><i className="bi bi-arrow-up-right" /></Link>
        </div>
        <button type="button" className="wm-access-support" onClick={() => setOverlay("support")}><i className="bi bi-life-preserver" /> Contact finance support</button>
      </Overlay>

      <Overlay
        open={overlay === "workspace"}
        title="Choose a dashboard"
        eyebrow="WORKMO workspaces"
        description="Jump into a role-specific preview. F-8 through F-16 are built."
        size="md"
        onClose={closeOverlay}
      >
        <div className="wm-workspace-options">
          <Link className="wm-workspace-option" to="/app" onClick={closeOverlay}><i className="bi bi-briefcase" /><span><strong>Jobs &amp; Services</strong><small>Applications, contracts and documents</small></span><i className="bi bi-arrow-right" /></Link>
          <Link className="wm-workspace-option wm-workspace-option--active" to="/finance/sos-fund" onClick={closeOverlay}><i className="bi bi-wallet2" /><span><strong>Finance</strong><small>Signed in as Oscar Kipkania</small></span><i className="bi bi-check2" /></Link>
          <Link className="wm-workspace-option" to="/admin" onClick={closeOverlay}><i className="bi bi-grid-1x2" /><span><strong>Admin</strong><small>Operations and verification preview</small></span><i className="bi bi-arrow-right" /></Link>
          <Link className="wm-workspace-option" to="/recruiter" onClick={closeOverlay}><i className="bi bi-people" /><span><strong>Recruiter</strong><small>Recruitment and commissions preview</small></span><i className="bi bi-arrow-right" /></Link>
        </div>
      </Overlay>

      <Overlay
        open={overlay === "notifications"}
        title="Notifications"
        eyebrow="4 unread · 11 Dec 2026"
        description="Finance activity for Oscar Kipkania, timestamped in East Africa Time."
        type="drawer"
        onClose={closeOverlay}
      >
        <div className="wm-notification-list">
          <div className="wm-notification-row"><span className="wm-notification-dot wm-notification-dot--blue" /><div><strong>Withdrawal settled</strong><p>KES 6,500 · M-Pesa ending 980</p><small>Today, 09:19 EAT</small></div></div>
          <div className="wm-notification-row"><span className="wm-notification-dot wm-notification-dot--gold" /><div><strong>Bank transfer processing</strong><p>KES 15,000 · Equity account ending 4190</p><small>10 Dec, 15:46 EAT</small></div></div>
          <div className="wm-notification-row"><span className="wm-notification-dot wm-notification-dot--green" /><div><strong>Wallet protection active</strong><p>KES 15,000 remains protected for your next instalment.</p><small>10 Dec, 08:00 EAT</small></div></div>
          <div className="wm-notification-row"><span className="wm-notification-dot wm-notification-dot--red" /><div><strong>Destination review needed</strong><p>Zawadi Mutua&apos;s Equity account awaits a first-use review.</p><small>9 Dec, 11:42 EAT</small></div></div>
        </div>
        <button type="button" className="btn btn-outline-primary w-100 mt-4" onClick={() => { closeOverlay(); notify("Notifications marked as read in this local preview.", "success"); }}>
          <i className="bi bi-check2-all me-2" />Mark all as read
        </button>
      </Overlay>

      <Overlay
        open={overlay === "sos"}
        title="SOS support"
        eyebrow="Emergency support · always available"
        description="This preview cannot contact a dispatcher or your emergency contact. The SOS adapter is SIMULATED."
        size="sm"
        onClose={closeOverlay}
      >
        <div className="wm-sos-panel">
          <span className="wm-sos-panel__icon"><i className="bi bi-shield-exclamation" aria-hidden="true" /></span>
          <h3>{sosReviewed ? "Safety options reviewed" : "Do you need urgent help?"}</h3>
          <p>{sosReviewed ? "No alert was sent. In a live WORKMO account, the SOS team and nominated contact would be notified." : "If you are in immediate danger, contact local emergency services directly. WORKMO SOS dispatch is not connected in this preview."}</p>
          {!sosReviewed ? (
            <button type="button" className="btn btn-danger w-100" onClick={() => { setSosReviewed(true); notify("SIMULATED: no SOS alert or message was sent.", "warning"); }}>
              Review simulated SOS flow
            </button>
          ) : (
            <button type="button" className="btn btn-outline-secondary w-100" onClick={() => setSosReviewed(false)}>Close review</button>
          )}
        </div>
      </Overlay>

      <Overlay
        open={overlay === "support"}
        title="Finance support"
        eyebrow="WORKMO help desk"
        description="Get help with a withdrawal, account destination, or a fee question."
        type="drawer"
        onClose={closeOverlay}
      >
        <div className="wm-support-card">
          <span className="wm-support-card__icon"><i className="bi bi-chat-square-text" /></span>
          <div><strong>Withdrawal support</strong><p>Share a reference number so the finance team can review the simulated timeline.</p></div>
        </div>
        <div className="wm-support-details"><span>Support hours</span><strong>Mon–Fri · 08:00–17:00 EAT</strong></div>
        <div className="wm-support-details"><span>WhatsApp channel</span><strong>SIMULATED · no message sent</strong></div>
        <button type="button" className="btn btn-primary w-100 mt-3" onClick={() => notify("SIMULATED: support chat is not connected in this preview.", "warning")}>
          <i className="bi bi-whatsapp me-2" />Preview support handoff
        </button>
      </Overlay>

      <MasterDrawer dashboard="finance" open={masterOpen} onClose={() => setMasterOpen(false)} onNavigate={goDrawer} />
    </div>
  );
}

export function useFinanceShellActions() {
  return { financeLinks, authLinks };
}