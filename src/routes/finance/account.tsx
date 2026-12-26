import { createFileRoute } from "@tanstack/react-router";
import { FinanceFrame } from "@/finance-dashboard/FinanceFrame";
import "@/job-dashboard/styles/pages/fin-account.css";
import { VirtualAccountPage } from "@/job-dashboard/components/finance/virtual-account-page";
import { getVirtualAccountBundle } from "@/job-dashboard/services/virtual-account";

export const Route = createFileRoute("/finance/account")({
  loader: () => getVirtualAccountBundle(),
  head: () => ({
    meta: [
      { title: "Virtual bank account — WORKMO Finance" },
      {
        name: "description",
        content: "Receive salary and M-Pesa deposits, auto-sweep loan repayments, and transfer out from your WORKMO virtual account.",
      },
    ],
  }),
  component: FinanceVirtualAccountRoute,
});

function FinanceVirtualAccountRoute() {
  const bundle = Route.useLoaderData();
  return (
    <FinanceFrame>
      <VirtualAccountPage
        profile={bundle.profile}
        depositInstructions={bundle.depositInstructions}
        initialActivities={bundle.activities}
        initialMandates={bundle.mandates}
        destinations={bundle.destinations}
        statements={bundle.statements}
        initialAudit={bundle.audit}
        cashflowChart={bundle.cashflowChart}
        source={bundle.source}
      />
    </FinanceFrame>
  );
}
