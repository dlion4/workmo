import { createFileRoute } from "@tanstack/react-router";
import "@/styles/pages/auth-signup.css";
import { AuthShell } from "@/components/auth/auth-shell";
import { SignupForm } from "@/components/auth/signup-form";
import type { SignupContext } from "@/data/auth";

/* The URL can prefill intent + context: /auth/signup?intent=recruiter,
   ?job=WM-JOB-0001&title=…, ?contract=half-half, ?service=…, ?next=/finance/… */

export const Route = createFileRoute("/auth/signup")({
  validateSearch: (search): Record<string, string | string[] | undefined> =>
    search as Record<string, string | string[] | undefined>,
  head: () => ({
    meta: [
      { title: "Sign up" },
      {
        name: "description",
        content:
          "Create your free WORKMO account in about two minutes — name, phone, county and dashboard intent. KYC and OTP follow, then onboarding. No card, no fee.",
      },
    ],
  }),
  component: SignupRoute,
});

function SignupRoute() {
  const raw = Route.useSearch();
  const str = (k: string) => {
    const v = raw[k];
    return (Array.isArray(v) ? v[0] : (v as string)) ?? "";
  };
  const ctx: SignupContext = {
    intent: str("intent") || undefined,
    job: str("job") || undefined,
    contract: str("contract") || undefined,
    service: str("service") || undefined,
    serviceLevel: str("service-level") || undefined,
    terms: str("terms") || undefined,
    next: str("next") || undefined,
  };

  return (
    <AuthShell
      step={0}
      pageClass="page-auth-signup"
      title="Create your WORKMO account"
      sub="Two minutes, no card, no fee. We text a sign-in code to your phone, then walk you through onboarding."
      footer={
        <span>
          Already registered?{" "}
          <a href="/auth/signin" className="fw-semibold" style={{ color: "var(--brand-primary)" }}>
            Sign in <i className="bi bi-arrow-right" aria-hidden="true" />
          </a>
        </span>
      }
    >
      <SignupForm ctx={ctx} />
    </AuthShell>
  );
}
