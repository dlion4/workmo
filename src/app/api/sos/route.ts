import { listSosIncidents, listCheckIns, listFundEntries } from "@/job-dashboard/services/sos";

export const dynamic = "force-dynamic";

export async function GET() {
  const [incidents, checkIns, fund] = await Promise.all([listSosIncidents(), listCheckIns(), listFundEntries()]);
  return Response.json({
    ok: true,
    active: incidents.active,
    historyCount: incidents.history.length,
    checkInCount: checkIns.checkIns.length,
    fundEntries: fund.entries.length,
    source: incidents.source,
  });
}
