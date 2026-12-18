import type { Metadata } from "next";
import "@/styles/pages/auth-signup.css";
import { AuthShell } from "@/components/auth/auth-shell";
import { SignupForm } from "@/components/auth/signup-form";
import type { SignupContext } from "@/data/auth";

export const metadata: Metadata = {
  title: "Sign up",
  description:
    "Create your free WORKMO account in about two minutes — name, phone, county and dashboard intent. KYC and OTP follow, then onboarding. No card, no fee.",
};

/* The URL can prefill intent + context: /auth/signup?intent=recruiter,
   ?job=WM-JOB-0001&title=…, ?contract=half-half, ?service=…, ?next=/finance/… */
export const dynamic = "force-dynamic";

export default async function SignupRoute({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const raw = await searchParams;
  const str = (k: string) => (Array.isArray(raw[k]) ? raw[k][0] : raw[k]) ?? "";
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
