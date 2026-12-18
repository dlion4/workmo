import type { Metadata } from "next";
import "@/styles/pages/app-timeline.css";
import { DashboardStub } from "@/components/dashboard/dashboard-stub";

export const metadata: Metadata = { title: "Timeline & logs" };

export default function Page() {
  return (
    <DashboardStub
      active="timeline"
      pageClass="page-app-timeline"
      code="J-11"
      title="Timeline & logs"
      blurb={"Every application, document and payment event with its due date, in EAT."}
    />
  );
}
