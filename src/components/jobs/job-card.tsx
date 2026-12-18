"use client";

/* Job card — title · sector chip · region chip · country · salary ·
   contract-eligible chips · closing date · View / Save / Apply.
   "New today" badge flashes once (tick-flash) when the card scrolls in. */

import { useEffect, useRef, useState } from "react";
import type { JobWithEmployer } from "@/types";
import { Reveal } from "@/components/ui/reveal";
import { RegionChip, SectorChip, ContractChip } from "@/components/ui/badges";
import { fmtDate, kes, relativeTime } from "@/data/format";
import { contractByType } from "@/data/contracts";
import { isNewToday } from "@/services/jobs.service";

interface JobCardProps {
  job: JobWithEmployer;
  index: number;
  onPreview: (job: JobWithEmployer) => void;
  onApply: (job: JobWithEmployer) => void;
  onSave: (job: JobWithEmployer) => void;
}

export function JobCard({ job, index, onPreview, onApply, onSave }: JobCardProps) {
  const [saved, setSaved] = useState(false);
  const badgeRef = useRef<HTMLSpanElement | null>(null);

  const fresh = isNewToday(job);

  // tick-flash the "new today" badge once, when the card becomes visible
  useEffect(() => {
    if (!fresh || !badgeRef.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const el = badgeRef.current;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            el.classList.add("wm-tick-flash");
            io.disconnect();
          }
        }
      },
      { threshold: 0.6 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [fresh]);

  return (
    <Reveal index={index} className="h-100">
      <article className="wm-card wm-jobcard wm-hover-lift d-flex flex-column">
        <div className="d-flex align-items-start justify-content-between gap-2 mb-2">
          <div className="d-flex flex-wrap gap-1">
            <RegionChip region={job.region} />
            <SectorChip sector={job.sector} />
          </div>
          {fresh ? (
            <span ref={badgeRef} className="wm-chip wm-chip--ok wm-jobcard__new">
              <i className="bi bi-lightning-charge-fill" aria-hidden="true" /> New today
            </span>
          ) : null}
        </div>

        <h3 className="h6 mb-1">{job.title}</h3>
        <div className="text-secondary mb-2" style={{ fontSize: "var(--fs-sm)" }}>
          <i className="bi bi-building me-1" aria-hidden="true" />
          {job.employerName}
          {job.employerVerified ? (
            <>
              <i className="bi bi-patch-check-fill ms-1 wm-jobcard__verified" aria-hidden="true" />
              <span className="visually-hidden">Employer verified</span>
            </>
          ) : null}
        </div>
        <div className="text-secondary mb-3" style={{ fontSize: "var(--fs-sm)" }}>
          <i className="bi bi-geo-alt me-1" aria-hidden="true" />
          {job.city}, {job.country} · <i className="bi bi-people me-1" aria-hidden="true" /> {job.vacancies} vacancies
        </div>

        <div className="d-flex align-items-baseline justify-content-between mb-2">
          <span className="wm-money fw-bold" style={{ fontSize: "var(--fs-kpi-sm)", color: "var(--brand-primary)" }}>
            {kes(job.salaryKes)}
          </span>
          <span className="text-secondary wm-num" style={{ fontSize: "var(--fs-sm)" }}>{job.salaryNative}</span>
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
            <i className="bi bi-eye" aria-hidden="true" /> View
          </button>
          <button
            type="button"
            className={`wm-btn wm-btn--ghost wm-btn--sm wm-jobcard__save${saved ? " is-saved" : ""}`}
            onClick={() => {
              setSaved(true);
              onSave(job);
            }}
            aria-pressed={saved}
            aria-label={saved ? "Saved to your shortlist" : "Save to your shortlist"}
          >
            <i className={`bi ${saved ? "bi-bookmark-fill" : "bi-bookmark"}`} aria-hidden="true" />
            {saved ? "Saved" : "Save"}
          </button>
          <button type="button" className="wm-btn wm-btn--accent wm-btn--sm flex-fill" onClick={() => onApply(job)}>
            Apply <i className="bi bi-arrow-right" aria-hidden="true" />
          </button>
        </div>
      </article>
    </Reveal>
  );
}
