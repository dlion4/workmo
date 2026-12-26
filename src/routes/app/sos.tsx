import { createFileRoute } from "@tanstack/react-router";
import { JobsShell } from "@/components/dashboard/jobs-shell";
import { ImportedDashboard } from "@/job-dashboard/components/imported-dashboard";
import "@/job-dashboard/styles/pages/app-sos.css";
import { SosPage } from "@/job-dashboard/components/sos/sos-page";
import { listCheckIns, listFundEntries, listSosIncidents } from "@/job-dashboard/services/sos";
import { formatEat } from "@/job-dashboard/services/employers";

export const Route = createFileRoute("/app/sos")({
  loader: async () => {
    const [incidents, checkIns, fund] = await Promise.all([
      listSosIncidents(),
      listCheckIns(),
      listFundEntries(),
    ]);
    return { incidents, checkIns, fund, syncedAt: formatEat(new Date()) };
  },
  head: () => ({
    meta: [
      { title: "SOS / emergency · WORKMO Jobs" },
      {
        name: "description",
        content: "Trigger an SOS, track an active incident, reach the 24/7 line and manage your SOS fund.",
      },
    ],
  }),
  component: SosRoute,
});

function SosRoute() {
  const { incidents, checkIns, fund, syncedAt } = Route.useLoaderData();
  return (
    <JobsShell active="sos" pageClass="page-imported-dashboard">
      <ImportedDashboard>
        <SosPage
          initialActive={incidents.active}
          initialHistory={incidents.history}
          initialCheckIns={checkIns.checkIns}
          initialFundEntries={fund.entries}
          source={incidents.source}
          syncedAt={syncedAt}
        />
      </ImportedDashboard>
    </JobsShell>
  );
}
