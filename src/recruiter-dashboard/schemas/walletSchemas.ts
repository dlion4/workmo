// src/schemas/walletSchemas.ts — Zod validation for R-4 Payment Wallet (/recruiter/wallet)
import { z } from "zod";

export function makeWithdrawAmountSchema(availableKes: number, dailyRemainingKes: number, rail: "mpesa" | "bank") {
  const minKes = rail === "bank" ? 1000 : 500;
  const ceiling = Math.max(0, Math.min(availableKes, dailyRemainingKes));
  return z.object({
    amountKes: z
      .number({ message: "Enter a valid KES amount" })
      .int("Enter a whole KES amount (no cents)")
      .min(minKes, `Minimum ${rail === "bank" ? "Bank EFT" : "M-Pesa B2C"} withdrawal is KES ${minKes.toLocaleString("en-KE")}`)
      .max(ceiling, `Exceeds available / remaining daily limit (KES ${ceiling.toLocaleString("en-KE")})`),
    rail: z.enum(["mpesa", "bank"]),
    note: z.string().trim().max(120, "Keep note under 120 characters").optional(),
  });
}

export const walletPinStepSchema = z.object({
  pin: z.string().regex(/^\d{4}$/, "Enter your 4-digit Wallet PIN"),
});

export const walletOtpStepSchema = z.object({
  otp: z.string().regex(/^\d{6}$/, "Enter the 6-digit 2FA OTP code"),
});

export const walletChangeRequestSchema = z.object({
  field: z.enum(["mpesaPhone", "bankAccount", "payoutForm", "walletPin"]),
  requestedValue: z.string().trim().min(4, "Enter the proposed new value"),
  reason: z.string().trim().min(12, "Provide a clear reason (at least 12 characters) for Admin review"),
});

export const disputePayoutSchema = z.object({
  category: z.enum(["not-received", "wrong-amount", "wrong-destination", "duplicate", "other"]),
  reason: z.string().trim().min(12, "Describe the issue clearly (at least 12 characters)"),
});

export const taxExportSchema = z.object({
  periodCode: z.string().min(1, "Select a period"),
  format: z.enum(["CSV", "PDF", "ITAX-STUB"]),
  includeLedger: z.boolean(),
  maskKraPin: z.boolean(),
  reason: z.string().trim().min(6, "Provide a short audit reason (at least 6 characters)"),
});

export type WalletErrorMap = Record<string, string>;

export function walletZodToMap(error: z.ZodError): WalletErrorMap {
  const map: WalletErrorMap = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    if (!map[key]) map[key] = issue.message;
  }
  return map;
}
