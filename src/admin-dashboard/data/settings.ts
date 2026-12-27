/**
 * WORKMO · AD-15 mock datasets — Org profile, 10 §3 integration adapters,
 * automation jobs & BullMQ queue, feature flags, platform caps, SOS tiers,
 * inbound webhook docs, outbound webhooks, deliveries, and config audit trail.
 * Kenyan entities, counties, paybills, KES amounts, EAT (UTC+3) timestamps.
 */
import type { AuditEntry } from "./mock";

export interface OfficeLocation {
  id: string;
  city: string;
  county: string;
  label: string;
  address: string;
  phone: string;
  lead: string;
  hours: string;
  isHq?: boolean;
}

export interface OrgProfile {
  legalName: string;
  tradingName: string;
  registrationNo: string;
  neaLicense: string;
  neaExpiry: string;
  kraPin: string;
  odpcReg: string;
  timezone: string;
  currency: string;
  supportPhone: string;
  sosHotline: string;
  email: string;
  website: string;
  tagline: string;
  updatedAt: string;
  updatedBy: string;
}

export type IntegrationCategory = "money" | "messaging" | "docs";
export type IntegrationStatus = "ready-ui" | "configured" | "connected" | "error" | "revoked";

export interface IntegrationCredentialField {
  key: string;
  label: string;
  masked: string;
  secret: boolean;
}

export interface IntegrationAdapter {
  id:
    | "mpesa"
    | "airtel"
    | "bank-eft"
    | "virtual-account"
    | "sms-at"
    | "whatsapp"
    | "email-resend"
    | "esign"
    | "employer-feed"
    | "sos-dispatch";
  label: string;
  vendor: string;
  category: IntegrationCategory;
  capabilities: string[];
  matrix: {
    moneyIn: string;
    moneyOut: string;
    transfer: string;
    messaging: string;
    docs: string;
  };
  description: string;
  status: IntegrationStatus;
  icon: string;
  tone: "blue" | "gold" | "green" | "purple" | "red" | "navy";
  moneyTouching: boolean;
  environment: "sandbox-sim";
  latencyMs: number;
  lastCheckedAt: string;
  lastRotatedAt: string;
  endpointUrl: string;
  credentials: IntegrationCredentialField[];
  webhookPath?: string;
}

export interface AutomationJob {
  id: string;
  name: string;
  queue: string;
  cron: string;
  scheduleLabel: string;
  description: string;
  category: "finance" | "verification" | "recruiters" | "comms" | "compliance" | "sos";
  status: "active" | "paused";
  lastRunAt: string;
  lastOutcome: "ok" | "warning" | "failed";
  nextRunAt: string;
  runsToday: number;
  avgDurationMs: number;
  retries: number;
}

export interface QueueItem {
  id: string;
  jobName: string;
  queue: string;
  state: "waiting" | "active" | "completed" | "failed";
  payloadSummary: string;
  enqueuedAt: string;
  attempts: number;
  error?: string;
}

export interface FeatureFlag {
  key: string;
  label: string;
  group: "core" | "contracts" | "finance" | "ops";
  description: string;
  enabled: boolean;
  sensitive: boolean;
  updatedAt: string;
  updatedBy: string;
}

export interface PlatformCap {
  key: string;
  label: string;
  description: string;
  value: number;
  unit: "KES" | "count" | "months" | "msgs/day";
  min: number;
  max: number;
  moneyTouching: boolean;
  updatedAt: string;
  updatedBy: string;
}

export interface SosTier {
  id: "bronze" | "silver" | "gold";
  name: string;
  regionScope: string;
  monthlyKes: number;
  coverageCapKes: number;
  cadence: "monthly" | "bi-weekly";
  enrolled: number;
  includes: string;
}

export interface AppearancePrefs {
  theme: "light" | "dark" | "system";
  language: "en-KE" | "sw-KE";
  density: "comfortable" | "compact";
  dateFormat: "DD MMM YYYY" | "YYYY-MM-DD";
  displayCurrency: "KES" | "USD" | "SAR" | "AED" | "EUR" | "GBP" | "JPY" | "CAD";
  updatedAt: string;
}

export interface InboundWebhookDoc {
  id: string;
  name: string;
  integration: string;
  method: "POST";
  path: string;
  signatureHeader: string;
  effect: string;
  samplePayload: string;
}

export interface OutboundWebhook {
  id: string;
  name: string;
  url: string;
  events: string[];
  status: "active" | "paused" | "failing";
  secretMasked: string;
  timeoutMs: number;
  retries: number;
  lastStatus?: number;
  lastLatencyMs?: number;
  lastFiredAt?: string;
  successRate: number;
  createdBy: string;
  createdAt: string;
}

export interface WebhookDelivery {
  id: string;
  webhookId: string;
  event: string;
  statusCode: number;
  latencyMs: number;
  at: string;
  requestId: string;
  responseNote: string;
}

export const INITIAL_ORG: OrgProfile = {
  legalName: "WORKMO Kenya Limited",
  tradingName: "WORKMO",
  registrationNo: "PVT-K9X82M4",
  neaLicense: "NEA-KE-2024-01842",
  neaExpiry: "2027-06-30",
  kraPin: "P052184930Q",
  odpcReg: "ODPC-DC-2024-09114",
  timezone: "Africa/Nairobi (EAT, UTC+3)",
  currency: "KES",
  supportPhone: "+254 709 442 000",
  sosHotline: "0800 723 400",
  email: "hello@workmo.co.ke",
  website: "https://workmo.co.ke",
  tagline: "Work Now · Pay Later · Go Further",
  updatedAt: "2026-02-12T10:15:00+03:00",
  updatedBy: "Achieng' Kamau",
};

