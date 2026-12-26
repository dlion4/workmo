import { repayAdvance } from "@/job-dashboard/services/advances";
import type { AdvanceChannel } from "@/job-dashboard/data/advances";
import { z } from "zod";

export const dynamic = "force-dynamic";

const channels = [
  "Virtual Account ••4190",
  "M-Pesa ••••78",
  "Equity Bank ••••4412",
  "KCB Bank ••••9071",
  "Workmo Wallet",
] as const;

const repaySchema = z.object({
  id: z.string().min(3, "Advance id is required."),
  amountKes: z.number().int().min(100, "Minimum repayment is KES 100.").max(500000),
  channel: z.enum(channels),
  pinConfirmed: z.boolean().refine((v) => v, "Confirm with your 4-digit wallet PIN."),
});

export async function POST(request: Request) {
  try {
    const parsed = repaySchema.safeParse(await request.json());
    if (!parsed.success) {
      return Response.json({ ok: false, error: parsed.error.issues[0]?.message ?? "Check repayment details." }, { status: 400 });
    }
    const result = await repayAdvance({
      id: parsed.data.id,
      amountKes: parsed.data.amountKes,
      channel: parsed.data.channel as AdvanceChannel,
    });
    return Response.json({ ok: true, ...result, simulated: true });
  } catch (error) {
    return Response.json(
      { ok: false, error: error instanceof Error ? error.message : "Could not record repayment." },
      { status: 400 },
    );
  }
}
