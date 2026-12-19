import type { Metadata } from "next";
import { Suspense } from "react";
import RdHost from "@/recruiter-dashboard/RdHost";

export const metadata: Metadata = { title: "Recruiter Dashboard" };

export default function RecruiterDashboardPage() {
  return (
    <Suspense fallback={<div className="rd-loading">Loading Recruiter Dashboard…</div>}>
      <RdHost />
    </Suspense>
  );
}
