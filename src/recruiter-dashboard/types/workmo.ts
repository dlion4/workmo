// src/types/workmo.ts — Core domain models aligned with workmoMO.md §12

export type Region =
  | "gulf"
  | "europe"
  | "usa"
  | "japan"
  | "canada"
  | "uk"
  | "australia"
  | "local"
  | "other";

export type Sector =
  | "domestic"
  | "construction"
  | "hospitality"
  | "healthcare"
  | "driver"
  | "security"
  | "factory"
  | "agriculture"
  | "it"
  | "engineering"
  | "sales"
  | "teaching";

export type LeadStatus =
  | "new"
  | "inactive"
  | "pending"
  | "active"
  | "onboarded"
  | "solid";

export type CommissionModel = "per-head" | "recurring";
export type PayoutForm = "instant" | "monthly";
export type RecruiterRoute =
  | "/recruiter/onboard"
  | "/recruiter"
  | "/recruiter/recruits"
  | "/recruiter/wallet"
  | "/recruiter/referrals"
  | "/recruiter/logs"
  | "/recruiter/communications"
  | "/recruiter/support"
  | "/recruiter/settings";

export interface KenyaBank {
  id: string;
  name: string;
  paybill: string;
  swift: string;
}

export interface RecruitCommMessage {
  id: string;
  channel: "whatsapp" | "sms" | "call" | "inapp";
  direction: "outbound" | "inbound";
  body: string;
  at: string; // ISO EAT
  status: "simulated-queued" | "logged" | "replied";
  ref?: string;
}

export interface RecruitAuditEntry {
  id: string;
  leadId?: string;
  leadName?: string;
  category: "lead" | "status" | "comms" | "followup" | "export" | "privacy";
  action: string;
  actor: string;
  before?: string;
  after?: string;
  reason?: string;
  at: string; // ISO EAT
  hmac: string;
}

export interface RecruitLead {
  id: string; // WM-LEAD-0001
  recruiterId: string;
  name: string;
  phone: string; // +254...
  email?: string;
  county: string;
  town?: string;
  sector?: Sector;
  targetRegion: Region;
  targetRole: string;
  contractInterest?: string;
  source?: string;
  status: LeadStatus;
  recruitedAt: string; // ISO EAT
  lastFollowUpAt: string;
  inviteSentAt?: string;
  inviteChannel?: "whatsapp" | "sms" | "both" | "qr";
  docsReady?: number;
  docsTotal?: number;
  commissioned: boolean;
  commissionKes: number;
  projectedKes: number;
  memberId?: string;
  archived?: boolean;
  archiveReason?: string;
  notes: string;
  statusTrail: { status: LeadStatus; at: string; actor: string; note?: string }[];
  comms?: RecruitCommMessage[];
}

export type DisplayCurrency = "KES" | "USD" | "AED" | "SAR" | "GBP" | "EUR";

export interface CommissionEntry {
  id: string; // WM-COM-2026-00101
  recruitId: string;
  recruitName: string;
  trigger: "solid" | "recurring" | "referral";
  amountKes: number;
  date: string;
  ref: string;
  status: "credited" | "pending" | "projected";
  region?: Region;
  country?: string;
  ledgerRef?: string;
  cycleLabel?: string;
  activeClientsCount?: number;
  note?: string;
}

export interface PayoutEntry {
  id: string;
  ref: string;
  date: string;
  channel: "mpesa" | "bank" | "wallet";
  destination: string;
  amountKes: number;
  status: "completed" | "processing" | "simulated";
  model?: "per-head" | "recurring" | "referral" | "mixed";
  feeKes?: number;
  netAmountKes?: number;
  ledgerRef?: string;
  cycleLabel?: string;
  initiatedBy?: "auto-instant" | "monthly-batch" | "recruiter-withdraw";
  disputed?: boolean;
  disputeRef?: string;
  disputeReason?: string;
  note?: string;
}

export interface WalletLedgerEntry {
  id: string; // WM-LED-2026-0401
  date: string; // ISO EAT
  entryType: "commission" | "withdrawal" | "payout" | "fee" | "adjustment";
  debitAccount: string;
  creditAccount: string;
  amountKes: number;
  sourceRef: string;
  balanceAfterKes: number;
  memo: string;
}

export interface WalletSummary {
  walletId: string; // WM-WAL-0412
  recruiterId: string; // WM-RCT-0412
  availableBalanceKes: number;
  pendingPayoutsKes: number;
  lifetimeCreditedKes: number;
  lifetimeWithdrawnKes: number;
  dailyLimitKes: number;
  dailyUsedKes: number;
  monthlyLimitKes: number;
  monthlyUsedKes: number;
  kraPinMasked: string;
  whtRatePct: number;
  nextCycleDate: string; // ISO EAT
  reconciliationStatus: "SYNCED" | "STALE";
  lastReconciledAt: string; // ISO EAT
}

