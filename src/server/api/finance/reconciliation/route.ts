import { resolveException, runReconciliationImport } from "@/job-dashboard/services/finance-records";
import { z } from "zod";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const parsed = z
      .object({
        action: z.enum(["import", "resolve"]),
        id: z.string().optional(),
        resolution: z.string().optional(),
        channel: z.string().optional(),
      })
      .safeParse(await request.json());
    if (!parsed.success) return Response.json({ ok: false, error: "Action is required." }, { status: 400 });
    const body = parsed.data;

    if (body.action === "import") {
      if (!body.channel) return Response.json({ ok: false, error: "Choose a channel to import." }, { status: 400 });
      return Response.json({ ok: true, ...(await runReconciliationImport(body.channel)) });
    }
    if (!body.id || !body.resolution || body.resolution.trim().length < 10) {
      return Response.json({ ok: false, error: "Resolution must be at least 10 characters." }, { status: 400 });
    }
    const result = await resolveException(body.id, body.resolution);
    return Response.json({ ok: true, ...result });
  } catch (error) {
    return Response.json({ ok: false, error: error instanceof Error ? error.message : "Could not update reconciliation." }, { status: 400 });
  }
}
