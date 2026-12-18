"use client";

/* AuthShell — shared chrome for A-1…A-8: top bar (logo → /), optional 4-step
   indicator (You · Verify · Onboard · Dashboard), a form column, and an optional
   navy trust aside. `wide` drops the aside for the onboarding wizard. */

import Link from "@/components/ui/wm-link";
import type { ReactNode } from "react";
import { enterDelay } from "@/components/ui/enter";
import { DemoNavigator } from "@/components/auth/demo-nav";

const STEPS = [
  { id: "you", label: "You", icon: "bi-person-plus" },
  { id: "verify", label: "Verify", icon: "bi-shield-check" },
  { id: "onboard", label: "Onboard", icon: "bi-list-check" },
  { id: "dashboard", label: "Dashboard", icon: "bi-grid-1x2" },
];

export function StepIndicator({ current }: { current: number }) {
  return (
    <ol className="wm-steps-auth" aria-label={`Step ${current + 1} of ${STEPS.length}`}>
      {STEPS.map((s, i) => (
        <li key={s.id} aria-current={i === current ? "step" : undefined} className={i === current ? "is-current" : i < current ? "is-done" : ""}>
          <span className="wm-steps-auth__dot" aria-hidden="true">
            <i className={`bi ${i < current ? "bi-check-lg" : s.icon}`} />
          </span>
          <span className="wm-steps-auth__label">{s.label}</span>
          {i < STEPS.length - 1 ? <span className="wm-steps-auth__line" aria-hidden="true" /> : null}
        </li>
      ))}
    </ol>
  );
}

const TRUST = [
  { icon: "bi-shield-lock", title: "KYC before any money", body: "National ID or passport verified before a single shilling is financed." },
  { icon: "bi-cash-coin", title: "Free to start", body: "No card, no fee. You only repay a financed contract after your first salary." },
  { icon: "bi-telephone-inbound-fill", title: "SOS 0700 112 911", body: "A named agent, 24/7, once you are a member — on every dashboard." },
];

/** privacy · terms · SOS · contact — the legal/support footer used by A-2, A-4, A-5 */
export function AuthLegalLinks() {
  return (
    <nav className="wm-auth-legal" aria-label="Legal and support">
      <Link href="/policies">Privacy</Link>
      <span aria-hidden="true">·</span>
      <Link href="/terms">Terms</Link>
      <span aria-hidden="true">·</span>
      <Link href="/sos">SOS & safety</Link>
      <span aria-hidden="true">·</span>
      <Link href="/contact">Contact</Link>
    </nav>
  );
}

interface AuthShellProps {
  step?: number;
  pageClass?: string;
  title: ReactNode;
  sub?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  wide?: boolean;
  topRight?: ReactNode;
}

export function AuthShell({ step, pageClass = "", title, sub, children, footer, wide = false, topRight }: AuthShellProps) {
  return (
    <div className={`wm-page page-auth ${pageClass}`.trim()}>
      <header className="wm-auth-top">
        <div className="container d-flex align-items-center justify-content-between py-2 gap-3">
          <Link href="/" className="wm-nav__brand" aria-label="WORKMO home">
            <span className="wm-nav__logo" aria-hidden="true"><i className="bi bi-briefcase-fill" /></span>
            <span className="wm-nav__word">WORKMO</span>
          </Link>
          <span className="text-secondary text-end" style={{ fontSize: "var(--fs-sm)" }}>
            {topRight ?? (
              <>
                Have an account?{" "}
                <Link href="/auth/signin" className="fw-semibold" style={{ color: "var(--brand-primary)" }}>
                  Sign in <i className="bi bi-arrow-right" aria-hidden="true" />
                </Link>
              </>
            )}
          </span>
        </div>
      </header>

      <main className="container py-4 py-lg-5">
        <div className="row g-4 g-lg-5 align-items-start">
          <div className={wide ? "col-12" : "col-12 col-lg-7 col-xl-6"}>
            {step !== undefined ? (
              <div className="wm-enter" style={enterDelay(0)}>
                <StepIndicator current={step} />
              </div>
            ) : null}
            <h1 className="wm-auth-title wm-enter" style={enterDelay(1)}>{title}</h1>
            {sub ? <p className="wm-auth-sub wm-enter" style={enterDelay(2)}>{sub}</p> : null}
            <div className="wm-enter" style={enterDelay(3)}>{children}</div>
            {footer ? <div className="wm-auth-foot">{footer}</div> : null}
          </div>

          {wide ? null : (
            <div className="col-12 col-lg-5 col-xl-6 d-none d-lg-block">
              <aside className="wm-auth-aside wm-enter" style={enterDelay(2)} aria-label="Why WORKMO">
                <h2 className="h4">The safe bridge to a job</h2>
                <p>
                  WORKMO covers the upfront costs — visa, passport, medical, ticket, training — and you repay once you are
                  earning. 10,000+ workers placed across 38 countries.
                </p>
                <ul>
                  {TRUST.map((t) => (
                    <li key={t.title}>
                      <span className="wm-auth-aside__icon" aria-hidden="true"><i className={`bi ${t.icon}`} /></span>
                      <div>
                        <div className="fw-semibold">{t.title}</div>
                        <div>{t.body}</div>
                      </div>
                    </li>
                  ))}
                </ul>
                <div className="wm-auth-aside__foot">
                  <i className="bi bi-geo-alt-fill me-1" aria-hidden="true" /> Nairobi · Mombasa · Kisumu · Eldoret · Kakamega
                </div>
              </aside>
            </div>
          )}
        </div>
        <div className="mt-4"><DemoNavigator /></div>
      </main>
    </div>
  );
}
