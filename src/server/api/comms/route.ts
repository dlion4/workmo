import { listBroadcasts, listCommsMeta, listMessages, listThreads } from "@/job-dashboard/services/communications";

export const dynamic = "force-dynamic";

export async function GET() {
  const [threadList, messageList, broadcastList, meta] = await Promise.all([
    listThreads(),
    listMessages(),
    listBroadcasts(),
    listCommsMeta(),
  ]);

  return Response.json({
    ok: true,
    threads: threadList.threads.length,
    messages: messageList.messages.length,
    broadcasts: broadcastList.broadcasts.length,
    unread: threadList.threads.reduce((total, thread) => total + thread.unread, 0),
    quickActions: meta.quickActions.length,
    source: threadList.source,
  });
}
