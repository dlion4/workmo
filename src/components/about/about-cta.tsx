"use client";

/* H-2 S7 — CTA: "Meet the company →" /company · "See services →" /services. */

import Link from "@/components/ui/wm-link";
import { Reveal } from "@/components/ui/reveal";

export function AboutCta() {
  return (
    <section className="wm-cta" aria-labelledby="about-cta-heading">
      <div className="container">
        <Reveal className="wm-cta__inner text-center">
          <span className="wm-label" style={{ color: "var(--text-on-navy-muted)" }}>The story continues</span>
          <h2 id="about-cta-heading" className="mt-2 mb-2" style={{ fontSize: "var(--fs-h1)", color: "var(--text-on-navy)" }}>
            Like what you've read?
          </h2>
          <p className="mx-auto mb-4" style={{ maxWidth: 560, color: "var(--text-on-navy-muted)" }}>
            Go deeper on the company and the rails we run on — or jump straight to the services and contracts that
            make the model work.
          </p>
          <div className="d-flex flex-wrap justify-content-center gap-2">
            <Link href="/company" className="wm-btn wm-btn--accent wm-btn--lg">
              <i className="bi bi-building" aria-hidden="true" /> Meet the company
            </Link>
            <Link href="/services" className="wm-btn wm-btn--lg wm-cta__ghost">
              See services <i className="bi bi-arrow-right" aria-hidden="true" />
            </Link>
            <Link href="/jobs" className="wm-btn wm-btn--lg wm-cta__ghost">
              Browse jobs <i className="bi bi-arrow-right" aria-hidden="true" />
            </Link>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
