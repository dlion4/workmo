/* H-4 Services content — facilitation catalogue (8), training track (6 modules,
   12 cohorts), document pipeline, region checklists, coverage matrix (services ×
   7 contracts), service levels and ETAs. Coverage is computed from the same
   contract matrix as the contracts engine (src/data/contracts.ts). */

import type {
  ContractType, CoverageRow, CoverageSide, EtaRow, PipelineStep, RegionChecklist,
  ServiceCatalogItem, ServiceLevel, ServiceLineKey, TrainingModule,
} from "@/types";
import { CONTRACTS } from "@/data/contracts";
import { kes } from "@/data/format";

export const CONTRACT_TYPES: ContractType[] = [
  "total-cover", "half-half", "customizable", "user-covers-all", "sponsored", "endowment", "local-first",
];

/** SOS fund & repatriation are not line items — coverage follows the membership rules:
 *  Total Cover + Endowment fund it, Half-Half splits the contribution, Sponsored is paid by the sponsor. */
const SOS_COVERAGE: Record<ContractType, CoverageSide> = {
  "total-cover": "workmo",
  "half-half": "split",
  customizable: "worker",
  "user-covers-all": "worker",
  sponsored: "sponsor",
  endowment: "workmo",
  "local-first": "none",
};

export function coverageSide(lineKey: ServiceLineKey, contract: ContractType): CoverageSide {
  if (lineKey === "sos" || lineKey === "repatriation") return SOS_COVERAGE[contract];
  return CONTRACTS.find((c) => c.type === contract)?.coverage[lineKey] ?? "none";
}

/** contracts where someone other than the worker pays (WORKMO, split or sponsor) */
export function coveredContracts(cells: Record<ContractType, CoverageSide>): ContractType[] {
  return CONTRACT_TYPES.filter((t) => cells[t] === "workmo" || cells[t] === "split" || cells[t] === "sponsor");
}

export const SERVICE_CATALOG: ServiceCatalogItem[] = [
  {
    slug: "airport-transport", name: "Airport transport", icon: "bi-truck", lineKey: "transport",
    tagline: "A named driver meets you at JKIA and gets you to your employer's door.",
    includes: ["Pickup at JKIA with a name board", "Check-in and bag assistance", "Ride to employer or housing", "SMS confirmation to your family"],
    priceLabel: "from KES 5,000 / trip", defaultEta: "Booked 72h ahead",
  },
  {
    slug: "skills-training", name: "Skills training", icon: "bi-mortarboard", lineKey: "training",
    tagline: "Short, sector-specific courses before you fly — taught in four Kenyan cities.",
    includes: ["Sector course, 3–21 days", "Workplace safety & worker rights", "Certificate issued at completion", "Funded under most contracts"],
    priceLabel: "from KES 6,000 / course", defaultEta: "Next cohort ≤ 14 days",
  },
  {
    slug: "training-accommodation", name: "Training accommodation", icon: "bi-house-heart", lineKey: "accommodation",
    tagline: "Clean, safe shared housing near your training centre — no hunting for a room.",
    includes: ["Shared room, bedding & linen", "Water, power and Wi-Fi included", "Meals at the hub on training days", "Curfew and safety rules explained"],
    priceLabel: "from KES 12,000 / week", defaultEta: "Booked 5 days ahead",
  },
  {
    slug: "document-processing", name: "Document processing", icon: "bi-file-earmark-text", lineKey: "processing-fee",
    tagline: "Passport, police clearance, offer letter and contract checks — tracked in your vault.",
    includes: ["Checklist for your destination", "Passport & clearance applications", "Offer-letter verification", "Expiry alerts in your document vault"],
    priceLabel: "KES 15,000 handling", defaultEta: "10 working days",
  },
  {
    slug: "visa-permit", name: "Visa & permit support", icon: "bi-stamp", lineKey: "visa",
    tagline: "Embassy and sponsor paperwork handled by people who file these every week.",
    includes: ["Visa or work-permit filing", "Embassy slot and interview prep", "Sponsor & employer liaison", "Visa fees charged at cost"],
    priceLabel: "fees at cost + KES 15,000", defaultEta: "2–6 weeks, embassy-dependent",
  },
  {
    slug: "medical-bookings", name: "Medical bookings", icon: "bi-heart-pulse", lineKey: "medical",
    tagline: "Certified fitness tests booked for you at approved clinics in your county.",
    includes: ["Booking at a Wafid / GCC-approved clinic", "Results uploaded to your vault", "Re-test support if you fail", "Transport to the clinic on request"],
    priceLabel: "from KES 8,500 / test", defaultEta: "Booked in 3–5 days",
  },
  {
    slug: "sos-coverage", name: "SOS coverage", icon: "bi-life-preserver", lineKey: "sos",
    tagline: "A 24/7 line to a named agent, plus an emergency fund for when things go wrong abroad.",
    includes: ["0700 112 911, answered 24/7", "Named agent and consulate liaison", "Emergency medical fund draw", "Family updates by SMS and WhatsApp"],
    priceLabel: "KES 300 / month fund", defaultEta: "Live 24/7",
  },
  {
    slug: "repatriation", name: "Repatriation", icon: "bi-arrow-counterclockwise", lineKey: "repatriation",
    tagline: "If you must come home early, we arrange the flight, the escort and the paperwork.",
    includes: ["Flight and escort arranged", "Exit paperwork with the employer", "Medical escort where required", "Repatriation claim paid from the SOS fund"],
    priceLabel: "claim-based — no upfront fee", defaultEta: "Case opened ≤ 4h",
  },
];

