"use client";

/* H-4 S7 — CTA: "Get a service →" signup prefilled, plus a real text download of the
   service guide and a contact-modal trigger. Closes the page on the navy band. */

import Link from "@/components/ui/wm-link";
import { Reveal } from "@/components/ui/reveal";

interface ServicesCtaProps {
  onContact: () => void;
  onGuide: () => void;
}

export function ServicesCta({ onContact, onGuide }: ServicesCtaProps) {
  return (
    <section className="wm-cta" aria-labelledby="services-cta-heading">
      <div className="container">
        <Reveal className="wm-cta__inner text-center">
          <span className="wm-label" style={{ color: "var(--text-on-navy-muted)" }}>Ready when you are</span>
          <h2 id="services-cta-heading" className="mt-2 mb-2" style={{ fontSize: "var(--fs-h1)", color: "var(--text-on-navy)" }}>
            Get a service — we&apos;ll handle the rest
          </h2>
          <p className="mx-auto mb-4" style={{ maxWidth: 560, color: "var(--text-on-navy-muted)" }}>
            Sign up in two minutes, choose the service you need and the contract that covers it. Your first booking is
            confirmed in your timeline the same day.
          </p>
          <div className="d-flex flex-wrap justify-content-center gap-2">
            <Link href="/auth/signup?intent=service" className="wm-btn wm-btn--accent wm-btn--lg">
              Get a service <i className="bi bi-arrow-right" aria-hidden="true" />
            </Link>
            <button type="button" className="wm-btn wm-btn--lg wm-cta__ghost" onClick={onGuide}>
              <i className="bi bi-download" aria-hidden="true" /> Service guide (.txt)
            </button>
            <button type="button" className="wm-btn wm-btn--lg wm-cta__ghost" onClick={onContact}>
              <i className="bi bi-chat-dots" aria-hidden="true" /> Talk to the team
            </button>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
