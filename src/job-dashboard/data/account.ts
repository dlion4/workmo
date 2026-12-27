export type Gender = "Female" | "Male" | "Non-binary" | "Prefer not to say";

export type WorkerProfile = {
  id: string;
  legalName: string;
  preferredName: string;
  dateOfBirth: string;
  gender: Gender;
  nationalIdMasked: string;
  passportMasked: string;
  photoInitials: string;
  county: string;
  subCounty: string;
  address: string;
  email: string;
  mobileMasked: string;
  nextOfKinName: string;
  nextOfKinRelation: string;
  nextOfKinPhoneMasked: string;
  kycStatus: "verified" | "pending" | "action-required";
  profileUpdatedAt: string;
};

export type MoneyRouting = {
  mobileMasked: string;
  mpesaName: string;
  bankName: string;
  bankAccountName: string;
  bankAccountMasked: string;
  bankBranch: string;
  virtualBank: string;
  virtualAccountName: string;
  virtualAccountMasked: string;
  currency: "KES";
  defaultRepayment: "M-Pesa" | "Bank";
  defaultDisbursement: "M-Pesa" | "Bank";
  walletPinState: "set" | "reset-required";
  oldRouteActive: boolean;
};

export type KycDocument = {
  id: string;
  name: string;
  type: string;
  ref: string;
  status: "verified" | "expired" | "expiring" | "under-review" | "missing";
  issued: string;
  expiry: string;
  source: "Worker" | "WORKMO" | "Government" | "Employer";
  note: string;
};

export type EmploymentRecord = {
  id: string;
  employer: string;
  role: string;
  country: string;
  region: string;
  salaryBand: string;
  contract: string;
  start: string;
  end: string;
  status: "working" | "completed" | "secured" | "verification";
  applicationRef: string;
};

export type FinanceRecord = {
  id: string;
  at: string;
  activity: string;
  type: "disbursement" | "repayment" | "advance" | "wallet" | "sos-fund" | "deposit" | "withdrawal";
  amountKes: number;
  status: "completed" | "pending" | "scheduled";
  ref: string;
};

export type AccountChangeType = "mobile" | "bank" | "wallet-pin" | "freeze" | "close";
export type AccountRequestStatus = "submitted" | "under-review" | "approved" | "rejected" | "cancelled";

export type AccountChangeRequest = {
  id: string;
  ref: string;
  type: AccountChangeType;
  label: string;
  currentMasked: string;
  requestedMasked: string;
  reason: string;
  status: AccountRequestStatus;
  submittedAt: string;
  updatedAt: string;
  sla: string;
  adminNote: string;
  timeline: { at: string; actor: string; text: string }[];
};

export type RecruiterAttribution = {
  recruiterName: string;
  recruiterId: string;
  referralCode: string;
  recruitedAt: string;
  county: string;
  source: string;
  firstPlacementFeeKes: number;
  firstPlacementStatus: "paid" | "pending";
  recurringFeeKes: number;
  recurringStatus: "active" | "paused" | "not-started";
  note: string;
  history: { id: string; at: string; event: string; status: string; amountKes: number }[];
};

export type AccountAudit = { id: string; at: string; actor: string; action: string; detail: string };

export const workerProfile: WorkerProfile = {
  id: "WM-2024-0081",
  legalName: "Oscar Kipkania",
  preferredName: "Oscar",
  dateOfBirth: "1997-08-14",
  gender: "Male",
  nationalIdMasked: "2947••••81",
  passportMasked: "B4••••81",
  photoInitials: "BO",
  county: "Bungoma",
  subCounty: "Kanduyi",
  address: "Bungoma Town · Western Region",
  email: "brian.otieno@workmo.co.ke",
  mobileMasked: "+254 7•• ••• •78",
  nextOfKinName: "Esther Otieno",
  nextOfKinRelation: "Mother",
  nextOfKinPhoneMasked: "+254 733 ••• 176",
  kycStatus: "verified",
  profileUpdatedAt: "22 Jun 2024 · 09:20 EAT",
};

