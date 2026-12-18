import type { Metadata } from "next";
import "@/styles/pages/app-communications.css";
import { DashboardStub } from "@/components/dashboard/dashboard-stub";

export const metadata: Metadata = { title: "Messages" };

export default function Page() {
  return (
    <DashboardStub
      active="communications"
      pageClass="page-app-communications"
      code="J-12"
      title="Messages"
      blurb={"Threads with WORKMO support, your recruiter and your application desk."}
    />
  );
}
