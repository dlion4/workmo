// src/schemas/recruitsSchemas.ts — Zod validation schemas for R-3 Recruits (/recruiter/recruits)
import { z } from "zod";
import { normalizeKenyanPhone } from "../data/format";

const kenyanPhoneSchema = z
  .string()
  .trim()
  .min(1, "Kenyan phone number is required")
  .refine((val) => /^\+254[17]\d{8}$/.test(normalizeKenyanPhone(val)), {
    message: "Enter a valid Kenyan phone (+2547XXXXXXXX, 07XXXXXXXX, or 011XXXXXXX)",
  });

export const addStep1Schema = z.object({
  name: z
    .string()
    .trim()
    .min(4, "Enter the recruit's full name")
    .refine((v) => v.split(/\s+/).length >= 2, "Include at least first and last name"),
  phone: kenyanPhoneSchema,
  email: z
    .string()
    .trim()
    .optional()
    .refine((v) => !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), "Enter a valid email address"),
  county: z.string().min(1, "Select the recruit's county"),
  town: z.string().trim().max(60, "Keep town/ward under 60 characters").optional(),
});

export const addStep2Schema = z.object({
  sector: z.string().min(1, "Choose a sector of interest"),
  targetRegion: z.string().min(1, "Choose a target placement region"),
  targetRole: z.string().trim().min(3, "Specify the role they are interested in"),
  contractInterest: z.string().min(1, "Select a contract preference"),
});

export const addStep3Schema = z.object({
  consentDpa: z.boolean().refine((v) => v === true, {
    message: "Confirm the recruit gave consent (Kenya DPA 2019)",
  }),
  consentZeroFee: z.boolean().refine((v) => v === true, {
    message: "Confirm no cash fee or passport deposit was collected",
  }),
  inviteChannel: z.enum(["whatsapp", "sms", "both"]),
  inviteLanguage: z.enum(["en", "sw"]),
  notes: z.string().trim().max(320, "Keep notes under 320 characters"),
  scheduleFollowUp: z.boolean(),
  followUpDate: z.string().optional(),
});

export const editRecruitSchema = z.object({
  name: z
    .string()
    .trim()
    .min(4, "Full name must be at least 4 characters")
    .refine((v) => v.split(/\s+/).length >= 2, "Include first and last name"),
  phone: kenyanPhoneSchema,
  email: z
    .string()
    .trim()
    .optional()
    .refine((v) => !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), "Enter a valid email address"),
  county: z.string().min(1, "Select a county"),
  town: z.string().trim().max(60).optional(),
  sector: z.string().min(1, "Select a sector"),
  targetRegion: z.string().min(1, "Select a target region"),
  targetRole: z.string().trim().min(3, "Enter a target role"),
  contractInterest: z.string().min(1, "Select a contract interest"),
  notes: z.string().trim().max(360, "Keep notes under 360 characters"),
});

export const scheduleFollowUpSchema = z.object({
  leadId: z.string().min(1, "Select a recruit"),
  channel: z.enum(["whatsapp", "sms", "call"]),
  dueAt: z.string().min(1, "Choose a date and time (EAT)"),
  note: z.string().trim().min(6, "Add a short reminder note (at least 6 characters)"),
});

export const rescheduleFollowUpSchema = z.object({
  dueAt: z.string().min(1, "Choose a new date and time (EAT)"),
  reason: z.string().trim().min(6, "Provide a short reason (at least 6 characters)"),
});

export const bulkNudgeSchema = z.object({
  channel: z.enum(["whatsapp", "sms", "call"]),
  message: z.string().trim().min(10, "Message must be at least 10 characters"),
  reason: z.string().trim().min(6, "Provide an audit reason (at least 6 characters)"),
});

export const commMessageSchema = z.object({
  channel: z.enum(["whatsapp", "sms", "call", "inapp"]),
  body: z.string().trim().min(4, "Write a short message before sending"),
});

export type RecruitsErrorMap = Record<string, string>;

export function toErrorMap(error: z.ZodError): RecruitsErrorMap {
  const map: RecruitsErrorMap = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    if (!map[key]) map[key] = issue.message;
  }
  return map;
}
