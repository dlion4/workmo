import type { Metadata } from "next";
import { JobsShell } from "@/components/dashboard/jobs-shell";
import { ImportedDashboard } from "@/job-dashboard/components/imported-dashboard";
import "@/job-dashboard/styles/pages/app-support.css";
import { SupportPage } from "@/job-dashboard/components/support/support-page";
import { getSupportMeta, listFaqs, listGuides, listTickets } from "@/job-dashboard/services/support";
import { formatEat } from "@/job-dashboard/services/employers";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Support · WORKMO Jobs",
  description: "Help centre, FAQs, guides, ticket intake, live chat and escalation for WORKMO members.",
};

export default async function SupportRoute() {
  const [tickets, faqs, guides, meta] = await Promise.all([listTickets(), listFaqs(), listGuides(), getSupportMeta()]);

  return (
    <JobsShell active="support" pageClass="page-imported-dashboard">
      <ImportedDashboard>
    <SupportPage
      initialTickets={tickets.tickets}
      initialFaqs={faqs.faqs}
      guides={guides.guides}
      escalation={meta.escalation}
      source={tickets.source}
      syncedAt={formatEat(new Date())}
    />
      </ImportedDashboard>
    </JobsShell>
  );
}