export const INITIAL_OFFICES: OfficeLocation[] = [
  { id: "WM-OFF-01", city: "Nairobi", county: "Nairobi", label: "Headquarters", address: "4th Floor, Delta Corner, Westlands", phone: "+254 709 442 000", lead: "Achieng' Kamau", hours: "Mon–Fri 07:30–18:00 EAT · Sat 08:30–13:00", isHq: true },
  { id: "WM-OFF-02", city: "Mombasa", county: "Mombasa", label: "Coast Desk", address: "2nd Floor, City Mall Wing B, Nyali", phone: "+254 709 442 020", lead: "Rehema Milimo", hours: "Mon–Fri 08:00–17:00 EAT" },
  { id: "WM-OFF-03", city: "Kisumu", county: "Kisumu", label: "Nyanza Hub", address: "Mega Plaza East, Oginga Odinga St", phone: "+254 709 442 030", lead: "Oscar Kipkania", hours: "Mon–Fri 08:00–17:00 EAT" },
  { id: "WM-OFF-04", city: "Eldoret", county: "Uasin Gishu", label: "Rift Valley Desk", address: "3rd Floor, Zion Mall, Uganda Rd", phone: "+254 709 442 040", lead: "Faith Chebet", hours: "Mon–Fri 08:00–17:00 EAT" },
  { id: "WM-OFF-05", city: "Kakamega", county: "Kakamega", label: "Western Intake", address: "Holden Mall, Suite 14, Kenyatta Ave", phone: "+254 709 442 050", lead: "Collins Kiprop", hours: "Mon–Fri 08:00–16:30 EAT" },
];

