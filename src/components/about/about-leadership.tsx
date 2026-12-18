"use client";

/* H-2 S5 — LEADERSHIP: CEO, Finance Head, Verification Head, SOS Lead, Tech Head. */

import Link from "@/components/ui/wm-link";
import type { Leader } from "@/types";
import { Reveal } from "@/components/ui/reveal";

export function AboutLeadership({ leaders }: { leaders: Leader[] }) {
  return (
    <section className="wm-section" aria-labelledby="leadership-heading">
      <div className="container">
        <Reveal className="d-flex flex-wrap align-items-end justify-content-between gap-3 mb-4">
          <div>
            <span className="wm-label">Leadership</span>
            <h2 id="leadership-heading" className="mt-1 mb-1" style={{ fontSize: "var(--fs-h2)" }}>
              The people holding your file
            </h2>
            <p className="text-secondary mb-0" style={{ maxWidth: 640 }}>
              One named person owns each promise in your contract — ask for them in any WhatsApp or SOS thread.
            </p>
          </div>
          <Link href="/contact" className="wm-btn wm-btn--outline wm-btn--sm">
            <i className="bi bi-chat-dots" aria-hidden="true" /> Contact the team
          </Link>
        </Reveal>

        <div className="row row-cols-1 row-cols-sm-2 row-cols-lg-3 g-3">
          {leaders.map((l, i) => (
            <div className="col" key={l.id}>
              <Reveal index={i} className="h-100">
                <div className="wm-card wm-leader wm-hover-lift d-flex flex-column">
                  <div className="d-flex align-items-center gap-3 mb-3">
                    <span className="wm-avatar wm-avatar--primary" style={{ width: 52, height: 52, fontSize: "1.05rem" }} aria-hidden="true">
                      {l.initials}
                    </span>
                    <div className="flex-grow-1 min-w-0">
                      <div className="fw-bold text-truncate">{l.name}</div>
                      <div className="text-primary fw-semibold" style={{ fontSize: "var(--fs-sm)" }}>{l.role}</div>
                    </div>
                  </div>
                  <p className="text-secondary mb-2" style={{ fontSize: "var(--fs-sm)", lineHeight: "var(--lh-relaxed)" }}>
                    {l.bio}
                  </p>
                  <div className="mt-auto d-flex flex-wrap gap-1">
                    <span className="wm-chip"><i className="bi bi-geo-alt" aria-hidden="true" /> {l.base}</span>
                    <span className="wm-chip wm-chip--info">{l.chip}</span>
                  </div>
                </div>
              </Reveal>
            </div>
          ))}
          {/* 6th tile: join the ground team */}
          <div className="col">
            <Reveal index={leaders.length} className="h-100">
              <Link href="/company" className="wm-card wm-leader wm-leader--more wm-hover-lift d-flex flex-column align-items-start justify-content-center text-decoration-none">
                <span className="wm-model-col__icon mb-2" aria-hidden="true"><i className="bi-people-fill" /></span>
                <span className="fw-bold">Behind them: 40+ team members</span>
                <span className="text-secondary mt-1" style={{ fontSize: "var(--fs-sm)" }}>
                  Verification, finance, recruitment and SOS teams — meet the company <i className="bi bi-arrow-right" aria-hidden="true" />
                </span>
              </Link>
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}
