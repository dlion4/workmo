import { requestDataExport, logSettingsAudit } from "@/job-dashboard/services/settings";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { scope?: string[] };
    const scope = Array.isArray(body.scope) && body.scope.length > 0 ? body.scope : ["Profile"];
    const result = await requestDataExport(scope);
    const audit = await logSettingsAudit("Data export requested", `${result.ref} · ${scope.length} section(s)`);
    return Response.json({ ok: true, ...result, audit });
  } catch {
    return Response.json({ ok: false, error: "Could not start this export." }, { status: 500 });
  }
}
