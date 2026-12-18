import type { Metadata } from "next";
import { Suspense } from "react";
import "@/styles/pages/app-jobs.css";
import { JobsShell } from "@/components/dashboard/jobs-shell";
import { JobListingsPage } from "@/components/app-jobs/j2-page";

export const metadata: Metadata = {
  title: "Job listings",
  description: "Browse and filter local and abroad jobs, see your match score, save to your JobBag and apply with a financing contract.",
};

/* filters live in the URL (?mode=&scope=&region=&sector=&contract=&min=&matches=&sort=&q=) */
export const dynamic = "force-dynamic";

export default function AppJobsRoute() {
  return (
    <JobsShell active="jobs" pageClass="page-app-jobs">
      <Suspense fallback={<div className="wm-skeleton" style={{ height: 480 }} aria-busy="true" />}>
        <JobListingsPage />
      </Suspense>
    </JobsShell>
  );
}
