import { createFileRoute } from "@tanstack/react-router";
import { JobsShell } from "@/components/dashboard/jobs-shell";
import { ImportedDashboard } from "@/job-dashboard/components/imported-dashboard";
import "@/job-dashboard/styles/pages/app-local-jobs.css";
import { LocalJobsPage } from "@/job-dashboard/components/local-jobs/local-jobs-page";
import { listLocalApplications, listLocalJobs, listLocalLoans } from "@/job-dashboard/services/local-jobs";

export const Route = createFileRoute("/app/local-jobs")({
  loader: async () => {
    const [jobs, applications, loans] = await Promise.all([
      listLocalJobs(),
      listLocalApplications(),
      listLocalLoans(),
    ]);
    return { jobs, applications, loans };
  },
  head: () => ({
    meta: [
      { title: "Local jobs — first-month cover · WORKMO Jobs" },
      { name: "description", content: "Local Kenyan roles where WORKMO covers your first month and you repay over 3 months." },
    ],
  }),
  component: LocalJobsRoute,
});

function LocalJobsRoute() {
  const { jobs, applications, loans } = Route.useLoaderData();
  return (
    <JobsShell active="local-jobs" pageClass="page-imported-dashboard">
      <ImportedDashboard>
        <LocalJobsPage
          initialJobs={jobs.jobs}
          jobsSource={jobs.source}
          syncedAt={jobs.syncedAt}
          initialApplications={applications.applications}
          initialLoans={loans.loans}
        />
      </ImportedDashboard>
    </JobsShell>
  );
}
