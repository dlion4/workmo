"use client";

/* H-2 About Us (`/about`) — orchestrates all 7 sections via TanStack Query. */

import { MarketingNav } from "@/components/marketing/marketing-nav";
import { SiteFooter } from "@/components/marketing/site-footer";
import { PhotoStrip, NavyBand } from "@/components/marketing/modern-blocks";
import { AboutHeader } from "@/components/about/about-header";
import { AboutTimeline } from "@/components/about/about-timeline";
import { AboutModel } from "@/components/about/about-model";
import { AboutImpact } from "@/components/about/about-impact";
import { AboutLeadership } from "@/components/about/about-leadership";
import { AboutValues } from "@/components/about/about-values";
import { AboutCta } from "@/components/about/about-cta";
import { useAboutContent } from "@/services/hooks";
import { FOOTER_NAV, NAV_LINKS, OFFICE, SOS_LINE } from "@/data/landing";

function PageSkeleton({ label }: { label: string }) {
  return (
    <section className="wm-section" aria-busy="true" aria-label={label}>
      <div className="container">
        <div className="wm-skeleton mb-4" style={{ height: 28, maxWidth: 480 }} />
        <div className="row row-cols-1 row-cols-md-3 g-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div className="col" key={i}>
              <div className="wm-skeleton" style={{ height: 220 }} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function AboutPage() {
  const about = useAboutContent();
  const ready = about.data;

  return (
    <div className="wm-page page-about">
      <MarketingNav links={NAV_LINKS} />
      <main>
        {/* S1 — header (static, always renders) */}
        <AboutHeader />

        {ready ? (
          <>
            {/* S2 — origin story */}
            <AboutTimeline items={ready.timeline} />
            {/* S3 — mission & model */}
            <AboutModel model={ready.model} />
            {/* S3b — the work we finance */}
            <PhotoStrip
              label="The work we finance"
              title="Placements you can picture"
              photos={[
                { src: "/images/home/sector-construction.jpg", alt: "Construction worker in helmet", label: "Construction & trades", note: "Gulf · Europe corridors" },
                { src: "/images/home/sector-health.jpg", alt: "Nurse in blue scrubs", label: "Healthcare & care", note: "UK · Ireland · Gulf" },
                { src: "/images/home/sector-logistics.jpg", alt: "Warehouse forklift operator", label: "Logistics & warehousing", note: "Gulf · Asia corridors" },
              ]}
            />
            {/* S4 — impact numbers */}
            <AboutImpact stats={ready.impact} />
            {/* S5 — leadership */}
            <AboutLeadership leaders={ready.leaders} />
            {/* S6 — values */}
            <AboutValues values={ready.values} />
            {/* S6b — duty of care */}
            <NavyBand
              label="Duty of care"
              title="Our promise travels with you"
              sub="The same protection layer on every placement, in every corridor."
              points={[
                { icon: "bi-telephone-inbound-fill", title: "24/7 SOS line", body: "A live agent, always" },
                { icon: "bi-patch-check-fill", title: "Vetted employers", body: "Licences checked first" },
                { icon: "bi-shield-plus", title: "Insured placements", body: "Departure to return" },
                { icon: "bi-chat-heart", title: "Family updates", body: "Nominated contact in the loop" },
              ]}
            />
            {/* S7 — CTA */}
            <AboutCta />
          </>
        ) : (
          <>
            <PageSkeleton label="Loading origin story" />
            <PageSkeleton label="Loading model" />
            <PageSkeleton label="Loading impact" />
            <AboutCta />
          </>
        )}
      </main>
      <SiteFooter footerNav={FOOTER_NAV} sos={SOS_LINE} office={OFFICE} />
    </div>
  );
}
