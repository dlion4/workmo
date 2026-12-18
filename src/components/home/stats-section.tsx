"use client";

/* H-1 S2 — STATS: 4 count-up cards (10,000+ placed · 38 countries · KES 1.2B · 4 dashboards). */

import type { LandingStat } from "@/types";
import { CountUp } from "@/components/ui/count-up";
import { Reveal } from "@/components/ui/reveal";

export function StatsSection({ stats }: { stats: LandingStat[] }) {
  return (
    <section className="wm-section wm-section--tight" aria-label="WORKMO in numbers">
      <div className="container">
        <div className="row row-cols-1 row-cols-md-2 row-cols-xl-4 g-3">
          {stats.map((s, i) => (
            <div className="col" key={s.id}>
              <Reveal index={i} className="h-100">
                <div className="wm-card wm-stat wm-hover-lift">
                  <div className="d-flex align-items-center justify-content-between mb-2">
                    <span className="wm-label">{s.label}</span>
                    <span className="wm-stat__icon" aria-hidden="true">
                      <i className={`bi ${s.icon}`} />
                    </span>
                  </div>
                  <div className="wm-stat__value">
                    <CountUp value={s.value} prefix={s.prefix} suffix={s.suffix} decimals={s.decimals ?? 0} />
                  </div>
                  <div className="text-secondary" style={{ fontSize: "var(--fs-sm)" }}>{s.blurb}</div>
                </div>
              </Reveal>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
