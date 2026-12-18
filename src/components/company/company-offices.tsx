"use client";

/* H-3 S3 — OFFICES: Nairobi HQ + Mombasa, Kisumu, Eldoret, Kakamega hubs.
   Map embed stub = a designed SVG of Kenya with interactive pins (zero network).
   Open/closed status is computed in EAT on the client after mount, so the
   statically prerendered HTML never mismatches on hydration. */

import { useState } from "react";
import type { Office } from "@/types";
import { Reveal } from "@/components/ui/reveal";
import { OfficeMap, OfficeStatusChip, MapBadge, useClientNow } from "@/components/ui/office-map";
import { useToast } from "@/components/providers";
import { useCopyToClipboard } from "@/components/ui/use-actions";
import { simRef } from "@/data/format";

export function CompanyOffices({ offices }: { offices: Office[] }) {
  const toast = useToast();
  const copy = useCopyToClipboard();
  const now = useClientNow();
  const [activeId, setActiveId] = useState(offices[0]?.id ?? "");
  const active = offices.find((o) => o.id === activeId) ?? offices[0];

  const addressOf = (o: Office) => `${o.name} — ${o.address}, ${o.county}, Kenya`;

  const focusOnMap = (id: string) => {
    setActiveId(id);
    const el = document.getElementById("wm-office-map");
    if (el && window.matchMedia("(max-width: 991.98px)").matches) {
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      el.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "center" });
    }
  };

  const directions = (o: Office) =>
    toast.push({
      variant: "sim",
      title: `Directions — SIMULATED (${simRef("MAP")})`,
      body: `Phase 2 opens turn-by-turn directions to ${o.address} in Google Maps. Nothing was opened.`,
    });

  const statusChip = (o: Office) => <OfficeStatusChip office={o} now={now} />;

  return (
    <section id="offices" className="wm-section wm-band" aria-labelledby="offices-heading">
      <div className="container">
        <Reveal className="mb-4">
          <span className="wm-label">Offices</span>
          <h2 id="offices-heading" className="mt-1 mb-1" style={{ fontSize: "var(--fs-h2)" }}>
            Five offices, never far from home
          </h2>
          <p className="text-secondary mb-0" style={{ maxWidth: 680 }}>
            Walk in with your ID — our HQ and four recruitment hubs register workers, check documents and brief families.
            All hours are East Africa Time.
          </p>
        </Reveal>

        <div className="row g-4">
          <div className="col-12 col-lg-5">
            <Reveal className="wm-map-sticky">
              <div className="wm-card d-flex flex-column" id="wm-office-map">
                <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
                  <span className="wm-label">Office map · Kenya</span>
                  <MapBadge />
                </div>
                <OfficeMap offices={offices} activeId={active?.id ?? ""} onSelect={setActiveId} />
                <p className="wm-map__caption mt-2 mb-0">Pins are stylised for legibility — the live map embed activates in Phase 2.</p>

                {active ? (
                  <div className="wm-map__detail mt-3" aria-live="polite">
                    <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
                      <span className="fw-bold">{active.name}</span>
                      {statusChip(active)}
                    </div>
                    <div style={{ fontSize: "var(--fs-sm)" }}>{active.address}</div>
                    <div className="text-secondary mb-2" style={{ fontSize: "var(--fs-sm)" }}>{active.landmark}</div>
                    <div className="d-flex flex-wrap gap-2">
                      <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => directions(active)}>
                        <i className="bi bi-sign-turn-right" aria-hidden="true" /> Get directions
                      </button>
                      <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => void copy(addressOf(active), "Address")}>
                        <i className="bi bi-clipboard" aria-hidden="true" /> Copy address
                      </button>
                    </div>
                  </div>
                ) : null}
              </div>
            </Reveal>
          </div>

          <div className="col-12 col-lg-7">
            <div className="row g-3">
              {offices.map((o, i) => {
                const isActive = o.id === active?.id;
                return (
                  <div className={o.kind === "hq" ? "col-12" : "col-12 col-md-6"} key={o.id}>
                    <Reveal index={i} className="h-100">
                      <article className={`wm-card wm-office wm-hover-lift d-flex flex-column${isActive ? " is-active" : ""}`}>
                        <div className="d-flex align-items-start justify-content-between gap-2 mb-2">
                          <div className="min-w-0">
                            <h3 className="h6 mb-0">{o.name}</h3>
                            <div className="text-secondary" style={{ fontSize: "var(--fs-sm)" }}>{o.county}</div>
                          </div>
                          <span className={`wm-chip ${o.kind === "hq" ? "wm-chip--contract-total-cover" : "wm-chip--info"}`}>
                            {o.kind === "hq" ? "Headquarters" : "Recruitment hub"}
                          </span>
                        </div>
                        <div className="d-flex flex-wrap gap-1 mb-2">
                          {statusChip(o)}
                          {o.kind === "hq" ? (
                            <span className="wm-chip wm-chip--sos">
                              <i className="bi bi-telephone-inbound-fill" aria-hidden="true" /> SOS desk 24/7
                            </span>
                          ) : null}
                        </div>
                        <div className="mb-1" style={{ fontSize: "var(--fs-sm)" }}>
                          <i className="bi bi-geo-alt me-1 text-primary" aria-hidden="true" />
                          {o.address}
                        </div>
                        <div className="text-secondary mb-2" style={{ fontSize: "var(--fs-sm)" }}>{o.landmark}</div>
                        <ul className="wm-office__hours mb-2">
                          {o.hoursLabel.map((h) => (
                            <li key={h} className="wm-num">
                              <i className="bi bi-clock me-1" aria-hidden="true" />
                              {h}
                            </li>
                          ))}
                        </ul>
                        <div className="d-flex flex-wrap gap-1 mb-2">
                          {o.services.map((s) => (
                            <span key={s} className="wm-chip">{s}</span>
                          ))}
                        </div>
                        <div className="text-secondary mb-3" style={{ fontSize: "var(--fs-sm)" }}>
                          <i className="bi bi-person-badge me-1" aria-hidden="true" />
                          {o.lead} · {o.leadRole} · <a href={`mailto:${o.email}`}>{o.email}</a>
                        </div>
                        <div className="d-flex flex-wrap gap-2 mt-auto">
                          <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => focusOnMap(o.id)} aria-pressed={isActive}>
                            <i className="bi bi-pin-map" aria-hidden="true" /> Show on map
                          </button>
                          <a className="wm-btn wm-btn--ghost wm-btn--sm wm-num" href={`tel:${o.phone.replace(/\s/g, "")}`}>
                            <i className="bi bi-telephone" aria-hidden="true" /> {o.phone}
                          </a>
                          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => void copy(addressOf(o), "Address")}>
                            <i className="bi bi-clipboard" aria-hidden="true" /> Copy address
                          </button>
                        </div>
                      </article>
                    </Reveal>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
