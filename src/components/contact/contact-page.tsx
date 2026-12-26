"use client";

/* H-7 Contact (`/contact`) — orchestrator. The S2 form is the shared ContactModal
   mounted inline as an always-open panel (no pop-up on this page). */

import dynamic from "@/compat/dynamic";
import { useState } from "react";
import { MarketingNav } from "@/components/marketing/marketing-nav";
import { SiteFooter } from "@/components/marketing/site-footer";
import { ModalLoading } from "@/components/ui/modal-loading";
import { Reveal } from "@/components/ui/reveal";
import { ContactHeader, ChannelCards, ContactOffices, IntakeGrid, ContactFaq, EmergencyLine } from "@/components/contact/contact-sections";
import { useContactPage } from "@/services/hooks";
import { FOOTER_NAV, NAV_LINKS, OFFICE, SOS_LINE } from "@/data/landing";
import type { ContactValues } from "@/components/home/modals";

const ContactModal = dynamic(() => import("@/components/home/modals").then((m) => m.ContactModal), {
  ssr: false,
  loading: () => <ModalLoading />,
});

const FORM_DEFAULTS: Partial<ContactValues> = {
  topic: "Job application help",
  message: "Hello WORKMO — I'd like help with ",
};

export function ContactPage() {
  const q = useContactPage();
  const d = q.data;
  // "Partner with us" / "Ask finance" / "Media enquiry" open the form modal with a preset
  const [preset, setPreset] = useState<{ topic: string; message: string } | null>(null);

  return (
    <div className="wm-page page-contact">
      <MarketingNav links={NAV_LINKS} />
      <main>
        {d ? (
          <>
            <ContactHeader />
            {/* S2 — inline form panel (shared ContactModal body, rendered in-flow) */}
            <section id="form" className="wm-section" aria-labelledby="form-heading">
              <div className="container">
                <div className="row g-4">
                  <div className="col-12 col-lg-5">
                    <Reveal>
                      <span className="wm-label">Send us a message</span>
                      <h2 id="form-heading" className="mt-1 mb-2" style={{ fontSize: "var(--fs-h2)" }}>Tell us what you need</h2>
                      <p className="text-secondary mb-3">
                        A ticket is created with a reference you can quote on any channel. We reply within one business day (EAT).
                      </p>
                      <ul className="wm-co7-form__points mb-0">
                        <li><i className="bi bi-check2-circle me-2" aria-hidden="true" /> Routed to the right desk — jobs, finance, SOS or partnerships</li>
                        <li><i className="bi bi-check2-circle me-2" aria-hidden="true" /> Your phone is your ticket ID; keep it handy</li>
                        <li><i className="bi bi-check2-circle me-2" aria-hidden="true" /> Nothing is shared outside WORKMO</li>
                      </ul>
                    </Reveal>
                  </div>
                  <div className="col-12 col-lg-7">
                    <Reveal index={1}>
                      <div className="wm-card wm-co7-form">
                        <ContactModal open onClose={() => undefined} defaults={FORM_DEFAULTS} title="Message WORKMO" inline />
                      </div>
                    </Reveal>
                  </div>
                </div>
              </div>
            </section>
            <ChannelCards channels={d.channels} />
            <ContactOffices offices={d.offices} />
            <IntakeGrid intake={d.intake} onOpenForm={(p) => setPreset(p)} />
            <ContactFaq faq={d.faq} />
            <EmergencyLine />
          </>
        ) : (
          <section className="wm-section" aria-busy="true" aria-label="Loading contact">
            <div className="container"><div className="wm-skeleton mb-3" style={{ height: 32, maxWidth: 400 }} /><div className="wm-skeleton" style={{ height: 420 }} /></div>
          </section>
        )}
      </main>
      <SiteFooter footerNav={FOOTER_NAV} sos={SOS_LINE} office={OFFICE} />
      {preset ? <ContactModal open onClose={() => setPreset(null)} defaults={preset} title={preset.topic} /> : null}
    </div>
  );
}
