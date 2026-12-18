"use client";

/* H-3 S4 — PARTNER EMPLOYERS abroad: region filter (Gulf · Europe · UK · USA ·
   Japan · Canada) → hover-lift cards (vetted badge, sector, country, placement
   count) or a sortable directory (shared TanStack DataTable, stacked < md). */

import Link from "@/components/ui/wm-link";
import { useMemo, useState } from "react";
import { createColumnHelper, type ColumnDef } from "@tanstack/react-table";
import type { Employer, Region } from "@/types";
import { Reveal } from "@/components/ui/reveal";
import { DataTable } from "@/components/ui/data-table";
import { RatingStars, RegionChip, SectorChip } from "@/components/ui/badges";
import { REGION_LABEL, memberInitials } from "@/data/format";

type RegionFilter = Region | "all";
const REGIONS: RegionFilter[] = ["all", "gulf", "europe", "uk", "usa", "japan", "canada"];
const col = createColumnHelper<Employer>();

export function CompanyPartners({ employers }: { employers: Employer[] }) {
  const [region, setRegion] = useState<RegionFilter>("all");
  const [view, setView] = useState<"cards" | "table">("cards");

  const counts = useMemo(() => {
    const c: Partial<Record<RegionFilter, number>> = { all: employers.length };
    for (const e of employers) c[e.region] = (c[e.region] ?? 0) + 1;
    return c;
  }, [employers]);

  const list = useMemo(() => (region === "all" ? employers : employers.filter((e) => e.region === region)), [employers, region]);
  const placed = list.reduce((sum, e) => sum + e.placements, 0);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const columns = useMemo<ColumnDef<Employer, any>[]>(
    () => [
      col.accessor("name", { header: "Employer", cell: (c) => <span className="fw-semibold">{c.getValue()}</span> }),
      col.accessor("region", {
        header: "Region",
        cell: (c) => <RegionChip region={c.getValue()} icon={false} />,
        sortingFn: (a, b) => REGION_LABEL[a.original.region].localeCompare(REGION_LABEL[b.original.region]),
      }),
      col.accessor("country", {
        header: "Location",
        cell: (c) => (c.row.original.city ? `${c.row.original.city}, ${c.getValue()}` : c.getValue()),
      }),
      col.accessor("sector", { header: "Sector", cell: (c) => <SectorChip sector={c.getValue()} /> }),
      col.accessor("placements", {
        header: "Placed",
        meta: { align: "end", label: "Workers placed" },
        cell: (c) => <span className="wm-num fw-bold">{c.getValue().toLocaleString("en-KE")}</span>,
      }),
      col.accessor("rating", { header: "Rating", meta: { align: "end" }, cell: (c) => <RatingStars rating={c.getValue()} /> }),
      col.accessor("licenseNo", {
        header: "Licence",
        enableSorting: false,
        cell: (c) => <span className="wm-num text-secondary" style={{ fontSize: "var(--fs-sm)" }}>{c.getValue()}</span>,
      }),
      col.display({
        id: "jobs",
        header: "Jobs",
        meta: { align: "end", label: "Open jobs" },
        cell: (c) => (
          <Link href={`/jobs?employer=${c.row.original.id}`} prefetch={false} className="wm-btn wm-btn--ghost wm-btn--sm">
            View <i className="bi bi-arrow-right" aria-hidden="true" />
          </Link>
        ),
      }),
    ],
    [],
  );

  return (
    <section id="partners" className="wm-section" aria-labelledby="partners-heading">
      <div className="container">
        <Reveal className="d-flex flex-wrap align-items-end justify-content-between gap-3 mb-4">
          <div>
            <span className="wm-label">Partner employers abroad</span>
            <h2 id="partners-heading" className="mt-1 mb-1" style={{ fontSize: "var(--fs-h2)" }}>
              Vetted employers across six regions
            </h2>
            <p className="text-secondary mb-0" style={{ maxWidth: 680 }}>
              Every partner passes licence, reference and on-site accommodation checks before a single worker is placed.
              Showing {employers.length} featured partners of 40+.
            </p>
          </div>
          <div className="wm-seg" role="group" aria-label="Choose view">
            <button type="button" className={view === "cards" ? "is-active" : undefined} aria-pressed={view === "cards"} onClick={() => setView("cards")}>
              <i className="bi bi-grid-3x2-gap" aria-hidden="true" /> Cards
            </button>
            <button type="button" className={view === "table" ? "is-active" : undefined} aria-pressed={view === "table"} onClick={() => setView("table")}>
              <i className="bi bi-table" aria-hidden="true" /> Directory
            </button>
          </div>
        </Reveal>

        <div className="wm-partners__bar">
          <div className="wm-filter" role="group" aria-label="Filter partners by region">
            {REGIONS.map((r) => (
              <button key={r} type="button" className={`wm-filter__btn${region === r ? " is-active" : ""}`} aria-pressed={region === r} onClick={() => setRegion(r)}>
                {r === "all" ? "All regions" : REGION_LABEL[r]}
                <span className="wm-filter__count wm-num">{counts[r] ?? 0}</span>
              </button>
            ))}
          </div>
          <p className="text-secondary mb-0" style={{ fontSize: "var(--fs-sm)" }} aria-live="polite">
            <span className="wm-num fw-semibold">{list.length}</span> partner{list.length === 1 ? "" : "s"} ·{" "}
            <span className="wm-num fw-semibold">{placed.toLocaleString("en-KE")}</span> workers placed
            {region !== "all" ? ` · ${REGION_LABEL[region]}` : ""}
          </p>
        </div>

        {view === "cards" ? (
          <div className="row row-cols-1 row-cols-md-2 row-cols-xl-3 g-3">
            {list.map((e, i) => (
              <div className="col" key={e.id}>
                <Reveal index={i} className="h-100">
                  <article className="wm-card wm-partner wm-hover-lift d-flex flex-column">
                    <div className="d-flex align-items-start gap-3 mb-2">
                      <span className={`wm-avatar wm-partner__logo wm-partner__logo--${e.region}`} aria-hidden="true">
                        {memberInitials(e.name)}
                      </span>
                      <div className="flex-grow-1 min-w-0">
                        <h3 className="h6 mb-1 text-truncate" title={e.name}>{e.name}</h3>
                        <div className="text-secondary" style={{ fontSize: "var(--fs-sm)" }}>
                          <i className="bi bi-geo-alt me-1" aria-hidden="true" />
                          {e.city ? `${e.city}, ` : ""}
                          {e.country}
                        </div>
                      </div>
                    </div>
                    <div className="d-flex flex-wrap gap-1 mb-2">
                      <RegionChip region={e.region} />
                      <SectorChip sector={e.sector} />
                      {e.verified ? (
                        <span className="wm-chip wm-chip--ok">
                          <i className="bi bi-patch-check-fill" aria-hidden="true" /> Vetted
                        </span>
                      ) : null}
                    </div>
                    <p className="text-secondary mb-3" style={{ fontSize: "var(--fs-sm)" }}>{e.about}</p>
                    <div className="wm-partner__stats mt-auto">
                      <div>
                        <div className="wm-label">Placed</div>
                        <div className="wm-partner__placed wm-num">{e.placements.toLocaleString("en-KE")}</div>
                      </div>
                      <div>
                        <div className="wm-label">Rating</div>
                        <RatingStars rating={e.rating} />
                      </div>
                      <div>
                        <div className="wm-label">Since</div>
                        <div className="wm-num fw-semibold">{e.since ?? "—"}</div>
                      </div>
                    </div>
                    <div className="wm-partner__foot d-flex align-items-center justify-content-between gap-2 mt-3 pt-3">
                      <span className="wm-num text-secondary text-truncate" style={{ fontSize: "var(--fs-sm)" }} title="Licence / registration">
                        <i className="bi bi-shield-check me-1" aria-hidden="true" />
                        {e.licenseNo}
                      </span>
                      <Link href={`/jobs?employer=${e.id}`} prefetch={false} className="wm-btn wm-btn--outline wm-btn--sm flex-shrink-0">
                        Open jobs <i className="bi bi-arrow-right" aria-hidden="true" />
                      </Link>
                    </div>
                  </article>
                </Reveal>
              </div>
            ))}
          </div>
        ) : (
          <DataTable
            data={list}
            columns={columns}
            caption="WORKMO partner employers abroad"
            getRowId={(e) => e.id}
            initialSorting={[{ id: "placements", desc: true }]}
          />
        )}
      </div>
    </section>
  );
}
