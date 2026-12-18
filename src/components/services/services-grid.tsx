"use client";

/* H-4 S2 — SERVICE GRID: 8 cards — what it includes, which contracts pay for it,
   speed, and a CTA to signup (prefilled with the service). */

import Link from "@/components/ui/wm-link";
import type { CoverageRow, ServiceCatalogItem } from "@/types";
import { Reveal } from "@/components/ui/reveal";
import { ContractChip } from "@/components/ui/badges";
import { contractByType } from "@/data/contracts";
import { coveredContracts } from "@/data/services-page";

interface ServicesGridProps {
  services: ServiceCatalogItem[];
  rows: CoverageRow[];
}

export function ServicesGrid({ services, rows }: ServicesGridProps) {
  const bySlug = new Map(rows.map((r) => [r.slug, r]));

  return (
    <section id="service-grid" className="wm-section" aria-labelledby="grid-heading">
      <div className="container">
        <Reveal className="mb-4">
          <span className="wm-label">Service grid</span>
          <h2 id="grid-heading" className="mt-1 mb-1" style={{ fontSize: "var(--fs-h2)" }}>
            Eight services, one clear price list
          </h2>
          <p className="text-secondary mb-0" style={{ maxWidth: 680 }}>
            Each card shows what is included, how fast it moves, and which contracts already pay for it — so you
            never pay twice.
          </p>
        </Reveal>

        <div className="row row-cols-1 row-cols-md-2 row-cols-xl-4 g-3">
          {services.map((s, i) => {
            const row = bySlug.get(s.slug);
            const covered = row ? coveredContracts(row.cells) : [];
            return (
              <div className="col" key={s.slug}>
                <Reveal index={i} className="h-100">
                  <article className="wm-card wm-svc wm-hover-lift d-flex flex-column">
                    <div className="d-flex align-items-start justify-content-between gap-2 mb-3">
                      <span className="wm-svc__icon" aria-hidden="true">
                        <i className={`bi ${s.icon}`} />
                      </span>
                      <span className="wm-chip wm-num">{s.priceLabel}</span>
                    </div>
                    <h3 className="h6 mb-1">{s.name}</h3>
                    <p className="text-secondary mb-2" style={{ fontSize: "var(--fs-sm)" }}>{s.tagline}</p>
                    <ul className="wm-checklist mb-3">
                      {s.includes.map((it) => (
                        <li key={it}>
                          <i className="bi bi-check2 me-2" aria-hidden="true" />
                          {it}
                        </li>
                      ))}
                    </ul>
                    <div className="mt-auto">
                      <div className="wm-label mb-1">Covered by</div>
                      <div className="d-flex flex-wrap gap-1 mb-3">
                        {covered.length === 0 ? (
                          <span className="wm-chip">Paid by you</span>
                        ) : (
                          covered.slice(0, 3).map((t) => {
                            const c = contractByType(t);
                            return c ? <ContractChip key={t} type={t} label={c.label} /> : null;
                          })
                        )}
                        {covered.length > 3 ? <span className="wm-chip wm-num">+{covered.length - 3} more</span> : null}
                      </div>
                      <div className="wm-svc__eta d-flex align-items-center gap-2 mb-3">
                        <i className="bi bi-stopwatch" aria-hidden="true" />
                        <span className="wm-num">{s.defaultEta}</span>
                      </div>
                      <Link href={`/auth/signup?service=${s.slug}`} className="wm-btn wm-btn--primary wm-btn--sm w-100">
                        Get this service <i className="bi bi-arrow-right" aria-hidden="true" />
                      </Link>
                    </div>
                  </article>
                </Reveal>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
