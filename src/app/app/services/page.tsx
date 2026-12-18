import type { Metadata } from "next";
import "@/styles/pages/app-services.css";
import { JobsShell } from "@/components/dashboard/jobs-shell";
import { ServicesPage } from "@/components/app-services/s4-page";

export const metadata: Metadata = {
  title: "Services",
  description: "Facilitation services WORKMO runs for you: transport, training, accommodation, documents, visas, medicals, SOS and repatriation — with request and status tracking.",
};

export default function AppServicesRoute() {
  return (
    <JobsShell active="services" pageClass="page-app-services">
      <ServicesPage />
    </JobsShell>
  );
}
