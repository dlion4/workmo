"use client";

/* Shown inside a dashboard when nobody is signed in on this browser. */

import Link from "@/components/ui/wm-link";
import { startDemoSession } from "@/lib/demo";

export function SignInGate() {
  return (
    <div className="wm-gate">
      <div className="wm-card wm-gate__card">
        <span className="wm-gate__icon" aria-hidden="true"><i className="bi bi-shield-lock" /></span>
        <h1 className="h4 mb-2">Sign in to open your dashboard</h1>
        <p className="text-secondary mb-4">
          Your jobs, applications and money live behind your sign-in. Use a demo account to explore without a phone number.
        </p>
        <div className="d-flex flex-column gap-2">
          <Link href="/auth/signin?demo=worker" className="wm-btn wm-btn--primary">
            Sign in with the demo worker <i className="bi bi-arrow-right" aria-hidden="true" />
          </Link>
          <button
            type="button"
            className="wm-btn wm-btn--outline"
            onClick={() => window.location.assign(startDemoSession("worker"))}
          >
            Continue as Oscar Kipkania (demo)
          </button>
        </div>
        <p className="text-secondary mt-3 mb-0" style={{ fontSize: "var(--fs-sm)" }}>
          New here? <Link href="/auth/signup">Create a free account</Link>
        </p>
      </div>
    </div>
  );
}
