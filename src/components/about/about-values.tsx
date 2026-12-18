"use client";

/* H-2 S6 — VALUES: Dignity · Safety · Affordability. */

import type { ValueCard } from "@/types";
import { Reveal } from "@/components/ui/reveal";

export function AboutValues({ values }: { values: ValueCard[] }) {
  return (
    <section className="wm-section wm-band" aria-labelledby="values-heading">
      <div className="container">
        <Reveal className="text-center mb-5">
          <span className="wm-label">What we stand for</span>
          <h2 id="values-heading" className="mt-1 mb-0" style={{ fontSize: "var(--fs-h2)" }}>
            Three values, signed into every contract
          </h2>
        </Reveal>
        <div className="row row-cols-1 row-cols-md-3 g-3">
          {values.map((v, i) => (
            <div className="col" key={v.id}>
              <Reveal index={i} className="h-100">
                <div className="wm-card wm-value wm-hover-lift d-flex flex-column">
                  <span className="wm-value__icon" aria-hidden="true">
                    <i className={`bi ${v.icon}`} />
                  </span>
                  <h3 className="h5 mt-3 mb-1">{v.title}</h3>
                  <p className="text-secondary mb-3" style={{ fontSize: "var(--fs-sm)", lineHeight: "var(--lh-relaxed)" }}>
                    {v.body}
                  </p>
                  <ul className="list-unstyled wm-value__list mb-0">
                    {v.points.map((p) => (
                      <li key={p}>
                        <i className="bi bi-check2-square me-2" style={{ color: "var(--brand-accent)" }} aria-hidden="true" />
                        {p}
                      </li>
                    ))}
                  </ul>
                </div>
              </Reveal>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
