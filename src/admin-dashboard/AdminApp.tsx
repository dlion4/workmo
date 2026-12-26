"use client";

import { usePathname } from "@/compat/navigation";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { RoleProvider, DataProvider } from "@/admin-dashboard/state/store";
import AdminShell from "@/admin-dashboard/components/AdminShell";
// AD-1..AD-8: original zip pages (super-admin-command-center (Ad1-AD8).zip),
// rendered inside the .ad-orig scoping host with the zip's overlay system.
import { AdHost, type AdPageProps } from "@/admin-dashboard/ad/AdHost";
import { AdminCommandCenterPage } from "@/admin-dashboard/ad/pages/AdminCommandCenterPage";
import { AdminClientsPage } from "@/admin-dashboard/ad/pages/AdminClientsPage";
import { AdminJobsPage } from "@/admin-dashboard/ad/pages/AdminJobsPage";
import { AdminApplicationsPage } from "@/admin-dashboard/ad/pages/AdminApplicationsPage";
import { AdminContractsPage } from "@/admin-dashboard/ad/pages/AdminContractsPage";
import { AdminFinancePage } from "@/admin-dashboard/ad/pages/AdminFinancePage";
import { AdminLoansPage } from "@/admin-dashboard/ad/pages/AdminLoansPage";
import { AdminTreasuryPage } from "@/admin-dashboard/ad/pages/AdminTreasuryPage";
import { AdminSosPage } from "@/admin-dashboard/ad/pages/AdminSosPage";
import AdminRecruiters from "@/admin-dashboard/pages/AdminRecruiters";
import AdminTeams from "@/admin-dashboard/pages/AdminTeams";
import AdminCompliance from "@/admin-dashboard/pages/AdminCompliance";
import AdminComms from "@/admin-dashboard/pages/AdminComms";
import AdminReports from "@/admin-dashboard/pages/AdminReports";
import AdminSettings from "@/admin-dashboard/pages/AdminSettings";
import AdminStub from "@/admin-dashboard/pages/AdminStub";
import { ToastProvider } from "@/admin-dashboard/components/ui";

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 60_000, refetchOnWindowFocus: false, retry: false } },
});

const pages: Record<string, React.ComponentType> = {
  recruiters: AdminRecruiters,
  teams: AdminTeams,
  compliance: AdminCompliance,
  comms: AdminComms,
  reports: AdminReports,
  settings: AdminSettings,
};
// AD-1..AD-8 (zip originals). "" covers /admin and /admin/index.
const adPages: Record<string, React.ComponentType<AdPageProps>> = {
  "": AdminCommandCenterPage,
  clients: AdminClientsPage,
  jobs: AdminJobsPage,
  applications: AdminApplicationsPage,
  contracts: AdminContractsPage,
  finance: AdminFinancePage,
  loans: AdminLoansPage,
  treasury: AdminTreasuryPage,
  sos: AdminSosPage, // AD-9 — built in the zip's design language (no AD-9 existed in any zip)
};

export default function AdminApp() {
  const pathname = usePathname();
  const slug = pathname.replace(/^\/admin\/?/, "").replace(/\/$/, "");
  const adKey = !slug || slug === "index" ? "" : slug;
  const AdPage = adPages[adKey];
  const Page = pages[slug];
  const content = AdPage
    ? <AdHost page={AdPage} />
    : Page ? <Page />
    : <AdminStub code="404" title="Admin page not found" icon="bi-exclamation-circle" desc="This route is not part of the Admin dashboard preview." />;

  return (
    <QueryClientProvider client={queryClient}>
      <RoleProvider>
        <DataProvider>
          {/* Admin UI toasts (components/ui useToast) must wrap the shell —
              AdminShell and every admin page consume this context. */}
          <ToastProvider>
            <AdminShell>{content}</AdminShell>
          </ToastProvider>
        </DataProvider>
      </RoleProvider>
    </QueryClientProvider>
  );
}
