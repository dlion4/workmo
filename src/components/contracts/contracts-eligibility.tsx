"use client";

/* H-6 S6 — ELIGIBILITY & VERIFICATION + S7 FAQ accordion. */

import { Reveal } from "@/components/ui/reveal";
import { ELIGIBILITY_CHECKS, FAQ } from "@/data/contracts-page";

export function ContractsEligibility() {
  return (
    <section id="eligibility" className="wm-section" aria-labelledby="elig-heading">
      <div className="container">
        <Reveal className="mb-4">
          <span className="wm-label">Eligibility & verification</span>
          <h2 id="elig-heading" className="mt-1 mb-1" style={{ fontSize: "var(--fs-h2)" }}>
            What we check before we finance
          </h2>
          <p className="text-secondary mb-0" style={{ maxWidth: 640 }}>Verification usually takes 2–4 working days. You see each check&apos;s status on your timeline.</p>
        </Reveal>
        <div className="row row-cols-1 row-cols-sm-2 row-cols-lg-3 g-3">
          {ELIGIBILITY_CHECKS.map((c, i) => (
            <div className="col" key={c.title}>
              <Reveal index={i} className="h-100">
                <div className="wm-card wm-check wm-hover-lift h-100">
                  <div className="d-flex align-items-start justify-content-between gap-2 mb-2">
                    <span className="wm-check__icon" aria-hidden="true"><i className={`bi ${c.icon}`} /></span>
                    <span className="wm-chip">{c.applies}</span>
                  </div>
                  <h3 className="h6 mb-1">{c.title}</h3>
                  <p className="text-secondary mb-0" style={{ fontSize: "var(--fs-sm)" }}>{c.body}</p>
                </div>
              </Reveal>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function ContractsFaq() {
  return (
    <section id="faq" className="wm-section wm-band" aria-labelledby="faq-heading">
      <div className="container">
        <div className="row g-4">
          <div className="col-12 col-lg-4">
            <Reveal>
              <span className="wm-label">FAQ</span>
              <h2 id="faq-heading" className="mt-1 mb-2" style={{ fontSize: "var(--fs-h2)" }}>Straight answers</h2>
              <p className="text-secondary mb-0">The questions families ask most before a worker signs.</p>
            </Reveal>
          </div>
          <div className="col-12 col-lg-8">
            <Reveal>
              <div className="wm-accordion">
                {FAQ.map((f, i) => (
                  <details key={f.q} className="wm-acc" open={i === 0}>
                    <summary>
                      <span className="wm-acc__title">{f.q}</span>
                      <i className="bi bi-chevron-down wm-acc__chev" aria-hidden="true" />
                    </summary>
                    <div className="wm-acc__body">
                      <p className="mb-0 text-secondary">{f.a}</p>
                    </div>
                  </details>
                ))}
              </div>
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}
