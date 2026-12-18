import { FinanceFrame } from "@/finance-dashboard/FinanceFrame";
import type { Metadata } from "next";
import "@/job-dashboard/styles/pages/fin-transactions.css";
import { FinanceRecordsPage } from "@/job-dashboard/components/finance/finance-records-page";
import { getRecordsBundle } from "@/job-dashboard/services/finance-records";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Transactions & records — WORKMO Finance",
  description: "Every wallet, loan, advance, SOS and payroll transaction — attributed, reconciled and exportable.",
};

export default async function FinanceTransactionsRoute() {
  const bundle = await getRecordsBundle();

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
