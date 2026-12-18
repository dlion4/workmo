export type WithdrawalSource = "wallet" | "virtual-account" | "savings";
export type WithdrawalRail = "mpesa" | "bank-eft" | "airtel" | "wallet-transfer";
export type WithdrawalStatus =
  | "requested"
  | "otp-verified"
  | "submitted"
  | "processing"
  | "settled"
  | "rejected"
  | "reversed";

export type DestinationKind = "mpesa" | "airtel" | "bank" | "workmo-wallet";
export type DestinationStatus = "active" | "cooling" | "pending-review" | "inactive";

export interface WithdrawalTimelineEvent {
  label: string;
  detail: string;
  at: string;
  state: "complete" | "current" | "waiting" | "error";
}

export interface Withdrawal {
  id: string;
  createdAt: string;
  source: WithdrawalSource;
  rail: WithdrawalRail;
  amountKes: number;
  feeKes: number;
  destinationId: string;
  destinationLabel: string;
  destinationMasked: string;
  status: WithdrawalStatus;
  brokerRef: string;
  ledgerRef: string;
  eta: string;
  timeline: WithdrawalTimelineEvent[];
}

export interface WithdrawalDestination {
  id: string;
  label: string;
  kind: DestinationKind;
  provider: string;
  accountName: string;
  maskedValue: string;
  status: DestinationStatus;
  verified: boolean;
  addedAt: string;
  note: string;
  isDefault?: boolean;
}

export interface WithdrawalSourceSummary {
  id: WithdrawalSource;
  label: string;
  balanceKes: number;
  protectedKes: number;
  availableKes: number;
  description: string;
}

export interface WithdrawalRailSummary {
  id: WithdrawalRail;
  label: string;
  shortName: string;
  category: string;
  feeDescription: string;
  eta: string;
  capKes: number;
  status: "ready-ui" | "manual-flow";
  sourceSupport: WithdrawalSource[];
  kind: DestinationKind;
  icon: string;
  accent: string;
  description: string;
}

export interface WithdrawalSummary {
  withdrawnMonthKes: number;
  pendingKes: number;
  settledTodayKes: number;
  failedSevenDays: number;
  availableKes: number;
  loanGuardKes: number;
  updatedAt: string;
}

export interface SafetyControls {
  dailyCapKes: number;
  perTransactionCapKes: number;
  newDestinationHoldHours: number;
  pauseDuringSos: boolean;
  twoFactorEnabled: boolean;
}

export interface WithdrawalAuditEvent {
  id: string;
  at: string;
  actor: string;
  action: string;
  detail: string;
  ref: string;
  tone: "blue" | "gold" | "green" | "red";
}

export interface WithdrawalsDashboardData {
  summary: WithdrawalSummary;
  sources: WithdrawalSourceSummary[];
  rails: WithdrawalRailSummary[];
  destinations: WithdrawalDestination[];
  safety: SafetyControls;
  withdrawals: Withdrawal[];
  audit: WithdrawalAuditEvent[];
}

export interface CreateWithdrawalInput {
  source: WithdrawalSource;
  rail: WithdrawalRail;
  amountKes: number;
  destinationId: string;
  pin: string;
  otp: string;
}

export interface AddDestinationInput {
  kind: DestinationKind;
  provider: string;
  accountName: string;
  value: string;
  note: string;
}

export type PayCategory = "bill" | "merchant" | "workmo-service" | "member" | "airtime-data";
export type PaySource = "wallet" | "virtual-account";
export type PayStatus = "requested" | "processing" | "settled" | "failed" | "reversed";
export type PayeeKind = "paybill" | "till" | "member" | "merchant" | "airtime" | "service";
export type PayeeStatus = "active" | "review" | "inactive";

export interface PayTimelineEvent {
  label: string;
  detail: string;
  at: string;
  state: "complete" | "current" | "waiting" | "error";
}

export interface PayTransaction {
  id: string;
  createdAt: string;
  payeeId: string;
  payeeName: string;
  payeeKind: PayeeKind;
  category: PayCategory;
  amountKes: number;
  feeKes: number;
  source: PaySource;
  status: PayStatus;
  reference: string;
  ledgerRef: string;
  accountRef: string;
  note: string;
  timeline: PayTimelineEvent[];
}

