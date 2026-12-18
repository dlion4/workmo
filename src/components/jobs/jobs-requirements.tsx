"use client";

/* H-5 S6 — ABROAD REQUIREMENTS INFO: "What abroad jobs need" accordion
   (Gulf · Europe · USA · Japan · Canada · UK) + the five pillars.
   Uses native <details>: keyboard accessible, no JS bundle. */

import type { Region } from "@/types";
import { Reveal } from "@/components/ui/reveal";
import { RegionChip } from "@/components/ui/badges";
import { REQUIREMENT_LABEL } from "@/data/format";
import { ABROAD_REQUIREMENTS, REQUIREMENTS_PILLARS } from "@/data/jobs-page";

export function JobsRequirements() {
  return (
    <section id="requirements" className="wm-section wm-band" aria-labelledby="req-heading">
      <div className="container">
        <Reveal className="mb-4">
          <span className="wm-label">Before you apply</span>
          <h2 id="req-heading" className="mt-1 mb-1" style={{ fontSize: "var(--fs-h2)" }}>
            What abroad jobs need
          </h2>
          <p className="text-secondary mb-0" style={{ maxWidth: 680 }}>
            Five documents open most doors — but each region adds its own. WORKMO checks your file against the right
            list before you spend a shilling.
          </p>
        </Reveal>

        <div className="row g-3 mb-4">
          {REQUIREMENTS_PILLARS.map((p, i) => (
            <div className="col-6 col-md" key={p.title}>
              <Reveal index={i} className="h-100">
                <div className="wm-card wm-req-pillar d-flex flex-column h-100">
                  <span className="wm-req-pillar__icon" aria-hidden="true">
                    <i className={`bi ${p.icon}`} />
                  </span>
                  <h3 className="h6 mt-2 mb-1">{p.title}</h3>
                  <p className="text-secondary mb-0" style={{ fontSize: "var(--fs-sm)" }}>{p.body}</p>
                </div>
              </Reveal>
            </div>
          ))}
        </div>

        <Reveal>
          <div className="wm-accordion">
            {ABROAD_REQUIREMENTS.map((r, i) => (
              <details key={r.region} className="wm-acc" open={i === 0}>
                <summary>
                  <span className="wm-acc__title">
                    <RegionChip region={r.region as Region} icon={false} />
                    <span>{r.title}</span>
                  </span>
                  <i className="bi bi-chevron-down wm-acc__chev" aria-hidden="true" />
                </summary>
                <div className="wm-acc__body">
                  <p className="text-secondary mb-2" style={{ fontSize: "var(--fs-sm)" }}>
                    <i className="bi bi-hourglass-split me-1" aria-hidden="true" />
                    <strong>{r.leadTime}</strong> — {r.note}
                  </p>
                  <ul className="wm-acc__list">
                    {r.items.map((it) => (
                      <li key={it}>
                        <i className="bi bi-check2-square" aria-hidden="true" />
                        {REQUIREMENT_LABEL[it]}
                      </li>
                    ))}
                  </ul>
                </div>
              </details>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
