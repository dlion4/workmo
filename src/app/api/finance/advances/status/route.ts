import { transitionAdvanceStatus } from "@/job-dashboard/services/advances";
import { z } from "zod";

export const dynamic = "force-dynamic";

const schema = z.object({
  id: z.string().min(3),
  action: z.enum(["approve", "disburse", "cancel"]),
  reason: z.string().max(200).optional(),
});

export async function PATCH(request: Request) {
  try {
    const parsed = schema.safeParse(await request.json());
    if (!parsed.success) {
      return Response.json({ ok: false, error: "Invalid status action." }, { status: 400 });
    }
    if (parsed.data.action === "cancel" && (!parsed.data.reason || parsed.data.reason.trim().length < 5)) {
      return Response.json({ ok: false, error: "Provide a short cancellation reason (min 5 characters)." }, { status: 400 });
    }
    const result = await transitionAdvanceStatus(parsed.data);
    return Response.json({ ok: true, ...result, simulated: true });
  } catch (error) {
    return Response.json(
      { ok: false, error: error instanceof Error ? error.message : "Could not update advance status." },
      { status: 400 },
    );
  }
}
