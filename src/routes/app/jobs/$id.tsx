import { createFileRoute } from "@tanstack/react-router";
import "@/styles/pages/app-job-detail.css";
import { JobsShell } from "@/components/dashboard/jobs-shell";
import { JobDetailPage } from "@/components/app-jobs/j3-page";

export const Route = createFileRoute("/app/jobs/$id")({
  head: () => ({
    meta: [
      { title: "Job detail & apply" },
      {
        name: "description",
        content: "Full job detail with the region-aware requirements checklist, estimated contract coverage and the apply wizard.",
      },
    ],
  }),
  component: JobDetailRoute,
});

function JobDetailRoute() {
  const { id } = Route.useParams();
  return (
    <JobsShell active="job-detail" pageClass="page-app-job-detail">
      <JobDetailPage jobId={id} />
    </JobsShell>
  );
}
