export type TimelineEventType =
  | "application"
  | "document"
  | "contract"
  | "finance"
  | "service"
  | "sos"
  | "comms"
  | "checkin";

export type TimelineActor = "Worker" | "WORKMO" | "Employer" | "System";

export type TimelineEvent = {
  id: string;
  at: string;
  type: TimelineEventType;
  title: string;
  detail: string;
  actor: TimelineActor;
  applicationRef?: string;
  href: string;
  hrefLabel: string;
};

export type PendingStatus = "overdue" | "due-soon" | "scheduled";

export type PendingItem = {
  id: string;
  activity: string;
  type: TimelineEventType;
  due: string;
  dueSort: number;
  status: PendingStatus;
  href: string;
  ctaLabel: string;
  note: string;
};

export type UpcomingCategory = "medical" | "visa" | "repayment" | "training" | "contract" | "review";

export type UpcomingDate = {
  id: string;
  title: string;
  category: UpcomingCategory;
  date: string;
  daysAway: number;
  href: string;
  note: string;
};

export type AppState =
  | "saved"
  | "contracted"
  | "applied"
  | "verifying"
  | "approved"
  | "secured"
  | "working"
  | "repaying"
  | "completed"
  | "rejected";

export type ApplicationHistory = {
  id: string;
  ref: string;
  jobTitle: string;
  employer: string;
  currentState: AppState;
  trail: { state: AppState; at: string; actor: TimelineActor; note: string }[];
};

export type FinanceEvent = {
  id: string;
  at: string;
  kind: "disbursement" | "repayment" | "advance" | "fee" | "wallet-transfer" | "sos-fund";
  title: string;
  amount: number;
  method: string;
  ref: string;
};

export type DocumentEvent = {
  id: string;
  at: string;
  kind: "upload" | "e-sign" | "verified" | "expiring" | "expired" | "procured";
  title: string;
  docType: string;
  ref: string;
  status: string;
};

export const eventTypeLabels: Record<TimelineEventType, string> = {
  application: "Application",
  document: "Document",
  contract: "Contract",
  finance: "Finance",
  service: "Service",
  sos: "SOS",
  comms: "Comms",
  checkin: "Check-in",
};

export const eventTypeTone: Record<TimelineEventType, string> = {
  application: "--brand-primary",
  document: "--brand-purple",
  contract: "--contract-local-first",
  finance: "--brand-accent",
  service: "--brand-info",
  sos: "--brand-sos",
  comms: "--brand-secondary",
  checkin: "--app-saved",
};

