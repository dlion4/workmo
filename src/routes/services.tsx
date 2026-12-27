import { createFileRoute } from "@tanstack/react-router";
import "@/styles/pages/services.css";
import "@/styles/pages/modern-blocks.css";
import { ServicesPage } from "@/components/services/services-page";
import { getServicesPage } from "@/services/services-page.service";

export const Route = createFileRoute("/services")({
  loader: ({ context }) =>
    context.queryClient.ensureQueryData({ queryKey: ["services", "page"], queryFn: getServicesPage }),
  head: () => ({
    meta: [
      { title: "Services" },
      {
        name: "description",
        content:
          "WORKMO facilitation services: airport transport, skills training, training accommodation, document processing, visa and permit support, medical bookings, 24/7 SOS coverage and repatriation — with prices, service levels and which of our seven financing contracts covers each one.",
      },
    ],
  }),
  component: () => <ServicesPage />,
});