export const moneyRouting: MoneyRouting = {
  mobileMasked: "+254 7•• ••• •78",
  mpesaName: "BRIAN OTIENO",
  bankName: "Equity Bank",
  bankAccountName: "BRIAN OTIENO",
  bankAccountMasked: "•••• •••• 4412",
  bankBranch: "Bungoma Branch · 068",
  virtualBank: "Equity Bank · WORKMO Virtual Account",
  virtualAccountName: "Oscar Kipkania · WORKMO",
  virtualAccountMasked: "2201 •••• •••• 4190",
  currency: "KES",
  defaultRepayment: "M-Pesa",
  defaultDisbursement: "Bank",
  walletPinState: "set",
  oldRouteActive: true,
};

export const kycDocuments: KycDocument[] = [
  { id: "ky-01", name: "National ID — front & back", type: "National ID", ref: "WM-DOC-2024-0081", status: "verified", issued: "22 Jun 2024", expiry: "No expiry", source: "Government", note: "ID number and portrait match confirmed." },
  { id: "ky-02", name: "Passport bio page", type: "Passport", ref: "WM-DOC-2024-0082", status: "verified", issued: "22 Jun 2024", expiry: "18 Jun 2030", source: "Worker", note: "Passport B4••••81 — ICAO zone checked." },
  { id: "ky-03", name: "Selfie liveness check", type: "Biometric", ref: "WM-KYC-2024-0081", status: "verified", issued: "22 Jun 2024", expiry: "No expiry", source: "Government", note: "Liveness and face match passed." },
  { id: "ky-04", name: "KRA PIN certificate", type: "Tax certificate", ref: "WM-DOC-2024-0090", status: "verified", issued: "22 Jun 2024", expiry: "No expiry", source: "Worker", note: "PIN A00•••••56 verified with KRA." },
  { id: "ky-05", name: "Good conduct certificate", type: "Police clearance", ref: "WM-DOC-2023-0212", status: "expired", issued: "02 Nov 2023", expiry: "12 Jan 2025", source: "Government", note: "Expired — new certificate required for Japan file." },
  { id: "ky-06", name: "Medical fitness report", type: "Medical", ref: "WM-DOC-2024-1102", status: "expiring", issued: "08 Oct 2024", expiry: "28 Feb 2025", source: "WORKMO", note: "Renewal window open — panel clinic booking available." },
  { id: "ky-07", name: "Bungoma residence proof", type: "Address", ref: "WM-DOC-2024-0134", status: "verified", issued: "25 Jun 2024", expiry: "25 Jun 2025", source: "Worker", note: "Utility statement checked against Bungoma address." },
  { id: "ky-08", name: "Employment contract — Al Noor", type: "Employment contract", ref: "WM-APP-2025-0412", status: "under-review", issued: "11 Jan 2025", expiry: "04 Jan 2027", source: "Employer", note: "Signature and salary band check in progress." },
  { id: "ky-09", name: "Referee verification — Samuel Ochieng", type: "Reference", ref: "WM-REF-2025-0041", status: "verified", issued: "20 Jan 2025", expiry: "No expiry", source: "WORKMO", note: "Referee confirmed by call to number on file." },
  { id: "ky-10", name: "Clearance certificate — Saudi Arabia", type: "Clearance", ref: "WM-DOC-2025-0411", status: "missing", issued: "—", expiry: "—", source: "WORKMO", note: "Requested from the Riyadh labour office." },
  { id: "ky-11", name: "Signed offer letter — Al Noor", type: "Offer letter", ref: "WM-APP-2025-0412", status: "verified", issued: "04 Jan 2025", expiry: "—", source: "Worker", note: "Signed offer stored in the vault." },
  { id: "ky-12", name: "M-Pesa name match", type: "Payment KYC", ref: "WM-KYC-2024-0192", status: "verified", issued: "22 Jun 2024", expiry: "No expiry", source: "Government", note: "Registered name matches national ID." },
];