export const timelineEvents: TimelineEvent[] = [
  { id: "tl-01", at: "02 Feb 2025 · 19:12 EAT", type: "sos", title: "SOS incident triggered — employer abuse", detail: "Wages withheld and passport retained by the employer. Agent dispatched to your housing.", actor: "Worker", applicationRef: "WM-SOS-2025-0148", href: "/app/sos", hrefLabel: "Open SOS console" },
  { id: "tl-02", at: "02 Feb 2025 · 08:05 EAT", type: "finance", title: "SOS fund contribution received", detail: "KES 1,500 collected via M-Pesa Paybill 400200 · account WM-SOS-0081.", actor: "System", href: "/finance/sos-fund", hrefLabel: "Open SOS fund" },
  { id: "tl-03", at: "28 Jan 2025 · 07:45 EAT", type: "finance", title: "Cover instalment 1 of 3 received", detail: "KES 15,000 from Equity Bank ••••4412 against the first-month cover for Mombasa Port Logistics.", actor: "System", applicationRef: "WM-APP-2024-0881-LOCAL", href: "/finance/repayment", hrefLabel: "Open repayment plan" },
  { id: "tl-04", at: "25 Jan 2025 · 14:30 EAT", type: "application", title: "Application moved to verification", detail: "Expense legitimacy and employer confirmation pending on the warehouse assistant role.", actor: "WORKMO", applicationRef: "WM-APP-2025-0512-LOCAL", href: "/app/status", hrefLabel: "Open status" },
  { id: "tl-05", at: "24 Jan 2025 · 09:41 EAT", type: "application", title: "First-month-cover application submitted", detail: "Warehouse Assistant at Kilimanjaro Logistics Ltd · cover KES 28,000 over 3 months.", actor: "Worker", applicationRef: "WM-APP-2025-0512-LOCAL", href: "/app/local-jobs", hrefLabel: "Open local jobs" },
  { id: "tl-06", at: "21 Jan 2025 · 18:40 EAT", type: "comms", title: "Issue case opened — hours vs contract", detail: "DohaStar Contracting case WM-ISS-2025-0114 filed with WORKMO compliance.", actor: "Worker", applicationRef: "WM-ISS-2025-0114", href: "/app/employers", hrefLabel: "Open employers" },
  { id: "tl-07", at: "18 Jan 2025 · 16:40 EAT", type: "application", title: "Employer confirmed start date", detail: "Emirates Hospitality Group confirmed the front desk agent role starts 03 March 2025.", actor: "Employer", applicationRef: "WM-APP-2025-0438", href: "/app/status", hrefLabel: "Open status" },
  { id: "tl-08", at: "12 Jan 2025 · 11:20 EAT", type: "document", title: "Offer letter received from Al Noor Facilities", detail: "Offer letter for Facilities Technician added to the vault and queued for signature.", actor: "Employer", applicationRef: "WM-APP-2025-0412", href: "/app/documents", hrefLabel: "Open document vault" },
  { id: "tl-09", at: "11 Jan 2025 · 15:38 EAT", type: "contract", title: "Employment contract issued — 24 months", detail: "Al Noor Facilities Co. issued the employment contract. Signature still outstanding.", actor: "Employer", applicationRef: "WM-APP-2025-0412", href: "/app/contracts", hrefLabel: "Open contracts" },
  { id: "tl-10", at: "09 Jan 2025 · 08:55 EAT", type: "contract", title: "Contract chosen — Customizable", detail: "Sakura Precision Works contract signed: worker covers the air ticket line, WORKMO covers the rest.", actor: "Worker", applicationRef: "WM-APP-2025-0377", href: "/app/contracts", hrefLabel: "Open contracts" },
  { id: "tl-11", at: "06 Jan 2025 · 09:04 EAT", type: "document", title: "Employment contract e-signed", detail: "Japanese-terms contract signed with simulated hash 0x8f21c4ab. Audit entry written.", actor: "Worker", applicationRef: "WM-APP-2025-0377", href: "/app/documents", hrefLabel: "Open document vault" },
  { id: "tl-12", at: "04 Jan 2025 · 10:12 EAT", type: "document", title: "Offer letter signed — Al Noor Facilities", detail: "Facilities Technician offer letter signed at KES 88,000 – 112,000 per month.", actor: "Worker", applicationRef: "WM-APP-2025-0412", href: "/app/documents", hrefLabel: "Open document vault" },
  { id: "tl-13", at: "22 Dec 2024 · 08:15 EAT", type: "contract", title: "First-month-cover agreement signed", detail: "KES 45,000 cover for the heavy truck driver role · repayable in 3 equal instalments.", actor: "Worker", applicationRef: "WM-APP-2024-0881-LOCAL", href: "/app/local-jobs", hrefLabel: "Open local jobs" },
  { id: "tl-14", at: "12 Dec 2024 · 14:02 EAT", type: "finance", title: "Cover disbursed KES 45,000", detail: "Sent to Equity Bank ••••4412. Composition: transport 18,000 · tools 17,000 · food 10,000.", actor: "WORKMO", applicationRef: "WM-APP-2024-0881-LOCAL", href: "/finance/transactions", hrefLabel: "Open transactions" },
  { id: "tl-15", at: "05 Dec 2024 · 09:00 EAT", type: "application", title: "Verification factors cleared 5 / 5", detail: "Identity, references, expense legitimacy, prior defaults and employer confirmation all passed.", actor: "WORKMO", applicationRef: "WM-APP-2024-0881-LOCAL", href: "/app/status", hrefLabel: "Open status" },
  { id: "tl-16", at: "04 Dec 2024 · 08:15 EAT", type: "application", title: "Local application submitted — Heavy Truck Driver", detail: "Mombasa Port Logistics · cover requested KES 45,000.", actor: "Worker", applicationRef: "WM-APP-2024-0881-LOCAL", href: "/app/local-jobs", hrefLabel: "Open local jobs" },
  { id: "tl-17", at: "14 Nov 2024 · 22:40 EAT", type: "sos", title: "SOS incident — medical emergency (Dubai)", detail: "Workplace fall. Ambulance and 2 nights in hospital settled from the SOS fund.", actor: "Worker", applicationRef: "WM-SOS-2024-0312", href: "/app/sos", hrefLabel: "Open SOS console" },
  { id: "tl-18", at: "08 Oct 2024 · 12:00 EAT", type: "service", title: "Medical report procured by WORKMO", detail: "Report collected from Nairobi Hospital and attested for the Japan visa file.", actor: "WORKMO", href: "/app/services", hrefLabel: "Open services" },
  { id: "tl-19", at: "02 Oct 2024 · 16:20 EAT", type: "sos", title: "SOS incident — illegal stay (Doha)", detail: "Iqama transfer delayed 6 weeks. Transfer fee paid and a new sponsor secured.", actor: "Worker", applicationRef: "WM-SOS-2024-0298", href: "/app/sos", hrefLabel: "Open SOS console" },
  { id: "tl-20", at: "18 Sep 2024 · 10:30 EAT", type: "checkin", title: "Safety check-in streak reached 30", detail: "Thirty consecutive confirmed check-ins while on the Saudi assignment.", actor: "System", href: "/app/sos", hrefLabel: "Open check-ins" },
  { id: "tl-21", at: "21 Aug 2024 · 09:15 EAT", type: "sos", title: "SOS incident — employer abuse (Riyadh)", detail: "Four months of unpaid wages recovered through the labour office.", actor: "Worker", applicationRef: "WM-SOS-2024-0271", href: "/app/sos", hrefLabel: "Open SOS console" },
  { id: "tl-22", at: "12 Jun 2024 · 11:15 EAT", type: "document", title: "Passport scanned to vault", detail: "Passport B4••••81 stored with AES-256 encryption pending Phase 2 key rotation.", actor: "Worker", href: "/app/documents", hrefLabel: "Open document vault" },
  { id: "tl-23", at: "03 Apr 2024 · 08:40 EAT", type: "comms", title: "Case handler Grace Wambui assigned", detail: "Nairobi desk handler assigned to your account for all comms and escalations.", actor: "WORKMO", href: "/app/communications", hrefLabel: "Open communications" },
  { id: "tl-24", at: "19 Feb 2024 · 09:20 EAT", type: "checkin", title: "Check-in cadence set to every 12 hours abroad", detail: "Missed check-ins alert WORKMO after 15 minutes.", actor: "Worker", href: "/app/sos", hrefLabel: "Open check-ins" },
  { id: "tl-25", at: "18 Dec 2023 · 21:10 EAT", type: "sos", title: "SOS incident — medical emergency (Berlin)", detail: "Acute appendicitis. Insurance claim of KES 240,000 opened on your behalf.", actor: "Worker", applicationRef: "WM-SOS-2023-0142", href: "/app/sos", hrefLabel: "Open SOS console" },
  { id: "tl-26", at: "11 Jul 2023 · 14:05 EAT", type: "finance", title: "Quick advance of KES 20,000 cleared", detail: "Advance cleared from the July salary cycle. No arrears recorded.", actor: "WORKMO", href: "/finance/advances", hrefLabel: "Open advances" },
];

