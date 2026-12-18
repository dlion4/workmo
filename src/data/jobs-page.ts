/* H-5 Jobs board static content — header stats, sort labels, local strip copy,
   abroad requirements accordion, requirements legend. */

import type { Region, Requirement } from "@/types";
import type { LandingStat } from "@/types";

export const JOBS_PAGE_STATS: LandingStat[] = [
  { id: "jp-open", label: "Open jobs", value: 27, icon: "bi-briefcase", blurb: "Verified postings, local and abroad." },
  { id: "jp-countries", label: "Countries", value: 12, icon: "bi-globe2", blurb: "Gulf, Europe, UK, USA, Japan, Canada and Kenya." },
  { id: "jp-vacancies", label: "Vacancies", value: 451, icon: "bi-people", blurb: "Seats open across every posting." },
  { id: "jp-new", label: "New in 48 hours", value: 5, icon: "bi-lightning-charge", blurb: "Posted this week — deadlines move fast." },
];

export const SORT_OPTIONS: { value: JobFiltersSort; label: string }[] = [
  { value: "newest", label: "Newest first" },
  { value: "closing", label: "Closing soonest" },
  { value: "salary-high", label: "Salary: high to low" },
  { value: "salary-low", label: "Salary: low to high" },
];

type JobFiltersSort = "newest" | "closing" | "salary-high" | "salary-low";

export const SCOPE_OPTIONS = [
  { value: "all", label: "All jobs", icon: "bi-globe2" },
  { value: "abroad", label: "Abroad", icon: "bi-airplane" },
  { value: "local", label: "Kenya · Local", icon: "bi-geo-alt-fill" },
] as const;

/** S5 — local strip: jobs that accept Local First-Month-Cover. */
export const LOCAL_STRIP = {
  heading: "Kenyan jobs with your first month covered",
  body: "Local First-Month-Cover pays your first month's expenses — transport, housing deposit, meals — and you repay over 3 months from your salary.",
  ctaLabel: "How Local First-Month-Cover works",
  ctaHref: "/contracts#local",
};

/** S6 — "What abroad jobs need", by region. */
export interface RegionRequirement {
  region: Region;
  title: string;
  leadTime: string;
  note: string;
  items: Requirement[];
}

export const ABROAD_REQUIREMENTS: RegionRequirement[] = [
  {
    region: "gulf", title: "Gulf — Saudi Arabia, UAE, Qatar, Kuwait",
    leadTime: "3–5 weeks from a complete file to your flight",
    note: "The Iqama (residence permit) is issued by your employer after you arrive.",
    items: ["passport", "police-clearance", "gulf-medical", "medical-fitness", "arabic-biodata", "offer-letter", "air-ticket"],
  },
  {
    region: "europe", title: "Europe — Germany, Poland, Netherlands, Malta",
    leadTime: "6–10 weeks — single permit and biometrics",
    note: "Travel insurance is mandatory for most single-permit routes.",
    items: ["passport", "police-clearance", "medical-fitness", "schengen-visa", "insurance", "offer-letter", "air-ticket"],
  },
  {
    region: "usa", title: "USA — H-2B seasonal, EB-3 caregivers",
    leadTime: "8–14 weeks — DS-160 then a consular interview in Nairobi",
    note: "Interview slots are limited; WORKMO prepares you with a mock interview.",
    items: ["passport", "ds-160", "visa-interview", "medical-fitness", "offer-letter", "air-ticket"],
  },
  {
    region: "japan", title: "Japan — Specified Skilled Worker",
    leadTime: "8–12 weeks — Certificate of Eligibility first",
    note: "A skills test and Japanese N4 are required for most SSW roles.",
    items: ["passport", "coe", "medical-fitness", "police-clearance", "offer-letter", "air-ticket"],
  },
  {
    region: "canada", title: "Canada — LMIA-backed work permits",
    leadTime: "10–16 weeks — LMIA, work permit, then the visa",
    note: "Medicals must be done by a panel physician approved by IRCC.",
    items: ["passport", "work-permit", "lmes", "medical-fitness", "police-clearance", "insurance", "offer-letter", "air-ticket"],
  },
  {
    region: "uk", title: "UK — Skilled Worker and Health & Care visas",
    leadTime: "6–9 weeks — employer holds a sponsor licence",
    note: "Your certificate of sponsorship is issued by the employer, then you apply.",
    items: ["passport", "police-clearance", "medical-fitness", "offer-letter", "air-ticket", "insurance"],
  },
];

export const REQUIREMENTS_PILLARS = [
  { icon: "bi-file-earmark-person", title: "Passport", body: "Valid at least 6 months beyond travel. WORKMO never holds the original." },
  { icon: "bi-heart-pulse", title: "Medical", body: "Fitness test at a destination-approved clinic — booked for you." },
  { icon: "bi-stamp", title: "Visa", body: "Filed by the employer's sponsor and checked against your offer letter." },
  { icon: "bi-file-earmark-text", title: "Offer letter", body: "Salary, hours and housing verified against the employer register." },
  { icon: "bi-airplane", title: "Air ticket", body: "Issued after the visa, with your name matching the passport exactly." },
];
