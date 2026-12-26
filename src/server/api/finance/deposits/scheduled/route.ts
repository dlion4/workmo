import { createScheduledDeposit, toggleScheduledDeposit } from "@/job-dashboard/services/deposits";
import { z } from "zod";

export const dynamic = "force-dynamic";

const createSchema = z.object({
  title: z.string().min(3).max(80),
  destination: z.enum(["wallet", "virtual"]),
  rail: z.enum(["mpesa-stk", "bank-eft", "cash-agent", "salary", "wallet-p2p"]),
  amountKes: z.number().int().min(100).max(999999),
  cadence: z.enum(["Monthly · 1st", "Monthly · 28th", "Bi-weekly · Fri", "Weekly · Mon"]),
  sourceLabel: z.string().min(2).max(80),
});

const toggleSchema = z.object({
  id: z.string().min(3),
  status: z.enum(["active", "paused"]),
});

export async function POST(request: Request) {
  try {
    const parsed = createSchema.safeParse(await request.json());
    if (!parsed.success) return Response.json({ ok: false, error: parsed.error.issues[0]?.message ?? "Invalid schedule." }, { status: 400 });
    const result = await createScheduledDeposit(parsed.data);
    return Response.json({ ok: true, ...result, simulated: true });
  } catch (error) {
    return Response.json({ ok: false, error: error instanceof Error ? error.message : "Could not create schedule." }, { status: 400 });
  }
}

export async function PATCH(request: Request) {
  try {
    const parsed = toggleSchema.safeParse(await request.json());
    if (!parsed.success) return Response.json({ ok: false, error: "Schedule id and status required." }, { status: 400 });
    const result = await toggleScheduledDeposit(parsed.data.id, parsed.data.status);
    return Response.json({ ok: true, ...result });
  } catch (error) {
    return Response.json({ ok: false, error: error instanceof Error ? error.message : "Could not update schedule." }, { status: 400 });
  }
}