export const pendingItems: PendingItem[] = [
  { id: "pd-01", activity: "Replace expired good-conduct certificate", type: "document", due: "20 Jan 2025 · 17:00 EAT", dueSort: 20250120, status: "overdue", href: "/app/documents", ctaLabel: "Open vault", note: "Expired 12 days ago — the Japan file cannot progress without it." },
  { id: "pd-02", activity: "Confirm check-in schedule with your agent", type: "checkin", due: "25 Jan 2025 · 12:00 EAT", dueSort: 20250125, status: "overdue", href: "/app/sos", ctaLabel: "Open check-ins", note: "Ali Mwangi asked to align the 07:00 / 19:00 windows." },
  { id: "pd-03", activity: "Sign the repayment agreement — Al Noor Facilities", type: "contract", due: "03 Feb 2025 · 09:00 EAT", dueSort: 20250203, status: "due-soon", href: "/app/contracts", ctaLabel: "Open contracts", note: "Signature needed before the 24-month employment contract is released." },
  { id: "pd-04", activity: "Upload the good conduct certificate", type: "document", due: "04 Feb 2025 · 17:00 EAT", dueSort: 20250204, status: "due-soon", href: "/app/documents", ctaLabel: "Open vault", note: "Request it from Facilitation services if you do not have a copy." },
  { id: "pd-05", activity: "Pay cover instalment 2 of 3 — KES 15,000", type: "finance", due: "05 Feb 2025 · 07:00 EAT", dueSort: 20250205, status: "due-soon", href: "/finance/repayment", ctaLabel: "Open repayment", note: "Collected from Equity Bank ••••4412 unless you pay earlier." },
  { id: "pd-06", activity: "Confirm start date with Kilimanjaro Logistics", type: "application", due: "06 Feb 2025 · 12:00 EAT", dueSort: 20250206, status: "scheduled", href: "/app/status", ctaLabel: "Open status", note: "Factor 5 of the first-month-cover verification is waiting on this." },
  { id: "pd-07", activity: "Renew medical certificate (expires 28 Feb)", type: "document", due: "10 Feb 2025 · 17:00 EAT", dueSort: 20250210, status: "scheduled", href: "/app/documents", ctaLabel: "Open vault", note: "WORKMO can procure a new one — allow 5 working days." },
  { id: "pd-08", activity: "Complete safety training module 3", type: "service", due: "12 Feb 2025 · 18:00 EAT", dueSort: 20250212, status: "scheduled", href: "/app/services", ctaLabel: "Open services", note: "Required to keep your Gulf placement priority." },
  { id: "pd-09", activity: "Reply to case handler on WM-ISS-2025-0114", type: "comms", due: "13 Feb 2025 · 12:00 EAT", dueSort: 20250213, status: "scheduled", href: "/app/communications", ctaLabel: "Open comms", note: "Compliance needs your shift record to close the employer-hours case." },
  { id: "pd-10", activity: "Confirm next-of-kin details", type: "application", due: "16 Feb 2025 · 17:00 EAT", dueSort: 20250216, status: "scheduled", href: "/app/account", ctaLabel: "Open account", note: "Used by SOS dispatch — keep the phone number current." },
  { id: "pd-11", activity: "Attest visa renewal documents", type: "document", due: "22 Feb 2025 · 17:00 EAT", dueSort: 20250222, status: "scheduled", href: "/app/services", ctaLabel: "Open services", note: "Attestation through the Kenya embassy desk in Riyadh." },
  { id: "pd-12", activity: "Review employer terms — NordCare Health", type: "application", due: "26 Feb 2025 · 12:00 EAT", dueSort: 20250226, status: "scheduled", href: "/app/employers", ctaLabel: "Open employers", note: "Terms changed on 19 Dec 2024 — re-accept before your start date." },
];

