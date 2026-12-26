import { confirmDeposit, retryDeposit } from "@/job-dashboard/services/deposits";
import { z } from "zod";

export const dynamic = "force-dynamic";

const schema = z.object({
  id: z.string().min(3),
  action: z.enum(["retry", "confirm"]).default("retry"),
});

export async function POST(request: Request) {
  try {
    const parsed = schema.safeParse(await request.json());
    if (!parsed.success) return Response.json({ ok: false, error: "Deposit id is required." }, { status: 400 });
    const result = parsed.data.action === "confirm" ? await confirmDeposit(parsed.data.id) : await retryDeposit(parsed.data.id);
    return Response.json({ ok: true, ...result, simulated: true });
  } catch (error) {
    return Response.json({ ok: false, error: error instanceof Error ? error.message : "Could not update deposit." }, { status: 400 });
  }
}
