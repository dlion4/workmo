"use client";

/* H-5 S5 — LOCAL JOBS STRIP: Kenyan jobs that accept Local First-Month-Cover. */

import Link from "@/components/ui/wm-link";
import type { JobWithEmployer } from "@/types";
import { Reveal } from "@/components/ui/reveal";
import { SectorChip } from "@/components/ui/badges";
import { kes } from "@/data/format";
import { LOCAL_STRIP } from "@/data/jobs-page";

interface JobsLocalStripProps {
  jobs: JobWithEmployer[];
  onApply: (job: JobWithEmployer) => void;
}

export function JobsLocalStrip({ jobs, onApply }: JobsLocalStripProps) {
  return (
    <section id="local" className="wm-section" aria-labelledby="local-heading">
      <div className="container">
        <div className="wm-card wm-local">
          <div className="row g-4 align-items-center">
            <div className="col-12 col-lg-4">
              <Reveal>
                <span className="wm-label">Kenyan jobs</span>
                <h2 id="local-heading" className="mt-1 mb-2" style={{ fontSize: "var(--fs-h2)" }}>
                  {LOCAL_STRIP.heading}
                </h2>
                <p className="text-secondary mb-3">{LOCAL_STRIP.body}</p>
                <Link href={LOCAL_STRIP.ctaHref} className="wm-btn wm-btn--primary">
                  {LOCAL_STRIP.ctaLabel} <i className="bi bi-arrow-right" aria-hidden="true" />
                </Link>
              </Reveal>
            </div>
            <div className="col-12 col-lg-8">
              <div className="row row-cols-1 row-cols-sm-2 g-2">
                {jobs.map((j, i) => (
                  <div className="col" key={j.id}>
                    <Reveal index={i} className="h-100">
                      <article className="wm-card wm-local__job wm-hover-lift d-flex flex-column">
                        <div className="d-flex align-items-start justify-content-between gap-2">
                          <h3 className="h6 mb-1">{j.title}</h3>
                          <SectorChip sector={j.sector} />
                        </div>
                        <div className="text-secondary mb-2" style={{ fontSize: "var(--fs-sm)" }}>
                          <i className="bi bi-geo-alt me-1" aria-hidden="true" />
                          {j.city} · {j.employerName}
                        </div>
                        <div className="d-flex align-items-center justify-content-between mt-auto">
                          <span className="wm-money fw-bold" style={{ color: "var(--brand-primary)" }}>{kes(j.salaryKes)}</span>
                          <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => onApply(j)}>
                            Apply <i className="bi bi-arrow-right" aria-hidden="true" />
                          </button>
                        </div>
                      </article>
                    </Reveal>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