export const INITIAL_INTEGRATIONS: IntegrationAdapter[] = [
  {
    id: "mpesa",
    label: "M-Pesa Daraja",
    vendor: "Safaricom PLC",
    category: "money",
    capabilities: ["STK Push", "B2C Payout", "B2B Paybill", "webhook-in"],
    matrix: { moneyIn: "STK", moneyOut: "B2C", transfer: "B2B", messaging: "—", docs: "—" },
    description: "STK Push repayment collection, B2C loan & recruiter disbursements, and B2B partner settlements.",
    status: "configured",
    icon: "bi-phone-fill",
    tone: "green",
    moneyTouching: true,
    environment: "sandbox-sim",
    latencyMs: 184,
    lastCheckedAt: "2026-02-18T09:15:00+03:00",
    lastRotatedAt: "2026-01-15T11:00:00+03:00",
    endpointUrl: "https://sandbox.safaricom.co.ke/mpesa",
    webhookPath: "/api/webhooks/mpesa/stk",
    credentials: [
      { key: "shortcode", label: "Paybill Shortcode", masked: "400200", secret: false },
      { key: "consumer_key", label: "Consumer Key", masked: "drj_live_••••8f2a", secret: true },
      { key: "consumer_secret", label: "Consumer Secret", masked: "••••••••••••••••", secret: true },
      { key: "passkey", label: "LNM Passkey", masked: "bfb279••••341c", secret: true },
    ],
  },
  {
    id: "airtel",
    label: "Airtel Money",
    vendor: "Airtel Kenya",
    category: "money",
    capabilities: ["Collection", "Disbursement"],
    matrix: { moneyIn: "Yes", moneyOut: "Yes", transfer: "—", messaging: "—", docs: "—" },
    description: "Secondary mobile-money collection and disbursement rail for Airtel subscribers.",
    status: "ready-ui",
    icon: "bi-reception-4",
    tone: "red",
    moneyTouching: true,
    environment: "sandbox-sim",
    latencyMs: 242,
    lastCheckedAt: "2026-02-18T08:40:00+03:00",
    lastRotatedAt: "2025-12-20T09:30:00+03:00",
    endpointUrl: "https://openapiuat.airtel.africa",
    credentials: [
      { key: "client_id", label: "Client ID", masked: "am_ke_••••491b", secret: false },
      { key: "client_secret", label: "Client Secret", masked: "••••••••••••••••", secret: true },
    ],
  },
  {
    id: "bank-eft",
    label: "Bank EFT / RTGS",
    vendor: "KCB · Equity · Co-op · NCBA",
    category: "money",
    capabilities: ["EFT Batch", "RTGS Wire", "Reconcile"],
    matrix: { moneyIn: "—", moneyOut: "Yes", transfer: "Wire", messaging: "—", docs: "—" },
    description: "Kenyan bank clearing rails (KCB 522522, Equity 247247, Co-op 400200, NCBA 885100).",
    status: "configured",
    icon: "bi-bank2",
    tone: "navy",
    moneyTouching: true,
    environment: "sandbox-sim",
    latencyMs: 312,
    lastCheckedAt: "2026-02-18T09:00:00+03:00",
    lastRotatedAt: "2026-01-22T14:10:00+03:00",
    endpointUrl: "https://api.partner-clearing.co.ke/v2",
    credentials: [
      { key: "equity_paybill", label: "Equity Settlement", masked: "247247 · ••••7890", secret: false },
      { key: "kcb_paybill", label: "KCB Settlement", masked: "522522 · ••••2345", secret: false },
      { key: "ncba_paybill", label: "NCBA SOS Escrow", masked: "885100 · ••••9012", secret: false },
      { key: "mtls_thumb", label: "mTLS Cert Fingerprint", masked: "sha256:9e4b••••11d0", secret: true },
    ],
  },
  {
    id: "virtual-account",
    label: "Virtual Bank Accounts",
    vendor: "Partner Bank API",
    category: "money",
    capabilities: ["Deposit", "Transfer Out", "Salary In", "webhook-in"],
    matrix: { moneyIn: "Dep", moneyOut: "Out", transfer: "Xfer", messaging: "—", docs: "—" },
    description: "Per-worker virtual holding accounts for wallet balances, abroad salary inflows, and repayments.",
    status: "configured",
    icon: "bi-wallet2",
    tone: "blue",
    moneyTouching: true,
    environment: "sandbox-sim",
    latencyMs: 196,
    lastCheckedAt: "2026-02-18T09:10:00+03:00",
    lastRotatedAt: "2026-01-10T08:00:00+03:00",
    endpointUrl: "https://va-sandbox.partnerbank.co.ke/v1",
    webhookPath: "/api/webhooks/virtual/:acct",
    credentials: [
      { key: "pool_iban", label: "Master Pool Account", masked: "KE44 •••• 0019 8821", secret: false },
      { key: "api_key", label: "API Key", masked: "va_sim_••••77c4", secret: true },
    ],
  },
  {
    id: "sms-at",
    label: "Africa's Talking SMS",
    vendor: "Africa's Talking Ltd",
    category: "messaging",
    capabilities: ["OTP", "Transactional", "Bulk SMS", "SOS"],
    matrix: { moneyIn: "—", moneyOut: "—", transfer: "—", messaging: "SMS+OTP", docs: "—" },
    description: "Kenya-first SMS gateway for login OTPs, repayment nudges, recruiter alerts, and SOS fanout.",
    status: "configured",
    icon: "bi-chat-dots-fill",
    tone: "gold",
    moneyTouching: false,
    environment: "sandbox-sim",
    latencyMs: 138,
    lastCheckedAt: "2026-02-18T09:22:00+03:00",
    lastRotatedAt: "2026-02-01T10:00:00+03:00",
    endpointUrl: "https://api.sandbox.africastalking.com/version1",
    credentials: [
      { key: "username", label: "Username", masked: "workmo-ke", secret: false },
      { key: "sender_id", label: "Sender ID", masked: "WORKMO", secret: false },
      { key: "api_key", label: "API Key", masked: "atsk_••••3a9e", secret: true },
    ],
  },
  {
    id: "whatsapp",
    label: "WhatsApp Cloud API",
    vendor: "Meta Business",
    category: "messaging",
    capabilities: ["Templates", "1:1 Chat", "Media", "webhook-in"],
    matrix: { moneyIn: "—", moneyOut: "—", transfer: "—", messaging: "Tmpl", docs: "—" },
    description: "Primary channel for workers abroad (Gulf/Europe) — templates, case chat, and SOS replies.",
    status: "configured",
    icon: "bi-whatsapp",
    tone: "green",
    moneyTouching: false,
    environment: "sandbox-sim",
    latencyMs: 164,
    lastCheckedAt: "2026-02-18T09:20:00+03:00",
    lastRotatedAt: "2026-01-28T15:40:00+03:00",
    endpointUrl: "https://graph.facebook.com/v21.0",
    credentials: [
      { key: "phone_id", label: "Phone Number ID", masked: "+254 700 000 100", secret: false },
      { key: "waba_id", label: "WABA ID", masked: "104829••••773", secret: false },
      { key: "access_token", label: "System Token", masked: "EAAG••••9x2Q", secret: true },
    ],
  },
  {
    id: "email-resend",
    label: "Resend Email",
    vendor: "Resend Inc.",
    category: "messaging",
    capabilities: ["Statements", "Contracts", "Digests"],
    matrix: { moneyIn: "—", moneyOut: "—", transfer: "—", messaging: "Email", docs: "—" },
    description: "Transactional email for monthly statements, offer letters, scheduled reports, and audit packs.",
    status: "configured",
    icon: "bi-envelope-fill",
    tone: "purple",
    moneyTouching: false,
    environment: "sandbox-sim",
    latencyMs: 118,
    lastCheckedAt: "2026-02-18T09:25:00+03:00",
    lastRotatedAt: "2026-02-04T09:00:00+03:00",
    endpointUrl: "https://api.resend.com",
    credentials: [
      { key: "from_domain", label: "Verified Domain", masked: "notifications@workmo.co.ke", secret: false },
      { key: "api_key", label: "API Key", masked: "re_••••5k8P", secret: true },
    ],
  },
  {
    id: "esign",
    label: "E-Sign Service",
    vendor: "WORKMO Sign Adapter",
    category: "docs",
    capabilities: ["Sign Pad", "Audit Hash", "webhook-in"],
    matrix: { moneyIn: "—", moneyOut: "—", transfer: "—", messaging: "—", docs: "Sign" },
    description: "Electronic signing for employment, repayment, endowment, sponsor, and recruiter contracts.",
    status: "ready-ui",
    icon: "bi-vector-pen",
    tone: "purple",
    moneyTouching: false,
    environment: "sandbox-sim",
    latencyMs: 205,
    lastCheckedAt: "2026-02-18T08:50:00+03:00",
    lastRotatedAt: "2025-12-12T12:00:00+03:00",
    endpointUrl: "https://sign-adapter.workmo.co.ke/v1",
    webhookPath: "/api/webhooks/esign/:doc",
    credentials: [
      { key: "hmac_secret", label: "Signing Secret", masked: "esg_••••2c0f", secret: true },
    ],
  },
  {
    id: "employer-feed",
    label: "Employer Job Feeds",
    vendor: "Partner RSS / JSON Ingest",
    category: "docs",
    capabilities: ["RSS Ingest", "API Sync", "webhook-in"],
    matrix: { moneyIn: "—", moneyOut: "—", transfer: "—", messaging: "—", docs: "Ingest" },
    description: "Verified partner employer feeds across Gulf, Europe, UK, Canada, Japan, and local Kenya.",
    status: "ready-ui",
    icon: "bi-briefcase-fill",
    tone: "blue",
    moneyTouching: false,
    environment: "sandbox-sim",
    latencyMs: 289,
    lastCheckedAt: "2026-02-18T08:30:00+03:00",
    lastRotatedAt: "2026-01-05T10:15:00+03:00",
    endpointUrl: "https://feeds.workmo.co.ke/ingest",
    webhookPath: "/api/webhooks/employer/:feed",
    credentials: [
      { key: "ingest_token", label: "Bearer Token", masked: "feed_••••88a1", secret: true },
    ],
  },
  {
    id: "sos-dispatch",
    label: "SOS Dispatch Bus",
    vendor: "Internal + Consulate Bridge",
    category: "messaging",
    capabilities: ["Fanout", "Agent Ack", "BroadcastChannel", "webhook-in"],
    matrix: { moneyIn: "—", moneyOut: "—", transfer: "—", messaging: "Fanout", docs: "—" },
    description: "Emergency bus fanning out SOS alerts to ops, agents, emergency contacts, and consulate refs.",
    status: "configured",
    icon: "bi-exclamation-octagon-fill",
    tone: "red",
    moneyTouching: false,
    environment: "sandbox-sim",
    latencyMs: 44,
    lastCheckedAt: "2026-02-18T09:40:00+03:00",
    lastRotatedAt: "2026-02-10T07:00:00+03:00",
    endpointUrl: "wss://sos-bus.workmo.co.ke/v1",
    webhookPath: "/api/webhooks/sos/:incident",
    credentials: [
      { key: "bus_key", label: "Bus Auth Key", masked: "sos_••••19d4", secret: true },
    ],
  },
];

