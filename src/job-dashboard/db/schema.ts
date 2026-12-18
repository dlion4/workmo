import { pgTable, text, integer, boolean, timestamp, jsonb, index } from "drizzle-orm/pg-core";
import type { Employer } from "@/job-dashboard/types/employers";
import type { LocalApplication, LocalJob, LocalLoan } from "@/job-dashboard/data/local-jobs";
import type { SosIncident } from "@/job-dashboard/data/sos";
import type { CommsMessage } from "@/job-dashboard/data/communications";
import type { Ticket } from "@/job-dashboard/data/support";
import type { AccountAudit, AccountChangeRequest, WorkerProfile } from "@/job-dashboard/data/account";
import type { FinanceAlert, FinanceLoan } from "@/job-dashboard/data/finance";
import type { JournalNote, ReconciliationException } from "@/job-dashboard/data/finance-records";
import type { RepaymentLoan } from "@/job-dashboard/data/repayment";
import type { SalaryMandate, VirtualActivity } from "@/job-dashboard/data/virtual-account";
import type { AdvanceRecord } from "@/job-dashboard/data/advances";
import type { SavingsGoal, ScheduledTransfer, WalletActivity } from "@/job-dashboard/data/wallet";
import type { DepositRecord, ScheduledDeposit } from "@/job-dashboard/data/deposits";

/**
 * WORKMO employer directory (J-8). Key filterable fields are indexed columns;
 * the full read-model (terms, placements, reviews, docs) is stored as jsonb so
 * the service layer signature matches the future API payload 1:1.
 */
