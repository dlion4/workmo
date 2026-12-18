import { notFound } from "next/navigation";
import { Suspense } from "react";
import AdminLoader from "@/admin-dashboard/AdminLoader";

const routes = new Set([
  "clients", "jobs", "applications", "contracts", "finance", "loans", "treasury", "sos",
  "recruiters", "teams", "compliance", "comms", "reports", "settings",
]);

export default async function AdminSubroute({ params }: { params: Promise<{ slug: string[] }> }) {
  const { slug } = await params;
  if (slug.length !== 1 || !routes.has(slug[0])) notFound();
  return <Suspense fallback={<div className="admin-loading">Loading Admin…</div>}><AdminLoader /></Suspense>;
}
