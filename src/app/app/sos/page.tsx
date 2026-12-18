import type { Metadata } from "next";
import { JobsShell } from "@/components/dashboard/jobs-shell";
import { ImportedDashboard } from "@/job-dashboard/components/imported-dashboard";
import "@/job-dashboard/styles/pages/app-sos.css";
import { SosPage } from "@/job-dashboard/components/sos/sos-page";
import { listCheckIns, listFundEntries, listSosIncidents } from "@/job-dashboard/services/sos";
import { formatEat } from "@/job-dashboard/services/employers";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "SOS / emergency · WORKMO Jobs",
  description: "Trigger an SOS, track an active incident, reach the 24/7 line and manage your SOS fund.",
};

export default async function SosRoute() {
  const [incidents, checkIns, fund] = await Promise.all([listSosIncidents(), listCheckIns(), listFundEntries()]);

  return (
    <JobsShell active="sos" pageClass="page-imported-dashboard">
      <ImportedDashboard>
    <SosPage
      initialActive={incidents.active}
      initialHistory={incidents.history}
      initialCheckIns={checkIns.checkIns}
      initialFundEntries={fund.entries}
      source={incidents.source}
      syncedAt={formatEat(new Date())}
    />
      </ImportedDashboard>
    </JobsShell>
  );
}
