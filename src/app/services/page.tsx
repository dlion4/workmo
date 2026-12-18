import type { Metadata } from "next";
import { dehydrate, HydrationBoundary, QueryClient } from "@tanstack/react-query";
import "@/styles/pages/services.css";
import { ServicesPage } from "@/components/services/services-page";
import { getServicesPage } from "@/services/services-page.service";

export const metadata: Metadata = {
  title: "Services",
  description:
    "WORKMO facilitation services: airport transport, skills training, training accommodation, document processing, visa and permit support, medical bookings, 24/7 SOS coverage and repatriation — with prices, service levels and which of our seven financing contracts covers each one.",
};

/* Server prefetch through the same service layer + query key the client hook uses (§11). */
export default async function ServicesRoute() {
  const queryClient = new QueryClient();
  await queryClient.prefetchQuery({ queryKey: ["services", "page"], queryFn: getServicesPage });

  return (
    <HydrationBoundary state={dehydrate(queryClient)}>
      <ServicesPage />
    </HydrationBoundary>
  );
}
