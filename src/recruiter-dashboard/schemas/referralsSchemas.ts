// src/schemas/referralsSchemas.ts — Zod validation schemas for R-5 Referrals (/recruiter/referrals)
import { z } from "zod";
import { normalizeKenyanPhone } from "../data/format";

const kenyanPhoneSchema = z
  .string()
  .trim()
  .min(1, "Kenyan phone number is required")
  .refine((val) => /^\+254[17]\d{8}$/.test(normalizeKenyanPhone(val)), {
    message: "Enter a valid Kenyan phone (+2547XXXXXXXX, 07XXXXXXXX, or 011XXXXXXX)",
  });

export const referStep1Schema = z.object({
  referredName: z
    .string()
    .trim()
    .min(4, "Enter the recruiter's full legal name")
    .refine((v) => v.split(/\s+/).length >= 2, "Include at least first and last name"),
  phone: kenyanPhoneSchema,
  county: z.string().min(1, "Select their primary county"),
  targetRegion: z.string().min(1, "Select a target placement region"),
});

export const referStep2Schema = z.object({
  channel: z.enum(["whatsapp", "sms", "both", "share-link"]),
  language: z.enum(["en", "sw"]),
  note: z.string().trim().max(260, "Keep personal note under 260 characters").optional(),
});

export const referStep3Schema = z.object({
  consentNotSelf: z.boolean().refine((v) => v === true, {
    message: "Confirm this is a genuine person (not a self-referral or duplicate SIM)",
  }),
  consentTerms: z.boolean().refine((v) => v === true, {
    message: "Confirm you explained WORKMO's zero-bribe recruiter terms",
  }),
});

export const referralAuditReasonSchema = z.object({
  reason: z.string().trim().min(8, "Provide a clear audit reason (at least 8 characters)"),
});

export const shareInviteSchema = z.object({
  channel: z.enum(["whatsapp", "sms"]),
  recipientPhone: kenyanPhoneSchema,
  message: z.string().trim().min(12, "Invite message must be at least 12 characters"),
});

export type ReferralErrorMap = Record<string, string>;

export function refZodToMap(error: z.ZodError): ReferralErrorMap {
  const map: ReferralErrorMap = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    if (!map[key]) map[key] = issue.message;
  }
  return map;
}
