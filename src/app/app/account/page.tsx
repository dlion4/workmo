import type { Metadata } from "next";
import { JobsShell } from "@/components/dashboard/jobs-shell";
import { ImportedDashboard } from "@/job-dashboard/components/imported-dashboard";
import "@/job-dashboard/styles/pages/app-account.css";
import { AccountPage } from "@/job-dashboard/components/account/account-page";
import { getAccountBundle } from "@/job-dashboard/services/account";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Account & identity · WORKMO Jobs",
  description: "Manage your worker identity, KYC, employment profile and admin-gated payment routing.",
};

export default async function AccountRoute() {
  const account = await getAccountBundle();
  return (
    <JobsShell active="account" pageClass="page-imported-dashboard">
      <ImportedDashboard>
    <AccountPage
      initialProfile={account.profile}
      requests={account.requests}
      audit={account.audit}
      consent={account.consent}
      source={account.source}
    />
      </ImportedDashboard>
    </JobsShell>
  );
}
