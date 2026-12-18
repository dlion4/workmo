import type { Metadata } from "next";
import { dehydrate, HydrationBoundary, QueryClient } from "@tanstack/react-query";
import "@/styles/pages/sos.css";
import { SosPage } from "@/components/sos/sos-page";
import { getSosPage } from "@/services/sos.service";

export const metadata: Metadata = {
  title: "SOS & safety",
  description:
    "WORKMO's 24/7 emergency line (0700 112 911): when to trigger SOS, how the dispatch lifecycle works, the contributory SOS fund, safety protocols for workers abroad, and Kenyan consular contacts in 10 countries.",
};

export default async function SosRoute() {
  const queryClient = new QueryClient();
  await queryClient.prefetchQuery({ queryKey: ["sos", "public"], queryFn: getSosPage });
  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <SosPage />
    </HydrationBoundary>
  );
}
