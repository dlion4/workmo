import { createSavingsGoal, updateGoalBalance } from "@/job-dashboard/services/wallet";
import { z } from "zod";

export const dynamic = "force-dynamic";

const createSchema = z.object({
  name: z.string().min(3, "Goal name must be at least 3 characters.").max(60),
  category: z.string().min(2).max(40),
  targetKes: z.number().int().min(2000, "Minimum goal target is KES 2,000.").max(5000000),
  targetDate: z.string().min(3).max(20),
  initialDepositKes: z.number().int().min(0).max(500000),
  autoSaveKes: z.number().int().min(0).max(200000),
  icon: z.string().min(3),
  tone: z.string().min(3),
});

const patchSchema = z.object({
  goalId: z.string().min(3),
  direction: z.enum(["add", "withdraw"]),
  amountKes: z.number().int().min(100, "Minimum goal transfer is KES 100.").max(500000),
  source: z.enum(["wallet", "virtual"]).default("wallet"),
});

export async function POST(request: Request) {
  try {
    const parsed = createSchema.safeParse(await request.json());
    if (!parsed.success) return Response.json({ ok: false, error: parsed.error.issues[0]?.message ?? "Check goal details." }, { status: 400 });
    const result = await createSavingsGoal(parsed.data);
    return Response.json({ ok: true, ...result, simulated: true });
  } catch (error) {
    return Response.json({ ok: false, error: error instanceof Error ? error.message : "Could not create savings goal." }, { status: 400 });
  }
}

export async function PATCH(request: Request) {
  try {
    const parsed = patchSchema.safeParse(await request.json());
    if (!parsed.success) return Response.json({ ok: false, error: parsed.error.issues[0]?.message ?? "Check amount." }, { status: 400 });
    const result = await updateGoalBalance(parsed.data);
    return Response.json({ ok: true, ...result, simulated: true });
  } catch (error) {
    return Response.json({ ok: false, error: error instanceof Error ? error.message : "Could not update goal balance." }, { status: 400 });
  }
}