export const employmentHistory: EmploymentRecord[] = [
  { id: "er-01", employer: "Al Noor Facilities Co.", role: "Facilities Technician", country: "Saudi Arabia", region: "Gulf", salaryBand: "KES 88,000–112,000", contract: "Total Cover", start: "16 Dec 2024", end: "Current", status: "working", applicationRef: "WM-APP-2025-0412" },
  { id: "er-02", employer: "Mombasa Port Logistics", role: "Heavy Truck Driver", country: "Kenya", region: "Local", salaryBand: "KES 52,000–58,000", contract: "Local First-Month", start: "16 Dec 2024", end: "Current · leave approved", status: "working", applicationRef: "WM-APP-2024-0881-LOCAL" },
  { id: "er-03", employer: "Sakura Precision Works K.K.", role: "Quality Inspector", country: "Japan", region: "Japan", salaryBand: "KES 164,000–198,000", contract: "Customizable", start: "14 Feb 2025", end: "14 Feb 2028", status: "secured", applicationRef: "WM-APP-2025-0377" },
  { id: "er-04", employer: "Emirates Hospitality Group", role: "Front Desk Agent", country: "UAE", region: "Gulf", salaryBand: "KES 76,000–98,000", contract: "Half-Half", start: "03 Mar 2025", end: "03 Mar 2027", status: "verification", applicationRef: "WM-APP-2025-0438" },
  { id: "er-05", employer: "NordCare Health GmbH", role: "Care Assistant", country: "Germany", region: "Europe", salaryBand: "KES 168,000–216,000", contract: "Total Cover", start: "08 Jan 2025", end: "28 Jan 2025", status: "completed", applicationRef: "WM-APP-2024-0912" },
  { id: "er-06", employer: "Kilimanjaro Logistics Ltd", role: "Warehouse Assistant", country: "Kenya", region: "Local", salaryBand: "KES 42,000–46,000", contract: "Local First-Month", start: "10 Feb 2025", end: "10 Feb 2026", status: "verification", applicationRef: "WM-APP-2025-0512-LOCAL" },
  { id: "er-07", employer: "Mavoko Agro Processing Ltd", role: "Machine Operator", country: "Kenya", region: "Local", salaryBand: "KES 45,000–50,000", contract: "Local First-Month", start: "01 Aug 2024", end: "02 Nov 2024", status: "completed", applicationRef: "WM-APP-2024-0455-LOCAL" },
  { id: "er-08", employer: "Kakamega Community Health Services", role: "Nursing Assistant", country: "Kenya", region: "Local", salaryBand: "KES 42,000–46,000", contract: "Local First-Month", start: "12 Sep 2024", end: "12 Dec 2024", status: "completed", applicationRef: "WM-APP-2024-0601-LOCAL" },
  { id: "er-09", employer: "Lake Region Deliveries", role: "Delivery Rider", country: "Kenya", region: "Local", salaryBand: "KES 35,000–39,000", contract: "Local First-Month", start: "25 Apr 2023", end: "22 Jul 2023", status: "completed", applicationRef: "WM-APP-2023-0244-LOCAL" },
  { id: "er-10", employer: "Bungoma Traders Ltd", role: "Storekeeper", country: "Kenya", region: "Local", salaryBand: "KES 36,000–40,000", contract: "Local First-Month", start: "22 Sep 2022", end: "20 Dec 2022", status: "completed", applicationRef: "WM-APP-2022-0644-LOCAL" },
  { id: "er-11", employer: "Blue Reef Hotels Ltd", role: "Hotel Cleaner", country: "Kenya", region: "Local", salaryBand: "KES 30,000–33,000", contract: "Local First-Month", start: "01 Oct 2021", end: "19 Dec 2021", status: "completed", applicationRef: "WM-APP-2021-0333-LOCAL" },
  { id: "er-12", employer: "Kapsabet Growers Co-operative", role: "Farm Supervisor", country: "Kenya", region: "Local", salaryBand: "KES 34,000–38,000", contract: "Local First-Month", start: "13 Aug 2021", end: "11 Nov 2021", status: "completed", applicationRef: "WM-APP-2021-0195-LOCAL" },
];

