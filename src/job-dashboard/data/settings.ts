export type ChannelClass = "application" | "repayment" | "sos" | "broadcast" | "document" | "comms";

export type ChannelKey = "inApp" | "sms" | "whatsapp" | "email";

export type ChannelRow = {
  id: string;
  class: ChannelClass;
  label: string;
  detail: string;
  channels: Record<ChannelKey, boolean>;
  locked?: boolean;
  costNote: string;
};

export type Session = {
  id: string;
  device: string;
  browser: string;
  location: string;
  ip: string;
  lastActive: string;
  current: boolean;
  trusted: boolean;
  icon: string;
};

export type RecoveryCode = { id: string; code: string; used: boolean };

export type LoginAlert = { id: string; at: string; device: string; location: string; result: "success" | "blocked"; };

export type ConsentRecord = {
  id: string;
  purpose: string;
  basis: string;
  granted: string;
  status: "granted" | "withdrawn" | "expired";
  scope: string;
};

export type Integration = {
  id: string;
  name: string;
  category: string;
  icon: string;
  status: "connected" | "pending" | "disconnected" | "simulated";
  detail: string;
  lastSync: string;
  primary?: boolean;
};

export type AuditEntry = { id: string; at: string; actor: string; action: string; detail: string; };

export const channelClassMeta: Record<ChannelClass, { label: string; icon: string; tone: string }> = {
  application: { label: "Application updates", icon: "bi-clipboard-check", tone: "--brand-primary" },
  repayment: { label: "Repayment reminders", icon: "bi-cash-coin", tone: "--brand-accent" },
  sos: { label: "SOS & safety", icon: "bi-shield-exclamation", tone: "--brand-sos" },
  broadcast: { label: "Broadcasts", icon: "bi-megaphone", tone: "--brand-info" },
  document: { label: "Documents & e-sign", icon: "bi-folder2-open", tone: "--brand-purple" },
  comms: { label: "Messages & replies", icon: "bi-chat-dots", tone: "--brand-secondary" },
};

export const channelLabels: Record<ChannelKey, { label: string; icon: string; cost: string }> = {
  inApp: { label: "In-app", icon: "bi-bell", cost: "Free" },
  sms: { label: "SMS", icon: "bi-chat-dots", cost: "KES 0.80 / msg" },
  whatsapp: { label: "WhatsApp", icon: "bi-whatsapp", cost: "KES 0.45 / msg" },
  email: { label: "Email", icon: "bi-envelope", cost: "Free" },
};

export const channelRows: ChannelRow[] = [
  {
    id: "ch-01",
    class: "application",
    label: "Application status changes",
    detail: "Verification, approval, employer confirmation and start dates.",
    channels: { inApp: true, sms: true, whatsapp: true, email: false },
    costNote: "About 8 messages per application",
  },
  {
    id: "ch-02",
    class: "repayment",
    label: "Repayment reminders",
    detail: "3 days before, on the due date and after a missed instalment.",
    channels: { inApp: true, sms: true, whatsapp: false, email: true },
    costNote: "3 messages per instalment",
  },
  {
    id: "ch-03",
    class: "sos",
    label: "SOS & safety alerts",
    detail: "Incidents, check-in reminders, advisories for your country.",
    channels: { inApp: true, sms: true, whatsapp: true, email: true },
    locked: true,
    costNote: "Always delivered — cannot be muted",
  },
  {
    id: "ch-04",
    class: "broadcast",
    label: "WORKMO broadcasts",
    detail: "New jobs, policy updates and fund notices.",
    channels: { inApp: true, sms: false, whatsapp: false, email: true },
    costNote: "About 4 messages per month",
  },
  {
    id: "ch-05",
    class: "document",
    label: "Documents & e-sign",
    detail: "Signature requests, verification outcomes and expiry warnings.",
    channels: { inApp: true, sms: false, whatsapp: true, email: true },
    costNote: "2 messages per document",
  },
  {
    id: "ch-06",
    class: "comms",
    label: "Case handler replies",
    detail: "Replies in support, employer and finance threads.",
    channels: { inApp: true, sms: false, whatsapp: true, email: false },
    costNote: "Free when you reply in-app",
  },
];

