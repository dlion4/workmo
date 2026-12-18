"use client";

/* H-1 S7a — TESTIMONIALS: 3 anonymized placed workers. */

import type { Testimonial } from "@/types";
import { Reveal } from "@/components/ui/reveal";
import { RegionChip, ContractChip } from "@/components/ui/badges";
import { kes } from "@/data/format";
import { contractByType } from "@/data/contracts";

export function Testimonials({ items }: { items: Testimonial[] }) {
  return (
    <section className="wm-section" aria-labelledby="stories-heading">
      <div className="container">
        <Reveal className="text-center mb-5">
          <span className="wm-label">Placed workers</span>
          <h2 id="stories-heading" className="mt-1 mb-2" style={{ fontSize: "var(--fs-h2)" }}>
            They started with zero savings
          </h2>
          <p className="text-secondary mx-auto mb-0" style={{ maxWidth: 620 }}>
            Anonymized stories from workers WORKMO financed and placed — names shortened per our privacy policy.
          </p>
        </Reveal>
        <div className="row row-cols-1 row-cols-md-2 row-cols-lg-3 g-3">
          {items.map((t, i) => {
            const c = contractByType(t.contractType);
            return (
              <div className="col" key={t.id}>
                <Reveal index={i} className="h-100">
                  <figure className="wm-card wm-quote wm-hover-lift d-flex flex-column mb-0">
                    <div className="d-flex align-items-center gap-3 mb-3">
                      <span className="wm-avatar wm-avatar--accent" aria-hidden="true">{t.initials}</span>
                      <div>
                        <div className="fw-bold">{t.initials} · {t.homeCounty}</div>
                        <div className="text-secondary" style={{ fontSize: "var(--fs-sm)" }}>
                          {t.role} — {t.country} · placed {t.placedMonthsAgo} mo ago
                        </div>
                      </div>
                    </div>
                    <div className="d-flex flex-wrap gap-1 mb-3">
                      <RegionChip region={t.region} />
                      {c ? <ContractChip type={t.contractType} label={c.label} /> : null}
                    </div>
                    <blockquote className="wm-quote__text flex-grow-1">
                      <i className="bi bi-quote" aria-hidden="true" /> {t.quote}
                    </blockquote>
                    <figcaption className="d-flex gap-3 mt-3 pt-3" style={{ borderTop: "1px solid var(--border-subtle)", fontSize: "var(--fs-sm)" }}>
                      <span className="text-secondary">
                        Financed <span className="wm-money fw-semibold text-primary">{kes(t.financedKes)}</span>
                      </span>
                      <span className="text-secondary">
                        Repaying <span className="wm-money fw-semibold" style={{ color: "var(--brand-secondary)" }}>{kes(t.instalmentKes)}/mo</span>
                      </span>
                    </figcaption>
                  </figure>
                </Reveal>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
