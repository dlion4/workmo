"use client";

/* Shared modern marketing blocks — rounded surfaces, dotted-line motifs,
   icon-led copy. Used by about / company / contracts / services so the four
   pages share one design language with the modernized landing. */

import { Reveal } from "@/components/ui/reveal";

export function FeatureGrid({ label, title, sub, items }: {
  label: string;
  title: string;
  sub?: string;
  items: { icon: string; title: string; body: string }[];
}) {
  return (
    <section className="wm-section wm-section--tight" aria-labelledby="mb-feat-heading">
      <div className="container">
        <Reveal className="text-center mb-4">
          <span className="wm-label">{label}</span>
          <h2 id="mb-feat-heading" className="mt-1 mb-1" style={{ fontSize: "var(--fs-h2)" }}>{title}</h2>
          {sub ? <p className="text-secondary mb-0 mx-auto" style={{ maxWidth: 560 }}>{sub}</p> : null}
        </Reveal>
        <div className="row row-cols-1 row-cols-md-2 row-cols-lg-3 g-3">
          {items.map((it, i) => (
            <div className="col" key={it.title}>
              <Reveal index={i} className="h-100">
                <div className="wm-mb-feature wm-hover-lift">
                  <span className="wm-mb-feature__icon" aria-hidden="true">
                    <i className={`bi ${it.icon}`} />
                  </span>
                  <strong>{it.title}</strong>
                  <span className="text-secondary" style={{ fontSize: "var(--fs-sm)" }}>{it.body}</span>
                </div>
              </Reveal>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function PhotoStrip({ label, title, photos }: {
  label: string;
  title: string;
  photos: { src: string; alt: string; label: string; note: string }[];
}) {
  return (
    <section className="wm-section wm-section--tight" aria-labelledby="mb-photo-heading">
      <div className="container">
        <Reveal className="text-center mb-4">
          <span className="wm-label">{label}</span>
          <h2 id="mb-photo-heading" className="mt-1 mb-0" style={{ fontSize: "var(--fs-h2)" }}>{title}</h2>
        </Reveal>
        <div className="row row-cols-1 row-cols-md-3 g-4">
          {photos.map((p, i) => (
            <div className="col" key={p.label}>
              <Reveal index={i} className="h-100">
                <figure className="wm-mb-photo wm-hover-lift mb-0">
                  <img src={p.src} alt={p.alt} width={640} height={420} loading="lazy" decoding="async" />
                  <figcaption>
                    <strong>{p.label}</strong>
                    <span className="text-secondary" style={{ fontSize: "var(--fs-sm)" }}>{p.note}</span>
                  </figcaption>
                </figure>
              </Reveal>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function NavyBand({ label, title, sub, points }: {
  label: string;
  title: string;
  sub?: string;
  points: { icon: string; title: string; body: string }[];
}) {
  return (
    <section className="wm-section" aria-labelledby="mb-navy-heading">
      <div className="container">
        <Reveal>
          <div className="wm-mb-navy">
            <div className="wm-mb-navy__dots" aria-hidden="true" />
            <div className="row align-items-center g-4">
              <div className="col-12 col-lg-4">
                <span className="wm-label wm-mb-navy__label">{label}</span>
                <h2 id="mb-navy-heading" style={{ fontSize: "var(--fs-h2)", color: "#fff" }}>{title}</h2>
                {sub ? (
                  <p className="mb-0" style={{ color: "rgba(255,255,255,0.72)", fontSize: "var(--fs-sm)" }}>{sub}</p>
                ) : null}
              </div>
              <div className="col-12 col-lg-8">
                <div className="row row-cols-1 row-cols-sm-2 g-3">
                  {points.map((p, i) => (
                    <div className="col" key={p.title}>
                      <Reveal index={i}>
                        <div className="wm-mb-navy__item">
                          <span className="wm-mb-navy__icon" aria-hidden="true">
                            <i className={`bi ${p.icon}`} />
                          </span>
                          <div>
                            <strong style={{ color: "#fff" }}>{p.title}</strong>
                            <span className="d-block" style={{ color: "rgba(255,255,255,0.65)", fontSize: "var(--fs-sm)" }}>{p.body}</span>
                          </div>
                        </div>
                      </Reveal>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

export function RibbonRow({ label, title, items, cta }: {
  label: string;
  title: string;
  items: { icon: string; text: string }[];
  cta?: { href: string; text: string };
}) {
  return (
    <section className="wm-section wm-section--tight" aria-labelledby="mb-ribbon-heading">
      <div className="container">
        <Reveal className="text-center mb-4">
          <span className="wm-label">{label}</span>
          <h2 id="mb-ribbon-heading" className="mt-1 mb-0" style={{ fontSize: "var(--fs-h2)" }}>{title}</h2>
        </Reveal>
        <Reveal>
          <div className="wm-mb-ribbon">
            {items.map((it) => (
              <span key={it.text} className="wm-mb-ribbon__pill">
                <i className={`bi ${it.icon}`} aria-hidden="true" /> {it.text}
              </span>
            ))}
          </div>
          {cta ? (
            <div className="text-center mt-4">
              <a href={cta.href} className="wm-btn wm-btn--outline">
                {cta.text} <i className="bi bi-arrow-right" aria-hidden="true" />
              </a>
            </div>
          ) : null}
        </Reveal>
      </div>
    </section>
  );
}

export function DottedFlow({ label, title, nodes, cta }: {
  label: string;
  title: string;
  nodes: { icon: string; title: string; body: string }[];
  cta?: { href: string; text: string };
}) {
  return (
    <section className="wm-section" aria-labelledby="mb-flow-heading">
      <div className="container">
        <Reveal className="text-center mb-5">
          <span className="wm-label">{label}</span>
          <h2 id="mb-flow-heading" className="mt-1 mb-0" style={{ fontSize: "var(--fs-h2)" }}>{title}</h2>
        </Reveal>
        <div className="row row-cols-1 row-cols-md-3 g-4 position-relative">
          <div className="wm-mb-flow__line" aria-hidden="true" />
          {nodes.map((n, i) => (
            <div className="col position-relative" key={n.title}>
              <Reveal index={i} className="h-100">
                <div className="wm-mb-flow__node wm-hover-lift">
                  <span className="wm-mb-flow__icon" aria-hidden="true">
                    <i className={`bi ${n.icon}`} />
                  </span>
                  <strong>{n.title}</strong>
                  <span className="text-secondary" style={{ fontSize: "var(--fs-sm)" }}>{n.body}</span>
                </div>
              </Reveal>
            </div>
          ))}
        </div>
        {cta ? (
          <Reveal className="text-center mt-4">
            <a href={cta.href} className="wm-btn wm-btn--outline">
              {cta.text} <i className="bi bi-arrow-right" aria-hidden="true" />
            </a>
          </Reveal>
        ) : null}
      </div>
    </section>
  );
}
