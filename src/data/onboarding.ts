/* A-3 onboarding options + A-4 dashboards — shared by the wizard and the chooser. */

import type { Role } from "@/data/members";

export const STEPS = [
  { num: 1, short: "Identity", title: "Identity & KYC", icon: "bi-person-vcard", hint: "Matches your national ID or passport. Stored in Kenya under the Data Protection Act, 2019." },
  { num: 2, short: "Contact", title: "Contact & region", icon: "bi-geo-alt", hint: "Where we reach you and where you are based." },
  { num: 3, short: "Jobs", title: "Job preferences", icon: "bi-briefcase", hint: "Used to match jobs. You can change these any time." },
  { num: 4, short: "Skills", title: "Skills & experience", icon: "bi-tools", hint: "Licences and languages employers ask for first." },
  { num: 5, short: "Documents", title: "Documents", icon: "bi-folder2-open", hint: "Upload what you have now. Missing documents are flagged before you apply — nothing is blocked." },
  { num: 6, short: "Contract", title: "Contract preference", icon: "bi-ui-checks-grid", hint: "Which financing contract interests you most. This seeds your contract chooser." },
  { num: 7, short: "Finance", title: "Repayment & finance", icon: "bi-cash-stack", hint: "How you would like to repay, and how you want to be paid." },
  { num: 8, short: "References", title: "References & emergency", icon: "bi-people", hint: "Two referees and a contact abroad. The SOS line uses this." },
  { num: 9, short: "Review", title: "Review & finish", icon: "bi-check2-square", hint: "Check everything once, then finish." },
] as const;

export const GENDERS = [
  { v: "female", l: "Female" }, { v: "male", l: "Male" }, { v: "other", l: "Other" }, { v: "undisclosed", l: "Prefer not to say" },
];
export const MARITAL = [
  { v: "single", l: "Single" }, { v: "married", l: "Married" }, { v: "cohabiting", l: "Cohabiting" },
  { v: "divorced", l: "Divorced" }, { v: "widowed", l: "Widowed" },
];
export const TARGET_REGIONS = ["gulf", "europe", "usa", "japan", "canada", "uk", "australia", "local"] as const;
export const SECTOR_IDS = ["domestic", "construction", "hospitality", "healthcare", "driver", "security", "factory", "agriculture", "it", "engineering", "sales", "teaching"] as const;
export const MIN_SALARY = [
  { v: "40000", l: "KES 40,000+" }, { v: "60000", l: "KES 60,000+" }, { v: "90000", l: "KES 90,000+" },
  { v: "120000", l: "KES 120,000+" }, { v: "200000", l: "KES 200,000+" },
];
export const LICENCES = [
  "Driving (PSV / Class C)", "Security guard licence", "Nursing / KMPDU registration", "Electrical (NITA Grade)",
  "Plumbing", "Forklift operator", "Food handler certificate", "Teaching (TSC registration)",
];
export const LANGUAGES = ["English", "Kiswahili", "Arabic", "French", "German", "Japanese", "Other"];
export const YEARS = [
  { v: "0", l: "None yet" }, { v: "1-2", l: "1–2 years" }, { v: "3-5", l: "3–5 years" }, { v: "6+", l: "6+ years" },
];
export const SKILL_LEVELS = [
  { v: "basic", l: "Basic" }, { v: "functional", l: "Functional" }, { v: "good", l: "Good" }, { v: "fluent", l: "Fluent" },
];
export const REPAY = [
  { v: "fixed", icon: "bi-calendar3", l: "Fixed instalments", b: "Same amount monthly, 12–24 months." },
  { v: "payg", icon: "bi-percent", l: "Pay-as-you-go", b: "10% of each salary — pays more in good months." },
  { v: "lump", icon: "bi-lightning-charge", l: "Lump sum", b: "Clear it at once; 2% early-clear bonus." },
];
export const SALARY_BANDS = [
  { v: "under-50k", l: "Under KES 50,000" }, { v: "50-100k", l: "KES 50,000–100,000" },
  { v: "100-200k", l: "KES 100,000–200,000" }, { v: "200k+", l: "KES 200,000+" },
];
export const DOCS = [
  { id: "id", label: "National ID or passport scan", icon: "bi-person-badge" },
  { id: "photo", label: "Passport-size photo", icon: "bi-person-square" },
  { id: "certificate", label: "KCSE / KCPE certificate", icon: "bi-mortarboard" },
  { id: "medical", label: "Medical fitness (if you have one)", icon: "bi-heart-pulse" },
  { id: "conduct", label: "Certificate of good conduct", icon: "bi-shield-check" },
  { id: "cv", label: "CV", icon: "bi-file-earmark-person" },
] as const;
export type DocId = (typeof DOCS)[number]["id"];
export const NOK_RELATIONS = ["Spouse", "Parent", "Sibling", "Child", "Other relative", "Friend"];
export const REFEREE_RELATIONS = ["Former employer", "Church or mosque leader", "Chief or assistant chief", "Teacher or lecturer", "Colleague", "Family member"];

/* ------------------------------ A-4 dashboards ----------------------------- */

export type DashboardId = "jobs" | "financial" | "recruiter" | "admin";

export interface DashboardDef {
  id: DashboardId;
  title: string;
  route: string;
  icon: string;
  roles: Role[];
  eligibility: string;
  blurb: string;
  bullets: string[];
}

export const DASHBOARDS: DashboardDef[] = [
  {
    id: "jobs", title: "Jobs & Services", route: "/app", icon: "bi-briefcase", roles: ["worker", "recruiter", "staff"],
    eligibility: "Default for workers", blurb: "Find jobs, pick a contract, track documents and your SOS line.",
    bullets: ["Browse and save local and abroad jobs", "Choose a financing contract and see coverage", "Upload documents and track each step"],
  },
  {
    id: "financial", title: "Financial", route: "/finance", icon: "bi-wallet2", roles: ["worker"],
    eligibility: "Workers with financing", blurb: "Your wallet, loans, repayment plan and SOS fund.",
    bullets: ["Wallet, virtual account and transfers", "Repayment plan and calculator", "SOS fund contributions and claims"],
  },
  {
    id: "recruiter", title: "Recruiter", route: "/recruiter", icon: "bi-people", roles: ["recruiter"],
    eligibility: "Invited or recruiter code", blurb: "Register jobseekers, track placements and earnings.",
    bullets: ["Recruit and follow each lead's status", "Commissions, payouts and referrals", "Recruiter communications and support"],
  },
  {
    id: "admin", title: "Admin", route: "/admin", icon: "bi-shield-lock", roles: ["staff"],
    eligibility: "WORKMO staff only", blurb: "Operations across clients, jobs, finance, verification and SOS.",
    bullets: ["Verify applications and approve money movement", "Manage jobs, contracts and teams", "Incidents, reports and audit trail"],
  },
];

export function dashboardsFor(role: Role): DashboardDef[] {
  return DASHBOARDS.filter((d) => d.roles.includes(role));
}

/** where a signed-in role lands by default */
export function roleHome(role: Role): string {
  if (role === "recruiter") return "/recruiter";
  if (role === "staff") return "/admin";
  return "/app";
}
