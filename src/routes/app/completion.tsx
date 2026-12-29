import { createFileRoute } from "@tanstack/react-router";
import "@/styles/pages/app-completion.css";
import { JobsShell } from "@/components/dashboard/jobs-shell";
import { CompletionPage } from "@/components/completion/completion-page";
import { Suspense } from "react";

export const Route = createFileRoute("/app/completion")({
  head: () => ({
    meta: [
      { title: "End of Contract Center · Jobs & Services" },
      {
        name: "description",
        content: "Countdown to contract end, clearance tracker, final settlement, renewal decision, back-home checklist and wind-down.",
      },
    ],
  }),
  component: CompletionRoute,
});

function CompletionRoute() {
  return (
    <JobsShell active="completion" pageClass="page-app-completion">
      <Suspense fallback={<div className="p-4"><div className="wm-skeleton" style={{ height: 400 }} /></div>}>
        <CompletionPage />
      </Suspense>
    </JobsShell>
  );
}
