import type { Metadata } from "next";
import { JobsShell } from "@/components/dashboard/jobs-shell";
import { ImportedDashboard } from "@/job-dashboard/components/imported-dashboard";
import "@/job-dashboard/styles/pages/app-employers.css";
import { EmployersPage } from "@/job-dashboard/components/employers/employers-page";
import { listEmployers, listSavedSearches } from "@/job-dashboard/services/employers";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Employers & terms of work — WORKMO Jobs",
  description: "Employers you're engaging, verified directory, terms of work and side-by-side comparison.",
};

export default async function EmployersRoute() {
  const [directory, savedSearches] = await Promise.all([listEmployers(), listSavedSearches()]);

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
