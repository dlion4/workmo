import { getRepaymentBundle, previewSchedule } from "@/job-dashboard/services/repayment";
import type { RepaymentModel } from "@/job-dashboard/data/repayment";
import { z } from "zod";

export const dynamic = "force-dynamic";

export async function GET() {
  const bundle = await getRepaymentBundle();
  return Response.json({ ok: true, source: bundle.source, loans: bundle.loans.length, history: bundle.history.length, contracts: bundle.contracts.length });
}

export async function POST(request: Request) {
  try {
    const parsed = z
      .object({
        loanRef: z.string().min(4),
        model: z.enum(["fixed", "payg", "lump"]),
        termMonths: z.number().int().min(1).max(36).optional(),
        sharePct: z.number().min(5).max(20).optional(),
        monthlyKes: z.number().int().min(500).max(1000000).optional(),
      })
      .safeParse(await request.json());
    if (!parsed.success) return Response.json({ ok: false, error: "Choose a loan and a repayment model." }, { status: 400 });
    const result = await previewSchedule({ ...parsed.data, model: parsed.data.model as RepaymentModel });
    return Response.json({ ok: true, ...result });
  } catch {
    return Response.json({ ok: false, error: "Could not compute this schedule." }, { status: 500 });
  }
}
