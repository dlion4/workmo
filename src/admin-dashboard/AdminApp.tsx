"use client";

import { usePathname } from "next/navigation";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { RoleProvider, DataProvider } from "@/admin-dashboard/state/store";
import AdminShell from "@/admin-dashboard/components/AdminShell";
import { AdminCommandPage } from "@/admin-dashboard/pages/AdminCommandPage";
import AdminRecruiters from "@/admin-dashboard/pages/AdminRecruiters";
import AdminTeams from "@/admin-dashboard/pages/AdminTeams";
import AdminCompliance from "@/admin-dashboard/pages/AdminCompliance";
import AdminComms from "@/admin-dashboard/pages/AdminComms";
import AdminReports from "@/admin-dashboard/pages/AdminReports";
import AdminSettings from "@/admin-dashboard/pages/AdminSettings";
import AdminStub from "@/admin-dashboard/pages/AdminStub";
import { ToastProvider as CommandToastProvider } from "@/finance-dashboard/components/ToastProvider";

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 60_000, refetchOnWindowFocus: false, retry: false } },
});

const stubs: Record<string, { code: string; title: string; icon: string; desc: string }> = {
  clients: { code: "AD-2", title: "Clients", icon: "bi-people", desc: "Client records, member authority, corrections, locks and status control." },
  jobs: { code: "AD-3", title: "Jobs Management", icon: "bi-briefcase", desc: "Post, edit and close jobs across international and local feeds." },
  applications: { code: "AD-4", title: "Applications & Verification", icon: "bi-file-earmark-text", desc: "Review identity, employer legitimacy and verification queues." },
  contracts: { code: "AD-5", title: "Contracts Management", icon: "bi-file-earmark-lock", desc: "Coverage matrix, rates, eligibility and e-sign templates." },
  finance: { code: "AD-6", title: "Finance Overview", icon: "bi-cash-stack", desc: "Organisation disbursements, repayments, advances, commissions and reconciliation." },
  loans: { code: "AD-7", title: "Loans & Repayments", icon: "bi-bank2", desc: "Approve, disburse, restructure and review repayment models." },
  treasury: { code: "AD-8", title: "Wallet & Treasury", icon: "bi-safe2", desc: "Wallet pool, virtual accounts, payout channels and treasury controls." },
  sos: { code: "AD-9", title: "SOS Operations", icon: "bi-exclamation-octagon", desc: "Incident command, agent dispatch and emergency-fund claims." },
};
const pages: Record<string, React.ComponentType> = {
  recruiters: AdminRecruiters,
  teams: AdminTeams,
  compliance: AdminCompliance,
  comms: AdminComms,
  reports: AdminReports,
  settings: AdminSettings,
};

export default function AdminApp() {
  const pathname = usePathname();
  const slug = pathname.replace(/^\/admin\/?/, "").replace(/\/$/, "");
  const Page = pages[slug];
  const stub = stubs[slug];
  const content = !slug || slug === "index"
    ? <CommandToastProvider><AdminCommandPage /></CommandToastProvider>
    : Page ? <Page />
    : stub ? <AdminStub {...stub} />
    : <AdminStub code="404" title="Admin page not found" icon="bi-exclamation-circle" desc="This route is not part of the Admin dashboard preview." />;

  return <QueryClientProvider client={queryClient}><RoleProvider><DataProvider><AdminShell>{content}</AdminShell></DataProvider></RoleProvider></QueryClientProvider>;
}
