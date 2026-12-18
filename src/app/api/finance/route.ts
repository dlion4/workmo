import { getFinanceBundle } from "@/job-dashboard/services/finance";

export const dynamic = "force-dynamic";

export async function GET() {
  const bundle = await getFinanceBundle();
  return Response.json({
    ok: true,
    source: bundle.source,
    summary: bundle.summary,
    loans: bundle.loans.length,
    transactions: bundle.transactions.length,
    alerts: bundle.alerts.length,
    wallet: bundle.wallet,
    virtual: bundle.virtual,
  });
}
