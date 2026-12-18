"use client";

/* H-4 S1 — HEADER: "We don't just find you a job — we get you there safely."
   CSS entrance (.wm-enter) so the headline paints before hydration. */

import Link from "@/components/ui/wm-link";
import { CountUp } from "@/components/ui/count-up";
import { enterDelay } from "@/components/ui/enter";

const FLOW = [
  { icon: "bi-file-earmark-person", label: "Passport" },
  { icon: "bi-heart-pulse", label: "Medical" },
  { icon: "bi-stamp", label: "Visa" },
  { icon: "bi-file-earmark-text", label: "Offer letter" },
  { icon: "bi-airplane", label: "Air ticket" },
  { icon: "bi-shield-check", label: "Clearance" },
];

interface ServicesHeaderProps {
  counts: { services: number; modules: number; regions: number; levels: number };
}

export function ServicesHeader({ counts }: ServicesHeaderProps) {
  return (
    <header className="wm-svc-head">
      <div className="container">
        <div className="row g-4 align-items-center">
          <div className="col-12 col-lg-7">
            <div className="wm-enter mb-3" style={enterDelay(0)}>
              <span className="wm-chip wm-chip--info">
                <i className="bi bi-stars" aria-hidden="true" /> Facilitation services
              </span>
            </div>
            <h1 className="wm-svc-head__title wm-enter" style={enterDelay(1)}>
              We don&apos;t just find you a job — <span className="text-primary">we get you there safely.</span>
            </h1>
            <p className="wm-svc-head__sub wm-enter" style={enterDelay(2)}>
              Airport pickup, pre-departure training, housing, documents, visas, medicals, a 24/7 SOS line and repatriation —
              every step of the trip is handled, costed and covered by the contract you choose.
            </p>
            <div className="d-flex flex-wrap gap-2 wm-enter" style={enterDelay(3)}>
              <Link href="/auth/signup?intent=service" className="wm-btn wm-btn--primary wm-btn--lg">
                Get a service <i className="bi bi-arrow-right" aria-hidden="true" />
              </Link>
              <a href="#training" className="wm-btn wm-btn--outline wm-btn--lg">
                <i className="bi bi-mortarboard" aria-hidden="true" /> Explore the training track
              </a>
            </div>
          </div>

          <div className="col-12 col-lg-5">
            <div className="wm-card wm-svc-head__card wm-enter" style={enterDelay(3)}>
              <div className="wm-label mb-3">What a placement covers, in order</div>
              <ol className="wm-svc-chain">
                {FLOW.map((f, i) => (
                  <li key={f.label}>
                    <span className="wm-svc-chain__icon" aria-hidden="true">
                      <i className={`bi ${f.icon}`} />
                    </span>
                    <span className="fw-semibold">{f.label}</span>
                    <span className="wm-num text-secondary ms-auto" style={{ fontSize: "var(--fs-sm)" }}>
                      {String(i + 1).padStart(2, "0")}
                    </span>
                  </li>
                ))}
              </ol>
              <div className="row row-cols-2 g-2 mt-3">
                {[
                  { v: counts.services, l: "Services" },
                  { v: counts.modules, l: "Training modules" },
                  { v: counts.regions, l: "Region checklists" },
                  { v: counts.levels, l: "Service levels" },
                ].map((s) => (
                  <div className="col" key={s.l}>
                    <div className="wm-svc-fact">
                      <div className="wm-svc-fact__value">
                        <CountUp value={s.v} />
                      </div>
                      <div className="wm-svc-fact__label">{s.l}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
