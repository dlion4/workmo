import type { Metadata } from "next";
import "@/styles/pages/app-support.css";
import { DashboardStub } from "@/components/dashboard/dashboard-stub";

export const metadata: Metadata = { title: "Support" };

export default function Page() {
  return (
    <DashboardStub
      active="support"
      pageClass="page-app-support"
      code="J-13"
      title="Support"
      blurb={"Raise a ticket, check its status, or reach a person on WhatsApp."}
    />
  );
}
