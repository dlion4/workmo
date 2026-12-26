import { createFileRoute } from "@tanstack/react-router";
import "@/styles/pages/app-command-center.css";
import { JobsShell } from "@/components/dashboard/jobs-shell";
import { CommandCenterPage } from "@/components/app-command/cc-page";

export const Route = createFileRoute("/app/")({
  head: () => ({
    meta: [
      { title: "Command center" },
      {
        name: "description",
        content: "Your Jobs & Services command center: applications, saved jobs, documents, finance and alerts in one place.",
      },
    ],
  }),
  component: CommandCenterRoute,
});

function CommandCenterRoute() {
  return (
    <JobsShell active="command" pageClass="page-app-command-center">
      <CommandCenterPage />
    </JobsShell>
  );
}
