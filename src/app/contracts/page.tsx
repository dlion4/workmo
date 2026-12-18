import type { Metadata } from "next";
import { dehydrate, HydrationBoundary, QueryClient } from "@tanstack/react-query";
import "@/styles/pages/contracts.css";
import { ContractsPage } from "@/components/contracts/contracts-page";
import { getContractsPage } from "@/services/contracts-page.service";

export const metadata: Metadata = {
  title: "Financing contracts",
  description:
    "WORKMO's Work-Now-Pay-Later contracts — Total Cover, Half-Half, Customizable, User-Covers-All, Sponsored, Endowment and Local First-Month-Cover — with exactly what we cover, repayment models, eligibility checks and FAQ.",
};

export default async function ContractsRoute() {
  const queryClient = new QueryClient();
  await queryClient.prefetchQuery({ queryKey: ["contracts", "page"], queryFn: getContractsPage });
  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <ContractsPage />
    </HydrationBoundary>
  );
}
