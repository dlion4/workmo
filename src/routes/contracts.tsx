import { createFileRoute } from "@tanstack/react-router";
import "@/styles/pages/contracts.css";
import "@/styles/pages/modern-blocks.css";
import { ContractsPage } from "@/components/contracts/contracts-page";
import { getContractsPage } from "@/services/contracts-page.service";

export const Route = createFileRoute("/contracts")({
  loader: ({ context }) =>
    context.queryClient.ensureQueryData({ queryKey: ["contracts", "page"], queryFn: getContractsPage }),
  head: () => ({
    meta: [
      { title: "Financing contracts" },
      {
        name: "description",
        content:
          "WORKMO's Work-Now-Pay-Later contracts — Total Cover, Half-Half, Customizable, User-Covers-All, Sponsored, Endowment and Local First-Month-Cover — with exactly what we cover, repayment models, eligibility checks and FAQ.",
      },
    ],
  }),
  component: () => <ContractsPage />,
});
