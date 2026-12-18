import { updateSalaryMandate, upsertSalaryRedirect } from "@/job-dashboard/services/virtual-account";
import { z } from "zod";

export const dynamic = "force-dynamic";

const createSchema = z.object({
  employer: z.string().min(3, "Choose an employer."),
  country: z.string().min(2),
  role: z.string().min(2),
  sharePct: z.number().int().min(10, "Minimum share is 10%.").max(100),
  expectedKes: z.number().int().min(1000),
  payday: z.string().min(3),
  autoRepay: z.boolean(),
});

export async function POST(request: Request) {
  try {
    const parsed = createSchema.safeParse(await request.json());
    if (!parsed.success) return Response.json({ ok: false, error: parsed.error.issues[0]?.message ?? "Check salary redirect details." }, { status: 400 });
    const result = await upsertSalaryRedirect(parsed.data);
    return Response.json({ ok: true, ...result, simulated: true });
  } catch {
    return Response.json({ ok: false, error: "Could not set up salary redirect." }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const parsed = z.object({ id: z.string().min(2), autoRepay: z.boolean().optional(), status: z.enum(["confirmed", "awaiting-employer", "paused"]).optional() }).safeParse(await request.json());
    if (!parsed.success) return Response.json({ ok: false, error: "Mandate id is required." }, { status: 400 });
    const result = await updateSalaryMandate(parsed.data.id, { autoRepay: parsed.data.autoRepay, status: parsed.data.status });
    return Response.json({ ok: true, ...result });
  } catch (error) {
    return Response.json({ ok: false, error: error instanceof Error ? error.message : "Could not update mandate." }, { status: 400 });
  }
}