export interface TaxStubRecord {
  id: string;
  periodLabel: string;
  periodCode: string; // e.g. 2026-02
  grossCommissionsKes: number;
  perHeadKes: number;
  recurringKes: number;
  referralKes: number;
  whtEstimateKes: number; // 5% illustrative withholding estimate
  netPayoutKes: number;
  payoutCount: number;
  status: "ready-sim" | "in-progress";
  certRef: string;
}

export interface ReferralEntry {
  id: string; // WM-REF-0001
  referredName: string;
  phone: string;
  county: string;
  joinedAt: string;
  activeClientsBrought: number;
  earningsKes: number;
  status: "active" | "onboarding" | "inactive" | "flagged";
  targetRegion?: Region;
  recruitsBrought?: number;
  creditEvents?: number;
  lastActiveAt?: string;
  inviteChannel?: "whatsapp" | "sms" | "both" | "share-link";
  inviteRef?: string;
  flaggedReason?: string;
  note?: string;
}

export interface ReferralLedgerEntry {
  id: string; // WM-COM-REF-001
  date: string; // ISO EAT
  clientId: string; // WM-MBR-0501
  clientName: string;
  clientRegion: Region;
  referredById: string; // WM-REF-0001
  referredByName: string;
  amountKes: number; // 50 KES per active client
  ref: string; // WM-COM-SIM-...
  ledgerRef: string;
  cycleLabel: string;
  status: "credited" | "pending" | "reversed-fraud";
}

export interface ReferralPayoutSweep {
  id: string; // WM-RSW-001
  date: string; // ISO EAT
  cycleLabel: string;
  clientsCount: number;
  amountKes: number;
  destinationWallet: string; // WM-WAL-0412
  ref: string;
  status: "settled-wallet" | "simulated" | "pending";
}

export interface ReferralAuditEntry {
  id: string;
  referralId?: string;
  referralName?: string;
  category: "invite" | "credit" | "code" | "fraud" | "sweep" | "export";
  action: string;
  actor: string;
  reason?: string;
  at: string; // ISO EAT
  hmac: string;
}

/* ── R-7 Communications domain models ─────────────────────────────── */

export type CommChannel = "whatsapp" | "sms" | "inapp" | "email" | "call";
export type CommCategory = "recruit" | "support" | "finance" | "broadcast";

export interface CommAttachment {
  id: string;
  name: string;
  sizeLabel: string;
  kind: "pdf" | "image" | "sheet" | "doc";
}

export interface CommMessage {
  id: string;
  direction: "inbound" | "outbound" | "system";
  body: string;
  at: string; // ISO EAT
  channel: CommChannel;
  status: "queued-sim" | "delivered-sim" | "read-sim" | "received" | "logged";
  attachments?: CommAttachment[];
  ref?: string;
}

export interface CommThread {
  id: string; // WM-THR-0001
  category: CommCategory;
  subject: string;
  participantName: string;
  participantRole: string;
  participantRef?: string;
  leadId?: string;
  phone?: string;
  channel: CommChannel;
  unread: number;
  pinned: boolean;
  archived: boolean;
  archivedReason?: string;
  lastAt: string;
  escalatedTo?: string;
  messages: CommMessage[];
}

export interface CommBroadcast {
  id: string; // WM-BRD-2026-00123
  category: "commission" | "policy" | "jobs" | "training" | "safety";
  title: string;
  body: string;
  at: string; // ISO EAT
  read: boolean;
  saved: boolean;
  audience: string;
  channels: CommChannel[];
  cta?: { label: string; route: RecruiterRoute };
  author: string;
}

export interface CommTemplate {
  id: string; // WM-TPL-001
  kind: "pitch" | "follow-up" | "invite";
  title: string;
  language: "en" | "sw";
  channel: "whatsapp" | "sms";
  body: string;
  favorite: boolean;
  usageCount: number;
  updatedAt: string;
}

export interface CommEventPref {
  inapp: boolean;
  whatsapp: boolean;
  sms: boolean;
  email: boolean;
}

export interface CommChannelPrefs {
  matrix: Record<string, CommEventPref>;
  quietHoursEnabled: boolean;
  quietStart: string; // HH:mm EAT
  quietEnd: string;
  fallbackChain: CommChannel[];
  defaultChannel: "whatsapp" | "sms" | "inapp";
  defaultLanguage: "en" | "sw";
  smsDailyCap: number;
  updatedAt: string;
}

/* ── R-6 Records & Logs domain models ─────────────────────────────── */

