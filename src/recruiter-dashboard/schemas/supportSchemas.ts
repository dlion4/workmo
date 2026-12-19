// src/schemas/supportSchemas.ts — Zod validation schemas for R-8 Support (/recruiter/support)
import { z } from "zod";
import { normalizeKenyanPhone } from "../data/format";

export const createTicketSchema = z.object({
  topic: z.enum([
    "recruits-status",
    "earnings-payouts",
    "referrals",
    "payment-change",
    "materials",
    "account-safety",
  ]),
  priority: z.enum(["normal", "high", "urgent"]),
  subject: z
    .string()
    .trim()
    .min(5, "Enter a clear subject (at least 5 characters)")
    .max(96, "Keep subject under 96 characters"),
  description: z
    .string()
    .trim()
    .min(15, "Describe what happened clearly (at least 15 characters)")
    .max(1200, "Keep description under 1,200 characters"),
  linkedRef: z.string().trim().max(40).optional(),
  attachmentName: z.string().optional(),
});

export const ticketReplySchema = z.object({
  body: z
    .string()
    .trim()
    .min(3, "Write a reply (at least 3 characters)")
    .max(800, "Keep reply under 800 characters"),
});

export const escalateSupportSchema = z.object({
  tier: z.enum(["tier-1", "tier-2", "tier-3", "sos"]),
  reason: z.string().trim().min(10, "Provide a clear escalation reason (at least 10 characters)"),
});

export const callbackRequestSchema = z.object({
  phone: z
    .string()
    .trim()
    .refine((v) => /^\+254[17]\d{8}$/.test(normalizeKenyanPhone(v)), {
      message: "Enter a valid Kenyan phone (+2547XXXXXXXX or 07XXXXXXXX)",
    }),
  slot: z.string().min(1, "Choose a preferred EAT callback window"),
  reason: z.string().trim().min(8, "Add a short topic so the agent prepares (at least 8 characters)"),
});

export const supportChangeRequestSchema = z.object({
  field: z.enum(["mpesaPhone", "bankAccount", "payoutForm", "walletPin"]),
  requestedValue: z.string().trim().min(4, "Enter the proposed new value"),
  reason: z.string().trim().min(12, "Provide a clear audit reason (at least 12 characters)"),
});

export type SupportErrorMap = Record<string, string>;

export function supportZodToMap(error: z.ZodError): SupportErrorMap {
  const map: SupportErrorMap = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    if (!map[key]) map[key] = issue.message;
  }
  return map;
}
