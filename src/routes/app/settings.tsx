import { createFileRoute } from "@tanstack/react-router";
import { JobsShell } from "@/components/dashboard/jobs-shell";
import { ImportedDashboard } from "@/job-dashboard/components/imported-dashboard";
import "@/job-dashboard/styles/pages/app-settings.css";
import { SettingsPage } from "@/job-dashboard/components/settings/settings-page";
import { getSettingsBundle, listChannels } from "@/job-dashboard/services/settings";

export const Route = createFileRoute("/app/settings")({
  loader: async () => {
    const [channels, bundle] = await Promise.all([listChannels(), getSettingsBundle()]);
    return { channels, bundle };
  },
  head: () => ({
    meta: [
      { title: "Settings · WORKMO Jobs" },
      {
        name: "description",
        content: "Profile preferences, security, communication channels, appearance, privacy and linked integrations.",
      },
    ],
  }),
  component: SettingsRoute,
});

function SettingsRoute() {
  const { channels, bundle } = Route.useLoaderData();
  return (
    <JobsShell active="settings" pageClass="page-imported-dashboard">
      <ImportedDashboard>
        <SettingsPage
          initialChannels={channels.rows}
          initialSessions={bundle.sessions}
          initialRecoveryCodes={bundle.recoveryCodes}
          initialLoginAlerts={bundle.loginAlerts}
          initialConsent={bundle.consent}
          integrations={bundle.integrations}
          dangerActions={bundle.dangerActions}
          privacyFacts={bundle.privacyFacts}
          appearance={bundle.appearance}
          audit={bundle.audit}
          preferences={bundle.preferences}
          source={channels.source}
        />
      </ImportedDashboard>
    </JobsShell>
  );
}
