// src/data/mockSettings.ts — R-9 Account & Settings datasets (≥10 Kenyan records where tabled)
import type {
  AppearancePrefs,
  ConsentRecord,
  LoginAlertEvent,
  ProfileExtras,
  RecruiterSession,
  SecurityState,
  SettingsAuditEntry,
} from "../types/workmo";

export const DEFAULT_PROFILE_EXTRAS: ProfileExtras = {
  preferredName: "Nadia",
  bio: "Ground recruiter covering Nairobi, Kiambu & Machakos. Focused on transparent Work-Now-Pay-Later placements in Gulf hospitality, UK care, and Kenyan local roles.",
  languagesSpoken: ["English", "Kiswahili", "Gikuyu"],
};

export const LANGUAGE_OPTIONS = [
  "English",
  "Kiswahili",
  "Gikuyu",
  "Dholuo",
  "Luhya",
  "Kalenjin",
  "Kamba",
  "Somali",
  "Ekegusii",
  "Arabic (Basic)",
];

export const DEFAULT_BACKUP_CODES: string[] = [
  "WM94-K281",
  "WM37-P604",
  "WM82-N119",
  "WM51-R473",
  "WM68-T902",
  "WM15-B356",
  "WM73-M820",
  "WM49-C614",
  "WM26-L785",
  "WM60-D248",
];

export const DEFAULT_SECURITY_STATE: SecurityState = {
  twoFactorEnabled: true,
  twoFactorMethod: "sms",
  backupCodes: DEFAULT_BACKUP_CODES,
  passwordUpdatedAt: "2026-01-18T11:20:00+03:00",
  loginAlertsEnabled: true,
  newDeviceAlertSms: true,
  payoutAlertWhatsapp: true,
  accountFrozen: false,
};

export const DEFAULT_APPEARANCE: AppearancePrefs = {
  theme: "light",
  density: "comfortable",
  textScale: "normal",
};

export const MOCK_SESSIONS: RecruiterSession[] = [
  { id: "SES-01", device: "Samsung Galaxy A54 (Android 15)", browser: "Chrome Mobile 132", location: "Nairobi, Kenya (Westlands)", ipMasked: "105.163.•••.41", lastActiveAt: "2026-03-02T09:30:00+03:00", current: true, trusted: true },
  { id: "SES-02", device: "Lenovo ThinkPad T14 (Windows 11)", browser: "Chrome 132", location: "Nairobi, Kenya (CBD)", ipMasked: "41.90.•••.118", lastActiveAt: "2026-03-01T18:15:00+03:00", current: false, trusted: true },
  { id: "SES-03", device: "Tecno Camon 20 Pro (Field Tablet)", browser: "Edge Mobile 131", location: "Kiambu, Kenya (Thika)", ipMasked: "105.161.•••.77", lastActiveAt: "2026-02-27T14:40:00+03:00", current: false, trusted: true },
  { id: "SES-04", device: "HP ProBook 450 (Ubuntu)", browser: "Firefox 134", location: "Machakos, Kenya", ipMasked: "197.232.•••.92", lastActiveAt: "2026-02-22T10:12:00+03:00", current: false, trusted: false },
];

export const MOCK_LOGIN_ALERTS: LoginAlertEvent[] = [
  { id: "LA-010", type: "signin", device: "Samsung Galaxy A54", location: "Nairobi (Westlands)", at: "2026-03-02T08:05:00+03:00", status: "verified", channel: "inapp" },
  { id: "LA-009", type: "otp", device: "Samsung Galaxy A54", location: "Nairobi (Westlands)", at: "2026-03-01T12:01:00+03:00", status: "verified", channel: "sms" },
  { id: "LA-008", type: "signin", device: "Lenovo ThinkPad T14", location: "Nairobi (CBD)", at: "2026-03-01T09:18:00+03:00", status: "verified", channel: "inapp" },
  { id: "LA-007", type: "signin", device: "Tecno Camon 20 Pro", location: "Kiambu (Thika)", at: "2026-02-27T11:30:00+03:00", status: "verified", channel: "inapp" },
  { id: "LA-006", type: "new-device", device: "HP ProBook 450", location: "Machakos", at: "2026-02-22T10:08:00+03:00", status: "alerted", channel: "sms" },
  { id: "LA-005", type: "otp", device: "Samsung Galaxy A54", location: "Nairobi (Kasarani)", at: "2026-02-21T08:12:00+03:00", status: "verified", channel: "sms" },
  { id: "LA-004", type: "blocked", device: "Unknown Android Device", location: "Eldoret (unrecognised IP)", at: "2026-02-16T22:41:00+03:00", status: "blocked", channel: "sms" },
  { id: "LA-003", type: "signin", device: "Lenovo ThinkPad T14", location: "Nairobi (CBD)", at: "2026-02-14T15:00:00+03:00", status: "verified", channel: "inapp" },
  { id: "LA-002", type: "signin", device: "Samsung Galaxy A54", location: "Kisumu (Kondele)", at: "2026-02-10T07:55:00+03:00", status: "verified", channel: "email" },
  { id: "LA-001", type: "pin-change", device: "Samsung Galaxy A54", location: "Nairobi (CBD)", at: "2026-01-18T11:22:00+03:00", status: "verified", channel: "sms" },
];

