import {
  Application,
  ApplicationState,
  ContractType,
  LocalCoverRequest,
  Member,
  Region,
  Sector,
  SponsorEndowmentCase,
  VerificationFactor,
} from "../types";

const now = Date.now();
const ago = (hours: number) => new Date(now - hours * 3600_000).toISOString();

/* ─────────────────────────  Verifier roster  ───────────────────────── */

export const verifierRoster: { name: string; role: string; activeCases: number; online: boolean }[] = [
  { name: "Dennis Ndung'u", role: "Verification Officer", activeCases: 14, online: true },
  { name: "Omari Juma", role: "Verification Specialist", activeCases: 9, online: true },
  { name: "Winnie Achieng'", role: "KYC Analyst", activeCases: 11, online: true },
  { name: "Davis Mwamburi", role: "Super Admin", activeCases: 3, online: true },
];

/* ─────────────────────────  New members (local-first + sponsored/endowment applicants)  ───────────────────────── */

type MemberSeed = {
  id: string;
  name: string;
  phone: string;
  nationalId: string;
  passportNo?: string;
  county: string;
  region: Region;
  country: string;
  contractType: ContractType;
  applicationState: ApplicationState;
  jobTitle: string;
  employerName: string;
  financedKes: number;
  recruiterId: string;
  recruiterName: string;
  bankName: string;
};

const MEMBER_SEEDS: MemberSeed[] = [
  { id: "WM-MBR-00113", name: "Cynthia Achieng", phone: "+254 726 118 904", nationalId: "36118492", county: "Kisumu", region: "local", country: "Kenya", contractType: "local-first", applicationState: "submitted", jobTitle: "Warehouse Fleet Coordinator", employerName: "Nairobi Logistics Park Ltd", financedKes: 16500, recruiterId: "WM-RCT-0012", recruiterName: "Peter Nalyanya", bankName: "KCB Bank (522522)" },
  { id: "WM-MBR-00114", name: "Titus Kiprotich", phone: "+254 713 904 552", nationalId: "34904182", county: "Uasin Gishu", region: "local", country: "Kenya", contractType: "local-first", applicationState: "submitted", jobTitle: "Warehouse Fleet Coordinator", employerName: "Nairobi Logistics Park Ltd", financedKes: 22000, recruiterId: "WM-RCT-0014", recruiterName: "Mary Wambui", bankName: "Equity Bank (247247)" },
  { id: "WM-MBR-00115", name: "Esther Mueni", phone: "+254 724 667 118", nationalId: "37102938", county: "Machakos", region: "local", country: "Kenya", contractType: "local-first", applicationState: "verifying", jobTitle: "Warehouse Fleet Coordinator", employerName: "Nairobi Logistics Park Ltd", financedKes: 18500, recruiterId: "WM-RCT-0016", recruiterName: "Jackson Maina", bankName: "Co-operative Bank (400200)" },
  { id: "WM-MBR-00116", name: "Rukia Yusuf", phone: "+254 705 334 820", nationalId: "38401927", county: "Mombasa", region: "local", country: "Kenya", contractType: "local-first", applicationState: "verifying", jobTitle: "Warehouse Fleet Coordinator", employerName: "Nairobi Logistics Park Ltd", financedKes: 14000, recruiterId: "WM-RCT-0020", recruiterName: "Said Omar", bankName: "DTB Kenya" },
  { id: "WM-MBR-00117", name: "Nelson Oduor", phone: "+254 720 448 113", nationalId: "29847102", passportNo: "AK0841290", county: "Siaya", region: "gulf", country: "United Arab Emirates", contractType: "sponsored", applicationState: "verifying", jobTitle: "Logistics Inventory Clerk", employerName: "Al-Futtaim Logistics", financedKes: 0, recruiterId: "WM-RCT-0024", recruiterName: "Lydia Muthoni", bankName: "ABSA Kenya" },
  { id: "WM-MBR-00118", name: "Winnie Kavindu", phone: "+254 799 220 471", nationalId: "35601488", passportNo: "AK0867731", county: "Kitui", region: "gulf", country: "United Arab Emirates", contractType: "sponsored", applicationState: "submitted", jobTitle: "Executive Housekeeper & Nanny", employerName: "Al-Futtaim Logistics", financedKes: 0, recruiterId: "WM-RCT-0018", recruiterName: "Hellen Nekesa", bankName: "KCB Bank (522522)" },
  { id: "WM-MBR-00119", name: "Grace Wairimu", phone: "+254 728 550 318", nationalId: "33904172", passportNo: "AK0872004", county: "Nyeri", region: "uk", country: "United Kingdom", contractType: "endowment", applicationState: "verifying", jobTitle: "Senior Healthcare Support Worker", employerName: "Midlands NHS Care Trust", financedKes: 358000, recruiterId: "WM-RCT-0026", recruiterName: "Collins Barasa", bankName: "Equity Bank (247247)" },
];

