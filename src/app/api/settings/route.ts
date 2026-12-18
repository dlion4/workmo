import { getSettingsBundle, listChannels } from "@/job-dashboard/services/settings";

export const dynamic = "force-dynamic";

export async function GET() {
  const [channels, bundle] = await Promise.all([listChannels(), getSettingsBundle()]);
  return Response.json({
    ok: true,
    channels: channels.rows.length,
    sessions: bundle.sessions.length,
    consent: bundle.consent.length,
    integrations: bundle.integrations.length,
    audit: bundle.audit.length,
    source: channels.source,
  });
}
