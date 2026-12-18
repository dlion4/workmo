"use client";

/* H-6 S2 — CONTRACT CARDS (6) + a Customizable split builder.
   Each card: colour chip, how it works, sample split in KES, rate, eligibility,
   "Preview coverage" (modal) and "Choose" (signup prefilled). */

import { useMemo, useState, type CSSProperties } from "react";
import Link from "@/components/ui/wm-link";
import type { ContractInfo, LineItem } from "@/types";
import { Reveal } from "@/components/ui/reveal";
import { ContractChip } from "@/components/ui/badges";
import { kes } from "@/data/format";
import { SAMPLE_LINE_COSTS } from "@/data/contracts";
import { HOW_IT_WORKS, computeSplit } from "@/data/contracts-page";

interface ContractsCardsProps {
  contracts: ContractInfo[];
  onPreview: (c: ContractInfo) => void;
}

const rateLabel = (c: ContractInfo) =>
  c.ratePct ? `${c.ratePct}% interest` : c.feesKes ? `${kes(c.feesKes)} one-off fee` : "Free · no interest";

export function ContractsCards({ contracts, onPreview }: ContractsCardsProps) {
  const abroad = contracts.filter((c) => c.type !== "local-first");
  const custom = contracts.find((c) => c.type === "customizable");

  return (
    <section id="cards" className="wm-section" aria-labelledby="cards-heading">
      <div className="container">
        <Reveal className="mb-4">
          <span className="wm-label">The contracts</span>
          <h2 id="cards-heading" className="mt-1 mb-1" style={{ fontSize: "var(--fs-h2)" }}>
            Six ways to pay for a job abroad
          </h2>
          <p className="text-secondary mb-0" style={{ maxWidth: 680 }}>
            Figures use a sample Gulf placement with <span className="wm-num fw-semibold">{kes(246000)}</span> of upfront costs.
          </p>
        </Reveal>

        <div className="row row-cols-1 row-cols-md-2 row-cols-xl-3 g-3">
          {abroad.map((c, i) => {
            const s = computeSplit(c);
            const style = { ["--wm-ct" as never]: `var(${c.colorVar})` } as CSSProperties;
            return (
              <div className="col" key={c.type}>
                <Reveal index={i} className="h-100">
                  <article id={`c-${c.type}`} className="wm-card wm-ctcard wm-hover-lift d-flex flex-column" style={style}>
                    <div className="d-flex align-items-start justify-content-between gap-2 mb-2">
                      <span className="wm-ctcard__icon" aria-hidden="true">
                        <i className={`bi ${c.icon}`} />
                      </span>
                      <ContractChip type={c.type} label={c.label} />
                    </div>
                    <h3 className="h5 mb-1">{c.label}</h3>
                    <p className="text-secondary mb-3" style={{ fontSize: "var(--fs-sm)" }}>{c.tagline}</p>
                    <ul className="wm-ctcard__list mb-3">
                      {HOW_IT_WORKS[c.type].map((p) => (
                        <li key={p}>
                          <i className="bi bi-check2 me-2" aria-hidden="true" />
                          {p}
                        </li>
                      ))}
                    </ul>
                    <div className="wm-split mb-3" aria-label={`WORKMO pays ${kes(s.workmoKes)}, you pay ${kes(s.workerKes)}`}>
                      <div className="wm-split__bar" aria-hidden="true">
                        <span className="wm-split__workmo" style={{ width: `${(s.workmoKes / s.totalKes) * 100}%` }} />
                        <span className="wm-split__sponsor" style={{ width: `${(s.sponsorKes / s.totalKes) * 100}%` }} />
                      </div>
                      <div className="wm-split__legend">
                        <span><i className="wm-split__dot wm-split__dot--workmo" aria-hidden="true" /> WORKMO <strong className="wm-num">{kes(s.workmoKes)}</strong></span>
                        {s.sponsorKes ? (
                          <span><i className="wm-split__dot wm-split__dot--sponsor" aria-hidden="true" /> Sponsor <strong className="wm-num">{kes(s.sponsorKes)}</strong></span>
                        ) : (
                          <span><i className="wm-split__dot" aria-hidden="true" /> You <strong className="wm-num">{kes(s.workerKes)}</strong></span>
                        )}
                      </div>
                    </div>
                    <dl className="wm-ctcard__meta mb-3">
                      <div><dt>Cost</dt><dd className="wm-num">{rateLabel(c)}</dd></div>
                      <div><dt>Repayment</dt><dd>{c.repaymentDefault}</dd></div>
                      <div><dt>Eligibility</dt><dd>{c.eligibility}</dd></div>
                    </dl>
                    <div className="d-flex gap-2 mt-auto">
                      <button type="button" className="wm-btn wm-btn--outline wm-btn--sm flex-fill" onClick={() => onPreview(c)}>
                        <i className="bi bi-eye" aria-hidden="true" /> Preview coverage
                      </button>
                      <Link href={`/auth/signup?contract=${c.type}`} className="wm-btn wm-btn--primary wm-btn--sm flex-fill">
                        Choose <i className="bi bi-arrow-right" aria-hidden="true" />
                      </Link>
                    </div>
                  </article>
                </Reveal>
              </div>
            );
          })}
        </div>

        {custom ? <CustomBuilder contract={custom} /> : null}
      </div>
    </section>
  );
}

/** Customizable: tick the items you'll pay; WORKMO covers the rest. */
function CustomBuilder({ contract }: { contract: ContractInfo }) {
  const [mine, setMine] = useState<LineItem[]>(["passport", "medical"]);
  const s = useMemo(() => computeSplit(contract, mine), [contract, mine]);
  const toggle = (it: LineItem) => setMine((m) => (m.includes(it) ? m.filter((x) => x !== it) : [...m, it]));

  return (
    <Reveal className="mt-4">
      <div className="wm-card wm-builder">
        <div className="row g-4 align-items-start">
          <div className="col-12 col-lg-7">
            <span className="wm-label">Customizable · build your split</span>
            <h3 className="h5 mt-1 mb-1">Tick what you&apos;ll pay yourself</h3>
            <p className="text-secondary mb-3" style={{ fontSize: "var(--fs-sm)" }}>
              Everything you leave unticked is covered by WORKMO and repaid from salary.
            </p>
            <div className="wm-builder__grid">
              {SAMPLE_LINE_COSTS.map(({ item, label, costKes }) => {
                const on = mine.includes(item);
                return (
                  <label key={item} className={`wm-builder__item${on ? " is-on" : ""}`}>
                    <input type="checkbox" className="form-check-input" checked={on} onChange={() => toggle(item)} />
                    <span className="flex-grow-1">{label}</span>
                    <span className="wm-num text-secondary">{kes(costKes)}</span>
                  </label>
                );
              })}
            </div>
          </div>
          <div className="col-12 col-lg-5">
            <div className="wm-builder__result" aria-live="polite">
              <div className="wm-label">You pay upfront</div>
              <div className="wm-builder__big wm-num">{kes(s.workerKes)}</div>
              <div className="wm-label mt-3">WORKMO finances</div>
              <div className="wm-builder__big wm-builder__big--blue wm-num">{kes(s.workmoKes)}</div>
              <div className="text-secondary mt-2 wm-num" style={{ fontSize: "var(--fs-sm)" }}>
                ≈ {kes(Math.round((s.workmoKes * 1.055) / 12))}/month over 12 months at {contract.ratePct}%
              </div>
              <Link href={`/auth/signup?contract=customizable&pay=${mine.join(",")}`} className="wm-btn wm-btn--accent w-100 mt-3">
                Start with this split <i className="bi bi-arrow-right" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </Reveal>
  );
}
