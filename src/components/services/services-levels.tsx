"use client";

/* H-4 S6 — SERVICE LEVELS: standard / priority / express tiers, each with a
   working "Choose" CTA (signup prefilled), plus the ETA table for all 8 services. */

import { useMemo } from "react";
import { createColumnHelper, type ColumnDef } from "@tanstack/react-table";
import type { EtaRow, ServiceLevel } from "@/types";
import Link from "@/components/ui/wm-link";
import { Reveal } from "@/components/ui/reveal";
import { DataTable } from "@/components/ui/data-table";
import { kes } from "@/data/format";

const col = createColumnHelper<EtaRow>();

interface ServicesLevelsProps {
  levels: ServiceLevel[];
  eta: EtaRow[];
}

export function ServicesLevels({ levels, eta }: ServicesLevelsProps) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const columns = useMemo<ColumnDef<EtaRow, any>[]>(
    () => [
      col.accessor("name", { header: "Service", cell: (c) => <span className="fw-semibold">{c.getValue()}</span> }),
      col.accessor("standard", { header: "Standard", enableSorting: false, cell: (c) => <span className="wm-num">{c.getValue()}</span> }),
      col.accessor("priority", { header: "Priority", enableSorting: false, cell: (c) => <span className="wm-num">{c.getValue()}</span> }),
      col.accessor("express", { header: "Express", enableSorting: false, cell: (c) => <span className="wm-num">{c.getValue()}</span> }),
    ],
    [],
  );

  return (
    <section id="levels" className="wm-section wm-band" aria-labelledby="levels-heading">
      <div className="container">
        <Reveal className="text-center mb-5">
          <span className="wm-label">Service levels</span>
          <h2 id="levels-heading" className="mt-1 mb-2" style={{ fontSize: "var(--fs-h2)" }}>
            Pick the speed that matches your departure date
          </h2>
          <p className="text-secondary mx-auto mb-0" style={{ maxWidth: 640 }}>
            Standard is included. Priority and express add a flat fee per booking — never a percentage of your salary.
          </p>
        </Reveal>

        <div className="row row-cols-1 row-cols-md-3 g-3 mb-5">
          {levels.map((l, i) => (
            <div className="col" key={l.id}>
              <Reveal index={i} className="h-100">
                <article className={`wm-card wm-tier wm-hover-lift d-flex flex-column${l.id === "priority" ? " wm-tier--featured" : ""}`}>
                  <div className="d-flex align-items-center justify-content-between mb-2">
                    <span className="wm-tier__icon" aria-hidden="true">
                      <i className={`bi ${l.icon}`} />
                    </span>
                    {l.id === "priority" ? <span className="wm-chip wm-chip--warn">Most chosen</span> : null}
                  </div>
                  <h3 className="h5 mb-1">{l.label}</h3>
                  <p className="text-secondary mb-3" style={{ fontSize: "var(--fs-sm)" }}>{l.promise}</p>
                  <div className="wm-tier__price mb-3">
                    {l.surchargeKes ? (
                      <>
                        <span className="wm-num fw-bold">+{kes(l.surchargeKes)}</span>
                        <span className="text-secondary" style={{ fontSize: "var(--fs-sm)" }}> per booking</span>
                      </>
                    ) : (
                      <span className="wm-chip wm-chip--ok">
                        <i className="bi bi-check2-circle" aria-hidden="true" /> Included
                      </span>
                    )}
                  </div>
                  <ul className="wm-checklist mb-4">
                    {l.features.map((f) => (
                      <li key={f}>
                        <i className="bi bi-check2 me-2" aria-hidden="true" />
                        {f}
                      </li>
                    ))}
                  </ul>
                  <Link
                    href={`/auth/signup?service-level=${l.id}`}
                    className={`wm-btn ${l.id === "priority" ? "wm-btn--accent" : "wm-btn--outline"} wm-btn--sm w-100 mt-auto`}
                  >
                    Choose {l.label} <i className="bi bi-arrow-right" aria-hidden="true" />
                  </Link>
                </article>
              </Reveal>
            </div>
          ))}
        </div>

        <Reveal>
          <div className="d-flex flex-wrap align-items-end justify-content-between gap-2 mb-2">
            <div>
              <span className="wm-label">Turnaround by level</span>
              <h3 className="h5 mb-0 mt-1">How fast each service moves</h3>
            </div>
          </div>
          <DataTable data={eta} columns={columns} caption="Turnaround times by service and service level" getRowId={(r) => r.slug} />
        </Reveal>
      </div>
    </section>
  );
}