export interface Payee {
  id: string;
  name: string;
  kind: PayeeKind;
  category: PayCategory;
  provider: string;
  identifier: string;
  maskedIdentifier: string;
  status: PayeeStatus;
  verified: boolean;
  addedAt: string;
  note: string;
  isDefault?: boolean;
  monthlyLimitKes: number;
}

export interface PaySourceSummary {
  id: PaySource;
  label: string;
  balanceKes: number;
  protectedKes: number;
  availableKes: number;
  description: string;
}

export interface ScheduledPayment {
  id: string;
  payeeId: string;
  payeeName: string;
  category: PayCategory;
  amountKes: number;
  source: PaySource;
  cadence: "monthly" | "weekly" | "quarterly";
  nextDueAt: string;
  status: "active" | "paused" | "review";
  lastPaidAt?: string;
  note: string;
}

export interface WorkmoServicePayment {
  id: string;
  title: string;
  description: string;
  amountKes: number;
  category: PayCategory;
  payeeId: string;
  payeeName: string;
  eta: string;
  status: "ready" | "review" | "included";
  icon: string;
  accent: string;
}

export interface SplitPaymentItem {
  id: string;
  payeeId: string;
  payeeName: string;
  category: PayCategory;
  amountKes: number;
  note: string;
}

export interface SplitPaymentBatch {
  id: string;
  createdAt: string;
  source: PaySource;
  items: SplitPaymentItem[];
  totalKes: number;
  feeKes: number;
  status: PayStatus;
  reference: string;
  ledgerRef: string;
}

export interface PayAuditEvent {
  id: string;
  at: string;
  actor: string;
  action: string;
  detail: string;
  ref: string;
  tone: "blue" | "gold" | "green" | "red";
}

export interface PayDashboardData {
  summary: {
    paidMonthKes: number;
    pendingKes: number;
    merchantsAvailable: number;
    scheduledNextKes: number;
    availableKes: number;
    updatedAt: string;
  };
  sources: PaySourceSummary[];
  payees: Payee[];
  transactions: PayTransaction[];
  scheduled: ScheduledPayment[];
  services: WorkmoServicePayment[];
  splitBatches: SplitPaymentBatch[];
  audit: PayAuditEvent[];
}

export interface CreatePayInput {
  category: PayCategory;
  payeeId: string;
  amountKes: number;
  source: PaySource;
  pin: string;
  accountRef?: string;
  note?: string;
}

export interface AddPayeeInput {
  name: string;
  kind: PayeeKind;
  category: PayCategory;
  provider: string;
  identifier: string;
  note: string;
  monthlyLimitKes: number;
}

export interface CreateScheduledPaymentInput {
  payeeId: string;
  amountKes: number;
  source: PaySource;
  cadence: ScheduledPayment["cadence"];
  nextDueAt: string;
  note: string;
}

export interface CreateSplitPaymentInput {
  source: PaySource;
  items: SplitPaymentItem[];
  pin: string;
}
export type StatementAccount = "wallet" | "virtual-account" | "loan" | "sos-fund";
export type StatementStatus = "queued" | "generating" | "ready" | "failed";
export type StatementFormat = "pdf" | "xlsx";

export interface StatementLine {
  label: "Opening balance" | "Deposits" | "Withdrawals" | "Repayments" | "Fees" | "Closing balance";
  amountKes: number;
  count: number;
}

export interface Statement {
  id: string;
  account: StatementAccount;
  accountLabel: string;
  periodLabel: string;
  from: string;
  to: string;
  openingKes: number;
  closingKes: number;
  txCount: number;
  status: StatementStatus;
  generatedAt: string;
  brokerVerified: boolean;
  hmac: string;
  lines: StatementLine[];
}

export interface LoanStatementEvent {
  date: string;
  label: string;
  amountKes: number;
  balanceKes: number;
  kind: "disbursement" | "repayment" | "interest" | "settlement";
}

export interface LoanStatement {
  id: string;
  title: string;
  contract: string;
  principalKes: number;
  interestKes: number;
  repaidKes: number;
  balanceKes: number;
  status: "repaying" | "settled" | "overdue";
  events: LoanStatementEvent[];
}

export interface MonthlyAccountStatement {
  id: string;
  month: string;
  creditsKes: number;
  debitsKes: number;
  closingKes: number;
  txCount: number;
}

export interface SosFundStatementRow {
  id: string;
  date: string;
  label: string;
  kind: "contribution" | "claim";
  amountKes: number;
  balanceKes: number;
}