export const ad4ExtraMembers: Member[] = MEMBER_SEEDS.map((s) => ({
  id: s.id,
  name: s.name,
  email: `${s.name.toLowerCase().replace(/\s+/g, ".")}@gmail.com`,
  phone: s.phone,
  nationalId: s.nationalId,
  passportNo: s.passportNo || "Pending",
  county: s.county,
  region: s.region,
  country: s.country,
  status: "active",
  verificationState: s.applicationState === "submitted" ? "unverified" : "pending",
  applicationState: s.applicationState,
  contractType: s.contractType,
  loanStatus: "none",
  role: "worker",
  dashboardDefault: "jobs",
  walletBalanceKes: 0,
  totalFinancedKes: s.financedKes,
  totalRepaidKes: 0,
  bankName: s.bankName,
  bankAccount: `0${s.nationalId.slice(0, 9)}`,
  mpesaPhone: s.phone,
  nextOfKin: "Next of kin on file",
  nextOfKinPhone: "+254 711 000 000",
  jobTitle: s.jobTitle,
  employerName: s.employerName,
  createdAt: ago(96),
  lastActive: ago(1),
  avatarInitials: s.name.split(" ").map((p) => p[0]).join("").slice(0, 2).toUpperCase(),
  recruiterId: s.recruiterId,
  recruiterName: s.recruiterName,
}));

/* ─────────────────────────  New applications  ───────────────────────── */

function mkDocs(o: Partial<Application["documentsStatus"]>): Application["documentsStatus"] {
  return { passport: "missing", medical: "missing", policeClearance: "missing", visa: "missing", contract: "missing", ...o };
}

function mkApp(o: {
  id: string;
  memberId: string;
  name: string;
  phone: string;
  county: string;
  jobId: string;
  jobTitle: string;
  country: string;
  region: Region;
  sector: Sector;
  contractType: ContractType;
  financed: number;
  state: ApplicationState;
  createdAgo: number;
  trail: [string, number, string][];
  factors: VerificationFactor[];
  docs: Application["documentsStatus"];
  recruiterName?: string;
  flagged?: boolean;
}): Application {
  return {
    id: o.id,
    memberId: o.memberId,
    memberName: o.name,
    memberPhone: o.phone,
    memberCounty: o.county,
    jobId: o.jobId,
    jobTitle: o.jobTitle,
    country: o.country,
    region: o.region,
    sector: o.sector,
    contractType: o.contractType,
    workmoFinancedKes: o.financed,
    workerPaidUpfrontKes: 0,
    state: o.state,
    stateTrail: o.trail.map(([state, hoursAgo, actor]) => ({ state, at: ago(hoursAgo), actor })),
    verificationFactors: o.factors,
    documentsStatus: o.docs,
    recruiterName: o.recruiterName,
    createdAt: ago(o.createdAgo),
    flagged: o.flagged,
  };
}

