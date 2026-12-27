"use client";

/* H-4 Services (`/services`) — orchestrates all 7 sections via TanStack Query.
   The contact modal is lazy-loaded on first open (RHF + Zod stay out of the first bundle). */

import dynamic from "@/compat/dynamic";
import { useMemo, useState } from "react";
import { MarketingNav } from "@/components/marketing/marketing-nav";
import { SiteFooter } from "@/components/marketing/site-footer";
import { PhotoStrip, NavyBand } from "@/components/marketing/modern-blocks";
import { ModalLoading } from "@/components/ui/modal-loading";
import { useDownloadText } from "@/components/ui/use-actions";
import { ServicesHeader } from "@/components/services/services-header";
import { ServicesGrid } from "@/components/services/services-grid";
import { ServicesTraining } from "@/components/services/services-training";
import { ServicesPipeline } from "@/components/services/services-pipeline";
import { ServicesCoverage } from "@/components/services/services-coverage";
import { ServicesLevels } from "@/components/services/services-levels";
import { ServicesCta } from "@/components/services/services-cta";
import { useServicesPage } from "@/services/hooks";
import { coveredContracts, serviceGuideText } from "@/data/services-page";
import { FOOTER_NAV, NAV_LINKS, OFFICE, SOS_LINE } from "@/data/landing";

const ContactModal = dynamic(() => import("@/components/home/modals").then((m) => m.ContactModal), {
  ssr: false,
  loading: () => <ModalLoading />,
});

const CONTACT_DEFAULTS = {
  topic: "Financing contract question",
  message: "Hello WORKMO — I'd like to know which services my contract covers before I apply.",
};

function SectionSkeleton({ label, height = 240 }: { label: string; height?: number }) {
  return (
    <section className="wm-section" aria-busy="true" aria-label={label}>
      <div className="container">
        <div className="wm-skeleton mb-4" style={{ height: 28, maxWidth: 420 }} />
        <div className="row row-cols-1 row-cols-md-2 row-cols-xl-4 g-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div className="col" key={i}>
              <div className="wm-skeleton" style={{ height }} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function ServicesPage() {
  const q = useServicesPage();
  const p = q.data;
  const [contactOpen, setContactOpen] = useState(false);
  const download = useDownloadText();

  const guide = useMemo(
    () => (p ? serviceGuideText(p.services, p.levels, p.training) : ""),
    [p],
  );
  const fundedBy = useMemo(() => {
    if (!p) return [] as string[];
    const row = p.coverage.find((r) => r.slug === "skills-training");
    return row ? coveredContracts(row.cells).map((t) => p.contracts.find((c) => c.type === t)?.label ?? t) : [];
  }, [p]);

  return (
    <div className="wm-page page-services">
      <MarketingNav links={NAV_LINKS} />
      <main>
        {p ? (
          <>
            <ServicesHeader
              counts={{
                services: p.services.length,
                modules: p.training.length,
                regions: p.checklists.length,
                levels: p.levels.length,
              }}
            />
            <ServicesGrid services={p.services} rows={p.coverage} />
            <ServicesTraining modules={p.training} fundedBy={fundedBy} />
            <ServicesPipeline steps={p.pipeline} checklists={p.checklists} />
            {/* who uses these services */}
            <PhotoStrip
              label="Who uses these services"
              title="Handled at every step"
              photos={[
                { src: "/images/home/sector-construction.jpg", alt: "Construction worker in helmet", label: "Site crews", note: "Safety boots to permits" },
                { src: "/images/home/sector-health.jpg", alt: "Nurse in blue scrubs", label: "Care teams", note: "Licensing to placement" },
                { src: "/images/home/sector-logistics.jpg", alt: "Warehouse forklift operator", label: "Warehouse crews", note: "Certifications to housing" },
              ]}
            />
            <ServicesCoverage rows={p.coverage} contracts={p.contracts} />
            <ServicesLevels levels={p.levels} eta={p.eta} />
            {/* SOS spotlight */}
            <NavyBand
              label="Always on"
              title="The 24/7 SOS line"
              sub="Funded by your contract — never an extra."
              points={[
                { icon: "bi-telephone-inbound-fill", title: "Live agents", body: "Voice, WhatsApp or in-app" },
                { icon: "bi-geo-alt-fill", title: "Location-aware", body: "Nearest responder, fastest route" },
                { icon: "bi-people-fill", title: "Family notified", body: "Your contact, kept informed" },
                { icon: "bi-airplane-fill", title: "Repatriation ready", body: "Covered journey home" },
              ]}
            />
            <ServicesCta
              onContact={() => setContactOpen(true)}
              onGuide={() => download("WORKMO-service-guide.txt", guide, "Service guide")}
            />
          </>
        ) : (
          <>
            <SectionSkeleton label="Loading services" height={260} />
            <SectionSkeleton label="Loading training track" />
            <SectionSkeleton label="Loading coverage matrix" height={120} />
          </>
        )}
      </main>
      <SiteFooter footerNav={FOOTER_NAV} sos={SOS_LINE} office={OFFICE} />
      {contactOpen ? (
        <ContactModal open onClose={() => setContactOpen(false)} defaults={CONTACT_DEFAULTS} title="Talk to the services team" />
      ) : null}
    </div>
  );
}
