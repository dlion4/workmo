import { createFileRoute } from "@tanstack/react-router";
import { FinanceFrame } from "@/finance-dashboard/FinanceFrame";
import "@/finance-dashboard/styles/pages/fin-protection.css";
import { FinanceProtectionPage } from "@/finance-dashboard/pages/FinanceProtectionPage";

export const Route = createFileRoute("/finance/protection")({
  head: () => ({
    meta: [
      { title: "Protection center — WORKMO Finance" },
      {
        name: "description",
        content: "Insurance policies, claims with SLA tracking, family cover and payout beneficiaries — all inside Workmo.",
      },
    ],
  }),
  component: FinanceProtectionRoute,
});

function FinanceProtectionRoute() {
  return (
    <FinanceFrame>
      <FinanceProtectionPage />
    </FinanceFrame>
  );
}
