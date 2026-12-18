"use client";

/* H-2 S3 — MISSION & MODEL: "Work now, pay later" explained for families +
   a transparent sample calculation in kes(). */

import Link from "@/components/ui/wm-link";
import type { AboutModel } from "@/types";
import { Reveal } from "@/components/ui/reveal";
import { kes } from "@/data/format";

export function AboutModel({ model }: { model: AboutModel }) {
  const total = model.sampleInstalmentKes * model.sampleMonths;
  return (
    <section className="wm-section wm-band" aria-labelledby="model-heading">
      <div className="container">
        <Reveal className="text-center mb-5">
          <span className="wm-label">Mission & model</span>
          <h2 id="model-heading" className="mt-1 mb-2" style={{ fontSize: "var(--fs-h2)" }}>
            Work now. Pay later. Here's exactly how.
          </h2>
          <p className="text-secondary mx-auto mb-0" style={{ maxWidth: 680 }}>
            In one line for the family at home: <strong className="text-primary">we pay what stands between you and
            the job today; you pay us back, shilling by shilling, only after the salary starts.</strong>
          </p>
        </Reveal>

        <div className="row row-cols-1 row-cols-md-3 g-3 mb-3">
          {model.columns.map((col, i) => (
            <div className="col" key={col.id}>
              <Reveal index={i} className="h-100">
                <div className="wm-card wm-model-col wm-hover-lift d-flex flex-column">
                  <span className="wm-model-col__icon" aria-hidden="true">
                    <i className={`bi ${col.icon}`} />
                  </span>
                  <h3 className="h5 mt-2 mb-1">{col.title}</h3>
                  <p className="text-secondary mb-3" style={{ fontSize: "var(--fs-sm)" }}>{col.body}</p>
                  <ul className="list-unstyled wm-model-col__list mb-0">
                    {col.items.map((it) => (
                      <li key={it}>
                        <i className="bi bi-check2-circle me-2" style={{ color: "var(--brand-secondary)" }} aria-hidden="true" />
                        {it}
                      </li>
                    ))}
                  </ul>
                </div>
              </Reveal>
            </div>
          ))}
        </div>

        <Reveal index={3}>
          <div className="wm-card wm-model-sample">
            <div className="row align-items-center g-3">
              <div className="col-12 col-md-5">
                <span className="wm-label">See it in numbers — sample Gulf placement</span>
                <p className="text-secondary mt-1 mb-0" style={{ fontSize: "var(--fs-sm)" }}>
                  A security guard job in Riyadh under <strong>Total Cover</strong>: every upfront cost is financed,
                  then repaid from the KES 96,000 monthly salary.
                </p>
              </div>
              <div className="col-12 col-md-7">
                <div className="d-flex flex-wrap gap-2">
                  <span className="wm-chip wm-chip--info wm-num"><i className="bi bi-wallet2" aria-hidden="true" /> WORKMO finances {kes(model.sampleFinancedKes)}</span>
                  <i className="bi bi-arrow-right text-tertiary align-self-center" aria-hidden="true" />
                  <span className="wm-chip wm-chip--ok wm-num"><i className="bi bi-receipt" aria-hidden="true" /> You repay {kes(model.sampleInstalmentKes)}/mo × {model.sampleMonths} months</span>
                  <i className="bi bi-arrow-right text-tertiary align-self-center" aria-hidden="true" />
                  <span className="wm-chip wm-num"><i className="bi bi-safe" aria-hidden="true" /> {kes(total)} total — no interest surprises</span>
                </div>
                <div className="mt-2" style={{ fontSize: "var(--fs-sm)" }}>
                  <Link href="/contracts" className="text-decoration-none fw-semibold" style={{ color: "var(--brand-primary)" }}>
                    Compare all contracts and their rates <i className="bi bi-arrow-right" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
