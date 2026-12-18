"use client";

/* H-5 S7 — EMPLOYER SPOTLIGHT: 3 partner employers with open jobs.
   "View X open jobs" filters the board by employer (?employer=ID). */

import Link from "@/components/ui/wm-link";
import type { SpotlightEmployer } from "@/types";
import { Reveal } from "@/components/ui/reveal";
import { RatingStars, RegionChip, SectorChip } from "@/components/ui/badges";
import { memberInitials } from "@/data/format";

interface JobsSpotlightProps {
  employers: SpotlightEmployer[];
}

export function JobsSpotlight({ employers }: JobsSpotlightProps) {
  return (
    <section id="employers" className="wm-section" aria-labelledby="spot-heading">
      <div className="container">
        <Reveal className="mb-4">
          <span className="wm-label">Employer spotlight</span>
          <h2 id="spot-heading" className="mt-1 mb-1" style={{ fontSize: "var(--fs-h2)" }}>
            Three partners hiring now
          </h2>
          <p className="text-secondary mb-0" style={{ maxWidth: 680 }}>
            Every partner passes licence, reference and on-site accommodation checks before a single worker is placed.
          </p>
        </Reveal>
        <div className="row row-cols-1 row-cols-md-3 g-3">
          {employers.map((e, i) => (
            <div className="col" key={e.id}>
              <Reveal index={i} className="h-100">
                <article className="wm-card wm-spot wm-hover-lift d-flex flex-column">
                  <div className="d-flex align-items-start gap-3 mb-3">
                    <span className={`wm-avatar wm-spot__logo wm-spot__logo--${e.region}`} aria-hidden="true">
                      {memberInitials(e.name)}
                    </span>
                    <div className="flex-grow-1 min-w-0">
                      <h3 className="h6 mb-1">{e.name}</h3>
                      <div className="text-secondary" style={{ fontSize: "var(--fs-sm)" }}>
                        <i className="bi bi-geo-alt me-1" aria-hidden="true" />
                        {e.city ? `${e.city}, ` : ""}
                        {e.country}
                      </div>
                    </div>
                  </div>
                  <div className="d-flex flex-wrap gap-1 mb-2">
                    <RegionChip region={e.region} />
                    <SectorChip sector={e.sector} />
                    <span className="wm-chip wm-chip--ok">
                      <i className="bi bi-patch-check-fill" aria-hidden="true" /> Vetted
                    </span>
                  </div>
                  <p className="text-secondary mb-3" style={{ fontSize: "var(--fs-sm)" }}>{e.about}</p>
                  <div className="wm-spot__stats mt-auto">
                    <div>
                      <div className="wm-label">Open jobs</div>
                      <div className="wm-num fw-bold">{e.openJobs}</div>
                    </div>
                    <div>
                      <div className="wm-label">Vacancies</div>
                      <div className="wm-num fw-bold">{e.totalVacancies}</div>
                    </div>
                    <div>
                      <div className="wm-label">Placed</div>
                      <div className="wm-num fw-bold">{e.placements.toLocaleString("en-KE")}</div>
                    </div>
                    <div>
                      <div className="wm-label">Rating</div>
                      <RatingStars rating={e.rating} />
                    </div>
                  </div>
                  <Link href={`/jobs?employer=${e.id}`} className="wm-btn wm-btn--outline wm-btn--sm w-100 mt-3">
                    View {e.openJobs} open job{e.openJobs === 1 ? "" : "s"} <i className="bi bi-arrow-right" aria-hidden="true" />
                  </Link>
                </article>
              </Reveal>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
