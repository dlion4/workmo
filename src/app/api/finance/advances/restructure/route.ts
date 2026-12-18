import { restructureAdvance } from "@/job-dashboard/services/advances";
import { z } from "zod";

export const dynamic = "force-dynamic";

const schema = z.object({
  id: z.string().min(3, "Advance id is required."),
  newTermMonths: z.number().int().min(2, "Choose 2 to 4 months.").max(4, "Short advances extend up to 4 months."),
  reason: z.string().min(12, "Give a brief reason (min 12 characters).").max(220),
  twoFactorCode: z.string().regex(/^\d{6}$/, "Enter the 6-digit 2FA code."),
});

export async function POST(request: Request) {
  try {
    const parsed = schema.safeParse(await request.json());
    if (!parsed.success) {
      return Response.json({ ok: false, error: parsed.error.issues[0]?.message ?? "Check restructure details." }, { status: 400 });
    }
    const result = await restructureAdvance({
      id: parsed.data.id,
      newTermMonths: parsed.data.newTermMonths,
      reason: parsed.data.reason,
    });
    return Response.json({ ok: true, ...result, simulated: true });
  } catch (error) {
    return Response.json(
      { ok: false, error: error instanceof Error ? error.message : "Could not restructure advance." },
      { status: 400 },
    );
  }
}
