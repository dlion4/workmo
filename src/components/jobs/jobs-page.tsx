"use client";

/* H-5 Jobs board (`/jobs`) — reads filters from the URL, orchestrates all 8
   sections via TanStack Query, and wires the job-detail + signup-gate modals. */

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "@/compat/navigation";
import dynamic from "@/compat/dynamic";
import type { JobFilters, JobWithEmployer } from "@/types";
import { MarketingNav } from "@/components/marketing/marketing-nav";
import { SiteFooter } from "@/components/marketing/site-footer";
import { ModalLoading } from "@/components/ui/modal-loading";
import { JobsHeader } from "@/components/jobs/jobs-header";
import { JobsFilterBar } from "@/components/jobs/jobs-filter-bar";
import { JobsFeatured } from "@/components/jobs/jobs-featured";
import { JobsListings } from "@/components/jobs/jobs-listings";
import { JobsLocalStrip } from "@/components/jobs/jobs-local-strip";
import { JobsRequirements } from "@/components/jobs/jobs-requirements";
import { JobsSpotlight } from "@/components/jobs/jobs-spotlight";
import { JobsCta } from "@/components/jobs/jobs-cta";
import { JobDetailModal } from "@/components/jobs/job-detail-modal";
import { useBoardFeaturedJobs, useJobBoard, useSpotlightEmployers } from "@/services/hooks";
import { parseJobFilters } from "@/types";
import { JOBS_PAGE_STATS } from "@/data/jobs-page";
import { FOOTER_NAV, NAV_LINKS, OFFICE, SOS_LINE } from "@/data/landing";
import { useToast } from "@/components/providers";
import { simRef } from "@/data/format";

/** every published posting on the board (before filters) */
const TOTAL_JOBS = 27;

const SignupGate = dynamic(() => import("@/components/home/modals").then((m) => m.SignupGateModal), {
  ssr: false,
  loading: () => <ModalLoading />,
});

export function JobsPage() {
  const router = useRouter();
  const params = useSearchParams();
  const toast = useToast();

  // the URL is the single source of truth for filters (deep-linkable)
  const filters = useMemo(() => parseJobFilters(Object.fromEntries(params.entries())), [params]);
  const board = useJobBoard(filters);
  const featured = useBoardFeaturedJobs(6);
  const spotlight = useSpotlightEmployers();

  const [detail, setDetail] = useState<JobWithEmployer | null>(null);
  const [gate, setGate] = useState<JobWithEmployer | null>(null);
  const [lastJob, setLastJob] = useState<{ id: string; title: string } | null>(null);
  // "save" from a card: local state + one SIMULATED toast
  const onSave = (job: JobWithEmployer) =>
    toast.push({
      variant: "sim",
      title: `Saved to JobBag — SIMULATED (${simRef("BAG")})`,
      body: `${job.id} added locally. Sign in to sync your JobBag — nothing was sent.`,
    });

  const onApply = (job: JobWithEmployer) => {
    setLastJob({ id: job.id, title: job.title });
    setGate(job);
  };

  const clearFilters = () => router.replace("/jobs", { scroll: false });

  // when filters change, drop the board back to the top of the listings
  const didMount = useRef(false);
  useEffect(() => {
    if (!didMount.current) { didMount.current = true; return; }
    const el = document.getElementById("listings");
    if (el && window.matchMedia("(max-width: 991.98px)").matches) {
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      el.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
    }
  }, [filters]);

  const jobs = board.data?.jobs ?? [];
  const localJobs = useMemo(() => jobs.filter((j) => j.region === "local"), [jobs]);

  return (
    <div className="wm-page page-jobs">
      <MarketingNav links={NAV_LINKS} />
      <main>
        <JobsHeader stats={JOBS_PAGE_STATS} />

        {/* S2 — filter bar */}
        <JobsFilterBar filters={filters} facets={board.data?.facets} resultCount={jobs.length} totalCount={TOTAL_JOBS} />

        {/* S3 — featured carousel (always all featured, independent of filters) */}
        {featured.data && featured.data.length > 0 ? (
          <JobsFeatured jobs={featured.data} onPreview={(j) => setDetail(j)} onApply={onApply} />
        ) : null}

        {/* S4 — listings grid */}
        {board.isPending ? (
          <section className="wm-section wm-band" aria-busy="true" aria-label="Loading jobs">
            <div className="container">
              <div className="row row-cols-1 row-cols-md-2 row-cols-xl-3 g-3">
                {Array.from({ length: 9 }).map((_, i) => (
                  <div className="col" key={i}>
                    <div className="wm-skeleton" style={{ height: 340 }} />
                  </div>
                ))}
              </div>
            </div>
          </section>
        ) : (
          <JobsListings
            jobs={jobs}
            filters={filters}
            onPreview={(j) => setDetail(j)}
            onApply={onApply}
            onSave={onSave}
            onClear={clearFilters}
          />
        )}

        {/* S5 — local strip */}
        {localJobs.length > 0 ? <JobsLocalStrip jobs={localJobs} onApply={onApply} /> : null}

        {/* S6 — abroad requirements */}
        <JobsRequirements />

        {/* S7 — employer spotlight */}
        {spotlight.data ? <JobsSpotlight employers={spotlight.data} /> : null}

        {/* S8 — CTA (prefilled with the last acted-on job) */}
        <JobsCta lastJob={lastJob} />
      </main>
      <SiteFooter footerNav={FOOTER_NAV} sos={SOS_LINE} office={OFFICE} />

      {/* modals */}
      <JobDetailModal open={detail !== null} job={detail} onClose={() => setDetail(null)} onApply={onApply} />
      {gate ? <SignupGate open job={gate} onClose={() => setGate(null)} /> : null}
    </div>
  );
}
