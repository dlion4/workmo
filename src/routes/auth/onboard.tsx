import { createFileRoute } from "@tanstack/react-router";
import "@/styles/pages/auth-onboard.css";
import Link from "@/components/ui/wm-link";
import { AuthShell } from "@/components/auth/auth-shell";
import { OnboardWizard } from "@/components/auth/onboard-wizard";

export const Route = createFileRoute("/auth/onboard")({
  head: () => ({
    meta: [
      { title: "Finish your profile" },
      {
        name: "description",
        content:
          "Nine short steps: identity and KYC, contact, job preferences, skills, documents, contract preference, repayment, references and review. Saved as you go.",
      },
    ],
  }),
  component: OnboardRoute,
});

function OnboardRoute() {
  return (
    <AuthShell
      step={2}
      wide
      pageClass="page-auth-onboard"
      title="Finish your profile"
      sub="Nine short steps. Everything saves as you go, and you can stop and resume any time."
      topRight={
        <Link href="/contact" className="fw-semibold" style={{ color: "var(--brand-primary)" }}>
          Need help? Contact us
        </Link>
      }
    >
      <OnboardWizard />
    </AuthShell>
  );
}
