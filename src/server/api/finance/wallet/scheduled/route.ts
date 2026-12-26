import { createScheduledTransfer, toggleScheduledTransfer } from "@/job-dashboard/services/wallet";
import { z } from "zod";

export const dynamic = "force-dynamic";

const createSchema = z.object({
  title: z.string().min(3, "Title must be at least 3 characters.").max(60),
  kind: z.enum(["savings-goal", "savings-vault", "virtual-account", "p2p", "linked-bank"]),
  destination: z.string().min(3),
  amountKes: z.number().int().min(200, "Minimum scheduled amount is KES 200.").max(200000),
  cadence: z.enum(["Monthly · 1st", "Monthly · 28th", "Bi-weekly · Fri", "Weekly · Mon"]),
  nextRun: z.string().min(3),
});

export async function POST(request: Request) {
  try {
    const parsed = createSchema.safeParse(await request.json());
    if (!parsed.success) return Response.json({ ok: false, error: parsed.error.issues[0]?.message ?? "Check schedule details." }, { status: 400 });
    const result = await createScheduledTransfer(parsed.data);
    return Response.json({ ok: true, ...result, simulated: true });
  } catch (error) {
    return Response.json({ ok: false, error: error instanceof Error ? error.message : "Could not create schedule." }, { status: 400 });
  }
}

export async function PATCH(request: Request) {
  try {
    const parsed = z.object({ id: z.string().min(3), status: z.enum(["active", "paused"]) }).safeParse(await request.json());
    if (!parsed.success) return Response.json({ ok: false, error: "Schedule id and status required." }, { status: 400 });
    const result = await toggleScheduledTransfer(parsed.data.id, parsed.data.status);
    return Response.json({ ok: true, ...result });
  } catch (error) {
    return Response.json({ ok: false, error: error instanceof Error ? error.message : "Could not update schedule." }, { status: 400 });
  }
}