export const upcomingDates: UpcomingDate[] = [
  { id: "up-01", title: "Cover instalment 2 due", category: "repayment", date: "05 Feb", daysAway: 3, href: "/finance/repayment", note: "KES 15,000 · Equity Bank ••••4412" },
  { id: "up-02", title: "Safety training module 3", category: "training", date: "12 Feb", daysAway: 10, href: "/app/services", note: "45-minute module, mobile friendly" },
  { id: "up-03", title: "Medical certificate expiry", category: "medical", date: "28 Feb", daysAway: 26, href: "/app/documents", note: "Renew through Facilitation services" },
  { id: "up-04", title: "Cover instalment 3 due", category: "repayment", date: "05 Mar", daysAway: 31, href: "/finance/repayment", note: "Final instalment · loan-free after this" },
  { id: "up-05", title: "Visa renewal window opens", category: "visa", date: "15 Mar", daysAway: 41, href: "/app/services", note: "Saudi — starts 90 days before expiry" },
  { id: "up-06", title: "Performance review — Mombasa Port Logistics", category: "review", date: "28 Mar", daysAway: 54, href: "/app/employers", note: "Renewal decision point" },
  { id: "up-07", title: "Qatar work permit renewal", category: "visa", date: "20 Apr", daysAway: 77, href: "/app/services", note: "Only relevant if the Qatar transfer proceeds" },
  { id: "up-08", title: "SOS fund annual review", category: "review", date: "15 Jun", daysAway: 133, href: "/finance/sos-fund", note: "Contribution rate is reviewed" },
  { id: "up-09", title: "Annual leave accrual", category: "contract", date: "01 Sep", daysAway: 211, href: "/app/contracts", note: "30 days accrue after 12 months" },
  { id: "up-10", title: "Al Noor contract anniversary", category: "contract", date: "04 Jan", daysAway: 335, href: "/app/contracts", note: "Renewal or exit decision" },
  { id: "up-11", title: "Nursing Council licence renewal", category: "review", date: "12 Nov", daysAway: 283, href: "/app/documents", note: "Licence 08••••42" },
  { id: "up-12", title: "Passport expiry reminder", category: "visa", date: "18 Jun", daysAway: 136, href: "/app/documents", note: "Passport B4••••81 · renew early" },
];

