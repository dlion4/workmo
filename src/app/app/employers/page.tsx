import type { Metadata } from "next";
import "@/styles/pages/app-employers.css";
import { DashboardStub } from "@/components/dashboard/dashboard-stub";

export const metadata: Metadata = { title: "Employers" };

export default function Page() {
  return (
    <DashboardStub
      active="employers"
      pageClass="page-app-employers"
      code="J-8"
      title="Employers"
      blurb={"Vetted employers, their licences, placements and the terms of work they offer."}
    />
  );
}
