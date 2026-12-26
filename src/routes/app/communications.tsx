import { createFileRoute } from "@tanstack/react-router";
import { JobsShell } from "@/components/dashboard/jobs-shell";
import { ImportedDashboard } from "@/job-dashboard/components/imported-dashboard";
import "@/job-dashboard/styles/pages/app-communications.css";
import { CommsPage } from "@/job-dashboard/components/communications/comms-page";
import { listBroadcasts, listCommsMeta, listMessages, listThreads } from "@/job-dashboard/services/communications";
import { formatEat } from "@/job-dashboard/services/employers";

export const Route = createFileRoute("/app/communications")({
  loader: async () => {
    const [threadList, messageList, broadcastList, meta] = await Promise.all([
      listThreads(),
      listMessages(),
      listBroadcasts(),
      listCommsMeta(),
    ]);
    return { threadList, messageList, broadcastList, meta, syncedAt: formatEat(new Date()) };
  },
  head: () => ({
    meta: [
      { title: "Communications · WORKMO Jobs" },
      {
        name: "description",
        content: "Threads with WORKMO support, your assigned agent, SOS ops, employer cases and the broadcast inbox.",
      },
    ],
  }),
  component: CommunicationsRoute,
});

function CommunicationsRoute() {
  const { threadList, messageList, broadcastList, meta, syncedAt } = Route.useLoaderData();
  return (
    <JobsShell active="communications" pageClass="page-imported-dashboard">
      <ImportedDashboard>
        <CommsPage
          initialThreads={threadList.threads}
          initialMessages={messageList.messages}
          initialBroadcasts={broadcastList.broadcasts}
          quickActions={meta.quickActions}
          preferences={meta.preferences}
          attachments={meta.attachments}
          source={threadList.source}
          syncedAt={syncedAt}
        />
      </ImportedDashboard>
    </JobsShell>
  );
}
