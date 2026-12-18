import { listPending, listTimeline, listUpcoming } from "@/job-dashboard/services/timeline";

export const dynamic = "force-dynamic";

export async function GET() {
  const [timeline, pending, upcoming] = await Promise.all([listTimeline(), listPending(), listUpcoming()]);
  return Response.json({
    ok: true,
    events: timeline.events.length,
    pending: pending.items.length,
    upcoming: upcoming.dates.length,
    source: timeline.source,
    syncedAt: timeline.syncedAt,
  });
}