export const financeSummary = {
  walletBalanceKes: 18450,
  virtualBalanceKes: 32700,
  activeLoanBalanceKes: 30000,
  totalRepaidKes: 81167,
  sosFundKes: 84600,
  repaymentModel: "Fixed · 3 monthly instalments",
  nextDue: "05 Feb 2025 · KES 15,000",
  loans: [
    { id: "fn-01", at: "28 Jan 2025 · 07:45 EAT", activity: "Cover instalment 1 of 3", type: "repayment" as const, amountKes: 15000, status: "completed" as const, ref: "WM-APP-2024-0881-LOCAL" },
    { id: "fn-02", at: "12 Dec 2024 · 14:02 EAT", activity: "Local cover disbursement", type: "disbursement" as const, amountKes: 45000, status: "completed" as const, ref: "WM-APP-2024-0881-LOCAL" },
    { id: "fn-03", at: "04 Dec 2024 · 18:30 EAT", activity: "Wallet deposit · M-Pesa", type: "deposit" as const, amountKes: 8000, status: "completed" as const, ref: "WM-TXN-2024-1188" },
    { id: "fn-04", at: "04 Nov 2024 · 10:15 EAT", activity: "Quick advance repayment", type: "advance" as const, amountKes: 20000, status: "completed" as const, ref: "WM-ADV-2024-0455" },
    { id: "fn-05", at: "14 Oct 2024 · 09:40 EAT", activity: "Local cover instalment 3 of 3", type: "repayment" as const, amountKes: 10000, status: "completed" as const, ref: "WM-APP-2024-0601-LOCAL" },
    { id: "fn-06", at: "12 Sep 2024 · 08:50 EAT", activity: "Local cover disbursement", type: "disbursement" as const, amountKes: 30000, status: "completed" as const, ref: "WM-APP-2024-0601-LOCAL" },
    { id: "fn-07", at: "22 Jul 2024 · 08:05 EAT", activity: "Delivery cover instalment 2 of 3", type: "repayment" as const, amountKes: 8667, status: "completed" as const, ref: "WM-APP-2023-0244-LOCAL" },
    { id: "fn-08", at: "05 Jun 2024 · 08:10 EAT", activity: "SOS fund monthly contribution", type: "sos-fund" as const, amountKes: 1500, status: "completed" as const, ref: "WM-SOS-0081" },
    { id: "fn-09", at: "22 Sep 2022 · 09:10 EAT", activity: "Storekeeper cover disbursement", type: "disbursement" as const, amountKes: 24000, status: "completed" as const, ref: "WM-APP-2022-0644-LOCAL" },
    { id: "fn-10", at: "20 Dec 2022 · 16:00 EAT", activity: "Storekeeper cover cleared", type: "repayment" as const, amountKes: 8000, status: "completed" as const, ref: "WM-APP-2022-0644-LOCAL" },
  ],
};

