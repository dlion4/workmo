import { createFileRoute } from "@tanstack/react-router";
import { JobsShell } from "@/components/dashboard/jobs-shell";
import { ImportedDashboard } from "@/job-dashboard/components/imported-dashboard";
import "@/job-dashboard/styles/pages/app-account.css";
import { AccountPage } from "@/job-dashboard/components/account/account-page";
import { getAccountBundle } from "@/job-dashboard/services/account";

export const Route = createFileRoute("/app/account")({
  loader: () => getAccountBundle(),
  head: () => ({
    meta: [
      { title: "Account & identity · WORKMO Jobs" },
      { name: "description", content: "Manage your worker identity, KYC, employment profile and admin-gated payment routing." },
    ],
  }),
  component: AccountRoute,
});

function AccountRoute() {
  const account = Route.useLoaderData();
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
