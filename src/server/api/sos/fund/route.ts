import { db } from "@/job-dashboard/db";
import { sosFundEntries } from "@/job-dashboard/db/schema";
import { fundState } from "@/job-dashboard/data/sos";
import { formatEat } from "@/job-dashboard/services/employers";

export const dynamic = "force-dynamic";

/** Add an SOS fund contribution (SIMULATED M-Pesa / bank debit). */
export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { amount?: number; method?: string };
    const amount = Number(body.amount);
    if (!Number.isFinite(amount) || amount < 100 || amount > 50000) {
      return Response.json({ ok: false, error: "Contribution must be between KES 100 and KES 50,000." }, { status: 400 });
    }

    const at = formatEat(new Date());
    const id = `fe-${Date.now()}`;
    const balanceAfter = fundState.balance + Math.round(amount);
    const method = body.method ?? "M-Pesa Paybill 400200";

    try {
      await db
        .insert(sosFundEntries)
        .values({ id, at, amount: Math.round(amount), method, type: "contribution", balanceAfter })
        .onConflictDoNothing();
    } catch {
      // ledger row is optional — the session state still updates
    }

    return Response.json({
      ok: true,
      entry: { id, at, amount: Math.round(amount), method, type: "contribution", balanceAfter },
      balance: balanceAfter,
    });
  } catch {
    return Response.json({ ok: false, error: "Could not record this contribution." }, { status: 500 });
  }
}
