/* Jobs & Services mock file for Oscar Kipkania (WM-MBR-00123). Dates are EAT.
   Only this worker has a file in Phase 1; other roles see the "no worker file" state. */

import type { AlertItem, CommandCenterData, FinanceSnapshot, MemberApp, PendingDoc, SavedJob, TimelineItem, WorkerFile } from "@/types/app";

export const WORKER_FILE: WorkerFile = {
  id: "WM-MBR-00123",
  name: "Oscar Kipkania",
  firstName: "Oscar",
  county: "Bungoma",
  recruiter: { id: "WM-RCT-0007", name: "Faith Chebet", hub: "Kakamega hub" },
};

export const APPLICATIONS: MemberApp[] = [
  { id: "WM-APP-2026-00412", jobId: "WM-JOB-0002", state: "verifying", contract: "total-cover", updatedAt: "2026-11-27T14:10:00+03:00", next: { label: "Submit your Gulf medical report", due: "2026-12-04T17:00:00+03:00", href: "/app/documents" } },
  { id: "WM-APP-2026-00388", jobId: "WM-JOB-0009", state: "contracted", contract: "local-first", updatedAt: "2026-11-24T09:30:00+03:00", next: { label: "Confirm your first-month cover", href: "/app/contracts" } },
  { id: "WM-APP-2026-00371", jobId: "WM-JOB-0014", state: "completed", contract: "local-first", updatedAt: "2026-09-30T16:00:00+03:00" },
  { id: "WM-APP-2026-00355", jobId: "WM-JOB-0007", state: "applied", contract: "user-covers-all", updatedAt: "2026-11-18T11:45:00+03:00" },
  { id: "WM-APP-2026-00341", jobId: "WM-JOB-0021", state: "rejected", updatedAt: "2026-10-29T10:00:00+03:00" },
  { id: "WM-APP-2026-00329", jobId: "WM-JOB-0026", state: "approved", contract: "local-first", updatedAt: "2026-11-14T13:20:00+03:00", next: { label: "Choose your start date", href: "/app/status" } },
  { id: "WM-APP-2026-00310", jobId: "WM-JOB-0020", state: "saved", updatedAt: "2026-11-22T18:05:00+03:00" },
  { id: "WM-APP-2026-00298", jobId: "WM-JOB-0010", state: "applied", contract: "half-half", updatedAt: "2026-11-10T08:15:00+03:00" },
  { id: "WM-APP-2026-00281", jobId: "WM-JOB-0024", state: "frozen", contract: "total-cover", updatedAt: "2026-10-02T12:00:00+03:00" },
  { id: "WM-APP-2026-00270", jobId: "WM-JOB-0027", state: "approved", contract: "local-first", updatedAt: "2026-11-03T15:40:00+03:00" },
];

export const SAVED: SavedJob[] = [
  { jobId: "WM-JOB-0002", savedAt: "2026-11-20T10:00:00+03:00", contract: "total-cover" },
  { jobId: "WM-JOB-0004", savedAt: "2026-11-21T10:00:00+03:00" },
  { jobId: "WM-JOB-0006", savedAt: "2026-11-21T11:00:00+03:00" },
  { jobId: "WM-JOB-0010", savedAt: "2026-11-22T09:00:00+03:00" },
  { jobId: "WM-JOB-0013", savedAt: "2026-11-22T12:00:00+03:00" },
  { jobId: "WM-JOB-0016", savedAt: "2026-11-23T08:30:00+03:00" },
  { jobId: "WM-JOB-0019", savedAt: "2026-11-23T14:00:00+03:00" },
  { jobId: "WM-JOB-0020", savedAt: "2026-11-22T18:05:00+03:00" },
  { jobId: "WM-JOB-0023", savedAt: "2026-11-25T10:00:00+03:00", contract: "half-half" },
  { jobId: "WM-JOB-0025", savedAt: "2026-11-26T10:00:00+03:00" },
  { jobId: "WM-JOB-0027", savedAt: "2026-11-27T10:00:00+03:00" },
];

export const DOCS: PendingDoc[] = [
  { id: "DOC-0412-01", name: "Medical fitness certificate", requiredFor: "WM-APP-2026-00412 · Gulf medical", status: "missing", due: "2026-12-04T17:00:00+03:00", action: "upload" },
  { id: "DOC-0412-02", name: "Police clearance (DCI)", requiredFor: "WM-APP-2026-00412 · Saudi Arabia", status: "verifying", due: "2026-12-09T17:00:00+03:00", action: "upload" },
  { id: "DOC-0412-03", name: "Offer letter (e-sign)", requiredFor: "WM-APP-2026-00412 · Gulf Star Security", status: "missing", due: "2026-12-03T17:00:00+03:00", action: "esign" },
  { id: "DOC-0412-05", name: "Arabic bio-data form", requiredFor: "Gulf roles", status: "missing", due: "2026-12-15T17:00:00+03:00", action: "upload" },
  { id: "DOC-0388-02", name: "Repayment contract (e-sign)", requiredFor: "WM-APP-2026-00388 · Local First-Month-Cover", status: "missing", due: "2026-12-06T17:00:00+03:00", action: "esign" },
  { id: "DOC-0329-01", name: "Start-date acknowledgement", requiredFor: "WM-APP-2026-00329 · Kakamega hub", status: "verifying", due: "2026-12-12T17:00:00+03:00", action: "upload" },
  { id: "DOC-0000-01", name: "Passport (bio page)", requiredFor: "All applications", status: "uploaded", due: "2027-02-01T17:00:00+03:00", action: "upload" },
  { id: "DOC-0000-02", name: "KRA PIN certificate", requiredFor: "All applications", status: "signed", due: "2026-12-01T17:00:00+03:00", action: "upload" },
  { id: "DOC-0000-03", name: "Certificate of good conduct", requiredFor: "All applications", status: "uploaded", due: "2027-01-20T17:00:00+03:00", action: "upload" },
  { id: "DOC-0000-04", name: "Next-of-kin consent form", requiredFor: "SOS fund & repatriation", status: "signed", due: "2027-01-10T17:00:00+03:00", action: "esign" },
];

