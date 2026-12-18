"use client";

/* H-5 S3 — FEATURED: carousel of 6 high-priority postings with arrow buttons
   and dot indicators; arrows disable at the ends; swipe works natively (scroll-snap). */

import { useCallback, useEffect, useRef, useState } from "react";
import type { JobWithEmployer } from "@/types";
import { RegionChip, SectorChip, ContractChip } from "@/components/ui/badges";
import { fmtDate, kes, relativeTime } from "@/data/format";
import { contractByType } from "@/data/contracts";

interface JobsFeaturedProps {
  jobs: JobWithEmployer[];
  onPreview: (job: JobWithEmployer) => void;
  onApply: (job: JobWithEmployer) => void;
}

export function JobsFeatured({ jobs, onPreview, onApply }: JobsFeaturedProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [index, setIndex] = useState(0);
  const count = jobs.length;

  const scrollTo = useCallback(
    (i: number) => {
      const track = trackRef.current;
      if (!track) return;
      const clamped = Math.max(0, Math.min(count - 1, i));
      const card = track.children[clamped] as HTMLElement | undefined;
      if (!card) return;
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      track.scrollTo({ left: card.offsetLeft - track.offsetLeft, behavior: reduced ? "auto" : "smooth" });
    },
    [count],
  );

  // keep the active dot in sync with manual swipes
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const onScroll = () => {
      const card = track.children[0] as HTMLElement | undefined;
      if (!card) return;
      const w = card.offsetWidth + 12;
      const i = Math.round(track.scrollLeft / w);
      setIndex(Math.max(0, Math.min(count - 1, i)));
    };
    track.addEventListener("scroll", onScroll, { passive: true });
    return () => track.removeEventListener("scroll", onScroll);
  }, [count]);

  if (!count) return null;

  return (
    <section id="featured" className="wm-section" aria-labelledby="featured-heading">
      <div className="container">
        <div className="d-flex flex-wrap align-items-end justify-content-between gap-3 mb-3">
          <div>
            <span className="wm-label">Featured</span>
            <h2 id="featured-heading" className="mt-1 mb-0" style={{ fontSize: "var(--fs-h2)" }}>
              High-priority postings
            </h2>
          </div>
          <div className="d-flex align-items-center gap-2">
            <button
              type="button"
              className="wm-btn wm-btn--outline wm-btn--sm wm-jb-arrow"
              aria-label="Previous featured job"
              disabled={index === 0}
              onClick={() => scrollTo(index - 1)}
            >
              <i className="bi bi-chevron-left" aria-hidden="true" />
            </button>
            <button
              type="button"
              className="wm-btn wm-btn--outline wm-btn--sm wm-jb-arrow"
              aria-label="Next featured job"
              disabled={index === count - 1}
              onClick={() => scrollTo(index + 1)}
            >
              <i className="bi bi-chevron-right" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="wm-carousel" role="group" aria-roledescription="carousel" aria-label="Featured jobs">
          <div className="wm-carousel__track" ref={trackRef}>
            {jobs.map((job) => (
              <div
                key={job.id}
                className="wm-card wm-fcard wm-hover-lift"
                role="group"
                aria-roledescription="slide"
                aria-label={`${index + 1} of ${count}: ${job.title}`}
              >
                <div className="d-flex flex-wrap gap-1 mb-2">
                  <RegionChip region={job.region} />
                  <SectorChip sector={job.sector} />
                  <span className="wm-chip wm-num">{job.id}</span>
                </div>
                <h3 className="h6 mb-1">{job.title}</h3>
                <div className="text-secondary mb-3" style={{ fontSize: "var(--fs-sm)" }}>
                  {job.employerName} · {job.city}, {job.country}
                </div>
                <div className="d-flex align-items-baseline justify-content-between mb-2">
                  <span className="wm-money fw-bold" style={{ color: "var(--brand-primary)" }}>{kes(job.salaryKes)}</span>
                  <span className="text-secondary wm-num" style={{ fontSize: "var(--fs-sm)" }}>{job.vacancies} seats</span>
                </div>
                <div className="d-flex flex-wrap gap-1 mb-3">
                  {job.contractEligible.slice(0, 2).map((ct) => {
                    const c = contractByType(ct);
                    return c ? <ContractChip key={ct} type={ct} label={c.label} /> : null;
                  })}
                </div>
                <div className="text-secondary mb-3" style={{ fontSize: "var(--fs-sm)" }} suppressHydrationWarning>
                  Closes {fmtDate(job.closingDate)} · {relativeTime(job.closingDate)}
                </div>
                <div className="d-flex gap-2 mt-auto">
                  <button type="button" className="wm-btn wm-btn--outline wm-btn--sm flex-fill" onClick={() => onPreview(job)}>
                    View
                  </button>
                  <button type="button" className="wm-btn wm-btn--accent wm-btn--sm flex-fill" onClick={() => onApply(job)}>
                    Apply <i className="bi bi-arrow-right" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>
          <div className="wm-carousel__dots" role="group" aria-label="Choose slide">
            {jobs.map((j, i) => (
              <button
                key={j.id}
                type="button"
                aria-current={index === i ? "true" : undefined}
                aria-label={`Go to slide ${i + 1}: ${j.title}`}
                className={`wm-carousel__dot${index === i ? " is-active" : ""}`}
                onClick={() => scrollTo(i)}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
