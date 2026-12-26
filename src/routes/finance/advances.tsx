import { createFileRoute } from "@tanstack/react-router";
import { FinanceFrame } from "@/finance-dashboard/FinanceFrame";
import "@/job-dashboard/styles/pages/fin-advances.css";
import { AdvancesPage } from "@/job-dashboard/components/finance/advances-page";
import { getAdvancesBundle } from "@/job-dashboard/services/advances";

export const Route = createFileRoute("/finance/advances")({
  loader: () => getAdvancesBundle(),
  head: () => ({
    meta: [
      { title: "Advances & quick loans — WORKMO Finance" },
      {
        name: "description",
        content: "Salary advances, 1-month and 3-month quick loans, and emergency advances with instant eligibility scoring.",
      },
    ],
  }),
  component: FinanceAdvancesRoute,
});

function FinanceAdvancesRoute() {
  const bundle = Route.useLoaderData();
  return (
    <FinanceFrame>
      <AdvancesPage
        eligibility={bundle.eligibility}
        products={bundle.products}
        initialAdvances={bundle.advances}
        initialAutoDeduct={bundle.autoDeduct}
        guardrails={bundle.guardrails}
        boostItems={bundle.boostItems}
        utilizationChart={bundle.utilizationChart}
        initialAudit={bundle.audit}
        source={bundle.source}
        syncedAt={bundle.syncedAt}
      />
    </FinanceFrame>
  );
}