export const INITIAL_AUTOMATIONS: AutomationJob[] = [
  { id: "WM-AUT-001", name: "Auto-Collection STK Push", queue: "finance-collect", cron: "0 8 * * *", scheduleLabel: "Daily · 08:00 EAT", description: "Triggers M-Pesa STK Push prompts for loan & advance instalments due today.", category: "finance", status: "active", lastRunAt: "2026-02-18T08:00:00+03:00", lastOutcome: "ok", nextRunAt: "2026-02-19T08:00:00+03:00", runsToday: 1, avgDurationMs: 4200, retries: 0 },
  { id: "WM-AUT-002", name: "Verification SLA Reminders", queue: "verify-nudge", cron: "0 */4 * * *", scheduleLabel: "Every 4 hrs (07–19 EAT)", description: "Nudges verification admins and workers with missing documents past 24h.", category: "verification", status: "active", lastRunAt: "2026-02-18T07:00:00+03:00", lastOutcome: "ok", nextRunAt: "2026-02-18T11:00:00+03:00", runsToday: 2, avgDurationMs: 1650, retries: 0 },
  { id: "WM-AUT-003", name: "Monthly Statement Generator", queue: "statements", cron: "0 6 1 * *", scheduleLabel: "1st of month · 06:00 EAT", description: "Generates PDF/JSON wallet & loan statements and emails via Resend.", category: "finance", status: "active", lastRunAt: "2026-02-01T06:00:00+03:00", lastOutcome: "ok", nextRunAt: "2026-03-01T06:00:00+03:00", runsToday: 0, avgDurationMs: 18400, retries: 0 },
  { id: "WM-AUT-004", name: "Recruiter Monthly Payout Run", queue: "commissions", cron: "0 16 28 * *", scheduleLabel: "28th of month · 16:00 EAT", description: "Batches approved recurring & referral commissions for monthly-elected recruiters.", category: "recruiters", status: "active", lastRunAt: "2026-01-28T16:00:00+03:00", lastOutcome: "ok", nextRunAt: "2026-02-28T16:00:00+03:00", runsToday: 0, avgDurationMs: 6320, retries: 0 },
  { id: "WM-AUT-005", name: "Broadcast Digest Fanout", queue: "comms-fanout", cron: "30 9 * * 1,4", scheduleLabel: "Mon & Thu · 09:30 EAT", description: "Delivers scheduled job digests respecting quiet hours (20:00–07:00 EAT).", category: "comms", status: "active", lastRunAt: "2026-02-16T09:30:00+03:00", lastOutcome: "ok", nextRunAt: "2026-02-19T09:30:00+03:00", runsToday: 0, avgDurationMs: 5110, retries: 0 },
  { id: "WM-AUT-006", name: "Virtual Account Reconciliation", queue: "ledger-recon", cron: "0 7,19 * * *", scheduleLabel: "Twice daily · 07:00 / 19:00", description: "Matches partner-bank virtual account statements against double-entry ledger.", category: "finance", status: "active", lastRunAt: "2026-02-18T07:00:00+03:00", lastOutcome: "ok", nextRunAt: "2026-02-18T19:00:00+03:00", runsToday: 1, avgDurationMs: 2890, retries: 0 },
  { id: "WM-AUT-007", name: "SOS Abroad Check-In Ping", queue: "sos-ops", cron: "0 7,17 * * *", scheduleLabel: "Daily · 07:00 / 17:00 EAT", description: "Sends WhatsApp/SMS welfare ping to workers in active SOS watch zones.", category: "sos", status: "active", lastRunAt: "2026-02-18T07:00:00+03:00", lastOutcome: "ok", nextRunAt: "2026-02-18T17:00:00+03:00", runsToday: 1, avgDurationMs: 920, retries: 0 },
  { id: "WM-AUT-008", name: "KYC & Passport Expiry Scanner", queue: "compliance", cron: "15 6 * * *", scheduleLabel: "Daily · 06:15 EAT", description: "Flags passports, medicals, and police clearances expiring within 60 days.", category: "compliance", status: "active", lastRunAt: "2026-02-18T06:15:00+03:00", lastOutcome: "warning", nextRunAt: "2026-02-19T06:15:00+03:00", runsToday: 1, avgDurationMs: 3140, retries: 1 },
  { id: "WM-AUT-009", name: "Employer Feed Sync", queue: "jobs-ingest", cron: "0 */6 * * *", scheduleLabel: "Every 6 hrs", description: "Pulls newly published vacancies from vetted Gulf & Europe employer feeds.", category: "comms", status: "paused", lastRunAt: "2026-02-17T18:00:00+03:00", lastOutcome: "failed", nextRunAt: "2026-02-18T12:00:00+03:00", runsToday: 0, avgDurationMs: 7450, retries: 3 },
  { id: "WM-AUT-010", name: "DPA Retention & Hold Audit", queue: "compliance", cron: "0 5 * * 0", scheduleLabel: "Sundays · 05:00 EAT", description: "Verifies 7-year retention tags and skips items under active legal hold.", category: "compliance", status: "active", lastRunAt: "2026-02-15T05:00:00+03:00", lastOutcome: "ok", nextRunAt: "2026-02-22T05:00:00+03:00", runsToday: 0, avgDurationMs: 2210, retries: 0 },
];

export const INITIAL_QUEUE: QueueItem[] = [
  { id: "BQ-4401", jobName: "Verification SLA Reminders", queue: "verify-nudge", state: "waiting", payloadSummary: "24 applications in verifying state", enqueuedAt: "2026-02-18T09:40:00+03:00", attempts: 0 },
  { id: "BQ-4402", jobName: "SOS Abroad Check-In Ping", queue: "sos-ops", state: "active", payloadSummary: "42 Riyadh & Dubai watch-zone workers", enqueuedAt: "2026-02-18T09:41:00+03:00", attempts: 1 },
  { id: "BQ-4399", jobName: "Auto-Collection STK Push", queue: "finance-collect", state: "completed", payloadSummary: "38 instalments · KES 412,500 prompted", enqueuedAt: "2026-02-18T08:00:00+03:00", attempts: 1 },
  { id: "BQ-4398", jobName: "Virtual Account Reconciliation", queue: "ledger-recon", state: "completed", payloadSummary: "483 accounts · variance KES 0", enqueuedAt: "2026-02-18T07:00:00+03:00", attempts: 1 },
  { id: "BQ-4397", jobName: "KYC & Passport Expiry Scanner", queue: "compliance", state: "completed", payloadSummary: "3 clearances flagged (<60 days)", enqueuedAt: "2026-02-18T06:15:00+03:00", attempts: 1 },
  { id: "BQ-4394", jobName: "Employer Feed Sync", queue: "jobs-ingest", state: "failed", payloadSummary: "Al Noor RSS endpoint timeout (SIM)", enqueuedAt: "2026-02-17T18:00:00+03:00", attempts: 3, error: "ETIMEDOUT after 5000ms (simulated)" },
  { id: "BQ-4391", jobName: "Broadcast Digest Fanout", queue: "comms-fanout", state: "completed", payloadSummary: "1,480 recipients · email + in-app", enqueuedAt: "2026-02-16T09:30:00+03:00", attempts: 1 },
  { id: "BQ-4388", jobName: "DPA Retention & Hold Audit", queue: "compliance", state: "completed", payloadSummary: "1,284 docs verified · 0 expired", enqueuedAt: "2026-02-15T05:00:00+03:00", attempts: 1 },
  { id: "BQ-4385", jobName: "Recruiter Monthly Payout Run", queue: "commissions", state: "completed", payloadSummary: "5 recruiters · KES 3,450 settled", enqueuedAt: "2026-01-31T16:00:00+03:00", attempts: 1 },
  { id: "BQ-4382", jobName: "Employer Feed Sync", queue: "jobs-ingest", state: "failed", payloadSummary: "Malformed salary field on 1 row", enqueuedAt: "2026-02-17T12:00:00+03:00", attempts: 2, error: "SchemaError: salaryNative missing" },
];