export interface TaxYearSummary {
  year: number;
  interestPaidKes: number;
  feesPaidKes: number;
  savingsInterestKes: number;
  realizedKes: number;
  status: "ready" | "draft";
}

export interface StatementAccessEvent {
  id: string;
  at: string;
  actor: string;
  action: string;
  ref: string;
  channel: "web" | "export" | "share" | "system";
  tone: "blue" | "gold" | "green" | "red";
}

export interface StatementsDashboardData {
  summary: { generatedYear: number; lastStatement: string; queued: number; verifiedPct: number; updatedAt: string };
  statements: Statement[];
  loans: LoanStatement[];
  virtualMonths: MonthlyAccountStatement[];
  sosRows: SosFundStatementRow[];
  taxYears: TaxYearSummary[];
  access: StatementAccessEvent[];
}

export interface GenerateStatementInput {
  account: StatementAccount;
  from: string;
  to: string;
  format: StatementFormat;
  includeVerification: boolean;
}

export type SosCoverageStatus = "active" | "grace" | "inactive";
export type SosCoverageTierId = "basic" | "standard" | "full-repatriation";
export type SosCadence = "monthly" | "biweekly" | "weekly";
export type SosFundingSource = "wallet" | "virtual-account" | "mpesa";
export type SosContributionStatus = "posted" | "pending" | "failed";
export type SosClaimStatus = "settled" | "in-review" | "disbursing";

export interface SosTierSpec {
  id: SosCoverageTierId;
  name: string;
  minBalanceKes: number;
  maxBalanceLabel: string;
  maxCoverKes: number;
  responseSla: string;
  summary: string;
  perks: {
    repatriationFlight: string;
    groundAgent: string;
    emergencyLegal: string;
    safeHouse: string;
    medicalFirstResponse: string;
    familyRepatriation: string;
  };
}

export interface SosMandate {
  id: string;
  enrolled: boolean;
  status: SosCoverageStatus;
  amountKes: number;
  cadence: SosCadence;
  source: SosFundingSource;
  sourceMasked: string;
  startDate: string;
  nextContributionAt: string;
  pauseReason?: string;
  pausedAt?: string;
  graceEndsAt?: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  emergencyContactRelation: string;
  emergencyContactCounty: string;
  hostCountry: string;
  embassyMission: string;
}

export interface SosContribution {
  id: string;
  date: string;
  amountKes: number;
  source: SosFundingSource;
  sourceLabel: string;
  cadenceLabel: string;
  status: SosContributionStatus;
  ref: string;
  ledgerRef: string;
  balanceAfterKes: number;
  note: string;
}

export interface SosClaimRecord {
  id: string;
  incidentRef: string;
  date: string;
  country: string;
  city: string;
  category: "medical" | "legal" | "safe-house" | "repatriation" | "conflict";
  severity: "high" | "critical" | "moderate";
  disbursedKes: number;
  coveredSummary: string;
  lineItems: Array<{ label: string; amountKes: number }>;
  balanceAfterKes: number;
  status: SosClaimStatus;
  agentAssigned: string;
  timeline: Array<{ label: string; at: string; detail: string }>;
}

export interface SosPolicyClause {
  id: string;
  title: string;
  summary: string;
  detail: string;
  tag: string;
}

export interface SosAuditEvent {
  id: string;
  at: string;
  actor: string;
  action: string;
  detail: string;
  ref: string;
  tone: "crimson" | "blue" | "gold" | "green";
}

export interface SosFundDashboardData {
  summary: {
    balanceKes: number;
    targetKes: number;
    contributionsToDateKes: number;
    claimsDisbursedKes: number;
    monthsActive: number;
    tierId: SosCoverageTierId;
    status: SosCoverageStatus;
    updatedAt: string;
  };
  mandate: SosMandate;
  sources: Array<{
    id: SosFundingSource;
    label: string;
    masked: string;
    availableKes: number;
    eta: string;
  }>;
  balanceSeries: Array<{ month: string; balanceKes: number; contributedKes: number }>;
  tiers: SosTierSpec[];
  contributions: SosContribution[];
  claims: SosClaimRecord[];
  policyClauses: SosPolicyClause[];
  audit: SosAuditEvent[];
}

export interface SaveSosMandateInput {
  amountKes: number;
  cadence: SosCadence;
  source: SosFundingSource;
  startDate: string;
  emergencyContactName: string;
  emergencyContactPhone: string;
  emergencyContactRelation: string;
  pin: string;
}

