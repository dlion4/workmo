"use client";

/* H-1 S3b — WHO WE PLACE: photo wall of the sectors WORKMO supplies.
   Three real photo cards + three icon cards, rounded, hover-lift. */

import { Reveal } from "@/components/ui/reveal";

const PHOTO_SECTORS = [
  {
    img: "/images/home/sector-construction.jpg",
    alt: "Construction worker in helmet and hi-vis vest",
    label: "Construction & Trades",
    note: "Gulf · Europe",
    tone: "ok" as const,
  },
  {
    img: "/images/home/sector-health.jpg",
    alt: "Nurse in blue scrubs smiling",
    label: "Healthcare & Care",
    note: "UK · Ireland · Gulf",
    tone: "info" as const,
  },
  {
    img: "/images/home/sector-logistics.jpg",
    alt: "Warehouse worker operating a forklift",
    label: "Logistics & Warehousing",
    note: "Gulf · Asia",
    tone: "warn" as const,
  },
];

const ICON_SECTORS = [
  { icon: "bi-cup-hot", label: "Hospitality", note: "Hotels · cruise lines" },
  { icon: "bi-shield-check", label: "Security", note: "Facilities · events" },
  { icon: "bi-truck", label: "Drivers", note: "Heavy · delivery" },
];

export function WhoWePlace() {
  return (
    <section className="wm-section wm-who" aria-labelledby="who-heading">
      <div className="container">
        <Reveal className="d-flex flex-wrap align-items-end justify-content-between gap-3 mb-4">
          <div>
            <span className="wm-label">Who we place</span>
            <h2 id="who-heading" className="mt-1 mb-1" style={{ fontSize: "var(--fs-h2)" }}>
              Real people. Real placements.
            </h2>
            <p className="text-secondary mb-0" style={{ maxWidth: 560 }}>
              Vetted workers across the sectors employers keep asking for — every one financed, insured and supported by WORKMO.
            </p>
          </div>
          <span className="wm-who__count wm-num">38 countries · 10,000+ placed</span>
        </Reveal>

        <div className="row row-cols-1 row-cols-md-3 g-4">
          {PHOTO_SECTORS.map((s, i) => (
            <div className="col" key={s.label}>
              <Reveal index={i} className="h-100">
                <figure className="wm-who__card wm-hover-lift mb-0">
                  <img src={s.img} alt={s.alt} width={640} height={420} loading="lazy" decoding="async" />
                  <figcaption>
                    <strong>{s.label}</strong>
                    <span className={`wm-chip wm-chip--dot wm-who__chip wm-who__chip--${s.tone}`} aria-hidden="true">{s.note}</span>
                  </figcaption>
                </figure>
              </Reveal>
            </div>
          ))}
        </div>

        <div className="row row-cols-1 row-cols-md-3 g-3 mt-1">
          {ICON_SECTORS.map((s, i) => (
            <div className="col" key={s.label}>
              <Reveal index={i + 3} className="h-100">
                <div className="wm-who__mini wm-hover-lift">
                  <span className="wm-who__mini-icon" aria-hidden="true">
                    <i className={`bi ${s.icon}`} />
                  </span>
                  <div>
                    <strong>{s.label}</strong>
                    <span className="d-block text-secondary" style={{ fontSize: "var(--fs-sm)" }}>{s.note}</span>
                  </div>
                </div>
              </Reveal>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