export function buildCoverageRows(): CoverageRow[] {
  return SERVICE_CATALOG.map((s) => ({
    slug: s.slug,
    name: s.name,
    icon: s.icon,
    priceLabel: s.priceLabel,
    cells: Object.fromEntries(CONTRACT_TYPES.map((t) => [t, coverageSide(s.lineKey, t)])) as Record<ContractType, CoverageSide>,
  }));
}

export const TRAINING_MODULES: TrainingModule[] = [
  {
    id: "trn-domestic", title: "Domestic-work readiness", sector: "domestic", icon: "bi-house-door",
    durationDays: 10, hoursLabel: "Mon–Fri · 08:30–16:30 EAT",
    venue: "Nairobi HQ training centre, Kimathi Way",
    blurb: "Household routines, child and elder-care basics, employer communication, and how to keep your passport and wages safe.",
    outcomes: ["Household routines to an employer's standard", "Core household vocabulary in English and Arabic", "Know your rights: passport, days off, wages"],
    feeKes: 18000,
    cohorts: [
      { id: "coh-dom-0111", startsAt: "2027-01-11T08:30:00+03:00", seatsTotal: 24, seatsLeft: 9 },
      { id: "coh-dom-0208", startsAt: "2027-02-08T08:30:00+03:00", seatsTotal: 24, seatsLeft: 17 },
    ],
  },
  {
    id: "trn-construction", title: "Construction site safety", sector: "construction", icon: "bi-hammer",
    durationDays: 5, hoursLabel: "Mon–Fri · 08:00–16:00 EAT",
    venue: "Mombasa hub, Jubilee Arcade, Moi Avenue",
    blurb: "Working at height, PPE, scaffold and ladder checks, and the site-safety habits that Gulf and European contractors expect.",
    outcomes: ["PPE and working-at-height certificate", "Scaffold and ladder inspection basics", "Incident reporting on site"],
    feeKes: 9500,
    cohorts: [
      { id: "coh-con-0118", startsAt: "2027-01-18T08:00:00+03:00", seatsTotal: 20, seatsLeft: 4 },
      { id: "coh-con-0315", startsAt: "2027-03-15T08:00:00+03:00", seatsTotal: 20, seatsLeft: 20 },
    ],
  },
  {
    id: "trn-hospitality", title: "Hospitality English & front-of-house", sector: "hospitality", icon: "bi-cup-hot",
    durationDays: 14, hoursLabel: "Mon–Sat · 09:00–13:00 EAT",
    venue: "Nairobi HQ training centre, Kimathi Way",
    blurb: "Guest service, housekeeping standards, hotel vocabulary and role-play for check-in, room service and F&B.",
    outcomes: ["Hotel vocabulary and guest-service scripts", "Housekeeping standards used by 5-star hotels", "Confident spoken English on guest calls"],
    feeKes: 15000,
    cohorts: [
      { id: "coh-hos-0125", startsAt: "2027-01-25T09:00:00+03:00", seatsTotal: 30, seatsLeft: 12 },
      { id: "coh-hos-0301", startsAt: "2027-03-01T09:00:00+03:00", seatsTotal: 30, seatsLeft: 26 },
    ],
  },
  {
    id: "trn-gulf", title: "Gulf cultural orientation & Arabic basics", sector: "domestic", icon: "bi-compass",
    durationDays: 3, hoursLabel: "Mon–Wed · 09:00–15:00 EAT",
    venue: "Hybrid — Nairobi HQ or Mombasa hub (link sent by SMS)",
    blurb: "Customs, dress, prayer times, workplace hierarchy and 60 essential Arabic phrases for life in Doha, Riyadh and Dubai.",
    outcomes: ["Gulf workplace etiquette and hierarchy", "60 Arabic phrases for work and safety", "Reaching WORKMO SOS from abroad"],
    feeKes: 6000,
    cohorts: [
      { id: "coh-gulf-0104", startsAt: "2027-01-04T09:00:00+03:00", seatsTotal: 40, seatsLeft: 22 },
      { id: "coh-gulf-0201", startsAt: "2027-02-01T09:00:00+03:00", seatsTotal: 40, seatsLeft: 40 },
    ],
  },
  {
    id: "trn-drivers", title: "Driver licence conversion & road safety", sector: "driver", icon: "bi-car-front",
    durationDays: 21, hoursLabel: "Mon–Fri · 08:00–14:00 EAT",
    venue: "Eldoret hub, Zion Mall, Uganda Road",
    blurb: "Theory and practical prep to convert a Kenyan licence for Gulf and Japanese roads, with defensive driving and log-book discipline.",
    outcomes: ["Licence conversion paperwork and test prep", "Defensive driving and log-book discipline", "Road-sign recognition for GCC and Japan"],
    feeKes: 32000,
    cohorts: [
      { id: "coh-drv-0215", startsAt: "2027-02-15T08:00:00+03:00", seatsTotal: 16, seatsLeft: 5 },
    ],
  },
  {
    id: "trn-care", title: "Care-giving basics (UK · Canada · Germany)", sector: "healthcare", icon: "bi-person-heart",
    durationDays: 12, hoursLabel: "Mon–Fri · 08:30–15:30 EAT",
    venue: "Kakamega hub, Canon Awori Street",
    blurb: "Personal care, moving and handling, dementia awareness and the care-home record keeping that UK, Canadian and German employers require.",
    outcomes: ["Personal care and moving & handling", "Dementia awareness and communication", "Care-home record keeping"],
    feeKes: 21000,
    cohorts: [
      { id: "coh-care-0222", startsAt: "2027-02-22T08:30:00+03:00", seatsTotal: 20, seatsLeft: 0 },
      { id: "coh-care-0322", startsAt: "2027-03-22T08:30:00+03:00", seatsTotal: 20, seatsLeft: 11 },
    ],
  },
];

