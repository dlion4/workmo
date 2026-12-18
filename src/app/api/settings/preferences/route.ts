import { logSettingsAudit, savePreference } from "@/job-dashboard/services/settings";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { key?: string; value?: unknown; label?: string };
    if (!body.key || typeof body.key !== "string") {
      return Response.json({ ok: false, error: "Preference key is required." }, { status: 400 });
    }
    if (body.value === undefined) {
      return Response.json({ ok: false, error: "Preference value is required." }, { status: 400 });
    }

    const result = await savePreference(body.key, body.value);
    const audit = await logSettingsAudit(`${body.label ?? "Preference"} updated`, `${body.key} → ${String(body.value).slice(0, 80)}`);
    return Response.json({ ok: true, ...result, audit });
  } catch {
    return Response.json({ ok: false, error: "Could not save this preference." }, { status: 500 });
  }
}
