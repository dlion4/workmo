import { createTimelineNote } from "@/job-dashboard/services/timeline";
import type { TimelineEvent } from "@/job-dashboard/data/timeline";

export const dynamic = "force-dynamic";

const allowed: TimelineEvent["type"][] = ["application", "document", "contract", "finance", "service", "sos", "comms", "checkin"];

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { title?: string; detail?: string; type?: string; href?: string };

    const title = (body.title ?? "").trim();
    const detail = (body.detail ?? "").trim();
    if (title.length < 3) {
      return Response.json({ ok: false, error: "Title must be at least 3 characters." }, { status: 400 });
    }
    if (detail.length < 10) {
      return Response.json({ ok: false, error: "Detail must be at least 10 characters." }, { status: 400 });
    }
    if (!body.type || !allowed.includes(body.type as TimelineEvent["type"])) {
      return Response.json({ ok: false, error: "Choose a valid event type." }, { status: 400 });
    }

    const event = await createTimelineNote({
      title,
      detail,
      type: body.type as TimelineEvent["type"],
      href: body.href ?? "/app/timeline",
    });

    return Response.json({ ok: true, event });
  } catch {
    return Response.json({ ok: false, error: "Could not add this timeline entry." }, { status: 500 });
  }
}
