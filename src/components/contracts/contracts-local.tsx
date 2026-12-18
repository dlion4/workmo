"use client";

/* H-6 S3 — LOCAL FIRST-MONTH-COVER (sky): first month covered, repay over 3 months.
   Apply → submit details → WORKMO verifies → approves. Anchor: #local (linked from /jobs). */

import Link from "@/components/ui/wm-link";
import type { ContractInfo } from "@/types";
import { Reveal } from "@/components/ui/reveal";
import { ContractChip } from "@/components/ui/badges";
import { kes } from "@/data/format";
import { LOCAL_EXAMPLE, LOCAL_STEPS } from "@/data/contracts-page";

export function ContractsLocal({ contract, onPreview }: { contract: ContractInfo; onPreview: (c: ContractInfo) => void }) {
  return (
    <section id="local" className="wm-section wm-band" aria-labelledby="local-heading">
      <div className="container">
        <div className="row g-4 align-items-center">
          <div className="col-12 col-lg-5">
            <Reveal>
              <ContractChip type="local-first" label={contract.label} />
              <h2 id="local-heading" className="mt-2 mb-2" style={{ fontSize: "var(--fs-h2)" }}>
                Local job? Your first month is on us.
              </h2>
              <p className="text-secondary mb-3">{contract.tagline} Built for verified jobs in Kenya — no passport, visa or ticket needed.</p>
              <div className="wm-local-ex mb-3">
                <div>
                  <div className="wm-label">WORKMO covers</div>
                  <div className="wm-num fw-bold">{kes(LOCAL_EXAMPLE.coverKes)}</div>
                </div>
                <i className="bi bi-arrow-right text-secondary" aria-hidden="true" />
                <div>
                  <div className="wm-label">You repay</div>
                  <div className="wm-num fw-bold">{kes(LOCAL_EXAMPLE.instalmentKes)} × {LOCAL_EXAMPLE.months}</div>
                </div>
                <div className="ms-auto text-end">
                  <div className="wm-label">Interest</div>
                  <div className="wm-num fw-bold">{LOCAL_EXAMPLE.ratePct}%</div>
                </div>
              </div>
              <div className="d-flex flex-wrap gap-2">
                <Link href="/auth/signup?contract=local-first" className="wm-btn wm-btn--primary">
                  Apply for First-Month-Cover <i className="bi bi-arrow-right" aria-hidden="true" />
                </Link>
                <Link href="/jobs?scope=local" className="wm-btn wm-btn--outline">
                  <i className="bi bi-geo-alt" aria-hidden="true" /> Browse local jobs
                </Link>
                <button type="button" className="wm-btn wm-btn--ghost" onClick={() => onPreview(contract)}>
                  <i className="bi bi-eye" aria-hidden="true" /> Preview coverage
                </button>
              </div>
            </Reveal>
          </div>
          <div className="col-12 col-lg-7">
            <ol className="wm-steps4">
              {LOCAL_STEPS.map((s, i) => (
                <li key={s.title}>
                  <Reveal index={i} className="h-100">
                    <div className="wm-card wm-step4 h-100">
                      <div className="d-flex align-items-center gap-2 mb-2">
                        <span className="wm-step4__num wm-num" aria-hidden="true">{i + 1}</span>
                        <i className={`bi ${s.icon} wm-step4__icon`} aria-hidden="true" />
                      </div>
                      <h3 className="h6 mb-1">{s.title}</h3>
                      <p className="text-secondary mb-0" style={{ fontSize: "var(--fs-sm)" }}>{s.body}</p>
                    </div>
                  </Reveal>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
