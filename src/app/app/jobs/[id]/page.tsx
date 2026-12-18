import type { Metadata } from "next";
import "@/styles/pages/app-job-detail.css";
import { JobsShell } from "@/components/dashboard/jobs-shell";
import { JobDetailPage } from "@/components/app-jobs/j3-page";

export const metadata: Metadata = {
  title: "Job detail & apply",
  description: "Full job detail with the region-aware requirements checklist, estimated contract coverage and the apply wizard.",
};

export default async function JobDetailRoute({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <JobsShell active="job-detail" pageClass="page-app-job-detail">
      <JobDetailPage jobId={id} />
    </JobsShell>
  );
}
