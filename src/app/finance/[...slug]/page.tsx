import { notFound } from "next/navigation";
import FinanceLoader from "@/finance-dashboard/FinanceLoader";
const paths = new Set(["transactions", "repayment", "account", "advances", "wallet", "deposits", "withdrawals", "pay", "statements", "sos-fund", "linked", "communications", "notifications", "settings", "support"]);
export default async function FinanceSubroute({ params }: { params: Promise<{ slug: string[] }> }) {
  const { slug } = await params;
  if (slug.length !== 1 || !paths.has(slug[0])) notFound();
  return <FinanceLoader />;
}
