"use client";

/* H-8 Terms of Service (`/terms`) — 8 sections, sticky in-page TOC, acceptance
   checkbox that gates the signup link, and a downloadable copy. */

import { useEffect, useState } from "react";
import Link from "@/components/ui/wm-link";
import { MarketingNav } from "@/components/marketing/marketing-nav";
import { SiteFooter } from "@/components/marketing/site-footer";
import { Reveal } from "@/components/ui/reveal";
import { DataTable } from "@/components/ui/data-table";
import { useDownloadText } from "@/components/ui/use-actions";
import { useTermsPage } from "@/services/hooks";
import { termsText } from "@/data/terms";
import { fmtDate } from "@/data/format";
import { enterDelay } from "@/components/ui/enter";
import { FOOTER_NAV, NAV_LINKS, OFFICE, SOS_LINE } from "@/data/landing";
import { createColumnHelper, type ColumnDef } from "@tanstack/react-table";
import type { TermDef } from "@/types";
import { useMemo } from "react";

const TOC = [
  { href: "#definitions", label: "Definitions" },
  { href: "#eligibility", label: "Eligibility & account" },
  { href: "#wnpl", label: "Work-Now-Pay-Later" },
  { href: "#recruiter", label: "Recruiter terms" },
  { href: "#employer", label: "Employer & sponsor" },
  { href: "#suspension", label: "Suspension & termination" },
  { href: "#accept", label: "Accept" },
];

const col = createColumnHelper<TermDef>();

