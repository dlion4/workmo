import { createFileRoute } from "@tanstack/react-router";
import "@/styles/pages/app-jobs.css";
import { JobsShell } from "@/components/dashboard/jobs-shell";
import { JobListingsPage } from "@/components/app-jobs/j2-page";
import { Suspense } from "react";

/* filters live in the URL (?mode=&scope=&region=&sector=&contract=&min=&matches=&sort=&q=) */
export const Route = createFileRoute("/app/jobs/")({
  head: () => ({
    meta: [
      { title: "Job listings" },
      {
        name: "description",
        content: "Browse and filter local and abroad jobs, see your match score, save to your JobBag and apply with a financing contract.",
      },
    ],
  }),
  component: AppJobsRoute,
});

function AppJobsRoute() {
  return (
    <JobsShell active="jobs" pageClass="page-app-jobs">
      <Suspense fallback={<div className="wm-skeleton" style={{ height: 480 }} aria-busy="true" />}>
        <JobListingsPage />
      </Suspense>
    </JobsShell>
  );
}
