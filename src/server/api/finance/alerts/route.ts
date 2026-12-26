import { markAllAlertsRead, setAlertRead } from "@/job-dashboard/services/finance";
import { z } from "zod";

export const dynamic = "force-dynamic";

export async function PATCH(request: Request) {
  try {
    const parsed = z.object({ id: z.string().min(2).optional(), read: z.boolean().optional(), all: z.boolean().optional() }).safeParse(await request.json());
    if (!parsed.success) return Response.json({ ok: false, error: "Alert id is required." }, { status: 400 });
    if (parsed.data.all) return Response.json({ ok: true, ...(await markAllAlertsRead()) });
    if (!parsed.data.id) return Response.json({ ok: false, error: "Alert id is required." }, { status: 400 });
    return Response.json({ ok: true, ...(await setAlertRead(parsed.data.id, Boolean(parsed.data.read))) });
  } catch {
    return Response.json({ ok: false, error: "Could not update the alert." }, { status: 500 });
  }
}