export const INITIAL_FLAGS: FeatureFlag[] = [
  { key: "enable_jobs", label: "Jobs Board & Applications", group: "core", description: "Exposes public & worker job listings, JobBag save, and apply flows.", enabled: true, sensitive: true, updatedAt: "2025-11-01T09:00:00+03:00", updatedBy: "Achieng' Kamau" },
  { key: "enable_local_first_cover", label: "Local First-Month Cover", group: "contracts", description: "Allows local Kenya hires to finance first-month expenses over 3 months.", enabled: true, sensitive: true, updatedAt: "2025-12-10T10:00:00+03:00", updatedBy: "Achieng' Kamau" },
  { key: "enable_advances", label: "Quick Advances", group: "finance", description: "Enables 1–3 month salary advances for active placed workers.", enabled: true, sensitive: true, updatedAt: "2026-01-08T11:30:00+03:00", updatedBy: "Daniel Korir" },
  { key: "enable_endowment", label: "Workmo Endowment", group: "contracts", description: "Opens free qualification-based endowment placement applications.", enabled: true, sensitive: false, updatedAt: "2026-01-14T09:15:00+03:00", updatedBy: "Susan Wafula" },
  { key: "enable_sponsored", label: "Sponsored Contracts", group: "contracts", description: "Allows third-party sponsors to fund worker placement costs after vetting.", enabled: true, sensitive: false, updatedAt: "2025-11-22T14:00:00+03:00", updatedBy: "Achieng' Kamau" },
  { key: "enable_sos_fund", label: "SOS Emergency Fund", group: "core", description: "Worker self-enrollment, tiered contributions, and repatriation claims.", enabled: true, sensitive: true, updatedAt: "2025-10-15T08:00:00+03:00", updatedBy: "Achieng' Kamau" },
  { key: "enable_esign", label: "Electronic Signing", group: "ops", description: "In-app e-sign pad with SHA-256 hash on employment & financing contracts.", enabled: true, sensitive: false, updatedAt: "2026-01-04T16:20:00+03:00", updatedBy: "Susan Wafula" },
  { key: "enable_recruiter_referrals", label: "Recruiter Referral Chain", group: "finance", description: "Credits KES 50/month per active client brought by referred recruiters.", enabled: true, sensitive: true, updatedAt: "2025-12-01T09:00:00+03:00", updatedBy: "Wanjiru Njoroge" },
  { key: "enable_whatsapp_2way", label: "WhatsApp Inbound Routing", group: "ops", description: "Routes inbound Gulf worker WhatsApp replies into AD-13 threads (Phase 2).", enabled: false, sensitive: false, updatedAt: "2026-02-02T12:00:00+03:00", updatedBy: "Achieng' Kamau" },
  { key: "enable_auto_reconcile", label: "Auto Ledger Reconciliation", group: "finance", description: "Automatically clears exact-match virtual account & M-Pesa statement rows.", enabled: true, sensitive: true, updatedAt: "2026-01-19T08:45:00+03:00", updatedBy: "Daniel Korir" },
];

export const INITIAL_CAPS: PlatformCap[] = [
  { key: "MAX_LOANS_PER_CLIENT", label: "Max concurrent loans / client", description: "Maximum active placement loans a single member can carry simultaneously.", value: 2, unit: "count", min: 1, max: 5, moneyTouching: true, updatedAt: "2025-12-01T09:00:00+03:00", updatedBy: "Daniel Korir" },
  { key: "MAX_ADVANCE_AMOUNT", label: "Max quick advance amount", description: "Hard ceiling for any single 1–3 month worker salary advance.", value: 25000, unit: "KES", min: 2000, max: 150000, moneyTouching: true, updatedAt: "2026-01-18T10:20:00+03:00", updatedBy: "Daniel Korir" },
  { key: "RECRUITER_PER_HEAD_KES", label: "Recruiter per-head bonus", description: "Credited immediately when a recruited lead transitions to solid status.", value: 500, unit: "KES", min: 100, max: 5000, moneyTouching: true, updatedAt: "2025-10-10T09:00:00+03:00", updatedBy: "Achieng' Kamau" },
  { key: "RECRUITER_MONTHLY_RECURRING", label: "Recruiter monthly recurring", description: "Default monthly KES per abroad-active client on the recurring model.", value: 300, unit: "KES", min: 50, max: 3000, moneyTouching: true, updatedAt: "2025-10-10T09:00:00+03:00", updatedBy: "Achieng' Kamau" },
  { key: "REFERRAL_BONUS_KES", label: "Referral bonus / active client", description: "Recurring monthly bonus per active client brought by a referred recruiter.", value: 50, unit: "KES", min: 10, max: 1000, moneyTouching: true, updatedAt: "2025-10-10T09:00:00+03:00", updatedBy: "Achieng' Kamau" },
  { key: "LARGE_DISBURSEMENT_COSIGN_KES", label: "4-eyes disbursement threshold", description: "Disbursements above this amount require a distinct second approver.", value: 250000, unit: "KES", min: 25000, max: 2000000, moneyTouching: true, updatedAt: "2026-01-16T12:43:00+03:00", updatedBy: "Achieng' Kamau" },
  { key: "LOCAL_COVER_REPAY_MONTHS", label: "Local-cover repayment term", description: "Standard instalment duration for first-month local job expense cover.", value: 3, unit: "months", min: 1, max: 12, moneyTouching: true, updatedAt: "2025-11-05T09:00:00+03:00", updatedBy: "Daniel Korir" },
  { key: "SMS_DAILY_CAP", label: "Daily org SMS cap", description: "Circuit breaker preventing runaway Africa's Talking SMS spend.", value: 18000, unit: "msgs/day", min: 500, max: 200000, moneyTouching: false, updatedAt: "2026-02-17T18:10:00+03:00", updatedBy: "Susan Wafula" },
];