export const preferenceDefaults = {
  preferredName: "Oscar",
  fullName: "Oscar Kipkania",
  language: "English (EN)",
  timezone: "Africa/Nairobi (EAT, UTC+3)",
  defaultDashboard: "Jobs & Services",
  dateFormat: "DD MMM YYYY",
  numbersFormat: "KES · tabular",
};

export const notificationPrefs = {
  bellInApp: true,
  bellSound: true,
  bellDesktop: false,
  quietHoursEnabled: true,
  quietFrom: "21:00",
  quietTo: "06:00",
  digest: "Weekly digest",
  digestDay: "Monday",
  digestTime: "08:00 EAT",
  sosOverride: true,
};

export const sessions: Session[] = [
  { id: "se-01", device: "Tecno Camon 20", browser: "Chrome 121 · Android 13", location: "Bungoma, Kenya", ip: "197.176.42.18", lastActive: "Now · current session", current: true, trusted: true, icon: "bi-phone" },
  { id: "se-02", device: "MacBook Air M1", browser: "Safari 17 · macOS 14", location: "Nairobi, Kenya", ip: "41.90.64.203", lastActive: "02 Feb 2025 · 18:12 EAT", current: false, trusted: true, icon: "bi-laptop" },
  { id: "se-03", device: "Samsung A14", browser: "WORKMO PWA · Android 12", location: "Riyadh, Saudi Arabia", ip: "188.55.12.77", lastActive: "01 Feb 2025 · 07:40 EAT", current: false, trusted: true, icon: "bi-phone" },
  { id: "se-04", device: "Windows PC", browser: "Edge 120 · Windows 11", location: "Kakamega, Kenya", ip: "197.176.51.64", lastActive: "28 Jan 2025 · 21:05 EAT", current: false, trusted: false, icon: "bi-pc-display" },
  { id: "se-05", device: "iPhone 12", browser: "Chrome 120 · iOS 17", location: "Mombasa, Kenya", ip: "41.90.212.9", lastActive: "24 Jan 2025 · 09:30 EAT", current: false, trusted: false, icon: "bi-phone" },
  { id: "se-06", device: "Unknown Android", browser: "Chrome 118 · Android 11", location: "Dubai, UAE", ip: "94.200.18.44", lastActive: "19 Jan 2025 · 23:47 EAT", current: false, trusted: false, icon: "bi-question-circle" },
  { id: "se-07", device: "Chrome OS tablet", browser: "Chrome 119 · ChromeOS", location: "Eldoret, Kenya", ip: "41.90.128.71", lastActive: "14 Jan 2025 · 11:22 EAT", current: false, trusted: true, icon: "bi-tablet" },
  { id: "se-08", device: "Huawei P30", browser: "WORKMO PWA · Android 10", location: "Kisumu, Kenya", ip: "197.176.60.11", lastActive: "09 Jan 2025 · 16:04 EAT", current: false, trusted: false, icon: "bi-phone" },
  { id: "se-09", device: "iPad 9th gen", browser: "Safari 16 · iPadOS 16", location: "Nairobi, Kenya", ip: "41.90.7.190", lastActive: "02 Jan 2025 · 08:55 EAT", current: false, trusted: true, icon: "bi-tablet" },
  { id: "se-10", device: "Infinix Hot 30", browser: "Chrome 117 · Android 13", location: "Nakuru, Kenya", ip: "197.176.71.28", lastActive: "21 Dec 2024 · 19:18 EAT", current: false, trusted: false, icon: "bi-phone" },
];

