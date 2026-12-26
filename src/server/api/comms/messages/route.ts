import { sendMessage } from "@/job-dashboard/services/communications";
import type { ThreadChannel } from "@/job-dashboard/data/communications";

export const dynamic = "force-dynamic";

const channels: ThreadChannel[] = ["In-app", "SMS", "WhatsApp", "Email"];

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { threadId?: string; body?: string; channel?: string; attachmentIds?: string[] };
    const threadId = (body.threadId ?? "").trim();
    const text = (body.body ?? "").trim();

    if (!threadId) {
      return Response.json({ ok: false, error: "Thread is required." }, { status: 400 });
    }
    if (text.length < 2) {
      return Response.json({ ok: false, error: "Message must be at least 2 characters." }, { status: 400 });
    }
    if (!body.channel || !channels.includes(body.channel as ThreadChannel)) {
      return Response.json({ ok: false, error: "Choose a valid channel." }, { status: 400 });
    }

    const result = await sendMessage({
      threadId,
      body: text,
      channel: body.channel as ThreadChannel,
      attachmentIds: body.attachmentIds ?? [],
    });

    return Response.json({ ok: true, ...result, simulated: true });
  } catch {
    return Response.json({ ok: false, error: "Could not send this message." }, { status: 500 });
  }
}
