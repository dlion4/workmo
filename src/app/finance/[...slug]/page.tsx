import { notFound } from "next/navigation";
import FinanceLoader from "@/finance-dashboard/FinanceLoader";
// Keep each original archive stylesheet as a separate, statically routed asset.
// Every sheet is scoped to its own .page-fin-* root class, so loading the route
// bundle cannot leak page rules into home, auth, or Jobs.
import "@/finance-dashboard/styles/pages/fin-withdrawals.css";
import "@/finance-dashboard/styles/pages/fin-pay.css";
import "@/finance-dashboard/styles/pages/fin-linked.css";
import "@/finance-dashboard/styles/pages/fin-communications.css";
import "@/finance-dashboard/styles/pages/fin-notifications.css";
import "@/finance-dashboard/styles/pages/fin-settings.css";
import "@/finance-dashboard/styles/pages/fin-support.css";
import "@/finance-dashboard/styles/pages/fin-statements.css";
import "@/finance-dashboard/styles/pages/fin-sos-fund.css";
const paths = new Set(["transactions", "repayment", "account", "advances", "wallet", "deposits", "withdrawals", "pay", "statements", "sos-fund", "linked", "communications", "notifications", "settings", "support"]);
export default async function FinanceSubroute({ params }: { params: Promise<{ slug: string[] }> }) {
  const { slug } = await params;
  if (slug.length !== 1 || !paths.has(slug[0])) notFound();
  return <FinanceLoader />;
}
