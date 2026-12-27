import { createFileRoute } from "@tanstack/react-router";
import "@/styles/pages/app-placement.css";
import { JobsShell } from "@/components/dashboard/jobs-shell";
import { PlacementPage } from "@/components/placement/placement-page";
import { Suspense } from "react";

export const Route = createFileRoute("/app/placement")({
  head: () => ({
    meta: [
      { title: "My Placement · Jobs & Services" },
      {
        name: "description",
        content: "Your 24-month placement: month track, contract terms, permits and expiries, employer contacts, money bridge and timeline.",
      },
    ],
  }),
  component: PlacementRoute,
});

function PlacementRoute() {
  return (
    <JobsShell active="placement" pageClass="page-app-placement">
      <Suspense fallback={<div className="p-4"><div className="wm-skeleton" style={{ height: 400 }} /></div>}>
        <PlacementPage />
      </Suspense>
    </JobsShell>
  );
}
