/** AD-12 · Kenya-first compliance evidence. All external integrations are simulated. */
import type { AuditEntry } from "./mock";

export type TemplateKind = "employment" | "repayment" | "endowment" | "sponsor" | "recruiter" | "local-cover" | "consent" | "addendum";
export interface DocumentTemplate {
  id: string; name: string; kind: TemplateKind; version: string;
  status: "active" | "draft" | "archived"; owner: string; updatedAt: string;
  pages: number; used: number; language: string; jurisdiction: string;
  description: string; body: string; fields: string[]; signers: string[];
  signatureX: number; signatureY: number; signatureWidth: number;
  hash: string;
}
const TEMPLATE_SEEDS: [string, TemplateKind, string, string[], string[]][] = [
  ["Employment contract · abroad", "employment", "Rights, salary, accommodation and return travel before departure.", ["worker_name", "employer_name", "salary_kes", "job_country"], ["Worker", "Employer", "WORKMO witness"]],
  ["Repayment agreement", "repayment", "A transparent fixed, pay-as-you-go or lump-sum repayment commitment.", ["worker_name", "principal_kes", "instalment_kes", "term_months"], ["Worker", "Finance Admin"]],
  ["Endowment agreement", "endowment", "Qualifying workers receive fully covered placement costs from the endowment.", ["worker_name", "endowment_ref", "covered_amount_kes"], ["Worker", "Endowment trustee", "WORKMO witness"]],
  ["Sponsor undertaking", "sponsor", "A verified sponsor accepts named costs and the associated obligations.", ["sponsor_name", "worker_name", "sponsor_amount_kes"], ["Sponsor", "Worker", "Compliance Admin"]],
  ["Recruiter terms", "recruiter", "Commission rates, payout schedule, referrals, clawbacks and fair recruitment.", ["recruiter_name", "commission_model", "rate_kes"], ["Recruiter", "Recruitment Admin"]],
  ["Local first-month cover", "local-cover", "WORKMO covers the first month; the worker repays over three months.", ["worker_name", "employer_name", "first_month_kes"], ["Worker", "Employer", "Finance Admin"]],
  ["Employment contract · Kenya", "employment", "Local placement terms, county, wages and worker protections.", ["worker_name", "employer_name", "salary_kes", "county"], ["Worker", "Employer"]],
  ["Half-Half placement addendum", "addendum", "A 50/50 split of eligible placement costs, itemised before signature.", ["worker_name", "worker_share_kes", "workmo_share_kes"], ["Worker", "Finance Admin"]],
  ["Data processing consent", "consent", "DPA 2019 purpose limitation, consent choices and withdrawal rights.", ["worker_name", "processing_purpose", "retention_years"], ["Worker"]],
  ["SOS fund authorisation", "addendum", "Emergency contact, fund claim authority and repatriation coordination.", ["worker_name", "emergency_contact", "coverage_tier"], ["Worker", "SOS Ops"]],
  ["Salary repayment mandate", "repayment", "A bounded salary deduction mandate with a clear repayment schedule.", ["worker_name", "employer_name", "instalment_kes"], ["Worker", "Employer", "Finance Admin"]],
  ["Placement confirmation", "employment", "Evidence that a worker has accepted a verified job and become solid.", ["worker_name", "job_ref", "start_date"], ["Worker", "Employer", "Recruitment Admin"]],
];
const BODIES: Record<TemplateKind, string> = {
  employment: "1. PARTIES AND PURPOSE\nThis agreement records the placement of {{worker_name}} with {{employer_name}} in {{job_country}}. WORKMO facilitates verification and financing; it does not replace the employer's duty to provide lawful work.\n\n2. PAY AND WORKER RIGHTS\nThe agreed salary is KES {{salary_kes}} per month. Working hours, rest days, accommodation, medical cover and overtime must be stated in the signed offer. The worker retains their identity documents at all times.\n\n3. TRAVEL AND SUPPORT\nDeparture is conditional on verified documents and a lawful visa. WORKMO provides the emergency contact channel and records any repatriation assistance. Changes require written consent from both parties.",
  repayment: "1. FINANCING COMMITMENT\nWORKMO finances KES {{principal_kes}} for {{worker_name}} under the selected placement contract. The repayment term is {{term_months}} months and the scheduled instalment is KES {{instalment_kes}}.\n\n2. REPAYMENT MODEL\nThe signed schedule identifies the fixed, pay-as-you-go or lump-sum model. Payments are allocated to the earliest overdue instalment first. Every receipt is posted to the member ledger and made available in the Finance dashboard.\n\n3. CHANGES AND FAIR TREATMENT\nNo silent change to bank details, repayment amounts or wallet PIN is permitted. Corrections require a reason, authentication and an audit record. Early settlement is available without an unexplained penalty.",
  endowment: "1. ENDOWMENT AWARD\nThe WORKMO Endowment awards {{worker_name}} placement support under reference {{endowment_ref}}. The approved coverage is KES {{covered_amount_kes}}.\n\n2. ELIGIBILITY AND USE\nThe award follows motivation review, identity verification and eligibility checks. Funds may only cover the named placement costs. The worker does not owe repayment for the approved award unless fraud is established through a documented review.\n\n3. OVERSIGHT\nThe trustee and WORKMO Compliance retain evidence of the award, disbursement and placement outcome for seven years. The worker may request access to their personal records.",
  sponsor: "1. SPONSOR UNDERTAKING\n{{sponsor_name}} agrees to support {{worker_name}} with KES {{sponsor_amount_kes}} for the named placement.\n\n2. VERIFICATION\nThe sponsor's identity, authority and source of funds must be verified before WORKMO accepts the undertaking. A sponsor may not withhold identity documents or require unpaid labour outside the employment agreement.\n\n3. PAYMENT AND RECORDS\nThe approved amount is paid through a recorded WORKMO channel. Any change of sponsor or amount requires a new reviewed agreement and an audit trail.",
  recruiter: "1. RECRUITER APPOINTMENT\n{{recruiter_name}} joins the WORKMO ground network under the {{commission_model}} commission model at KES {{rate_kes}} per eligible credit.\n\n2. COMMISSIONS AND REFERRALS\nA per-head credit is KES 500 when a recruit becomes solid. A recurring credit applies monthly to eligible abroad-active clients. Referrals earn KES 50 per active client brought by a referred recruiter while that client remains active.\n\n3. FAIR RECRUITMENT\nThe recruiter must disclose all costs, protect personal information and never promise an unverified job. Fraudulent placements may be clawed back after a reasoned, co-signed review. Payment-detail changes require an approved change request.",
  "local-cover": "1. FIRST-MONTH COVER\nWORKMO covers KES {{first_month_kes}} of approved first-month placement expenses for {{worker_name}} at {{employer_name}}.\n\n2. THREE-MONTH REPAYMENT\nThe worker repays the approved cover in three monthly instalments. The signed schedule and every receipt remain visible in the worker's Finance dashboard.\n\n3. LEGITIMACY CHECKS\nThe employer, job, references and expense claims must pass verification. WORKMO may pause disbursement while a legitimacy concern is investigated, with the reason recorded and communicated.",
  consent: "1. PURPOSE AND CHOICE\n{{worker_name}} authorises processing for {{processing_purpose}}. Optional messaging and employer sharing are separate choices. Refusing an optional choice does not withdraw essential placement support.\n\n2. RIGHTS UNDER KENYA DPA 2019\nThe worker may request access, correction, restriction or withdrawal of consent. WORKMO records the request, verifies identity and responds through the approved support channel.\n\n3. RETENTION AND SECURITY\nRecords are retained for {{retention_years}} years where required, with access limited to assigned roles. Consent withdrawal stops future optional processing but does not erase legally required financial records.",
  addendum: "1. NAMED ADDENDUM\nThis addendum belongs to the verified placement record for {{worker_name}}. It must be read with the original employment and financing agreements.\n\n2. SPECIFIC AUTHORITY\nThe parties confirm the named costs, emergency authority or cost split shown in the placement summary. No additional deduction or obligation may be introduced without a reviewed and signed change.\n\n3. EVIDENCE\nWORKMO retains the signed version, signer identity, timestamp and document hash. A new version does not overwrite a previously signed agreement.",
};
export const TEMPLATES: DocumentTemplate[] = TEMPLATE_SEEDS.map(([name, kind, description, fields, signers], i) => ({
  id: `WM-TPL-${String(i + 1).padStart(3, "0")}`, name, kind, description, fields, signers,
  version: i < 6 ? "2.4" : "1.2", status: i === 8 || i === 11 ? "draft" : "active",
  owner: i === 4 ? "Wanjiru Njoroge" : "Susan Wafula", updatedAt: `2026-02-${String(17 - (i % 9)).padStart(2, "0")}T10:30:00+03:00`,
  pages: i % 3 + 2, used: [142, 118, 26, 34, 87, 63, 91, 42, 0, 56, 39, 0][i]!,
  language: i === 6 ? "English / Kiswahili" : "English", jurisdiction: i === 0 ? "Kenya + destination country" : "Kenya",
  body: BODIES[kind], signatureX: 12, signatureY: 78, signatureWidth: 34,
  hash: `SIM-${(0x7a3100 + i * 0x137).toString(16)}-v${i < 6 ? "2.4" : "1.2"}`,
}));

