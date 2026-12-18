"use client";

/* H-6 S5 — REPAYMENT MODELS PREVIEW: fixed 1y / 2y · pay-as-you-go · lump sum,
   with a live estimate. CTA → signup, then /finance. */

import { useMemo, useState } from "react";
import Link from "@/components/ui/wm-link";
import { Reveal } from "@/components/ui/reveal";
import { kes } from "@/data/format";
import { REPAYMENT_MODELS, instalment, type RepaymentModel } from "@/data/contracts-page";

const AMOUNTS = [60000, 123000, 246000, 400000];
const RATE = 12;

export function ContractsRepayment() {
  const [amount, setAmount] = useState(246000);
  const [salary, setSalary] = useState(96000);
  const [model, setModel] = useState<RepaymentModel["id"]>("fixed-1y");

  const est = useMemo(() => {
    if (model === "fixed-1y" || model === "fixed-2y") {
      const m = model === "fixed-1y" ? 12 : 24;
      const pay = instalment(amount, RATE, m);
      return { monthly: pay, months: m, total: pay * m, note: `${m} instalments at ${RATE}% reducing balance` };
    }
    if (model === "payg") {
      const pay = salary * 0.1;
      let bal = amount, months = 0;
      while (bal > 0 && months < 120) { bal = bal * (1 + RATE / 1200) - pay; months++; }
      return { monthly: pay, months, total: pay * months, note: `10% of a ${kes(salary)} salary` };
    }
    return { monthly: amount * 0.98, months: 1, total: amount * 0.98, note: "2% early-clear bonus applied" };
  }, [amount, salary, model]);

  return (
    <section id="repayment" className="wm-section wm-band" aria-labelledby="repay-heading">
      <div className="container">
        <Reveal className="mb-4">
          <span className="wm-label">Repayment models</span>
          <h2 id="repay-heading" className="mt-1 mb-1" style={{ fontSize: "var(--fs-h2)" }}>
            Four ways to pay it back — once you&apos;re earning
          </h2>
        </Reveal>

        <div className="row row-cols-1 row-cols-sm-2 row-cols-xl-4 g-3 mb-4">
          {REPAYMENT_MODELS.map((m, i) => (
            <div className="col" key={m.id}>
              <Reveal index={i} className="h-100">
                <button
                  type="button"
                  className={`wm-card wm-model wm-hover-lift text-start w-100 h-100${model === m.id ? " is-active" : ""}`}
                  aria-pressed={model === m.id}
                  onClick={() => setModel(m.id)}
                >
                  <span className="wm-model__icon" aria-hidden="true"><i className={`bi ${m.icon}`} /></span>
                  <span className="d-block h6 mt-2 mb-1">{m.label}</span>
                  <span className="d-block text-secondary mb-2" style={{ fontSize: "var(--fs-sm)" }}>{m.summary}</span>
                  <ul className="wm-ctcard__list mb-0">
                    {m.points.map((p) => (
                      <li key={p}><i className="bi bi-check2 me-2" aria-hidden="true" />{p}</li>
                    ))}
                  </ul>
                </button>
              </Reveal>
            </div>
          ))}
        </div>

        <Reveal>
          <div className="wm-card wm-calc">
            <div className="row g-3 align-items-end">
              <div className="col-12 col-md-4">
                <label htmlFor="ct-amount" className="form-label fw-semibold">Amount financed</label>
                <select id="ct-amount" className="form-select" value={amount} onChange={(e) => setAmount(Number(e.target.value))}>
                  {AMOUNTS.map((a) => <option key={a} value={a}>{kes(a)}</option>)}
                </select>
              </div>
              <div className="col-12 col-md-4">
                <label htmlFor="ct-salary" className="form-label fw-semibold">Monthly salary (for pay-as-you-go)</label>
                <select id="ct-salary" className="form-select" value={salary} onChange={(e) => setSalary(Number(e.target.value))}>
                  {[52000, 82000, 96000, 230000, 330000].map((s) => <option key={s} value={s}>{kes(s)}</option>)}
                </select>
              </div>
              <div className="col-12 col-md-4">
                <div className="wm-calc__out" aria-live="polite">
                  <div className="wm-label">{model === "lump" ? "Pay once" : "Per month"}</div>
                  <div className="wm-calc__big wm-num">{kes(est.monthly)}</div>
                  <div className="text-secondary wm-num" style={{ fontSize: "var(--fs-sm)" }}>
                    {est.months} month{est.months === 1 ? "" : "s"} · total {kes(est.total)} · {est.note}
                  </div>
                </div>
              </div>
            </div>
            <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mt-3 pt-3 wm-calc__foot">
              <span className="text-secondary" style={{ fontSize: "var(--fs-sm)" }}>Estimate only — your exact schedule is shown in the Finance dashboard before you sign.</span>
              <Link href="/auth/signup?next=/finance" className="wm-btn wm-btn--primary wm-btn--sm">
                Plan repayments in Finance <i className="bi bi-arrow-right" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
