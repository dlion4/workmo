/* J-3 job detail — descriptions, region-aware requirement lines, employer terms
   and worker reviews. Keyed by job id with a safe default for any job. */

import type { EmployerReview, JobDescription } from "@/types/app";

const DEFAULT_DESC: JobDescription = {
  duties: [
    "Carry out the day-to-day tasks in your job description to the employer's standard",
    "Follow site safety rules and report hazards to your supervisor",
    "Keep your documents (passport, visa, permit) valid and with you at all times",
  ],
  hours: "8 hours a day, 6 days a week",
  contractLength: "2 years, renewable",
  benefits: ["Employer-provided accommodation", "Annual return air ticket", "Medical cover while on contract"],
  accommodation: { type: "employer", detail: "Shared room on site, utilities included" },
  leave: "30 days paid annual leave plus public holidays in the host country",
  repatriation: "WORKMO arranges your return flight if the contract ends early through no fault of yours",
  probation: "3 months",
  overtime: "Paid at 125% of the hourly rate where host-country law requires it",
};

const D: Record<string, Partial<JobDescription>> = {
  "WM-JOB-0002": {
    duties: ["Guard a residential compound gate and log all visitors", "Patrol on foot every 90 minutes and report faults", "Respond to alarms and call the control room before acting"],
    hours: "12-hour day shifts, 2 rest days a week",
    contractLength: "2 years, renewable once",
    benefits: ["Employer-provided accommodation and transport", "Annual return ticket to Nairobi", "Gulf medical cover", "End-of-service gratuity per Saudi labour law"],
    accommodation: { type: "employer", detail: "Guard quarters on the compound, 4 to a room, meals included" },
    leave: "21 days paid leave in year one, 30 days after",
    repatriation: "WORKMO repatriates you if the employer ends the contract early, or on an SOS incident",
    probation: "90 days",
    overtime: "Paid at 150% for hours beyond the shift pattern",
  },
  "WM-JOB-0009": {
    duties: ["Supervise 20 pickers and keep the harvest log", "Check irrigation and greenhouse humidity twice daily", "Report yields and losses to the farm manager"],
    hours: "7:00–16:00, Monday to Saturday",
    contractLength: "12 months, seasonal renewal",
    benefits: ["On-site housing", "Weekly transport to Naivasha town", "NHIF and NSSF per Kenyan law"],
    accommodation: { type: "employer", detail: "Staff housing on the farm, shared room, water and power included" },
    leave: "21 working days paid leave",
    repatriation: "Not applicable — local placement",
    probation: "2 months",
    overtime: "Paid at 1.5× the hourly rate on rest days",
  },
  "WM-JOB-0013": {
    duties: ["Provide bedside nursing care under the charge nurse", "Administer medication as prescribed and chart it", "Support families with updates at shift handover"],
    hours: "37.5 hours a week, rotating shifts",
    contractLength: "3 years with permanent-resident pathway",
    benefits: ["BC provincial health cover", "Relocation paid by the employer", "NCLEX support and study leave"],
    accommodation: { type: "worker", detail: "You rent; WORKMO helps you find a place near the hospital" },
    leave: "4 weeks paid vacation plus 12 statutory holidays",
    repatriation: "WORKMO covers your return flight if the permit is refused or the job ends in the first 6 months",
    probation: "6 months",
    overtime: "Paid at 2× for statutory holidays",
  },
};

export function descriptionFor(jobId: string): JobDescription {
  return { ...DEFAULT_DESC, ...(D[jobId] ?? {}) };
}