export const accountChangeRequests: AccountChangeRequest[] = [
  {
    id: "cr-01", ref: "WM-ACC-2025-0188", type: "mobile", label: "M-Pesa / mobile number", currentMasked: "+254 7•• ••• •78", requestedMasked: "+254 7•• ••• •62", reason: "Safaricom SIM replacement after the old phone was stolen in Riyadh.", status: "under-review", submittedAt: "31 Jan 2025 · 10:15 EAT", updatedAt: "02 Feb 2025 · 09:30 EAT", sla: "Due 03 Feb 2025 · 10:15 EAT", adminNote: "Current number stays active. Proof of SIM replacement received; compliance review in progress.", timeline: [{ at: "31 Jan 2025 · 10:15 EAT", actor: "Oscar Kipkania", text: "Request submitted; current number retained for collection." }, { at: "31 Jan 2025 · 13:40 EAT", actor: "Admin · Onboarding", text: "National ID and SIM replacement receipt matched." }, { at: "02 Feb 2025 · 09:30 EAT", actor: "Admin · Finance", text: "Checking existing M-Pesa repayment mandates." }],
  },
  {
    id: "cr-02", ref: "WM-ACC-2025-0171", type: "bank", label: "Bank account (EFT)", currentMasked: "Equity Bank · •••• 4412", requestedMasked: "KCB · •••• 9071", reason: "My salary will now be paid to KCB Bungoma Branch.", status: "submitted", submittedAt: "30 Jan 2025 · 15:25 EAT", updatedAt: "30 Jan 2025 · 15:25 EAT", sla: "Due 03 Feb 2025 · 15:25 EAT", adminNote: "Awaiting admin review. Equity Bank remains the active disbursement account.", timeline: [{ at: "30 Jan 2025 · 15:25 EAT", actor: "Oscar Kipkania", text: "Request submitted with bank letter attached." }],
  },
  {
    id: "cr-03", ref: "WM-ACC-2025-0142", type: "wallet-pin", label: "Wallet PIN", currentMasked: "••••", requestedMasked: "New PIN · not stored", reason: "Possible shoulder-surfing during a cash withdrawal.", status: "under-review", submittedAt: "24 Jan 2025 · 08:15 EAT", updatedAt: "24 Jan 2025 · 11:00 EAT", sla: "Due 25 Jan 2025 · 08:15 EAT", adminNote: "4-eyes co-sign required. Risk team reviewing the withdrawal log.", timeline: [{ at: "24 Jan 2025 · 08:15 EAT", actor: "Oscar Kipkania", text: "PIN change submitted with OTP verified." }, { at: "24 Jan 2025 · 11:00 EAT", actor: "Admin · Finance", text: "Second reviewer assigned for co-sign." }],
  },
  {
    id: "cr-04", ref: "WM-ACC-2024-1281", type: "mobile", label: "M-Pesa / mobile number", currentMasked: "+254 7•• ••• •90", requestedMasked: "+254 7•• ••• •78", reason: "Returned to my original number after travel.", status: "approved", submittedAt: "14 Dec 2024 · 09:02 EAT", updatedAt: "15 Dec 2024 · 13:40 EAT", sla: "Met 15 Dec 2024 · 13:40 EAT", adminNote: "OTP and Safaricom name match passed. New number active from 16 Dec 2024.", timeline: [{ at: "14 Dec 2024 · 09:02 EAT", actor: "Oscar Kipkania", text: "Request submitted." }, { at: "15 Dec 2024 · 13:40 EAT", actor: "Admin · Finance", text: "Approved after 4-eyes check." }],
  },
  {
    id: "cr-05", ref: "WM-ACC-2024-1204", type: "bank", label: "Bank account (EFT)", currentMasked: "KCB · •••• 2138", requestedMasked: "Equity Bank · •••• 4412", reason: "Equity is the active salary account for my new employer.", status: "approved", submittedAt: "02 Dec 2024 · 12:44 EAT", updatedAt: "04 Dec 2024 · 08:32 EAT", sla: "Met 04 Dec 2024 · 08:32 EAT", adminNote: "Name matched Oscar Kipkania on ID. Equity set as payout; old KCB stays for history only.", timeline: [{ at: "02 Dec 2024 · 12:44 EAT", actor: "Oscar Kipkania", text: "Request submitted." }, { at: "04 Dec 2024 · 08:32 EAT", actor: "Admin · Finance", text: "Approved after bank statement check." }],
  },
  {
    id: "cr-06", ref: "WM-ACC-2024-1170", type: "wallet-pin", label: "Wallet PIN", currentMasked: "••••", requestedMasked: "New PIN · not stored", reason: "Routine security reset after device replacement.", status: "approved", submittedAt: "21 Nov 2024 · 10:20 EAT", updatedAt: "21 Nov 2024 · 14:10 EAT", sla: "Met 21 Nov 2024 · 14:10 EAT", adminNote: "OTP passed; finance admin co-sign completed.", timeline: [{ at: "21 Nov 2024 · 10:20 EAT", actor: "Oscar Kipkania", text: "PIN reset requested." }, { at: "21 Nov 2024 · 14:10 EAT", actor: "Admin · Finance", text: "4-eyes co-sign complete; new PIN active." }],
  },
  {
    id: "cr-07", ref: "WM-ACC-2024-1102", type: "bank", label: "Bank account (EFT)", currentMasked: "Equity Bank · •••• 4412", requestedMasked: "Co-operative Bank · •••• 3320", reason: "Wanted to use my SACCO-linked account.", status: "rejected", submittedAt: "02 Nov 2024 · 16:45 EAT", updatedAt: "04 Nov 2024 · 11:12 EAT", sla: "Met 04 Nov 2024 · 11:12 EAT", adminNote: "Account name did not match the ID. Submit a bank letter with the matching legal name.", timeline: [{ at: "02 Nov 2024 · 16:45 EAT", actor: "Oscar Kipkania", text: "Request submitted." }, { at: "04 Nov 2024 · 11:12 EAT", actor: "Admin · Finance", text: "Rejected — account holder mismatch." }],
  },
  {
    id: "cr-08", ref: "WM-ACC-2024-1015", type: "mobile", label: "M-Pesa / mobile number", currentMasked: "+254 7•• ••• •11", requestedMasked: "+254 7•• ••• •90", reason: "Changed network from Airtel to Safaricom.", status: "approved", submittedAt: "15 Oct 2024 · 09:08 EAT", updatedAt: "16 Oct 2024 · 16:20 EAT", sla: "Met 16 Oct 2024 · 16:20 EAT", adminNote: "Safaricom registered name and national ID matched.", timeline: [{ at: "15 Oct 2024 · 09:08 EAT", actor: "Oscar Kipkania", text: "Request submitted." }, { at: "16 Oct 2024 · 16:20 EAT", actor: "Admin · Finance", text: "Approved after OTP and line ownership check." }],
  },
  {
    id: "cr-09", ref: "WM-ACC-2024-0920", type: "wallet-pin", label: "Wallet PIN", currentMasked: "••••", requestedMasked: "New PIN · not stored", reason: "Forgot the PIN after an extended period away.", status: "rejected", submittedAt: "20 Sep 2024 · 09:30 EAT", updatedAt: "20 Sep 2024 · 10:10 EAT", sla: "Met 20 Sep 2024 · 10:10 EAT", adminNote: "OTP was not completed within 30 minutes. Re-submit when you have your registered phone.", timeline: [{ at: "20 Sep 2024 · 09:30 EAT", actor: "Oscar Kipkania", text: "Request opened." }, { at: "20 Sep 2024 · 10:10 EAT", actor: "Admin · Finance", text: "Rejected — OTP expired." }],
  },
  {
    id: "cr-10", ref: "WM-ACC-2024-0813", type: "bank", label: "Bank account (EFT)", currentMasked: "Equity Bank · •••• 2209", requestedMasked: "Equity Bank · •••• 4412", reason: "Consolidating salary and repayment collections.", status: "approved", submittedAt: "13 Aug 2024 · 14:05 EAT", updatedAt: "15 Aug 2024 · 09:45 EAT", sla: "Met 15 Aug 2024 · 09:45 EAT", adminNote: "Verified account owner. New payout route active; all collections re-mandated.", timeline: [{ at: "13 Aug 2024 · 14:05 EAT", actor: "Oscar Kipkania", text: "Request submitted." }, { at: "15 Aug 2024 · 09:45 EAT", actor: "Admin · Finance", text: "Approved and mandates refreshed." }],
  },
  {
    id: "cr-11", ref: "WM-ACC-2024-0721", type: "mobile", label: "M-Pesa / mobile number", currentMasked: "+254 7•• ••• •04", requestedMasked: "+254 7•• ••• •11", reason: "SIM swap after phone damage in Nakuru.", status: "cancelled", submittedAt: "21 Jul 2024 · 12:15 EAT", updatedAt: "21 Jul 2024 · 14:03 EAT", sla: "Cancelled 21 Jul 2024", adminNote: "Cancelled by worker after recovering the original SIM.", timeline: [{ at: "21 Jul 2024 · 12:15 EAT", actor: "Oscar Kipkania", text: "Request submitted." }, { at: "21 Jul 2024 · 14:03 EAT", actor: "Oscar Kipkania", text: "Cancelled — original SIM recovered." }],
  },
  {
    id: "cr-12", ref: "WM-ACC-2024-0605", type: "bank", label: "Bank account (EFT)", currentMasked: "KCB · •••• 9071", requestedMasked: "Equity Bank · •••• 2209", reason: "Opened a new account for work deposits in Nairobi.", status: "approved", submittedAt: "05 Jun 2024 · 10:30 EAT", updatedAt: "07 Jun 2024 · 15:02 EAT", sla: "Met 07 Jun 2024 · 15:02 EAT", adminNote: "Branch confirmation received. Approved by two finance admins.", timeline: [{ at: "05 Jun 2024 · 10:30 EAT", actor: "Oscar Kipkania", text: "Request submitted." }, { at: "07 Jun 2024 · 15:02 EAT", actor: "Admin · Finance", text: "4-eyes co-sign complete." }],
  },
];

