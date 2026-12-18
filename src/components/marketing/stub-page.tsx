/* StubPage — tiny designed placeholder for routes built in later steps.
   Never a 404, never blank: names the page + step and links home. */

import Link from "@/components/ui/wm-link";

interface StubPageProps {
  pageClass: string;       // e.g. "page-about"
  code: string;            // e.g. "H-2"
  title: string;
  blurb: string;
  icon: string;
}

export function StubPage({ pageClass, code, title, blurb, icon }: StubPageProps) {
  return (
    <div className={`wm-page ${pageClass}`}>
      <div className="container d-flex flex-column align-items-center justify-content-center text-center" style={{ minHeight: "72vh", padding: "var(--space-7) 0" }}>
        <span className="wm-avatar wm-avatar--primary mb-3" style={{ width: 64, height: 64, fontSize: "1.5rem" }} aria-hidden="true">
          <i className={`bi ${icon}`} />
        </span>
        <span className="wm-chip wm-chip--info mb-3">{code} · opens in a later build step</span>
        <h1 className="display-6 mb-2">{title}</h1>
        <p className="text-secondary mb-4" style={{ maxWidth: 520 }}>
          {blurb}
        </p>
        <div className="d-flex flex-wrap gap-2 justify-content-center">
          <Link href="/" className="wm-btn wm-btn--primary">
            <i className="bi bi-arrow-left" aria-hidden="true" /> Back to home
          </Link>
          <Link href="/jobs" className="wm-btn wm-btn--outline">
            <i className="bi bi-briefcase" aria-hidden="true" /> Browse jobs
          </Link>
          <Link href="/auth/signup" className="wm-btn wm-btn--accent">
            Get started <i className="bi bi-arrow-right" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  );
}