export type ActivityLogKind =
  | "recruit-added"
  | "status-change"
  | "commission"
  | "payout"
  | "comms"
  | "followup"
  | "referral"
  | "audit";

export interface ActivityLogItem {
  id: string;
  kind: ActivityLogKind;
  at: string; // ISO EAT
  title: string;
  detail: string;
  actor: string;
  leadId?: string;
  leadName?: string;
  amountKes?: number;
  ref?: string;
  channel?: "whatsapp" | "sms" | "call" | "inapp";
  fromStatus?: LeadStatus;
  toStatus?: LeadStatus;
  hmac?: string;
}

export interface LogAnnotation {
  id: string; // LA-2026-0001
  eventId: string;
  ref?: string;
  type: "note" | "reviewed" | "discrepancy";
  body: string;
  actor: string;
  at: string; // ISO EAT
  hmac: string;
}

export interface LogSyncState {
  refreshedAt: string; // ISO EAT
  chainStatus: "SYNCED" | "STALE";
  checkedAt: string; // ISO EAT
  checkedRef: string;
  lastExportAt?: string;
  lastExportRef?: string;
}

export interface KitMaterial {
  id: string;
  title: string;
  category: "pitch" | "poster" | "guide" | "cheatsheet";
  format: string;
  language: string;
  summary: string;
  previewContent: string;
  fileSize: string;
  updatedAt: string;
}

export interface EligibilityRegionRule {
  region: Region;
  label: string;
  countries: string[];
  minAge: number;
  salaryBandKes: string;
  requiredDocs: string[];
  typicalTimeline: string;
  contractEligible: string[];
  notes: string;
}

export interface DraftSnapshot {
  id: string;
  savedAt: string;
  step: number;
  label: string;
  completenessPct: number;
  source: "autosave" | "manual" | "reset";
  note?: string;
}

export interface ChangeRequestRecord {
  id: string; // WM-CR-2026-...
  field: "mpesaPhone" | "bankAccount" | "payoutForm" | "walletPin";
  currentValueMasked: string;
  requestedValue: string;
  reason: string;
  otpVerified: boolean;
  submittedAt: string;
  status: "queued-simulated";
}

/* ── R-2 Command Center domain models ─────────────────────────────── */

export type RecruiterRank = "Bronze" | "Silver" | "Gold" | "Platinum" | "Diamond";

export interface EarningsPoint {
  month: string; // e.g. "Sep 2025"
  projectedKes: number;
  actualKes: number;
}

export interface RecruiterAlert {
  id: string;
  tone: "credit" | "solid" | "blocked" | "info";
  title: string;
  detail: string;
  at: string; // EAT
  leadId?: string;
  amountKes?: number;
  actionRoute?: RecruiterRoute;
}

export interface BonusTier {
  id: string;
  label: string;
  recruits: number;
  bonusKes: number;
}

export interface RecruiterTarget {
  monthLabel: string;
  targetRecruits: number;
  achievedRecruits: number;
  targetKes: number;
  actualKes: number;
  projectedKes: number;
  nextPayoutDate: string;
  rank: RecruiterRank;
  rankProgressPct: number;
}

export interface FollowUpTask {
  id: string;
  leadId: string;
  leadName: string;
  phone: string;
  dueAt: string;
  channel: "whatsapp" | "sms" | "call";
  status: "overdue" | "today" | "upcoming" | "completed";
  note: string;
  completedAt?: string;
}

export interface OnboardingDraft {
  currentStep: number; // 1..8
  completedSteps: number[];
  submittedAt?: string;
  recruiterId?: string;
  lastSavedAt: string;

  // Step 1 — Identity
  fullName: string;
  nationalId: string;
  dateOfBirth: string;
  gender: "female" | "male" | "other" | "";
  photoDataUrl: string;
  idScanVerified: boolean;
  nextOfKinName: string;
  nextOfKinRelation: string;
  nextOfKinPhone: string;

  // Step 2 — Contact & Region
  phone: string;
  phoneOtpVerified: boolean;
  email: string;
  whatsappSameAsPhone: boolean;
  whatsappPhone: string;
  homeCounty: string;
  operatingCounties: string[];
  targetRegions: Region[];

  // Step 3 — Commission Model Election
  commissionModel: CommissionModel;
  modelAcknowledged: boolean;

  // Step 4 — Payment Details (LOCKED on submit)
  mpesaPhone: string;
  bankId: string;
  bankAccountNumber: string;
  bankAccountName: string;
  payoutForm: PayoutForm;
  walletPinSet: boolean;
  walletPinMasked: string;

  // Step 5 — Recruitment Kit
  referralCode: string;
  pitchLanguage: "en" | "sw";
  pitchRegion: Region;
  reviewedKitIds: string[];

