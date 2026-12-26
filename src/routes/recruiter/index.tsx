import { createFileRoute } from "@tanstack/react-router";
import { Suspense } from "react";
import RdHost from "@/recruiter-dashboard/RdHost";

export const Route = createFileRoute("/recruiter/")({
  head: () => ({ meta: [{ title: "Recruiter Dashboard" }] }),
  component: RecruiterDashboardPage,
});

function RecruiterDashboardPage() {
  return (
    <Suspense fallback={<div className="rd-loading">Loading Recruiter Dashboard…</div>}>
      <RdHost />
    </Suspense>
  );
}
