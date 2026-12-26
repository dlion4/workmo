import { createFileRoute, Outlet } from "@tanstack/react-router";
import "@/admin-dashboard/styles/tokens.css";
import "@/admin-dashboard/styles/shell.css";
import "@/admin-dashboard/styles/pages/admin-recruiters.css";
import "@/admin-dashboard/styles/pages/admin-teams.css";
import "@/admin-dashboard/styles/pages/admin-compliance.css";
import "@/admin-dashboard/styles/pages/admin-comms.css";
import "@/admin-dashboard/styles/pages/admin-reports.css";
import "@/admin-dashboard/styles/pages/admin-settings.css";
// AD-1..AD-8 — original zip styles. Shared sheet (scoped under .ad-orig) first,
// then each page's own stylesheet (each rooted at its .page-admin-* class, so
// every page is styled only by its own file — no cross-page clashes).
import "@/admin-dashboard/ad/styles/ad-shared.css";
import "@/admin-dashboard/ad/styles/pages/admin-command-center.css";
import "@/admin-dashboard/ad/styles/pages/admin-clients.css";
import "@/admin-dashboard/ad/styles/pages/admin-jobs.css";
import "@/admin-dashboard/ad/styles/pages/admin-applications.css";
import "@/admin-dashboard/ad/styles/pages/admin-contracts.css";
import "@/admin-dashboard/ad/styles/pages/admin-finance.css";
import "@/admin-dashboard/ad/styles/pages/admin-loans.css";
import "@/admin-dashboard/ad/styles/pages/admin-treasury.css";
import "@/admin-dashboard/ad/styles/pages/admin-sos.css";

export const Route = createFileRoute("/admin")({
  component: () => <Outlet />,
});
