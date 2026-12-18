import { setAutoCollection } from "@/job-dashboard/services/repayment";
import { z } from "zod";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const parsed = z
      .object({
        enabled: z.boolean(),
        channel: z.string().min(3, "Choose a collection channel."),
        graceDays: z.number().int().min(0).max(30),
        reminderDaysBefore: z.number().int().min(0).max(14),
      })
      .safeParse(await request.json());
    if (!parsed.success) return Response.json({ ok: false, error: parsed.error.issues[0]?.message ?? "Check the collection settings." }, { status: 400 });
    const result = await setAutoCollection(parsed.data);
    return Response.json({ ok: true, ...result, simulated: true });
  } catch {
    return Response.json({ ok: false, error: "Could not update auto-collection." }, { status: 500 });
  }
}
