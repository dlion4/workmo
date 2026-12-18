/* A-1 signup content — dashboard intents, attribution options, consent copy,
   the context the URL can prefill (?intent= · ?job= · ?contract= · ?service= · ?next=). */

import { jobById } from "@/data/jobs";
import { contractByType } from "@/data/contracts";

export type DashboardIntent = "worker" | "recruiter" | "staff";

export interface SignupContext {
  intent?: string;
  job?: string;
  contract?: string;
  service?: string;
  serviceLevel?: string;
  terms?: string;
  next?: string;
}

export const INTENTS: { id: DashboardIntent; icon: string; title: string; body: string; codeLabel?: string; codePattern?: RegExp; codePlaceholder?: string }[] = [
  {
    id: "worker", icon: "bi-briefcase", title: "Job seeker",
    body: "Find a job abroad or locally, save it, and pick a financing contract. This is the default dashboard.",
  },
  {
    id: "recruiter", icon: "bi-people", title: "I was invited to recruit",
    body: "Register jobseekers and earn KES 500 per placement. Optional invite code links your account to the inviting recruiter.",
    codeLabel: "Recruiter invite code (optional)",
    codePattern: /^WM-INV-\d{4}$/i,
    codePlaceholder: "WM-INV-0000",
  },
  {
    id: "staff", icon: "bi-shield-lock", title: "I'm WORKMO staff",
    body: "Jobs, finance, verification, SOS or compliance team. Requires an admin invite code.",
    codeLabel: "Admin invite code (required)",
    codePattern: /^WM-ADM-[A-Z0-9]{6}$/i,
    codePlaceholder: "WM-ADM-XXXXXX",
  },
];

export const HEARD_OPTIONS = [
  { id: "referral", label: "A WORKMO recruiter (referral code)" },
  { id: "friend", label: "Friend or family member" },
  { id: "social", label: "Social media (Facebook, TikTok, Instagram, X)" },
  { id: "radio", label: "Radio (Citizen, Radio Maisha, vernacular)" },
  { id: "community", label: "Church, mosque or community meeting" },
  { id: "office", label: "Walked into a WORKMO office" },
  { id: "jobboard", label: "Job board or employer site" },
  { id: "other", label: "Other" },
];

/** human-readable summary of the URL-prefilled context, shown as a chip row */
export function contextChips(ctx: SignupContext): { icon: string; label: string }[] {
  const chips: { icon: string; label: string }[] = [];
  if (ctx.job) {
    const j = jobById(ctx.job);
    chips.push({ icon: "bi-briefcase", label: j ? `Applying for ${j.title} (${j.id})` : `Job ${ctx.job}` });
  }
  if (ctx.contract) {
    const c = contractByType(ctx.contract as never);
    chips.push({ icon: "bi-ui-checks-grid", label: c ? `Contract: ${c.label}` : `Contract ${ctx.contract}` });
  }
  if (ctx.service) chips.push({ icon: "bi-stars", label: `Service: ${ctx.service.replace(/-/g, " ")}` });
  if (ctx.serviceLevel) chips.push({ icon: "bi-speedometer2", label: `Level: ${ctx.serviceLevel}` });
  if (ctx.terms) chips.push({ icon: "bi-file-text", label: `Terms accepted: ${ctx.terms}` });
  if (ctx.next) chips.push({ icon: "bi-arrow-right-circle", label: `After sign-up → ${ctx.next}` });
  return chips;
}

export const INTENT_FROM_URL: Record<string, DashboardIntent> = {
  recruiter: "recruiter",
  staff: "staff",
  jobs: "worker",
  contract: "worker",
  service: "worker",
  contact: "worker",
};

export function intentFromCtx(ctx: SignupContext): DashboardIntent | undefined {
  return ctx.intent ? INTENT_FROM_URL[ctx.intent] : undefined;
}
