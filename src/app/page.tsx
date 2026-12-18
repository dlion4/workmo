import type { Metadata } from "next";
import { dehydrate, HydrationBoundary, QueryClient } from "@tanstack/react-query";
import "@/styles/pages/landing.css";
import { Landing } from "@/components/home/landing";
import {
  getEmployers,
  getFeaturedJobs,
  getLandingOverview,
  getTeaserContracts,
  getTeaserServices,
  getTestimonials,
} from "@/services/home.service";

export const metadata: Metadata = {
  title: "WORKMO — Work now. Pay later. Go further.",
  description:
    "WORKMO covers your upfront job costs — visa, passport, medical, air ticket, training — so you can take the job today and repay affordably once you're earning. Jobs abroad and local, 5+ financing contracts, wallet, virtual account, loans and 24/7 SOS.",
};

/* Server prefetch through the same service layer + query keys the client
   hooks use (workmoMO.md §11) — first paint is fully populated; skeletons
   still appear for on-demand reads (e.g. the coverage-preview modal). */
export default async function HomePage() {
  const queryClient = new QueryClient();
  await Promise.all([
    queryClient.prefetchQuery({ queryKey: ["landing", "overview"], queryFn: getLandingOverview }),
    queryClient.prefetchQuery({ queryKey: ["jobs", { featured: true }], queryFn: getFeaturedJobs }),
    queryClient.prefetchQuery({ queryKey: ["employers", {}], queryFn: getEmployers }),
    queryClient.prefetchQuery({ queryKey: ["contracts", { teaser: true }], queryFn: getTeaserContracts }),
    queryClient.prefetchQuery({ queryKey: ["services", { teaser: true }], queryFn: getTeaserServices }),
    queryClient.prefetchQuery({ queryKey: ["testimonials"], queryFn: getTestimonials }),
  ]);

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <Landing />
    </HydrationBoundary>
  );
}
