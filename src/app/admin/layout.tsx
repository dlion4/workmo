import "@/admin-dashboard/styles/tokens.css";
import "@/admin-dashboard/styles/shell.css";
import "@/admin-dashboard/styles/pages/admin-command-center.css";
import "@/admin-dashboard/styles/pages/admin-recruiters.css";
import "@/admin-dashboard/styles/pages/admin-teams.css";
import "@/admin-dashboard/styles/pages/admin-compliance.css";
import "@/admin-dashboard/styles/pages/admin-comms.css";
import "@/admin-dashboard/styles/pages/admin-reports.css";
import "@/admin-dashboard/styles/pages/admin-settings.css";
import type { ReactNode } from "react";

export default function AdminLayout({ children }: { children: ReactNode }) {
  return children;
}
