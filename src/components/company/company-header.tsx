"use client";

/* H-3 S1 — HEADER: "WORKMO — a registered Kenyan work & finance company."
   Registration chips, licence summary card with count-up facts, on-page nav. */

import { enterDelay } from "@/components/ui/enter";
import type { CompanyFact, LegalEntity, Licence } from "@/types";
import { CountUp } from "@/components/ui/count-up";
import { Reveal } from "@/components/ui/reveal";
import { fmtDate } from "@/data/format";


const ON_THIS_PAGE = [
  { href: "#legal", label: "Legal entity", icon: "bi-bank" },
  { href: "#offices", label: "Offices", icon: "bi-geo-alt" },
  { href: "#partners", label: "Partner employers", icon: "bi-buildings" },
  { href: "#compliance", label: "Compliance", icon: "bi-shield-check" },
  { href: "#press", label: "Press & milestones", icon: "bi-newspaper" },
  { href: "#careers", label: "Careers", icon: "bi-briefcase" },
];

interface CompanyHeaderProps {
  facts: CompanyFact[];
  entity: LegalEntity;
  licences: Licence[];
  onPartner: () => void;
}

export function CompanyHeader({ facts, entity, licences, onPartner }: CompanyHeaderProps) {

  return (
    <header className="wm-co-head">
      <div className="container">
        <div className="row g-4 align-items-center">
          <div className="col-12 col-lg-7">
            <div className="wm-enter d-flex flex-wrap gap-2 mb-3" style={enterDelay(0)}>
              <span className="wm-chip wm-chip--info">
                <i className="bi bi-building-check" aria-hidden="true" /> Company profile
              </span>
              <span className="wm-chip wm-num">
                <i className="bi bi-hash" aria-hidden="true" /> {entity.companyNo}
              </span>
              <span className="wm-chip wm-num">
                <i className="bi bi-calendar3" aria-hidden="true" /> Incorporated {fmtDate(entity.incorporatedAt)}
              </span>
            </div>
            <h1 className="wm-enter wm-co-head__title" style={enterDelay(1)}>
              WORKMO — a registered Kenyan <span className="text-primary">work &amp; finance</span> company.
            </h1>
            <p className="wm-enter wm-co-head__sub" style={enterDelay(2)}>
              {entity.registeredName} is incorporated in Kenya, licensed by the National Employment Authority to recruit
              and place workers and by the Central Bank of Kenya to finance job costs — with every worker&apos;s data held
              in Kenya under the Data Protection Act, 2019.
            </p>
            <div className="wm-enter d-flex flex-wrap gap-2" style={enterDelay(3)}>
              <a href="#legal" className="wm-btn wm-btn--primary">
                <i className="bi bi-patch-check" aria-hidden="true" /> Verify our licences
              </a>
              <button type="button" className="wm-btn wm-btn--outline" onClick={onPartner}>
                <i className="bi bi-buildings" aria-hidden="true" /> Partner as an employer
              </button>
            </div>
          </div>

          <div className="col-12 col-lg-5">
            <div className="wm-enter wm-card wm-co-head__card" style={enterDelay(3)}>
              <div className="wm-label mb-2">Licensed &amp; registered with</div>
              <ul className="list-unstyled d-flex flex-column gap-2 mb-3">
                {licences.slice(0, 4).map((l) => (
                  <li key={l.id} className="d-flex align-items-center gap-2">
                    <span className="wm-co-head__reg" aria-hidden="true">
                      <i className={`bi ${l.icon}`} />
                    </span>
                    <span className="flex-grow-1 min-w-0">
                      <span className="fw-semibold">{l.short}</span>
                      <span className="text-secondary"> · {l.title}</span>
                    </span>
                    <i className="bi bi-check-circle-fill wm-co-head__ok" aria-hidden="true" />
                    <span className="visually-hidden">{l.status}</span>
                  </li>
                ))}
              </ul>
              <div className="row row-cols-2 g-2">
                {facts.map((f) => (
                  <div className="col" key={f.id}>
                    <div className="wm-co-fact">
                      <div className="wm-co-fact__value">
                        <CountUp value={f.value} suffix={f.suffix} />
                      </div>
                      <div className="wm-co-fact__label">
                        <i className={`bi ${f.icon} me-1`} aria-hidden="true" />
                        {f.label}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <Reveal index={4} className="mt-4">
          <nav className="wm-co-toc" aria-label="On this page">
            <span className="wm-label flex-shrink-0">On this page</span>
            {ON_THIS_PAGE.map((l) => (
              <a key={l.href} href={l.href} className="wm-chip wm-co-toc__link">
                <i className={`bi ${l.icon}`} aria-hidden="true" /> {l.label}
              </a>
            ))}
          </nav>
        </Reveal>
      </div>
    </header>
  );
}
