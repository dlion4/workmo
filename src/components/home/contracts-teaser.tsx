"use client";

/* H-1 S4 — CONTRACTS TEASER: 6 contract-type chips; each opens the
   coverage-preview modal. "All contracts" → /contracts. */

import Link from "@/components/ui/wm-link";
import type { ContractInfo } from "@/types";
import { Reveal } from "@/components/ui/reveal";
import { ContractChip } from "@/components/ui/badges";
import { contractChipClass } from "@/data/format";

interface ContractsTeaserProps {
  contracts: ContractInfo[];
  onPreview: (type: ContractInfo["type"]) => void;
}

export function ContractsTeaser({ contracts, onPreview }: ContractsTeaserProps) {
  return (
    <section className="wm-section wm-band" aria-labelledby="contracts-heading">
      <div className="container">
        <Reveal className="d-flex flex-wrap align-items-end justify-content-between gap-3 mb-4">
          <div>
            <span className="wm-label">Financing contracts</span>
            <h2 id="contracts-heading" className="mt-1 mb-1" style={{ fontSize: "var(--fs-h2)" }}>
              Pick how the upfront costs get covered
            </h2>
            <p className="text-secondary mb-0" style={{ maxWidth: 640 }}>
              Six Work-Now-Pay-Later contracts (plus Local First-Month-Cover for Kenyan jobs). Tap one to preview
              exactly what WORKMO covers on a sample placement.
            </p>
          </div>
          <Link href="/contracts" className="wm-btn wm-btn--primary">
            All contracts <i className="bi bi-arrow-right" aria-hidden="true" />
          </Link>
        </Reveal>

        <div className="row row-cols-1 row-cols-sm-2 row-cols-lg-3 g-3">
          {contracts.map((c, i) => (
            <div className="col" key={c.type}>
              <Reveal index={i} className="h-100">
                <button
                  type="button"
                  className="wm-card wm-contract wm-hover-lift text-start"
                  onClick={() => onPreview(c.type)}
                  aria-label={`Preview coverage for ${c.label} contract`}
                >
                  <div className="d-flex align-items-center justify-content-between mb-2">
                    <span className={`wm-contract__icon`} style={{ color: `var(${c.colorVar})` }} aria-hidden="true">
                      <i className={`bi ${c.icon}`} />
                    </span>
                    <ContractChip type={c.type} label={c.label} />
                  </div>
                  <h3 className="h6 mb-1">{c.label}</h3>
                  <p className="text-secondary mb-2" style={{ fontSize: "var(--fs-sm)" }}>{c.tagline}</p>
                  <span className="wm-contract__hint">
                    <i className="bi bi-eye" aria-hidden="true" /> Preview coverage
                  </span>
                </button>
              </Reveal>
            </div>
          ))}
        </div>
        <Reveal index={contracts.length} className="mt-3">
          <p className="text-secondary mb-0" style={{ fontSize: "var(--fs-sm)" }}>
            <i className="bi bi-geo-alt-fill me-1" aria-hidden="true" style={{ color: "var(--contract-local-first)" }} />
            Local Kenyan jobs? The <span className={`wm-chip wm-chip--dot ${contractChipClass("local-first")}`}>Local First-Month-Cover</span> contract
            covers your first month and you repay over 3 months — see it on the{" "}
            <Link href="/jobs">jobs board</Link>.
          </p>
        </Reveal>
      </div>
    </section>
  );
}
