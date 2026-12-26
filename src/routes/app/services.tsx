import { createFileRoute } from "@tanstack/react-router";
import "@/styles/pages/app-services.css";
import { JobsShell } from "@/components/dashboard/jobs-shell";
import { ServicesPage } from "@/components/app-services/s4-page";

export const Route = createFileRoute("/app/services")({
  head: () => ({
    meta: [
      { title: "Services" },
      {
        name: "description",
        content: "Facilitation services WORKMO runs for you: transport, training, accommodation, documents, visas, medicals, SOS and repatriation — with request and status tracking.",
      },
    ],
  }),
  component: AppServicesRoute,
});

function AppServicesRoute() {
  return (
    <JobsShell active="services" pageClass="page-app-services">
      <ServicesPage />
    </JobsShell>
  );
}
