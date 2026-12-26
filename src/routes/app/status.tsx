import { createFileRoute } from "@tanstack/react-router";
import "@/styles/pages/app-status.css";
import { JobsShell } from "@/components/dashboard/jobs-shell";
import { ApplicationStatusPage } from "@/components/app-status/status-page";
import { Suspense } from "react";

export const Route = createFileRoute("/app/status")({
  head: () => ({
    meta: [
      { title: "Application & Repayment Status · Jobs & Services" },
      {
        name: "description",
        content: "View placement progress, repayment models, amortization schedule, and loan restructuring.",
      },
    ],
  }),
  component: StatusPage,
});

function StatusPage() {
  return (
    <JobsShell active="status" pageClass="page-app-status">
      <Suspense fallback={<div className="p-4"><div className="wm-skeleton" style={{ height: 400 }} /></div>}>
        <ApplicationStatusPage />
      </Suspense>
    </JobsShell>
  );
}
