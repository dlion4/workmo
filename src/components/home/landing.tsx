"use client";

/* H-1 Landing (`/`) — orchestrates TanStack Query reads through
   src/services/*.ts and renders all 7 sections + light modals. */

import { useMemo, useState } from "react";
import type { ContractInfo, Job } from "@/types";
import { MarketingNav } from "@/components/marketing/marketing-nav";
import { SiteFooter } from "@/components/marketing/site-footer";
import { Hero } from "@/components/home/hero";
import { StatsSection } from "@/components/home/stats-section";
import { HowItWorks } from "@/components/home/how-it-works";
import { WhoWePlace } from "@/components/home/who-we-place";
import { ContractsTeaser } from "@/components/home/contracts-teaser";
import { FeaturedJobs } from "@/components/home/featured-jobs";
import { MoneyFlow } from "@/components/home/money-flow";
import { ServicesTeaser } from "@/components/home/services-teaser";
import { SafetyBand } from "@/components/home/safety-band";
import { CorridorsStrip } from "@/components/home/corridors-strip";
import { Testimonials } from "@/components/home/testimonials";
import { CtaBand } from "@/components/home/cta-band";
import dynamic from "@/compat/dynamic";
import { ModalLoading } from "@/components/ui/modal-loading";
import {
  useEmployers,
  useFeaturedJobs,
  useLandingOverview,
  useTeaserContracts,
  useTeaserServices,
  useTestimonials,
} from "@/services/hooks";
import { NAV_LINKS } from "@/data/landing";

// modals (RHF + Zod + dialog code) load on first open — not in the initial bundle
const JobPreviewModal = dynamic(() => import("@/components/home/modals").then((m) => m.JobPreviewModal), { ssr: false, loading: () => <ModalLoading /> });
const CoverageModal = dynamic(() => import("@/components/home/modals").then((m) => m.CoverageModal), { ssr: false, loading: () => <ModalLoading /> });
const SignupGateModal = dynamic(() => import("@/components/home/modals").then((m) => m.SignupGateModal), { ssr: false, loading: () => <ModalLoading /> });
const ContactModal = dynamic(() => import("@/components/home/modals").then((m) => m.ContactModal), { ssr: false, loading: () => <ModalLoading /> });

type ModalState =
  | { kind: "job"; job: Job }
  | { kind: "contract"; contract: ContractInfo }
  | { kind: "gate"; job: Job | null }
  | { kind: "contact" }
  | null;

function SectionSkeleton({ rows = 3, height = 180 }: { rows?: number; height?: number }) {
  return (
    <div className="row row-cols-1 row-cols-md-2 row-cols-xl-3 g-3" aria-busy="true" aria-label="Loading">
      {Array.from({ length: rows }).map((_, i) => (
        <div className="col" key={i}>
          <div className="wm-skeleton" style={{ height }} />
        </div>
      ))}
    </div>
  );
}

export function Landing() {
  const overview = useLandingOverview();
  const featured = useFeaturedJobs();
  const employersQ = useEmployers();
  const contracts = useTeaserContracts();
  const services = useTeaserServices();
  const testimonials = useTestimonials();

  const [modal, setModal] = useState<ModalState>(null);

  const employerMap = useMemo(() => {
    const map: Record<string, NonNullable<typeof employersQ.data>[number]> = {};
    for (const e of employersQ.data ?? []) map[e.id] = e;
    return map;
  }, [employersQ.data]);

  const nav = overview.data?.nav ?? NAV_LINKS;

  return (
    <div className="wm-page page-landing">
      <MarketingNav links={nav} />
      <main>
        <Hero />

        {/* S2 — stats */}
        {overview.data ? (
          <StatsSection stats={overview.data.stats} />
        ) : (
          <section className="wm-section wm-section--tight">
            <div className="container">
              <div className="row row-cols-1 row-cols-md-2 row-cols-xl-4 g-3" aria-busy="true">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div className="col" key={i}>
                    <div className="wm-skeleton" style={{ height: 150 }} />
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* S3 — how it works */}
        {overview.data ? (
          <HowItWorks steps={overview.data.steps} outcome={overview.data.outcome} />
        ) : (
          <section className="wm-section">
            <div className="container">
              <SectionSkeleton rows={5} height={260} />
            </div>
          </section>
        )}

        {/* S3b — who we place (photo wall) */}
        <WhoWePlace />

        {/* S4 — contracts teaser */}
        {contracts.data ? (
          <ContractsTeaser
            contracts={contracts.data}
            onPreview={(type) => {
              const c = contracts.data?.find((x) => x.type === type);
              if (c) setModal({ kind: "contract", contract: c });
            }}
          />
        ) : (
          <section className="wm-section wm-band">
            <div className="container">
              <SectionSkeleton rows={6} height={170} />
            </div>
          </section>
        )}

        {/* S5 — featured jobs */}
        {featured.data && employersQ.data ? (
          <FeaturedJobs
            jobs={featured.data}
            employers={employerMap}
            onPreview={(job) => setModal({ kind: "job", job })}
            onApply={(job) => setModal({ kind: "gate", job })}
          />
        ) : (
          <section className="wm-section">
            <div className="container">
              <SectionSkeleton rows={3} height={320} />
            </div>
          </section>
        )}

        {/* S5b — how the money moves */}
        <MoneyFlow />

        {/* S6 — services teaser */}
        {services.data ? (
          <ServicesTeaser services={services.data} />
        ) : (
          <section className="wm-section wm-band">
            <div className="container">
              <SectionSkeleton rows={6} height={170} />
            </div>
          </section>
        )}

        {/* S6b — safety & protection band */}
        <SafetyBand />

        {/* S7 — corridors + testimonials + CTA */}
        <CorridorsStrip />
        {testimonials.data ? <Testimonials items={testimonials.data} /> : null}
        <CtaBand onContact={() => setModal({ kind: "contact" })} />
      </main>

      {overview.data ? (
        <SiteFooter footerNav={overview.data.footerNav} sos={overview.data.sos} office={overview.data.office} />
      ) : null}

      {/* light, purposeful home modals — mounted only while open */}
      {modal?.kind === "job" ? (
        <JobPreviewModal
          open
          job={modal.job}
          employer={employerMap[modal.job.employerId]}
          onClose={() => setModal(null)}
          onApply={(job) => setModal({ kind: "gate", job })}
        />
      ) : null}
      {modal?.kind === "contract" ? <CoverageModal open contract={modal.contract} onClose={() => setModal(null)} /> : null}
      {modal?.kind === "gate" ? <SignupGateModal open job={modal.job} onClose={() => setModal(null)} /> : null}
      {modal?.kind === "contact" ? <ContactModal open onClose={() => setModal(null)} /> : null}
    </div>
  );
}
