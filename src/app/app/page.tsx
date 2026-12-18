import type { Metadata } from "next";
import "@/styles/pages/app-command-center.css";
import { JobsShell } from "@/components/dashboard/jobs-shell";
import { CommandCenterPage } from "@/components/app-command/cc-page";

export const metadata: Metadata = {
  title: "Command center",
  description: "Your Jobs & Services command center: applications, saved jobs, documents, finance and alerts in one place.",
};

export default function CommandCenterRoute() {
  return (
    <JobsShell active="command" pageClass="page-app-command-center">
      <CommandCenterPage />
    </JobsShell>
  );
}
