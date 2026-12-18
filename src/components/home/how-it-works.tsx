"use client";

/* H-1 S3 — HOW IT WORKS: 4-step os-draw flow + terminal "repay when earning" node. */

import Link from "@/components/ui/wm-link";
import type { HowStep } from "@/types";
import { Reveal } from "@/components/ui/reveal";

interface HowItWorksProps {
  steps: HowStep[];
  outcome: { icon: string; title: string; body: string };
}

export function HowItWorks({ steps, outcome }: HowItWorksProps) {
  return (
    <section className="wm-section" aria-labelledby="how-heading">
      <div className="container">
        <Reveal className="text-center mb-5">
          <span className="wm-label">How it works</span>
          <h2 id="how-heading" className="mt-1 mb-2" style={{ fontSize: "var(--fs-h2)" }}>
            From sign-up to salary in four steps
          </h2>
          <p className="text-secondary mx-auto" style={{ maxWidth: 620 }}>
            The save → contract → apply flow runs end-to-end inside WORKMO — no agent fees, no hidden charges.
          </p>
        </Reveal>

        <ol className="wm-steps">
          {steps.map((s, i) => (
            <li key={s.step} className="wm-steps__item">
              <Reveal index={i}>
                <div className="wm-card wm-step wm-hover-lift">
                  <div className="wm-steps__rail" aria-hidden="true">
                    <span className="wm-steps__num wm-num">{s.step}</span>
                    {i < steps.length - 1 ? <span className="wm-steps__line" /> : null}
                  </div>
                  <span className="wm-steps__icon" aria-hidden="true">
                    <i className={`bi ${s.icon}`} />
                  </span>
                  <h3 className="h5 mt-2 mb-1">{s.title}</h3>
                  <p className="text-secondary mb-3" style={{ fontSize: "var(--fs-sm)" }}>{s.body}</p>
                  <Link href={s.ctaHref} className="wm-btn wm-btn--outline wm-btn--sm mt-auto">
                    {s.ctaLabel} <i className="bi bi-arrow-right" aria-hidden="true" />
                  </Link>
                </div>
              </Reveal>
            </li>
          ))}
          <li className="wm-steps__item wm-steps__item--outcome">
            <Reveal index={steps.length}>
              <div className="wm-card wm-step wm-step--outcome">
                <div className="wm-steps__rail" aria-hidden="true">
                  <span className="wm-steps__num wm-steps__num--gold wm-num">✓</span>
                </div>
                <span className="wm-steps__icon wm-steps__icon--gold" aria-hidden="true">
                  <i className={`bi ${outcome.icon}`} />
                </span>
                <h3 className="h5 mt-2 mb-1">{outcome.title}</h3>
                <p className="text-secondary mb-0" style={{ fontSize: "var(--fs-sm)" }}>{outcome.body}</p>
              </div>
            </Reveal>
          </li>
        </ol>
      </div>
    </section>
  );
}