export type SignStatus = "draft" | "sent" | "viewed" | "signed" | "declined" | "expired";
export interface SignatureRequest {
  id: string; templateId: string; memberId: string; name: string; phone: string;
  role: string; status: SignStatus; dueAt: string; sentAt?: string; signedAt?: string;
  channel: "whatsapp" | "sms" | "inapp"; hash?: string; note?: string;
}
const PEOPLE = [
  ["Oscar Kipkania", "+254 715 220 841"], ["Faith Chebet", "+254 733 908 214"],
  ["Rehema Milimo", "+254 701 552 883"], ["Zawadi Mutua", "+254 745 119 602"],
  ["Amani Wanjiku", "+254 728 447 915"], ["Kevin Omondi", "+254 715 220 842"],
  ["Lucy Wambui", "+254 739 480 112"], ["Rashid Salim", "+254 707 993 456"],
  ["Jane Njeri", "+254 726 554 780"], ["Beatrice Achieng", "+254 731 408 225"],
  ["Cynthia Chepkoech", "+254 744 612 378"], ["Emmanuel Barasa", "+254 718 337 902"],
  ["Dorcas Mueni", "+254 748 209 663"], ["Ali Juma", "+254 702 845 119"],
] as const;
export const SIGNATURES: SignatureRequest[] = PEOPLE.map(([name, phone], i) => ({
  id: `WM-ESG-2026-${String(121 + i).padStart(4, "0")}`, templateId: `WM-TPL-${String(i % 6 + 1).padStart(3, "0")}`,
  memberId: `WM-MBR-${String(i + 1).padStart(4, "0")}`, name, phone,
  role: i === 4 ? "Recruiter" : "Worker", status: (["sent", "viewed", "signed", "draft", "sent", "signed", "viewed", "sent", "signed", "declined", "sent", "expired", "draft", "sent"] as SignStatus[])[i]!,
  dueAt: `2026-02-${String(19 + i % 8).padStart(2, "0")}T17:00:00+03:00`,
  sentAt: i === 3 || i === 12 ? undefined : `2026-02-${String(12 + i % 6).padStart(2, "0")}T09:15:00+03:00`,
  signedAt: [2, 5, 8].includes(i) ? `2026-02-${String(13 + i % 5).padStart(2, "0")}T14:22:00+03:00` : undefined,
  channel: i % 3 === 0 ? "whatsapp" : i % 3 === 1 ? "sms" : "inapp",
  hash: [2, 5, 8].includes(i) ? `SIM-ESG-${(0x8f2100 + i * 0x219).toString(16)}` : undefined,
  note: i === 9 ? "Worker requested a corrected salary figure before signing." : i === 11 ? "Signature window expired; a fresh request is required." : undefined,
}));