export const recoveryCodes: RecoveryCode[] = [
  { id: "rc-01", code: "WM-4F2A-9C71", used: false },
  { id: "rc-02", code: "WM-0B18-D3E5", used: false },
  { id: "rc-03", code: "WM-7C60-1A44", used: false },
  { id: "rc-04", code: "WM-2E93-8B07", used: true },
  { id: "rc-05", code: "WM-5D11-6F92", used: false },
  { id: "rc-06", code: "WM-9A27-C480", used: false },
  { id: "rc-07", code: "WM-3B84-2D16", used: false },
  { id: "rc-08", code: "WM-6F50-E7B3", used: true },
  { id: "rc-09", code: "WM-1C39-4A28", used: false },
  { id: "rc-10", code: "WM-8E72-B509", used: false },
];

export const loginAlerts: LoginAlert[] = [
  { id: "la-01", at: "02 Feb 2025 · 19:04 EAT", device: "Tecno Camon 20 · Bungoma", location: "Kenya", result: "success" },
  { id: "la-02", at: "02 Feb 2025 · 18:12 EAT", device: "MacBook Air M1 · Nairobi", location: "Kenya", result: "success" },
  { id: "la-03", at: "19 Jan 2025 · 23:47 EAT", device: "Unknown Android · Dubai", location: "UAE", result: "blocked" },
  { id: "la-04", at: "14 Jan 2025 · 11:22 EAT", device: "Chrome OS tablet · Eldoret", location: "Kenya", result: "success" },
  { id: "la-05", at: "09 Jan 2025 · 16:04 EAT", device: "Huawei P30 · Kisumu", location: "Kenya", result: "success" },
  { id: "la-06", at: "04 Jan 2025 · 06:31 EAT", device: "Unknown browser · Amsterdam", location: "Netherlands", result: "blocked" },
  { id: "la-07", at: "28 Dec 2024 · 20:15 EAT", device: "Windows PC · Kakamega", location: "Kenya", result: "success" },
  { id: "la-08", at: "21 Dec 2024 · 19:18 EAT", device: "Infinix Hot 30 · Nakuru", location: "Kenya", result: "success" },
  { id: "la-09", at: "14 Dec 2024 · 13:40 EAT", device: "iPad 9th gen · Nairobi", location: "Kenya", result: "success" },
  { id: "la-10", at: "02 Dec 2024 · 07:55 EAT", device: "Unknown Android · Doha", location: "Qatar", result: "blocked" },
];

export const consentLog: ConsentRecord[] = [
  { id: "cs-01", purpose: "Identity verification (KYC)", basis: "Contract performance", granted: "22 Jun 2024 · 09:20 EAT", status: "granted", scope: "National ID, selfie, phone ownership" },
  { id: "cs-02", purpose: "Job matching & employer sharing", basis: "Contract performance", granted: "22 Jun 2024 · 09:22 EAT", status: "granted", scope: "CV, skills, county, salary expectation" },
  { id: "cs-03", purpose: "Credit assessment for cover loans", basis: "Legitimate interest", granted: "22 Jun 2024 · 09:25 EAT", status: "granted", scope: "Repayment history, expense estimates" },
  { id: "cs-04", purpose: "WhatsApp case comms", basis: "Consent", granted: "02 Jan 2025 · 08:10 EAT", status: "granted", scope: "Phone number, thread content" },
  { id: "cs-05", purpose: "Marketing broadcasts", basis: "Consent", granted: "18 Nov 2024 · 12:00 EAT", status: "withdrawn", scope: "New job alerts and offers" },
  { id: "cs-06", purpose: "Document vault storage", basis: "Contract performance", granted: "22 Jun 2024 · 09:30 EAT", status: "granted", scope: "Passport, contracts, medical" },
  { id: "cs-07", purpose: "SOS location sharing", basis: "Vital interest", granted: "14 Nov 2024 · 22:38 EAT", status: "granted", scope: "GPS at the moment of an incident" },
  { id: "cs-08", purpose: "Referral programme", basis: "Consent", granted: "10 Oct 2024 · 15:05 EAT", status: "granted", scope: "Name and referral code only" },
  { id: "cs-09", purpose: "Training & skills profiling", basis: "Consent", granted: "03 Aug 2024 · 10:45 EAT", status: "expired", scope: "Skills assessment results" },
  { id: "cs-10", purpose: "Employer background checks", basis: "Legitimate interest", granted: "22 Jun 2024 · 09:35 EAT", status: "granted", scope: "Employer references and licences" },
];

