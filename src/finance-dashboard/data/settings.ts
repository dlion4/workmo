import type {
  ConsentRecord,
  FinanceSettingsData,
  IntegrationStatus,
  SettingsAuditEvent,
  SettingsChannelPref,
} from "@/finance-dashboard/types/finance";

const at = (day: number, hour: number, minute: number) =>
  `2026-12-${String(day).padStart(2, "0")}T${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}:00+03:00`;

export const settingsChannels: SettingsChannelPref[] = [
  { id: "SC-1", topic: "Repayments & instalments", primary: "whatsapp", fallback: "sms", quiet: false },
  { id: "SC-2", topic: "Statements & records", primary: "email", fallback: "inapp", quiet: true },
  { id: "SC-3", topic: "Advances & eligibility", primary: "inapp", fallback: "sms", quiet: false },
  { id: "SC-4", topic: "Rate & fee changes", primary: "email", fallback: "inapp", quiet: true },
  { id: "SC-5", topic: "SOS & emergencies", primary: "whatsapp", fallback: "sms", quiet: false },
];

export const settingsIntegrations: IntegrationStatus[] = [
  {
    id: "mpesa",
    label: "M-Pesa Daraja",
    category: "money",
    detail: "STK Push, B2C and paybill payments",
    status: "ready-ui",
    lastCheckedAt: at(11, 8, 0),
    latencyMs: 214,
    note: "UI complete. Live Daraja credentials are required before any real debit or credit.",
  },
  {
    id: "virtual-account",
    label: "Equity Virtual Account",
    category: "money",
    detail: "Salary credits and holding account ••••4190",
    status: "ready-ui",
    lastCheckedAt: at(11, 8, 1),
    latencyMs: 188,
    note: "Masked account preview only. Partner-bank API activates in Phase 2.",
  },
  {
    id: "bank-eft",
    label: "Bank EFT / PesaLink",
    category: "money",
    detail: "KCB, Co-op, NCBA, Equity payouts",
    status: "ready-ui",
    lastCheckedAt: at(11, 8, 2),
    latencyMs: 342,
    note: "EFT forms and ETAs render. Settlement is simulated until the bank rail is wired.",
  },
  {
    id: "whatsapp",
    label: "WhatsApp Cloud API",
    category: "messaging",
    detail: "Repayment and SOS templates",
    status: "ready-ui",
    lastCheckedAt: at(11, 8, 3),
    latencyMs: 265,
    note: "Template previews work locally. No message is delivered in this build.",
  },
  {
    id: "sms-at",
    label: "Africa's Talking SMS",
    category: "messaging",
    detail: "OTP and repayment reminders",
    status: "ready-ui",
    lastCheckedAt: at(11, 8, 4),
    latencyMs: 197,
    note: "Delivery receipts are simulated. Daily SMS cap applies in the UI.",
  },
  {
    id: "email-resend",
    label: "Resend Email",
    category: "documents",
    detail: "Statements and offer letters",
    status: "error",
    lastCheckedAt: at(11, 8, 5),
    latencyMs: 511,
    note: "Sandbox returned a soft bounce on the last test. Retry is available; nothing was sent.",
  },
];

export const settingsConsents: ConsentRecord[] = [
  { id: "CNS-2026-1201", at: at(11, 9, 5), purpose: "Repayment collection", scope: "Auto-debit from M-Pesa +254 712 ••• 980", channel: "In-app acceptance", granted: true, policyVersion: "H-9 v2.4" },
  { id: "CNS-2026-1198", at: at(8, 14, 20), purpose: "Advance underwriting", scope: "Salary consistency and repayment history", channel: "Web form", granted: true, policyVersion: "H-9 v2.4" },
  { id: "CNS-2026-1194", at: at(5, 10, 15), purpose: "Statement delivery", scope: "Monthly wallet and loan statements by email", channel: "Settings toggle", granted: true, policyVersion: "H-9 v2.3" },
  { id: "CNS-2026-1190", at: at(2, 12, 0), purpose: "SOS emergency contact", scope: "Notify Faith Chebet (+254 701 ••• 219) on SOS", channel: "SOS enrolment wizard", granted: true, policyVersion: "H-9 v2.3" },
  { id: "CNS-2026-1186", at: "2026-11-28T16:40:00+03:00", purpose: "Bank account verification", scope: "Micro-deposit and name matching", channel: "F-12 linking wizard", granted: true, policyVersion: "H-9 v2.3" },
  { id: "CNS-2026-1181", at: "2026-11-21T09:12:00+03:00", purpose: "Marketing communications", scope: "Product news and partner offers", channel: "Settings toggle", granted: false, policyVersion: "H-9 v2.3" },
  { id: "CNS-2026-1175", at: "2026-11-14T08:00:00+03:00", purpose: "Virtual account issuance", scope: "Equity partner-bank account creation", channel: "Onboarding step 6", granted: true, policyVersion: "H-9 v2.2" },
  { id: "CNS-2026-1169", at: "2026-11-03T11:30:00+03:00", purpose: "Repayment restructure", scope: "Amended schedule and new due date", channel: "E-sign (SIMULATED)", granted: true, policyVersion: "H-9 v2.2" },
  { id: "CNS-2026-1160", at: "2026-10-19T13:22:00+03:00", purpose: "Identity verification (KYC)", scope: "National ID and selfie matching", channel: "Onboarding step 2", granted: true, policyVersion: "H-9 v2.2" },
  { id: "CNS-2026-1152", at: "2026-10-02T10:05:00+03:00", purpose: "Data processing (DPA 2019)", scope: "Finance records stored in Kenya region", channel: "Account creation", granted: true, policyVersion: "H-9 v2.2" },
];

