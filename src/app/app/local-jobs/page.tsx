import type { Metadata } from "next";
import "@/styles/pages/app-local-jobs.css";
import { DashboardStub } from "@/components/dashboard/dashboard-stub";

export const metadata: Metadata = { title: "Local jobs" };

export default function Page() {
  return (
    <DashboardStub
      active="local-jobs"
      pageClass="page-app-local-jobs"
      code="J-9"
      title="Local jobs"
      blurb={"Kenyan jobs with First-Month-Cover: WORKMO covers month one and you repay over three months."}
    />
  );
}
