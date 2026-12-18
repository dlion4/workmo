import { getVirtualAccountBundle } from "@/job-dashboard/services/virtual-account";

export const dynamic = "force-dynamic";

export async function GET() {
  const bundle = await getVirtualAccountBundle();
  return Response.json({
    ok: true,
    source: bundle.source,
    profile: bundle.profile,
    activities: bundle.activities.length,
    mandates: bundle.mandates.length,
    destinations: bundle.destinations.length,
    statements: bundle.statements.length,
    audit: bundle.audit.length,
  });
}
