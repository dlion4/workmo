import { applyEarlyRepayment } from "@/job-dashboard/services/repayment";
import { z } from "zod";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const parsed = z
      .object({
        loanRef: z.string().min(4),
        amountKes: z.number().int().min(500, "Minimum early repayment is KES 500."),
        channel: z.string().min(3, "Choose a payment channel."),
        pinConfirmed: z.boolean().optional(),
      })
      .safeParse(await request.json());
    if (!parsed.success) return Response.json({ ok: false, error: parsed.error.issues[0]?.message ?? "Check the amount." }, { status: 400 });
    if (!parsed.data.pinConfirmed) return Response.json({ ok: false, error: "Confirm with your wallet PIN." }, { status: 400 });
    const result = await applyEarlyRepayment(parsed.data);
    return Response.json({ ok: true, ...result, simulated: true });
  } catch {
    return Response.json({ ok: false, error: "Could not apply this repayment." }, { status: 500 });
  }
}