export type CheckStatus = "passed" | "pending" | "failed";
export interface KycCase {
  id: string; memberId: string; name: string; phone: string; county: string; nationalId: string;
  risk: "low" | "medium" | "high"; status: "pending" | "review" | "verified" | "rejected";
  identity: CheckStatus; watchlist: CheckStatus; clearance: CheckStatus; references: CheckStatus;
  submittedAt: string; reviewer?: string; note?: string; screenedAt?: string;
}
export const KYC_CASES: KycCase[] = PEOPLE.slice(0, 12).map(([name, phone], i) => ({
  id: `WM-KYC-2026-${String(81 + i).padStart(4, "0")}`, memberId: `WM-MBR-${String(i + 1).padStart(4, "0")}`,
  name, phone, county: ["Kisumu", "Uasin Gishu", "Mombasa", "Kitui", "Nairobi", "Kisumu", "Nyeri", "Mombasa", "Nairobi", "Kisumu", "Uasin Gishu", "Kakamega"][i]!,
  nationalId: `${28 + i}••••${41 + i}`, risk: i === 2 || i === 7 ? "high" : i % 3 === 0 ? "medium" : "low",
  status: i === 0 || i === 4 || i === 8 ? "verified" : i === 7 ? "rejected" : i % 2 === 0 ? "review" : "pending",
  identity: i === 7 ? "failed" : i === 1 || i === 10 ? "pending" : "passed",
  watchlist: i === 2 || i === 7 ? "pending" : i === 1 || i === 10 ? "pending" : "passed",
  clearance: i === 1 || i === 10 ? "pending" : i === 7 ? "failed" : "passed",
  references: i === 3 || i === 9 ? "pending" : "passed",
  submittedAt: `2026-02-${String(11 + i % 7).padStart(2, "0")}T08:40:00+03:00`,
  reviewer: i === 0 || i === 4 || i === 8 ? "Sylvia Muthoni" : undefined,
  note: i === 7 ? "Identity number does not match the uploaded national ID." : i === 2 ? "Enhanced due diligence: confirm source of funds and sponsor." : undefined,
}));

