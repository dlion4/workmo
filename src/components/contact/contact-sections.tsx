"use client";

/* H-7 Contact (`/contact`) — S1 header, S3 channel cards, S4 offices, S5 intake,
   S6 FAQ, S7 emergency line. The S2 form is the shared ContactModal, rendered
   inline on this page (open by default, no trigger needed). */

import { useEffect, useState } from "react";
import Link from "@/components/ui/wm-link";
import type { Channel, IntakeCard, Office } from "@/types";
import { Reveal } from "@/components/ui/reveal";
import { ContactModal } from "@/components/home/modals";
import { OfficeMap, OfficeStatusChip, MapBadge, useClientNow } from "@/components/ui/office-map";
import { useToast } from "@/components/providers";
import { useSosLine, useWhatsappSupport } from "@/services/hooks";
import { useCopyToClipboard } from "@/components/ui/use-actions";
import { enterDelay } from "@/components/ui/enter";
import { SOS_LINE } from "@/data/landing";

/* ------------------------------ S1 header ---------------------------------- */

export function ContactHeader() {
  return (
    <header className="wm-co7-head">
      <div className="container">
        <div className="row g-4 align-items-end">
          <div className="col-12 col-lg-7">
            <div className="wm-enter mb-3" style={enterDelay(0)}>
              <span className="wm-chip wm-chip--info">
                <i className="bi bi-chat-dots-fill" aria-hidden="true" /> We reply within one business day
              </span>
            </div>
            <h1 className="wm-co7-head__title wm-enter" style={enterDelay(1)}>
              Reach WORKMO.
            </h1>
            <p className="wm-co7-head__sub wm-enter" style={enterDelay(2)}>
              Five offices, WhatsApp in Swahili and English, a 24/7 emergency line — and a real person on every channel.
              Tell us what you need and we&apos;ll route it to the right desk.
            </p>
          </div>
          <div className="col-12 col-lg-5">
            <div className="row row-cols-2 g-2 wm-enter" style={enterDelay(3)}>
              {[
                { icon: "bi-telephone-inbound", v: "24/7", l: "SOS line answered" },
                { icon: "bi-stopwatch", v: "< 2h", l: "WhatsApp replies, 07–22 EAT" },
                { icon: "bi-building", v: "5", l: "Offices in Kenya" },
                { icon: "bi-translate", v: "SW · EN · AR", l: "Support languages" },
              ].map((f) => (
                <div className="col" key={f.l}>
                  <div className="wm-co7-fact">
                    <div className="wm-co7-fact__value wm-num">{f.v}</div>
                    <div className="wm-co7-fact__label"><i className={`bi ${f.icon} me-1`} aria-hidden="true" />{f.l}</div>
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

/* --------------------------- S3 channel cards ------------------------------ */

export function ChannelCards({ channels }: { channels: Channel[] }) {
  const toast = useToast();
  const wa = useWhatsappSupport();
  const copy = useCopyToClipboard();

  const act = (c: Channel) => {
    if (c.action.kind === "whatsapp") {
      // SIMULATED in Phase 1: we do not open an external wa.me link from a test build
      wa.mutate(undefined, {
        onSuccess: (r) => toast.push({ variant: "sim", title: `WhatsApp — SIMULATED (${r.ref})`, body: `${r.note} Tap "Copy number" to message ${c.value} yourself.` }),
      });
    } else if (c.action.kind === "sms") {
      toast.push({ variant: "sim", title: "SMS — SIMULATED", body: `Phase 2 sends to ${c.value} via Africa's Talking. In Phase 1, text HELP to ${c.value} from your phone.` });
    }
    // tel / mailto / link: the <a> itself handles it
  };

  return (
    <section id="channels" className="wm-section" aria-labelledby="channels-heading">
      <div className="container">
        <Reveal className="mb-4">
          <span className="wm-label">Channels</span>
          <h2 id="channels-heading" className="mt-1 mb-1" style={{ fontSize: "var(--fs-h2)" }}>Pick the way that suits you</h2>
          <p className="text-secondary mb-0" style={{ maxWidth: 640 }}>Phone, WhatsApp, SMS, email or walk in — all times East Africa Time.</p>
        </Reveal>
        <div className="row row-cols-1 row-cols-md-2 row-cols-xl-3 g-3">
          {channels.map((c, i) => (
            <div className="col" key={c.id}>
              <Reveal index={i} className="h-100">
                <article className="wm-card wm-channel wm-hover-lift d-flex flex-column h-100">
                  <div className="d-flex align-items-start gap-3 mb-2">
                    <span className="wm-channel__icon" aria-hidden="true"><i className={`bi ${c.icon}`} /></span>
                    <div className="flex-grow-1 min-w-0">
                      <h3 className="h6 mb-0">{c.name}</h3>
                      <div className="wm-channel__value wm-num">{c.value}</div>
                    </div>
                  </div>
                  <p className="text-secondary mb-3" style={{ fontSize: "var(--fs-sm)" }}>{c.detail}</p>
                  <div className="d-flex flex-wrap gap-2 mt-auto">
                    <a className="wm-btn wm-btn--primary wm-btn--sm" href={c.action.href} onClick={() => act(c)} target={c.action.kind === "whatsapp" ? "_blank" : undefined} rel={c.action.kind === "whatsapp" ? "noopener noreferrer" : undefined}>
                      {c.action.label} <i className="bi bi-arrow-up-right" aria-hidden="true" />
                    </a>
                    <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => void copy(c.value, c.name)}>
                      <i className="bi bi-clipboard" aria-hidden="true" /> Copy
                    </button>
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

/* ------------------------------ S4 offices --------------------------------- */

export function ContactOffices({ offices }: { offices: Office[] }) {
  const now = useClientNow();
  const toast = useToast();
  const copy = useCopyToClipboard();
  const [activeId, setActiveId] = useState(offices[0]?.id ?? "");
  const active = offices.find((o) => o.id === activeId) ?? offices[0];

  return (
    <section id="offices" className="wm-section wm-band" aria-labelledby="offices-heading">
      <div className="container">
        <Reveal className="mb-4">
          <span className="wm-label">Offices</span>
          <h2 id="offices-heading" className="mt-1 mb-1" style={{ fontSize: "var(--fs-h2)" }}>Walk in — no appointment needed</h2>
        </Reveal>
        <div className="row g-4">
          <div className="col-12 col-lg-5">
            <Reveal className="wm-map-sticky h-100">
              <div className="wm-card d-flex flex-column h-100">
                <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
                  <span className="wm-label">Office map · Kenya</span>
                  <MapBadge />
                </div>
                <OfficeMap offices={offices} activeId={active?.id ?? ""} onSelect={setActiveId} />
                <p className="wm-map__caption mt-2 mb-3">Pins are stylised for legibility — the live map embed activates in Phase 2.</p>
                {active ? (
                  <div className="wm-map__detail mt-auto" aria-live="polite">
                    <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
                      <span className="fw-bold">{active.name}</span>
                      <OfficeStatusChip office={active} now={now} />
                    </div>
                    <div style={{ fontSize: "var(--fs-sm)" }}>{active.address}</div>
                    <div className="text-secondary mb-2" style={{ fontSize: "var(--fs-sm)" }}>{active.landmark}</div>
                    <div className="d-flex flex-wrap gap-2">
                      <a className="wm-btn wm-btn--primary wm-btn--sm wm-num" href={`tel:${active.phone.replace(/\s/g, "")}`}>
                        <i className="bi bi-telephone" aria-hidden="true" /> {active.phone}
                      </a>
                      <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => void copy(`${active.name} — ${active.address}, ${active.county}, Kenya`, "Address")}>
                        <i className="bi bi-clipboard" aria-hidden="true" /> Copy address
                      </button>
                    </div>
                  </div>
                ) : null}
              </div>
            </Reveal>
          </div>
          <div className="col-12 col-lg-7">
            <div className="row g-3">
              {offices.map((o, i) => (
                <div className={o.kind === "hq" ? "col-12" : "col-12 col-md-6"} key={o.id}>
                  <Reveal index={i} className="h-100">
                    <article className={`wm-card wm-co7-office wm-hover-lift h-100${o.id === active?.id ? " is-active" : ""}`}>
                      <div className="d-flex align-items-start justify-content-between gap-2 mb-2">
                        <div className="min-w-0">
                          <h3 className="h6 mb-0">{o.name}</h3>
                          <div className="text-secondary" style={{ fontSize: "var(--fs-sm)" }}>{o.county}</div>
                        </div>
                        {o.kind === "hq" ? <span className="wm-chip wm-chip--contract-total-cover">Headquarters</span> : <span className="wm-chip wm-chip--info">Recruitment hub</span>}
                      </div>
                      <div className="mb-2"><OfficeStatusChip office={o} now={now} /></div>
                      <div className="mb-1" style={{ fontSize: "var(--fs-sm)" }}><i className="bi bi-geo-alt me-1 text-primary" aria-hidden="true" />{o.address}</div>
                      <ul className="wm-co7-office__hours mb-2">
                        {o.hoursLabel.map((h) => <li key={h} className="wm-num"><i className="bi bi-clock me-1" aria-hidden="true" />{h}</li>)}
                      </ul>
                      <div className="d-flex flex-wrap gap-1 mb-2">
                        {o.services.map((s) => <span key={s} className="wm-chip">{s}</span>)}
                      </div>
                      <div className="text-secondary mb-3" style={{ fontSize: "var(--fs-sm)" }}>
                        <i className="bi bi-person-badge me-1" aria-hidden="true" />{o.lead} · {o.leadRole} · <a href={`mailto:${o.email}`}>{o.email}</a>
                      </div>
                      <div className="d-flex flex-wrap gap-2 mt-auto">
                        <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setActiveId(o.id)} aria-pressed={o.id === active?.id}>
                          <i className="bi bi-pin-map" aria-hidden="true" /> Show on map
                        </button>
                        <a className="wm-btn wm-btn--ghost wm-btn--sm wm-num" href={`tel:${o.phone.replace(/\s/g, "")}`}>
                          <i className="bi bi-telephone" aria-hidden="true" /> {o.phone}
                        </a>
                        <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => void copy(`${o.name} — ${o.address}, ${o.county}, Kenya`, "Address")}>
                          <i className="bi bi-clipboard" aria-hidden="true" /> Copy
                        </button>
                      </div>
                    </article>
                  </Reveal>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------------------------- S5 intake grid ------------------------------- */

export function IntakeGrid({ intake, onOpenForm }: { intake: IntakeCard[]; onOpenForm: (preset: { topic: string; message: string }) => void }) {
  return (
    <section id="intake" className="wm-section" aria-labelledby="intake-heading">
      <div className="container">
        <Reveal className="mb-4">
          <span className="wm-label">Where should we route you?</span>
          <h2 id="intake-heading" className="mt-1 mb-1" style={{ fontSize: "var(--fs-h2)" }}>Start with what you need</h2>
        </Reveal>
        <div className="row row-cols-1 row-cols-sm-2 row-cols-lg-3 g-3">
          {intake.map((c, i) => (
            <div className="col" key={c.id}>
              <Reveal index={i} className="h-100">
                <article className="wm-card wm-intake wm-hover-lift d-flex flex-column h-100">
                  <span className="wm-intake__icon" aria-hidden="true"><i className={`bi ${c.icon}`} /></span>
                  <h3 className="h6 mt-2 mb-1">{c.title}</h3>
                  <p className="text-secondary mb-3" style={{ fontSize: "var(--fs-sm)" }}>{c.body}</p>
                  <div className="mt-auto">
                    {c.href ? (
                      <Link href={c.href} className="wm-btn wm-btn--primary wm-btn--sm">{c.cta} <i className="bi bi-arrow-right" aria-hidden="true" /></Link>
                    ) : c.openForm ? (
                      <button type="button" className="wm-btn wm-btn--accent wm-btn--sm" onClick={() => onOpenForm(c.openForm!)}>
                        <i className="bi bi-chat-dots" aria-hidden="true" /> {c.cta}
                      </button>
                    ) : null}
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

/* -------------------------------- S6 FAQ ----------------------------------- */

export function ContactFaq({ faq }: { faq: { q: string; a: string }[] }) {
  return (
    <section id="faq" className="wm-section wm-band" aria-labelledby="faq-heading">
      <div className="container">
        <div className="row g-4">
          <div className="col-12 col-lg-4">
            <Reveal>
              <span className="wm-label">FAQ</span>
              <h2 id="faq-heading" className="mt-1 mb-2" style={{ fontSize: "var(--fs-h2)" }}>Before you write</h2>
              <p className="text-secondary mb-0">The five questions we answer most.</p>
            </Reveal>
          </div>
          <div className="col-12 col-lg-8">
            <Reveal>
              <div className="wm-accordion">
                {faq.map((f, i) => (
                  <details key={f.q} className="wm-acc" open={i === 0}>
                    <summary><span className="wm-acc__title">{f.q}</span><i className="bi bi-chevron-down wm-acc__chev" aria-hidden="true" /></summary>
                    <div className="wm-acc__body"><p className="mb-0 text-secondary">{f.a}</p></div>
                  </details>
                ))}
              </div>
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}

/* --------------------------- S7 emergency line ------------------------------ */

export function EmergencyLine() {
  const toast = useToast();
  const sos = useSosLine();
  return (
    <section id="sos-line" className="wm-section" aria-labelledby="sos-heading">
      <div className="container">
        <Reveal>
          <div className="wm-card wm-sos7">
            <div className="row g-4 align-items-center">
              <div className="col-12 col-lg-8">
                <span className="wm-chip wm-chip--sos"><i className="bi bi-telephone-inbound-fill" aria-hidden="true" /> Emergency line · 24/7 · {SOS_LINE.hours}</span>
                <h2 id="sos-heading" className="mt-2 mb-2" style={{ fontSize: "var(--fs-h2)" }}>
                  Abroad and in trouble? Call <span className="wm-num">{SOS_LINE.display}</span>
                </h2>
                <p className="text-secondary mb-0">
                  Answered by a named SOS agent — not a queue. We open an incident, contact your emergency contact and
                  the consulate, and coordinate repatriation from the SOS fund if needed.
                </p>
              </div>
              <div className="col-12 col-lg-4 d-flex flex-column gap-2">
                <a className="wm-btn wm-btn--sos wm-btn--lg wm-num" href={`tel:${SOS_LINE.phone.replace(/\s/g, "")}`}>
                  <i className="bi bi-telephone-fill" aria-hidden="true" /> Call {SOS_LINE.display}
                </a>
                <button
                  type="button"
                  className="wm-btn wm-btn--outline"
                  disabled={sos.isPending}
                  onClick={() => sos.mutate(undefined, { onSuccess: (r) => toast.push({ variant: "sos", title: `SOS line — SIMULATED (${r.ref})`, body: r.note }) })}
                >
                  {sos.isPending ? "Opening…" : <><i className="bi bi-stars" aria-hidden="true" /> Try the line (SIMULATED)</>}
                </button>
                <Link href="/sos" className="wm-btn wm-btn--ghost wm-btn--sm">How SOS works <i className="bi bi-arrow-right" aria-hidden="true" /></Link>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
