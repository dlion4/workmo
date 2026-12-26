import { lockRepaymentModel } from "@/job-dashboard/services/repayment";
import { z } from "zod";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const parsed = z
      .object({
        loanRef: z.string().min(4),
        model: z.enum(["fixed", "payg", "lump"]),
        termMonths: z.number().int().min(1).max(36),
        instalmentKes: z.number().int().min(100),
        twoFactorCode: z.string().regex(/^\d{6}$/, "Enter the 6-digit 2FA code."),
      })
      .safeParse(await request.json());
    if (!parsed.success) return Response.json({ ok: false, error: parsed.error.issues[0]?.message ?? "Check the plan details." }, { status: 400 });
    const result = await lockRepaymentModel(parsed.data);
    return Response.json({ ok: true, ...result, simulated: true });
  } catch {
    return Response.json({ ok: false, error: "Could not lock this repayment model." }, { status: 500 });
  }
}