export const integrations: Integration[] = [
  { id: "in-01", name: "M-Pesa", category: "Payments", icon: "bi-phone", status: "connected", detail: "Paybill 400200 · account WM-0081 · STK push enabled", lastSync: "02 Feb 2025 · 08:05 EAT", primary: true },
  { id: "in-02", name: "Equity Bank virtual account", category: "Banking", icon: "bi-bank", status: "connected", detail: "Virtual account 2201••••4190 · salary redirect ready", lastSync: "02 Feb 2025 · 07:30 EAT" },
  { id: "in-03", name: "WhatsApp Business", category: "Messaging", icon: "bi-whatsapp", status: "simulated", detail: "Pairing pending an OTP to +254 711 000 111", lastSync: "01 Feb 2025 · 18:20 EAT" },
  { id: "in-04", name: "Airtel Money", category: "Payments", icon: "bi-phone-vibrate", status: "pending", detail: "Number captured, KYC match in progress", lastSync: "28 Jan 2025 · 12:10 EAT" },
  { id: "in-05", name: "Google Drive", category: "Documents", icon: "bi-google", status: "simulated", detail: "Vault export pairing · no folder connected in this build", lastSync: "21 Jan 2025 · 09:00 EAT" },
  { id: "in-06", name: "KCB Bank", category: "Banking", icon: "bi-bank", status: "disconnected", detail: "Used for the 2024 Kakamega role · reconnect for statements", lastSync: "14 Oct 2024 · 09:40 EAT" },
  { id: "in-07", name: "Africa's Talking SMS", category: "Messaging", icon: "bi-chat-left-text", status: "connected", detail: "Transactional SMS routing +254 7•• ••• •78", lastSync: "02 Feb 2025 · 08:05 EAT" },
  { id: "in-08", name: "Certified e-sign provider", category: "Contracts", icon: "bi-vector-pen", status: "pending", detail: "Phase 2 · simulated signatures in the current build", lastSync: "Not connected" },
  { id: "in-09", name: "Equity Paybill 247247", category: "Payments", icon: "bi-cash-stack", status: "connected", detail: "Alternate SOS fund contribution route", lastSync: "31 Jan 2025 · 08:15 EAT" },
  { id: "in-10", name: "Kenya Consulate, Riyadh", category: "Safety", icon: "bi-buildings", status: "simulated", detail: "Consular notification only · test route in this build", lastSync: "02 Feb 2025 · 19:12 EAT" },
];

export const auditTrail: AuditEntry[] = [
  { id: "au-01", at: "02 Feb 2025 · 19:04 EAT", actor: "Oscar Kipkania", action: "Signed in", detail: "Tecno Camon 20 · Bungoma · OTP verified" },
  { id: "au-02", at: "02 Feb 2025 · 08:05 EAT", actor: "System", action: "SOS fund contribution", detail: "KES 1,500 via M-Pesa Paybill 400200" },
  { id: "au-03", at: "01 Feb 2025 · 18:20 EAT", actor: "Oscar Kipkania", action: "Notification channel changed", detail: "Repayment reminders → SMS + Email" },
  { id: "au-04", at: "28 Jan 2025 · 12:10 EAT", actor: "Oscar Kipkania", action: "Airtel Money added", detail: "Pending KYC match" },
  { id: "au-05", at: "24 Jan 2025 · 09:02 EAT", actor: "WORKMO", action: "Security review", detail: "Unknown device blocked from Dubai" },
  { id: "au-06", at: "21 Jan 2025 · 09:00 EAT", actor: "Oscar Kipkania", action: "Data export requested", detail: "ZIP export · SIMULATED in this build" },
  { id: "au-07", at: "19 Jan 2025 · 23:47 EAT", actor: "System", action: "Login blocked", detail: "Unknown Android · Dubai · wrong PIN" },
  { id: "au-08", at: "14 Jan 2025 · 11:22 EAT", actor: "Oscar Kipkania", action: "Wallet PIN changed", detail: "Admin co-sign applied · 4-eyes complete" },
  { id: "au-09", at: "09 Jan 2025 · 16:04 EAT", actor: "Oscar Kipkania", action: "Appearance changed", detail: "Density set to compact" },
  { id: "au-10", at: "02 Jan 2025 · 08:10 EAT", actor: "Oscar Kipkania", action: "WhatsApp consent granted", detail: "Case comms via WhatsApp" },
  { id: "au-11", at: "21 Dec 2024 · 19:18 EAT", actor: "System", action: "Recovery code used", detail: "Code WM-2E93-8B07 consumed" },
  { id: "au-12", at: "14 Dec 2024 · 13:40 EAT", actor: "Oscar Kipkania", action: "2FA re-enrolled", detail: "Authenticator app · TOTP 30s" },
];

