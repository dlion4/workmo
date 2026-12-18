import type { Metadata } from "next";
import "@/styles/pages/app-settings.css";
import { DashboardStub } from "@/components/dashboard/dashboard-stub";

export const metadata: Metadata = { title: "Settings" };

export default function Page() {
  return (
    <DashboardStub
      active="settings"
      pageClass="page-app-settings"
      code="J-14"
      title="Settings"
      blurb={"Notifications, language, privacy and the dashboards you use."}
    />
  );
}
