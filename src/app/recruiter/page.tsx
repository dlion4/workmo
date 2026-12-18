import type { Metadata } from "next";
import "@/styles/pages/recruiter-command-center.css";
import { MarketingNav } from "@/components/marketing/marketing-nav";
import { StubPage } from "@/components/marketing/stub-page";
import { NAV_LINKS } from "@/data/landing";

export const metadata: Metadata = { title: "Recruiter" };

export default function RecruiterDashboardStub() {
  return (
    <>
      <MarketingNav links={NAV_LINKS} />
      <StubPage
        pageClass="page-recruiter-command-center"
        code="R-2"
        title="Recruiter"
        blurb="Your leads, earnings and referrals open in the dashboard build step. Your sign-in is saved."
        icon="bi-people"
      />
    </>
  );
}