export const applicationHistories: ApplicationHistory[] = [
  {
    id: "ah-01",
    ref: "WM-APP-2025-0512-LOCAL",
    jobTitle: "Warehouse Assistant",
    employer: "Kilimanjaro Logistics Ltd",
    currentState: "verifying",
    trail: [
      { state: "saved", at: "22 Jan 2025 · 08:10 EAT", actor: "Worker", note: "Role saved to the local jobs bag." },
      { state: "contracted", at: "23 Jan 2025 · 17:45 EAT", actor: "Worker", note: "Local First-Month cover selected." },
      { state: "applied", at: "24 Jan 2025 · 09:41 EAT", actor: "Worker", note: "Comprehensive details submitted." },
      { state: "verifying", at: "25 Jan 2025 · 14:30 EAT", actor: "WORKMO", note: "Expense legitimacy and employer confirmation pending." },
    ],
  },
  {
    id: "ah-02",
    ref: "WM-APP-2025-0412",
    jobTitle: "Facilities Technician",
    employer: "Al Noor Facilities Co.",
    currentState: "applied",
    trail: [
      { state: "saved", at: "28 Dec 2024 · 11:05 EAT", actor: "Worker", note: "Job saved from the Gulf listing." },
      { state: "contracted", at: "02 Jan 2025 · 09:30 EAT", actor: "Worker", note: "Total Cover chosen — WORKMO finances all line items." },
      { state: "applied", at: "04 Jan 2025 · 10:12 EAT", actor: "Worker", note: "Offer letter signed and application released to the employer." },
    ],
  },
  {
    id: "ah-03",
    ref: "WM-APP-2025-0438",
    jobTitle: "Front Desk Agent",
    employer: "Emirates Hospitality Group",
    currentState: "verifying",
    trail: [
      { state: "saved", at: "30 Dec 2024 · 15:20 EAT", actor: "Worker", note: "Role saved from the hospitality listing." },
      { state: "contracted", at: "05 Jan 2025 · 10:05 EAT", actor: "Worker", note: "Half-Half chosen." },
      { state: "applied", at: "16 Jan 2025 · 12:26 EAT", actor: "Worker", note: "Application submitted with medical clearance." },
      { state: "verifying", at: "18 Jan 2025 · 16:40 EAT", actor: "WORKMO", note: "Employer confirming start date." },
    ],
  },
  {
    id: "ah-04",
    ref: "WM-APP-2025-0377",
    jobTitle: "Quality Inspector",
    employer: "Sakura Precision Works K.K.",
    currentState: "secured",
    trail: [
      { state: "saved", at: "12 Dec 2024 · 09:15 EAT", actor: "Worker", note: "Role saved from the Japan listing." },
      { state: "contracted", at: "20 Dec 2024 · 14:40 EAT", actor: "Worker", note: "Customizable contract chosen." },
      { state: "applied", at: "02 Jan 2025 · 11:20 EAT", actor: "Worker", note: "Application released with CoE request." },
      { state: "verifying", at: "04 Jan 2025 · 08:30 EAT", actor: "WORKMO", note: "Japanese language certificate verified." },
      { state: "approved", at: "06 Jan 2025 · 09:04 EAT", actor: "WORKMO", note: "Contract e-signed by both parties." },
      { state: "secured", at: "09 Jan 2025 · 08:55 EAT", actor: "WORKMO", note: "CoE issued — visa slot booked for 14 February." },
    ],
  },
  {
    id: "ah-05",
    ref: "WM-APP-2024-0881-LOCAL",
    jobTitle: "Heavy Truck Driver",
    employer: "Mombasa Port Logistics",
    currentState: "working",
    trail: [
      { state: "saved", at: "28 Nov 2024 · 10:00 EAT", actor: "Worker", note: "Role saved." },
      { state: "contracted", at: "01 Dec 2024 · 09:20 EAT", actor: "Worker", note: "Local First-Month cover selected." },
      { state: "applied", at: "04 Dec 2024 · 08:15 EAT", actor: "Worker", note: "Comprehensive details submitted." },
      { state: "verifying", at: "05 Dec 2024 · 09:00 EAT", actor: "WORKMO", note: "Five factors under review." },
      { state: "approved", at: "06 Dec 2024 · 11:30 EAT", actor: "WORKMO", note: "Cover of KES 45,000 approved." },
      { state: "working", at: "12 Dec 2024 · 14:02 EAT", actor: "System", note: "Cover disbursed — start confirmed for 16 December." },
    ],
  },
  {
    id: "ah-06",
    ref: "WM-APP-2024-0912",
    jobTitle: "Care Assistant",
    employer: "NordCare Health GmbH",
    currentState: "completed",
    trail: [
      { state: "saved", at: "02 Nov 2024 · 08:45 EAT", actor: "Worker", note: "Role saved." },
      { state: "contracted", at: "10 Nov 2024 · 16:10 EAT", actor: "Worker", note: "Total Cover chosen." },
      { state: "applied", at: "19 Dec 2024 · 17:02 EAT", actor: "Worker", note: "Application submitted with B1 German certificate." },
      { state: "verifying", at: "21 Dec 2024 · 09:30 EAT", actor: "WORKMO", note: "Nursing papers sent for recognition." },
      { state: "approved", at: "08 Jan 2025 · 14:20 EAT", actor: "WORKMO", note: "Recognition confirmed after 9 weeks." },
      { state: "completed", at: "28 Jan 2025 · 10:15 EAT", actor: "Worker", note: "Role accepted — deposit returned, loan-free." },
    ],
  },
  {
    id: "ah-07",
    ref: "WM-APP-2024-0455-LOCAL",
    jobTitle: "Machine Operator",
    employer: "Mavoko Agro Processing Ltd",
    currentState: "completed",
    trail: [
      { state: "saved", at: "20 Jul 2024 · 12:00 EAT", actor: "Worker", note: "Role saved." },
      { state: "applied", at: "29 Jul 2024 · 12:10 EAT", actor: "Worker", note: "Comprehensive details submitted." },
      { state: "verifying", at: "30 Jul 2024 · 09:00 EAT", actor: "WORKMO", note: "Factors verified 5 of 5." },
      { state: "approved", at: "31 Jul 2024 · 11:15 EAT", actor: "WORKMO", note: "Cover of KES 30,000 approved." },
      { state: "working", at: "01 Aug 2024 · 08:30 EAT", actor: "System", note: "Cover disbursed to Equity Bank ••••4412." },
      { state: "completed", at: "02 Nov 2024 · 15:45 EAT", actor: "Worker", note: "Settled early — KES 1,100 credited back." },
    ],
  },
  {
    id: "ah-08",
    ref: "WM-APP-2024-0311-LOCAL",
    jobTitle: "Hotel Cleaner",
    employer: "Blue Reef Hotels Ltd",
    currentState: "rejected",
    trail: [
      { state: "saved", at: "10 Jun 2024 · 09:30 EAT", actor: "Worker", note: "Role saved." },
      { state: "applied", at: "14 Jun 2024 · 09:55 EAT", actor: "Worker", note: "Comprehensive details submitted." },
      { state: "verifying", at: "15 Jun 2024 · 10:40 EAT", actor: "WORKMO", note: "Identity verified." },
      { state: "rejected", at: "17 Jun 2024 · 08:20 EAT", actor: "WORKMO", note: "Reference could not confirm the stated employment." },
    ],
  },
  {
    id: "ah-09",
    ref: "WM-APP-2023-0244-LOCAL",
    jobTitle: "Delivery Rider",
    employer: "Lake Region Deliveries",
    currentState: "completed",
    trail: [
      { state: "saved", at: "18 Apr 2023 · 11:00 EAT", actor: "Worker", note: "Role saved." },
      { state: "applied", at: "22 Apr 2023 · 14:18 EAT", actor: "Worker", note: "Comprehensive details submitted." },
      { state: "approved", at: "24 Apr 2023 · 12:00 EAT", actor: "WORKMO", note: "Cover of KES 26,000 approved." },
      { state: "working", at: "25 Apr 2023 · 08:00 EAT", actor: "System", note: "Cover disbursed to M-Pesa ••••072." },
      { state: "repaying", at: "25 May 2023 · 08:00 EAT", actor: "System", note: "Instalment 1 of 3 collected." },
      { state: "completed", at: "22 Jul 2023 · 10:30 EAT", actor: "System", note: "Repaid in full — eligible for the repeat-worker rate." },
    ],
  },
  {
    id: "ah-10",
    ref: "WM-APP-2022-0644-LOCAL",
    jobTitle: "Storekeeper",
    employer: "Bungoma Traders Ltd",
    currentState: "completed",
    trail: [
      { state: "saved", at: "12 Sep 2022 · 08:20 EAT", actor: "Worker", note: "Role saved." },
      { state: "applied", at: "19 Sep 2022 · 11:05 EAT", actor: "Worker", note: "Comprehensive details submitted." },
      { state: "approved", at: "21 Sep 2022 · 13:40 EAT", actor: "WORKMO", note: "Cover of KES 24,000 approved." },
      { state: "working", at: "22 Sep 2022 · 09:10 EAT", actor: "System", note: "Cover disbursed to Equity Bank ••••4412." },
      { state: "repaying", at: "22 Oct 2022 · 09:00 EAT", actor: "System", note: "Instalments collected monthly." },
      { state: "completed", at: "20 Dec 2022 · 16:00 EAT", actor: "System", note: "Repaid in full." },
    ],
  },
];

