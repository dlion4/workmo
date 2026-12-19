// src/schemas/onboardSchemas.ts — Strict Zod validation per step (R-1 Onboarding)
import { z } from "zod";
import { normalizeKenyanPhone } from "../data/format";

const kenyanPhoneSchema = z
  .string()
  .min(1, "Phone number is required")
  .refine((val) => {
    const norm = normalizeKenyanPhone(val);
    return /^\+254[17]\d{8}$/.test(norm);
  }, "Enter a valid Kenyan phone (+2547XXXXXXXX or 07XXXXXXXX / 01XXXXXXXX)");

export const step1IdentitySchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(4, "Enter your full legal name as printed on your National ID")
    .refine((v) => v.split(/\s+/).length >= 2, "Include at least first and last name"),
  nationalId: z
    .string()
    .trim()
    .regex(/^\d{7,8}$/, "Kenyan National ID must be 7 or 8 digits"),
  dateOfBirth: z
    .string()
    .min(1, "Date of birth is required")
    .refine((v) => {
      const dob = new Date(v);
      if (Number.isNaN(dob.getTime())) return false;
      const age = (Date.now() - dob.getTime()) / (365.25 * 24 * 3600 * 1000);
      return age >= 18 && age <= 75;
    }, "Recruiters must be between 18 and 75 years old"),
  gender: z.enum(["female", "male", "other"], {
    message: "Please select a gender option",
  }),
  nextOfKinName: z.string().trim().min(3, "Next of kin full name is required"),
  nextOfKinRelation: z.string().trim().min(2, "Specify relationship (e.g. Spouse, Parent, Sibling)"),
  nextOfKinPhone: kenyanPhoneSchema,
});

export const step2ContactSchema = z
  .object({
    phone: kenyanPhoneSchema,
    email: z.string().trim().email("Enter a valid email address"),
    whatsappSameAsPhone: z.boolean(),
    whatsappPhone: z.string().optional(),
    homeCounty: z.string().min(1, "Select your home county"),
    operatingCounties: z.array(z.string()).min(1, "Pick at least 1 operating county"),
    targetRegions: z.array(z.string()).min(1, "Select at least 1 target placement region"),
  })
  .superRefine((data, ctx) => {
    if (!data.whatsappSameAsPhone) {
      const norm = normalizeKenyanPhone(data.whatsappPhone || "");
      if (!/^\+254[17]\d{8}$/.test(norm)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["whatsappPhone"],
          message: "Enter a valid WhatsApp +254 number",
        });
      }
    }
  });

export const step3CommissionSchema = z.object({
  commissionModel: z.enum(["per-head", "recurring"]),
  modelAcknowledged: z.boolean().refine((v) => v === true, {
    message: "Confirm you understand how commissions vest under your chosen model",
  }),
});

export const step4PaymentSchema = z.object({
  mpesaPhone: kenyanPhoneSchema,
  bankId: z.string().min(1, "Select your payout bank (secondary rail)"),
  bankAccountNumber: z
    .string()
    .trim()
    .regex(/^\d{8,16}$/, "Bank account number must be 8 to 16 digits"),
  bankAccountName: z
    .string()
    .trim()
    .min(4, "Account holder name must match your ID"),
  payoutForm: z.enum(["instant", "monthly"]),
  walletPinSet: z.boolean().refine((v) => v === true, {
    message: "Set your 4-digit Wallet PIN before continuing",
  }),
});

export const step5KitSchema = z.object({
  referralCode: z
    .string()
    .trim()
    .regex(/^WM-REF-[A-Z0-9-]+$/, "Referral code must start with WM-REF-"),
  reviewedKitIds: z.array(z.string()).min(1, "Preview at least 1 recruitment kit asset"),
});

export const step6ComplianceSchema = z.object({
  consentCodeOfConduct: z.boolean().refine((v) => v === true, { message: "Required" }),
  consentAmlAwareness: z.boolean().refine((v) => v === true, { message: "Required" }),
  consentDataHandling: z.boolean().refine((v) => v === true, { message: "Required" }),
  consentCommissionPolicy: z.boolean().refine((v) => v === true, { message: "Required" }),
  signatureDataUrl: z.string().min(10, "Draw your electronic signature above"),
});

export const step7ReviewSchema = z.object({
  lockAcknowledged: z.boolean().refine((v) => v === true, {
    message: "Confirm that payment details will be locked after submission",
  }),
});

export const changeRequestSchema = z.object({
  field: z.enum(["mpesaPhone", "bankAccount", "payoutForm", "walletPin"]),
  requestedValue: z.string().trim().min(4, "Enter the proposed new value"),
  reason: z.string().trim().min(12, "Provide a clear reason (at least 12 characters) for Admin review"),
});

export type StepErrorMap = Record<string, string>;

export function zodErrorsToMap(error: z.ZodError): StepErrorMap {
  const map: StepErrorMap = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    if (!map[key]) {
      map[key] = issue.message;
    }
  }
  return map;
}
