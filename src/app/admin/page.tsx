import type { Metadata } from "next";
import "@/styles/pages/admin-command-center.css";
import { MarketingNav } from "@/components/marketing/marketing-nav";
import { StubPage } from "@/components/marketing/stub-page";
import { NAV_LINKS } from "@/data/landing";

export const metadata: Metadata = { title: "Admin" };

export default function AdminDashboardStub() {
  return (
    <>
      <MarketingNav links={NAV_LINKS} />
      <StubPage
        pageClass="page-admin-command-center"
        code="AD-1"
        title="Admin"
        blurb="The operations console opens in the dashboard build step. Staff sign-in is saved."
        icon="bi-shield-lock"
      />
    </>
  );
}
