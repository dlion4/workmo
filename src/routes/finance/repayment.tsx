import { createFileRoute } from "@tanstack/react-router";
import { FinanceFrame } from "@/finance-dashboard/FinanceFrame";
import "@/job-dashboard/styles/pages/fin-repayment.css";
import { RepaymentPage } from "@/job-dashboard/components/finance/repayment-page";
import { getRepaymentBundle } from "@/job-dashboard/services/repayment";

export const Route = createFileRoute("/finance/repayment")({
  loader: () => getRepaymentBundle(),
  head: () => ({
    meta: [
      { title: "Repayment plan & calculator — WORKMO Finance" },
      {
        name: "description",
        content: "Compare fixed, pay-as-you-go and lump-sum repayment models, lock a plan with 2FA and restructure when needed.",
      },
    ],
  }),
  component: FinanceRepaymentRoute,
});

function FinanceRepaymentRoute() {
  const bundle = Route.useLoaderData();
  return (
    <FinanceFrame>
      <RepaymentPage
        initialLoans={bundle.loans}
        autoCollection={bundle.autoCollection}
        history={bundle.history}
        contracts={bundle.contracts}
        termOptions={bundle.termOptions}
        paygOptions={bundle.paygOptions}
        source={bundle.source}
      />
    </FinanceFrame>
  );
}
