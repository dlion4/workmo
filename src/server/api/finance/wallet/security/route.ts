import { updateWalletSecurity } from "@/job-dashboard/services/wallet";
import { z } from "zod";

export const dynamic = "force-dynamic";

const schema = z.object({
  action: z.enum(["whitelist", "pin-change", "two-factor"]),
  whitelistOnly: z.boolean().optional(),
  reason: z.string().max(160).optional(),
  twoFactorCode: z.string().optional(),
  pinConfirmed: z.boolean().optional(),
});

export async function POST(request: Request) {
  try {
    const parsed = schema.safeParse(await request.json());
    if (!parsed.success) return Response.json({ ok: false, error: "Invalid security request." }, { status: 400 });
    const data = parsed.data;
    if (data.action === "pin-change" && (!data.pinConfirmed || !/^\d{6}$/.test(data.twoFactorCode ?? ""))) {
      return Response.json({ ok: false, error: "Confirm new PIN in browser and enter 6-digit 2FA." }, { status: 400 });
    }
    if (data.action === "two-factor" && !/^\d{6}$/.test(data.twoFactorCode ?? "")) {
      return Response.json({ ok: false, error: "Enter the 6-digit authenticator code." }, { status: 400 });
    }
    const result = await updateWalletSecurity({ action: data.action, whitelistOnly: data.whitelistOnly, reason: data.reason });
    return Response.json({ ok: true, ...result, simulated: true });
  } catch {
    return Response.json({ ok: false, error: "Could not update wallet security." }, { status: 500 });
  }
}