export const settingsAudit: SettingsAuditEvent[] = [
  { id: "AUD-SET-9101", at: at(11, 9, 5), actor: "Oscar Kipkania", action: "Repayment channel confirmed", detail: "M-Pesa +254 712 ••• 980 remains the default", ref: "RCH-LOCK-001", tone: "blue" },
  { id: "AUD-SET-9100", at: at(10, 16, 20), actor: "WORKMO finance", action: "PIN change co-signed", detail: "4-eyes approval recorded for wallet PIN rotation", ref: "PIN-ROT-0041", tone: "green" },
  { id: "AUD-SET-9099", at: at(9, 11, 45), actor: "Oscar Kipkania", action: "2FA method changed", detail: "Authenticator app enabled for payouts", ref: "2FA-EN-0192", tone: "green" },
  { id: "AUD-SET-9098", at: at(8, 14, 21), actor: "Oscar Kipkania", action: "Daily limit updated", detail: "Wallet daily cap set to KES 75,000", ref: "LIM-DAY-008", tone: "gold" },
  { id: "AUD-SET-9097", at: at(7, 9, 15), actor: "Oscar Kipkania", action: "Whitelist enforced", detail: "New payees must pass 24-hour hold", ref: "WHL-EN-002", tone: "gold" },
  { id: "AUD-SET-9096", at: at(6, 9, 10), actor: "WORKMO compliance", action: "Repayment channel lock", detail: "Channel change needs admin co-sign", ref: "RCH-LOCK-001", tone: "red" },
  { id: "AUD-SET-9095", at: at(5, 10, 0), actor: "Oscar Kipkania", action: "Digest enabled", detail: "Weekly Friday 18:00 EAT digest", ref: "DGT-002", tone: "blue" },
  { id: "AUD-SET-9094", at: at(4, 12, 16), actor: "WORKMO notifications", action: "Email soft bounce", detail: "Resend sandbox failure logged for review", ref: "INT-email-resend", tone: "red" },
  { id: "AUD-SET-9093", at: at(3, 8, 30), actor: "Oscar Kipkania", action: "Grace period set", detail: "3-day grace on the fixed repayment model", ref: "REP-MODEL-01", tone: "blue" },
  { id: "AUD-SET-9092", at: at(2, 12, 1), actor: "Oscar Kipkania", action: "Finance data export", detail: "Signed CSV export generated locally", ref: "EXP-FIN-0112", tone: "green" },
  { id: "AUD-SET-9091", at: at(1, 7, 0), actor: "WORKMO compliance", action: "Consent recorded", detail: "DPA 2019 consent version H-9 v2.2", ref: "CNS-2026-1152", tone: "blue" },
  { id: "AUD-SET-9090", at: "2026-11-28T16:40:00+03:00", actor: "Oscar Kipkania", action: "Appearance changed", detail: "Light theme and comfortable density selected", ref: "UI-THEME-01", tone: "gold" },
];

export const initialSettingsData: FinanceSettingsData = {
  security: {
    pinSet: true,
    pinChangedAt: at(10, 16, 20),
    twoFactorEnabled: true,
    twoFactorMethod: "authenticator",
    dailyLimitKes: 75_000,
    perTxLimitKes: 50_000,
    monthlyLimitKes: 600_000,
    whitelistEnforced: true,
    newPayeeHoldHours: 24,
    walletFrozen: false,
  },
  repayment: {
    model: "fixed",
    autoCollectChannelId: "LNK-MPS-980",
    autoCollectLabel: "M-Pesa +254 712 ••• 980",
    graceDays: 3,
    earlyClearPreference: "keep-schedule",
    earlyClearBonusPct: 2,
    channelLocked: true,
  },
  channels: settingsChannels,
  integrations: settingsIntegrations,
  consents: settingsConsents,
  audit: settingsAudit,
  updatedAt: at(11, 9, 5),
};
