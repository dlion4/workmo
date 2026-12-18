import { FinanceFrame } from "@/finance-dashboard/FinanceFrame";
import type { Metadata } from "next";
import "@/job-dashboard/styles/pages/fin-command-center.css";
import { FinancePage } from "@/job-dashboard/components/finance/finance-page";
import { getFinanceBundle } from "@/job-dashboard/services/finance";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Finance command center — WORKMO",
  description: "Wallet, virtual account, loans, advances and SOS fund in one financial cockpit.",
};

export default async function FinanceHomeRoute() {
  const bundle = await getFinanceBundle();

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