export const PIPELINE_STEPS: PipelineStep[] = [
  {
    id: "step-passport", order: 1, icon: "bi-file-earmark-person", title: "Passport", by: "worker",
    duration: "10 working days (new or renewal)",
    checks: "Valid 6+ months beyond travel. Copies held by WORKMO — originals never held by us or employers.",
  },
  {
    id: "step-medical", order: 2, icon: "bi-heart-pulse", title: "Medical", by: "workmo",
    duration: "3–5 days at an approved clinic",
    checks: "Fitness, chest X-ray and screening required by the destination. WORKMO books it for you.",
  },
  {
    id: "step-visa", order: 3, icon: "bi-stamp", title: "Visa", by: "workmo",
    duration: "2–6 weeks, embassy-dependent",
    checks: "Filed by the employer's sponsor. Stamp checked against the offer letter before we book flights.",
  },
  {
    id: "step-offer", order: 4, icon: "bi-file-earmark-text", title: "Offer letter", by: "employer",
    duration: "5–10 days to e-sign",
    checks: "Salary, hours, housing and your WORKMO repayment schedule — verified against the employer register.",
  },
  {
    id: "step-ticket", order: 5, icon: "bi-airplane", title: "Air ticket", by: "workmo",
    duration: "Issued after visa; fare held 7 days",
    checks: "Name matches your passport exactly. Baggage allowance and transfer rules confirmed in writing.",
  },
  {
    id: "step-clearance", order: 6, icon: "bi-shield-check", title: "Police clearance", by: "worker",
    duration: "7 working days (DCI certificate)",
    checks: "Valid 6 months at departure. Apostille added where the destination requires it.",
  },
];

