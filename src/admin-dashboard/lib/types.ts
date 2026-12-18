/** Shared types — AD-10 search-param overlay schema + domain enums. */

/**
 * Deep-linkable overlay state for /admin/recruiters.
 * Every drawer/wizard/confirm writes to the URL: back closes, reload restores.
 */
export interface AdSearch {
  /** Recruiter detail drawer — recruiter id (WM-RCT-…) */
  recruiter?: string;
  /** Active drawer tab — profile|recruits|earnings|referrals|payouts|audit */
  tab?: string;
  /** Recruit (lead) detail drawer */
  recruit?: string;
  /** Payout run detail drawer */
  payout?: string;
  /** Commission detail drawer */
  commission?: string;
  /** Wizard overlay — onboard|payout|export */
  wizard?: string;
  /** Confirm dialog — "kind:id" (freeze|unfreeze|remove|model|approve|approvecom|clawback|solid|retry) */
  confirm?: string;
  /** Edit-recruiter modal — recruiter id */
  edit?: string;
  /** Single-commission instant pay */
  pay?: string;
  /** Preselected commission ids for the payout wizard (comma list) */
  sel?: string;
  /** Payout wizard scoped to one recruiter ("pay now" row action) */
  for?: string;
}

export type Role = "super" | "jobs" | "finance" | "verification" | "recruitment" | "sos" | "compliance";

/** AD-15 deep-linkable org settings drawers, vault editors, and confirm dialogs. */
export interface SettingsSearch {
  integration?: string;
  job?: string;
  webhook?: string;
  audit?: string;
  rule?: string;
  dialog?: string;
  subject?: string;
  confirm?: string;
  tab?: string;
  section?: string;
}

/** AD-14 deep-linkable reports, audit drawers, builder and schedule dialogs. */
export interface ReportsSearch {
  audit?: string;
  report?: string;
  cycle?: string;
  schedule?: string;
  dialog?: string;
  subject?: string;
  confirm?: string;
  tab?: string;
  preset?: string;
  sel?: string;
}

/** AD-13 deep-linkable comms drawers and send controls. */
export interface CommsSearch {
  broadcast?: string;
  thread?: string;
  template?: string;
  campaign?: string;
  receipt?: string;
  audience?: string;
  dialog?: string;
  subject?: string;
  confirm?: string;
  tab?: string;
  sel?: string;
}

/** AD-12 deep-linkable evidence drawers and guarded workflows. */
export interface ComplianceSearch {
  template?: string;
  document?: string;
  kyc?: string;
  employer?: string;
  policy?: string;
  consent?: string;
  dialog?: string;
  subject?: string;
  confirm?: string;
  tab?: string;
  sel?: string;
}

/** AD-11 overlays are route search params, not ephemeral component state. */
export interface TeamsSearch {
  member?: string;
  team?: string;
  request?: string;
  rule?: string;
  dialog?: string;
  subject?: string;
  confirm?: string;
  tab?: string;
  role?: string;
}

export type RecruiterStatus = "active" | "frozen" | "suspended" | "pending" | "removed";
export type CommissionModel = "per-head" | "recurring";
export type LeadStatus = "new" | "pending" | "active" | "onboarded" | "solid";
export type CommissionStatus = "pending" | "approved" | "paid" | "clawed-back";
export type PayoutStatus = "settled" | "processing" | "scheduled" | "failed";
export type PayChannel = "wallet" | "mpesa" | "bank";
