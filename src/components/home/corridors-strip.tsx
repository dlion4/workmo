"use client";

/* H-1 S7b — CORRIDORS: a dotted route strip of WORKMO placement corridors,
   Kenya outward. Compact chips on a curved dotted path. */

import { Reveal } from "@/components/ui/reveal";

const CORRIDORS = [
  { flag: "🇸🇦", name: "Saudi Arabia", jobs: "2,400+ jobs" },
  { flag: "🇦🇪", name: "UAE", jobs: "1,850+ jobs" },
  { flag: "🇶🇦", name: "Qatar", jobs: "1,100+ jobs" },
  { flag: "🇬🇧", name: "United Kingdom", jobs: "Care & health" },
  { flag: "🇩🇪", name: "Germany", jobs: "Skilled trades" },
  { flag: "🇯🇵", name: "Japan", jobs: "Technical interns" },
  { flag: "🇨🇦", name: "Canada", jobs: "Seasonal" },
  { flag: "🇰🇪", name: "Kenya · local", jobs: "First-Month-Cover" },
];

export function CorridorsStrip() {
  return (
    <section className="wm-section wm-section--tight wm-corridors" aria-labelledby="corridors-heading">
      <div className="container">
        <Reveal className="text-center mb-4">
          <span className="wm-label">Where WORKMO takes you</span>
          <h2 id="corridors-heading" className="mt-1 mb-1" style={{ fontSize: "var(--fs-h2)" }}>
            One home base. Nine corridors.
          </h2>
        </Reveal>
        <Reveal>
          <div className="wm-corridors__rail">
            {CORRIDORS.map((c) => (
              <span key={c.name} className="wm-corridors__chip">
                <span className="wm-corridors__flag" aria-hidden="true">{c.flag}</span>
                <span>
                  <strong>{c.name}</strong>
                  <span className="d-block text-secondary wm-num" style={{ fontSize: "var(--fs-label)" }}>{c.jobs}</span>
                </span>
              </span>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
