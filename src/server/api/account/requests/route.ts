import { cancelAccountChange, submitAccountChange } from "@/job-dashboard/services/account";
import { z } from "zod";

export const dynamic = "force-dynamic";

const requestSchema = z.object({
  type: z.enum(["mobile", "bank", "wallet-pin", "freeze", "close"]),
  newValue: z.string().optional(),
  institution: z.string().optional(),
  reason: z.string().min(20, "Reason must be at least 20 characters."),
  otp: z.string().regex(/^\d{6}$/, "Enter the 6-digit OTP."),
  confirmation: z.string().optional(),
  pinConfirmed: z.boolean().optional(),
  cosignAccepted: z.boolean().optional(),
});

export async function POST(request: Request) {
  try {
    const parsed = requestSchema.safeParse(await request.json());
    if (!parsed.success) {
      return Response.json({ ok: false, error: parsed.error.issues[0]?.message ?? "Check the request details." }, { status: 400 });
    }
    const body = parsed.data;
    if (body.type === "mobile" && !/^\+?254\s?7\d{2}[\s-]?\d{3}[\s-]?\d{3}$/.test(body.newValue ?? "")) {
      return Response.json({ ok: false, error: "Enter a valid Kenyan +254 7xx phone number." }, { status: 400 });
    }
    if (body.type === "bank" && (!body.institution || (body.newValue ?? "").replace(/\D/g, "").length < 8)) {
      return Response.json({ ok: false, error: "Choose a bank and enter at least 8 account digits." }, { status: 400 });
    }
    if (body.type === "wallet-pin" && (!body.pinConfirmed || !body.cosignAccepted)) {
      return Response.json({ ok: false, error: "Confirm the new PIN and the 4-eyes co-sign requirement." }, { status: 400 });
    }
    if (body.type === "close" && body.confirmation?.trim().toUpperCase() !== "CLOSE MY ACCOUNT") {
      return Response.json({ ok: false, error: "Type CLOSE MY ACCOUNT to confirm." }, { status: 400 });
    }

    const result = await submitAccountChange({
      type: body.type,
      newValue: body.type === "wallet-pin" ? undefined : body.newValue,
      institution: body.institution,
      reason: body.reason,
      otp: body.otp,
      confirmation: body.confirmation,
    });
    return Response.json({ ok: true, ...result, routeStillActive: true, simulated: true });
  } catch {
    return Response.json({ ok: false, error: "Could not submit this admin request." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const parsed = z.object({ ref: z.string().min(8) }).safeParse(await request.json());
    if (!parsed.success) return Response.json({ ok: false, error: "Request reference is required." }, { status: 400 });
    const result = await cancelAccountChange(parsed.data.ref);
    return Response.json({ ok: true, ...result });
  } catch (error) {
    return Response.json({ ok: false, error: error instanceof Error ? error.message : "Could not cancel this request." }, { status: 400 });
  }
}
