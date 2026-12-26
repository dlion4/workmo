import { createFileRoute } from "@tanstack/react-router";
import "@/styles/pages/auth-choose-dashboard.css";
import Link from "@/components/ui/wm-link";
import { AuthShell } from "@/components/auth/auth-shell";
import { ChooseDashboard } from "@/components/auth/choose-dashboard";

export const Route = createFileRoute("/auth/choose-dashboard")({
  head: () => ({
    meta: [
      { title: "Choose your dashboard" },
      {
        name: "description",
        content:
          "Pick the dashboard you enter first: Jobs & Services, Financial, Recruiter or Admin. You can switch any time from the top bar.",
      },
    ],
  }),
  component: ChooseDashboardRoute,
});

function ChooseDashboardRoute() {
  return (
    <AuthShell
      step={3}
      wide
      pageClass="page-auth-choose-dashboard"
      title="Where do you want to start?"
      sub="Jobs & Services is the default. Your role decides which dashboards you can enter."
      topRight={
        <Link href="/contact" className="fw-semibold" style={{ color: "var(--brand-primary)" }}>
          Support
        </Link>
      }
    >
      <ChooseDashboard />
    </AuthShell>
  );
}
