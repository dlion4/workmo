import { createFileRoute } from "@tanstack/react-router";
import { Suspense } from "react";
import AdminLoader from "@/admin-dashboard/AdminLoader";

export const Route = createFileRoute("/admin/")({
  head: () => ({ meta: [{ title: "Admin Command Center" }] }),
  component: AdminDashboardPage,
});

function AdminDashboardPage() {
  return (
    <Suspense fallback={<div className="admin-loading">Loading Admin…</div>}>
      <AdminLoader />
    </Suspense>
  );
}
