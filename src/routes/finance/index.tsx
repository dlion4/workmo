import { createFileRoute } from "@tanstack/react-router";
import { FinanceFrame } from "@/finance-dashboard/FinanceFrame";
import "@/job-dashboard/styles/pages/fin-command-center.css";
import { FinancePage } from "@/job-dashboard/components/finance/finance-page";
import { getFinanceBundle } from "@/job-dashboard/services/finance";

export const Route = createFileRoute("/finance/")({
  loader: () => getFinanceBundle(),
  head: () => ({
    meta: [
      { title: "Finance command center — WORKMO" },
      { name: "description", content: "Wallet, virtual account, loans, advances and SOS fund in one financial cockpit." },
    ],
  }),
  component: FinanceHomeRoute,
});

function FinanceHomeRoute() {
  const bundle = Route.useLoaderData();
  return (
    <FinanceFrame>
      <FinancePage
        summary={bundle.summary}
        wallet={bundle.wallet}
        virtual={bundle.virtual}
        sosFund={bundle.sosFund}
        advances={bundle.advances}
        loans={bundle.loans}
        transactions={bundle.transactions}
        alerts={bundle.alerts}
        repaymentCurve={bundle.repaymentCurve}
        walletFlow={bundle.walletFlow}
        source={bundle.source}
      />
    </FinanceFrame>
  );
}