export interface Employer {
  id: string; name: string; country: string; sector: string; contact: string; phone: string;
  license: string; placements: number; status: "vetted" | "review" | "suspended";
  checks: { license: CheckStatus; references: CheckStatus; placements: CheckStatus; terms: CheckStatus };
  reviewedAt: string; reviewer: string; note?: string;
}
const EMPLOYER_SEEDS: [string, string, string, number][] = [
  ["Al Noor Facilities LLC", "Saudi Arabia", "Hospitality", 42], ["Gulf Horizon Contracting", "UAE", "Construction", 31],
  ["Sakura Care Partners", "Japan", "Healthcare", 18], ["Warsaw Manufacturing Group", "Poland", "Factory", 24],
  ["Nairobi Fresh Foods Ltd", "Kenya", "Agriculture", 36], ["Mombasa Harbour Logistics", "Kenya", "Driver", 22],
  ["Doha Hospitality Services", "Qatar", "Hospitality", 29], ["Riyadh Home Support Co.", "Saudi Arabia", "Domestic", 16],
  ["Maple Leaf Senior Care", "Canada", "Healthcare", 12], ["Eldoret Textiles Ltd", "Kenya", "Factory", 27],
  ["Jeddah Secure Services", "Saudi Arabia", "Security", 14], ["Nakuru Green Farms", "Kenya", "Agriculture", 19],
];
export const EMPLOYERS: Employer[] = EMPLOYER_SEEDS.map(([name, country, sector, placements], i) => ({
  id: `WM-EMP-${String(i + 1).padStart(3, "0")}`, name, country, sector, placements,
  contact: ["Omar Al-Saud", "Mariam Al-Farsi", "Yuki Tanaka", "Anna Kowalska", "Grace Muthoni", "Ahmed Ali", "Khalid Hassan", "Noura Salem", "Sarah Wanjiru", "Peter Kiplagat", "Faisal Ahmed", "Ruth Chebet"][i]!,
  phone: country === "Kenya" ? `+254 7${String(110000000 + i * 17321).slice(0, 8)}` : country === "Japan" ? "+81 3 5550 0182" : country === "Poland" ? "+48 22 555 0140" : country === "Canada" ? "+1 416 555 0142" : `+971 4 555 ${String(1200 + i).slice(-4)}`,
  license: `${country === "Kenya" ? "NEA-KE" : "REG"}-2025-${String(1840 + i * 37)}`,
  status: i === 7 ? "suspended" : i === 2 || i === 5 || i === 10 ? "review" : "vetted",
  checks: { license: i === 10 ? "pending" : "passed", references: i === 5 ? "pending" : "passed", placements: i === 2 ? "pending" : "passed", terms: i === 7 ? "failed" : i === 10 ? "pending" : "passed" },
  reviewedAt: `2026-02-${String(8 + i % 10).padStart(2, "0")}T11:20:00+03:00`, reviewer: i % 2 ? "Esther Chelangat" : "Susan Wafula",
  note: i === 7 ? "Accommodation deduction not disclosed in the original terms." : undefined,
}));

