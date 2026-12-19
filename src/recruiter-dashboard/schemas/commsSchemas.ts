// src/schemas/commsSchemas.ts — Zod validation for R-7 Communications
import { z } from "zod";

export const composeStep1Schema = z.object({
  recipientKind: z.enum(["recruit", "support", "finance", "broadcast"]),
  recipientId: z.string().min(1, "Choose who you are writing to"),
});

export const composeStep2Schema = z.object({
  subject: z.string().trim().min(3, "Add a short subject (at least 3 characters)").max(90, "Keep the subject under 90 characters"),
  body: z.string().trim().min(4, "Write a message (at least 4 characters)").max(1000, "Keep the message under 1,000 characters"),
});

export const composeStep3Schema = z.object({
  channel: z.enum(["whatsapp", "sms", "inapp"]),
  consentCost: z.boolean().refine((v) => v === true, {
    message: "Confirm you understand SMS/WhatsApp sends are SIMULATED in Phase 1",
  }),
});

export const replySchema = z.object({
  body: z.string().trim().min(2, "Type a reply before sending").max(1000, "Keep the reply under 1,000 characters"),
});

export const templateSchema = z.object({
  title: z.string().trim().min(3, "Give the template a title (at least 3 characters)").max(70, "Keep the title under 70 characters"),
  kind: z.enum(["pitch", "follow-up", "invite"]),
  language: z.enum(["en", "sw"]),
  channel: z.enum(["whatsapp", "sms"]),
  body: z
    .string()
    .trim()
    .min(15, "Template body must be at least 15 characters")
    .max(600, "Keep the body under 600 characters"),
});

export const escalateSchema = z.object({
  desk: z.enum(["support", "finance", "compliance"]),
  reason: z.string().trim().min(10, "Explain what you need escalated (at least 10 characters)"),
});

export const prefsSchema = z
  .object({
    quietStart: z.string().regex(/^\d{2}:\d{2}$/, "Enter a start time (HH:mm)"),
    quietEnd: z.string().regex(/^\d{2}:\d{2}$/, "Enter an end time (HH:mm)"),
    quietHoursEnabled: z.boolean(),
    smsDailyCap: z.number().int().min(1, "SMS cap must be at least 1").max(200, "SMS cap cannot exceed 200 per day"),
  })
  .superRefine((v, ctx) => {
    if (v.quietHoursEnabled && v.quietStart === v.quietEnd) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["quietEnd"], message: "Quiet hours start and end must differ" });
    }
  });

export type CommsErrorMap = Record<string, string>;

export function commsZodToMap(error: z.ZodError): CommsErrorMap {
  const map: CommsErrorMap = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    if (!map[key]) map[key] = issue.message;
  }
  return map;
}
