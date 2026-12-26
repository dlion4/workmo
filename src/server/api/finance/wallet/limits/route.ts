import { requestLimitChange } from "@/job-dashboard/services/wallet";
import { z } from "zod";

export const dynamic = "force-dynamic";

const schema = z.object({
  dailyTransferCapKes: z.number().int().min(50000).max(500000),
  maxBalanceKes: z.number().int().min(250000).max(2000000),
  reason: z.string().min(10, "Give a short reason (min 10 characters).").max(180),
  twoFactorCode: z.string().regex(/^\d{6}$/, "Enter the 6-digit 2FA code."),
});

export async function POST(request: Request) {
  try {
    const parsed = schema.safeParse(await request.json());
    if (!parsed.success) return Response.json({ ok: false, error: parsed.error.issues[0]?.message ?? "Check limit values." }, { status: 400 });
    const result = await requestLimitChange(parsed.data);
    return Response.json({ ok: true, ...result, simulated: true });
  } catch {
    return Response.json({ ok: false, error: "Could not submit limit request." }, { status: 500 });
  }
}
