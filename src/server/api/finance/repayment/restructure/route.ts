import { requestRestructure } from "@/job-dashboard/services/repayment";
import { z } from "zod";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const parsed = z
      .object({
        loanRef: z.string().min(4),
        newTermMonths: z.number().int().min(1).max(36),
        reason: z.string().min(20, "Give a reason of at least 20 characters."),
        twoFactorCode: z.string().regex(/^\d{6}$/, "Enter the 6-digit 2FA code."),
      })
      .safeParse(await request.json());
    if (!parsed.success) return Response.json({ ok: false, error: parsed.error.issues[0]?.message ?? "Check the request." }, { status: 400 });
    const result = await requestRestructure(parsed.data);
    return Response.json({ ok: true, ...result, simulated: true });
  } catch {
    return Response.json({ ok: false, error: "Could not submit this restructure." }, { status: 500 });
  }
}
