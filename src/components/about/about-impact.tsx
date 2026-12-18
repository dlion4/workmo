"use client";

/* H-2 S4 — IMPACT NUMBERS: 5 count-up cards on a navy band. */

import type { LandingStat } from "@/types";
import { CountUp } from "@/components/ui/count-up";
import { Reveal } from "@/components/ui/reveal";

export function AboutImpact({ stats }: { stats: LandingStat[] }) {
  return (
    <section className="wm-impact" aria-labelledby="impact-heading">
      <div className="container">
        <Reveal className="text-center mb-4">
          <span className="wm-label" style={{ color: "var(--text-on-navy-muted)" }}>Impact since 2021</span>
          <h2 id="impact-heading" className="mt-1 mb-0" style={{ fontSize: "var(--fs-h2)", color: "var(--text-on-navy)" }}>
            Numbers our workers live by
          </h2>
        </Reveal>
        <div className="row row-cols-2 row-cols-md-3 row-cols-xl-5 g-3">
          {stats.map((s, i) => (
            <div className="col" key={s.id}>
              <Reveal index={i} className="h-100">
                <div className="wm-impact__card d-flex flex-column">
                  <span className="wm-impact__icon" aria-hidden="true">
                    <i className={`bi ${s.icon}`} />
                  </span>
                  <div className="wm-impact__value">
                    <CountUp value={s.value} prefix={s.prefix} suffix={s.suffix} decimals={s.decimals ?? 0} />
                  </div>
                  <div className="wm-impact__label">{s.label}</div>
                  <div className="wm-impact__blurb">{s.blurb}</div>
                </div>
              </Reveal>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
