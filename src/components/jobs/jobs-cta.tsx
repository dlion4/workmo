"use client";

/* H-5 S8 — CTA: "Apply →" routes to signup prefilled with the chosen job. */

import Link from "@/components/ui/wm-link";
import { Reveal } from "@/components/ui/reveal";

interface JobsCtaProps {
  /** the job the visitor last acted on (preview/apply), if any */
  lastJob?: { id: string; title: string } | null;
}

export function JobsCta({ lastJob }: JobsCtaProps) {
  const signup = lastJob ? `/auth/signup?job=${encodeURIComponent(lastJob.id)}&title=${encodeURIComponent(lastJob.title)}` : "/auth/signup?intent=jobs";
  return (
    <section className="wm-cta" aria-labelledby="jobs-cta-heading">
      <div className="container">
        <Reveal className="wm-cta__inner text-center">
          <span className="wm-label" style={{ color: "var(--text-on-navy-muted)" }}>Free to apply</span>
          <h2 id="jobs-cta-heading" className="mt-2 mb-2" style={{ fontSize: "var(--fs-h1)", color: "var(--text-on-navy)" }}>
            {lastJob ? `Apply for ${lastJob.title}` : "Ready to apply?"}
          </h2>
          <p className="mx-auto mb-4" style={{ maxWidth: 560, color: "var(--text-on-navy-muted)" }}>
            Create your free WORKMO account — the job is saved to your JobBag, you pick a financing contract, and we
            cover the upfront costs.
          </p>
          <div className="d-flex flex-wrap justify-content-center gap-2">
            <Link href={signup} className="wm-btn wm-btn--accent wm-btn--lg">
              Apply <i className="bi bi-arrow-right" aria-hidden="true" />
            </Link>
            <Link href="/contracts" className="wm-btn wm-btn--lg wm-cta__ghost">
              See the contracts <i className="bi bi-arrow-right" aria-hidden="true" />
            </Link>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
