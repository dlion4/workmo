/* F-07 · Grievance desk — worker-first case handling inside Workmo.
   Cases referenced by the My Placement / Salary dispute flows (WM-GRV-2026-0077,
   WM-GRV-2026-0078) live here so Support is the single grievance surface. */

export type GrievanceStatus = "under-review" | "with-employer" | "escalated" | "resolved";

export type GrievanceCase = {
  id: string;
  type: string;
  filedOn: string;
  incident: string;
  status: GrievanceStatus;
  slaHours: number;
  slaState: "on-track" | "due-soon" | "met" | "breached";
  anonymous: boolean;
  officer: string;
  updates: { at: string; text: string; by: string }[];
};

export const GRIEVANCE_TYPES = [
  { id: "salary", label: "Salary delay", slaHours: 24, note: "Officer checks the payslip record and contacts the employer's payroll." },
  { id: "passport", label: "Passport retention", slaHours: 12, note: "Treated as urgent — officer + embassy are looped in immediately." },
  { id: "safety", label: "Safety concern", slaHours: 12, note: "Housing, equipment or site safety issues." },
  { id: "harassment", label: "Harassment", slaHours: 12, note: "Confidential handling; anonymous-to-employer by default." },
  { id: "accommodation", label: "Accommodation", slaHours: 48, note: "Housing conditions that break the contract clause." },
  { id: "other", label: "Other", slaHours: 48, note: "Anything else about your placement or employer." },
];

export const GRIEVANCE_CASES: GrievanceCase[] = [
  {
    id: "WM-GRV-2026-0077",
    type: "Salary delay",
    filedOn: "18 Dec 2026",
    incident: "Nov 2026 salary paid 4 days late by previous employer.",
    status: "under-review",
    slaHours: 24,
    slaState: "on-track",
    anonymous: true,
    officer: "Grace Njeri · Workmo placement officer",
    updates: [
      { at: "18 Dec 2026 · 10:05 EAT", text: "Case opened from My Placement. Officer assigned within 24h.", by: "Workmo desk" },
      { at: "18 Dec 2026 · 14:22 EAT", text: "Payslip PS-2026-11 pulled for verification. Employer payroll contacted.", by: "Grace Njeri" },
    ],
  },
  {
    id: "WM-GRV-2026-0071",
    type: "Accommodation",
    filedOn: "02 Dec 2026",
    incident: "Shared room exceeded the contracted 4-person limit during onboarding week.",
    status: "resolved",
    slaHours: 48,
    slaState: "met",
    anonymous: false,
    officer: "Grace Njeri · Workmo placement officer",
    updates: [
      { at: "02 Dec 2026 · 09:14 EAT", text: "Case opened with employer notified.", by: "Workmo desk" },
      { at: "03 Dec 2026 · 16:40 EAT", text: "Employer re-assigned rooms; contract limits restored.", by: "Gulf Star HR" },
      { at: "04 Dec 2026 · 08:30 EAT", text: "Worker confirmed resolution. Case closed.", by: "Grace Njeri" },
    ],
  },
  {
    id: "WM-GRV-2026-0064",
    type: "Passport retention",
    filedOn: "20 Nov 2026",
    incident: "Agency held the passport 'for safekeeping' during pre-departure processing.",
    status: "escalated",
    slaHours: 12,
    slaState: "due-soon",
    anonymous: true,
    officer: "Workmo compliance · Nairobi HQ",
    updates: [
      { at: "20 Nov 2026 · 11:02 EAT", text: "Urgent case opened. Employer not notified (anonymous).", by: "Workmo desk" },
      { at: "20 Nov 2026 · 15:30 EAT", text: "Passport returned to worker. Retention practice flagged for audit.", by: "Compliance" },
      { at: "22 Nov 2026 · 09:00 EAT", text: "Escalated to Kenya Embassy welfare desk for agency-level follow-up.", by: "Compliance" },
    ],
  },
];

export const GRIEVANCE_LADDER = [
  { step: 1, owner: "Workmo officer", sla: "First reply within the case SLA (12–48h)", contact: "In-app · Messages" },
  { step: 2, owner: "Employer HR (if you allow it)", sla: "72h to respond after officer referral", contact: "Via Workmo only" },
  { step: 3, owner: "Kenya Embassy Riyadh / labour office", sla: "Escalation filed by Workmo on your behalf", contact: "+966 11 000 8890" },
];
