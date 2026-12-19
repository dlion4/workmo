// src/schemas/commandCenterSchemas.ts — Zod validation for R-2 Command Center wizards & quick actions
import { z } from "zod";
import { normalizeKenyanPhone } from "../data/format";

const kenyanPhoneSchema = z
  .string()
  .min(1, "Phone number is required")
  .refine((val) => /^\+254[17]\d{8}$/.test(normalizeKenyanPhone(val)), {
    message: "Enter a valid Kenyan phone (+2547XXXXXXXX or 07XXXXXXXX)",
  });

/** Step 1 of the ADD-RECRUIT wizard (3 steps) */
export const addRecruitIdentitySchema = z.object({
  name: z
    .string()
    .trim()
    .min(4, "Enter the recruit's full name")
    .refine((v) => v.split(/\s+/).length >= 2, "Include first and last name"),
  phone: kenyanPhoneSchema,
  county: z.string().min(1, "Select the recruit's county"),
});

/** Step 2 — target role & region */
export const addRecruitTargetSchema = z.object({
  targetRegion: z.string().min(1, "Select a target placement region"),
  targetRole: z.string().trim().min(3, "Describe the role the recruit is targeting"),
  notes: z.string().trim().max(280, "Keep notes under 280 characters"),
});

/** Step 3 — consent & follow-up scheduling */
export const addRecruitConfirmSchema = z.object({
  consentGiven: z.boolean().refine((v) => v === true, {
    message: "Confirm you have the recruit's consent to register their details (DPA 2019)",
  }),
  followUpChannel: z.enum(["whatsapp", "sms", "call"]),
});

/** Refer-someone wizard (2 steps) */
export const referSomeoneSchema = z.object({
  name: z.string().trim().min(3, "Enter the referred recruiter's name"),
  phone: kenyanPhoneSchema,
  county: z.string().min(1, "Select their county"),
  channel: z.enum(["whatsapp", "sms", "share-link"]),
});

/** Follow-up nudge confirm (requires reason) */
export const nudgeSchema = z.object({
  reason: z.string().trim().min(6, "Add a short follow-up reason (at least 6 characters)"),
  channel: z.enum(["whatsapp", "sms", "call"]),
});

/** Withdraw quick action — Wallet PIN + 2FA OTP */
export const withdrawSchema = z
  .object({
    pin: z.string().regex(/^\d{4}$/, "Enter your 4-digit wallet PIN"),
    otp: z.string().regex(/^\d{6}$/, "Enter the 6-digit OTP sent to your phone"),
    amountKes: z.number().min(500, "Minimum withdrawal is KES 500"),
  })
  .refine((v) => v.pin !== v.otp, { message: "PIN and OTP must not be identical", path: ["otp"] });

export type StepErrorMap = Record<string, string>;

export function zodErrorsToMap(error: z.ZodError): StepErrorMap {
  const map: StepErrorMap = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    if (!map[key]) map[key] = issue.message;
  }
  return map;
}