export const ad4ExtraApplications: Application[] = [
  mkApp({
    id: "WM-APP-2026-00113", memberId: "WM-MBR-00113", name: "Cynthia Achieng", phone: "+254 726 118 904", county: "Kisumu",
    jobId: "WM-JOB-0410", jobTitle: "Warehouse Fleet Coordinator", country: "Kenya", region: "local", sector: "driver",
    contractType: "local-first", financed: 16500, state: "submitted", createdAgo: 14,
    trail: [["submitted", 14, "Cynthia Achieng"]],
    factors: [
      { factor: "National ID & BioData", status: "verified", evidence: "IPRS verified" },
      { factor: "KRA PIN & NSSF/SHA", status: "verified", evidence: "KRA PIN A0091823X · SHA active" },
      { factor: "Local Character References", status: "pending", evidence: "2nd referee call-back pending" },
      { factor: "Employer Onboarding Letter", status: "verified", evidence: "Nairobi Logistics Park letter dated 12 Mar" },
    ],
    docs: mkDocs({ medical: "verified", policeClearance: "verified", contract: "pending" }),
    recruiterName: "Peter Nalyanya",
  }),
  mkApp({
    id: "WM-APP-2026-00114", memberId: "WM-MBR-00114", name: "Titus Kiprotich", phone: "+254 713 904 552", county: "Uasin Gishu",
    jobId: "WM-JOB-0410", jobTitle: "Warehouse Fleet Coordinator", country: "Kenya", region: "local", sector: "driver",
    contractType: "local-first", financed: 22000, state: "submitted", createdAgo: 21,
    trail: [["submitted", 21, "Titus Kiprotich"]],
    factors: [
      { factor: "National ID & BioData", status: "verified", evidence: "IPRS verified" },
      { factor: "Local Character References", status: "verified", evidence: "Chief & former supervisor confirmed" },
      { factor: "Employer Onboarding Letter", status: "verified", evidence: "Offer letter signed" },
    ],
    docs: mkDocs({ policeClearance: "verified", contract: "pending" }),
    recruiterName: "Mary Wambui",
  }),
  mkApp({
    id: "WM-APP-2026-00115", memberId: "WM-MBR-00115", name: "Esther Mueni", phone: "+254 724 667 118", county: "Machakos",
    jobId: "WM-JOB-0410", jobTitle: "Warehouse Fleet Coordinator", country: "Kenya", region: "local", sector: "driver",
    contractType: "local-first", financed: 18500, state: "verifying", createdAgo: 28,
    trail: [["submitted", 28, "Esther Mueni"], ["verifying", 9, "Dennis Ndung'u"]],
    factors: [
      { factor: "National ID & BioData", status: "verified", evidence: "IPRS verified" },
      { factor: "Prior Default History", status: "verified", evidence: "No prior WORKMO facility" },
      { factor: "Employer Onboarding Letter", status: "verified", evidence: "Start date confirmed 01 Apr" },
    ],
    docs: mkDocs({ passport: "verified", medical: "verified", policeClearance: "verified", contract: "pending" }),
    recruiterName: "Jackson Maina",
  }),
  mkApp({
    id: "WM-APP-2026-00116", memberId: "WM-MBR-00116", name: "Rukia Yusuf", phone: "+254 705 334 820", county: "Mombasa",
    jobId: "WM-JOB-0410", jobTitle: "Warehouse Fleet Coordinator", country: "Kenya", region: "local", sector: "driver",
    contractType: "local-first", financed: 14000, state: "verifying", createdAgo: 16,
    trail: [["submitted", 16, "Rukia Yusuf"], ["verifying", 6, "Dennis Ndung'u"]],
    factors: [
      { factor: "National ID & BioData", status: "verified", evidence: "IPRS verified" },
      { factor: "Local Character References", status: "verified", evidence: "Both referees confirmed by phone" },
      { factor: "Employer Onboarding Letter", status: "verified", evidence: "Offer letter signed" },
    ],
    docs: mkDocs({ passport: "verified", medical: "verified", policeClearance: "uploading", contract: "pending" }),
    recruiterName: "Said Omar",
  }),
  mkApp({
    id: "WM-APP-2026-00117", memberId: "WM-MBR-00117", name: "Nelson Oduor", phone: "+254 720 448 113", county: "Siaya",
    jobId: "WM-JOB-0405", jobTitle: "Logistics Inventory Clerk", country: "United Arab Emirates", region: "gulf", sector: "driver",
    contractType: "sponsored", financed: 0, state: "verifying", createdAgo: 40,
    trail: [["submitted", 40, "Nelson Oduor"], ["verifying", 30, "Dennis Ndung'u"]],
    factors: [
      { factor: "National ID & BioData", status: "verified", evidence: "IPRS verified" },
      { factor: "Passport Valid > 18 mos", status: "verified", evidence: "Expiry Jan 2030" },
      { factor: "References", status: "verified", evidence: "Former employer & pastor confirmed" },
    ],
    docs: mkDocs({ passport: "verified", medical: "verified", policeClearance: "uploading", visa: "uploading" }),
    recruiterName: "Lydia Muthoni",
  }),
  mkApp({
    id: "WM-APP-2026-00118", memberId: "WM-MBR-00118", name: "Winnie Kavindu", phone: "+254 799 220 471", county: "Kitui",
    jobId: "WM-JOB-0406", jobTitle: "Executive Housekeeper & Nanny", country: "United Arab Emirates", region: "gulf", sector: "domestic",
    contractType: "sponsored", financed: 0, state: "submitted", createdAgo: 9,
    trail: [["submitted", 9, "Winnie Kavindu"]],
    factors: [
      { factor: "National ID & BioData", status: "verified", evidence: "IPRS verified" },
      { factor: "Home Care Certificate", status: "verified", evidence: "Kenya Red Cross certified" },
    ],
    docs: mkDocs({ passport: "verified" }),
    recruiterName: "Hellen Nekesa",
  }),
  mkApp({
    id: "WM-APP-2026-00119", memberId: "WM-MBR-00119", name: "Grace Wairimu", phone: "+254 728 550 318", county: "Nyeri",
    jobId: "WM-JOB-0413", jobTitle: "Senior Healthcare Support Worker", country: "United Kingdom", region: "uk", sector: "healthcare",
    contractType: "endowment", financed: 358000, state: "verifying", createdAgo: 32,
    trail: [["submitted", 32, "Grace Wairimu"], ["verifying", 20, "Dennis Ndung'u"]],
    factors: [
      { factor: "National ID & BioData", status: "verified", evidence: "IPRS verified" },
      { factor: "IELTS UKVI 7.0", status: "verified", evidence: "British Council Nairobi" },
      { factor: "Employer Confirmation", status: "verified", evidence: "NHS CoS allocation letter" },
    ],
    docs: mkDocs({ passport: "verified", medical: "uploading", policeClearance: "verified" }),
    recruiterName: "Collins Barasa",
  }),
];

