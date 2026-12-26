"use client";

/* H-1 S5b — SAFETY & PROTECTION: rounded navy band with a dotted-route motif.
   Short, icon-led — what keeps a WORKMO placement safe end to end. */

import { Reveal } from "@/components/ui/reveal";

const POINTS = [
  { icon: "bi-telephone-inbound-fill", title: "24/7 SOS line", body: "One press reaches a live agent" },
  { icon: "bi-patch-check-fill", title: "Vetted employers", body: "Licences checked before a job posts" },
  { icon: "bi-shield-plus", title: "Insured placements", body: "Cover from departure to return" },
  { icon: "bi-chat-heart", title: "Family updates", body: "Nominated contact kept in the loop" },
];

export function SafetyBand() {
  return (
    <section className="wm-section wm-safety" aria-labelledby="safety-heading">
      <div className="container">
        <Reveal>
          <div className="wm-safety__panel">
            <div className="wm-safety__dots" aria-hidden="true" />
            <div className="row align-items-center g-4">
              <div className="col-12 col-lg-4">
                <span className="wm-label wm-safety__label">Safety, built in</span>
                <h2 id="safety-heading" style={{ fontSize: "var(--fs-h2)", color: "#fff" }}>
                  You&apos;re never on your own out there
                </h2>
                <p className="mb-0" style={{ color: "rgba(255,255,255,0.72)", fontSize: "var(--fs-sm)" }}>
                  Every placement carries the same protection layer — funded before you fly.
                </p>
              </div>
              <div className="col-12 col-lg-8">
                <div className="row row-cols-1 row-cols-sm-2 g-3">
                  {POINTS.map((p, i) => (
                    <div className="col" key={p.title}>
                      <Reveal index={i}>
                        <div className="wm-safety__item">
                          <span className="wm-safety__icon" aria-hidden="true">
                            <i className={`bi ${p.icon}`} />
                          </span>
                          <div>
                            <strong style={{ color: "#fff" }}>{p.title}</strong>
                            <span className="d-block" style={{ color: "rgba(255,255,255,0.65)", fontSize: "var(--fs-sm)" }}>{p.body}</span>
                          </div>
                        </div>
                      </Reveal>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
