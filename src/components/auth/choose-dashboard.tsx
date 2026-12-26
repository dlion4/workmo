"use client";

/* A-4 Choose Dashboard — cards are filtered by role (hidden, not disabled, for
   roles without access). Default = Jobs & Services. Enter saves the default
   lens and quick-tour choice, then routes to that dashboard. */

import { useEffect, useState } from "react";
import { useRouter } from "@/compat/navigation";
import Link from "@/components/ui/wm-link";
import { useToast } from "@/components/providers";
import { readContext, readDraft, readSession, writeContext } from "@/lib/storage";
import { dashboardsFor, type DashboardId } from "@/data/onboarding";
import type { Role } from "@/data/members";
import { completeness } from "@/components/auth/onboard-schema";

export function ChooseDashboard() {
  const router = useRouter();
  const toast = useToast();
  const [ready, setReady] = useState(false);
  const [role, setRole] = useState<Role>("worker");
  const [name, setName] = useState("");
  const [pct, setPct] = useState(0);
  const [choice, setChoice] = useState<DashboardId>("jobs");
  const [tour, setTour] = useState(false);

  // session + saved default are client-only; no session → worker (the default role)
  useEffect(() => {
    const s = readSession();
    const ctx = readContext();
    const d = readDraft();
    if (s) {
      setRole(s.role);
      setName(s.name.split(" ")[0]);
    }
    if (ctx) {
      setChoice(ctx.defaultDashboard);
      setTour(ctx.quickTour);
    }
    setPct(d ? completeness(d.values) : 0);
    setReady(true);
  }, []);

  if (!ready) {
    return <div className="wm-skeleton" style={{ height: 420 }} aria-busy="true" aria-label="Loading your dashboards" />;
  }

  const eligible = dashboardsFor(role);
  const active = eligible.find((d) => d.id === choice) ?? eligible[0];

  const enter = () => {
    writeContext({ defaultDashboard: active.id, quickTour: tour });
    toast.push({
      variant: "ok",
      title: `Entering ${active.title}`,
      body: tour ? "Your 60-second tour starts when you arrive." : "Switch dashboards any time from the top bar.",
    });
    router.push(active.route);
  };

  return (
    <div className="wm-cd">
      {name ? <p className="text-secondary mb-3">Welcome, <span className="fw-semibold text-body">{name}</span>.</p> : null}

      {/* S2 dashboard cards */}
      <div className="row row-cols-1 row-cols-md-2 g-3" role="radiogroup" aria-label="Dashboards you can enter">
        {eligible.map((d, i) => {
          const on = d.id === active.id;
          return (
            <div className="col" key={d.id}>
              <button
                type="button"
                role="radio"
                aria-checked={on}
                className={`wm-card wm-dash wm-hover-lift${on ? " is-on" : ""}`}
                style={{ animationDelay: `${i * 60}ms` }}
                onClick={() => setChoice(d.id)}
              >
                <div className="d-flex align-items-start justify-content-between gap-2 mb-2">
                  <span className="wm-dash__icon" aria-hidden="true"><i className={`bi ${d.icon}`} /></span>
                  <div className="d-flex gap-1 flex-wrap justify-content-end">
                    {d.id === "jobs" ? <span className="wm-chip wm-chip--ok">Default</span> : null}
                    <span className="wm-chip">{d.eligibility}</span>
                  </div>
                </div>
                <span className="d-block h5 mb-1">{d.title}</span>
                <span className="d-block text-secondary mb-3" style={{ fontSize: "var(--fs-sm)" }}>{d.blurb}</span>
                <span className="d-block wm-label mb-1">What you can do here</span>
                <ul className="wm-checklist">
                  {d.bullets.map((b) => (
                    <li key={b}><i className="bi bi-check2" aria-hidden="true" />{b}</li>
                  ))}
                </ul>
                <span className="wm-dash__pick mt-3">
                  {on ? <><i className="bi bi-check-circle-fill" aria-hidden="true" /> Selected</> : <>Select</>}
                </span>
              </button>
            </div>
          );
        })}
      </div>

      {/* S3 switch note */}
      <p className="text-secondary mt-3 mb-0" style={{ fontSize: "var(--fs-sm)" }}>
        <i className="bi bi-arrow-left-right me-1" aria-hidden="true" />
        Use the dashboard switcher in the top bar any time — your choice here only sets where you start.
      </p>

      {/* S4 complete-profile reminder */}
      {pct < 100 ? (
        <div className="wm-cd-reminder mt-4">
          <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
            <div className="min-w-0">
              <span className="wm-label">Profile {pct}% complete</span>
              <div className="progress mt-2" role="progressbar" aria-label="Profile completeness" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} style={{ height: 8, width: 240, maxWidth: "100%" }}>
                <div className="progress-bar" style={{ width: `${pct}%`, background: "var(--brand-secondary)" }} />
              </div>
              <div className="text-secondary mt-1" style={{ fontSize: "var(--fs-sm)" }}>Finish onboarding so employers and financing see a complete file.</div>
            </div>
            <Link href="/auth/onboard" className="wm-btn wm-btn--outline wm-btn--sm">
              <i className="bi bi-list-check" aria-hidden="true" /> Finish onboarding
            </Link>
          </div>
        </div>
      ) : null}

      {/* S5 quick tour + S6 enter */}
      <div className="wm-cd-foot mt-4">
        <label className="wm-toggle">
          <input type="checkbox" className="form-check-input" checked={tour} onChange={(e) => setTour(e.target.checked)} />
          <span>
            <span className="fw-semibold">Take a 60-second tour on first entry</span>
            <span className="d-block text-secondary" style={{ fontSize: "var(--fs-label)" }}>Shows the top bar, SOS button and your first three steps.</span>
          </span>
        </label>
        <button type="button" className="wm-btn wm-btn--primary wm-btn--lg" onClick={enter}>
          Enter {active.title} <i className="bi bi-arrow-right" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