/* ─────────────────────────  Local-first-month-cover requests  ───────────────────────── */

export const initialLocalCoverRequests: LocalCoverRequest[] = [
  {
    id: "WM-LFC-2026-0001", applicationId: "WM-APP-2026-00113", memberId: "WM-MBR-00113", memberName: "Cynthia Achieng", county: "Kisumu",
    employerName: "Nairobi Logistics Park Ltd", jobTitle: "Warehouse Fleet Coordinator", requestedKes: 16500,
    breakdown: [{ item: "First-month rent (Kisumu rental)", amountKes: 8000 }, { item: "Commute to Tatu City", amountKes: 3500 }, { item: "First-month food & essentials", amountKes: 5000 }],
    comprehensiveDetails: [
      { label: "Employer", value: "Nairobi Logistics Park Ltd (Tatu City)" },
      { label: "Start date", value: "01 Apr 2026" }, { label: "Gross monthly salary", value: "KES 58,000" },
      { label: "Rent agreement", value: "12-month lease · Milimani, Kisumu" }, { label: "Landlord contact", value: "+254 722 118 004" },
    ],
    factors: [
      { factor: "Expense Legitimacy", status: "verified", evidence: "Rent quote matches market band" },
      { factor: "Rent Agreement & Landlord Confirmation", status: "pending", evidence: "Call-back to landlord queued" },
      { factor: "Employer Onboarding Letter", status: "verified", evidence: "Letter dated 12 Mar 2026" },
      { factor: "Prior Default History", status: "verified", evidence: "No prior WORKMO facility" },
    ],
    status: "pending", submittedAt: ago(12),
  },
  {
    id: "WM-LFC-2026-0002", applicationId: "WM-APP-2026-00114", memberId: "WM-MBR-00114", memberName: "Titus Kiprotich", county: "Uasin Gishu",
    employerName: "Nairobi Logistics Park Ltd", jobTitle: "Warehouse Fleet Coordinator", requestedKes: 22000,
    breakdown: [{ item: "First-month rent (Eldoret rental)", amountKes: 11000 }, { item: "Commute to Tatu City", amountKes: 4000 }, { item: "First-month food & essentials", amountKes: 7000 }],
    comprehensiveDetails: [
      { label: "Employer", value: "Nairobi Logistics Park Ltd (Tatu City)" },
      { label: "Start date", value: "01 Apr 2026" }, { label: "Gross monthly salary", value: "KES 58,000" },
      { label: "Rent agreement", value: "6-month lease · Langas, Eldoret" }, { label: "Guarantor", value: "Wycliffe Kiprotich (brother)" },
    ],
    factors: [
      { factor: "Expense Legitimacy", status: "verified", evidence: "Deposit + rent within cap" },
      { factor: "Rent Agreement & Landlord Confirmation", status: "pending", evidence: "Landlord documents awaiting upload" },
      { factor: "Employer Onboarding Letter", status: "verified", evidence: "Offer letter signed" },
      { factor: "Prior Default History", status: "pending", evidence: "Check on prior advance exposure" },
    ],
    status: "pending", submittedAt: ago(19),
  },
  {
    id: "WM-LFC-2026-0003", applicationId: "WM-APP-2026-00115", memberId: "WM-MBR-00115", memberName: "Esther Mueni", county: "Machakos",
    employerName: "Nairobi Logistics Park Ltd", jobTitle: "Warehouse Fleet Coordinator", requestedKes: 18500,
    breakdown: [{ item: "First-month rent (Machakos town)", amountKes: 9500 }, { item: "Commute to Tatu City", amountKes: 3000 }, { item: "First-month food & essentials", amountKes: 6000 }],
    comprehensiveDetails: [
      { label: "Employer", value: "Nairobi Logistics Park Ltd (Tatu City)" },
      { label: "Start date", value: "01 Apr 2026" }, { label: "Gross monthly salary", value: "KES 58,000" },
      { label: "Rent agreement", value: "10-month lease · Machakos town" }, { label: "Landlord contact", value: "+254 733 904 118" },
    ],
    factors: [
      { factor: "Expense Legitimacy", status: "verified", evidence: "All line items within policy caps" },
      { factor: "Rent Agreement & Landlord Confirmation", status: "verified", evidence: "Landlord confirmed by call" },
      { factor: "Employer Onboarding Letter", status: "verified", evidence: "Start date confirmed" },
      { factor: "Prior Default History", status: "verified", evidence: "Clean facility history" },
    ],
    status: "pending", submittedAt: ago(10),
  },
  {
    id: "WM-LFC-2026-0004", applicationId: "WM-APP-2026-00116", memberId: "WM-MBR-00116", memberName: "Rukia Yusuf", county: "Mombasa",
    employerName: "Nairobi Logistics Park Ltd", jobTitle: "Warehouse Fleet Coordinator", requestedKes: 14000,
    breakdown: [{ item: "First-month rent (Majengo, Mombasa)", amountKes: 7500 }, { item: "Relocation transport to Nairobi", amountKes: 2500 }, { item: "First-month food & essentials", amountKes: 4000 }],
    comprehensiveDetails: [
      { label: "Employer", value: "Nairobi Logistics Park Ltd (Tatu City)" },
      { label: "Start date", value: "15 Apr 2026" }, { label: "Gross monthly salary", value: "KES 56,000" },
      { label: "Rent agreement", value: "Month-to-month · Majengo" }, { label: "Host contact", value: "Amina Yusuf (aunt, Nairobi)" },
    ],
    factors: [
      { factor: "Expense Legitimacy", status: "pending", evidence: "Awaiting relocation allowance cross-check" },
      { factor: "Rent Agreement & Landlord Confirmation", status: "verified", evidence: "Landlord confirmed by call" },
      { factor: "Employer Onboarding Letter", status: "verified", evidence: "Offer letter signed" },
      { factor: "Prior Default History", status: "verified", evidence: "No prior WORKMO facility" },
    ],
    status: "pending", submittedAt: ago(7),
  },
  {
    id: "WM-LFC-2026-0005", applicationId: "WM-APP-2026-00110", memberId: "WM-MBR-00107", memberName: "Dennis Mwangi", county: "Nairobi",
    employerName: "Nairobi Logistics Park Ltd", jobTitle: "Warehouse Fleet Coordinator", requestedKes: 45000,
    breakdown: [{ item: "Rent arrears (2 months)", amountKes: 18000 }, { item: "Family transport", amountKes: 9000 }, { item: "Household food & school fees", amountKes: 18000 }],
    comprehensiveDetails: [
      { label: "Employer", value: "Nairobi Logistics Park Ltd (Tatu City)" },
      { label: "Start date", value: "01 Feb 2026" }, { label: "Gross monthly salary", value: "KES 58,000" },
      { label: "Rent agreement", value: "Disputed — landlord notice served" },
    ],
    factors: [
      { factor: "Expense Legitimacy", status: "rejected", evidence: "Rent arrears exceed first-month cover policy" },
      { factor: "Employer Onboarding Letter", status: "verified", evidence: "Offer letter on file" },
      { factor: "Prior Default History", status: "pending", evidence: "Application frozen pending dispute" },
    ],
    status: "rejected", submittedAt: ago(520), reviewedBy: "Davis Mwamburi", note: "Account frozen pending contract dispute; first-month cover withheld.",
  },
];

