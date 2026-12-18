"use client";

/* H-3 S2 — LEGAL ENTITY: registration details (copy / fact-sheet download),
   licences + regulators (SIMULATED registry check → approved flash), data residency. */

import { useState, type ReactNode } from "react";
import type { LegalEntity, Licence, ResidencyItem } from "@/types";
import { Reveal } from "@/components/ui/reveal";
import { SimulatedChip } from "@/components/ui/badges";
import { useToast } from "@/components/providers";
import { useVerifyLicence } from "@/services/hooks";
import { useCopyToClipboard, useDownloadText } from "@/components/ui/use-actions";
import { fmtDate } from "@/data/format";
import { entityText, factSheetText } from "@/data/company";

const STATUS: Record<Licence["status"], { label: string; cls: string }> = {
  active: { label: "Active", cls: "wm-chip--ok" },
  filed: { label: "Filed", cls: "wm-chip--info" },
  partnered: { label: "Partnered", cls: "wm-chip--info" },
};

interface CompanyLegalProps {
  entity: LegalEntity;
  licences: Licence[];
  residency: ResidencyItem[];
}

export function CompanyLegal({ entity, licences, residency }: CompanyLegalProps) {
  const toast = useToast();
  const verify = useVerifyLicence();
  const copy = useCopyToClipboard();
  const download = useDownloadText();
  const [matched, setMatched] = useState<Record<string, string>>({});
  const [pendingId, setPendingId] = useState<string | null>(null);

  const runCheck = (lic: Licence) => {
    setPendingId(lic.id);
    verify.mutate(lic.id, {
      onSuccess: (r) => {
        setMatched((prev) => ({ ...prev, [lic.id]: r.ref }));
        toast.push({ variant: "sim", title: `${lic.short} register check — SIMULATED (${r.ref})`, body: r.note });
      },
      onSettled: () => setPendingId(null),
    });
  };

  const rows: [string, ReactNode][] = [
    ["Company no.", <span key="no" className="wm-num fw-semibold">{entity.companyNo}</span>],
    ["Incorporated", <span key="inc" className="wm-num">{fmtDate(entity.incorporatedAt)} · Nairobi</span>],
    ["KRA PIN", <span key="pin" className="wm-num">{entity.kraPin}</span>],
    ["Registered office", entity.registeredOffice],
    ["Postal address", entity.postalAddress],
    ["Directors", entity.directors.join(" · ")],
    ["Auditors", entity.auditors],
    [
      "Collections",
      <ul key="bank" className="list-unstyled mb-0 wm-num">
        {entity.bankers.map((b) => (
          <li key={b.paybill}>
            {b.bank} · Paybill <strong>{b.paybill}</strong>
          </li>
        ))}
        <li className="text-secondary">Account: {entity.bankers[0]?.account}</li>
      </ul>,
    ],
  ];

  return (
    <section id="legal" className="wm-section" aria-labelledby="legal-heading">
      <div className="container">
        <Reveal className="mb-4">
          <span className="wm-label">Legal entity</span>
          <h2 id="legal-heading" className="mt-1 mb-1" style={{ fontSize: "var(--fs-h2)" }}>
            Registered, licensed and regulated in Kenya
          </h2>
          <p className="text-secondary mb-0" style={{ maxWidth: 680 }}>
            Check every number below against the regulator — we publish them so you never have to take a recruiter&apos;s
            word for it.
          </p>
        </Reveal>

        <div className="row g-3">
          <div className="col-12 col-lg-5">
            <Reveal className="h-100">
              <div className="wm-card wm-entity d-flex flex-column">
                <div className="d-flex align-items-center gap-3 mb-3">
                  <span className="wm-entity__seal" aria-hidden="true">
                    <i className="bi bi-bank" />
                  </span>
                  <div className="min-w-0">
                    <div className="fw-bold">{entity.registeredName}</div>
                    <div className="text-secondary" style={{ fontSize: "var(--fs-sm)" }}>
                      Trading as {entity.tradingName} · Republic of Kenya
                    </div>
                  </div>
                </div>
                <dl className="wm-entity__dl mb-3">
                  {rows.map(([k, v]) => (
                    <div className="wm-entity__row" key={k}>
                      <dt>{k}</dt>
                      <dd>{v}</dd>
                    </div>
                  ))}
                </dl>
                <div className="d-flex flex-wrap gap-2 mt-auto">
                  <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => void copy(entityText(entity), "Company details")}>
                    <i className="bi bi-clipboard" aria-hidden="true" /> Copy details
                  </button>
                  <button
                    type="button"
                    className="wm-btn wm-btn--primary wm-btn--sm"
                    onClick={() => download("WORKMO-fact-sheet.txt", factSheetText(entity, licences, residency), "Fact sheet")}
                  >
                    <i className="bi bi-download" aria-hidden="true" /> Fact sheet (.txt)
                  </button>
                </div>
              </div>
            </Reveal>
          </div>

          <div className="col-12 col-lg-7">
            <div className="row row-cols-1 row-cols-md-2 g-3">
              {licences.map((l, i) => {
                const ref = matched[l.id];
                const st = STATUS[l.status];
                const pending = pendingId === l.id;
                return (
                  <div className="col" key={l.id}>
                    <Reveal index={i} className="h-100">
                      <article className={`wm-card wm-licence wm-hover-lift d-flex flex-column${ref ? " wm-flash-approved" : ""}`}>
                        <div className="d-flex align-items-start gap-2 mb-2">
                          <span className="wm-licence__icon" aria-hidden="true">
                            <i className={`bi ${l.icon}`} />
                          </span>
                          <div className="flex-grow-1 min-w-0">
                            <h3 className="h6 mb-0">{l.short}</h3>
                            <div className="text-secondary" style={{ fontSize: "var(--fs-sm)" }}>{l.regulator}</div>
                          </div>
                          <span className={`wm-chip ${st.cls}`}>{st.label}</span>
                        </div>
                        <div className="fw-semibold" style={{ fontSize: "var(--fs-sm)" }}>{l.title}</div>
                        <div className="wm-num wm-licence__no">{l.number}</div>
                        <p className="text-secondary mb-2" style={{ fontSize: "var(--fs-sm)" }}>{l.scope}</p>
                        <div className="wm-licence__foot d-flex flex-wrap align-items-center justify-content-between gap-2 mt-auto pt-2">
                          <span className="text-secondary wm-num" style={{ fontSize: "var(--fs-sm)" }}>
                            {l.validTo ? `Valid to ${fmtDate(l.validTo)}` : "Filed annually"}
                          </span>
                          {ref ? (
                            <span className="wm-chip wm-chip--ok">
                              <i className="bi bi-patch-check-fill" aria-hidden="true" /> Matched · SIMULATED
                            </span>
                          ) : (
                            <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => runCheck(l)} disabled={pending}>
                              {pending ? (
                                <>
                                  <span className="spinner-border spinner-border-sm" aria-hidden="true" /> Checking…
                                </>
                              ) : (
                                <>
                                  <i className="bi bi-search" aria-hidden="true" /> Verify on register
                                </>
                              )}
                            </button>
                          )}
                        </div>
                      </article>
                    </Reveal>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <Reveal className="mt-3">
          <div className="wm-card wm-residency">
            <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
              <div>
                <span className="wm-label">Data residency</span>
                <h3 className="h6 mb-0 mt-1">Your data stays in Kenya</h3>
              </div>
              <SimulatedChip>Registry checks · SIMULATED in Phase 1</SimulatedChip>
            </div>
            <div className="row row-cols-1 row-cols-sm-2 row-cols-xl-5 g-3">
              {residency.map((r) => (
                <div className="col" key={r.id}>
                  <div className="wm-residency__item">
                    <i className={`bi ${r.icon}`} aria-hidden="true" />
                    <div className="min-w-0">
                      <div className="fw-semibold" style={{ fontSize: "var(--fs-sm)" }}>{r.label}</div>
                      <div className="text-secondary" style={{ fontSize: "var(--fs-sm)" }}>{r.value}</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
