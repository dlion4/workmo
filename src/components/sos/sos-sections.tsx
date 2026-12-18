"use client";

/* H-10 SOS & safety — S1 header, S2 scenarios, S5 protocols, S6 the 24/7 line.
   S3 dispatch drill and S4 fund live in sos-dispatch.tsx / sos-fund.tsx. */

import Link from "@/components/ui/wm-link";
import type { SafetyProtocol, SosScenario } from "@/types";
import { Reveal } from "@/components/ui/reveal";
import { CountUp } from "@/components/ui/count-up";
import { useToast } from "@/components/providers";
import { useSosLine, useWhatsappSupport } from "@/services/hooks";
import { useCopyToClipboard } from "@/components/ui/use-actions";
import { enterDelay } from "@/components/ui/enter";

/* ------------------------------- S1 header --------------------------------- */

export function SosHeader() {
  return (
    <header className="wm-sos-head">
      <div className="container">
        <div className="row g-4 align-items-end">
          <div className="col-12 col-lg-8">
            <div className="wm-enter mb-3" style={enterDelay(0)}>
              <span className="wm-chip wm-chip--sos">
                <span className="wm-pulse wm-sos-head__pulse" aria-hidden="true" />
                SOS · 24/7 · answered by a named agent
              </span>
            </div>
            <h1 className="wm-sos-head__title wm-enter" style={enterDelay(1)}>
              Your safety is <span className="wm-sos-head__accent">the whole point.</span>
            </h1>
            <p className="wm-sos-head__sub wm-enter" style={enterDelay(2)}>
              A job abroad is worth nothing if you cannot get home. WORKMO runs a 24/7 emergency line, a named agent for
              every worker, a contributory SOS fund and consular contacts in 10 countries — so that war, violence,
              detention, a lapsed visa or a medical emergency is handled by people, not by a queue.
            </p>
            <div className="d-flex flex-wrap gap-2 wm-enter" style={enterDelay(3)}>
              <a className="wm-btn wm-btn--sos wm-btn--lg wm-num" href="tel:+254700112911">
                <i className="bi bi-telephone-fill" aria-hidden="true" /> Call 0700 112 911
              </a>
              <a href="#when" className="wm-btn wm-btn--outline wm-btn--lg">
                <i className="bi bi-exclamation-octagon" aria-hidden="true" /> When to trigger SOS
              </a>
            </div>
          </div>
          <div className="col-12 col-lg-4">
            <div className="row row-cols-2 g-2 wm-enter" style={enterDelay(3)}>
              {[
                { v: 137, l: "SOS interventions to date", icon: "bi-clipboard2-pulse" },
                { v: 2, l: "Minutes to open an incident", icon: "bi-stopwatch" },
                { v: 10, l: "Consular contacts", icon: "bi-bank" },
                { v: 24, l: "Hours a day, every day", icon: "bi-clock-history" },
              ].map((f) => (
                <div className="col" key={f.l}>
                  <div className="wm-sos-fact">
                    <div className="wm-sos-fact__value wm-num">
                      <CountUp value={f.v} />
                    </div>
                    <div className="wm-sos-fact__label"><i className={`bi ${f.icon} me-1`} aria-hidden="true" />{f.l}</div>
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

/* ---------------------------- S2 when to trigger ---------------------------- */

const SEV: Record<SosScenario["severity"], { label: string; cls: string }> = {
  critical: { label: "Critical", cls: "wm-chip--sos" },
  urgent: { label: "Urgent", cls: "wm-chip--bad" },
  high: { label: "High", cls: "wm-chip--warn" },
};

export function SosScenarios({ scenarios }: { scenarios: SosScenario[] }) {
  return (
    <section id="when" className="wm-section" aria-labelledby="when-heading">
      <div className="container">
        <Reveal className="mb-4">
          <span className="wm-label">When to trigger SOS</span>
          <h2 id="when-heading" className="mt-1 mb-1" style={{ fontSize: "var(--fs-h2)" }}>Seven situations. Call for any of them.</h2>
          <p className="text-secondary mb-0" style={{ maxWidth: 700 }}>
            You do not need to be sure it is serious. If you are frightened, unsafe, detained, unpaid or ill — call. There is
            no charge and no limit on how often you can call.
          </p>
        </Reveal>
        <div className="row row-cols-1 row-cols-md-2 row-cols-xl-3 g-3">
          {scenarios.map((s, i) => {
            const sev = SEV[s.severity];
            return (
              <div className="col" key={s.id}>
                <Reveal index={i} className="h-100">
                  <article className="wm-card wm-scenario wm-hover-lift d-flex flex-column h-100">
                    <div className="d-flex align-items-start justify-content-between gap-2 mb-2">
                      <span className="wm-scenario__icon" aria-hidden="true"><i className={`bi ${s.icon}`} /></span>
                      <span className={`wm-chip ${sev.cls}`}>{sev.label}</span>
                    </div>
                    <h3 className="h6 mb-1">{s.title}</h3>
                    <p className="text-secondary mb-3" style={{ fontSize: "var(--fs-sm)" }}>{s.body}</p>
                    <div className="wm-scenario__first mt-auto">
                      <span className="wm-label">Do this first</span>
                      <p className="mb-0 mt-1">{s.firstAction}</p>
                    </div>
                  </article>
                </Reveal>
              </div>
            );
          })}
          <div className="col">
            <Reveal index={scenarios.length} className="h-100">
              <div className="wm-card wm-scenario wm-scenario--not h-100 d-flex flex-column justify-content-center">
                <span className="wm-label">Not sure whether it counts?</span>
                <p className="mb-3 mt-2">It counts. Call anyway — the agent decides with you, and the call is free from any network.</p>
                <a className="wm-btn wm-btn--sos wm-btn--sm wm-num" href="tel:+254700112911">
                  <i className="bi bi-telephone-fill" aria-hidden="true" /> Call 0700 112 911
                </a>
              </div>
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ----------------------------- S5 protocols --------------------------------- */

export function SosProtocols({ protocols }: { protocols: SafetyProtocol[] }) {
  return (
    <section id="protocols" className="wm-section" aria-labelledby="protocols-heading">
      <div className="container">
        <Reveal className="mb-4">
          <span className="wm-label">Safety protocols</span>
          <h2 id="protocols-heading" className="mt-1 mb-1" style={{ fontSize: "var(--fs-h2)" }}>What we do before anything goes wrong</h2>
          <p className="text-secondary mb-0" style={{ maxWidth: 700 }}>
            Six standing measures for every placed worker. They are part of pre-departure training and part of your contract.
          </p>
        </Reveal>
        <div className="row row-cols-1 row-cols-md-2 row-cols-lg-3 g-3">
          {protocols.map((p, i) => (
            <div className="col" key={p.id}>
              <Reveal index={i} className="h-100">
                <article className="wm-card wm-protocol wm-hover-lift d-flex flex-column h-100">
                  <span className="wm-protocol__icon" aria-hidden="true"><i className={`bi ${p.icon}`} /></span>
                  <h3 className="h6 mt-2 mb-1">{p.title}</h3>
                  <p className="text-secondary mb-3" style={{ fontSize: "var(--fs-sm)" }}>{p.body}</p>
                  <dl className="wm-protocol__meta mb-0 mt-auto">
                    <div><dt>Cadence</dt><dd>{p.cadence}</dd></div>
                    <div><dt>How</dt><dd>{p.how}</dd></div>
                  </dl>
                </article>
              </Reveal>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------- S6 the line + WhatsApp --------------------------- */

interface SosLineProps {
  contacts: {
    line: { display: string; intl: string; label: string };
    whatsapp: { display: string; label: string };
    sms: { shortcode: string; keyword: string; label: string };
    desk: { label: string; where: string; hours: string };
  };
  missions: { country: string; city: string; mission: string; ref: string }[];
}

export function SosLine({ contacts, missions }: SosLineProps) {
  const toast = useToast();
  const sos = useSosLine();
  const wa = useWhatsappSupport();
  const copy = useCopyToClipboard();

  return (
    <section id="line" className="wm-section wm-band" aria-labelledby="line-heading">
      <div className="container">
        <Reveal className="mb-4">
          <span className="wm-label">The 24/7 line</span>
          <h2 id="line-heading" className="mt-1 mb-1" style={{ fontSize: "var(--fs-h2)" }}>Four ways to reach a human</h2>
          <p className="text-secondary mb-0" style={{ maxWidth: 700 }}>
            Once you are signed in, the SOS button sits in your dashboard top bar on every page. Until then, these numbers work.
          </p>
        </Reveal>

        <div className="row g-3 mb-4">
          {[
            { id: "l-call", icon: "bi-telephone-inbound-fill", name: "Call", value: contacts.line.display, detail: contacts.line.label, cls: "wm-line--sos", href: "tel:+254700112911", cta: "Call now", copyVal: contacts.line.intl },
            { id: "l-wa", icon: "bi-whatsapp", name: "WhatsApp", value: contacts.whatsapp.display, detail: contacts.whatsapp.label, cls: "", cta: "Open WhatsApp (SIMULATED)", copyVal: contacts.whatsapp.display },
            { id: "l-sms", icon: "bi-chat-square-text", name: "SMS", value: `Text ${contacts.sms.keyword} to ${contacts.sms.shortcode}`, detail: contacts.sms.label, cls: "", cta: "Send SMS (SIMULATED)", copyVal: `SOS to ${contacts.sms.shortcode}` },
            { id: "l-desk", icon: "bi-building", name: "SOS command desk", value: contacts.desk.where, detail: `${contacts.desk.label} · ${contacts.desk.hours}`, cls: "", cta: "Get directions (SIMULATED)", copyVal: contacts.desk.where },
          ].map((c, i) => (
            <div className="col-12 col-md-6 col-xl-3" key={c.id}>
              <Reveal index={i} className="h-100">
                <article className={`wm-card wm-line wm-hover-lift h-100 d-flex flex-column ${c.cls}`}>
                  <div className="d-flex align-items-start gap-3 mb-2">
                    <span className="wm-line__icon" aria-hidden="true"><i className={`bi ${c.icon}`} /></span>
                    <div className="min-w-0">
                      <h3 className="h6 mb-0">{c.name}</h3>
                      <div className="wm-line__value wm-num">{c.value}</div>
                    </div>
                  </div>
                  <p className="text-secondary mb-3" style={{ fontSize: "var(--fs-sm)" }}>{c.detail}</p>
                  <div className="d-flex flex-wrap gap-2 mt-auto">
                    {c.href ? (
                      <a className="wm-btn wm-btn--sos wm-btn--sm wm-num" href={c.href}><i className="bi bi-telephone-fill" aria-hidden="true" /> {c.cta}</a>
                    ) : (
                      <button
                        type="button"
                        className="wm-btn wm-btn--outline wm-btn--sm"
                        onClick={() => {
                          if (c.id === "l-wa") wa.mutate(undefined, { onSuccess: (r) => toast.push({ variant: "sim", title: `WhatsApp — SIMULATED (${r.ref})`, body: r.note }) });
                          else if (c.id === "l-sms") toast.push({ variant: "sim", title: "SMS — SIMULATED", body: "Phase 2 sends via Africa's Talking. In Phase 1, text SOS to 22445 from your own phone." });
                          else toast.push({ variant: "sim", title: "Directions — SIMULATED", body: "Phase 2 opens directions to the Nairobi HQ SOS desk. Nothing was opened." });
                        }}
                      >
                        {c.cta}
                      </button>
                    )}
                    <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => void copy(c.copyVal, c.name)}>
                      <i className="bi bi-clipboard" aria-hidden="true" /> Copy
                    </button>
                  </div>
                </article>
              </Reveal>
            </div>
          ))}
        </div>

        {/* in-app SOS button mockup with wm-pulse */}
        <Reveal className="mb-4">
          <div className="wm-card wm-mock">
            <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
              <div>
                <span className="wm-label">Once you are signed in</span>
                <h3 className="h6 mt-1 mb-1">The SOS button is always on top</h3>
                <p className="text-secondary mb-0" style={{ fontSize: "var(--fs-sm)" }}>
                  Pinned in every dashboard top bar — Jobs, Finance, Recruiter and Admin — above every menu, so it is one tap away at 3am.
                </p>
              </div>
              <button
                type="button"
                className="wm-btn wm-btn--sos wm-sos-mock"
                onClick={() => sos.mutate(undefined, { onSuccess: (r) => toast.push({ variant: "sos", title: `SOS button — SIMULATED (${r.ref})`, body: r.note }) })}
                disabled={sos.isPending}
              >
                <span className="wm-pulse" aria-hidden="true" />
                {sos.isPending ? "Opening…" : "SOS"}
              </button>
            </div>
          </div>
        </Reveal>

        {/* consular missions */}
        <Reveal>
          <div className="d-flex flex-wrap align-items-end justify-content-between gap-2 mb-2">
            <div>
              <span className="wm-label">Consular contacts</span>
              <h3 className="h5 mb-0 mt-1">Kenyan missions we work with</h3>
            </div>
            <span className="wm-chip wm-num">{missions.length} missions</span>
          </div>
          <ul className="wm-missions">
            {missions.map((m) => (
              <li key={m.ref} className="wm-mission">
                <span className="wm-mission__flag" aria-hidden="true"><i className="bi bi-bank" /></span>
                <span className="flex-grow-1 min-w-0">
                  <span className="fw-semibold">{m.country}</span>
                  <span className="text-secondary"> · {m.city} · {m.mission}</span>
                </span>
                <span className="wm-chip wm-num flex-shrink-0">{m.ref}</span>
              </li>
            ))}
          </ul>
        </Reveal>
      </div>
    </section>
  );
}

/* ------------------------------- S7 CTA ------------------------------------- */

export function SosCta() {
  return (
    <section className="wm-cta wm-cta--sos" aria-labelledby="sos-cta-heading">
      <div className="container">
        <Reveal className="wm-cta__inner text-center">
          <span className="wm-label" style={{ color: "var(--text-on-navy-muted)" }}>From KES 300 a month</span>
          <h2 id="sos-cta-heading" className="mt-2 mb-2" style={{ fontSize: "var(--fs-h1)", color: "var(--text-on-navy)" }}>
            Set up your SOS fund
          </h2>
          <p className="mx-auto mb-4" style={{ maxWidth: 580, color: "var(--text-on-navy-muted)" }}>
            Enrol when you sign up and your cover is live from day one — before you fly. Manage contributions, claims and
            your emergency contact in the Finance dashboard.
          </p>
          <div className="d-flex flex-wrap justify-content-center gap-2">
            <Link href="/auth/signup?next=/finance/sos-fund" className="wm-btn wm-btn--accent wm-btn--lg">
              Set up your SOS fund <i className="bi bi-arrow-right" aria-hidden="true" />
            </Link>
            <Link href="/policies" className="wm-btn wm-btn--lg wm-cta__ghost">
              Read the SOS policy <i className="bi bi-arrow-right" aria-hidden="true" />
            </Link>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
