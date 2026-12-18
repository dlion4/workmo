"use client";

/* H-3 S7 — CAREERS + CTA: 11 open roles. Ground-recruiter roles → recruiter
   signup (/auth/signup?intent=recruiter); team roles → contact modal prefilled.
   The navy "Work with us →" band closes the page. */

import Link from "@/components/ui/wm-link";
import type { CareerRole } from "@/types";
import { Reveal } from "@/components/ui/reveal";
import { fmtDate, kes } from "@/data/format";

const TYPE_CLS: Record<CareerRole["type"], string> = {
  Commission: "wm-chip--contract-total-cover",
  "Full-time": "wm-chip--info",
  "Shift-based": "wm-chip--warn",
  Contract: "wm-chip--contract-customizable",
};

const RECRUITER_SIGNUP = "/auth/signup?intent=recruiter";

interface CompanyCareersProps {
  roles: CareerRole[];
  onApply: (role: CareerRole) => void;
  onPartner: () => void;
}

export function CompanyCareers({ roles, onApply, onPartner }: CompanyCareersProps) {
  const recruiterRoles = roles.filter((r) => r.recruiter).length;

  return (
    <>
      <section id="careers" className="wm-section wm-band" aria-labelledby="careers-heading">
        <div className="container">
          <Reveal className="d-flex flex-wrap align-items-end justify-content-between gap-3 mb-4">
            <div>
              <span className="wm-label">Careers</span>
              <h2 id="careers-heading" className="mt-1 mb-1" style={{ fontSize: "var(--fs-h2)" }}>
                Build the bridge with us
              </h2>
              <p className="text-secondary mb-0" style={{ maxWidth: 680 }}>
                <span className="wm-num">{roles.length}</span> open roles — <span className="wm-num">{recruiterRoles}</span> ground-recruiter
                territories and <span className="wm-num">{roles.length - recruiterRoles}</span> team positions. Closing dates are EAT.
              </p>
            </div>
            <Link href={RECRUITER_SIGNUP} className="wm-btn wm-btn--accent">
              Become a ground recruiter <i className="bi bi-arrow-right" aria-hidden="true" />
            </Link>
          </Reveal>

          <div className="row row-cols-1 row-cols-lg-2 g-3">
            {roles.map((r, i) => (
              <div className="col" key={r.id}>
                <Reveal index={i} className="h-100">
                  <article className="wm-card wm-role wm-hover-lift d-flex flex-column flex-sm-row gap-3">
                    <span className={`wm-role__icon${r.recruiter ? " wm-role__icon--gold" : ""}`} aria-hidden="true">
                      <i className={`bi ${r.recruiter ? "bi-people-fill" : "bi-briefcase-fill"}`} />
                    </span>
                    <div className="flex-grow-1 min-w-0 d-flex flex-column">
                      <h3 className="h6 mb-1">{r.title}</h3>
                      <div className="d-flex flex-wrap gap-1 mb-1">
                        <span className="wm-chip">{r.team}</span>
                        <span className={`wm-chip ${TYPE_CLS[r.type]}`}>{r.type}</span>
                      </div>
                      <div className="text-secondary wm-num" style={{ fontSize: "var(--fs-sm)" }}>
                        <i className="bi bi-geo-alt me-1" aria-hidden="true" />
                        {r.location} · closes {fmtDate(r.closes)}
                      </div>
                      <p className="text-secondary mb-3 mt-1" style={{ fontSize: "var(--fs-sm)" }}>{r.summary}</p>
                      <div className="mt-auto">
                        {r.recruiter ? (
                          <Link href={RECRUITER_SIGNUP} className="wm-btn wm-btn--accent wm-btn--sm">
                            Join as recruiter <i className="bi bi-arrow-right" aria-hidden="true" />
                          </Link>
                        ) : (
                          <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => onApply(r)}>
                            <i className="bi bi-send" aria-hidden="true" /> Apply for this role
                          </button>
                        )}
                      </div>
                    </div>
                  </article>
                </Reveal>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="wm-cta" aria-labelledby="company-cta-heading">
        <div className="container">
          <Reveal className="wm-cta__inner text-center">
            <span className="wm-label" style={{ color: "var(--text-on-navy-muted)" }}>Ground recruiter program</span>
            <h2 id="company-cta-heading" className="mt-2 mb-2" style={{ fontSize: "var(--fs-h1)", color: "var(--text-on-navy)" }}>
              Work with us
            </h2>
            <p className="mx-auto mb-4" style={{ maxWidth: 620, color: "var(--text-on-navy-muted)" }}>
              Bring jobseekers from your county onto WORKMO and earn <span className="wm-cta__em wm-num">{kes(500)}</span> per
              placed worker — or <span className="wm-cta__em wm-num">{kes(150)}/month</span> per active client abroad — plus{" "}
              <span className="wm-cta__em wm-num">{kes(50)}/month</span> for every client your referred recruiters bring. Paid by
              WORKMO, never by workers.
            </p>
            <div className="d-flex flex-wrap justify-content-center gap-2">
              <Link href={RECRUITER_SIGNUP} className="wm-btn wm-btn--accent wm-btn--lg">
                Work with us <i className="bi bi-arrow-right" aria-hidden="true" />
              </Link>
              <button type="button" className="wm-btn wm-btn--lg wm-cta__ghost" onClick={onPartner}>
                <i className="bi bi-buildings" aria-hidden="true" /> Partner as an employer
              </button>
              <Link href="/about" className="wm-btn wm-btn--lg wm-cta__ghost">
                Our story <i className="bi bi-arrow-right" aria-hidden="true" />
              </Link>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
