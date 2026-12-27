/* Jobs & Services sidebar — the 15 J-pages (workmoMO.md §6). Every href resolves. */

export type NavId =
  | "command" | "jobs" | "job-detail" | "services" | "contracts" | "status" | "documents"
  | "placement" | "completion"
  | "employers" | "local-jobs" | "sos" | "timeline" | "communications" | "support" | "settings" | "account";

export interface NavItem {
  id: NavId;
  label: string;
  icon: string;
  href: string;
  tone?: "sos";
}

export const NAV: NavItem[] = [
  { id: "command", label: "Command center", icon: "bi-speedometer2", href: "/app" },
  { id: "jobs", label: "Jobs", icon: "bi-briefcase", href: "/app/jobs" },
  { id: "job-detail", label: "Job detail & apply", icon: "bi-file-earmark-text", href: "/app/jobs/WM-JOB-0002" },
  { id: "services", label: "Services", icon: "bi-grid", href: "/app/services" },
  { id: "contracts", label: "Contracts", icon: "bi-ui-checks-grid", href: "/app/contracts" },
  { id: "status", label: "Application status", icon: "bi-activity", href: "/app/status" },
  { id: "placement", label: "My Placement", icon: "bi-geo-alt", href: "/app/placement" },
  { id: "completion", label: "End of Contract", icon: "bi-flag", href: "/app/completion" },
  { id: "documents", label: "Documents", icon: "bi-folder2-open", href: "/app/documents" },
  { id: "employers", label: "Employers", icon: "bi-buildings", href: "/app/employers" },
  { id: "local-jobs", label: "Local jobs", icon: "bi-geo-alt", href: "/app/local-jobs" },
  { id: "sos", label: "SOS", icon: "bi-life-preserver", href: "/app/sos", tone: "sos" },
  { id: "timeline", label: "Timeline", icon: "bi-clock-history", href: "/app/timeline" },
  { id: "communications", label: "Messages", icon: "bi-chat-dots", href: "/app/communications" },
  { id: "support", label: "Support", icon: "bi-headset", href: "/app/support" },
  { id: "settings", label: "Settings", icon: "bi-gear", href: "/app/settings" },
  { id: "account", label: "Account", icon: "bi-person-circle", href: "/app/account" },
];

/* Sidebar groups — related pages under one mini header (hover for context).
   No numbering; used by the Jobs & Services sidebar. */
export const NAV_GROUPS: { label: string; desc: string; ids: NavId[] }[] = [
  { label: "Overview", desc: "Your daily snapshot — alerts, progress and what needs you today", ids: ["command"] },
  { label: "Find work", desc: "Browse openings, save roles and research vetted employers", ids: ["jobs", "job-detail", "local-jobs", "employers"] },
  { label: "Applications & cover", desc: "Services, financing contracts, your status and paperwork", ids: ["services", "contracts", "status", "documents"] },
  { label: "While abroad", desc: "Your 24-month placement, and the road to contract end and home", ids: ["placement", "completion"] },
  { label: "Safety", desc: "Emergency help — always one tap away", ids: ["sos"] },
  { label: "Activity", desc: "Everything that has happened, and every conversation", ids: ["timeline", "communications"] },
  { label: "Support & account", desc: "Get help, tune preferences, manage your details", ids: ["support", "settings", "account"] },
];

/* Copy for the not-yet-built pages (rendered by DashboardStub). */
export const STUB_COPY: Record<Exclude<NavId, "command" | "jobs" | "job-detail">, { code: string; title: string; blurb: string }> = {
  services: { code: "J-4", title: "Services", blurb: "Transport, training, accommodation, documents and SOS — with which of your contracts pays for each one." },
  contracts: { code: "J-5", title: "Contracts", blurb: "Pick a financing contract for a saved job. Coverage is computed line by line before you apply." },
  status: { code: "J-6", title: "Application status", blurb: "Every step of your applications, with the repayment models and what happens next." },
  placement: { code: "J-6b", title: "My Placement", blurb: "Your 24-month placement — month track, contract terms, permits, contacts and the money bridge." },
  completion: { code: "J-6c", title: "End of Contract", blurb: "Countdown, clearance, settlement, renewal decision and the road back home." },
  documents: { code: "J-7", title: "Documents", blurb: "Your document vault: upload, track expiry, and e-sign contracts and offer letters." },
  employers: { code: "J-8", title: "Employers", blurb: "Vetted employers, their licences, placements and the terms of work they offer." },
  "local-jobs": { code: "J-9", title: "Local jobs", blurb: "Kenyan jobs with First-Month-Cover: WORKMO covers month one and you repay over three months." },
  sos: { code: "J-10", title: "SOS & emergency", blurb: "Trigger SOS, see your emergency contacts and fund status, and reach the 24/7 line." },
  timeline: { code: "J-11", title: "Timeline & logs", blurb: "Every application, document and payment event with its due date, in EAT." },
  communications: { code: "J-12", title: "Messages", blurb: "Threads with WORKMO support, your recruiter and your application desk." },
  support: { code: "J-13", title: "Support", blurb: "Raise a ticket, check its status, or reach a person on WhatsApp." },
  settings: { code: "J-14", title: "Settings", blurb: "Notifications, language, privacy and the dashboards you use." },
  account: { code: "J-15", title: "Account", blurb: "Your profile, emergency contact and payout details. Bank and phone changes need admin approval." },
};
