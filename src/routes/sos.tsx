import { createFileRoute } from "@tanstack/react-router";
import "@/styles/pages/sos.css";
import { SosPage } from "@/components/sos/sos-page";
import { getSosPage } from "@/services/sos.service";

export const Route = createFileRoute("/sos")({
  loader: ({ context }) =>
    context.queryClient.ensureQueryData({ queryKey: ["sos", "public"], queryFn: getSosPage }),
  head: () => ({
    meta: [
      { title: "SOS & safety" },
      {
        name: "description",
        content:
          "WORKMO's 24/7 emergency line (0700 112 911): when to trigger SOS, how the dispatch lifecycle works, the contributory SOS fund, safety protocols for workers abroad, and Kenyan consular contacts in 10 countries.",
      },
    ],
  }),
  component: () => <SosPage />,
});