export const recruiterAttribution: RecruiterAttribution = {
  recruiterName: "Faith Chebet",
  recruiterId: "WM-REC-0018",
  referralCode: "FC-KE-018",
  recruitedAt: "22 Jun 2024 · 09:15 EAT",
  county: "Bungoma",
  source: "Ground recruiter · Western Region",
  firstPlacementFeeKes: 500,
  firstPlacementStatus: "paid",
  recurringFeeKes: 50,
  recurringStatus: "active",
  note: "Faith introduced Oscar to WORKMO at the Bungoma Town Centre desk. Referral attribution is read-only; only admins can correct it.",
  history: [
    { id: "ra-01", at: "22 Jun 2024 · 09:15 EAT", event: "Recruited by Faith Chebet", status: "verified", amountKes: 0 },
    { id: "ra-02", at: "28 Jun 2024 · 10:00 EAT", event: "Profile onboarding completed", status: "active", amountKes: 0 },
    { id: "ra-03", at: "10 Jul 2024 · 14:22 EAT", event: "First application submitted", status: "verified", amountKes: 0 },
    { id: "ra-04", at: "01 Aug 2024 · 08:30 EAT", event: "First placement confirmed · Mavoko Agro", status: "paid", amountKes: 500 },
    { id: "ra-05", at: "31 Aug 2024 · 23:00 EAT", event: "Active-client month 1", status: "paid", amountKes: 50 },
    { id: "ra-06", at: "30 Sep 2024 · 23:00 EAT", event: "Active-client month 2", status: "paid", amountKes: 50 },
    { id: "ra-07", at: "31 Oct 2024 · 23:00 EAT", event: "Active-client month 3", status: "paid", amountKes: 50 },
    { id: "ra-08", at: "30 Nov 2024 · 23:00 EAT", event: "Active-client month 4", status: "paid", amountKes: 50 },
    { id: "ra-09", at: "31 Dec 2024 · 23:00 EAT", event: "Active-client month 5", status: "paid", amountKes: 50 },
    { id: "ra-10", at: "31 Jan 2025 · 23:00 EAT", event: "Active-client month 6", status: "pending", amountKes: 50 },
  ],
};

