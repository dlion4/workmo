import { createDeposit, getDepositsBundle } from "@/job-dashboard/services/deposits";
import { z } from "zod";

export const dynamic = "force-dynamic";

export async function GET() {
  const bundle = await getDepositsBundle();
  return Response.json({
    ok: true,
    source: bundle.source,
    syncedAt: bundle.syncedAt,
    records: bundle.records.length,
    scheduled: bundle.schedules.length,
  });
}

const createSchema = z.object({
  destination: z.enum(["wallet", "virtual"]),
  rail: z.enum(["mpesa-stk", "bank-eft", "cash-agent", "salary", "wallet-p2p"]),
  amountKes: z.number().int().min(50).max(999999),
  phone: z.string().optional(),
  bankName: z.string().optional(),
  agentCode: z.string().optional(),
  agentName: z.string().optional(),
  note: z.string().max(200).optional(),
});

export async function POST(request: Request) {
  try {
    const parsed = createSchema.safeParse(await request.json());
    if (!parsed.success) {
      return Response.json({ ok: false, error: parsed.error.issues[0]?.message ?? "Check deposit details." }, { status: 400 });
    }
    const { record } = await createDeposit(parsed.data);
    return Response.json({ ok: true, record, simulated: true });
  } catch (error) {
    return Response.json({ ok: false, error: error instanceof Error ? error.message : "Could not create deposit." }, { status: 400 });
  }
}
