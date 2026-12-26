import { createFileRoute } from "@tanstack/react-router";
import "@/styles/pages/auth-forgot.css";
import Link from "@/components/ui/wm-link";
import { AuthShell, AuthLegalLinks } from "@/components/auth/auth-shell";
import { ForgotForm } from "@/components/auth/forgot-form";

export const Route = createFileRoute("/auth/forgot-password")({
  head: () => ({
    meta: [
      { title: "Forgot password" },
      { name: "description", content: "Reset your WORKMO password with a one-time code by SMS, WhatsApp or email." },
    ],
  }),
  component: ForgotRoute,
});

function ForgotRoute() {
  return (
    <AuthShell
      pageClass="page-auth-forgot"
      title="Reset your password"
      sub="Tell us which number or email you use. We send a one-time code so only you can set a new password."
      topRight={
        <>
          Remember it?{" "}
          <Link href="/auth/signin" className="fw-semibold" style={{ color: "var(--brand-primary)" }}>
            Sign in <span aria-hidden="true">→</span>
          </Link>
        </>
      }
      footer={
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
          <span>
            Remember it?{" "}
            <Link href="/auth/signin" className="fw-semibold" style={{ color: "var(--brand-primary)" }}>
              Sign in
            </Link>
          </span>
          <AuthLegalLinks />
        </div>
      }
    >
      <ForgotForm />
    </AuthShell>
  );
}