export const FINANCE: FinanceSnapshot = {
  walletKes: 12400,
  approvedKes: 246000,
  loanKes: null,
  nextInstalment: null,
  nextNote: "Starts after your first salary is paid",
  sosFundKes: 4200,
  sosTier: "Standard",
  sosContributionKes: 500,
  sosCadence: "monthly",
  repaymentModel: "Fixed · 24 months (planned)",
};

export const ALERTS: AlertItem[] = [
  { id: "AL-01", tone: "critical", title: "Medical report due in 4 days", body: "Upload your Gulf medical for WM-APP-2026-00412 by 4 Dec 2026, or the security guard offer may lapse.", at: "2026-11-30T07:00:00+03:00", href: "/app/documents", cta: "Upload now" },
  { id: "AL-02", tone: "warn", title: "Offer letter needs your e-signature", body: "Review and sign the Gulf Star Security offer by 3 Dec 2026. You can sign on your phone.", at: "2026-11-29T16:20:00+03:00", href: "/app/documents", cta: "Review & sign" },
  { id: "AL-03", tone: "warn", title: "SOS fund contribution due 5 Dec", body: "KES 500 from your wallet on 5 Dec 2026, Standard tier.", at: "2026-11-28T09:00:00+03:00", href: "/app/sos", cta: "Manage SOS fund" },
  { id: "AL-04", tone: "ok", title: "Application WM-APP-2026-00329 approved", body: "Your Kakamega hub team has approved the placement. Choose your start date to continue.", at: "2026-11-14T13:20:00+03:00", href: "/app/status", cta: "View status" },
  { id: "AL-05", tone: "info", title: "3 new jobs match your preferences", body: "Gulf security and hospitality roles were posted this week.", at: "2026-11-29T08:00:00+03:00", href: "/app/jobs", cta: "See matches" },
  { id: "AL-06", tone: "info", title: "Faith Chebet is linked to your file", body: "Your recruiter from Kakamega hub can see your application status, not your bank details.", at: "2026-11-02T10:00:00+03:00", href: "/app/communications", cta: "Message Faith" },
];

export const TIMELINE: TimelineItem[] = [
  { id: "TL-01", at: "2026-11-27T14:10:00+03:00", title: "Verification started for WM-APP-2026-00412", kind: "app", group: "recent", href: "/app/status" },
  { id: "TL-02", at: "2026-11-24T09:30:00+03:00", title: "Local First-Month-Cover chosen for WM-APP-2026-00388", kind: "app", group: "recent", href: "/app/contracts" },
  { id: "TL-03", at: "2026-11-22T18:05:00+03:00", title: "Saved Bartender job in Abu Dhabi", kind: "job", group: "recent", href: "/app/jobs" },
  { id: "TL-04", at: "2026-11-21T10:00:00+03:00", title: "Passport bio page uploaded", kind: "doc", group: "recent", href: "/app/documents" },
  { id: "TL-05", at: "2026-11-14T13:20:00+03:00", title: "WM-APP-2026-00329 approved", kind: "app", group: "recent", href: "/app/status" },
  { id: "TL-06", at: "2026-12-01T08:00:00+03:00", title: "KRA PIN certificate signed", kind: "doc", group: "upcoming", href: "/app/documents" },
  { id: "TL-07", at: "2026-12-03T17:00:00+03:00", title: "Offer letter e-signature due", kind: "doc", group: "upcoming", href: "/app/documents" },
  { id: "TL-08", at: "2026-12-04T17:00:00+03:00", title: "Medical report due", kind: "doc", group: "upcoming", href: "/app/documents" },
  { id: "TL-09", at: "2026-12-05T09:00:00+03:00", title: "SOS fund contribution due (KES 500)", kind: "sos", group: "upcoming", href: "/app/sos" },
  { id: "TL-10", at: "2026-12-09T17:00:00+03:00", title: "Police clearance due", kind: "doc", group: "upcoming", href: "/app/documents" },
];

export const COMMAND_CENTER: CommandCenterData = {
  file: WORKER_FILE,
  applications: APPLICATIONS,
  saved: SAVED,
  docs: DOCS,
  finance: FINANCE,
  alerts: ALERTS,
  timeline: TIMELINE,
};