export const INITIAL_SOS_TIERS: SosTier[] = [
  { id: "bronze", name: "Bronze · Local", regionScope: "Kenya (all 47 counties)", monthlyKes: 250, coverageCapKes: 75000, cadence: "monthly", enrolled: 148, includes: "24/7 hotline, emergency transit, legal referral, medical triage" },
  { id: "silver", name: "Silver · Gulf", regionScope: "SA · AE · QA · OM · KW · BH", monthlyKes: 500, coverageCapKes: 280000, cadence: "monthly", enrolled: 112, includes: "All Bronze + repatriation ticket, safe-house stay, consulate liaison" },
  { id: "gold", name: "Gold · Global", regionScope: "Europe · UK · USA · CA · JP", monthlyKes: 900, coverageCapKes: 520000, cadence: "monthly", enrolled: 52, includes: "All Silver + medical evacuation, family support grant, charter priority" },
];

export const INITIAL_APPEARANCE: AppearancePrefs = {
  theme: "light",
  language: "en-KE",
  density: "comfortable",
  dateFormat: "DD MMM YYYY",
  displayCurrency: "KES",
  updatedAt: "2026-02-01T09:00:00+03:00",
};

export const FX_RATES = [
  { code: "KES", label: "Kenyan Shilling", rate: 1, symbol: "KES" },
  { code: "USD", label: "US Dollar", rate: 129.4, symbol: "$" },
  { code: "SAR", label: "Saudi Riyal", rate: 34.5, symbol: "SAR" },
  { code: "AED", label: "UAE Dirham", rate: 35.2, symbol: "AED" },
  { code: "EUR", label: "Euro", rate: 140.2, symbol: "€" },
  { code: "GBP", label: "British Pound", rate: 163.8, symbol: "£" },
  { code: "JPY", label: "Japanese Yen", rate: 0.86, symbol: "¥" },
  { code: "CAD", label: "Canadian Dollar", rate: 95.1, symbol: "C$" },
] as const;

export const INBOUND_WEBHOOK_DOCS: InboundWebhookDoc[] = [
  {
    id: "WM-IN-01",
    name: "M-Pesa STK Push Confirm",
    integration: "M-Pesa Daraja",
    method: "POST",
    path: "/api/webhooks/mpesa/stk",
    signatureHeader: "X-Safaricom-Signature",
    effect: "Marks repayment received, updates loan progress ring, posts double-entry ledger row, flashes UI row.",
    samplePayload: JSON.stringify({ CheckoutRequestID: "ws_CO_18022026094200", ResultCode: 0, Amount: 12500, MpesaReceiptNumber: "TK48LM90QW", PhoneNumber: "254715220841", AccountReference: "WM-LON-2026-0101" }, null, 2),
  },
  {
    id: "WM-IN-02",
    name: "Virtual Account Credit",
    integration: "Virtual Bank Accounts",
    method: "POST",
    path: "/api/webhooks/virtual/:acct",
    signatureHeader: "X-Workmo-Partner-HMAC",
    effect: "Credits worker wallet balance and auto-allocates to earliest overdue or current loan instalment if due.",
    samplePayload: JSON.stringify({ event: "virtual.credit", accountId: "WM-VAC-000101", amountKes: 85000, sender: "AL NOOR FACILITIES LLC", bankRef: "KCB-9941820", valueDate: "2026-02-18T09:10:00+03:00" }, null, 2),
  },
  {
    id: "WM-IN-03",
    name: "E-Sign Completed",
    integration: "E-Sign Service",
    method: "POST",
    path: "/api/webhooks/esign/:doc",
    signatureHeader: "X-Workmo-Sign-SHA256",
    effect: "Marks contract signed, stores SHA-256 hash & signer timestamp, advances application state to contracted.",
    samplePayload: JSON.stringify({ event: "esign.completed", requestId: "WM-ESG-2026-0123", memberId: "WM-MBR-0003", signedAt: "2026-02-18T09:20:00+03:00", sha256: "8f2100a9c4e7b2d1..." }, null, 2),
  },
  {
    id: "WM-IN-04",
    name: "Employer Feed Ingest",
    integration: "Employer Job Feeds",
    method: "POST",
    path: "/api/webhooks/employer/:feed",
    signatureHeader: "Authorization: Bearer <token>",
    effect: "Validates schema and ingests new partner vacancies into AD-3 Jobs Management as draft pending review.",
    samplePayload: JSON.stringify({ feed: "al-noor-sa", jobCode: "AN-2026-44", title: "Housekeeping Attendant", country: "Saudi Arabia", salaryNative: "2,200 SAR", positions: 12 }, null, 2),
  },
  {
    id: "WM-IN-05",
    name: "SOS Incident Acknowledge",
    integration: "SOS Dispatch Bus",
    method: "POST",
    path: "/api/webhooks/sos/:incident",
    signatureHeader: "X-Workmo-SOS-HMAC",
    effect: "Records field agent acknowledgement, updates ETA, appends timeline event, syncs active-incident banner.",
    samplePayload: JSON.stringify({ incidentId: "WM-SOS-2026-0093", agentId: "WM-ADM-013", status: "agent-dispatched", eta: "2026-02-21T14:00:00+03:00" }, null, 2),
  },
];

