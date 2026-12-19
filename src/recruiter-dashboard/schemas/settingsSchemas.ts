// src/schemas/settingsSchemas.ts — Zod validation schemas for R-9 Account & Settings
import { z } from "zod";
import { normalizeKenyanPhone } from "../data/format";

const kenyanPhoneSchema = z
  .string()
  .trim()
  .refine((val) => /^\+254[17]\d{8}$/.test(normalizeKenyanPhone(val)), {
    message: "Enter a valid Kenyan phone (+2547XXXXXXXX or 07XXXXXXXX)",
  });

export const profileSettingsSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(4, "Enter your full legal name as shown on your National ID")
    .refine((v) => v.split(/\s+/).length >= 2, "Include first and last name"),
  preferredName: z.string().trim().min(2, "Preferred name must be at least 2 characters").max(40),
  email: z.string().trim().email("Enter a valid email address"),
  whatsappPhone: kenyanPhoneSchema,
  homeCounty: z.string().min(1, "Select your home county"),
  operatingCounties: z.array(z.string()).min(1, "Select at least 1 operating county"),
  targetRegions: z.array(z.string()).min(1, "Select at least 1 target region"),
  bio: z.string().trim().max(320, "Keep bio under 320 characters"),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(4, "Enter your current password"),
    newPassword: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .refine((v) => /[A-Z]/.test(v) && /\d/.test(v), "Include at least 1 uppercase letter and 1 number"),
    confirmPassword: z.string().min(1, "Confirm your new password"),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match",
  })
  .refine((d) => d.newPassword !== d.currentPassword, {
    path: ["newPassword"],
    message: "New password must differ from your current password",
  });

export const settingsPaymentChangeSchema = z.object({
  field: z.enum(["mpesaPhone", "bankAccount", "payoutForm", "walletPin"]),
  requestedValue: z.string().trim().min(4, "Enter the proposed new value"),
  reason: z.string().trim().min(12, "Provide a clear reason (at least 12 characters) for Admin review"),
});

export const modelChangeSchema = z.object({
  toModel: z.enum(["per-head", "recurring"]),
  reason: z.string().trim().min(15, "Explain why you want to switch models (at least 15 characters)"),
  acknowledged: z.boolean().refine((v) => v === true, {
    message: "Confirm the new model takes effect from the next monthly cycle",
  }),
});

export const dataExportSchema = z.object({
  format: z.enum(["JSON", "CSV", "ZIP-SIM"]),
  maskPhones: z.boolean(),
  reason: z.string().trim().min(6, "Provide a short audit reason (at least 6 characters)"),
});

export const deleteAccountStep2Schema = z.object({
  reason: z.string().trim().min(12, "Please tell us why you are closing your account (at least 12 characters)"),
});

export const deleteAccountStep4Schema = z.object({
  confirmPhrase: z.string().refine((v) => v.trim().toUpperCase() === "DELETE MY ACCOUNT", {
    message: 'Type "DELETE MY ACCOUNT" exactly to confirm',
  }),
  ackLoss: z.boolean().refine((v) => v === true, {
    message: "Confirm you understand the 14-day grace period and statutory audit retention",
  }),
});

export type SettingsErrorMap = Record<string, string>;

export function settingsZodToMap(error: z.ZodError): SettingsErrorMap {
  const map: SettingsErrorMap = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    if (!map[key]) map[key] = issue.message;
  }
  return map;
}
