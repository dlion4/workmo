"use client";

/* H-5 S2 — FILTER BAR: region / sector / contract chips with live facet counts,
   abroad-vs-local toggle, salary band select, sort. State lives in the URL
   (deep-linkable: back/forward and reload restore the exact view). */

import { useRouter, useSearchParams } from "@/compat/navigation";
import { useMemo, useState } from "react";
import type { BoardFacets, ContractType, JobFilters, Region, ScopeFilter, Sector, SortKey } from "@/types";
import { SALARY_BANDS, serializeJobFilters } from "@/types";
import { REGION_LABEL, SECTOR_LABEL } from "@/data/format";
import { contractByType } from "@/data/contracts";
import { SCOPE_OPTIONS, SORT_OPTIONS } from "@/data/jobs-page";

interface JobsFilterBarProps {
  filters: JobFilters;
  facets: BoardFacets | undefined;
  resultCount: number;
  totalCount: number;
}

export function JobsFilterBar({ filters, facets, resultCount, totalCount }: JobsFilterBarProps) {
  const router = useRouter();
  const params = useSearchParams();
  const [advanced, setAdvanced] = useState(false);

  const activeCount =
    filters.regions.length + filters.sectors.length + filters.contracts.length +
    (filters.scope !== "all" ? 1 : 0) +
    (filters.minSalaryKes > 0 || filters.maxSalaryKes < Number.MAX_SAFE_INTEGER ? 1 : 0) +
    (filters.q ? 1 : 0);

  const commit = (patch: Partial<JobFilters>) => {
    const next: JobFilters = { ...filters, ...patch };
    const qs = serializeJobFilters(next);
    router.replace(`/jobs${qs}`, { scroll: false });
  };

  const toggle = <T extends string>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  const count = (opts: { value: string; count: number }[] | undefined, v: string) =>
    opts?.find((o) => o.value === v)?.count;

  const salaryBand = useMemo(() => {
    const b = SALARY_BANDS.find((x) => x.min === filters.minSalaryKes && x.max === filters.maxSalaryKes);
    return b?.label ?? `${filters.minSalaryKes.toLocaleString("en-KE")} – ${filters.maxSalaryKes === Number.MAX_SAFE_INTEGER ? "∞" : filters.maxSalaryKes.toLocaleString("en-KE")}`;
  }, [filters.minSalaryKes, filters.maxSalaryKes]);

  const show = (min: number, max: number) => filters.minSalaryKes === min && filters.maxSalaryKes === max;

  return (
    <section className="wm-jb-filters" aria-label="Filter jobs">
      <div className="container">
        <div className="wm-jb-filters__bar">
          {/* abroad vs local */}
          <div className="wm-seg" role="group" aria-label="Choose where the job is">
            {SCOPE_OPTIONS.map((o) => (
              <button
                key={o.value}
                type="button"
                className={filters.scope === o.value ? "is-active" : undefined}
                aria-pressed={filters.scope === o.value}
                onClick={() => commit({ scope: o.value as ScopeFilter })}
              >
                <i className={`bi ${o.icon}`} aria-hidden="true" /> {o.label}
              </button>
            ))}
          </div>

          <div className="wm-filter" role="group" aria-label="Filter by region">
            {(["gulf", "europe", "uk", "usa", "japan", "canada", "local"] as Region[]).map((r) => {
              const c = count(facets?.regions, r);
              const on = filters.regions.includes(r);
              return (
                <button
                  key={r}
                  type="button"
                  className={`wm-filter__btn${on ? " is-active" : ""}`}
                  aria-pressed={on}
                  onClick={() => commit({ regions: toggle(filters.regions, r) })}
                >
                  {REGION_LABEL[r]}
                  <span className="wm-filter__count wm-num">{c ?? 0}</span>
                </button>
              );
            })}
          </div>

          <div className="d-flex align-items-center gap-2 flex-wrap ms-lg-auto">
            <label htmlFor="jb-salary" className="wm-label mb-0">Salary</label>
            <select
              id="jb-salary"
              className="form-select form-select-sm wm-jb-filters__select"
              value={salaryBand}
              onChange={(e) => {
                const b = SALARY_BANDS.find((x) => x.label === e.target.value);
                if (b) commit({ minSalaryKes: b.min, maxSalaryKes: b.max });
              }}
            >
              {SALARY_BANDS.map((b) => (
                <option key={b.label} value={b.label}>{b.label}</option>
              ))}
            </select>
            <label htmlFor="jb-sort" className="wm-label mb-0">Sort</label>
            <select
              id="jb-sort"
              className="form-select form-select-sm wm-jb-filters__select"
              value={filters.sort}
              onChange={(e) => commit({ sort: e.target.value as SortKey })}
            >
              {SORT_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
            <button
              type="button"
              className={`wm-filter__btn${advanced ? " is-active" : ""}`}
              aria-expanded={advanced}
              aria-controls="jb-advanced"
              onClick={() => setAdvanced((v) => !v)}
            >
              <i className="bi bi-sliders" aria-hidden="true" />
              {advanced ? "Hide sector & contract" : "Sector & contract"}
              {filters.sectors.length + filters.contracts.length ? (
                <span className="wm-filter__count wm-num">{filters.sectors.length + filters.contracts.length}</span>
              ) : null}
            </button>
          </div>
        </div>

        {/* sector + contract chips (toggle) */}
        {advanced ? (
          <div id="jb-advanced" className="wm-jb-filters__advanced">
            <div className="wm-jb-filters__group">
              <span className="wm-label">Sector</span>
              <div className="wm-filter" role="group" aria-label="Filter by sector">
                {(facets?.sectors ?? []).map((s) => (
                  <button
                    key={s.value}
                    type="button"
                    className={`wm-filter__btn${filters.sectors.includes(s.value) ? " is-active" : ""}`}
                    aria-pressed={filters.sectors.includes(s.value)}
                    onClick={() => commit({ sectors: toggle(filters.sectors, s.value) })}
                  >
                    {SECTOR_LABEL[s.value]}
                    <span className="wm-filter__count wm-num">{s.count}</span>
                  </button>
                ))}
              </div>
            </div>
            <div className="wm-jb-filters__group">
              <span className="wm-label">Contract eligible</span>
              <div className="wm-filter" role="group" aria-label="Filter by financing contract">
                {(facets?.contracts ?? []).map((c) => (
                  <button
                    key={c.value}
                    type="button"
                    className={`wm-filter__btn${filters.contracts.includes(c.value) ? " is-active" : ""}`}
                    aria-pressed={filters.contracts.includes(c.value)}
                    onClick={() => commit({ contracts: toggle(filters.contracts, c.value) })}
                  >
                    {contractByType(c.value)?.label ?? c.label}
                    <span className="wm-filter__count wm-num">{c.count}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : null}

        {/* active-filter summary */}
        <div className="wm-jb-filters__summary">
          <p className="mb-0 text-secondary" style={{ fontSize: "var(--fs-sm)" }} aria-live="polite">
            Showing <span className="wm-num fw-semibold">{resultCount}</span> of{" "}
            <span className="wm-num">{totalCount}</span> jobs
            {filters.q ? (
              <>
                {" "}for “{filters.q}”
              </>
            ) : null}
            {activeCount ? (
              <>
                {" "}· <span className="wm-num">{activeCount}</span> filter{activeCount === 1 ? "" : "s"} on
              </>
            ) : null}
          </p>
          <div className="d-flex flex-wrap gap-2 align-items-center">
            {filters.employerId ? (
              <span className="wm-chip wm-chip--info">
                <i className="bi bi-building" aria-hidden="true" /> Employer: {filters.employerId}
              </span>
            ) : null}
            {filters.regions.map((r) => (
              <button key={r} type="button" className="wm-chip wm-chip--dot wm-filter__removable" onClick={() => commit({ regions: filters.regions.filter((x) => x !== r) })} aria-label={`Remove ${REGION_LABEL[r]} filter`}>
                {REGION_LABEL[r]} <i className="bi bi-x" aria-hidden="true" />
              </button>
            ))}
            {filters.sectors.map((s) => (
              <button key={s} type="button" className="wm-chip wm-filter__removable" onClick={() => commit({ sectors: filters.sectors.filter((x) => x !== s) })} aria-label={`Remove ${SECTOR_LABEL[s]} filter`}>
                {SECTOR_LABEL[s]} <i className="bi bi-x" aria-hidden="true" />
              </button>
            ))}
            {filters.contracts.map((c) => (
              <button key={c} type="button" className="wm-chip wm-filter__removable" onClick={() => commit({ contracts: filters.contracts.filter((x) => x !== c) })} aria-label={`Remove ${c} filter`}>
                {contractByType(c)?.label ?? c} <i className="bi bi-x" aria-hidden="true" />
              </button>
            ))}
            {activeCount ? (
              <button
                type="button"
                className="wm-btn wm-btn--ghost wm-btn--sm"
                onClick={() => router.replace("/jobs", { scroll: false })}
              >
                <i className="bi bi-arrow-counterclockwise" aria-hidden="true" /> Clear all
              </button>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