export const INITIAL_WEBHOOKS: OutboundWebhook[] = [
  { id: "WM-WH-001", name: "Treasury ERP Ledger Sink", url: "https://erp.workmo.co.ke/hooks/ledger", events: ["loan.disbursed", "repayment.received", "payout.settled"], status: "active", secretMasked: "whsec_••••4a91", timeoutMs: 5000, retries: 3, lastStatus: 200, lastLatencyMs: 142, lastFiredAt: "2026-02-18T09:15:00+03:00", successRate: 99.8, createdBy: "Daniel Korir", createdAt: "2025-09-12T10:00:00+03:00" },
  { id: "WM-WH-002", name: "SOS Ops Pager & Slack", url: "https://ops-relay.workmo.co.ke/hooks/sos", events: ["sos.incident", "sos.escalated", "sos.resolved"], status: "active", secretMasked: "whsec_••••8b20", timeoutMs: 3000, retries: 5, lastStatus: 200, lastLatencyMs: 68, lastFiredAt: "2026-02-18T07:55:00+03:00", successRate: 100, createdBy: "Farah Noor", createdAt: "2025-08-20T09:00:00+03:00" },
  { id: "WM-WH-003", name: "ODPC Compliance Archive", url: "https://vault-mirror.workmo.co.ke/hooks/audit", events: ["audit.export", "consent.withdrawn", "rbac.matrix-updated"], status: "active", secretMasked: "whsec_••••1c74", timeoutMs: 6000, retries: 3, lastStatus: 200, lastLatencyMs: 215, lastFiredAt: "2026-02-17T17:55:00+03:00", successRate: 99.4, createdBy: "Susan Wafula", createdAt: "2025-10-01T11:30:00+03:00" },
  { id: "WM-WH-004", name: "Recruiter Commission Webhook", url: "https://ground-bi.workmo.co.ke/hooks/commissions", events: ["commission.credit", "recruit.solid", "commission.clawback"], status: "active", secretMasked: "whsec_••••9d32", timeoutMs: 4000, retries: 3, lastStatus: 200, lastLatencyMs: 118, lastFiredAt: "2026-02-16T09:20:00+03:00", successRate: 98.9, createdBy: "Wanjiru Njoroge", createdAt: "2025-11-14T14:00:00+03:00" },
  { id: "WM-WH-005", name: "Partner Employer ATS Sync", url: "https://ats.alnoor.sa/webhooks/workmo", events: ["application.approved", "application.secured"], status: "failing", secretMasked: "whsec_••••5e08", timeoutMs: 5000, retries: 3, lastStatus: 503, lastLatencyMs: 5012, lastFiredAt: "2026-02-17T18:00:00+03:00", successRate: 76.2, createdBy: "Kevin Ochieng", createdAt: "2025-12-03T09:45:00+03:00" },
  { id: "WM-WH-006", name: "Analytics Warehouse Stream", url: "https://bi.workmo.co.ke/hooks/events", events: ["application.state", "loan.disbursed", "broadcast.sent"], status: "active", secretMasked: "whsec_••••7f61", timeoutMs: 5000, retries: 2, lastStatus: 202, lastLatencyMs: 94, lastFiredAt: "2026-02-18T08:30:00+03:00", successRate: 99.9, createdBy: "Achieng' Kamau", createdAt: "2025-07-18T08:30:00+03:00" },
  { id: "WM-WH-007", name: "E-Sign Document Mirror", url: "https://docs.workmo.co.ke/hooks/signed", events: ["document.signed", "template.published"], status: "active", secretMasked: "whsec_••••3a15", timeoutMs: 5000, retries: 3, lastStatus: 200, lastLatencyMs: 176, lastFiredAt: "2026-02-17T10:20:00+03:00", successRate: 99.5, createdBy: "Susan Wafula", createdAt: "2026-01-05T10:00:00+03:00" },
  { id: "WM-WH-008", name: "Gulf Horizon Offer Portal", url: "https://portal.gulfhorizon.ae/hooks/workmo", events: ["application.contracted", "application.abroad"], status: "paused", secretMasked: "whsec_••••6c49", timeoutMs: 5000, retries: 3, lastStatus: 200, lastLatencyMs: 310, lastFiredAt: "2026-02-09T14:20:00+03:00", successRate: 97.1, createdBy: "Kevin Ochieng", createdAt: "2026-01-12T15:15:00+03:00" },
  { id: "WM-WH-009", name: "SMS Delivery Fallback Relay", url: "https://comms.workmo.co.ke/hooks/dlr", events: ["broadcast.failed", "message.bounced"], status: "active", secretMasked: "whsec_••••2b83", timeoutMs: 3000, retries: 4, lastStatus: 200, lastLatencyMs: 82, lastFiredAt: "2026-02-16T12:10:00+03:00", successRate: 99.6, createdBy: "Achieng' Kamau", createdAt: "2025-11-28T13:00:00+03:00" },
  { id: "WM-WH-010", name: "External Auditor Read Feed", url: "https://audit-box.nairobi-cpa.co.ke/hooks/wm", events: ["report.exported", "audit.chain-verified"], status: "paused", secretMasked: "whsec_••••0d97", timeoutMs: 8000, retries: 2, lastStatus: 200, lastLatencyMs: 264, lastFiredAt: "2026-02-01T08:15:00+03:00", successRate: 100, createdBy: "Achieng' Kamau", createdAt: "2026-01-20T09:00:00+03:00" },
];

export const INITIAL_DELIVERIES: WebhookDelivery[] = [
  { id: "WD-7101", webhookId: "WM-WH-001", event: "repayment.received", statusCode: 200, latencyMs: 142, at: "2026-02-18T09:15:00+03:00", requestId: "req_91a8f2c0", responseNote: "OK · ledger synced" },
  { id: "WD-7100", webhookId: "WM-WH-006", event: "broadcast.sent", statusCode: 202, latencyMs: 94, at: "2026-02-18T08:30:00+03:00", requestId: "req_91a8e41b", responseNote: "Accepted" },
  { id: "WD-7099", webhookId: "WM-WH-002", event: "sos.escalated", statusCode: 200, latencyMs: 68, at: "2026-02-18T07:55:00+03:00", requestId: "req_91a8d109", responseNote: "Pager acknowledged" },
  { id: "WD-7098", webhookId: "WM-WH-005", event: "application.approved", statusCode: 503, latencyMs: 5012, at: "2026-02-17T18:00:00+03:00", requestId: "req_91a8c004", responseNote: "Upstream timeout (SIM)" },
  { id: "WD-7097", webhookId: "WM-WH-003", event: "consent.withdrawn", statusCode: 200, latencyMs: 215, at: "2026-02-17T17:55:00+03:00", requestId: "req_91a8b992", responseNote: "Archived" },
  { id: "WD-7096", webhookId: "WM-WH-007", event: "template.published", statusCode: 200, latencyMs: 176, at: "2026-02-17T10:20:00+03:00", requestId: "req_91a8a320", responseNote: "Mirrored v2.4" },
  { id: "WD-7095", webhookId: "WM-WH-009", event: "broadcast.failed", statusCode: 200, latencyMs: 82, at: "2026-02-16T12:10:00+03:00", requestId: "req_91a89441", responseNote: "Fallback triggered" },
  { id: "WD-7094", webhookId: "WM-WH-004", event: "commission.credit", statusCode: 200, latencyMs: 118, at: "2026-02-16T09:20:00+03:00", requestId: "req_91a88012", responseNote: "OK" },
  { id: "WD-7093", webhookId: "WM-WH-008", event: "application.contracted", statusCode: 200, latencyMs: 310, at: "2026-02-09T14:20:00+03:00", requestId: "req_91a82100", responseNote: "OK" },
  { id: "WD-7092", webhookId: "WM-WH-010", event: "audit.chain-verified", statusCode: 200, latencyMs: 264, at: "2026-02-01T08:15:00+03:00", requestId: "req_91a70019", responseNote: "Receipt stored" },
];