export interface ConsentRecord {
  id: string; memberId: string; name: string; purpose: string; channel: string;
  status: "granted" | "withdrawn" | "pending"; at: string; version: string; ip: string;
}
export const CONSENTS: ConsentRecord[] = PEOPLE.slice(0, 12).map(([name], i) => ({
  id: `WM-CNS-${String(301 + i).padStart(4, "0")}`, memberId: `WM-MBR-${String(i + 1).padStart(4, "0")}`, name,
  purpose: ["Placement verification", "Employer document sharing", "WhatsApp service updates", "Financial record processing", "Recruiter commission disclosure", "Emergency contact sharing"][i % 6]!,
  channel: i % 3 === 0 ? "WhatsApp" : i % 3 === 1 ? "Web form" : "SMS OTP",
  status: i === 2 ? "withdrawn" : i === 6 || i === 11 ? "pending" : "granted",
  at: `2026-02-${String(9 + i % 9).padStart(2, "0")}T10:05:00+03:00`, version: "DPA-1.3", ip: `197.232.${40 + i}.${21 + i}`,
}));
export interface PolicyRecord {
  id: string; title: string; law: string; owner: string; status: "compliant" | "review" | "gap";
  summary: string; controls: string[]; reviewedAt: string;
}
export const POLICIES: PolicyRecord[] = [
  { id: "WM-POL-01", title: "Data protection & privacy", law: "Kenya DPA 2019", owner: "Susan Wafula", status: "compliant", summary: "Purpose limitation, lawful processing, access controls and data-subject rights.", controls: ["Consent captured per purpose", "Role-scoped document access", "Correction and withdrawal requests logged", "Seven-year statutory retention"], reviewedAt: "2026-02-16T10:00:00+03:00" },
  { id: "WM-POL-02", title: "Foreign-worker rights", law: "Destination labour standards", owner: "Esther Chelangat", status: "compliant", summary: "No passport retention, transparent wages, rest days and emergency support.", controls: ["Employment terms signed before travel", "Identity documents remain with worker", "Emergency contact and consulate reference", "Wage deductions disclosed"], reviewedAt: "2026-02-15T11:00:00+03:00" },
  { id: "WM-POL-03", title: "Recruiter commission disclosure", law: "Fair recruitment policy", owner: "Wanjiru Njoroge", status: "review", summary: "Every recruiter sees the rate, trigger, payout schedule and clawback policy.", controls: ["KES 500 per-head disclosure", "Recurring model explained", "KES 50 referral attribution", "Clawback reason and co-sign recorded"], reviewedAt: "2026-02-14T09:00:00+03:00" },
  { id: "WM-POL-04", title: "Data residency & security", law: "Kenya DPA / internal security", owner: "Achieng' Kamau", status: "compliant", summary: "Production data remains in the approved Kenya region; Phase 1 stores mock data locally.", controls: ["Approved region: Kenya", "AES-256 vault planned for Phase 2", "TLS transport required in production", "No real credentials in this demo"], reviewedAt: "2026-02-17T14:00:00+03:00" },
  { id: "WM-POL-05", title: "Consent & communication", law: "Kenya DPA 2019", owner: "Sylvia Muthoni", status: "gap", summary: "Optional messaging consent is separate from essential placement processing.", controls: ["Two pending consent confirmations", "Withdrawal stops optional messages", "Quiet hours respected", "Consent version retained"], reviewedAt: "2026-02-17T16:00:00+03:00" },
  { id: "WM-POL-06", title: "Retention & legal hold", law: "Seven-year record policy", owner: "Susan Wafula", status: "compliant", summary: "Documents and audit records are retained for seven years; legal holds suspend disposal.", controls: ["Documents: 7 years", "Audit trail: 7 years", "Legal hold overrides disposal", "HMAC export manifest"], reviewedAt: "2026-02-16T15:00:00+03:00" },
];
export interface ReportRecord {
  id: string; name: string; kind: "kyc" | "employers" | "signatures" | "consent" | "retention" | "audit";
  description: string; format: "JSON" | "CSV"; lastRun?: string; records: number;
}
export const REPORTS: ReportRecord[] = [
  { id: "WM-RPT-01", name: "KYC / AML verification register", kind: "kyc", description: "Identity, watchlist, clearance and reviewer decisions.", format: "CSV", lastRun: "2026-02-16T09:00:00+03:00", records: 12 },
  { id: "WM-RPT-02", name: "Employer vetting dossier", kind: "employers", description: "Licences, references, placements and terms review.", format: "JSON", lastRun: "2026-02-15T14:00:00+03:00", records: 12 },
  { id: "WM-RPT-03", name: "E-signature evidence pack", kind: "signatures", description: "Signer, timestamp, document version and audit hash.", format: "CSV", lastRun: "2026-02-17T10:00:00+03:00", records: 14 },
  { id: "WM-RPT-04", name: "Consent & data-subject log", kind: "consent", description: "Purpose, version, channel, grant and withdrawal.", format: "CSV", records: 12 },
  { id: "WM-RPT-05", name: "Retention & legal-hold schedule", kind: "retention", description: "Document classes, retention period and hold authority.", format: "JSON", records: 6 },
  { id: "WM-RPT-06", name: "Regulator compliance bundle", kind: "audit", description: "Policy controls, access decisions and immutable audit trail.", format: "JSON", lastRun: "2026-02-01T08:15:00+03:00", records: 6 },
];
const ca = (n: number, day: number, action: string, entity: string, before: string, after: string, reason: string): AuditEntry => ({
  id: `WM-AUD-${n}`, at: `2026-02-${String(day).padStart(2, "0")}T10:20:00+03:00`, actor: n % 2 ? "Susan Wafula" : "Sylvia Muthoni",
  role: n % 2 ? "Compliance Admin" : "Verification Admin", action, entity, before, after, reason,
  ip: "41.90.64.90", ua: "Chrome 133 / macOS",
});
export const COMPLIANCE_AUDIT: AuditEntry[] = [
  ca(5601, 18, "kyc.verified", "Oscar Kipkania", "review", "verified", "National ID and clearance matched; watchlist simulation clear"),
  ca(5602, 18, "esign.signed", "Rehema Milimo", "sent", "signed", "Worker accepted the endowment agreement; simulated signature"),
  ca(5603, 17, "template.published", "Employment contract · abroad", "v2.3", "v2.4", "Destination wage disclosure clarified; 4-eyes: Esther Chelangat"),
  ca(5604, 17, "employer.reviewed", "Mombasa Harbour Logistics", "vetted", "review", "Second reference requested before renewal"),
  ca(5605, 17, "consent.withdrawn", "Rehema Milimo", "granted", "withdrawn", "Worker opted out of optional WhatsApp updates"),
  ca(5606, 16, "retention.reviewed", "Document retention policy", "7 years", "7 years", "Annual DPA retention review; no disposal while legal hold active"),
  ca(5607, 16, "employer.suspended", "Riyadh Home Support Co.", "vetted", "suspended", "Undisclosed accommodation deduction; placements paused"),
  ca(5608, 16, "kyc.rejected", "Rashid Salim", "review", "rejected", "National ID mismatch; corrected document required"),
  ca(5609, 15, "esign.declined", "Beatrice Achieng", "viewed", "declined", "Salary figure differs from the verified offer"),
  ca(5610, 15, "policy.reviewed", "Foreign-worker rights", "review", "compliant", "Passport retention prohibition and emergency contacts confirmed"),
  ca(5611, 14, "report.exported", "KYC / AML verification register", "12 records", "HMAC demo manifest", "Regulator-ready monthly evidence pack"),
  ca(5612, 14, "template.duplicated", "Recruiter terms", "v2.4", "draft copy", "Prepare a Kiswahili version for ground recruiters"),
];
export const TEMPLATE_KIND_LABELS: Record<TemplateKind, string> = {
  employment: "Employment", repayment: "Repayment", endowment: "Endowment", sponsor: "Sponsor",
  recruiter: "Recruiter", "local-cover": "Local cover", consent: "Consent", addendum: "Addendum",
};
