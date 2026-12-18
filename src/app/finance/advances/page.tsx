import { FinanceFrame } from "@/finance-dashboard/FinanceFrame";
import type { Metadata } from "next";
import "@/job-dashboard/styles/pages/fin-advances.css";
import { AdvancesPage } from "@/job-dashboard/components/finance/advances-page";
import { getAdvancesBundle } from "@/job-dashboard/services/advances";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Advances & quick loans — WORKMO Finance",
  description: "Salary advances, 1-month and 3-month quick loans, and emergency advances with instant eligibility scoring.",
};

export default async function FinanceAdvancesRoute() {
  const bundle = await getAdvancesBundle();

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
