import type { Metadata } from "next";
import { JobsShell } from "@/components/dashboard/jobs-shell";
import { ImportedDashboard } from "@/job-dashboard/components/imported-dashboard";
import "@/job-dashboard/styles/pages/app-local-jobs.css";
import { LocalJobsPage } from "@/job-dashboard/components/local-jobs/local-jobs-page";
import { listLocalApplications, listLocalJobs, listLocalLoans } from "@/job-dashboard/services/local-jobs";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Local jobs — first-month cover · WORKMO Jobs",
  description: "Local Kenyan roles where WORKMO covers your first month and you repay over 3 months.",
};

export default async function LocalJobsRoute() {
  const [jobs, applications, loans] = await Promise.all([listLocalJobs(), listLocalApplications(), listLocalLoans()]);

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
