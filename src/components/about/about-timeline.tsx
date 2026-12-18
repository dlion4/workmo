"use client";

/* H-2 S2 — ORIGIN STORY: 6-milestone vertical timeline with os-draw reveals. */

import type { TimelineMilestone } from "@/types";
import { Reveal } from "@/components/ui/reveal";

export function AboutTimeline({ items }: { items: TimelineMilestone[] }) {
  return (
    <section className="wm-section" aria-labelledby="origin-heading">
      <div className="container">
        <Reveal className="mb-5">
          <span className="wm-label">Origin story</span>
          <h2 id="origin-heading" className="mt-1 mb-1" style={{ fontSize: "var(--fs-h2)" }}>
            From one office on Kimathi Way to 38 countries
          </h2>
          <p className="text-secondary mb-0" style={{ maxWidth: 640 }}>
            Five years, six turning points — every date EAT (Africa/Nairobi).
          </p>
        </Reveal>

        <ol className="wm-timeline">
          {items.map((m, i) => (
            <li className="wm-timeline__item" key={m.id}>
              <Reveal index={i} className="wm-timeline__inner">
                <div className="wm-timeline__dot" aria-hidden="true" />
                <div className="wm-card wm-timeline__card wm-hover-lift">
                  <div className="d-flex flex-wrap align-items-center gap-2 mb-2">
                    <span className="wm-chip wm-num wm-chip--info">{m.date} · EAT</span>
                    <span className={`wm-chip wm-chip--dot ${m.chip.cls}`}>{m.chip.label}</span>
                  </div>
                  <h3 className="h5 mb-1">{m.title}</h3>
                  <p className="text-secondary mb-0" style={{ fontSize: "var(--fs-sm)", lineHeight: "var(--lh-relaxed)" }}>
                    {m.body}
                  </p>
                </div>
              </Reveal>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
