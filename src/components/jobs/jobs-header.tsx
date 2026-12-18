"use client";

/* H-5 S1 — HEADER + SEARCH: "Find your next job — local or abroad."
   The search box writes to the URL (deep-linkable) and debounces 300ms. */

import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { LandingStat } from "@/types";
import { CountUp } from "@/components/ui/count-up";
import { enterDelay } from "@/components/ui/enter";

interface JobsHeaderProps {
  stats: LandingStat[];
}

export function JobsHeader({ stats }: JobsHeaderProps) {
  const router = useRouter();
  const params = useSearchParams();
  const urlQ = params.get("q") ?? "";
  const [value, setValue] = useState(urlQ);
  const first = useRef(true);

  // keep the box in sync when the URL changes (back/forward, "clear")
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    setValue(urlQ);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlQ]);

  // debounce 300ms → URL
  useEffect(() => {
    if (value === urlQ) return;
    const t = window.setTimeout(() => {
      const p = new URLSearchParams(params.toString());
      if (value.trim()) p.set("q", value.trim());
      else p.delete("q");
      router.replace(`/jobs${p.toString() ? `?${p}` : ""}`, { scroll: false });
    }, 300);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  return (
    <header className="wm-jb-head">
      <div className="container">
        <div className="row g-4 align-items-end">
          <div className="col-12 col-lg-8">
            <div className="wm-enter mb-3" style={enterDelay(0)}>
              <span className="wm-chip wm-chip--info">
                <i className="bi bi-briefcase-fill" aria-hidden="true" /> Jobs board · local + abroad
              </span>
            </div>
            <h1 className="wm-jb-head__title wm-enter" style={enterDelay(1)}>
              Find your next job — <span className="text-primary">local or abroad.</span>
            </h1>
            <p className="wm-jb-head__sub wm-enter" style={enterDelay(2)}>
              Every posting is employer-verified, shows which contracts can finance it, and closes on a date you can see.
              Search by role, city or employer.
            </p>
            <form
              className="wm-jb-search wm-enter"
              style={enterDelay(3)}
              role="search"
              onSubmit={(e) => e.preventDefault()}
            >
              <label htmlFor="jb-q" className="visually-hidden">
                Search jobs by title, city, country or employer
              </label>
              <i className="bi bi-search wm-jb-search__icon" aria-hidden="true" />
              <input
                id="jb-q"
                type="search"
                className="form-control form-control-lg wm-jb-search__input"
                placeholder="e.g. security guard, Doha, Al Maha…"
                value={value}
                onChange={(e) => setValue(e.target.value)}
                autoComplete="off"
              />
              {value ? (
                <button type="button" className="wm-jb-search__clear" onClick={() => setValue("")} aria-label="Clear search">
                  <i className="bi bi-x-lg" aria-hidden="true" />
                </button>
              ) : null}
            </form>
          </div>
          <div className="col-12 col-lg-4">
            <div className="row row-cols-2 g-2 wm-enter" style={enterDelay(3)}>
              {stats.map((s) => (
                <div className="col" key={s.id}>
                  <div className="wm-jb-fact">
                    <div className="wm-jb-fact__value">
                      <CountUp value={s.value} />
                    </div>
                    <div className="wm-jb-fact__label">
                      <i className={`bi ${s.icon} me-1`} aria-hidden="true" />
                      {s.label}
                    </div>
                    <div className="wm-jb-fact__blurb">{s.blurb}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