export const employers = pgTable(
  "employers",
  {
    id: text("id").primaryKey(),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    legalEntity: text("legal_entity").notNull(),
    country: text("country").notNull(),
    city: text("city").notNull(),
    region: text("region").notNull(),
    sector: text("sector").notNull(),
    sectorLabel: text("sector_label").notNull(),
    verified: boolean("verified").notNull().default(false),
    license: text("license").notNull(),
    rating: integer("rating_x10").notNull(),
    reviewCount: integer("review_count").notNull(),
    placements: integer("placements").notNull(),
    activePlacements: integer("active_placements").notNull(),
    payload: jsonb("payload").$type<Employer>().notNull(),
    syncedAt: timestamp("synced_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("employers_region_idx").on(table.region), index("employers_sector_idx").on(table.sector)],
);

export const employerSavedSearch = pgTable("employer_saved_search", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  region: text("region").notNull(),
  sector: text("sector").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/**
 * J-9 local jobs — first-month-cover roles inside Kenya.
 * `payload` holds the full read-model (requirements, cover lines, shifts).
 */
export const localJobs = pgTable(
  "local_jobs",
  {
    id: text("id").primaryKey(),
    slug: text("slug").notNull(),
    title: text("title").notNull(),
    sector: text("sector").notNull(),
    sectorLabel: text("sector_label").notNull(),
    county: text("county").notNull(),
    town: text("town").notNull(),
    employer: text("employer").notNull(),
    salary: integer("salary").notNull(),
    coverCap: integer("cover_cap").notNull(),
    coverEligible: boolean("cover_eligible").notNull().default(true),
    status: text("status").notNull(),
    payload: jsonb("payload").$type<LocalJob>().notNull(),
    syncedAt: timestamp("synced_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("local_jobs_county_idx").on(table.county), index("local_jobs_sector_idx").on(table.sector)],
);

/** J-9 local first-month-cover applications (verification queue). */
export const localApplications = pgTable(
  "local_applications",
  {
    id: text("id").primaryKey(),
    ref: text("ref").notNull(),
    jobId: text("job_id").notNull(),
    jobTitle: text("job_title").notNull(),
    employer: text("employer").notNull(),
    county: text("county").notNull(),
    status: text("status").notNull(),
    amountCovered: integer("amount_covered").notNull(),
    monthlyInstalment: integer("monthly_instalment").notNull(),
    submittedAt: timestamp("submitted_at", { withTimezone: true }).notNull().defaultNow(),
    payload: jsonb("payload").$type<LocalApplication>().notNull(),
  },
  (table) => [index("local_applications_status_idx").on(table.status)],
);

/** J-14 settings — channel matrix, appearance preferences, sessions and consent. */
export const settingsPreferences = pgTable("settings_preferences", {
  id: text("id").primaryKey(),
  key: text("key").notNull(),
  value: jsonb("value").$type<unknown>().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const settingsChannels = pgTable(
  "settings_channels",
  {
    id: text("id").primaryKey(),
    class: text("class").notNull(),
    label: text("label").notNull(),
    detail: text("detail").notNull(),
    channels: jsonb("channels").$type<Record<string, boolean>>().notNull(),
    locked: boolean("locked").notNull().default(false),
    costNote: text("cost_note").notNull(),
  },
  (table) => [index("settings_channels_class_idx").on(table.class)],
);

export const settingsConsent = pgTable(
  "settings_consent",
  {
    id: text("id").primaryKey(),
    purpose: text("purpose").notNull(),
    basis: text("basis").notNull(),
    granted: text("granted").notNull(),
    status: text("status").notNull(),
    scope: text("scope").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("settings_consent_status_idx").on(table.status)],
);

/** J-14 audit trail for every settings change. */
export const settingsAudit = pgTable("settings_audit", {
  id: text("id").primaryKey(),
  at: text("at").notNull(),
  actor: text("actor").notNull(),
  action: text("action").notNull(),
  detail: text("detail").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** F-6 wallet state — balance, savings pool, limits & security flags for WM-WAL-0081. */
export const walletStateTable = pgTable("wallet_state", {
  id: text("id").primaryKey(),
  balanceKes: integer("balance_kes").notNull(),
  pendingInKes: integer("pending_in_kes").notNull(),
  savingsBalanceKes: integer("savings_balance_kes").notNull(),
  dailyTransferCapKes: integer("daily_transfer_cap_kes").notNull(),
  dailyUsedKes: integer("daily_used_kes").notNull(),
  maxBalanceKes: integer("max_balance_kes").notNull(),
  whitelistOnly: boolean("whitelist_only").notNull().default(true),
  twoFactorEnabled: boolean("two_factor_enabled").notNull().default(true),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/** F-6 savings goals with progress ring & target dates. */
export const walletGoals = pgTable(
  "wallet_goals",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    targetKes: integer("target_kes").notNull(),
    currentKes: integer("current_kes").notNull(),
    status: text("status").notNull(),
    payload: jsonb("payload").$type<SavingsGoal>().notNull(),
    sortOrder: integer("sort_order").notNull().default(100),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("wallet_goals_status_idx").on(table.status)],
);

/** F-6 wallet credits & debits scoped to WM-WAL-0081. */
export const walletActivities = pgTable(
  "wallet_activities",
  {
    id: text("id").primaryKey(),
    ref: text("ref").notNull(),
    type: text("type").notNull(),
    status: text("status").notNull(),
    amountKes: integer("amount_kes").notNull(),
    balanceAfterKes: integer("balance_after_kes").notNull(),
    payload: jsonb("payload").$type<WalletActivity>().notNull(),
    sortOrder: integer("sort_order").notNull().default(100),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("wallet_activities_type_idx").on(table.type), index("wallet_activities_status_idx").on(table.status)],
);

/** F-6 scheduled recurring wallet & savings transfers. */
export const walletScheduled = pgTable(
  "wallet_scheduled_transfers",
  {
    id: text("id").primaryKey(),
    ref: text("ref").notNull(),
    kind: text("kind").notNull(),
    status: text("status").notNull(),
    amountKes: integer("amount_kes").notNull(),
    payload: jsonb("payload").$type<ScheduledTransfer>().notNull(),
    sortOrder: integer("sort_order").notNull().default(100),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("wallet_scheduled_status_idx").on(table.status)],
);

/** F-6 append-only security & access audit trail for the wallet. */
export const walletAudit = pgTable(
  "wallet_audit",
  {
    id: text("id").primaryKey(),
    at: text("at").notNull(),
    actor: text("actor").notNull(),
    action: text("action").notNull(),
    ref: text("ref").notNull(),
    detail: text("detail").notNull(),
    ip: text("ip").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("wallet_audit_ref_idx").on(table.ref)],
);

/** F-5 advances & quick loans — applications, active advances, schedules & repayments. */
export const financeAdvances = pgTable(
  "finance_advances",
  {
    id: text("id").primaryKey(),
    ref: text("ref").notNull(),
    productKey: text("product_key").notNull(),
    product: text("product").notNull(),
    amountKes: integer("amount_kes").notNull(),
    termMonths: integer("term_months").notNull(),
    instalmentKes: integer("instalment_kes").notNull(),
    balanceKes: integer("balance_kes").notNull(),
    repaidKes: integer("repaid_kes").notNull(),
    status: text("status").notNull(),
    channel: text("channel").notNull(),
    ledgerRef: text("ledger_ref").notNull(),
    payload: jsonb("payload").$type<AdvanceRecord>().notNull(),
    sortOrder: integer("sort_order").notNull().default(100),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("finance_advances_status_idx").on(table.status), index("finance_advances_product_idx").on(table.productKey)],
);

/** F-5 worker auto-deduct mandate preferences for advances. */
export const financeAdvanceSettings = pgTable("finance_advance_settings", {
  id: text("id").primaryKey(),
  enabled: boolean("enabled").notNull().default(true),
  primaryRail: text("primary_rail").notNull(),
  fallbackRail: text("fallback_rail").notNull(),
  reminderHoursBefore: integer("reminder_hours_before").notNull().default(48),
  sweepOnPayday: boolean("sweep_on_payday").notNull().default(true),
  lastRunAt: text("last_run_at").notNull(),
  lastRunStatus: text("last_run_status").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/** F-5 append-only audit log for advance applications, disbursements, repayments & restructures. */
export const financeAdvanceAudit = pgTable(
  "finance_advance_audit",
  {
    id: text("id").primaryKey(),
    at: text("at").notNull(),
    actor: text("actor").notNull(),
    action: text("action").notNull(),
    ref: text("ref").notNull(),
    detail: text("detail").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("finance_advance_audit_ref_idx").on(table.ref)],
);

/** F-4 virtual bank account activity & transfers out. */
export const virtualAccountTransfers = pgTable(
  "virtual_account_transfers",
  {
    id: text("id").primaryKey(),
    ref: text("ref").notNull(),
    at: text("at").notNull(),
    type: text("type").notNull(),
    title: text("title").notNull(),
    counterparty: text("counterparty").notNull(),
    channel: text("channel").notNull(),
    amountKes: integer("amount_kes").notNull(),
    balanceAfterKes: integer("balance_after_kes").notNull(),
    status: text("status").notNull(),
    payload: jsonb("payload").$type<VirtualActivity>().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("virtual_transfers_type_idx").on(table.type), index("virtual_transfers_status_idx").on(table.status)],
);

/** F-4 employer salary redirect mandates into the virtual account. */
export const virtualSalaryMandates = pgTable(
  "virtual_salary_mandates",
  {
    id: text("id").primaryKey(),
    ref: text("ref").notNull(),
    employer: text("employer").notNull(),
    country: text("country").notNull(),
    sharePct: integer("share_pct").notNull(),
    status: text("status").notNull(),
    autoRepay: boolean("auto_repay").notNull().default(true),
    payload: jsonb("payload").$type<SalaryMandate>().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("virtual_mandates_status_idx").on(table.status)],
);

/** F-4 virtual account access & security audit log. */
export const virtualAccountAudit = pgTable(
  "virtual_account_audit",
  {
    id: text("id").primaryKey(),
    at: text("at").notNull(),
    actor: text("actor").notNull(),
    action: text("action").notNull(),
    detail: text("detail").notNull(),
    ip: text("ip").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("virtual_audit_created_idx").on(table.createdAt)],
);

/** F-3 repayment plans — locked model, term history and auto-collection per loan. */
export const repaymentPlans = pgTable(
  "repayment_plans",
  {
    id: text("id").primaryKey(),
    loanRef: text("loan_ref").notNull(),
    model: text("model"),
    termMonths: integer("term_months").notNull(),
    instalmentKes: integer("instalment_kes").notNull(),
    outstandingKes: integer("outstanding_kes").notNull(),
    lockedAt: text("locked_at"),
    payload: jsonb("payload").$type<RepaymentLoan>().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("repayment_plans_loan_idx").on(table.loanRef)],
);

/** F-3 repayment history — model locks, restructures, early repayments, auto-collect. */
export const repaymentHistory = pgTable(
  "repayment_history",
  {
    id: text("id").primaryKey(),
    at: text("at").notNull(),
    kind: text("kind").notNull(),
    actor: text("actor").notNull(),
    title: text("title").notNull(),
    detail: text("detail").notNull(),
    loanRef: text("loan_ref").notNull(),
    amountKes: integer("amount_kes"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("repayment_history_loan_idx").on(table.loanRef)],
);

/** F-2 journal notes attached to a transaction (per-tx notes + tags). */
export const financeJournalNotes = pgTable(
  "finance_journal_notes",
  {
    id: text("id").primaryKey(),
    txRef: text("tx_ref").notNull(),
    body: text("body").notNull(),
    tags: jsonb("tags").$type<string[]>().notNull(),
    at: text("at").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("finance_journal_notes_tx_idx").on(table.txRef)],
);

/** F-2 reconciliation exceptions — statement vs internal ledger mismatches. */
export const financeReconciliationExceptions = pgTable(
  "finance_reconciliation_exceptions",
  {
    id: text("id").primaryKey(),
    txRef: text("tx_ref").notNull(),
    kind: text("kind").notNull(),
    amountKes: integer("amount_kes").notNull(),
    status: text("status").notNull(),
    detected: text("detected").notNull(),
    resolution: text("resolution"),
    payload: jsonb("payload").$type<ReconciliationException>().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("finance_recon_status_idx").on(table.status), index("finance_recon_tx_idx").on(table.txRef)],
);

/** F-1 finance transactions — double-entry mirrored records for the worker. */
export const financeTransactions = pgTable(
  "finance_transactions",
  {
    id: text("id").primaryKey(),
    at: text("at").notNull(),
    type: text("type").notNull(),
    title: text("title").notNull(),
    counterparty: text("counterparty").notNull(),
    amountKes: integer("amount_kes").notNull(),
    channel: text("channel").notNull(),
    status: text("status").notNull(),
    balanceAfterKes: integer("balance_after_kes").notNull(),
    ref: text("ref").notNull(),
    account: text("account").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("finance_transactions_type_idx").on(table.type), index("finance_transactions_status_idx").on(table.status)],
);

/** F-1 finance loans with amortisation payload. */
export const financeLoans = pgTable(
  "finance_loans",
  {
    id: text("id").primaryKey(),
    ref: text("ref").notNull(),
    contractType: text("contract_type").notNull(),
    status: text("status").notNull(),
    principalKes: integer("principal_kes").notNull(),
    balanceKes: integer("balance_kes").notNull(),
    payload: jsonb("payload").$type<FinanceLoan>().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("finance_loans_status_idx").on(table.status)],
);

/** F-1 finance alerts — repayment, credit, eligibility and statement events. */
export const financeAlerts = pgTable(
  "finance_alerts",
  {
    id: text("id").primaryKey(),
    kind: text("kind").notNull(),
    title: text("title").notNull(),
    priority: text("priority").notNull(),
    read: boolean("read").notNull().default(false),
    href: text("href").notNull(),
    amountKes: integer("amount_kes"),
    payload: jsonb("payload").$type<FinanceAlert>().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("finance_alerts_read_idx").on(table.read), index("finance_alerts_kind_idx").on(table.kind)],
);

/** J-15 worker identity profile — only self-editable identity fields are written here. */
export const accountProfiles = pgTable("account_profiles", {
  id: text("id").primaryKey(),
  payload: jsonb("payload").$type<WorkerProfile>().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/** J-15 admin-gated money-routing and account-action requests. */
export const accountChangeRequests = pgTable(
  "account_change_requests",
  {
    id: text("id").primaryKey(),
    ref: text("ref").notNull(),
    type: text("type").notNull(),
    label: text("label").notNull(),
    currentMasked: text("current_masked").notNull(),
    requestedMasked: text("requested_masked").notNull(),
    reason: text("reason").notNull(),
    status: text("status").notNull(),
    submittedAt: text("submitted_at").notNull(),
    updatedAt: text("updated_at_text").notNull(),
    sla: text("sla").notNull(),
    adminNote: text("admin_note").notNull(),
    payload: jsonb("payload").$type<AccountChangeRequest>().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("account_change_requests_status_idx").on(table.status), index("account_change_requests_type_idx").on(table.type)],
);

/** J-15 append-only account audit trail. */
export const accountAuditTrail = pgTable(
  "account_audit_trail",
  {
    id: text("id").primaryKey(),
    at: text("at").notNull(),
    actor: text("actor").notNull(),
    action: text("action").notNull(),
    detail: text("detail").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("account_audit_at_idx").on(table.createdAt)],
);

/** J-13 support tickets — intake, status, SLA and timeline. */
export const supportTickets = pgTable(
  "support_tickets",
  {
    id: text("id").primaryKey(),
    ref: text("ref").notNull(),
    subject: text("subject").notNull(),
    category: text("category").notNull(),
    priority: text("priority").notNull(),
    status: text("status").notNull(),
    opened: text("opened").notNull(),
    slaDue: text("sla_due").notNull(),
    slaState: text("sla_state").notNull(),
    linkedRef: text("linked_ref"),
    attachments: integer("attachments").notNull().default(0),
    payload: jsonb("payload").$type<Ticket>().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("support_tickets_status_idx").on(table.status), index("support_tickets_category_idx").on(table.category)],
);

/** J-12 communications threads with WORKMO, agents, SOS ops and employers. */
export const commsThreads = pgTable(
  "comms_threads",
  {
    id: text("id").primaryKey(),
    ref: text("ref").notNull(),
    kind: text("kind").notNull(),
    title: text("title").notNull(),
    subtitle: text("subtitle").notNull(),
    channel: text("channel").notNull(),
    status: text("status").notNull(),
    unread: integer("unread").notNull().default(0),
    lastAt: text("last_at").notNull(),
    lastPreview: text("last_preview").notNull(),
    priority: text("priority").notNull(),
    linkedRef: text("linked_ref"),
    archived: boolean("archived").notNull().default(false),
    slaLabel: text("sla_label").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("comms_threads_kind_idx").on(table.kind), index("comms_threads_archived_idx").on(table.archived)],
);

/** J-12 messages inside a thread (bubbles, attachments, channel, delivery). */
export const commsMessages = pgTable(
  "comms_messages",
  {
    id: text("id").primaryKey(),
    threadId: text("thread_id").notNull(),
    from: text("from").notNull(),
    author: text("author").notNull(),
    role: text("role").notNull(),
    at: text("at").notNull(),
    body: text("body").notNull(),
    channel: text("channel").notNull(),
    delivery: text("delivery").notNull(),
    payload: jsonb("payload").$type<CommsMessage>().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("comms_messages_thread_idx").on(table.threadId)],
);

/** J-12 broadcast inbox — mass comms with delivery badges. */
export const commsBroadcasts = pgTable(
  "comms_broadcasts",
  {
    id: text("id").primaryKey(),
    category: text("category").notNull(),
    title: text("title").notNull(),
    body: text("body").notNull(),
    sentAt: text("sent_at").notNull(),
    audience: text("audience").notNull(),
    channels: jsonb("channels").$type<string[]>().notNull(),
    delivery: text("delivery").notNull(),
    actionLabel: text("action_label").notNull(),
    href: text("href").notNull(),
    read: boolean("read").notNull().default(false),
    costKes: integer("cost_kes").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("comms_broadcasts_category_idx").on(table.category)],
);

/** J-11 timeline events — the worker's full chronological story (append-only). */
export const timelineEvents = pgTable(
  "timeline_events",
  {
    id: text("id").primaryKey(),
    at: text("at").notNull(),
    type: text("type").notNull(),
    title: text("title").notNull(),
    detail: text("detail").notNull(),
    actor: text("actor").notNull(),
    applicationRef: text("application_ref"),
    href: text("href").notNull(),
    hrefLabel: text("href_label").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("timeline_events_type_idx").on(table.type)],
);

/** J-11 pending activities with due dates and completion state. */
export const timelinePending = pgTable(
  "timeline_pending",
  {
    id: text("id").primaryKey(),
    activity: text("activity").notNull(),
    type: text("type").notNull(),
    due: text("due").notNull(),
    dueSort: integer("due_sort").notNull(),
    status: text("status").notNull(),
    href: text("href").notNull(),
    ctaLabel: text("cta_label").notNull(),
    note: text("note").notNull(),
    doneAt: text("done_at"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("timeline_pending_status_idx").on(table.status)],
);

/** J-11 upcoming dates — medical expiry, visa renewal, repayments, training, contract ends. */
export const timelineUpcoming = pgTable(
  "timeline_upcoming",
  {
    id: text("id").primaryKey(),
    title: text("title").notNull(),
    category: text("category").notNull(),
    date: text("date").notNull(),
    daysAway: integer("days_away").notNull(),
    href: text("href").notNull(),
    note: text("note").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("timeline_upcoming_category_idx").on(table.category)],
);

/** J-10 SOS incidents — the trigger + incident console. */
export const sosIncidents = pgTable(
  "sos_incidents",
  {
    id: text("id").primaryKey(),
    ref: text("ref").notNull(),
    category: text("category").notNull(),
    categoryLabel: text("category_label").notNull(),
    severity: text("severity").notNull(),
    status: text("status").notNull(),
    country: text("country").notNull(),
    city: text("city").notNull(),
    worker: text("worker").notNull(),
    agent: text("agent").notNull(),
    agentDesk: text("agent_desk").notNull(),
    startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
    familyNotified: boolean("family_notified").notNull().default(false),
    consulateNotified: boolean("consulate_notified").notNull().default(false),
    payload: jsonb("payload").$type<SosIncident>().notNull(),
  },
  (table) => [index("sos_incidents_status_idx").on(table.status), index("sos_incidents_category_idx").on(table.category)],
);

/** J-10 safety check-ins — cadence while abroad, missed check-ins alert WORKMO. */
export const sosCheckIns = pgTable("sos_checkins", {
  id: text("id").primaryKey(),
  at: text("at").notNull(),
  place: text("place").notNull(),
  method: text("method").notNull(),
  status: text("status").notNull(),
  note: text("note").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** J-10 SOS fund — contributions, top-ups and claims against the fund. */
export const sosFundEntries = pgTable(
  "sos_fund_entries",
  {
    id: text("id").primaryKey(),
    at: text("at").notNull(),
    amount: integer("amount").notNull(),
    method: text("method").notNull(),
    type: text("type").notNull(),
    balanceAfter: integer("balance_after").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("sos_fund_type_idx").on(table.type)],
);

/** J-9 active + historical local cover loans with the 3-month schedule. */
export const localLoans = pgTable(
  "local_loans",
  {
    id: text("id").primaryKey(),
    applicationRef: text("application_ref").notNull(),
    worker: text("worker").notNull(),
    employer: text("employer").notNull(),
    county: text("county").notNull(),
    amountDisbursed: integer("amount_disbursed").notNull(),
    monthly: integer("monthly").notNull(),
    termMonths: integer("term_months").notNull(),
    instalmentsPaid: integer("instalments_paid").notNull(),
    status: text("status").notNull(),
    nextDue: text("next_due").notNull(),
    disbursedAt: timestamp("disbursed_at", { withTimezone: true }).notNull().defaultNow(),
    payload: jsonb("payload").$type<LocalLoan>().notNull(),
  },
  (table) => [index("local_loans_status_idx").on(table.status)],
);

/** F-7 deposit records — wallet/virtual account funding via M-Pesa, bank, agent, salary, P2P. */
export const financeDeposits = pgTable(
  "finance_deposits",
  {
    id: text("id").primaryKey(),
    ref: text("ref").notNull(),
    at: text("at").notNull(),
    destination: text("destination").notNull(),
    rail: text("rail").notNull(),
    amountKes: integer("amount_kes").notNull(),
    feeKes: integer("fee_kes").notNull(),
    status: text("status").notNull(),
    payload: jsonb("payload").$type<DepositRecord>().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("finance_deposits_status_idx").on(table.status), index("finance_deposits_rail_idx").on(table.rail)],
);

/** F-7 scheduled / recurring deposit rules. */
export const financeDepositSchedules = pgTable(
  "finance_deposit_schedules",
  {
    id: text("id").primaryKey(),
    ref: text("ref").notNull(),
    destination: text("destination").notNull(),
    rail: text("rail").notNull(),
    amountKes: integer("amount_kes").notNull(),
    status: text("status").notNull(),
    payload: jsonb("payload").$type<ScheduledDeposit>().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("finance_deposit_schedules_status_idx").on(table.status)],
);
