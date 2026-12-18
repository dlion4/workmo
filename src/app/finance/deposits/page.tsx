import { FinanceFrame } from "@/finance-dashboard/FinanceFrame";
import type { Metadata } from "next";
import "@/job-dashboard/styles/pages/fin-deposits.css";
import { DepositsPage } from "@/job-dashboard/components/finance/deposits-page";
import { getDepositsBundle } from "@/job-dashboard/services/deposits";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Deposits — WORKMO Finance",
  description: "Fund your Workmo Wallet or Virtual Account via M-Pesa, bank EFT, cash agent, or salary redirect.",
};

export default async function FinanceDepositsRoute() {
  const bundle = await getDepositsBundle();
  return <FinanceFrame><DepositsPage bundle={bundle} /></FinanceFrame>;
}