export const REGION_CHECKLISTS: RegionChecklist[] = [
  {
    region: "gulf", label: "Gulf · Saudi Arabia, UAE, Qatar, Kuwait",
    leadTime: "3–5 weeks from complete file to flight. Iqama is issued by the employer on arrival.",
    items: ["passport", "police-clearance", "gulf-medical", "medical-fitness", "arabic-biodata", "offer-letter", "air-ticket"],
  },
  {
    region: "europe", label: "Europe · Germany, Poland, Netherlands, Malta",
    leadTime: "6–10 weeks — single-permit processing and biometrics.",
    items: ["passport", "police-clearance", "medical-fitness", "schengen-visa", "insurance", "offer-letter", "air-ticket"],
  },
  {
    region: "usa", label: "USA · H-2B seasonal and EB-3 caregivers",
    leadTime: "8–14 weeks — DS-160 then a consular interview in Nairobi.",
    items: ["passport", "ds-160", "visa-interview", "medical-fitness", "offer-letter", "air-ticket"],
  },
  {
    region: "japan", label: "Japan · Specified Skilled Worker",
    leadTime: "8–12 weeks — Certificate of Eligibility from immigration first.",
    items: ["passport", "coe", "medical-fitness", "police-clearance", "offer-letter", "air-ticket"],
  },
  {
    region: "canada", label: "Canada · LMIA-backed work permits",
    leadTime: "10–16 weeks — LMIA, then the work permit, then the visa.",
    items: ["passport", "work-permit", "lmes", "medical-fitness", "police-clearance", "insurance", "offer-letter", "air-ticket"],
  },
];

export const SERVICE_LEVELS: ServiceLevel[] = [
  {
    id: "standard", label: "Standard", icon: "bi-clock", surchargeKes: 0,
    promise: "Our default queue, with a clear SLA on every service.",
    features: ["Standard queue, Mon–Sat service", "SMS and email at each milestone", "Free changes up to 48h before a booking"],
  },
  {
    id: "priority", label: "Priority", icon: "bi-lightning-charge", surchargeKes: 3000,
    promise: "Jumps the queue and gets a named case officer.",
    features: ["Named case officer on WhatsApp", "Bookings within 24–48 hours", "Two free reschedules"],
  },
  {
    id: "express", label: "Express", icon: "bi-speedometer2", surchargeKes: 8000,
    promise: "Same-day handling for urgent placements and emergencies.",
    features: ["Same-day handling (Nairobi & Mombasa)", "Dedicated line for the placement desk", "Escalation to the Head of Operations"],
  },
];

export const ETA_ROWS: EtaRow[] = [
  { slug: "airport-transport", name: "Airport transport", standard: "72 hours notice", priority: "24 hours", express: "4 hours, same day" },
  { slug: "skills-training", name: "Skills training", standard: "Next cohort ≤ 14 days", priority: "Seat held, cohort ≤ 7 days", express: "Seat held 48h, cohort ≤ 3 days" },
  { slug: "training-accommodation", name: "Training accommodation", standard: "Booked 5 days ahead", priority: "Booked 48 hours ahead", express: "Same-day placement" },
  { slug: "document-processing", name: "Document processing", standard: "10 working days", priority: "5 working days", express: "48 hours" },
  { slug: "visa-permit", name: "Visa & permit support", standard: "2–6 weeks", priority: "1–3 weeks", express: "Priority filing, 5–10 days" },
  { slug: "medical-bookings", name: "Medical bookings", standard: "3–5 days", priority: "24–48 hours", express: "Same day (Nairobi & Mombasa)" },
  { slug: "sos-coverage", name: "SOS coverage", standard: "Answered 24/7, queue", priority: "Named agent on the line", express: "Named agent + consulate call ≤ 15 min" },
  { slug: "repatriation", name: "Repatriation", standard: "Case opened ≤ 4 hours", priority: "Case opened ≤ 2 hours", express: "Case opened ≤ 1 hour" },
];

/** plain-text service guide for the download CTA (built in the browser, no network) */
export function serviceGuideText(services: ServiceCatalogItem[], levels: ServiceLevel[], modules: TrainingModule[]): string {
  return [
    "WORKMO — SERVICE GUIDE",
    "",
    "SERVICES",
    ...services.map((s) => `• ${s.name} — ${s.priceLabel}. ${s.tagline}`),
    "",
    "TRAINING TRACK",
    ...modules.map((m) => `• ${m.title} — ${m.durationDays} days, ${m.hoursLabel}, ${m.venue}. Fee ${kes(m.feeKes)}.`),
    "",
    "SERVICE LEVELS",
    ...levels.map((l) => `• ${l.label} — ${l.surchargeKes ? `+${kes(l.surchargeKes)} per booking` : "included"}. ${l.promise}`),
    "",
    "Coverage depends on your contract. Check the coverage matrix at workmo.co.ke/services before you commit.",
    "Times are East Africa Time (EAT). Phase 1 guide — generated in your browser, nothing was sent.",
  ].join("\n");
}
