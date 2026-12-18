import { FinanceFrame } from "@/finance-dashboard/FinanceFrame";
import type { Metadata } from "next";
import "@/job-dashboard/styles/pages/fin-wallet.css";
import { WalletPage } from "@/job-dashboard/components/finance/wallet-page";
import { getWalletBundle } from "@/job-dashboard/services/wallet";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Workmo Wallet — WORKMO Finance",
  description: "Receive salary and disbursements, save with WORKMO goals, send member-to-member transfers, and manage wallet security.",
};

export default async function FinanceWalletRoute() {
  const bundle = await getWalletBundle();

  return (
    <FinanceFrame>
    <WalletPage
      initialProfile={bundle.profile}
      initialGoals={bundle.goals}
      initialActivities={bundle.activities}
      members={bundle.members}
      initialScheduled={bundle.scheduled}
      linkedTargets={bundle.linkedTargets}
      flow7d={bundle.flow7d}
      savingsGrowth={bundle.savingsGrowth}
      initialAudit={bundle.audit}
      source={bundle.source}
      syncedAt={bundle.syncedAt}
    />
    </FinanceFrame>
  );
}
