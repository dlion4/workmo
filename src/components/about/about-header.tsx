"use client";

/* H-2 S1 — HEADER: "We exist so upfront cost never blocks a job." */

import { enterDelay } from "@/components/ui/enter";
import { Reveal } from "@/components/ui/reveal";
import { CountUp } from "@/components/ui/count-up";


export function AboutHeader() {

  return (
    <header className="wm-about-head">
      <div className="container">
        <div className="wm-enter mb-3" style={enterDelay(0)}>
          <span className="wm-chip wm-chip--info">
            <i className="bi bi-info-circle-fill" aria-hidden="true" /> About WORKMO
          </span>
        </div>
        <h1 className="wm-enter wm-about-head__title" style={enterDelay(1)}>
          We exist so <span className="text-primary">upfront cost</span> never blocks a job.
        </h1>
        <p className="wm-enter wm-about-head__sub" style={enterDelay(2)}>
          For years the job was never the problem — the visa fee, the ticket, the medical test and the "agent's
          advance" were. WORKMO is Kenya's Work-Now-Pay-Later platform: we pay those costs up front, place you with a
          verified employer, and you repay only once your salary starts.
        </p>
        <div className="wm-enter d-flex flex-wrap gap-2 mt-4" style={enterDelay(3)}>
          <span className="wm-chip wm-chip--dot wm-chip--ok"><i className="bi bi-building" aria-hidden="true" /> Since 2021 · Nairobi</span>
          <span className="wm-chip wm-chip--dot wm-chip--region-gulf"><i className="bi bi-plane" aria-hidden="true" /> <CountUp value={10000} suffix="+" /> placed</span>
          <span className="wm-chip wm-chip--dot wm-chip--contract-total-cover"><i className="bi bi-globe2" aria-hidden="true" /> <CountUp value={38} /> countries</span>
        </div>
      </div>
      <Reveal index={4} className="container mt-4">
        <div className="wm-about-head__rule" aria-hidden="true" />
      </Reveal>
    </header>
  );
}
