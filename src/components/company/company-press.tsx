"use client";

/* H-3 S6 — PRESS & MILESTONES: 11 news / award / milestone cards with a type
   filter + show-all toggle; copy-citation (clipboard), press-kit download
   (local Blob) and media enquiries (contact modal). */

import { useMemo, useState } from "react";
import type { PressItem, PressKind } from "@/types";
import { Reveal } from "@/components/ui/reveal";
import { useCopyToClipboard, useDownloadText } from "@/components/ui/use-actions";
import { fmtDate } from "@/data/format";

const KIND: Record<PressKind, { label: string; plural: string; icon: string; cls: string }> = {
  press: { label: "Press", plural: "Press", icon: "bi-newspaper", cls: "wm-chip--info" },
  award: { label: "Award", plural: "Awards", icon: "bi-trophy-fill", cls: "wm-chip--contract-total-cover" },
  milestone: { label: "Milestone", plural: "Milestones", icon: "bi-flag-fill", cls: "wm-chip--ok" },
};
const FILTERS: (PressKind | "all")[] = ["all", "press", "award", "milestone"];
const INITIAL = 6;

interface CompanyPressProps {
  items: PressItem[];
  pressKit: string;
  onMedia: () => void;
}

export function CompanyPress({ items, pressKit, onMedia }: CompanyPressProps) {
  const copy = useCopyToClipboard();
  const download = useDownloadText();
  const [kind, setKind] = useState<PressKind | "all">("all");
  const [expanded, setExpanded] = useState(false);

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: items.length };
    for (const it of items) c[it.kind] = (c[it.kind] ?? 0) + 1;
    return c;
  }, [items]);
  const filtered = useMemo(() => (kind === "all" ? items : items.filter((i) => i.kind === kind)), [items, kind]);
  const visible = expanded ? filtered : filtered.slice(0, INITIAL);

  return (
    <section id="press" className="wm-section" aria-labelledby="press-heading">
      <div className="container">
        <Reveal className="d-flex flex-wrap align-items-end justify-content-between gap-3 mb-4">
          <div>
            <span className="wm-label">Press &amp; milestones</span>
            <h2 id="press-heading" className="mt-1 mb-1" style={{ fontSize: "var(--fs-h2)" }}>
              In the news, on the record
            </h2>
            <p className="text-secondary mb-0" style={{ maxWidth: 640 }}>
              Coverage, awards and the milestones behind the numbers — all dates EAT.
            </p>
          </div>
          <div className="d-flex flex-wrap gap-2">
            <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => download("WORKMO-press-kit.txt", pressKit, "Press kit")}>
              <i className="bi bi-download" aria-hidden="true" /> Press kit (.txt)
            </button>
            <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={onMedia}>
              <i className="bi bi-mic" aria-hidden="true" /> Media enquiries
            </button>
          </div>
        </Reveal>

        <div className="wm-filter mb-3" role="group" aria-label="Filter press and milestones">
          {FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              className={`wm-filter__btn${kind === f ? " is-active" : ""}`}
              aria-pressed={kind === f}
              onClick={() => {
                setKind(f);
                setExpanded(false);
              }}
            >
              {f === "all" ? "All" : KIND[f].plural}
              <span className="wm-filter__count wm-num">{counts[f] ?? 0}</span>
            </button>
          ))}
        </div>

        <div className="row row-cols-1 row-cols-md-2 row-cols-lg-3 g-3">
          {visible.map((it, i) => {
            const k = KIND[it.kind];
            const citation = `"${it.title}" — ${it.source}, ${fmtDate(it.date)}.`;
            return (
              <div className="col" key={it.id}>
                <Reveal index={i} className="h-100">
                  <article className={`wm-card wm-press wm-press--${it.kind} wm-hover-lift d-flex flex-column`}>
                    <div className="d-flex align-items-center justify-content-between gap-2 mb-2">
                      <span className={`wm-chip ${k.cls}`}>
                        <i className={`bi ${k.icon}`} aria-hidden="true" /> {k.label}
                      </span>
                      <time className="text-secondary wm-num" style={{ fontSize: "var(--fs-sm)" }} dateTime={it.date}>
                        {fmtDate(it.date)}
                      </time>
                    </div>
                    <div className="wm-press__source">{it.source}</div>
                    <h3 className="h6 mt-1 mb-2">{it.title}</h3>
                    <p className="text-secondary mb-3" style={{ fontSize: "var(--fs-sm)" }}>{it.summary}</p>
                    <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm mt-auto align-self-start" onClick={() => void copy(citation, "Citation")}>
                      <i className="bi bi-quote" aria-hidden="true" /> Copy citation
                    </button>
                  </article>
                </Reveal>
              </div>
            );
          })}
        </div>

        {filtered.length > INITIAL ? (
          <div className="text-center mt-4">
            <button type="button" className="wm-btn wm-btn--outline" onClick={() => setExpanded((v) => !v)} aria-expanded={expanded}>
              {expanded ? (
                <>
                  Show fewer <i className="bi bi-chevron-up" aria-hidden="true" />
                </>
              ) : (
                <>
                  Show all {filtered.length} <i className="bi bi-chevron-down" aria-hidden="true" />
                </>
              )}
            </button>
          </div>
        ) : null}
      </div>
    </section>
  );
}
