"use client";

/* H-4 S4 — DOCUMENT PIPELINE: passport → medical → visa → offer letter → air
   ticket → clearance, drawn as an os-draw flow, plus a region-aware checklist
   (Gulf · Europe · USA · Japan · Canada). */

import { useState } from "react";
import type { PipelineStep, RegionChecklist, Region } from "@/types";
import { Reveal } from "@/components/ui/reveal";
import { REQUIREMENT_LABEL, REGION_LABEL } from "@/data/format";

const BY: Record<PipelineStep["by"], { label: string; cls: string }> = {
  worker: { label: "You", cls: "wm-chip--warn" },
  workmo: { label: "WORKMO", cls: "wm-chip--info" },
  employer: { label: "Employer", cls: "wm-chip--ok" },
};

interface ServicesPipelineProps {
  steps: PipelineStep[];
  checklists: RegionChecklist[];
}

export function ServicesPipeline({ steps, checklists }: ServicesPipelineProps) {
  const [region, setRegion] = useState<Region>("gulf");
  const active = checklists.find((c) => c.region === region) ?? checklists[0];

  return (
    <section id="pipeline" className="wm-section" aria-labelledby="pipeline-heading">
      <div className="container">
        <Reveal className="mb-4">
          <span className="wm-label">Document pipeline</span>
          <h2 id="pipeline-heading" className="mt-1 mb-1" style={{ fontSize: "var(--fs-h2)" }}>
            Six documents, one tracked route to the airport
          </h2>
          <p className="text-secondary mb-0" style={{ maxWidth: 680 }}>
            Every document has an owner. You always know who holds the next step and how long it takes.
          </p>
        </Reveal>

        <Reveal className="wm-flow-wrap mb-5">
          <div className="wm-flow__line" aria-hidden="true" />
          <ol className="wm-flow">
            {steps.map((s) => {
              const by = BY[s.by];
              return (
                <li className="wm-flow__step" key={s.id}>
                  <div className="wm-card wm-flow__card h-100">
                    <div className="d-flex align-items-center justify-content-between mb-2">
                      <span className="wm-flow__num wm-num" aria-hidden="true">{s.order}</span>
                      <span className={`wm-chip ${by.cls}`}>Owner: {by.label}</span>
                    </div>
                    <span className="wm-flow__icon" aria-hidden="true">
                      <i className={`bi ${s.icon}`} />
                    </span>
                    <h3 className="h6 mt-2 mb-1">{s.title}</h3>
                    <div className="wm-num fw-semibold mb-1" style={{ fontSize: "var(--fs-sm)" }}>
                      <i className="bi bi-hourglass-split me-1" aria-hidden="true" />
                      {s.duration}
                    </div>
                    <p className="text-secondary mb-0" style={{ fontSize: "var(--fs-sm)" }}>{s.checks}</p>
                  </div>
                </li>
              );
            })}
          </ol>
        </Reveal>

        <Reveal>
          <div className="wm-card wm-region">
            <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 mb-3">
              <div>
                <span className="wm-label">Region-aware checklist</span>
                <h3 className="h5 mb-0 mt-1">What your destination asks for</h3>
              </div>
              <div className="wm-seg" role="group" aria-label="Choose destination region">
                {checklists.map((c) => (
                  <button
                    key={c.region}
                    type="button"
                    className={region === c.region ? "is-active" : undefined}
                    aria-pressed={region === c.region}
                    onClick={() => setRegion(c.region)}
                  >
                    {REGION_LABEL[c.region]}
                  </button>
                ))}
              </div>
            </div>

            {active ? (
              <div className="row g-3 align-items-start">
                <div className="col-12 col-lg-7">
                  <div className="wm-label mb-2">
                    {active.label} · {active.items.length} documents
                  </div>
                  <ul className="wm-check-grid" aria-live="polite">
                    {active.items.map((r) => (
                      <li key={r}>
                        <i className="bi bi-check2-square" aria-hidden="true" />
                        <span>{REQUIREMENT_LABEL[r]}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="col-12 col-lg-5">
                  <div className="wm-region__lead">
                    <span className="wm-label">Typical lead time</span>
                    <div className="fw-semibold mt-1">{active.leadTime}</div>
                    <p className="text-secondary mb-0 mt-2" style={{ fontSize: "var(--fs-sm)" }}>
                      Lead times start when your file is complete. WORKMO shows the remaining steps on your timeline from
                      the day you apply.
                    </p>
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
