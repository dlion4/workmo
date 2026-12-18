"use client";

/* H-1 S5 — FEATURED JOBS: 3 hover-lift cards. Quick view → preview modal;
   Apply → signup-gate modal (logged-out). Browse all → /jobs. */

import Link from "@/components/ui/wm-link";
import type { Employer, Job } from "@/types";
import { Reveal } from "@/components/ui/reveal";
import { RegionChip, SectorChip, ContractChip } from "@/components/ui/badges";
import { fmtDate, kes, relativeTime } from "@/data/format";
import { contractByType } from "@/data/contracts";

interface FeaturedJobsProps {
  jobs: Job[];
  employers: Record<string, Employer>;
  onPreview: (job: Job) => void;
  onApply: (job: Job) => void;
}

export function FeaturedJobs({ jobs, employers, onPreview, onApply }: FeaturedJobsProps) {
  return (
    <section className="wm-section" aria-labelledby="jobs-heading">
      <div className="container">
        <Reveal className="d-flex flex-wrap align-items-end justify-content-between gap-3 mb-4">
          <div>
            <span className="wm-label">Featured jobs</span>
            <h2 id="jobs-heading" className="mt-1 mb-1" style={{ fontSize: "var(--fs-h2)" }}>
              Verified openings, ready to finance
            </h2>
            <p className="text-secondary mb-0" style={{ maxWidth: 640 }}>
              Every posting is employer-verified and shows the contracts that can cover its upfront costs.
            </p>
          </div>
          <Link href="/jobs" className="wm-btn wm-btn--primary">
            Browse all 14 jobs <i className="bi bi-arrow-right" aria-hidden="true" />
          </Link>
        </Reveal>

        <div className="row row-cols-1 row-cols-md-2 row-cols-xl-3 g-3">
          {jobs.map((job, i) => {
            const emp = employers[job.employerId];
            return (
              <div className="col" key={job.id}>
                <Reveal index={i} className="h-100">
                  <article className="wm-card wm-job wm-hover-lift d-flex flex-column">
                    <div className="d-flex flex-wrap gap-1 mb-2">
                      <RegionChip region={job.region} />
                      <SectorChip sector={job.sector} />
                    </div>
                    <h3 className="h5 mb-1">{job.title}</h3>
                    <div className="text-secondary mb-2" style={{ fontSize: "var(--fs-sm)" }}>
                      <i className="bi bi-building me-1" aria-hidden="true" />
                      {emp?.name ?? job.employerId}
                      {emp?.verified ? (
                        <span className="wm-chip wm-chip--ok ms-2 py-0">
                          <i className="bi bi-patch-check-fill" aria-hidden="true" /> Verified
                        </span>
                      ) : null}
                    </div>
                    <div className="text-secondary mb-3" style={{ fontSize: "var(--fs-sm)" }}>
                      <i className="bi bi-geo-alt me-1" aria-hidden="true" /> {job.city}, {job.country} ·{" "}
                      <i className="bi bi-people me-1" aria-hidden="true" /> {job.vacancies} vacancies
                    </div>
                    <div className="d-flex align-items-baseline justify-content-between mb-2">
                      <span className="wm-money fw-bold" style={{ fontSize: "var(--fs-kpi-sm)", color: "var(--brand-primary)" }}>
                        {kes(job.salaryKes)}
                      </span>
                      <span className="text-tertiary wm-num" style={{ fontSize: "var(--fs-sm)" }}>{job.salaryNative}</span>
                    </div>
                    <div className="d-flex flex-wrap gap-1 mb-3">
                      {job.contractEligible.map((ct) => {
                        const c = contractByType(ct);
                        return c ? <ContractChip key={ct} type={ct} label={c.label} /> : null;
                      })}
                    </div>
                    <div className="text-secondary mb-3 mt-auto" style={{ fontSize: "var(--fs-sm)" }} suppressHydrationWarning>
                      <i className="bi bi-calendar-event me-1" aria-hidden="true" />
                      Closes {fmtDate(job.closingDate)} · {relativeTime(job.closingDate)}
                    </div>
                    <div className="d-flex gap-2">
                      <button type="button" className="wm-btn wm-btn--outline wm-btn--sm flex-fill" onClick={() => onPreview(job)}>
                        <i className="bi bi-eye" aria-hidden="true" /> Quick view
                      </button>
                      <button type="button" className="wm-btn wm-btn--accent wm-btn--sm flex-fill" onClick={() => onApply(job)}>
                        Apply <i className="bi bi-arrow-right" aria-hidden="true" />
                      </button>
                    </div>
                  </article>
                </Reveal>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
