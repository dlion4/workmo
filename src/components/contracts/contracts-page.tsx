"use client";

/* H-6 Contracts (`/contracts`) — all 8 sections via TanStack Query; the
   coverage-preview modal (shared with H-1) loads lazily on first open. */

import dynamic from "@/compat/dynamic";
import { useState } from "react";
import Link from "@/components/ui/wm-link";
import type { ContractInfo } from "@/types";
import { MarketingNav } from "@/components/marketing/marketing-nav";
import { SiteFooter } from "@/components/marketing/site-footer";
import { DottedFlow, RibbonRow } from "@/components/marketing/modern-blocks";
import { ModalLoading } from "@/components/ui/modal-loading";
import { Reveal } from "@/components/ui/reveal";
import { ContractsHeader } from "@/components/contracts/contracts-header";
import { ContractsCards } from "@/components/contracts/contracts-cards";
import { ContractsLocal } from "@/components/contracts/contracts-local";
import { ContractsMatrix } from "@/components/contracts/contracts-matrix";
import { ContractsRepayment } from "@/components/contracts/contracts-repayment";
import { ContractsEligibility, ContractsFaq } from "@/components/contracts/contracts-eligibility";
import { useContractsPage } from "@/services/hooks";
import { FOOTER_NAV, NAV_LINKS, OFFICE, SOS_LINE } from "@/data/landing";

const CoverageModal = dynamic(() => import("@/components/home/modals").then((m) => m.CoverageModal), {
  ssr: false,
  loading: () => <ModalLoading />,
});

export function ContractsPage() {
  const q = useContractsPage();
  const contracts = q.data?.contracts;
  const [preview, setPreview] = useState<ContractInfo | null>(null);
  const local = contracts?.find((c) => c.type === "local-first");

  return (
    <div className="wm-page page-contracts">
      <MarketingNav links={NAV_LINKS} />
      <main>
        {contracts ? (
          <>
            <ContractsHeader contracts={contracts} />
            <ContractsCards contracts={contracts} onPreview={setPreview} />
            {/* from cover to clearance */}
            <DottedFlow
              label="From cover to clearance"
              title="Costs cleared before you fly"
              nodes={[
                { icon: "bi-file-earmark-check-fill", title: "Quote, line by line", body: "Every cost shown before you sign" },
                { icon: "bi-cash-coin", title: "WORKMO pays upfront", body: "Visa, medical, ticket, training" },
                { icon: "bi-calendar2-check", title: "You repay from salary", body: "Small fixed instalments" },
              ]}
              cta={{ href: "#contracts-matrix", text: "Compare contracts" }}
            />
            {local ? <ContractsLocal contract={local} onPreview={setPreview} /> : null}
            <ContractsMatrix contracts={contracts} />
            <ContractsRepayment />
            <ContractsEligibility />
            <ContractsFaq />
            {/* included in every contract */}
            <RibbonRow
              label="Included in every contract"
              title="No fine-print surprises"
              items={[
                { icon: "bi-shield-plus", text: "Insurance cover" },
                { icon: "bi-telephone-inbound-fill", text: "24/7 SOS" },
                { icon: "bi-graph-up-arrow", text: "Repayment tracking" },
                { icon: "bi-file-earmark-arrow-down", text: "Monthly statements" },
                { icon: "bi-lock-fill", text: "No hidden fees" },
              ]}
            />
            {/* S8 — CTA */}
            <section className="wm-cta" aria-labelledby="ct-cta-heading">
              <div className="container">
                <Reveal className="wm-cta__inner text-center">
                  <span className="wm-label" style={{ color: "var(--text-on-navy-muted)" }}>No commitment yet</span>
                  <h2 id="ct-cta-heading" className="mt-2 mb-2" style={{ fontSize: "var(--fs-h1)", color: "var(--text-on-navy)" }}>
                    Choose your contract when you apply
                  </h2>
                  <p className="mx-auto mb-4" style={{ maxWidth: 560, color: "var(--text-on-navy-muted)" }}>
                    Sign up free, save a job, then pick the contract — you&apos;ll see the full coverage breakdown before you sign.
                  </p>
                  <div className="d-flex flex-wrap justify-content-center gap-2">
                    <Link href="/auth/signup?intent=contract" className="wm-btn wm-btn--accent wm-btn--lg">
                      Choose your contract <i className="bi bi-arrow-right" aria-hidden="true" />
                    </Link>
                    <Link href="/jobs" className="wm-btn wm-btn--lg wm-cta__ghost">
                      Browse jobs first <i className="bi bi-arrow-right" aria-hidden="true" />
                    </Link>
                  </div>
                </Reveal>
              </div>
            </section>
          </>
        ) : (
          <section className="wm-section" aria-busy="true" aria-label="Loading contracts">
            <div className="container">
              <div className="row row-cols-1 row-cols-md-2 row-cols-xl-3 g-3">
                {Array.from({ length: 6 }).map((_, i) => (
                  <div className="col" key={i}><div className="wm-skeleton" style={{ height: 420 }} /></div>
                ))}
              </div>
            </div>
          </section>
        )}
      </main>
      <SiteFooter footerNav={FOOTER_NAV} sos={SOS_LINE} office={OFFICE} />
      {preview ? <CoverageModal open contract={preview} onClose={() => setPreview(null)} /> : null}
    </div>
  );
}
