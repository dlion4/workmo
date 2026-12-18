import type { Metadata } from "next";
import { dehydrate, HydrationBoundary, QueryClient } from "@tanstack/react-query";
import "@/styles/pages/company.css";
import { CompanyPage } from "@/components/company/company-page";
import { getCompanyProfile, getPartnerEmployers } from "@/services/company.service";

export const metadata: Metadata = {
  title: "Company",
  description:
    "WORKMO Limited — a registered Kenyan work & finance company. NEA-licensed recruiter, CBK digital credit provider and ODPC-registered data controller with offices in Nairobi, Mombasa, Kisumu, Eldoret and Kakamega, 17 featured vetted employers abroad, published recruiter commissions and open careers.",
};

/* Server prefetch through the same service layer + query keys the client hooks use (§11). */
export default async function CompanyRoute() {
  const queryClient = new QueryClient();
  await Promise.all([
    queryClient.prefetchQuery({ queryKey: ["company", "profile"], queryFn: getCompanyProfile }),
    queryClient.prefetchQuery({ queryKey: ["employers", { abroad: true }], queryFn: getPartnerEmployers }),
  ]);

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <CompanyPage />
    </HydrationBoundary>
  );
}
