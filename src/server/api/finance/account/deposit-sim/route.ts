import { simulateVirtualDeposit } from "@/job-dashboard/services/virtual-account";
import { z } from "zod";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const parsed = z
      .object({
        rail: z.enum(["M-Pesa", "EFT", "Payroll"]),
        amountKes: z.number().int().min(100, "Minimum test deposit is KES 100.").max(500000),
        sender: z.string().min(2),
        currentBalanceKes: z.number().int().min(0),
      })
      .safeParse(await request.json());
    if (!parsed.success) return Response.json({ ok: false, error: parsed.error.issues[0]?.message ?? "Invalid deposit details." }, { status: 400 });
    const result = await simulateVirtualDeposit(parsed.data);
    return Response.json({ ok: true, ...result, simulated: true });
  } catch {
    return Response.json({ ok: false, error: "Could not simulate deposit." }, { status: 500 });
  }
}