export interface TopUpSosFundInput {
  amountKes: number;
  source: SosFundingSource;
  note: string;
  pin: string;
}

export interface TriggerSosClaimPreviewInput {
  category: SosClaimRecord["category"];
  country: string;
  city: string;
  severity: SosClaimRecord["severity"];
  estimatedKes: number;
  summary: string;
}

export type LinkedType = "bank" | "mpesa" | "airtel" | "wallet";
export type LinkedStatus = "verified" | "pending" | "review" | "removed";
export type LinkedUse = "payout" | "repayment" | "deposit";
export type VerifyMethod = "micro-deposit" | "stk-push" | "otp";

export interface LinkedAccount {
  id: string;
  type: LinkedType;
  label: string;
  provider: string;
  maskedNumber: string;
  accountName: string;
  status: LinkedStatus;
  verified: boolean;
  isDefaultPayout: boolean;
  isDefaultRepayment: boolean;
  isDefaultDeposit: boolean;
  repaymentLocked: boolean;
  addedAt: string;
  verifiedAt?: string;
  dailyLimitKes: number;
  perTxLimitKes: number;
  monthlyLimitKes: number;
  usedMonthKes: number;
  note: string;
}

export interface LinkedVerificationItem {
  id: string;
  accountId: string;
  label: string;
  type: LinkedType;
  method: VerifyMethod;
  submittedAt: string;
  step: "micro-deposit-sent" | "awaiting-code" | "admin-co-sign" | "name-match";
  attempts: number;
  expiresAt: string;
  note: string;
}

export interface DefaultChannelRule {
  use: LinkedUse;
  accountId: string;
  label: string;
  changedAt: string;
  gated: boolean;
  gateNote: string;
}

export interface MpesaLinkage {
  id: string;
  kind: "paybill" | "till" | "stk-consent";
  identifier: string;
  name: string;
  status: "registered" | "pending" | "expired";
  registeredAt: string;
  consentScope: string;
}

export interface LinkedAuditEvent {
  id: string;
  at: string;
  actor: string;
  action: string;
  detail: string;
  ref: string;
  tone: "blue" | "gold" | "green" | "red";
}

export interface LinkedAccountsDashboardData {
  summary: {
    linkedCount: number;
    verifiedCount: number;
    defaultPayoutLabel: string;
    defaultRepaymentLabel: string;
    updatedAt: string;
  };
  accounts: LinkedAccount[];
  verifications: LinkedVerificationItem[];
  defaults: DefaultChannelRule[];
  mpesa: MpesaLinkage[];
  audit: LinkedAuditEvent[];
}

export interface AddLinkedAccountInput {
  type: LinkedType;
  provider: string;
  identifier: string;
  accountName: string;
  label: string;
  method: VerifyMethod;
  setAsDefaultPayout: boolean;
  pin: string;
}

export type CommsChannel = "inapp" | "whatsapp" | "sms" | "email";
export type CommsThreadKind = "finance-officer" | "treasury" | "support" | "repayment-reminders" | "advance-officer";
export type CommsDirection = "in" | "out";
export type CommsBroadcastKind = "payment-due" | "statement-ready" | "advance-eligible" | "rate-change";
export type CommsAttachmentKind = "statement" | "receipt" | "schedule" | "policy";

export interface CommsMessage {
  id: string;
  threadId: string;
  direction: CommsDirection;
  author: string;
  body: string;
  at: string;
  channel: CommsChannel;
  read: boolean;
  attachments?: Array<{ id: string; name: string; kind: CommsAttachmentKind; sizeKb: number; ref: string }>;
}

export interface CommsThread {
  id: string;
  kind: CommsThreadKind;
  title: string;
  participant: string;
  participantRole: string;
  channel: CommsChannel;
  unread: number;
  lastPreview: string;
  lastAt: string;
  escalated: boolean;
  archived?: boolean;
  messages: CommsMessage[];
}

export interface CommsBroadcast {
  id: string;
  kind: CommsBroadcastKind;
  title: string;
  body: string;
  sentAt: string;
  channels: CommsChannel[];
  audience: string;
  actionable: { label: string; overlay: "loan" | "statement" | "advance" | "rate" } | null;
  acknowledged: boolean;
}

export interface CommsQuickAction {
  id: string;
  label: string;
  icon: string;
  threadKind: CommsThreadKind;
  template: string;
  tone: "blue" | "gold" | "green" | "crimson";
}

