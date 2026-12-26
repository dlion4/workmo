"use client";

/* Demo navigator — one place to jump between every auth page and every
   dashboard. Dashboard buttons sign in as the matching demo account (session
   written to this browser only). The sign-in link pre-fills the credentials. */

import { useRouter } from "@/compat/navigation";
import Link from "@/components/ui/wm-link";
import { useToast } from "@/components/providers";
import { demoAccount, startDemoSession } from "@/lib/demo";
import type { Role } from "@/data/members";

const AUTH_PAGES = [
  { code: "A-1", label: "Sign up", href: "/auth/signup" },
  { code: "A-2", label: "Sign in", href: "/auth/signin" },
  { code: "A-3", label: "Onboarding", href: "/auth/onboard" },
  { code: "A-4", label: "Choose dashboard", href: "/auth/choose-dashboard" },
  { code: "A-5", label: "Forgot password", href: "/auth/forgot-password" },
  { code: "A-6", label: "Reset password", href: "/auth/reset-password" },
  { code: "A-7", label: "Verify OTP", href: "/auth/verify-otp" },
  { code: "A-8", label: "2FA & wallet PIN", href: "/auth/2fa" },
];

const DASHBOARDS: { role: Role; label: string; target: string; icon: string }[] = [
  { role: "worker", label: "Jobs & Services", target: "/app", icon: "bi-briefcase" },
  { role: "worker", label: "Financial", target: "/finance", icon: "bi-wallet2" },
  { role: "recruiter", label: "Recruiter", target: "/recruiter", icon: "bi-people" },
  { role: "staff", label: "Admin", target: "/admin", icon: "bi-shield-lock" },
];

export function DemoNavigator({ compact = false }: { compact?: boolean }) {
  const router = useRouter();
  const toast = useToast();

  const go = (role: Role, target: string) => {
    startDemoSession(role);
    toast.push({
      variant: "sim",
      title: `Signed in as ${demoAccount(role).name} — demo`,
      body: `Opening ${target}. Demo session only, kept in this browser.`,
    });
    router.push(target);
  };

  return (
    <details className="wm-demo-nav" open={!compact}>
      <summary className="wm-demo-nav__summary">
        <i className="bi bi-compass" aria-hidden="true" /> Demo navigator · auth pages &amp; dashboards
      </summary>
      <div className="wm-demo-nav__body">
        <div className="wm-label">Auth pages</div>
        <ul className="wm-demo-nav__list">
          {AUTH_PAGES.map((p) => (
            <li key={p.href}>
              <Link href={p.href} className="wm-demo-nav__link">
                <span className="wm-num wm-demo-nav__code">{p.code}</span> {p.label}
              </Link>
            </li>
          ))}
        </ul>

        <div className="wm-label mt-3">Dashboards · demo sign-in</div>
        <div className="wm-demo-nav__btns">
          {DASHBOARDS.map((d) => (
            <button key={d.label} type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => go(d.role, d.target)}>
              <i className={`bi ${d.icon}`} aria-hidden="true" /> {d.label}
              <span className="wm-demo-nav__who">{demoAccount(d.role).name}</span>
            </button>
          ))}
        </div>

        <Link href="/auth/signin?demo=worker" className="wm-demo-nav__link mt-3">
          Sign in with pre-filled demo credentials <i className="bi bi-arrow-right" aria-hidden="true" />
        </Link>
      </div>
    </details>
  );
}