  // Step 6 — Compliance & Consents
  consentCodeOfConduct: boolean;
  consentAmlAwareness: boolean;
  consentDataHandling: boolean;
  consentCommissionPolicy: boolean;
  signatureDataUrl: string;
  signatureHash: string;
  signedAt: string;

  // Step 7 — Review & Lock Ack
  lockAcknowledged: boolean;
}

/* ── R-8 Support domain models ─────────────────────────────────────── */

export type SupportTopic =
  | "recruits-status"
  | "earnings-payouts"
  | "referrals"
  | "payment-change"
  | "materials"
  | "account-safety";

export type TicketStatus =
  | "open"
  | "in-progress"
  | "waiting"
  | "escalated"
  | "resolved"
  | "closed";

export type TicketPriority = "normal" | "high" | "urgent";

export interface SupportTicketMessage {
  id: string;
  sender: "recruiter" | "agent" | "system";
  senderName: string;
  body: string;
  at: string; // ISO EAT
  attachmentName?: string;
}

export interface SupportTicket {
  id: string; // WM-TKT-2026-5120
  topic: SupportTopic;
  subject: string;
  description: string;
  priority: TicketPriority;
  status: TicketStatus;
  linkedRef?: string; // WM-LEAD-... | PO-... | WM-REF-... | WM-CR-...
  assignedDesk: "Field Support" | "Finance Desk" | "Verification Team" | "Compliance (AD-12)";
  slaHours: number;
  createdAt: string; // ISO EAT
  updatedAt: string; // ISO EAT
  escalatedTier?: "tier-1" | "tier-2" | "tier-3" | "sos";
  resolutionNote?: string;
  attachmentName?: string;
  messages: SupportTicketMessage[];
}

export interface SupportFaqItem {
  id: string;
  topic: SupportTopic;
  question: string;
  answer: string;
  relatedRoute?: RecruiterRoute;
  relatedLabel?: string;
  helpfulCount: number;
}

export interface SupportGuide {
  id: string;
  title: string;
  topic: SupportTopic;
  tone: "primary" | "accent" | "success" | "purple" | "navy" | "info";
  icon: string;
  readMinutes: number;
  summary: string;
  steps: { title: string; body: string }[];
  checklist: string[];
  ctaLabel: string;
  ctaRoute: RecruiterRoute;
}

export interface SupportAuditEntry {
  id: string;
  ticketId?: string;
  category: "ticket" | "reply" | "escalate" | "change-request" | "callback" | "guide";
  action: string;
  actor: string;
  reason?: string;
  at: string; // ISO EAT
  hmac: string;
}

/* ── R-9 Account & Settings domain models ─────────────────────────── */

export interface ProfileExtras {
  preferredName: string;
  bio: string;
  languagesSpoken: string[];
}

export interface RecruiterSession {
  id: string;
  device: string;
  browser: string;
  location: string;
  ipMasked: string;
  lastActiveAt: string; // ISO EAT
  current: boolean;
  trusted: boolean;
  revoked?: boolean;
}

export interface LoginAlertEvent {
  id: string;
  type: "signin" | "new-device" | "otp" | "pin-change" | "blocked";
  device: string;
  location: string;
  at: string; // ISO EAT
  status: "verified" | "alerted" | "blocked";
  channel: "sms" | "inapp" | "email";
}

export interface SecurityState {
  twoFactorEnabled: boolean;
  twoFactorMethod: "sms" | "authenticator";
  backupCodes: string[];
  passwordUpdatedAt: string; // ISO EAT
  loginAlertsEnabled: boolean;
  newDeviceAlertSms: boolean;
  payoutAlertWhatsapp: boolean;
  accountFrozen: boolean;
  freezeRef?: string;
  freezeReason?: string;
  frozenAt?: string;
  deleteRequestRef?: string;
  deleteScheduledAt?: string;
  deleteReason?: string;
}

export interface CommissionModelChangeRequest {
  id: string; // WM-MCR-2026-...
  fromModel: CommissionModel;
  toModel: CommissionModel;
  reason: string;
  otpVerified: boolean;
  effectiveCycle: string;
  submittedAt: string; // ISO EAT
  status: "queued-simulated";
}

export interface ConsentRecord {
  id: string;
  key: string;
  title: string;
  version: string;
  required: boolean;
  granted: boolean;
  updatedAt: string; // ISO EAT
  hash: string;
  summary: string;
}

export interface AppearancePrefs {
  theme: "light" | "dark";
  density: "comfortable" | "compact";
  textScale: "normal" | "large";
}

export interface SettingsAuditEntry {
  id: string;
  category: "profile" | "security" | "payment" | "model" | "prefs" | "privacy" | "danger";
  action: string;
  actor: string;
  reason?: string;
  at: string; // ISO EAT
  hmac: string;
}
