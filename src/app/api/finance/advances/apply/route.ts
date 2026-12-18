import { applyForAdvance } from "@/job-dashboard/services/advances";
import type { AdvanceChannel, AdvanceProductKey } from "@/job-dashboard/data/advances";
import { z } from "zod";

export const dynamic = "force-dynamic";

const channels = [
  "Virtual Account ••4190",
  "M-Pesa ••••78",
  "Equity Bank ••••4412",
  "KCB Bank ••••9071",
  "Workmo Wallet",
] as const;

const applySchema = z.object({
  productKey: z.enum(["salary", "quick-1m", "short-3m", "emergency"]),
  amountKes: z.number().int().min(2000, "Minimum advance is KES 2,000.").max(200000, "Maximum product cap is KES 200,000."),
  termMonths: z.number().int().min(1).max(3),
  purpose: z.string().min(5, "Select or enter a purpose (min 5 characters).").max(140),
  channel: z.enum(channels),
  autoDeduct: z.boolean().default(true),
  pinConfirmed: z.boolean().refine((v) => v, "Confirm with your 4-digit wallet PIN."),
  twoFactorCode: z.string().regex(/^\d{6}$/, "Enter the 6-digit 2FA / OTP code."),
});

export async function POST(request: Request) {
  try {
    const parsed = applySchema.safeParse(await request.json());
    if (!parsed.success) {
      return Response.json({ ok: false, error: parsed.error.issues[0]?.message ?? "Check application details." }, { status: 400 });
    }
    const result = await applyForAdvance({
      productKey: parsed.data.productKey as AdvanceProductKey,
      amountKes: parsed.data.amountKes,
      termMonths: parsed.data.termMonths,
      purpose: parsed.data.purpose,
      channel: parsed.data.channel as AdvanceChannel,
      autoDeduct: parsed.data.autoDeduct,
    });
    return Response.json({ ok: true, ...result, simulated: true });
  } catch (error) {
    return Response.json(
      { ok: false, error: error instanceof Error ? error.message : "Could not submit advance application." },
      { status: 400 },
    );
  }
}
