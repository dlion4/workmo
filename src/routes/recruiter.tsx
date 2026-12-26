import { createFileRoute, Outlet } from "@tanstack/react-router";
import "@/recruiter-dashboard/styles/rd-shared.css";
import "@/recruiter-dashboard/styles/pages/recr-onboard.css";
import "@/recruiter-dashboard/styles/pages/recr-command-center.css";
import "@/recruiter-dashboard/styles/pages/recr-recruits.css";
import "@/recruiter-dashboard/styles/pages/recr-wallet.css";
import "@/recruiter-dashboard/styles/pages/recr-referrals.css";
import "@/recruiter-dashboard/styles/pages/recr-logs.css";
import "@/recruiter-dashboard/styles/pages/recr-communications.css";
import "@/recruiter-dashboard/styles/pages/recr-support.css";
import "@/recruiter-dashboard/styles/pages/recr-settings.css";

export const Route = createFileRoute("/recruiter")({
  component: () => <Outlet />,
});