export const WEBHOOK_EVENTS = [
  "application.state",
  "application.approved",
  "application.contracted",
  "application.secured",
  "loan.disbursed",
  "repayment.received",
  "advance.disbursed",
  "payout.settled",
  "commission.credit",
  "commission.clawback",
  "recruit.solid",
  "sos.incident",
  "sos.escalated",
  "sos.resolved",
  "document.signed",
  "template.published",
  "consent.withdrawn",
  "broadcast.sent",
  "broadcast.failed",
  "report.exported",
  "audit.chain-verified",
  "rbac.matrix-updated",
];

export const SETTINGS_AUDIT: AuditEntry[] = [
  { id: "WM-AUD-5901", at: "2026-02-18T09:15:00+03:00", actor: "Daniel Korir", role: "Finance Admin", action: "integration.tested", entity: "M-Pesa Daraja", entityId: "mpesa", after: "healthy · 184ms · SIMULATED", reason: "Morning payout readiness check", ip: "41.90.64.112", ua: "Firefox 134 · Windows" },
  { id: "WM-AUD-5902", at: "2026-02-17T18:10:00+03:00", actor: "Susan Wafula", role: "Compliance Admin", action: "cap.updated", entity: "SMS_DAILY_CAP", entityId: "SMS_DAILY_CAP", before: "15,000 msgs/day", after: "18,000 msgs/day", reason: "February campaign headroom · 4-eyes: Achieng' Kamau", ip: "41.90.64.90", ua: "Safari 18 · macOS" },
  { id: "WM-AUD-5903", at: "2026-02-17T18:04:00+03:00", actor: "Kevin Ochieng", role: "Jobs Admin", action: "automation.paused", entity: "Employer Feed Sync", entityId: "WM-AUT-009", before: "active", after: "paused", reason: "Paused after 3 upstream timeouts on Al Noor RSS feed", ip: "197.232.48.21", ua: "Chrome 133 · macOS" },
  { id: "WM-AUD-5904", at: "2026-02-12T10:15:00+03:00", actor: "Achieng' Kamau", role: "Super Admin", action: "org.profile-updated", entity: "WORKMO Kenya Limited", entityId: "WM-ORG", before: "NEA expiry 2026-06-30", after: "NEA expiry 2027-06-30", reason: "Annual NEA licence renewal filed", ip: "41.90.12.7", ua: "Chrome 133 · macOS" },
  { id: "WM-AUD-5905", at: "2026-02-04T09:00:00+03:00", actor: "Achieng' Kamau", role: "Super Admin", action: "integration.rotated", entity: "Resend Email", entityId: "email-resend", before: "re_••••1m2K", after: "re_••••5k8P", reason: "Scheduled 90-day API key rotation", ip: "41.90.12.7", ua: "Chrome 133 · macOS" },
  { id: "WM-AUD-5906", at: "2026-02-02T12:00:00+03:00", actor: "Achieng' Kamau", role: "Super Admin", action: "flag.toggled", entity: "enable_whatsapp_2way", entityId: "enable_whatsapp_2way", before: "enabled", after: "disabled", reason: "Deferred inbound webhook routing to Phase 2 backend", ip: "41.90.12.7", ua: "Chrome 133 · macOS" },
  { id: "WM-AUD-5907", at: "2026-01-22T14:10:00+03:00", actor: "Achieng' Kamau", role: "Super Admin", action: "integration.rotated", entity: "Bank EFT / RTGS", entityId: "bank-eft", before: "sha256:4a1c••••00b2", after: "sha256:9e4b••••11d0", reason: "mTLS certificate renewal · 4-eyes: Daniel Korir", ip: "41.90.12.7", ua: "Chrome 133 · macOS" },
  { id: "WM-AUD-5908", at: "2026-01-18T10:20:00+03:00", actor: "Daniel Korir", role: "Finance Admin", action: "cap.updated", entity: "MAX_ADVANCE_AMOUNT", entityId: "MAX_ADVANCE_AMOUNT", before: "KES 20,000", after: "KES 25,000", reason: "Adjusted ceiling for placed Gulf workers · 4-eyes: Achieng' Kamau", ip: "41.90.64.112", ua: "Firefox 134 · Windows" },
  { id: "WM-AUD-5909", at: "2026-01-15T11:00:00+03:00", actor: "Achieng' Kamau", role: "Super Admin", action: "integration.rotated", entity: "M-Pesa Daraja", entityId: "mpesa", before: "drj_live_••••2d01", after: "drj_live_••••8f2a", reason: "Quarterly Daraja consumer key rotation · 4-eyes: Daniel Korir", ip: "41.90.12.7", ua: "Chrome 133 · macOS" },
  { id: "WM-AUD-5910", at: "2026-01-05T10:00:00+03:00", actor: "Susan Wafula", role: "Compliance Admin", action: "webhook.created", entity: "E-Sign Document Mirror", entityId: "WM-WH-007", after: "POST docs.workmo.co.ke/hooks/signed", reason: "Mirror signed PDFs into compliance vault", ip: "41.90.64.90", ua: "Safari 18 · macOS" },
];
