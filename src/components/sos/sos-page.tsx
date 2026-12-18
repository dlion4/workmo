"use client";

/* H-10 SOS & safety (`/sos`) — all 7 sections via TanStack Query. */

import { MarketingNav } from "@/components/marketing/marketing-nav";
import { SiteFooter } from "@/components/marketing/site-footer";
import { SosHeader, SosScenarios, SosProtocols, SosLine, SosCta } from "@/components/sos/sos-sections";
import { SosDispatch } from "@/components/sos/sos-dispatch";
import { SosFund } from "@/components/sos/sos-fund";
import { useSosPage } from "@/services/hooks";
import { FOOTER_NAV, NAV_LINKS, OFFICE, SOS_LINE } from "@/data/landing";

export function SosPage() {
  const q = useSosPage();
  const d = q.data;

  return (
    <div className="wm-page page-sos">
      <MarketingNav links={NAV_LINKS} />
      <main>
        {/* S1 header */}
        <SosHeader />
        {d ? (
          <>
            {/* S2 when to trigger */}
            <SosScenarios scenarios={d.scenarios} />
            {/* S3 how SOS works + drill */}
            <SosDispatch stages={d.dispatch} />
            {/* S4 the fund */}
            <SosFund tiers={d.tiers} rules={d.fundRules} />
            {/* S5 protocols */}
            <SosProtocols protocols={d.protocols} />
            {/* S6 line + WhatsApp + missions */}
            <SosLine contacts={d.contacts} missions={d.missions} />
          </>
        ) : (
          <section className="wm-section" aria-busy="true" aria-label="Loading SOS content">
            <div className="container">
              <div className="row row-cols-1 row-cols-md-2 row-cols-xl-3 g-3">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div className="col" key={i}><div className="wm-skeleton" style={{ height: 260 }} /></div>
                ))}
              </div>
            </div>
          </section>
        )}
        {/* S7 CTA */}
        <SosCta />
      </main>
      <SiteFooter footerNav={FOOTER_NAV} sos={SOS_LINE} office={OFFICE} />
    </div>
  );
}
