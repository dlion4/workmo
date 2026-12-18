import type { Metadata } from "next";
import "@/styles/pages/app-contracts.css";
import { JobsShell } from "@/components/dashboard/jobs-shell";
import { ContractsDashboardPage } from "@/components/app-contracts/contracts-page";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "Contracts · Jobs & Services",
  description: "Pick your Work-Now-Pay-Later financing contract and see exactly what WORKMO covers before deployment.",
};

export const dynamic = "force-dynamic";

export default function ContractsPage() {
  return (
    <JobsShell active="contracts" pageClass="page-app-contracts">
      <Suspense fallback={<div className="p-4"><div className="wm-skeleton" style={{ height: 400 }} /></div>}>
        <ContractsDashboardPage />
      </Suspense>
    </JobsShell>
  );
}
