import { createThread } from "@/job-dashboard/services/communications";
import type { ThreadChannel, ThreadClass } from "@/job-dashboard/data/communications";

export const dynamic = "force-dynamic";

const kinds: ThreadClass[] = ["support", "agent", "sos", "employer", "finance", "broadcast"];

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { kind?: string; title?: string; body?: string; channel?: string };

    if (!body.kind || !kinds.includes(body.kind as ThreadClass)) {
      return Response.json({ ok: false, error: "Choose a valid thread type." }, { status: 400 });
    }
    if (!body.title || body.title.trim().length < 3) {
      return Response.json({ ok: false, error: "Title must be at least 3 characters." }, { status: 400 });
    }
    if (!body.body || body.body.trim().length < 10) {
      return Response.json({ ok: false, error: "Message must be at least 10 characters." }, { status: 400 });
    }

    const result = await createThread({
      kind: body.kind as ThreadClass,
      title: body.title.trim(),
      body: body.body.trim(),
      channel: (body.channel as ThreadChannel) ?? "In-app",
    });

    return Response.json({ ok: true, ...result, simulated: true });
  } catch {
    return Response.json({ ok: false, error: "Could not create this thread." }, { status: 500 });
  }
}
