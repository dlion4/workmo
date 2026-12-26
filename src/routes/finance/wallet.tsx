import { createFileRoute } from "@tanstack/react-router";
import { FinanceFrame } from "@/finance-dashboard/FinanceFrame";
import "@/job-dashboard/styles/pages/fin-wallet.css";
import { WalletPage } from "@/job-dashboard/components/finance/wallet-page";
import { getWalletBundle } from "@/job-dashboard/services/wallet";

export const Route = createFileRoute("/finance/wallet")({
  loader: () => getWalletBundle(),
  head: () => ({
    meta: [
      { title: "Workmo Wallet — WORKMO Finance" },
      {
        name: "description",
        content: "Receive salary and disbursements, save with WORKMO goals, send member-to-member transfers, and manage wallet security.",
      },
    ],
  }),
  component: FinanceWalletRoute,
});

function FinanceWalletRoute() {
  const bundle = Route.useLoaderData();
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
