import { createFileRoute } from "@tanstack/react-router";
import "@/styles/pages/about.css";
import "@/styles/pages/modern-blocks.css";
import { AboutPage } from "@/components/about/about-page";
import { getAboutContent } from "@/services/about.service";

export const Route = createFileRoute("/about")({
  loader: ({ context }) =>
    context.queryClient.ensureQueryData({ queryKey: ["about", "content"], queryFn: getAboutContent }),
  head: () => ({
    meta: [
      { title: "About us" },
      {
        name: "description",
        content:
          "The WORKMO story: founded in Nairobi in 2021, 10,000+ workers placed across 38 countries, KES 1.2B financed upfront. How the Work-Now-Pay-Later model works, our leadership, and the values signed into every contract.",
      },
    ],
  }),
  component: () => <AboutPage />,
});
