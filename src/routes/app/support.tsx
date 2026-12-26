import { createFileRoute } from "@tanstack/react-router";
import { JobsShell } from "@/components/dashboard/jobs-shell";
import { ImportedDashboard } from "@/job-dashboard/components/imported-dashboard";
import "@/job-dashboard/styles/pages/app-support.css";
import { SupportPage } from "@/job-dashboard/components/support/support-page";
import { getSupportMeta, listFaqs, listGuides, listTickets } from "@/job-dashboard/services/support";
import { formatEat } from "@/job-dashboard/services/employers";

export const Route = createFileRoute("/app/support")({
  loader: async () => {
    const [tickets, faqs, guides, meta] = await Promise.all([
      listTickets(),
      listFaqs(),
      listGuides(),
      getSupportMeta(),
    ]);
    return { tickets, faqs, guides, meta, syncedAt: formatEat(new Date()) };
  },
  head: () => ({
    meta: [
      { title: "Support · WORKMO Jobs" },
      {
        name: "description",
        content: "Help centre, FAQs, guides, ticket intake, live chat and escalation for WORKMO members.",
      },
    ],
  }),
  component: SupportRoute,
});

function SupportRoute() {
  const { tickets, faqs, guides, meta, syncedAt } = Route.useLoaderData();
  return (
    <JobsShell active="support" pageClass="page-imported-dashboard">
      <ImportedDashboard>
        <SupportPage
          initialTickets={tickets.tickets}
          initialFaqs={faqs.faqs}
          guides={guides.guides}
          escalation={meta.escalation}
          source={tickets.source}
          syncedAt={syncedAt}
        />
      </ImportedDashboard>
    </JobsShell>
  );
}
