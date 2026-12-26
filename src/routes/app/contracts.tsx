import { createFileRoute } from "@tanstack/react-router";
import "@/styles/pages/app-contracts.css";
import { JobsShell } from "@/components/dashboard/jobs-shell";
import { ContractsDashboardPage } from "@/components/app-contracts/contracts-page";
import { Suspense } from "react";

export const Route = createFileRoute("/app/contracts")({
  head: () => ({
    meta: [
      { title: "Contracts · Jobs & Services" },
      {
        name: "description",
        content: "Pick your Work-Now-Pay-Later financing contract and see exactly what WORKMO covers before deployment.",
      },
    ],
  }),
  component: ContractsRoute,
});

function ContractsRoute() {
  return (
    <JobsShell active="contracts" pageClass="page-app-contracts">
      <Suspense fallback={<div className="p-4"><div className="wm-skeleton" style={{ height: 400 }} /></div>}>
        <ContractsDashboardPage />
      </Suspense>
    </JobsShell>
  );
}
