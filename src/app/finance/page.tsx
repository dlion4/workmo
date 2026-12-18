import type { Metadata } from "next";
import "@/styles/pages/fin-command-center.css";
import { MarketingNav } from "@/components/marketing/marketing-nav";
import { StubPage } from "@/components/marketing/stub-page";
import { NAV_LINKS } from "@/data/landing";

export const metadata: Metadata = { title: "Financial" };

export default function FinanceDashboardStub() {
  return (
    <>
      <MarketingNav links={NAV_LINKS} />
      <StubPage
        pageClass="page-fin-command-center"
        code="F-1"
        title="Financial"
        blurb="Your wallet, loans and repayment plan open in the dashboard build step. Your sign-in is saved."
        icon="bi-wallet2"
      />
    </>
  );
}
