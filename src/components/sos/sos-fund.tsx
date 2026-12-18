"use client";

/* H-10 S4 — SOS FUND: three tiers, the six rules, and a contribution/cover
   calculator. Enrol is SIMULATED (real enrolment happens in the Finance
   dashboard once signed in). */

import { useMemo, useState } from "react";
import Link from "@/components/ui/wm-link";
import type { FundTier } from "@/types";
import { Reveal } from "@/components/ui/reveal";
import { useToast } from "@/components/providers";
import { useSosEnrol } from "@/services/hooks";
import { kes } from "@/data/format";

const CADENCE_FACTOR = { monthly: 1, "2-weekly": 26 / 12 } as const;

interface SosFundProps {
  tiers: FundTier[];
  rules: { icon: string; title: string; body: string }[];
}

export function SosFund({ tiers, rules }: SosFundProps) {
  const toast = useToast();
  const enrol = useSosEnrol();
  const [tierId, setTierId] = useState(tiers[1]?.id ?? tiers[0]?.id ?? "");
  const [years, setYears] = useState(2);

  const tier = tiers.find((t) => t.id === tierId);
  const totals = useMemo(() => {
    if (!tier) return null;
    const perYear = tier.contributionKes * (tier.cadence === "monthly" ? 12 : 26);
    return { perYear, contributed: perYear * years, monthly: Math.round(perYear / 12) };
  }, [tier, years]);

  return (
    <section id="fund" className="wm-section" aria-labelledby="fund-heading">
      <div className="container">
        <Reveal className="mb-4">
          <span className="wm-label">The SOS fund</span>
          <h2 id="fund-heading" className="mt-1 mb-1" style={{ fontSize: "var(--fs-h2)" }}>Cover that exists before you need it</h2>
          <p className="text-secondary mb-0" style={{ maxWidth: 700 }}>
            A contributory emergency fund — like danger insurance for working abroad. You enrol yourself, contribute on a
            cadence you choose, and it pays for repatriation, agents on the ground, lawyers and emergency medical care.
          </p>
        </Reveal>

        <div className="row row-cols-1 row-cols-md-3 g-3 mb-4">
          {tiers.map((t, i) => (
            <div className="col" key={t.id}>
              <Reveal index={i} className="h-100">
                <button
                  type="button"
                  className={`wm-card wm-tier wm-hover-lift h-100 d-flex flex-column text-start w-100${tierId === t.id ? " is-active" : ""}`}
                  aria-pressed={tierId === t.id}
                  onClick={() => setTierId(t.id)}
                >
                  <div className="d-flex align-items-center justify-content-between mb-2">
                    <h3 className="h5 mb-0">{t.label}</h3>
                    <span className="wm-chip wm-chip--sos">{t.cadence === "monthly" ? "Monthly" : "Every 2 weeks"}</span>
                  </div>
                  <div className="wm-tier__price wm-num">{kes(t.contributionKes)}</div>
                  <div className="text-secondary mb-3" style={{ fontSize: "var(--fs-sm)" }}>per contribution · cover up to {kes(t.coverKes)}</div>
                  <ul className="wm-checklist mb-3">
                    {t.includes.map((x) => (
                      <li key={x}><i className="bi bi-check2 me-2" aria-hidden="true" />{x}</li>
                    ))}
                  </ul>
                  <span className="wm-tier__pick mt-auto">
                    {tierId === t.id ? <><i className="bi bi-check-circle-fill" aria-hidden="true" /> Selected</> : <>Select {t.label}</>}
                  </span>
                </button>
              </Reveal>
            </div>
          ))}
        </div>

        <Reveal className="mb-4">
          <div className="wm-card wm-fundcalc">
            <div className="row g-3 align-items-end">
              <div className="col-12 col-md-4">
                <label htmlFor="fund-years" className="form-label fw-semibold">How long you expect to be abroad</label>
                <select id="fund-years" className="form-select" value={years} onChange={(e) => setYears(Number(e.target.value))}>
                  {[1, 2, 3, 4, 5].map((y) => <option key={y} value={y}>{y} year{y === 1 ? "" : "s"}</option>)}
                </select>
              </div>
              <div className="col-6 col-md-4">
                <div className="wm-label">You contribute</div>
                <div className="wm-fundcalc__big wm-num" aria-live="polite">{totals ? kes(totals.contributed) : "—"}</div>
                <div className="text-secondary wm-num" style={{ fontSize: "var(--fs-sm)" }}>
                  {totals ? `${kes(tier?.contributionKes ?? 0)} ${tier?.cadence === "monthly" ? "/month" : "/2 weeks"} ≈ ${kes(totals.monthly)}/month` : ""}
                </div>
              </div>
              <div className="col-6 col-md-4">
                <div className="wm-label">Cover available</div>
                <div className="wm-fundcalc__big wm-fundcalc__big--sos wm-num">{tier ? kes(tier.coverKes) : "—"}</div>
                <div className="text-secondary" style={{ fontSize: "var(--fs-sm)" }}>per incident, for the life of your enrolment</div>
              </div>
            </div>
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mt-3 pt-3 wm-fundcalc__foot">
              <span className="text-secondary" style={{ fontSize: "var(--fs-sm)" }}>
                Estimate only. Enrolment and contributions are managed in the Finance dashboard.
              </span>
              <div className="d-flex flex-wrap gap-2">
                <button
                  type="button"
                  className="wm-btn wm-btn--sos wm-btn--sm"
                  disabled={enrol.isPending}
                  onClick={() => tier && enrol.mutate(tier.id, { onSuccess: (r) => toast.push({ variant: "sim", title: `SOS fund enrolment — SIMULATED (${r.ref})`, body: r.note }) })}
                >
                  {enrol.isPending ? <><span className="spinner-border spinner-border-sm" aria-hidden="true" /> Drafting…</> : <><i className="bi bi-shield-plus" aria-hidden="true" /> Enrol (SIMULATED)</>}
                </button>
                <Link href="/auth/signup?next=/finance/sos-fund" className="wm-btn wm-btn--primary wm-btn--sm">
                  Enrol when I sign up <i className="bi bi-arrow-right" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </div>
        </Reveal>

        <div className="row row-cols-1 row-cols-sm-2 row-cols-lg-3 g-3">
          {rules.map((r, i) => (
            <div className="col" key={r.title}>
              <Reveal index={i} className="h-100">
                <div className="wm-card wm-rule h-100">
                  <span className="wm-rule__icon" aria-hidden="true"><i className={`bi ${r.icon}`} /></span>
                  <h3 className="h6 mt-2 mb-1">{r.title}</h3>
                  <p className="text-secondary mb-0" style={{ fontSize: "var(--fs-sm)" }}>{r.body}</p>
                </div>
              </Reveal>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
