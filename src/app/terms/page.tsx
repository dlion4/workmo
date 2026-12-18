import type { Metadata } from "next";
import { dehydrate, HydrationBoundary, QueryClient } from "@tanstack/react-query";
import "@/styles/pages/terms.css";
import { TermsPage } from "@/components/terms/terms-page";
import { getTermsPage } from "@/services/terms.service";

export const metadata: Metadata = {
  title: "Terms of service",
  description:
    "WORKMO Terms of Service v2.1 — eligibility and accounts, Work-Now-Pay-Later financing and repayment, recruiter commissions, employer and sponsor terms, and suspension and termination. Governed by the laws of Kenya.",
};

export default async function TermsRoute() {
  const queryClient = new QueryClient();
  await queryClient.prefetchQuery({ queryKey: ["terms", "page"], queryFn: getTermsPage });
  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <TermsPage />
    </HydrationBoundary>
  );
}
