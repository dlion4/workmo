import { createFileRoute } from "@tanstack/react-router";
import "@/styles/pages/policies.css";
import { MarketingNav } from "@/components/marketing/marketing-nav";
import { StubPage } from "@/components/marketing/stub-page";
import { NAV_LINKS } from "@/data/landing";

export const Route = createFileRoute("/policies")({
  head: () => ({ meta: [{ title: "Policies" }] }),
  component: PoliciesPage,
});

function PoliciesPage() {
  return (
    <>
      <MarketingNav links={NAV_LINKS} />
      <StubPage
        pageClass="page-policies"
        code="H-9"
        title="Policies"
        blurb="Privacy (DPA 2019), refund, repayment and SOS policies — how WORKMO handles your data, money and emergencies. Opens in build step H-9."
        icon="bi-shield-lock"
      />
    </>
  );
}
