import { createFileRoute } from "@tanstack/react-router";
import "@/styles/pages/company.css";
import "@/styles/pages/modern-blocks.css";
import { CompanyPage } from "@/components/company/company-page";
import { getCompanyProfile, getPartnerEmployers } from "@/services/company.service";

export const Route = createFileRoute("/company")({
  /* Server prefetch through the same service layer + query keys the client hooks use (§11). */
  loader: ({ context }) =>
    Promise.all([
      context.queryClient.ensureQueryData({ queryKey: ["company", "profile"], queryFn: getCompanyProfile }),
      context.queryClient.ensureQueryData({ queryKey: ["employers", { abroad: true }], queryFn: getPartnerEmployers }),
    ]),
  head: () => ({
    meta: [
      { title: "Company" },
      {
        name: "description",
        content:
          "WORKMO Limited — a registered Kenyan work & finance company. NEA-licensed recruiter, CBK digital credit provider and ODPC-registered data controller with offices in Nairobi, Mombasa, Kisumu, Eldoret and Kakamega, 17 featured vetted employers abroad, published recruiter commissions and open careers.",
      },
    ],
  }),
  component: () => <CompanyPage />,
});
