import type { Metadata } from "next";
import { JobsShell } from "@/components/dashboard/jobs-shell";
import { ImportedDashboard } from "@/job-dashboard/components/imported-dashboard";
import "@/job-dashboard/styles/pages/app-timeline.css";
import { TimelinePage } from "@/job-dashboard/components/timeline/timeline-page";
import {
  listApplicationHistories,
  listDocumentEvents,
  listFinanceEvents,
  listPending,
  listTimeline,
  listUpcoming,
} from "@/job-dashboard/services/timeline";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Timeline & logs · WORKMO Jobs",
  description: "Every activity and due date across jobs, documents, finance, comms and SOS — in one timeline.",
};

export default async function TimelineRoute() {
  const [timeline, pending, upcoming, applications, finance, documents] = await Promise.all([
    listTimeline(),
    listPending(),
    listUpcoming(),
    listApplicationHistories(),
    listFinanceEvents(),
    listDocumentEvents(),
  ]);

  return (
    <JobsShell active="timeline" pageClass="page-imported-dashboard">
      <ImportedDashboard>
    <TimelinePage
      initialEvents={timeline.events}
      source={timeline.source}
      syncedAt={timeline.syncedAt}
      initialPending={pending.items}
      initialUpcoming={upcoming.dates}
      applications={applications.applications}
      financeEvents={finance.events}
      documentEvents={documents.events}
    />
      </ImportedDashboard>
    </JobsShell>
  );
}
