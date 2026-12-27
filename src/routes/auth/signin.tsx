import { createFileRoute } from "@tanstack/react-router";
import "@/styles/pages/auth-signin.css";
import Link from "@/components/ui/wm-link";
import { AuthShell, AuthLegalLinks } from "@/components/auth/auth-shell";
import { SigninForm } from "@/components/auth/signin-form";

export const Route = createFileRoute("/auth/signin")({
  head: () => ({
    meta: [
      { title: "Sign in" },
      {
        name: "description",
        content:
          "Sign in to WORKMO five ways: password, PIN + OTP, instant code, passkey or social. You land on the dashboard for your role — Jobs & Services, Financial, Recruiter or Admin.",
      },
    ],
  }),
  component: SigninRoute,
});

function SigninRoute() {
  return (
    <AuthShell
      pageClass="page-auth-signin"
      title="Welcome back to WORKMO."
      sub="Five ways in — password, PIN + OTP, instant code, passkey or social. You land on the dashboard for your role."
      topRight={
        <>
          New here?{" "}
          <Link href="/auth/signup" className="fw-semibold" style={{ color: "var(--brand-primary)" }}>
            Create a free account
          </Link>
        </>
      }
      footer={<AuthLegalLinks />}
    >
      <SigninForm />
    </AuthShell>
  );
}
