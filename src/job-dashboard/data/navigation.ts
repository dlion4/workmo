export type NavItem = { label: string; href: string; icon: string; badge?: string };

export const jobsNav: NavItem[] = [
  { label: "Command center", href: "/app", icon: "bi-grid-1x2" },
  { label: "Jobs", href: "/app/jobs", icon: "bi-briefcase" },
  { label: "Facilitation services", href: "/app/services", icon: "bi-tools" },
  { label: "Contracts", href: "/app/contracts", icon: "bi-file-earmark-text" },
  { label: "Status & repayment", href: "/app/status", icon: "bi-activity" },
  { label: "Documents", href: "/app/documents", icon: "bi-folder2-open" },
  { label: "Employers & terms", href: "/app/employers", icon: "bi-buildings", badge: "J-8" },
  { label: "Local jobs", href: "/app/local-jobs", icon: "bi-geo-alt" },
  { label: "SOS / emergency", href: "/app/sos", icon: "bi-shield-exclamation" },
  { label: "Timeline & logs", href: "/app/timeline", icon: "bi-clock-history" },
  { label: "Communications", href: "/app/communications", icon: "bi-chat-dots" },
  { label: "Support", href: "/app/support", icon: "bi-life-preserver" },
  { label: "Settings", href: "/app/settings", icon: "bi-sliders" },
  { label: "Account", href: "/app/account", icon: "bi-person-badge" },
];

export const financeNav: NavItem[] = [
  { label: "Finance center", href: "/finance", icon: "bi-pie-chart" },
  { label: "Transactions", href: "/finance/transactions", icon: "bi-arrow-left-right" },
  { label: "Repayment", href: "/finance/repayment", icon: "bi-calendar3" },
  { label: "Virtual account", href: "/finance/account", icon: "bi-bank" },
  { label: "Advances", href: "/finance/advances", icon: "bi-cash-stack" },
  { label: "Wallet", href: "/finance/wallet", icon: "bi-wallet2" },
  { label: "Deposits", href: "/finance/deposits", icon: "bi-box-arrow-in-down" },
  { label: "Withdrawals", href: "/finance/withdrawals", icon: "bi-box-arrow-up" },
  { label: "Pay", href: "/finance/pay", icon: "bi-phone" },
  { label: "Statements", href: "/finance/statements", icon: "bi-file-earmark-spreadsheet" },
  { label: "SOS fund", href: "/finance/sos-fund", icon: "bi-heart-pulse" },
  { label: "Linked accounts", href: "/finance/linked", icon: "bi-link-45deg" },
  { label: "Finance comms", href: "/finance/communications", icon: "bi-chat-dots" },
  { label: "Notifications", href: "/finance/notifications", icon: "bi-bell" },
  { label: "Finance settings", href: "/finance/settings", icon: "bi-sliders" },
  { label: "Finance support", href: "/finance/support", icon: "bi-life-preserver" },
];

export const adminNav: NavItem[] = [
  { label: "Super admin", href: "/admin", icon: "bi-speedometer2" },
  { label: "Clients", href: "/admin/clients", icon: "bi-people" },
  { label: "Jobs", href: "/admin/jobs", icon: "bi-briefcase" },
  { label: "Applications", href: "/admin/applications", icon: "bi-inboxes" },
  { label: "Contracts", href: "/admin/contracts", icon: "bi-file-earmark-text" },
  { label: "Finance", href: "/admin/finance", icon: "bi-currency-exchange" },
  { label: "Treasury", href: "/admin/treasury", icon: "bi-safe" },
  { label: "SOS operations", href: "/admin/sos", icon: "bi-shield-exclamation" },
  { label: "Teams & RBAC", href: "/admin/teams", icon: "bi-diagram-3" },
];

export const recruiterNav: NavItem[] = [
  { label: "Command center", href: "/recruiter", icon: "bi-grid-1x2" },
  { label: "Recruits", href: "/recruiter/recruits", icon: "bi-person-plus" },
  { label: "Wallet", href: "/recruiter/wallet", icon: "bi-wallet2" },
  { label: "Referrals", href: "/recruiter/referrals", icon: "bi-share" },
  { label: "Logs", href: "/recruiter/logs", icon: "bi-journal-text" },
];

export const dashboards = [
  { key: "jobs", label: "Jobs & Services", href: "/app", icon: "bi-briefcase" },
  { key: "finance", label: "Financial", href: "/finance", icon: "bi-pie-chart" },
  { key: "admin", label: "Admin", href: "/admin", icon: "bi-sliders" },
  { key: "recruiter", label: "Recruiter", href: "/recruiter", icon: "bi-people" },
] as const;

export const authPages: { label: string; href: string; icon: string; note: string }[] = [
  { label: "Sign in", href: "/auth/signin", icon: "bi-box-arrow-in-right", note: "Demo credentials prefilled" },
  { label: "Sign up", href: "/auth/signup", icon: "bi-person-plus", note: "Basic details + intent" },
  { label: "Onboarding (8 steps)", href: "/auth/onboard", icon: "bi-list-check", note: "Profile completion" },
  { label: "Choose dashboard", href: "/auth/choose-dashboard", icon: "bi-grid", note: "Jobs · Finance · Admin" },
  { label: "Forgot password", href: "/auth/forgot-password", icon: "bi-question-circle", note: "OTP recovery" },
  { label: "Reset password", href: "/auth/reset-password", icon: "bi-key", note: "New password" },
  { label: "Verify OTP", href: "/auth/verify-otp", icon: "bi-shield-check", note: "6-digit code" },
  { label: "2FA & wallet PIN", href: "/auth/2fa", icon: "bi-phone", note: "TOTP + 4-digit PIN" },
];

export const marketingPages: { label: string; href: string }[] = [
  { label: "Home", href: "/" },
  { label: "About", href: "/about" },
  { label: "Company", href: "/company" },
  { label: "Services", href: "/services" },
  { label: "Jobs", href: "/jobs" },
  { label: "Contracts", href: "/contracts" },
  { label: "Contact", href: "/contact" },
  { label: "Terms", href: "/terms" },
  { label: "Policies", href: "/policies" },
  { label: "SOS", href: "/sos" },
];