export const EMPLOYER_TERMS: Record<string, { label: string; value: string }[]> = {
  "WM-EMP-0002": [
    { label: "Wage payment", value: "Monthly by bank transfer, by the 5th" },
    { label: "Contract length", value: "2 years, renewable once" },
    { label: "Rest days", value: "1 day per week" },
    { label: "Passport", value: "Stays with the worker — never held by the employer" },
    { label: "Accommodation", value: "Provided on the compound" },
    { label: "Gratuity", value: "Paid per Saudi labour law at contract end" },
  ],
  "WM-EMP-0009": [
    { label: "Wage payment", value: "Monthly by M-Pesa or bank, by the 28th" },
    { label: "Contract length", value: "12 months, seasonal renewal" },
    { label: "Rest days", value: "Sundays" },
    { label: "Statutory", value: "NHIF and NSSF deducted per Kenyan law" },
    { label: "Housing", value: "Provided on site" },
    { label: "Transport", value: "Weekly shuttle to Naivasha town" },
  ],
  "WM-EMP-0007": [
    { label: "Wage payment", value: "Bi-weekly by direct deposit" },
    { label: "Contract length", value: "Indefinite after probation" },
    { label: "Rest days", value: "2 per week" },
    { label: "Health cover", value: "BC MSP plus employer top-up" },
    { label: "Relocation", value: "Flights and first month's rent paid by employer" },
    { label: "Licensing", value: "NCLEX and BCCNM registration supported" },
  ],
};

export const DEFAULT_TERMS = [
  { label: "Wage payment", value: "Monthly, in the currency stated in your offer letter" },
  { label: "Contract length", value: "As stated in the offer letter" },
  { label: "Rest days", value: "At least one per week" },
  { label: "Passport", value: "Stays with the worker" },
  { label: "Accommodation", value: "As agreed in the offer letter" },
  { label: "Repatriation", value: "WORKMO covers early return" },
];

export function termsFor(employerId: string) {
  return EMPLOYER_TERMS[employerId] ?? DEFAULT_TERMS;
}

const REVIEW_POOL: EmployerReview[] = [
  { id: "REV-01", initials: "B.O.", county: "Bungoma", role: "Security guard", rating: 5, placedMonthsAgo: 9, quote: "Wages landed on the 5th every month without chasing. The compound accommodation is basic but clean.", verified: true },
  { id: "REV-02", initials: "F.C.", county: "Kakamega", role: "Housekeeping attendant", rating: 4, placedMonthsAgo: 14, quote: "Supervisors are strict but fair. WORKMO checked on me by WhatsApp every week for the first three months.", verified: true },
  { id: "REV-03", initials: "H.H.", county: "Mombasa", role: "Security guard", rating: 4, placedMonthsAgo: 6, quote: "Overtime was paid correctly. I would go again.", verified: true },
  { id: "REV-04", initials: "A.W.", county: "Trans-Nzoia", role: "Farm supervisor", rating: 5, placedMonthsAgo: 11, quote: "Housing is on the farm so I saved most of my salary. The manager trains you properly.", verified: true },
  { id: "REV-05", initials: "Z.M.", county: "Nairobi", role: "Registered nurse", rating: 5, placedMonthsAgo: 8, quote: "They paid for my NCLEX and my first month's rent. I have a permanent role now.", verified: true },
  { id: "REV-06", initials: "P.K.", county: "Uasin Gishu", role: "Delivery driver", rating: 3, placedMonthsAgo: 17, quote: "Long shifts and the dormitory is crowded. Pay was correct though.", verified: true },
  { id: "REV-07", initials: "G.N.", county: "Nakuru", role: "Care assistant", rating: 4, placedMonthsAgo: 5, quote: "Good induction and they respect your days off.", verified: true },
  { id: "REV-08", initials: "S.A.", county: "Garissa", role: "Warehouse packer", rating: 4, placedMonthsAgo: 12, quote: "Night shift is hard at first but the pay makes it worth it.", verified: true },
];

export function reviewsFor(employerId: string): EmployerReview[] {
  // deterministic rotation so each employer shows a different, stable subset
  const seed = Number(employerId.replace(/\D/g, "")) || 1;
  const start = seed % REVIEW_POOL.length;
  return [0, 1, 2].map((i) => REVIEW_POOL[(start + i) % REVIEW_POOL.length]);
}