export interface CommsChannelPreference {
  id: string;
  topic: string;
  primary: CommsChannel;
  fallback: CommsChannel;
  quietHours: boolean;
  note: string;
}

export interface CommsAuditEvent {
  id: string;
  at: string;
  actor: string;
  action: string;
  detail: string;
  ref: string;
  tone: "blue" | "gold" | "green" | "crimson";
}

export interface CommsDashboardData {
  summary: {
    openThreads: number;
    unreadTotal: number;
    broadcastsMonth: number;
    attachmentsShared: number;
    updatedAt: string;
  };
  threads: CommsThread[];
  broadcasts: CommsBroadcast[];
  quickActions: CommsQuickAction[];
  attachments: Array<{ id: string; name: string; kind: CommsAttachmentKind; sizeKb: number; ref: string; threadId: string; sharedAt: string; byMe: boolean }>;
  preferences: CommsChannelPreference[];
  audit: CommsAuditEvent[];
}

export interface SendCommsMessageInput {
  threadId: string;
  body: string;
  channel: CommsChannel;
  attachmentIds: string[];
}

export interface AckBroadcastInput {
  broadcastId: string;
}

export type NotifChannel = "inapp" | "sms" | "whatsapp" | "email" | "push";
export type NotifEventKey =
  | "repayment.due"
  | "repayment.received"
  | "advance.approved"
  | "advance.disbursed"
  | "loan.disbursed"
  | "wallet.credit"
  | "wallet.debit"
  | "statement.ready"
  | "sos.contribution.due"
  | "sos.claim"
  | "virtual.credit"
  | "restructure.approved";

export interface NotifDelivery {
  channel: NotifChannel;
  status: "delivered" | "sent" | "failed" | "skipped";
  at: string;
}

export interface FinanceNotification {
  id: string;
  eventKey: NotifEventKey;
  title: string;
  body: string;
  at: string;
  read: boolean;
  muted: boolean;
  priority: "high" | "normal" | "low";
  amountKes?: number;
  deepLink: { label: string; to: string };
  deliveries: NotifDelivery[];
  archived: boolean;
}

export interface NotifMatrixRow {
  eventKey: NotifEventKey;
  label: string;
  group: "loans" | "wallet" | "statements" | "sos";
  description: string;
  enabled: Record<NotifChannel, boolean>;
  lockedChannels: NotifChannel[];
}

export interface AlertRule {
  id: string;
  kind: "balance-below" | "large-debit" | "repayment-missed" | "sos-low";
  label: string;
  description: string;
  active: boolean;
  thresholdKes: number;
  channels: NotifChannel[];
}

export interface DigestSettings {
  frequency: "off" | "daily" | "weekly";
  time: string;
  weekday: string;
  channels: NotifChannel[];
  includeSections: string[];
}

export interface QuietHoursSettings {
  enabled: boolean;
  start: string;
  end: string;
  timezone: string;
  overrideCritical: boolean;
  smsPerDayCap: number;
  smsSentToday: number;
}

export interface NotifTestResult {
  channel: NotifChannel;
  ok: boolean;
  note: string;
  at: string;
}

export interface NotifDashboardData {
  summary: { unread: number; today: number; week: number; muted: number; archived: number; updatedAt: string };
  notifications: FinanceNotification[];
  matrix: NotifMatrixRow[];
  alerts: AlertRule[];
  digest: DigestSettings;
  quietHours: QuietHoursSettings;
  tests: NotifTestResult[];
  audit: Array<{ id: string; at: string; actor: string; action: string; detail: string; ref: string; tone: "blue" | "gold" | "green" | "red" }>;
}

export type SettingsRepayModel = "fixed" | "payg" | "lump";
export type SettingsTheme = "light" | "dark";
export type SettingsDensity = "comfortable" | "compact";

export interface SecuritySettings {
  pinSet: boolean;
  pinChangedAt: string;
  twoFactorEnabled: boolean;
  twoFactorMethod: "authenticator" | "sms" | "none";
  dailyLimitKes: number;
  perTxLimitKes: number;
  monthlyLimitKes: number;
  whitelistEnforced: boolean;
  newPayeeHoldHours: number;
  walletFrozen: boolean;
}

export interface RepaymentDefaults {
  model: SettingsRepayModel;
  autoCollectChannelId: string;
  autoCollectLabel: string;
  graceDays: number;
  earlyClearPreference: "lump-sum" | "keep-schedule";
  earlyClearBonusPct: number;
  channelLocked: boolean;
}

