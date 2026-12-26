import { createFileRoute } from "@tanstack/react-router";
import { FinanceFrame } from "@/finance-dashboard/FinanceFrame";
import "@/job-dashboard/styles/pages/fin-transactions.css";
import { FinanceRecordsPage } from "@/job-dashboard/components/finance/finance-records-page";
import { getRecordsBundle } from "@/job-dashboard/services/finance-records";

export const Route = createFileRoute("/finance/transactions")({
  loader: () => getRecordsBundle(),
  head: () => ({
    meta: [
      { title: "Transactions & records — WORKMO Finance" },
      {
        name: "description",
        content: "Every wallet, loan, advance, SOS and payroll transaction — attributed, reconciled and exportable.",
      },
    ],
  }),
  component: FinanceTransactionsRoute,
});

function FinanceTransactionsRoute() {
  const bundle = Route.useLoaderData();
  return (
    <FinanceFrame>
      <FinanceRecordsPage
        records={bundle.records}
        monthlyFlow={bundle.monthlyFlow}
        byTypeTotals={bundle.byTypeTotals}
        channelStats={bundle.channelStats}
        reconciliationChannels={bundle.reconciliationChannels}
        exceptions={bundle.exceptions}
        notes={bundle.notes}
        tags={bundle.tags}
        walletBalanceKes={bundle.walletBalanceKes}
        source={bundle.source}
      />
    </FinanceFrame>
  );
}
