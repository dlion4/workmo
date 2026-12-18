"use client";

/* H-1 S7b — CTA band: "Start your journey" → /auth/signup + contact modal +
   SIMULATED WhatsApp. Sits directly above the footer. */

import Link from "@/components/ui/wm-link";
import { Reveal } from "@/components/ui/reveal";
import { useToast } from "@/components/providers";
import { useWhatsappSupport } from "@/services/hooks";

interface CtaBandProps {
  onContact: () => void;
}

export function CtaBand({ onContact }: CtaBandProps) {
  const toast = useToast();
  const wa = useWhatsappSupport();

  return (
    <section className="wm-cta" aria-labelledby="cta-heading">
      <div className="container">
        <Reveal className="wm-cta__inner text-center">
          <span className="wm-label" style={{ color: "var(--text-on-navy-muted)" }}>Free to start · 2 minutes</span>
          <h2 id="cta-heading" className="mt-2 mb-2" style={{ fontSize: "var(--fs-h1)", color: "var(--text-on-navy)" }}>
            Start your journey today
          </h2>
          <p className="mx-auto mb-4" style={{ maxWidth: 560, color: "var(--text-on-navy-muted)" }}>
            Create your WORKMO account, save a job, pick a contract — we finance the upfront costs and place you
            with a verified employer. You repay only once you're earning.
          </p>
          <div className="d-flex flex-wrap justify-content-center gap-2">
            <Link href="/auth/signup" className="wm-btn wm-btn--accent wm-btn--lg">
              Get started free <i className="bi bi-arrow-right" aria-hidden="true" />
            </Link>
            <button type="button" className="wm-btn wm-btn--lg wm-cta__ghost" onClick={onContact}>
              <i className="bi bi-chat-dots" aria-hidden="true" /> Contact us
            </button>
            <button
              type="button"
              className="wm-btn wm-btn--lg wm-cta__ghost"
              disabled={wa.isPending}
              onClick={() =>
                wa.mutate(undefined, {
                  onSuccess: (r) => toast.push({ variant: "sim", title: `WhatsApp — SIMULATED (${r.ref})`, body: r.note }),
                })
              }
            >
              <i className="bi bi-whatsapp" aria-hidden="true" /> WhatsApp us
            </button>
          </div>
          <div className="mt-3" style={{ fontSize: "var(--fs-sm)", color: "var(--text-on-navy-muted)" }}>
            <i className="bi bi-shield-lock me-1" aria-hidden="true" />
            KYC-protected · DPA 2019 compliant · SOS line 0700 112 911 (24/7)
          </div>
        </Reveal>
      </div>
    </section>
  );
}