export const appearanceOptions = {
  themes: [
    { key: "light", label: "Light", icon: "bi-sun" },
    { key: "dark", label: "Dark", icon: "bi-moon-stars" },
    { key: "system", label: "System", icon: "bi-circle-half" },
  ],
  densities: [
    { key: "comfortable", label: "Comfortable", detail: "More breathing room" },
    { key: "compact", label: "Compact", detail: "More rows per screen" },
  ],
  motion: [
    { key: "full", label: "Full motion", detail: "Count-ups, reveals and hovers" },
    { key: "reduced", label: "Reduce motion", detail: "Snap counts, no glow animation" },
  ],
  languages: ["English (EN)", "Kiswahili (SW)", "English + Kiswahili"],
  dashboards: ["Jobs & Services", "Financial", "Recruiter", "Admin"],
  timezones: ["Africa/Nairobi (EAT, UTC+3)", "Africa/Kampala (EAT, UTC+3)", "Africa/Dar_es_Salaam (EAT, UTC+3)"],
  digests: ["Off", "Daily digest", "Weekly digest"],
};

export const dangerActions = [
  { id: "dg-01", title: "Freeze my account", detail: "Pauses applications, disbursements and new loans. Your data stays safe and repayments continue.", icon: "bi-snow", tone: "--brand-warning", cta: "Request freeze" },
  { id: "dg-02", title: "Close my account", detail: "Irreversible. Requires OTP, your typed confirmation and an admin review with 7-day cooling off.", icon: "bi-trash3", tone: "--brand-danger", cta: "Start closure" },
  { id: "dg-03", title: "Revoke all sessions", detail: "Signs out every device including this one. Use if you suspect anyone has your password.", icon: "bi-box-arrow-right", tone: "--brand-sos", cta: "Revoke sessions" },
  { id: "dg-04", title: "Withdraw marketing consent", detail: "Stops offers and job broadcasts. Essential service messages continue.", icon: "bi-megaphone", tone: "--brand-info", cta: "Withdraw consent" },
];

export const privacyFacts = [
  { label: "Data controller", value: "WORKMO Ltd · Nairobi, Kenya" },
  { label: "Legal basis", value: "Contract, consent, legitimate interest, vital interest" },
  { label: "Retention", value: "7 years for finance and SOS records" },
  { label: "Authority", value: "ODPC · Kenya Data Protection Act 2019" },
  { label: "Encryption", value: "TLS 1.3 in transit · AES-256 at rest (Phase 2)" },
  { label: "Sub-processors", value: "Africa's Talking, Safaricom M-Pesa, Equity Bank" },
];

export type AppearanceOptions = {
  themes: { key: string; label: string; icon: string }[];
  densities: { key: string; label: string; detail: string }[];
  motion: { key: string; label: string; detail: string }[];
  languages: string[];
  dashboards: string[];
  timezones: string[];
  digests: string[];
};
