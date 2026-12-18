import type { Metadata } from "next";
import { dehydrate, HydrationBoundary, QueryClient } from "@tanstack/react-query";
import "@/styles/pages/about.css";
import { AboutPage } from "@/components/about/about-page";
import { getAboutContent } from "@/services/about.service";

export const metadata: Metadata = {
  title: "About us",
  description:
    "The WORKMO story: founded in Nairobi in 2021, 10,000+ workers placed across 38 countries, KES 1.2B financed upfront. How the Work-Now-Pay-Later model works, our leadership, and the values signed into every contract.",
};

export default async function AboutRoute() {
  const queryClient = new QueryClient();
  await queryClient.prefetchQuery({ queryKey: ["about", "content"], queryFn: getAboutContent });

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <AboutPage />
    </HydrationBoundary>
  );
}
