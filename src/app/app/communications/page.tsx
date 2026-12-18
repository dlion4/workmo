import type { Metadata } from "next";
import { JobsShell } from "@/components/dashboard/jobs-shell";
import { ImportedDashboard } from "@/job-dashboard/components/imported-dashboard";
import "@/job-dashboard/styles/pages/app-communications.css";
import { CommsPage } from "@/job-dashboard/components/communications/comms-page";
import { listBroadcasts, listCommsMeta, listMessages, listThreads } from "@/job-dashboard/services/communications";
import { formatEat } from "@/job-dashboard/services/employers";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Communications · WORKMO Jobs",
  description: "Threads with WORKMO support, your assigned agent, SOS ops, employer cases and the broadcast inbox.",
};

export default async function CommunicationsRoute() {
  const [threadList, messageList, broadcastList, meta] = await Promise.all([
    listThreads(),
    listMessages(),
    listBroadcasts(),
    listCommsMeta(),
  ]);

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
      syncedAt={formatEat(new Date())}
    />
      </ImportedDashboard>
    </JobsShell>
  );
}
