import { createFileRoute } from "@tanstack/react-router";
import "@/styles/pages/landing.css";
import "@/styles/pages/landing-modern.css";
import { Landing } from "@/components/home/landing";
import {
  getEmployers,
  getFeaturedJobs,
  getLandingOverview,
  getTeaserContracts,
  getTeaserServices,
  getTestimonials,
} from "@/services/home.service";

export const Route = createFileRoute("/")({
  // Prefetches through the same service layer + query keys the client hooks
  // use (workmoMO.md §11) — first paint is fully populated; skeletons still
  // appear for on-demand reads (e.g. the coverage-preview modal).
  loader: async ({ context }) => {
    const queryClient = context.queryClient;
    await Promise.all([
      queryClient.ensureQueryData({ queryKey: ["landing", "overview"], queryFn: getLandingOverview }),
      queryClient.ensureQueryData({ queryKey: ["jobs", { featured: true }], queryFn: getFeaturedJobs }),
      queryClient.ensureQueryData({ queryKey: ["employers", {}], queryFn: getEmployers }),
      queryClient.ensureQueryData({ queryKey: ["contracts", { teaser: true }], queryFn: getTeaserContracts }),
      queryClient.ensureQueryData({ queryKey: ["services", { teaser: true }], queryFn: getTeaserServices }),
      queryClient.ensureQueryData({ queryKey: ["testimonials"], queryFn: getTestimonials }),
    ]);
    return null;
  },
  head: () => ({
    meta: [
      { title: "WORKMO — Work now. Pay later. Go further." },
      {
        name: "description",
        content:
          "WORKMO covers your upfront job costs — visa, passport, medical, air ticket, training — so you can take the job today and repay affordably once you're earning. Jobs abroad and local, 5+ financing contracts, wallet, virtual account, loans and 24/7 SOS.",
      },
    ],
  }),
  component: HomePage,
});

function HomePage() {
  return <Landing />;
}
