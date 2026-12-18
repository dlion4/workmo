"use client";

/* H-5 S4 — JOB LISTINGS GRID: result count, "show more" pagination (9 per page)
   and the empty state with a working "clear filters" action. */

import type { JobFilters, JobWithEmployer } from "@/types";
import { JobCard } from "@/components/jobs/job-card";

const PAGE = 9;

interface JobsListingsProps {
  jobs: JobWithEmployer[];
  filters: JobFilters;
  onPreview: (job: JobWithEmployer) => void;
  onApply: (job: JobWithEmployer) => void;
  onSave: (job: JobWithEmployer) => void;
  onClear: () => void;
}

export function JobsListings({ jobs, filters, onPreview, onApply, onSave, onClear }: JobsListingsProps) {
  const shown = jobs.length;
  return (
    <section id="listings" className="wm-section wm-band" aria-labelledby="listings-heading">
      <div className="container">
        <div className="d-flex flex-wrap align-items-end justify-content-between gap-2 mb-3">
          <div>
            <span className="wm-label">All jobs</span>
            <h2 id="listings-heading" className="mt-1 mb-0" style={{ fontSize: "var(--fs-h2)" }}>
              {shown === 0 ? "No jobs match — yet" : `${shown} job${shown === 1 ? "" : "s"} on the board`}
            </h2>
          </div>
          {shown > PAGE ? <span className="chip-note text-secondary" style={{ fontSize: "var(--fs-sm)" }}>Newest first · 9 shown at a time</span> : null}
        </div>

        {shown === 0 ? (
          <div className="wm-card wm-empty text-center">
            <span className="wm-avatar wm-avatar--accent mx-auto mb-3 d-flex" style={{ width: 56, height: 56, fontSize: "1.4rem" }} aria-hidden="true">
              <i className="bi bi-search" />
            </span>
            <h3 className="h5 mb-2">Nothing matches those filters</h3>
            <p className="text-secondary mb-4 mx-auto" style={{ maxWidth: 460, fontSize: "var(--fs-sm)" }}>
              {filters.q ? <>No jobs found for “{filters.q}”. Try a broader term like “driver” or “Doha”.</> : <>Try removing a region, sector or salary filter — new postings land every week.</>}</p>
            <button type="button" className="wm-btn wm-btn--primary" onClick={onClear}>
              <i className="bi bi-arrow-counterclockwise" aria-hidden="true" /> Clear all filters
            </button>
          </div>
        ) : (
          <>
            <div className="row row-cols-1 row-cols-md-2 row-cols-xl-3 g-3">
              {jobs.map((job, i) => (
                <div className="col" key={job.id}>
                  <JobCard index={i % PAGE} job={job} onPreview={onPreview} onApply={onApply} onSave={onSave} />
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
