"use client";

/* H-3 Company (`/company`) — orchestrates all 7 sections via TanStack Query
   and one shared contact modal (prefilled per trigger: employer partnership,
   compliance report, media enquiry, career application). */

import { useMemo, useState } from "react";
import { MarketingNav } from "@/components/marketing/marketing-nav";
import { SiteFooter } from "@/components/marketing/site-footer";
import { FeatureGrid, NavyBand } from "@/components/marketing/modern-blocks";
import dynamic from "@/compat/dynamic";
import { ModalLoading } from "@/components/ui/modal-loading";
import type { ContactValues } from "@/components/home/modals";
import { CompanyHeader } from "@/components/company/company-header";
import { CompanyLegal } from "@/components/company/company-legal";
import { CompanyOffices } from "@/components/company/company-offices";
import { CompanyPartners } from "@/components/company/company-partners";
import { CompanyCompliance } from "@/components/company/company-compliance";
import { CompanyPress } from "@/components/company/company-press";
import { CompanyCareers } from "@/components/company/company-careers";
import { useCompanyProfile, usePartnerEmployers } from "@/services/hooks";
import { FOOTER_NAV, NAV_LINKS, OFFICE, SOS_LINE } from "@/data/landing";
import { pressKitText } from "@/data/company";

// contact modal (RHF + Zod) loads on first open — not in the initial bundle
const ContactModal = dynamic(() => import("@/components/home/modals").then((m) => m.ContactModal), { ssr: false, loading: () => <ModalLoading /> });

type ContactPreset = { title: string; defaults: Partial<ContactValues> } | null;

function SectionSkeleton({ label, cards = 3, height = 220 }: { label: string; cards?: number; height?: number }) {
  return (
    <section className="wm-section" aria-busy="true" aria-label={label}>
      <div className="container">
        <div className="wm-skeleton mb-4" style={{ height: 28, maxWidth: 420 }} />
        <div className="row row-cols-1 row-cols-md-2 row-cols-xl-3 g-3">
          {Array.from({ length: cards }).map((_, i) => (
            <div className="col" key={i}>
              <div className="wm-skeleton" style={{ height }} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function CompanyPage() {
  const profile = useCompanyProfile();
  const partners = usePartnerEmployers();
  const [contact, setContact] = useState<ContactPreset>(null);
  const p = profile.data;
  const pressKit = useMemo(() => (p ? pressKitText(p) : ""), [p]);

  const openPartner = () =>
    setContact({
      title: "Partner with WORKMO",
      defaults: { topic: "Employer partnership", message: "Hello WORKMO team — we'd like to discuss hiring Kenyan workers through WORKMO." },
    });

  return (
    <div className="wm-page page-company">
      <MarketingNav links={NAV_LINKS} />
      <main>
        {p ? (
          <>
            {/* S1 — header */}
            <CompanyHeader facts={p.facts} entity={p.entity} licences={p.licences} onPartner={openPartner} />
            {/* S2 — legal entity */}
            <CompanyLegal entity={p.entity} licences={p.licences} residency={p.residency} />
            {/* S2b — built for employers */}
            <FeatureGrid
              label="For employers"
              title="Hiring through WORKMO"
              sub="One partner from requisition to touchdown."
              items={[
                { icon: "bi-person-badge-fill", title: "Pre-vetted supply", body: "Licensed recruiters, verified workers" },
                { icon: "bi-receipt-cutoff", title: "Clean payroll rails", body: "Virtual accounts, tracked repayments" },
                { icon: "bi-clipboard2-pulse", title: "Compliance file per worker", body: "Medicals, permits, insurance on record" },
                { icon: "bi-calendar2-week-fill", title: "Faster start dates", body: "Costs cleared in days, not months" },
                { icon: "bi-headset", title: "One account manager", body: "Single point of contact end to end" },
                { icon: "bi-bar-chart-fill", title: "Retention reporting", body: "Placement health you can audit" },
              ]}
            />
            {/* S3 — offices */}
            <CompanyOffices offices={p.offices} />
            {/* S4 — partner employers */}
            {partners.data ? (
              <CompanyPartners employers={partners.data} />
            ) : (
              <SectionSkeleton label="Loading partner employers" cards={6} />
            )}
            {/* S5 — compliance */}
            <CompanyCompliance
              pillars={p.compliance}
              commissions={p.commissions}
              onReport={() =>
                setContact({
                  title: "Report a compliance concern",
                  defaults: {
                    topic: "Compliance concern",
                    message: "I'd like to report a compliance concern about a recruiter, employer or placement.",
                  },
                })
              }
            />
            {/* S5b — governance first */}
            <NavyBand
              label="Governance first"
              title="Money and data, under audit"
              sub="The controls behind every placement."
              points={[
                { icon: "bi-journal-check", title: "Audited ledger", body: "Every movement reconciled nightly" },
                { icon: "bi-shield-lock-fill", title: "Data stays in Kenya", body: "Data Protection Act, 2019 compliant" },
                { icon: "bi-person-check-fill", title: "KYC on every account", body: "Tiered limits, verified identities" },
                { icon: "bi-key-fill", title: "Role-scoped access", body: "RBAC with full action trails" },
              ]}
            />
            {/* S6 — press & milestones */}
            <CompanyPress
              items={p.press}
              pressKit={pressKit}
              onMedia={() =>
                setContact({
                  title: "Media enquiries",
                  defaults: {
                    topic: "Press & media",
                    message: "Hello — I'm a journalist and would like to speak with WORKMO about labour-migration financing.",
                  },
                })
              }
            />
            {/* S7 — careers + CTA */}
            <CompanyCareers
              roles={p.careers}
              onPartner={openPartner}
              onApply={(r) =>
                setContact({
                  title: `Apply — ${r.title}`,
                  defaults: { topic: "Careers at WORKMO", message: `Hello — I'd like to apply for the ${r.title} role (${r.location}).` },
                })
              }
            />
          </>
        ) : (
          <>
            <SectionSkeleton label="Loading company profile" cards={2} height={260} />
            <SectionSkeleton label="Loading offices" cards={3} />
            <SectionSkeleton label="Loading partner employers" cards={6} />
          </>
        )}
      </main>
      <SiteFooter footerNav={FOOTER_NAV} sos={SOS_LINE} office={OFFICE} />
      {contact ? <ContactModal open onClose={() => setContact(null)} defaults={contact.defaults} title={contact.title} /> : null}
    </div>
  );
}
