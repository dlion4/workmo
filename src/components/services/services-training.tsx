"use client";

/* H-4 S3 — TRAINING TRACK: 6 modules × cohorts with live seat bars. "Reserve a seat"
   (or "Join waitlist" on a full cohort) fires a SIMULATED seat request with one toast. */

import type { TrainingModule } from "@/types";
import { Reveal } from "@/components/ui/reveal";
import { SectorChip } from "@/components/ui/badges";
import { useToast } from "@/components/providers";
import { useReserveSeat } from "@/services/hooks";
import { fmtDateTime, kes } from "@/data/format";

interface ServicesTrainingProps {
  modules: TrainingModule[];
  fundedBy: string[];           // contract labels that fund the course line item
}

export function ServicesTraining({ modules, fundedBy }: ServicesTrainingProps) {
  const toast = useToast();
  const reserve = useReserveSeat();
  const pendingId = reserve.isPending ? reserve.variables?.cohortId : undefined;
  const cohortCount = modules.reduce((n, m) => n + m.cohorts.length, 0);

  const onReserve = (m: TrainingModule, cohortId: string) => {
    reserve.mutate(
      { cohortId, moduleTitle: m.title },
      {
        onSuccess: (r) => toast.push({ variant: "sim", title: `${m.title} — SIMULATED (${r.ref})`, body: r.note }),
      },
    );
  };

  return (
    <section id="training" className="wm-section wm-band" aria-labelledby="training-heading">
      <div className="container">
        <Reveal className="d-flex flex-wrap align-items-end justify-content-between gap-3 mb-4">
          <div>
            <span className="wm-label">Training track</span>
            <h2 id="training-heading" className="mt-1 mb-1" style={{ fontSize: "var(--fs-h2)" }}>
              Learn the job before you fly
            </h2>
            <p className="text-secondary mb-0" style={{ maxWidth: 680 }}>
              {modules.length} courses, {cohortCount} cohorts across Nairobi, Mombasa, Eldoret and Kakamega. Fees are charged
              {fundedBy.length ? " — or funded by " : " "}
              {fundedBy.length ? fundedBy.join(", ") : "the contract you choose"}.
            </p>
          </div>
          <span className="wm-chip wm-chip--ok">
            <i className="bi bi-shield-check" aria-hidden="true" /> Certificate on completion
          </span>
        </Reveal>

        <div className="row row-cols-1 row-cols-lg-2 g-3">
          {modules.map((m, i) => (
            <div className="col" key={m.id}>
              <Reveal index={i} className="h-100">
                <article className="wm-card wm-train wm-hover-lift d-flex flex-column">
                  <div className="d-flex align-items-start gap-3 mb-2">
                    <span className="wm-train__icon" aria-hidden="true">
                      <i className={`bi ${m.icon}`} />
                    </span>
                    <div className="flex-grow-1 min-w-0">
                      <h3 className="h6 mb-1">{m.title}</h3>
                      <div className="d-flex flex-wrap gap-1">
                        <SectorChip sector={m.sector} />
                        <span className="wm-chip wm-num">
                          <i className="bi bi-calendar-range" aria-hidden="true" /> {m.durationDays} days
                        </span>
                        <span className="wm-chip wm-num">{kes(m.feeKes)}</span>
                      </div>
                    </div>
                  </div>
                  <p className="text-secondary mb-2" style={{ fontSize: "var(--fs-sm)" }}>{m.blurb}</p>
                  <ul className="wm-checklist mb-3">
                    {m.outcomes.map((o) => (
                      <li key={o}>
                        <i className="bi bi-check2 me-2" aria-hidden="true" />
                        {o}
                      </li>
                    ))}
                  </ul>
                  <div className="wm-train__meta mb-3" style={{ fontSize: "var(--fs-sm)" }}>
                    <span className="wm-num">
                      <i className="bi bi-clock me-1" aria-hidden="true" />
                      {m.hoursLabel}
                    </span>
                    <span>
                      <i className="bi bi-geo-alt me-1" aria-hidden="true" />
                      {m.venue}
                    </span>
                  </div>

                  <div className="wm-cohorts mt-auto">
                    <div className="wm-label mb-2">Upcoming cohorts (EAT)</div>
                    {m.cohorts.map((c) => {
                      const taken = c.seatsTotal - c.seatsLeft;
                      const pct = Math.round((taken / c.seatsTotal) * 100);
                      const full = c.seatsLeft === 0;
                      const busy = pendingId === c.id;
                      return (
                        <div className="wm-cohort" key={c.id}>
                          <div className="flex-grow-1 min-w-0">
                            <div className="wm-num fw-semibold" style={{ fontSize: "var(--fs-sm)" }}>
                              {fmtDateTime(c.startsAt)}
                            </div>
                            <div
                              className="wm-seats mt-1"
                              role="progressbar"
                              aria-label={`${c.seatsLeft} of ${c.seatsTotal} seats left`}
                              aria-valuemin={0}
                              aria-valuemax={c.seatsTotal}
                              aria-valuenow={taken}
                            >
                              <span style={{ width: `${pct}%` }} />
                            </div>
                            <div className="wm-num text-secondary mt-1" style={{ fontSize: "var(--fs-label)" }}>
                              {full ? "Full — waitlist open" : `${c.seatsLeft} of ${c.seatsTotal} seats left`}
                            </div>
                          </div>
                          <button
                            type="button"
                            className={`wm-btn ${full ? "wm-btn--outline" : "wm-btn--accent"} wm-btn--sm flex-shrink-0`}
                            disabled={busy}
                            onClick={() => onReserve(m, c.id)}
                          >
                            {busy ? (
                              <>
                                <span className="spinner-border spinner-border-sm" aria-hidden="true" /> Holding…
                              </>
                            ) : full ? (
                              <>
                                <i className="bi bi-hourglass-split" aria-hidden="true" /> Join waitlist
                              </>
                            ) : (
                              <>
                                <i className="bi bi-bookmark-check" aria-hidden="true" /> Reserve seat
                              </>
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </article>
              </Reveal>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
