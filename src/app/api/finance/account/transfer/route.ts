import { postVirtualTransfer } from "@/job-dashboard/services/virtual-account";
import { z } from "zod";

export const dynamic = "force-dynamic";

const schema = z.object({
  destinationType: z.enum(["mpesa", "bank", "wallet", "linked"]),
  destinationLabel: z.string().min(3, "Choose a destination."),
  amountKes: z.number().int().min(100, "Minimum transfer is KES 100.").max(150000, "Daily transfer cap is KES 150,000."),
  reason: z.string().min(5, "Add a short reason (min 5 characters).").max(140),
  pinConfirmed: z.boolean().refine((v) => v, "Confirm with your 4-digit wallet PIN."),
  twoFactorCode: z.string().regex(/^\d{6}$/, "Enter the 6-digit 2FA code."),
  currentBalanceKes: z.number().int().min(0),
});

export async function POST(request: Request) {
  try {
    const parsed = schema.safeParse(await request.json());
    if (!parsed.success) return Response.json({ ok: false, error: parsed.error.issues[0]?.message ?? "Check transfer details." }, { status: 400 });
    if (parsed.data.amountKes > parsed.data.currentBalanceKes) {
      return Response.json({ ok: false, error: "Insufficient virtual account balance for this transfer." }, { status: 400 });
    }
    const result = await postVirtualTransfer({
      destinationType: parsed.data.destinationType,
      destinationLabel: parsed.data.destinationLabel,
      amountKes: parsed.data.amountKes,
      reason: parsed.data.reason,
      currentBalanceKes: parsed.data.currentBalanceKes,
    });
    return Response.json({ ok: true, ...result, simulated: true });
  } catch {
    return Response.json({ ok: false, error: "Could not complete this transfer." }, { status: 500 });
  }
}
