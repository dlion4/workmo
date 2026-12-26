import { requestAccountExport } from "@/job-dashboard/services/account";
import { z } from "zod";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const parsed = z.object({ scope: z.array(z.string()).min(1).max(12) }).safeParse(await request.json());
    if (!parsed.success) return Response.json({ ok: false, error: "Select at least one export section." }, { status: 400 });
    const result = await requestAccountExport(parsed.data.scope);
    return Response.json({ ok: true, ...result });
  } catch {
    return Response.json({ ok: false, error: "Could not prepare the export." }, { status: 500 });
  }
}
