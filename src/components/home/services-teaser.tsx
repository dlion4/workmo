"use client";

/* H-1 S6 — SERVICES TEASER: 5 service chips → /services. */

import Link from "@/components/ui/wm-link";
import type { ServiceInfo } from "@/types";
import { Reveal } from "@/components/ui/reveal";
import { kes } from "@/data/format";

interface ServicesTeaserProps {
  services: ServiceInfo[];
}

export function ServicesTeaser({ services }: ServicesTeaserProps) {
  return (
    <section className="wm-section wm-band" aria-labelledby="services-heading">
      <div className="container">
        <Reveal className="d-flex flex-wrap align-items-end justify-content-between gap-3 mb-4">
          <div>
            <span className="wm-label">Facilitation services</span>
            <h2 id="services-heading" className="mt-1 mb-1" style={{ fontSize: "var(--fs-h2)" }}>
              Everything around the job, handled
            </h2>
            <p className="text-secondary mb-0" style={{ maxWidth: 640 }}>
              Transport, training, accommodation, documents and a 24/7 SOS line — bundled with your contract or standalone.
            </p>
          </div>
          <Link href="/services" className="wm-btn wm-btn--primary">
            All services <i className="bi bi-arrow-right" aria-hidden="true" />
          </Link>
        </Reveal>

        <div className="row row-cols-1 row-cols-sm-2 row-cols-lg-3 g-3">
          {services.map((s, i) => (
            <div className="col" key={s.id}>
              <Reveal index={i} className="h-100">
                <Link href="/services" className="wm-card wm-service wm-hover-lift d-flex flex-column text-decoration-none">
                  <div className="d-flex align-items-center justify-content-between mb-2">
                    <span className="wm-service__icon" aria-hidden="true">
                      <i className={`bi ${s.icon}`} />
                    </span>
                    {s.priceKes ? (
                      <span className="wm-chip wm-num">from {kes(s.priceKes)}</span>
                    ) : (
                      <span className="wm-chip wm-chip--ok">Included with contracts</span>
                    )}
                  </div>
                  <h3 className="h6 mb-1">{s.name}</h3>
                  <p className="text-secondary mb-0 mt-auto" style={{ fontSize: "var(--fs-sm)" }}>{s.blurb}</p>
                </Link>
              </Reveal>
            </div>
          ))}
          {/* 6th tile: link card to all services */}
          <div className="col">
            <Reveal index={services.length} className="h-100">
              <Link href="/services" className="wm-card wm-service wm-service--more wm-hover-lift d-flex flex-column align-items-start justify-content-center text-decoration-none">
                <span className="wm-service__icon mb-2" aria-hidden="true"><i className="bi bi-grid-fill" /></span>
                <span className="fw-bold">…and wallet, virtual account, loans & savings</span>
                <span className="text-secondary mt-1" style={{ fontSize: "var(--fs-sm)" }}>
                  See all 8 services <i className="bi bi-arrow-right" aria-hidden="true" />
                </span>
              </Link>
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}
