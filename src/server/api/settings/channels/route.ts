import { logSettingsAudit, saveChannels } from "@/job-dashboard/services/settings";
import type { ChannelKey } from "@/job-dashboard/data/settings";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { id?: string; channels?: Record<string, boolean> };
    if (!body.id) {
      return Response.json({ ok: false, error: "Channel row id is required." }, { status: 400 });
    }
    if (!body.channels || typeof body.channels !== "object") {
      return Response.json({ ok: false, error: "Channel map is required." }, { status: 400 });
    }

    const channels = body.channels as Record<ChannelKey, boolean>;
    if (!channels.inApp && !channels.sms && !channels.whatsapp && !channels.email) {
      return Response.json({ ok: false, error: "Keep at least one channel on." }, { status: 400 });
    }

    const result = await saveChannels(body.id, channels);
    const enabled = Object.entries(channels)
      .filter(([, on]) => on)
      .map(([key]) => key)
      .join(", ");
    const audit = await logSettingsAudit("Notification channel changed", `${body.id} → ${enabled}`);
    return Response.json({ ok: true, ...result, audit });
  } catch {
    return Response.json({ ok: false, error: "Could not save channel preferences." }, { status: 500 });
  }
}