export const financeEvents: FinanceEvent[] = [
  { id: "fe-01", at: "02 Feb 2025 · 08:05 EAT", kind: "sos-fund", title: "SOS fund contribution", amount: 1500, method: "M-Pesa Paybill 400200", ref: "WM-SOS-0081" },
  { id: "fe-02", at: "28 Jan 2025 · 07:45 EAT", kind: "repayment", title: "Cover instalment 1 of 3 received", amount: 15000, method: "Equity Bank ••••4412", ref: "WM-APP-2024-0881-LOCAL" },
  { id: "fe-03", at: "12 Dec 2024 · 14:02 EAT", kind: "disbursement", title: "First-month cover disbursed", amount: 45000, method: "Equity Bank ••••4412", ref: "WM-APP-2024-0881-LOCAL" },
  { id: "fe-04", at: "04 Dec 2024 · 18:30 EAT", kind: "wallet-transfer", title: "Wallet top-up from M-Pesa", amount: 8000, method: "M-Pesa ••••072", ref: "WM-TXN-2024-1188" },
  { id: "fe-05", at: "04 Nov 2024 · 10:15 EAT", kind: "advance", title: "Quick advance cleared", amount: 20000, method: "Virtual account ••••2201", ref: "WM-ADV-2024-0455" },
  { id: "fe-06", at: "14 Oct 2024 · 09:40 EAT", kind: "repayment", title: "Cover instalment 3 of 3 — Kakamega role", amount: 10000, method: "KCB ••••9071", ref: "WM-APP-2024-0601-LOCAL" },
  { id: "fe-07", at: "12 Sep 2024 · 08:50 EAT", kind: "disbursement", title: "First-month cover disbursed", amount: 30000, method: "KCB ••••9071", ref: "WM-APP-2024-0601-LOCAL" },
  { id: "fe-08", at: "03 Aug 2024 · 07:20 EAT", kind: "fee", title: "Virtual account maintenance", amount: -180, method: "Virtual account ••••2201", ref: "WM-TXN-2024-0921" },
  { id: "fe-09", at: "22 Jul 2024 · 08:05 EAT", kind: "repayment", title: "Cover instalment 2 of 3 — Kisumu role", amount: 8667, method: "M-Pesa ••••072", ref: "WM-APP-2023-0244-LOCAL" },
  { id: "fe-10", at: "05 Jun 2024 · 08:10 EAT", kind: "sos-fund", title: "SOS fund contribution", amount: 1500, method: "M-Pesa Paybill 400200", ref: "WM-SOS-0081" },
];

