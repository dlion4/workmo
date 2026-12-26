import { createFileRoute } from "@tanstack/react-router";
import { FinanceFrame } from "@/finance-dashboard/FinanceFrame";
import "@/job-dashboard/styles/pages/fin-deposits.css";
import { DepositsPage } from "@/job-dashboard/components/finance/deposits-page";
import { getDepositsBundle } from "@/job-dashboard/services/deposits";

export const Route = createFileRoute("/finance/deposits")({
  loader: () => getDepositsBundle(),
  head: () => ({
    meta: [
      { title: "Deposits — WORKMO Finance" },
      { name: "description", content: "Fund your Workmo Wallet or Virtual Account via M-Pesa, bank EFT, cash agent, or salary redirect." },
    ],
  }),
  component: FinanceDepositsRoute,
});

function FinanceDepositsRoute() {
  const bundle = Route.useLoaderData();
  return <FinanceFrame><DepositsPage bundle={bundle} /></FinanceFrame>;
}
