import type { Metadata } from "next";
import "@/styles/pages/app-sos.css";
import { DashboardStub } from "@/components/dashboard/dashboard-stub";

export const metadata: Metadata = { title: "SOS & emergency" };

export default function Page() {
  return (
    <DashboardStub
      active="sos"
      pageClass="page-app-sos"
      code="J-10"
      title="SOS & emergency"
      blurb={"Trigger SOS, see your emergency contacts and fund status, and reach the 24/7 line."}
    />
  );
}