export function TermsPage() {
  const q = useTermsPage();
  const d = q.data;
  const download = useDownloadText();
  const [accepted, setAccepted] = useState(false);
  const [active, setActive] = useState("#definitions");

  // highlight the TOC entry for the section in view
  useEffect(() => {
    const ids = TOC.map((t) => t.href.slice(1));
    const io = new IntersectionObserver(
      (entries) => {
        const vis = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (vis[0]) setActive(`#${vis[0].target.id}`);
      },
      { rootMargin: "-30% 0px -60% 0px", threshold: 0 },
    );
    for (const id of ids) {
      const el = document.getElementById(id);
      if (el) io.observe(el);
    }
    return () => io.disconnect();
  }, [d]);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const columns = useMemo<ColumnDef<TermDef, any>[]>(
    () => [
      col.accessor("term", { header: "Term", enableSorting: false, cell: (c) => <span className="fw-semibold">{c.getValue()}</span> }),
      col.accessor("means", { header: "Means", enableSorting: false, cell: (c) => <span style={{ fontSize: "var(--fs-sm)" }}>{c.getValue()}</span> }),
    ],
    [],
  );

  return (
    <div className="wm-page page-terms">
      <MarketingNav links={NAV_LINKS} />
      <main>
        <header className="wm-tm-head">
          <div className="container">
            <div className="wm-enter mb-3" style={enterDelay(0)}>
              <span className="wm-chip wm-chip--info"><i className="bi bi-file-text" aria-hidden="true" /> Terms of service</span>
              {d ? <span className="wm-chip wm-num ms-2">v{d.meta.version} · effective {fmtDate(d.meta.effectiveFrom)}</span> : null}
            </div>
            <h1 className="wm-tm-head__title wm-enter" style={enterDelay(1)}>The terms that govern your account.</h1>
            <p className="wm-tm-head__sub wm-enter" style={enterDelay(2)}>
              These terms cover Workers, Recruiters, Employers and Sponsors. They are governed by the laws of Kenya.
              {d ? <> Last updated {fmtDate(d.meta.lastUpdated)} · reviewed by {d.meta.reviewedBy}.</> : null}
            </p>
            <div className="d-flex flex-wrap gap-2 wm-enter" style={enterDelay(3)}>
              <a href="#accept" className="wm-btn wm-btn--primary">Read & accept <i className="bi bi-arrow-down" aria-hidden="true" /></a>
              {d ? (
                <button type="button" className="wm-btn wm-btn--outline" onClick={() => download(`WORKMO-terms-v${d.meta.version}.txt`, termsText(), "Terms")}>
                  <i className="bi bi-download" aria-hidden="true" /> Download (.txt)
                </button>
              ) : null}
            </div>
          </div>
        </header>

        {d ? (
          <div className="container wm-tm-layout">
            <nav className="wm-tm-toc" aria-label="On this page">
              <span className="wm-label">On this page</span>
              <ol>
                {TOC.map((t) => (
                  <li key={t.href}>
                    <a href={t.href} className={active === t.href ? "is-active" : undefined} aria-current={active === t.href ? "true" : undefined}>{t.label}</a>
                  </li>
                ))}
              </ol>
            </nav>

            <div className="wm-tm-body">
              {/* S2 definitions */}
              <section id="definitions" className="wm-tm-sec">
                <Reveal>
                  <span className="wm-label">Section 2</span>
                  <h2 className="mt-1 mb-3" style={{ fontSize: "var(--fs-h2)" }}>Definitions</h2>
                  <DataTable data={d.definitions} columns={columns} caption="Definitions used in these terms" getRowId={(r) => r.term} />
                </Reveal>
              </section>

              {/* S3–S7 */}
              {d.sections.map((s) => (
                <section id={s.id} className="wm-tm-sec" key={s.id}>
                  <Reveal>
                    <span className="wm-label">Section {s.num}</span>
                    <h2 className="mt-1 mb-3" style={{ fontSize: "var(--fs-h2)" }}>{s.title}</h2>
                    <div className="wm-tm-clauses">
                      {s.clauses.map((c, i) => (
                        <article className="wm-tm-clause" key={c.heading}>
                          <span className="wm-tm-clause__num wm-num" aria-hidden="true">{s.num}.{i + 1}</span>
                          <div>
                            <h3 className="h6 mb-1">{c.heading}</h3>
                            <p className="text-secondary mb-0">{c.body}</p>
                          </div>
                        </article>
                      ))}
                    </div>
                  </Reveal>
                </section>
              ))}

              {/* S8 accept */}
              <section id="accept" className="wm-tm-sec">
                <Reveal>
                  <div className="wm-card wm-tm-accept">
                    <span className="wm-label">Section 8</span>
                    <h2 className="mt-1 mb-2" style={{ fontSize: "var(--fs-h2)" }}>Accept these terms</h2>
                    <p className="text-secondary mb-3">You accept version {d.meta.version} when you create your account. The accepted version is stored with your account.</p>
                    <label className="wm-tm-check">
                      <input type="checkbox" className="form-check-input" checked={accepted} onChange={(e) => setAccepted(e.target.checked)} />
                      <span>I have read the WORKMO Terms of Service (v{d.meta.version}) and the <Link href="/policies">policies</Link>, and I agree to them.</span>
                    </label>
                    <div className="d-flex flex-wrap gap-2 mt-3">
                      {accepted ? (
                        <Link href={`/auth/signup?terms=v${d.meta.version}`} className="wm-btn wm-btn--primary">
                          Continue to sign up <i className="bi bi-arrow-right" aria-hidden="true" />
                        </Link>
                      ) : (
                        <button type="button" className="wm-btn wm-btn--primary" disabled aria-describedby="tm-hint">
                          Continue to sign up <i className="bi bi-arrow-right" aria-hidden="true" />
                        </button>
                      )}
                      <Link href="/policies" className="wm-btn wm-btn--outline">Read the policies</Link>
                    </div>
                    {accepted ? null : <p id="tm-hint" className="text-secondary mt-2 mb-0" style={{ fontSize: "var(--fs-sm)" }}>Tick the box to continue.</p>}
                  </div>
                </Reveal>
              </section>
            </div>
          </div>
        ) : (
          <section className="wm-section" aria-busy="true" aria-label="Loading terms">
            <div className="container"><div className="wm-skeleton" style={{ height: 480 }} /></div>
          </section>
        )}
      </main>
      <SiteFooter footerNav={FOOTER_NAV} sos={SOS_LINE} office={OFFICE} />
    </div>
  );
}
