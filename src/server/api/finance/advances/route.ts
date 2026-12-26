import { computeAvailableCeiling, getAdvancesBundle } from "@/job-dashboard/services/advances";

export const dynamic = "force-dynamic";

export async function GET() {
  const bundle = await getAdvancesBundle();
  const ceiling = computeAvailableCeiling(bundle.advances);
  return Response.json({
    ok: true,
    source: bundle.source,
    syncedAt: bundle.syncedAt,
    count: bundle.advances.length,
    auditCount: bundle.audit.length,
    ...ceiling,
    autoDeduct: bundle.autoDeduct,
  });
}
