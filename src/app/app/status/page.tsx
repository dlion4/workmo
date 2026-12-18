import type { Metadata } from "next";
import "@/styles/pages/app-status.css";
import { JobsShell } from "@/components/dashboard/jobs-shell";
import { ApplicationStatusPage } from "@/components/app-status/status-page";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "Application & Repayment Status · Jobs & Services",
  description: "View placement progress, repayment models, amortization schedule, and loan restructuring.",
};

export const dynamic = "force-dynamic";

export default function StatusPage() {
  return (
    <JobsShell active="status" pageClass="page-app-status">
      <Suspense fallback={<div className="p-4"><div className="wm-skeleton" style={{ height: 400 }} /></div>}>
        <ApplicationStatusPage />
      </Suspense>
    </JobsShell>
  );
}