/* ─────────────────────────  Sponsor / endowment cases  ───────────────────────── */

export const initialSponsorCases: SponsorEndowmentCase[] = [
  {
    id: "WM-SPO-2026-0002", applicationId: "WM-APP-2026-00107", memberId: "WM-MBR-00112", memberName: "Halima Abdi", kind: "endowment",
    endowmentCriteria: [
      { criterion: "Household income below KES 40,000/mo", met: true, note: "Mother's shop receipts reviewed" },
      { criterion: "First-generation formal employment", met: true, note: "Declared & village chief confirmed" },
      { criterion: "No prior WORKMO loan or default", met: true, note: "Clean record" },
      { criterion: "TVET / diploma qualification", met: true, note: "Kenya Utalii College certificate" },
      { criterion: "Community recommendation letter", met: null, note: "Awaiting Kadongo community letter" },
    ],
    householdIncomeKes: 32000, vulnerabilityScore: 74, status: "pending", submittedAt: ago(14),
  },
  {
    id: "WM-SPO-2026-0003", applicationId: "WM-APP-2026-00117", memberId: "WM-MBR-00117", memberName: "Nelson Oduor", kind: "sponsored",
    sponsorName: "Hifadhi Africa Foundation", sponsorType: "NGO", sponsorRegNo: "NGO/2021/0441", sponsorCommitmentKes: 138000,
    sponsorVerified: false, sponsorEvidence: "Board resolution & bank guarantee pending", status: "pending", submittedAt: ago(38),
  },
  {
    id: "WM-SPO-2026-0004", applicationId: "WM-APP-2026-00118", memberId: "WM-MBR-00118", memberName: "Winnie Kavindu", kind: "sponsored",
    sponsorName: "Amina Kavindu (Sister, Doha diaspora)", sponsorType: "Individual", sponsorCommitmentKes: 92000,
    sponsorVerified: false, sponsorEvidence: "Remittance statements & sworn affidavit pending", status: "pending", submittedAt: ago(9),
  },
  {
    id: "WM-SPO-2026-0005", applicationId: "WM-APP-2026-00119", memberId: "WM-MBR-00119", memberName: "Grace Wairimu", kind: "endowment",
    endowmentCriteria: [
      { criterion: "Household income below KES 40,000/mo", met: true, note: "Tea factory payslip KES 28,000 verified" },
      { criterion: "Widowed / single mother headed household", met: true, note: "Chief's letter on file" },
      { criterion: "First-generation professional", met: true, note: "Declared & verified by ward office" },
      { criterion: "TVET / healthcare certificate", met: true, note: "KMTC Nyeri, 2024" },
      { criterion: "Community recommendation letter", met: null, note: "Awaiting church & county ward letters" },
    ],
    householdIncomeKes: 28000, vulnerabilityScore: 82, status: "pending", submittedAt: ago(32),
  },
  {
    id: "WM-SPO-2026-0001", applicationId: "WM-APP-2026-00105", memberId: "WM-MBR-00108", memberName: "Sharon Nyambura", kind: "sponsored",
    sponsorName: "Al-Futtaim Logistics (Employer Grant)", sponsorType: "Employer", sponsorRegNo: "AE-MOHRE-77321", sponsorCommitmentKes: 190000,
    sponsorVerified: true, sponsorEvidence: "Grant letter + HR approval on file", status: "approved", submittedAt: ago(220),
    reviewedBy: "Davis Mwamburi", note: "Employer confirmed full sponsorship of logistics training & visa costs.",
  },
];
