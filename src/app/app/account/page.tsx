import type { Metadata } from "next";
import "@/styles/pages/app-account.css";
import { DashboardStub } from "@/components/dashboard/dashboard-stub";

export const metadata: Metadata = { title: "Account" };

export default function Page() {
  return (
    <DashboardStub
      active="account"
      pageClass="page-app-account"
      code="J-15"
      title="Account"
      blurb={"Your profile, emergency contact and payout details. Bank and phone changes need admin approval."}
    />
  );
}
