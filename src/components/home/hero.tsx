"use client";

/* H-1 S1 — HERO: display headline, dual CTA, trust strip, one subtle gold glow. */

import Link from "@/components/ui/wm-link";
import { enterDelay } from "@/components/ui/enter";
import { useToast } from "@/components/providers";
import { useSosLine, useWhatsappSupport } from "@/services/hooks";
import { kes } from "@/data/format";


export function Hero() {
  const toast = useToast();
  const sosMutation = useSosLine();
  const waMutation = useWhatsappSupport();


  return (
    <header className="wm-hero">
      <div className="wm-hero__glow" aria-hidden="true" />
      <div className="container">
        <div className="row align-items-center g-4 g-lg-5">
          <div className="col-12 col-lg-7">
            <div className="wm-enter" style={enterDelay(0)}>
              <span className="wm-chip wm-chip--info mb-3">
                <i className="bi bi-lightning-charge-fill" aria-hidden="true" /> Work-Now-Pay-Later · Kenya → 38 countries
              </span>
            </div>
            <h1 className="wm-enter wm-hero__title" style={enterDelay(1)}>
              Work now. <span className="wm-hero__gold">Pay later.</span> Go further.
            </h1>
            <p className="wm-enter wm-hero__sub" style={enterDelay(2)}>
              WORKMO covers your upfront job costs — visa, passport, medical, air ticket, training — so you can take
              the job today (abroad or locally) and repay affordably once you're earning.
            </p>
            <div className="wm-enter d-flex flex-wrap gap-2 mb-4" style={enterDelay(3)}>
              <Link href="/jobs" className="wm-btn wm-btn--primary wm-btn--lg">
                Find a job <i className="bi bi-arrow-right" aria-hidden="true" />
              </Link>
              <Link href="/contracts" className="wm-btn wm-btn--outline wm-btn--lg">
                <i className="bi bi-ui-checks-grid" aria-hidden="true" /> How contracts work
              </Link>
            </div>
            <div className="wm-enter wm-hero__trust d-flex flex-wrap align-items-center" style={enterDelay(4)}>
              <span className="wm-label me-2">Trusted rails</span>
              <span className="wm-chip"><i className="bi bi-phone-fill text-success" aria-hidden="true" /> M-Pesa</span>
              <span className="wm-chip"><i className="bi bi-bank" aria-hidden="true" /> Virtual account</span>
              <button
                type="button"
                className="wm-chip wm-hero__trustbtn"
                onClick={() =>
                  waMutation.mutate(undefined, {
                    onSuccess: (r) => toast.push({ variant: "sim", title: `WhatsApp support — SIMULATED (${r.ref})`, body: r.note }),
                  })
                }
                disabled={waMutation.isPending}
              >
                <i className="bi bi-whatsapp text-success" aria-hidden="true" /> WhatsApp support
              </button>
              <button
                type="button"
                className="wm-chip wm-chip--sos wm-hero__trustbtn"
                onClick={() =>
                  sosMutation.mutate(undefined, {
                    onSuccess: (r) => toast.push({ variant: "sos", title: `SOS line — SIMULATED (${r.ref})`, body: r.note }),
                  })
                }
                disabled={sosMutation.isPending}
              >
                <i className="bi bi-telephone-inbound-fill" aria-hidden="true" /> SOS 24/7
              </button>
            </div>
          </div>

          {/* Hero visual — a live placement card (mock, icons only, no images) */}
          <div className="col-12 col-lg-5">
            <div className="wm-enter wm-hero__visual" style={enterDelay(3)}>
              <div className="wm-card wm-hero__card">
                <div className="d-flex align-items-center gap-3 mb-3">
                  <span className="wm-avatar wm-avatar--primary" aria-hidden="true">BO</span>
                  <div className="flex-grow-1">
                    <div className="fw-bold">Placement confirmed</div>
                    <div className="text-secondary" style={{ fontSize: "var(--fs-sm)" }}>
                      Brian O. · Bungoma → Security Guard, Riyadh
                    </div>
                  </div>
                  <span className="wm-chip wm-chip--ok"><i className="bi bi-check-circle-fill" aria-hidden="true" /> Placed</span>
                </div>
                <div className="d-flex flex-wrap gap-2 mb-3">
                  <span className="wm-chip wm-chip--dot wm-chip--region-gulf">Gulf · Saudi Arabia</span>
                  <span className="wm-chip wm-chip--sector-security">Security</span>
                  <span className="wm-chip wm-chip--dot wm-chip--contract-total-cover">Total Cover</span>
                </div>
                <div className="d-flex justify-content-between align-items-end mb-2">
                  <div>
                    <div className="wm-label">WORKMO financed</div>
                    <div className="wm-money fw-bold" style={{ fontSize: "var(--fs-h3)" }}>{kes(246000)}</div>
                  </div>
                  <div className="text-end">
                    <div className="wm-label">Salary</div>
                    <div className="wm-money fw-semibold">SAR 2,800/mo</div>
                  </div>
                </div>
                <div className="wm-hero__ring-row">
                  <svg className="wm-ring" width="52" height="52" viewBox="0 0 52 52" role="img" aria-label="Repayment 62 percent">
                    <circle cx="26" cy="26" r="22" fill="none" stroke="var(--surface-3)" strokeWidth="6" />
                    <circle
                      cx="26" cy="26" r="22" fill="none" stroke="var(--brand-primary)" strokeWidth="6"
                      strokeDasharray={`${0.62 * 2 * Math.PI * 22} ${2 * Math.PI * 22}`}
                      strokeLinecap="round" transform="rotate(-90 26 26)"
                    />
                    <text x="26" y="30" textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--text-primary)">62%</text>
                  </svg>
                  <div>
                    <div className="fw-semibold" style={{ fontSize: "var(--fs-sm)" }}>Repaying on track</div>
                    <div className="text-secondary wm-num" style={{ fontSize: "var(--fs-sm)" }}>
                      {kes(8500)}/mo · next 05 Dec 2026 EAT
                    </div>
                  </div>
                </div>
              </div>
              <div className="wm-card wm-hero__float wm-flash-received">
                <i className="bi bi-arrow-down-circle-fill me-2" style={{ color: "var(--brand-accent)" }} aria-hidden="true" />
                <span className="wm-num fw-semibold">+{kes(8500)}</span>
                <span className="text-secondary ms-1" style={{ fontSize: "var(--fs-sm)" }}>M-Pesa repayment received</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
