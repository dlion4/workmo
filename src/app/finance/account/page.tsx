import { FinanceFrame } from "@/finance-dashboard/FinanceFrame";
import type { Metadata } from "next";
import "@/job-dashboard/styles/pages/fin-account.css";
import { VirtualAccountPage } from "@/job-dashboard/components/finance/virtual-account-page";
import { getVirtualAccountBundle } from "@/job-dashboard/services/virtual-account";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Virtual bank account — WORKMO Finance",
  description: "Receive salary and M-Pesa deposits, auto-sweep loan repayments, and transfer out from your WORKMO virtual account.",
};

export default async function FinanceVirtualAccountRoute() {
  const bundle = await getVirtualAccountBundle();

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
