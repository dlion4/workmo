import { getWalletBundle } from "@/job-dashboard/services/wallet";

export const dynamic = "force-dynamic";

export async function GET() {
  const bundle = await getWalletBundle();
  return Response.json({
    ok: true,
    source: bundle.source,
    syncedAt: bundle.syncedAt,
    profile: bundle.profile,
    goals: bundle.goals.length,
    activities: bundle.activities.length,
    scheduled: bundle.scheduled.length,
    audit: bundle.audit.length,
  });
}