export const MOCK_CONSENTS: ConsentRecord[] = [
  { id: "CON-01", key: "code-of-conduct", title: "Recruiter Code of Conduct & Zero-Bribe Policy", version: "v2.4", required: true, granted: true, updatedAt: "2025-11-02T09:12:00+03:00", hash: "sha256:sim-c104a88f", summary: "Prohibits collecting cash fees, bribes, or holding physical passports from recruits." },
  { id: "CON-02", key: "aml-kyc", title: "AML / KYC Identity & Payout Verification", version: "v2.1", required: true, granted: true, updatedAt: "2025-11-02T09:12:00+03:00", hash: "sha256:sim-c209b41e", summary: "Authorises matching your 8-digit National ID against locked M-Pesa and Kenyan bank holder names." },
  { id: "CON-03", key: "dpa-2019", title: "Kenya Data Protection Act (DPA 2019) Intake Terms", version: "v3.0", required: true, granted: true, updatedAt: "2026-01-05T10:00:00+03:00", hash: "sha256:sim-c318d72c", summary: "Governs lawful collection of brief recruit contact data and 7-year audit retention." },
  { id: "CON-04", key: "commission-lock", title: "Commission Election, Payment Lock & Clawback Terms", version: "v2.3", required: true, granted: true, updatedAt: "2025-11-02T09:14:00+03:00", hash: "sha256:sim-c427e55a", summary: "Payment details lock on R-1 submit; changes require Admin approval + OTP; fraud triggers clawback." },
  { id: "CON-05", key: "training-digest", title: "Optional: Weekly Field Training & Job Tips Digest", version: "v1.2", required: false, granted: true, updatedAt: "2026-01-14T13:30:00+03:00", hash: "sha256:sim-c536f90b", summary: "Receive weekly Kiswahili/English pitch scripts and high-demand role summaries via email." },
  { id: "CON-06", key: "product-analytics", title: "Optional: Anonymised UX Telemetry", version: "v1.1", required: false, granted: false, updatedAt: "2026-01-14T13:30:00+03:00", hash: "sha256:sim-c645a13d", summary: "Helps WORKMO improve mobile load speed at 360px across Kenyan networks. Contains zero PII." },
];

export const MOCK_SETTINGS_AUDIT: SettingsAuditEntry[] = [
  { id: "SETA-6012", category: "security", action: "Verified login from Samsung Galaxy A54 (Nairobi)", actor: "Auth Service", at: "2026-03-02T08:05:00+03:00", hmac: "sha256:sim-st12f01a" },
  { id: "SETA-6011", category: "security", action: "SMS OTP sent for support/wallet verification", actor: "Africa's Talking (SIM)", at: "2026-03-01T12:01:00+03:00", hmac: "sha256:sim-st11e92b" },
  { id: "SETA-6010", category: "prefs", action: "Saved quiet hours 21:00–06:00 EAT & SMS cap 60/day", actor: "Recruiter Portal", at: "2026-02-20T09:00:00+03:00", hmac: "sha256:sim-st10d83c" },
  { id: "SETA-6009", category: "security", action: "Blocked unrecognised login attempt (Eldoret)", actor: "Auth Guard", at: "2026-02-16T22:41:00+03:00", hmac: "sha256:sim-st09c74d" },
  { id: "SETA-6008", category: "profile", action: "Added Machakos to operating field counties", actor: "Recruiter Portal", at: "2026-02-11T14:20:00+03:00", hmac: "sha256:sim-st08b65e" },
  { id: "SETA-6007", category: "security", action: "Updated account password (strong entropy)", actor: "Recruiter Portal", at: "2026-01-18T11:20:00+03:00", hmac: "sha256:sim-st07a56f" },
  { id: "SETA-6006", category: "privacy", action: "Accepted DPA 2019 Intake Terms v3.0", actor: "Recruiter Portal", at: "2026-01-05T10:00:00+03:00", hmac: "sha256:sim-st06f47a" },
  { id: "SETA-6005", category: "prefs", action: "Enabled WhatsApp payout alerts", actor: "Recruiter Portal", at: "2025-12-19T16:10:00+03:00", hmac: "sha256:sim-st05e38b" },
  { id: "SETA-6004", category: "security", action: "Enabled 2FA via Africa's Talking SMS", actor: "Recruiter Portal", at: "2025-11-05T11:00:00+03:00", hmac: "sha256:sim-st04d29c" },
  { id: "SETA-6003", category: "model", action: "Elected Per-Head commission model (KES 500/solid)", actor: "Onboarding R-1", at: "2025-11-02T09:15:00+03:00", hmac: "sha256:sim-st03c10d" },
  { id: "SETA-6002", category: "payment", action: "Locked M-Pesa & KCB settlement details on submit", actor: "Onboarding R-1", at: "2025-11-02T09:15:00+03:00", hmac: "sha256:sim-st02b01e" },
  { id: "SETA-6001", category: "profile", action: "Completed recruiter KYC profile (ID 34819204)", actor: "Onboarding R-1", at: "2025-11-02T09:10:00+03:00", hmac: "sha256:sim-st01a92f" },
];
