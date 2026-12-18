"use client";

/* H-10 S3 — HOW SOS WORKS: the dispatch lifecycle as a vertical timeline, plus a
   clearly-labelled DRILL that walks the six stages so a visitor can see what
   would happen. A drill is not a live incident — that is stated three ways
   (heading, button label, and the result panel), because confusing the two on a
   safety page would be dangerous. */

import { useEffect, useRef, useState } from "react";
import type { DispatchStage } from "@/types";
import { Reveal } from "@/components/ui/reveal";
import { useToast } from "@/components/providers";
import { useSosDrill } from "@/services/hooks";
import { SCENARIOS, CONSOLES } from "@/data/sos";
import { fmtDateTime } from "@/data/format";

const STAGE_MS = 700;

export function SosDispatch({ stages }: { stages: DispatchStage[] }) {
  const toast = useToast();
  const drill = useSosDrill();
  const [scenarioId, setScenarioId] = useState(SCENARIOS[0]?.id ?? "");
  const [country, setCountry] = useState(CONSOLES[0]?.country ?? "Saudi Arabia");
  const [reached, setReached] = useState(0);
  const [ref, setRef] = useState<string | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const reduced = useRef(false);

  useEffect(() => {
    reduced.current = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    return () => timers.current.forEach(clearTimeout);
  }, []);

  const scenario = SCENARIOS.find((s) => s.id === scenarioId);

  const run = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    setReached(0);
    setRef(null);
    if (!scenario) return;
    drill.mutate(
      { scenarioId: scenario.id, scenarioTitle: scenario.title, country },
      {
        onSuccess: (r) => {
          setRef(r.ref);
          toast.push({ variant: "sos", title: `SOS drill — SIMULATED (${r.ref})`, body: r.note });
          // walk the stages after the (300–800ms) service latency resolves
          const step = reduced.current ? 0 : STAGE_MS;
          stages.forEach((_, i) => {
            timers.current.push(setTimeout(() => setReached(i + 1), step * (i + 1)));
          });
        },
      },
    );
  };

  return (
    <section id="how" className="wm-section wm-band" aria-labelledby="how-heading">
      <div className="container">
        <Reveal className="mb-4">
          <span className="wm-label">How SOS works</span>
          <h2 id="how-heading" className="mt-1 mb-1" style={{ fontSize: "var(--fs-h2)" }}>From your call to being home</h2>
          <p className="text-secondary mb-0" style={{ maxWidth: 700 }}>
            Six stages, run in parallel where possible. Times are what we hold ourselves to on every incident.
          </p>
        </Reveal>

        <div className="row g-4">
          <div className="col-12 col-lg-7">
            <ol className="wm-dispatch">
              {stages.map((s, i) => {
                // reached = how many stages have been reached; the one now running is
                // reached-1. Earlier stages are done; when all are reached, none is live.
                const complete = reached >= stages.length;
                const liveIdx = complete ? -1 : reached - 1;
                const live = i === liveIdx;
                const done = complete || i < liveIdx;
                return (
                  <li key={s.id} className={`wm-dispatch__item${done ? " is-done" : ""}${live ? " is-live" : ""}`}>
                    <Reveal index={i} className="wm-dispatch__inner">
                      <span className="wm-dispatch__dot" aria-hidden="true">
                        <i className={`bi ${done || live ? s.icon : "bi-circle"}`} />
                      </span>
                      <div className="wm-card wm-dispatch__card h-100">
                        <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
                          <span className="wm-dispatch__num wm-num" aria-hidden="true">{s.num}</span>
                          <h3 className="h6 mb-0">{s.title}</h3>
                          {live ? <span className="wm-chip wm-chip--sos"><span className="wm-pulse" aria-hidden="true" /> running</span> : null}
                          {done ? <span className="wm-chip wm-chip--ok"><i className="bi bi-check2" aria-hidden="true" /> done</span> : null}
                        </div>
                        <p className="text-secondary mb-2" style={{ fontSize: "var(--fs-sm)" }}>{s.body}</p>
                        <div className="d-flex flex-wrap gap-1">
                          <span className="wm-chip"><i className="bi bi-person-badge" aria-hidden="true" /> {s.who}</span>
                          <span className="wm-chip wm-num"><i className="bi bi-stopwatch" aria-hidden="true" /> {s.within}</span>
                        </div>
                      </div>
                    </Reveal>
                  </li>
                );
              })}
            </ol>
          </div>

          <div className="col-12 col-lg-5">
            <Reveal index={1}>
              <div className="wm-card wm-drill d-flex flex-column">
                <span className="wm-chip wm-chip--simulated align-self-start mb-2">
                  <i className="bi bi-exclamation-triangle-fill" aria-hidden="true" /> Drill only · nothing is dispatched
                </span>
                <h3 className="h5 mb-1">See a response, start to finish</h3>
                <p className="text-secondary mb-3" style={{ fontSize: "var(--fs-sm)" }}>
                  Pick a scenario and a country to watch the six stages run. This is a demonstration of the workflow — it does
                  not call anyone, open a real incident, or alert a consulate.
                </p>

                <div className="mb-3">
                  <label htmlFor="drill-scenario" className="form-label fw-semibold">Scenario</label>
                  <select id="drill-scenario" className="form-select" value={scenarioId} onChange={(e) => setScenarioId(e.target.value)}>
                    {SCENARIOS.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
                  </select>
                </div>
                <div className="mb-3">
                  <label htmlFor="drill-country" className="form-label fw-semibold">Country</label>
                  <select id="drill-country" className="form-select" value={country} onChange={(e) => setCountry(e.target.value)}>
                    {CONSOLES.map((m) => <option key={m.ref} value={m.country}>{m.country} — {m.city}</option>)}
                  </select>
                </div>

                <button type="button" className="wm-btn wm-btn--sos w-100 mb-3" onClick={run} disabled={drill.isPending}>
                  {drill.isPending ? (
                    <><span className="spinner-border spinner-border-sm" aria-hidden="true" /> Opening drill…</>
                  ) : (
                    <><i className="bi bi-play-circle" aria-hidden="true" /> Run the drill (SIMULATED)</>
                  )}
                </button>

                <div className="wm-drill__status" role="status" aria-live="polite">
                  {ref ? (
                    <>
                      <div className="d-flex flex-wrap align-items-center gap-2 mb-2">
                        <span className="wm-chip wm-num">{ref}</span>
                        <span className="wm-chip wm-num">{fmtDateTime(new Date().toISOString())}</span>
                      </div>
                      <div className="wm-label mb-1">Stage {Math.min(reached, stages.length)} of {stages.length}</div>
                      <div className="wm-drill__bar" role="progressbar" aria-valuemin={0} aria-valuemax={stages.length} aria-valuenow={reached} aria-label="Drill progress">
                        <span style={{ width: `${(reached / stages.length) * 100}%` }} />
                      </div>
                      <p className="text-secondary mt-2 mb-0" style={{ fontSize: "var(--fs-sm)" }}>
                        {reached < stages.length
                          ? "Running the simulated response…"
                          : "Drill complete. In a real emergency, call 0700 112 911 — this button does not summon help."}
                      </p>
                    </>
                  ) : (
                    <p className="text-secondary mb-0" style={{ fontSize: "var(--fs-sm)" }}>
                      Nothing run yet. In a real emergency, call <span className="wm-num fw-semibold">0700 112 911</span> — this page cannot place a call for you.
                    </p>
                  )}
                </div>

                <div className="wm-drill__real mt-3 pt-3">
                  <span className="wm-label">Real emergencies</span>
                  <div className="d-flex flex-wrap gap-2 mt-2">
                    <a className="wm-btn wm-btn--sos wm-btn--sm wm-num" href="tel:+254700112911"><i className="bi bi-telephone-fill" aria-hidden="true" /> 0700 112 911</a>
                    <a className="wm-btn wm-btn--outline wm-btn--sm" href="/contact"><i className="bi bi-chat-dots" aria-hidden="true" /> Other channels</a>
                  </div>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}