export const accountAudit: AccountAudit[] = [
  { id: "aa-01", at: "02 Feb 2025 · 19:04 EAT", actor: "Oscar Kipkania", action: "Identity verified", detail: "National ID and selfie match passed." },
  { id: "aa-02", at: "31 Jan 2025 · 10:15 EAT", actor: "Oscar Kipkania", action: "Mobile route change requested", detail: "WM-ACC-2025-0188 · old M-Pesa stays active." },
  { id: "aa-03", at: "30 Jan 2025 · 15:25 EAT", actor: "Oscar Kipkania", action: "Bank route change requested", detail: "WM-ACC-2025-0171 · KCB ••••9071." },
  { id: "aa-04", at: "24 Jan 2025 · 08:15 EAT", actor: "Oscar Kipkania", action: "Wallet PIN change requested", detail: "WM-ACC-2025-0142 · 4-eyes co-sign pending." },
  { id: "aa-05", at: "24 Jan 2025 · 08:12 EAT", actor: "WORKMO", action: "Unknown login blocked", detail: "Dubai · unknown Android · password attempt failed." },
  { id: "aa-06", at: "14 Dec 2024 · 09:02 EAT", actor: "Oscar Kipkania", action: "Mobile route approved", detail: "WM-ACC-2024-1281 · Safaricom line name match passed." },
  { id: "aa-07", at: "04 Dec 2024 · 08:32 EAT", actor: "Admin · Finance", action: "Bank route approved", detail: "WM-ACC-2024-1204 · Equity ••••4412 active." },
  { id: "aa-08", at: "21 Nov 2024 · 14:10 EAT", actor: "Admin · Finance", action: "Wallet PIN updated", detail: "4-eyes co-sign completed." },
  { id: "aa-09", at: "18 Nov 2024 · 12:00 EAT", actor: "Oscar Kipkania", action: "Marketing consent withdrawn", detail: "Job and offer broadcasts disabled." },
  { id: "aa-10", at: "02 Nov 2024 · 16:45 EAT", actor: "Admin · Finance", action: "Bank route request rejected", detail: "Account holder mismatch — requested proof." },
  { id: "aa-11", at: "15 Oct 2024 · 09:08 EAT", actor: "Oscar Kipkania", action: "Mobile route change requested", detail: "WM-ACC-2024-1015 · Airtel to Safaricom." },
  { id: "aa-12", at: "14 Aug 2024 · 13:22 EAT", actor: "System", action: "Virtual account issued", detail: "Equity Bank · 2201 •••• •••• 4190." },
];

export const requestedChangeTypeLabels: Record<AccountChangeType, string> = {
  mobile: "M-Pesa / mobile number",
  bank: "Bank account (EFT)",
  "wallet-pin": "Wallet PIN",
  freeze: "Freeze account",
  close: "Close account",
};

export const KYC_STATUS_LABELS: Record<KycDocument["status"], string> = {
  verified: "Verified",
  expired: "Expired",
  expiring: "Expiring soon",
  "under-review": "Under review",
  missing: "Missing",
};