export const documentEvents: DocumentEvent[] = [
  { id: "de-01", at: "12 Jan 2025 · 11:20 EAT", kind: "upload", title: "Offer letter received — Al Noor Facilities", docType: "offer-letter", ref: "WM-APP-2025-0412", status: "verified" },
  { id: "de-02", at: "06 Jan 2025 · 09:04 EAT", kind: "e-sign", title: "Employment contract signed — Sakura Precision", docType: "employment-contract", ref: "WM-APP-2025-0377", status: "signed" },
  { id: "de-03", at: "04 Jan 2025 · 10:12 EAT", kind: "e-sign", title: "Offer letter signed — Al Noor Facilities", docType: "offer-letter", ref: "WM-APP-2025-0412", status: "signed" },
  { id: "de-04", at: "22 Dec 2024 · 08:15 EAT", kind: "upload", title: "First-month-cover agreement filed", docType: "repayment-contract", ref: "WM-APP-2024-0881-LOCAL", status: "signed" },
  { id: "de-05", at: "15 Mar 2025 · 17:00 EAT", kind: "expiring", title: "Visa attestation due in 41 days", docType: "visa-stamp", ref: "WM-APP-2025-0412", status: "draft" },
  { id: "de-06", at: "28 Feb 2025 · 17:00 EAT", kind: "expiring", title: "Medical certificate expires in 26 days", docType: "medical", ref: "WM-DOC-2024-1102", status: "expiring" },
  { id: "de-07", at: "08 Oct 2024 · 12:00 EAT", kind: "procured", title: "Medical report procured by WORKMO", docType: "medical", ref: "WM-DOC-2024-1102", status: "verified" },
  { id: "de-08", at: "12 Jun 2024 · 11:15 EAT", kind: "upload", title: "Passport scanned to vault", docType: "passport", ref: "WM-DOC-2024-0771", status: "verified" },
  { id: "de-09", at: "18 Dec 2023 · 21:10 EAT", kind: "verified", title: "Nursing Council licence verified", docType: "certificate", ref: "WM-DOC-2023-0455", status: "verified" },
  { id: "de-10", at: "02 Nov 2023 · 12:00 EAT", kind: "expired", title: "Good conduct certificate expired", docType: "other", ref: "WM-DOC-2023-0212", status: "expired" },
];

export const stateOrder: AppState[] = ["saved", "contracted", "applied", "verifying", "approved", "secured", "working", "repaying", "completed", "rejected"];

export const auditNote = {
  title: "Audit & retention",
  body: "Every timeline entry is append-only and timestamped in EAT. Entries cannot be edited or deleted — corrections are added as new entries with the actor recorded. Records are retained for 7 years under Kenya's Data Protection Act 2019.",
  items: [
    "Actor recorded for every state change: Worker, WORKMO, Employer or System.",
    "Export files carry the same timestamps as the on-screen timeline.",
    "Request a certified copy for legal or visa purposes from Support (J-13).",
  ],
};
