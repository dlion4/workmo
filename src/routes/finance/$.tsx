import { createFileRoute, notFound } from "@tanstack/react-router";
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

export const Route = createFileRoute("/finance/$")({
  beforeLoad: ({ params }) => {
    const slug = params._splat ?? "";
    if (slug.includes("/") || !paths.has(slug)) throw notFound();
  },
  component: () => <FinanceLoader />,
});
