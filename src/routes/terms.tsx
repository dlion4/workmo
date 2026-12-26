import { createFileRoute } from "@tanstack/react-router";
import "@/styles/pages/terms.css";
import { TermsPage } from "@/components/terms/terms-page";
import { getTermsPage } from "@/services/terms.service";

export const Route = createFileRoute("/terms")({
  loader: ({ context }) =>
    context.queryClient.ensureQueryData({ queryKey: ["terms", "page"], queryFn: getTermsPage }),
  head: () => ({
    meta: [
      { title: "Terms of service" },
      {
        name: "description",
        content:
          "WORKMO Terms of Service v2.1 — eligibility and accounts, Work-Now-Pay-Later financing and repayment, recruiter commissions, employer and sponsor terms, and suspension and termination. Governed by the laws of Kenya.",
      },
    ],
  }),
  component: () => <TermsPage />,
});
