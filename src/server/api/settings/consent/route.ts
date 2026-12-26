import { logSettingsAudit, setConsent } from "@/job-dashboard/services/settings";
import type { ConsentRecord } from "@/job-dashboard/data/settings";

export const dynamic = "force-dynamic";

const states: ConsentRecord["status"][] = ["granted", "withdrawn", "expired"];

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { id?: string; status?: string };
    if (!body.id || !body.status || !states.includes(body.status as ConsentRecord["status"])) {
      return Response.json({ ok: false, error: "Consent id and valid status are required." }, { status: 400 });
    }
    const result = await setConsent(body.id, body.status as ConsentRecord["status"]);
    const audit = await logSettingsAudit("Consent updated", `${body.id} → ${body.status}`);
    return Response.json({ ok: true, ...result, audit });
  } catch {
    return Response.json({ ok: false, error: "Could not update consent." }, { status: 500 });
  }
}
