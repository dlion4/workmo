"use client";

/* SiteFooter — navy band: brand · nav columns · SOS line · legal (H-1 S7).
   SOS + WhatsApp buttons fire SIMULATED adapter results with a toast. */

import Link from "@/components/ui/wm-link";
import type { NavLink } from "@/types";
import { useToast } from "@/components/providers";
import { useSosLine, useWhatsappSupport } from "@/services/hooks";

interface SiteFooterProps {
  footerNav: { heading: string; links: NavLink[] }[];
  sos: { phone: string; display: string; hours: string };
  office: { name: string; address: string; phone: string; email: string };
}

export function SiteFooter({ footerNav, sos, office }: SiteFooterProps) {
  const toast = useToast();
  const sosMutation = useSosLine();
  const waMutation = useWhatsappSupport();

  return (
    <footer className="wm-footer">
      <div className="container">
        <div className="row g-4 py-5">
          <div className="col-12 col-lg-4">
            <div className="d-flex align-items-center gap-2 mb-3">
              <span className="wm-nav__logo" aria-hidden="true">
                <i className="bi bi-briefcase-fill" />
              </span>
              <span className="wm-nav__word text-white">WORKMO</span>
            </div>
            <p className="wm-footer__blurb">
              Work now. Pay later. Go further. Kenya's Work-Now-Pay-Later platform for jobs abroad and locally —
              with financing contracts that cover your upfront costs.
            </p>
            <div className="d-flex flex-wrap gap-2 mb-3">
              <button
                type="button"
                className="wm-btn wm-btn--sos wm-btn--sm"
                onClick={() =>
                  sosMutation.mutate(undefined, {
                    onSuccess: (r) =>
                      toast.push({ variant: "sos", title: `SOS line — SIMULATED (${r.ref})`, body: r.note }),
                  })
                }
                disabled={sosMutation.isPending}
              >
                <i className="bi bi-telephone-inbound-fill" aria-hidden="true" />
                {sosMutation.isPending ? "Opening…" : `SOS ${sos.display} · 24/7`}
              </button>
              <button
                type="button"
                className="wm-btn wm-btn--sm wm-footer__wa"
                onClick={() =>
                  waMutation.mutate(undefined, {
                    onSuccess: (r) =>
                      toast.push({ variant: "sim", title: `WhatsApp support — SIMULATED (${r.ref})`, body: r.note }),
                  })
                }
                disabled={waMutation.isPending}
              >
                <i className="bi bi-whatsapp" aria-hidden="true" /> WhatsApp support
              </button>
            </div>
            <div className="d-flex flex-wrap gap-2">
              <span className="wm-chip wm-footer__trust"><i className="bi bi-phone-fill" aria-hidden="true" /> M-Pesa</span>
              <span className="wm-chip wm-footer__trust"><i className="bi bi-bank" aria-hidden="true" /> Virtual account</span>
              <span className="wm-chip wm-footer__trust"><i className="bi bi-whatsapp" aria-hidden="true" /> WhatsApp</span>
            </div>
          </div>

          {footerNav.map((col) => (
            <div className="col-6 col-md-4 col-lg-2" key={col.heading}>
              <h3 className="wm-footer__heading">{col.heading}</h3>
              <ul className="wm-footer__links">
                {col.links.map((l) => (
                  <li key={l.href + l.label}>
                    <Link href={l.href}>{l.label}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          <div className="col-12 col-md-4 col-lg-2">
            <h3 className="wm-footer__heading">Head office</h3>
            <ul className="wm-footer__links">
              <li>{office.name}</li>
              <li>{office.address}</li>
              <li>
                <a href={`tel:${office.phone.replace(/\s/g, "")}`}>{office.phone}</a>
              </li>
              <li>
                <a href={`mailto:${office.email}`}>{office.email}</a>
              </li>
              <li className="wm-footer__muted">All times EAT (Africa/Nairobi)</li>
            </ul>
          </div>
        </div>

        <div className="wm-footer__legal">
          <span>© 2026 WORKMO Ltd · Nairobi, Kenya</span>
          <span className="d-flex gap-3">
            <Link href="/terms">Terms</Link>
            <Link href="/policies">Policies</Link>
            <Link href="/sos">SOS & safety</Link>
          </span>
        </div>
      </div>
    </footer>
  );
}
