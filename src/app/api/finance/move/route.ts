import { postMoneyMove } from "@/job-dashboard/services/finance";
import { z } from "zod";

export const dynamic = "force-dynamic";

const schema = z.object({
  kind: z.enum(["transfer", "deposit", "withdrawal", "repay", "advance"]),
  amountKes: z.number().int().min(100, "Minimum amount is KES 100.").max(5000000, "Above the per-transaction cap."),
  source: z.string().min(2, "Choose a source account."),
  destination: z.string().min(2, "Choose a destination."),
  note: z.string().max(160).optional(),
  pinConfirmed: z.boolean().optional(),
});

export async function POST(request: Request) {
  try {
    const parsed = schema.safeParse(await request.json());
    if (!parsed.success) {
      return Response.json({ ok: false, error: parsed.error.issues[0]?.message ?? "Check the transfer details." }, { status: 400 });
    }
    if (parsed.data.kind === "withdrawal" && parsed.data.amountKes > 150000) {
      return Response.json({ ok: false, error: "Daily withdrawal cap is KES 150,000." }, { status: 400 });
    }
    const result = await postMoneyMove(parsed.data);
    return Response.json({ ok: true, ...result, simulated: true, rail: "SIMULATED · no real funds moved" });
  } catch {
    return Response.json({ ok: false, error: "Could not process this request." }, { status: 500 });
  }
}