export interface SettingsChannelPref {
  id: string;
  topic: string;
  primary: "inapp" | "sms" | "whatsapp" | "email";
  fallback: "inapp" | "sms" | "whatsapp" | "email";
  quiet: boolean;
}

export interface IntegrationStatus {
  id: string;
  label: string;
  category: "money" | "messaging" | "documents";
  detail: string;
  status: "ready-ui" | "configured" | "error";
  lastCheckedAt: string;
  latencyMs: number;
  note: string;
}

export interface ConsentRecord {
  id: string;
  at: string;
  purpose: string;
  scope: string;
  channel: string;
  granted: boolean;
  policyVersion: string;
}

export interface SettingsAuditEvent {
  id: string;
  at: string;
  actor: string;
  action: string;
  detail: string;
  ref: string;
  tone: "blue" | "gold" | "green" | "red";
}

export interface FinanceSettingsData {
  security: SecuritySettings;
  repayment: RepaymentDefaults;
  channels: SettingsChannelPref[];
  integrations: IntegrationStatus[];
  consents: ConsentRecord[];
  audit: SettingsAuditEvent[];
  updatedAt: string;
}

export interface ChangePinInput {
  currentPin: string;
  newPin: string;
  otp: string;
  adminCoSign: boolean;
}

export interface SetTwoFactorInput {
  enabled: boolean;
  method: "authenticator" | "sms";
  otp: string;
}

export type SupportTopic = "repayment" | "wallet" | "advances" | "statements" | "sos-fund" | "linked-accounts";
export type TicketCategory = "repayment" | "wallet-virtual" | "advance" | "statement" | "sos-fund" | "linked-account" | "dispute" | "security";
export type TicketPriority = "low" | "normal" | "high" | "urgent";
export type TicketStatus = "open" | "pending-finance" | "awaiting-member" | "resolved" | "closed";

export interface SupportAttachment {
  id: string;
  name: string;
  kind: "statement" | "receipt" | "schedule" | "screenshot" | "other";
  sizeKb: number;
  ref: string;
  sharedAt: string;
  byMe: boolean;
}

export interface TicketEvent {
  id: string;
  at: string;
  actor: string;
  action: string;
  detail: string;
}

export interface SupportTicket {
  id: string;
  category: TicketCategory;
  subject: string;
  message: string;
  priority: TicketPriority;
  status: TicketStatus;
  createdAt: string;
  updatedAt: string;
  dueAt: string;
  assignedTo: string;
  assignedRole: string;
  channel: "inapp" | "whatsapp" | "email";
  attachments: SupportAttachment[];
  relatedRef?: string;
  timeline: TicketEvent[];
}

export interface SupportFaq {
  id: string;
  topic: SupportTopic;
  question: string;
  answer: string;
  relatedTo?: string;
  helpful: number;
}

export interface SupportGuide {
  id: string;
  title: string;
  summary: string;
  duration: string;
  topic: SupportTopic;
  icon: string;
  steps: Array<{ title: string; detail: string }>;
  relatedTo: string;
  relatedLabel: string;
}

export interface SupportTransaction {
  id: string;
  date: string;
  label: string;
  amountKes: number;
  channel: string;
  status: "settled" | "processing" | "failed" | "reversed";
}

export interface SupportAuditEvent {
  id: string;
  at: string;
  actor: string;
  action: string;
  detail: string;
  ref: string;
  tone: "blue" | "gold" | "green" | "red";
}

export interface SupportDashboardData {
  summary: { open: number; awaitingFinance: number; resolvedMonth: number; medianFirstResponseHours: number; updatedAt: string };
  tickets: SupportTicket[];
  faqs: SupportFaq[];
  guides: SupportGuide[];
  transactions: SupportTransaction[];
  attachments: SupportAttachment[];
  audit: SupportAuditEvent[];
}

export interface CreateTicketInput {
  category: TicketCategory;
  priority: TicketPriority;
  subject: string;
  message: string;
  channel: SupportTicket["channel"];
  attachmentIds: string[];
}

export interface CreateDisputeInput {
  transactionId: string;
  reason: "duplicate" | "wrong-amount" | "not-received" | "unrecognized" | "other";
  detail: string;
  requestedOutcome: "reversal" | "investigation" | "correction";
  attachmentIds: string[];
  declaration: boolean;
}
