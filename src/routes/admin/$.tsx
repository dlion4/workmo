import { createFileRoute, notFound } from "@tanstack/react-router";
import { Suspense } from "react";
import AdminLoader from "@/admin-dashboard/AdminLoader";

const routes = new Set([
  "clients", "jobs", "applications", "contracts", "finance", "loans", "treasury", "sos",
  "recruiters", "teams", "compliance", "comms", "reports", "settings",
]);

export const Route = createFileRoute("/admin/$")({
  beforeLoad: ({ params }) => {
    const slug = params._splat ?? "";
    if (slug.includes("/") || !routes.has(slug)) throw notFound();
  },
  component: AdminSubroute,
});

function AdminSubroute() {
  return (
    <Suspense fallback={<div className="admin-loading">Loading Admin…</div>}>
      <AdminLoader />
    </Suspense>
  );
}
