import { FinanceFrame } from "@/finance-dashboard/FinanceFrame";
import type { Metadata } from "next";
import "@/job-dashboard/styles/pages/fin-repayment.css";
import { RepaymentPage } from "@/job-dashboard/components/finance/repayment-page";
import { getRepaymentBundle } from "@/job-dashboard/services/repayment";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Repayment plan & calculator — WORKMO Finance",
  description: "Compare fixed, pay-as-you-go and lump-sum repayment models, lock a plan with 2FA and restructure when needed.",
};

export default async function FinanceRepaymentRoute() {
  const bundle = await getRepaymentBundle();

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
