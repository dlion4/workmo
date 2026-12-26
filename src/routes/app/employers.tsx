import { createFileRoute } from "@tanstack/react-router";
import { JobsShell } from "@/components/dashboard/jobs-shell";
import { ImportedDashboard } from "@/job-dashboard/components/imported-dashboard";
import "@/job-dashboard/styles/pages/app-employers.css";
import { EmployersPage } from "@/job-dashboard/components/employers/employers-page";
import { listEmployers, listSavedSearches } from "@/job-dashboard/services/employers";

export const Route = createFileRoute("/app/employers")({
  loader: async () => {
    const [directory, savedSearches] = await Promise.all([listEmployers(), listSavedSearches()]);
    return { directory, savedSearches };
  },
  head: () => ({
    meta: [
      { title: "Employers & terms of work — WORKMO Jobs" },
      { name: "description", content: "Employers you're engaging, verified directory, terms of work and side-by-side comparison." },
    ],
  }),
  component: EmployersRoute,
});

function EmployersRoute() {
  const { directory, savedSearches } = Route.useLoaderData();
  return (
    <JobsShell active="employers" pageClass="page-imported-dashboard">
      <ImportedDashboard>
        <EmployersPage
          initialEmployers={directory.employers}
          source={directory.source}
          syncedAt={directory.syncedAt}
          initialSavedSearches={savedSearches}
        />
      </ImportedDashboard>
    </JobsShell>
  );
}
