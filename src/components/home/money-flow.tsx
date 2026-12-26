"use client";

/* H-1 S6b — HOW THE MONEY MOVES: three rounded nodes joined by a dotted line —
   virtual account → wallet → salary repayment. Icon-led, minimal words. */

import Link from "@/components/ui/wm-link";
import { Reveal } from "@/components/ui/reveal";

const NODES = [
  { icon: "bi-bank2", title: "Funded upfront", body: "Visa, medical, ticket, training — paid by WORKMO" },
  { icon: "bi-wallet2", title: "Tracked in your wallet", body: "Every shilling visible in the app" },
  { icon: "bi-calendar2-check", title: "Repaid from salary", body: "Small fixed instalments once you earn" },
];

export function MoneyFlow() {
  return (
    <section className="wm-section wm-moneyflow" aria-labelledby="money-heading">
      <div className="container">
        <Reveal className="text-center mb-5">
          <span className="wm-label">How the money moves</span>
          <h2 id="money-heading" className="mt-1 mb-1" style={{ fontSize: "var(--fs-h2)" }}>
            Covered today. Repaid gently.
          </h2>
        </Reveal>
        <div className="row row-cols-1 row-cols-md-3 g-4 position-relative">
          <div className="wm-moneyflow__line" aria-hidden="true" />
          {NODES.map((n, i) => (
            <div className="col position-relative" key={n.title}>
              <Reveal index={i} className="h-100">
                <div className="wm-moneyflow__node wm-hover-lift">
                  <span className="wm-moneyflow__icon" aria-hidden="true">
                    <i className={`bi ${n.icon}`} />
                  </span>
                  <strong>{n.title}</strong>
                  <span className="text-secondary" style={{ fontSize: "var(--fs-sm)" }}>{n.body}</span>
                </div>
              </Reveal>
            </div>
          ))}
        </div>
        <Reveal className="text-center mt-4">
          <Link href="/contracts" className="wm-btn wm-btn--outline">
            See the repayment maths <i className="bi bi-arrow-right" aria-hidden="true" />
          </Link>
        </Reveal>
      </div>
    </section>
  );
}
