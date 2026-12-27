"use client";

import Link from "@/compat/link";
import { useEffect, useState } from "react";
import { Overlay } from "@/job-dashboard/components/ui/overlay";
import { useToast } from "@/job-dashboard/components/ui/toast";
import { chipStyle, kes } from "@/job-dashboard/lib/format";
import {
  advanceChannels,
  advanceStatusMeta,
  computeAdvanceQuote,
  type AdvanceAuditItem,
  type AdvanceChannel,
  type AdvanceProduct,
  type AdvanceProductKey,
  type AdvanceRecord,
  type AdvanceStatus,
  type AutoDeductConfig,
  type EligibilityProfile,
  type GuardrailRule,
  type LimitBoostItem,
} from "@/job-dashboard/data/advances";

/* 7 — Eligibility Breakdown Tabbed Modal (Medium) */
export function EligibilityBreakdownModal({
  open,
  onClose,
  eligibility,
  fundedBalanceKes,
  availableLimitKes,
  onOpenBoost,
}: {
  open: boolean;
  onClose: () => void;
  eligibility: EligibilityProfile;
  fundedBalanceKes: number;
  availableLimitKes: number;
  onOpenBoost: () => void;
}) {
  const [tab, setTab] = useState<"factors" | "dti" | "ceiling">("factors");
  useEffect(() => { if (open) setTab("factors"); }, [open]);

  const dtiPct = Math.round(((eligibility.normalLoanRepayKes + Math.round(fundedBalanceKes / 2)) / eligibility.netSalaryKes) * 100);

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title={`Eligibility · ${eligibility.score}/100`}
      subtitle={`${eligibility.tier} · up to ${kes(availableLimitKes)} available now`}
      eyebrow="S1 · Credit score"
      size="md"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => { onClose(); onOpenBoost(); }}>
            <i className="bi bi-graph-up-arrow" aria-hidden="true" /> Boost limit
          </button>
          <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={onClose}>Done</button>
        </>
      }
    >
      <div className="d-flex gap-1 mb-3" role="tablist">
        {([["factors", "Factors"], ["dti", "DTI ratio"], ["ceiling", "Ceiling math"]] as const).map(([key, label]) => (
          <button key={key} type="button" role="tab" aria-selected={tab === key} className={`wm-btn wm-btn--sm ${tab === key ? "wm-btn--navy" : "wm-btn--ghost"}`} onClick={() => setTab(key)}>
            {label}
          </button>
        ))}
      </div>

      {tab === "factors" ? (
        <div className="d-flex flex-column gap-2">
          {eligibility.factors.map((f) => (
            <div key={f.key} className="wm-card p-3">
              <div className="d-flex align-items-center justify-content-between gap-2">
                <strong style={{ fontSize: "0.8125rem" }}>{f.label}</strong>
                <span className="wm-chip" style={chipStyle(f.tone)}>{f.score}/{f.maxScore}</span>
              </div>
              <div className="wm-num wm-muted" style={{ fontSize: "0.75rem" }}>{f.metric} · weight {f.weightLabel}</div>
              <div className="mt-2" style={{ height: 6, borderRadius: 99, background: "var(--surface-3)", overflow: "hidden" }}>
                <div style={{ height: "100%", width: `${Math.round((f.score / f.maxScore) * 100)}%`, background: `var(${f.tone})` }} />
              </div>
              <div className="wm-muted mt-1" style={{ fontSize: "0.6875rem" }}>{f.note}</div>
            </div>
          ))}
        </div>
      ) : null}

      {tab === "dti" ? (
        <div className="d-flex flex-column gap-3">
          <div className="wm-card p-3" style={{ background: "var(--surface-2)" }}>
            <div className="wm-label">Current debt-to-income</div>
            <div className="wm-num" style={{ fontSize: "1.6rem", fontWeight: 700, color: dtiPct <= eligibility.maxDtiPct ? "var(--brand-secondary)" : "var(--brand-danger)" }}>
              {dtiPct}%
            </div>
            <div className="wm-muted" style={{ fontSize: "0.75rem" }}>Policy cap: ≤ {eligibility.maxDtiPct}% of {kes(eligibility.netSalaryKes)} net salary</div>
          </div>
          <div className="d-flex justify-content-between" style={{ fontSize: "0.8125rem" }}>
            <span className="wm-muted">Normal financing repayment</span>
            <strong className="wm-num">{kes(eligibility.normalLoanRepayKes)}/mo</strong>
          </div>
          <div className="d-flex justify-content-between" style={{ fontSize: "0.8125rem" }}>
            <span className="wm-muted">Safe total monthly headroom</span>
            <strong className="wm-num">{kes(Math.round((eligibility.netSalaryKes * eligibility.maxDtiPct) / 100))}/mo</strong>
          </div>
        </div>
      ) : null}

      {tab === "ceiling" ? (
        <div className="d-flex flex-column gap-2" style={{ fontSize: "0.8125rem" }}>
          <div className="d-flex justify-content-between p-2 px-3 wm-card"><span>Gross eligibility ceiling</span><strong className="wm-num">{kes(eligibility.grossCeilingKes)}</strong></div>
          <div className="d-flex justify-content-between p-2 px-3 wm-card"><span>Less active funded balance</span><strong className="wm-num">−{kes(fundedBalanceKes)}</strong></div>
          <div className="d-flex justify-content-between p-2 px-3 wm-card" style={{ background: "var(--surface-2)" }}>
            <strong>Available to borrow today</strong>
            <strong className="wm-num" style={{ color: "var(--brand-purple)" }}>{kes(availableLimitKes)}</strong>
          </div>
        </div>
      ) : null}
    </Overlay>
  );
}

/* 8 — Live Quick Simulator Modal (Large) */
export function QuickSimulatorModal({
  open,
  onClose,
  products,
  defaultSalaryKes,
  defaultObligationKes,
  onApplyFromSim,
}: {
  open: boolean;
  onClose: () => void;
  products: AdvanceProduct[];
  defaultSalaryKes: number;
  defaultObligationKes: number;
  onApplyFromSim: (productKey: AdvanceProductKey, amountKes: number, termMonths: number) => void;
}) {
  const [salary, setSalary] = useState(defaultSalaryKes);
  const [obligation, setObligation] = useState(defaultObligationKes);
  const [wantKes, setWantKes] = useState(50000);

  useEffect(() => {
    if (open) {
      setSalary(defaultSalaryKes);
      setObligation(defaultObligationKes);
      setWantKes(50000);
    }
  }, [open, defaultSalaryKes, defaultObligationKes]);

  const disposable = Math.max(0, salary - obligation);

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Advance & quick-loan simulator"
      subtitle="Test any salary and existing repayment across all 4 products."
      eyebrow="Live calculator"
      size="lg"
      footer={<button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={onClose}>Done</button>}
    >
      <div className="row g-3 mb-3">
        <div className="col-12 col-md-4">
          <label className="wm-label" htmlFor="sim-sal">Net salary / mo</label>
          <input id="sim-sal" type="number" className="form-control mt-1 wm-num" step={5000} value={salary} onChange={(e) => setSalary(Math.max(10000, Number(e.target.value) || 0))} />
        </div>
        <div className="col-12 col-md-4">
          <label className="wm-label" htmlFor="sim-obl">Normal repay / mo</label>
          <input id="sim-obl" type="number" className="form-control mt-1 wm-num" step={2000} value={obligation} onChange={(e) => setObligation(Math.max(0, Number(e.target.value) || 0))} />
        </div>
        <div className="col-12 col-md-4">
          <label className="wm-label" htmlFor="sim-want">Quick borrow (KES)</label>
          <input id="sim-want" type="number" className="form-control mt-1 wm-num" step={5000} value={wantKes} onChange={(e) => setWantKes(Math.max(2000, Number(e.target.value) || 0))} />
        </div>
      </div>
      <div className="wm-card p-2 px-3 mb-3 d-flex flex-wrap gap-3" style={{ background: "var(--surface-2)", fontSize: "0.8125rem" }}>
        <span>After normal repayment: <strong className="wm-num">{kes(disposable)}/mo</strong></span>
        <span>Requested: <strong className="wm-num">{kes(wantKes)}</strong></span>
      </div>
      <div className="row g-2">
        {products.map((p) => {
          const term = p.termOptionsMonths[p.termOptionsMonths.length - 1];
          const clamped = Math.min(Math.max(wantKes, p.minKes), p.maxKes);
          const q = computeAdvanceQuote(p, clamped, term);
          const leftOver = disposable - q.instalmentKes;
          return (
            <div className="col-12 col-md-6" key={p.key}>
              <div className="wm-card p-3 h-100 d-flex flex-column">
                <div className="d-flex align-items-center gap-2">
                  <i className={`bi ${p.icon}`} style={{ color: `var(${p.tone})` }} aria-hidden="true" />
                  <strong style={{ fontSize: "0.875rem" }}>{p.name}</strong>
                  <span className="wm-chip wm-chip--neutral ms-auto">{term}mo</span>
                </div>
                <div className="wm-num mt-2" style={{ fontSize: "1.2rem", fontWeight: 700 }}>{kes(q.instalmentKes)}<span className="wm-muted" style={{ fontSize: "0.75rem" }}>/mo</span></div>
                <div className="wm-muted wm-num" style={{ fontSize: "0.75rem" }}>
                  Total {kes(q.totalRepayableKes)} (fee+int {kes(q.feeKes + q.interestKes)})
                </div>
                <div className="mt-1 wm-num" style={{ fontSize: "0.75rem", color: leftOver >= 0 ? "var(--brand-secondary)" : "var(--brand-danger)" }}>
                  Take-home left: {kes(leftOver)}
                </div>
                <button
                  type="button"
                  className="wm-btn wm-btn--outline wm-btn--sm mt-auto align-self-start"
                  style={{ marginTop: 10 }}
                  onClick={() => {
                    onClose();
                    onApplyFromSim(p.key, clamped, term);
                  }}
                >
                  Apply {kes(clamped)} →
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </Overlay>
  );
}

/* 9 — Product Compare Modal (Large) */
export function ProductCompareModal({
  open,
  onClose,
  products,
  onPick,
}: {
  open: boolean;
  onClose: () => void;
  products: AdvanceProduct[];
  onPick: (key: AdvanceProductKey) => void;
}) {
  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Compare advance products"
      subtitle="Side-by-side limits, rates, speed and repayment rules."
      eyebrow="S2 · Comparison"
      size="xl"
      footer={<button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={onClose}>Close</button>}
    >
      <div className="table-responsive">
        <table className="wm-table">
          <thead>
            <tr>
              <th scope="col">Feature</th>
              {products.map((p) => (
                <th scope="col" key={p.key}>{p.name}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr><td data-label="Feature">Range</td>{products.map((p) => <td key={p.key} data-label={p.name} className="wm-num">{kes(p.minKes)}–{kes(p.maxKes)}</td>)}</tr>
            <tr><td data-label="Feature">Term</td>{products.map((p) => <td key={p.key} data-label={p.name}>{p.termLabel}</td>)}</tr>
            <tr><td data-label="Feature">Monthly rate</td>{products.map((p) => <td key={p.key} data-label={p.name} className="wm-num">{p.monthlyRatePct}%</td>)}</tr>
            <tr><td data-label="Feature">Flat fee</td>{products.map((p) => <td key={p.key} data-label={p.name} className="wm-num">{p.flatFeePct}%</td>)}</tr>
            <tr><td data-label="Feature">Speed</td>{products.map((p) => <td key={p.key} data-label={p.name}>{p.speedLabel}</td>)}</tr>
            <tr><td data-label="Feature">Repay rule</td>{products.map((p) => <td key={p.key} data-label={p.name} style={{ fontSize: "0.75rem" }}>{p.repayRule}</td>)}</tr>
            <tr><td data-label="Feature">Security</td>{products.map((p) => <td key={p.key} data-label={p.name} style={{ fontSize: "0.75rem" }}>{p.collateral}</td>)}</tr>
            <tr>
              <td data-label="Action" />
              {products.map((p) => (
                <td key={p.key} data-label={p.name}>
                  <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => { onClose(); onPick(p.key); }}>
                    Apply →
                  </button>
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </Overlay>
  );
}

/* 10 — Fee Schedule Modal (Small) */
export function FeeScheduleModal({
  open,
  onClose,
  product,
}: {
  open: boolean;
  onClose: () => void;
  product: AdvanceProduct | null;
}) {
  if (!product) return null;
  const sample = computeAdvanceQuote(product, product.example.amountKes, product.example.termMonths);
  return (
    <Overlay
      open={open}
      onClose={onClose}
      title={`${product.name} · fees`}
      subtitle={`Sample: ${kes(sample.amountKes)} for ${sample.termMonths} month(s)`}
      eyebrow="Transparent pricing"
      size="sm"
      footer={<button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={onClose}>Understood</button>}
    >
      <div className="d-flex flex-column gap-2" style={{ fontSize: "0.8125rem" }}>
        <div className="d-flex justify-content-between"><span>Principal</span><strong className="wm-num">{kes(sample.amountKes)}</strong></div>
        <div className="d-flex justify-content-between"><span>Origination fee ({product.flatFeePct}%)</span><strong className="wm-num">{kes(sample.feeKes)}</strong></div>
        <div className="d-flex justify-content-between"><span>Interest ({product.monthlyRatePct}%/mo)</span><strong className="wm-num">{kes(sample.interestKes)}</strong></div>
        <div className="d-flex justify-content-between pt-2" style={{ borderTop: "1px solid var(--border-subtle)" }}>
          <strong>Total repayable</strong><strong className="wm-num">{kes(sample.totalRepayableKes)}</strong>
        </div>
        <div className="d-flex justify-content-between wm-muted"><span>Early settlement penalty</span><strong>KES 0</strong></div>
        <div className="d-flex justify-content-between wm-muted"><span>Grace period</span><strong>5 days (KES 0 fee)</strong></div>
      </div>
    </Overlay>
  );
}

/* 11 — Auto-Deduct Config Modal (Medium) */
export function AutoDeductModal({
  open,
  onClose,
  config,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  config: AutoDeductConfig;
  onSaved: (next: AutoDeductConfig, audit: AdvanceAuditItem) => void;
}) {
  const toast = useToast();
  const [enabled, setEnabled] = useState(config.enabled);
  const [primaryRail, setPrimaryRail] = useState<AdvanceChannel>(config.primaryRail);
  const [fallbackRail, setFallbackRail] = useState<AdvanceChannel>(config.fallbackRail);
  const [reminderHoursBefore, setReminderHoursBefore] = useState(config.reminderHoursBefore);
  const [sweepOnPayday, setSweepOnPayday] = useState(config.sweepOnPayday);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setEnabled(config.enabled);
    setPrimaryRail(config.primaryRail);
    setFallbackRail(config.fallbackRail);
    setReminderHoursBefore(config.reminderHoursBefore);
    setSweepOnPayday(config.sweepOnPayday);
  }, [open, config]);

  const submit = async () => {
    setBusy(true);
    try {
      const response = await fetch("/api/finance/advances/auto-deduct", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled, primaryRail, fallbackRail, reminderHoursBefore, sweepOnPayday }),
      });
      const payload = (await response.json()) as { ok: boolean; autoDeduct?: AutoDeductConfig; audit?: AdvanceAuditItem; error?: string };
      if (!payload.ok || !payload.autoDeduct || !payload.audit) {
        toast.push(payload.error ?? "Could not save auto-deduct.", "warn");
        return;
      }
      onSaved(payload.autoDeduct, payload.audit);
      toast.push(`Auto-deduct ${enabled ? "saved & active" : "paused"} (SIMULATED).`, "success");
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Auto-deduct settings"
      subtitle="Repay advances automatically from salary or virtual account on due date."
      eyebrow="S7 · Auto-deduct"
      size="md"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>Cancel</button>
          <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" disabled={busy} onClick={submit}>
            {busy ? "Saving…" : "Save mandate"}
          </button>
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        <div className="d-flex gap-2">
          {[true, false].map((val) => (
            <button key={String(val)} type="button" className={`wm-btn wm-btn--sm ${enabled === val ? "wm-btn--primary" : "wm-btn--outline"}`} onClick={() => setEnabled(val)}>
              {val ? "Auto-deduct ON" : "Paused (manual)"}
            </button>
          ))}
        </div>
        <div className="row g-2">
          <div className="col-12 col-sm-6">
            <label className="wm-label" htmlFor="ad-pri">Primary debit rail</label>
            <select id="ad-pri" className="form-select mt-1" value={primaryRail} onChange={(e) => setPrimaryRail(e.target.value as AdvanceChannel)}>
              {advanceChannels.map((c) => <option key={c.value} value={c.value}>{c.value}</option>)}
            </select>
          </div>
          <div className="col-12 col-sm-6">
            <label className="wm-label" htmlFor="ad-fb">Fallback rail</label>
            <select id="ad-fb" className="form-select mt-1" value={fallbackRail} onChange={(e) => setFallbackRail(e.target.value as AdvanceChannel)}>
              {advanceChannels.map((c) => <option key={c.value} value={c.value}>{c.value}</option>)}
            </select>
          </div>
        </div>
        <div>
          <label className="wm-label" htmlFor="ad-rem">Pre-debit reminder</label>
          <select id="ad-rem" className="form-select mt-1" value={reminderHoursBefore} onChange={(e) => setReminderHoursBefore(Number(e.target.value))}>
            <option value={24}>24 hours before (SMS + WhatsApp)</option>
            <option value={48}>48 hours before (SMS + WhatsApp)</option>
            <option value={72}>72 hours before (SMS + email)</option>
          </select>
        </div>
        <label className="d-flex align-items-center gap-2" style={{ fontSize: "0.8125rem" }}>
          <input type="checkbox" checked={sweepOnPayday} onChange={(e) => setSweepOnPayday(e.target.checked)} />
          Align deduction with payday credit ({config.paydayLabel})
        </label>
        <span className="wm-sim-badge align-self-start">SIMULATED MANDATE</span>
      </div>
    </Overlay>
  );
}

/* 12 — Receipt Preview Modal (Small) */
export function AdvanceReceiptModal({
  open,
  advance,
  onClose,
}: {
  open: boolean;
  advance: AdvanceRecord | null;
  onClose: () => void;
}) {
  const toast = useToast();
  if (!advance) return null;
  return (
    <Overlay
      open={open}
      onClose={onClose}
      title={`Receipt · ${advance.ref}`}
      subtitle={`Ledger ${advance.ledgerRef}`}
      eyebrow="Ledger voucher"
      size="sm"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>Close</button>
          <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => { toast.push(`SIMULATED download: ${advance.ref}-receipt.pdf`, "warn"); onClose(); }}>
            <i className="bi bi-download" aria-hidden="true" /> PDF
          </button>
        </>
      }
    >
      <div className="p-3 wm-card" style={{ background: "var(--surface-2)", fontSize: "0.8125rem" }}>
        <div className="d-flex justify-content-between mb-1"><span>Member</span><strong>Oscar Kipkania</strong></div>
        <div className="d-flex justify-content-between mb-1"><span>Product</span><strong>{advance.product}</strong></div>
        <div className="d-flex justify-content-between mb-1"><span>Principal</span><strong className="wm-num">{kes(advance.amountKes)}</strong></div>
        <div className="d-flex justify-content-between mb-1"><span>Fee + interest</span><strong className="wm-num">{kes(advance.feeKes + advance.interestKes)}</strong></div>
        <div className="d-flex justify-content-between mb-1"><span>Repaid</span><strong className="wm-num">{kes(advance.repaidKes)}</strong></div>
        <div className="d-flex justify-content-between pt-2" style={{ borderTop: "1px dashed var(--border-strong)" }}>
          <strong>Balance</strong><strong className="wm-num">{kes(advance.balanceKes)}</strong>
        </div>
      </div>
      <div className="mt-2"><span className="wm-sim-badge">SIMULATED VOUCHER</span></div>
    </Overlay>
  );
}

/* 13 — Advances Filter Drawer (Right Drawer) */
export function AdvancesFilterDrawer({
  open,
  onClose,
  product,
  statuses,
  channel,
  onChange,
  onReset,
  resultCount,
}: {
  open: boolean;
  onClose: () => void;
  product: AdvanceProductKey | "all";
  statuses: AdvanceStatus[];
  channel: string;
  onChange: (val: { product: AdvanceProductKey | "all"; statuses: AdvanceStatus[]; channel: string }) => void;
  onReset: () => void;
  resultCount: number;
}) {
  const [p, setP] = useState(product);
  const [s, setS] = useState<AdvanceStatus[]>(statuses);
  const [c, setC] = useState(channel);

  useEffect(() => {
    if (!open) return;
    setP(product);
    setS(statuses);
    setC(channel);
  }, [open, product, statuses, channel]);

  const toggleStatus = (st: AdvanceStatus) => setS((cur) => (cur.includes(st) ? cur.filter((x) => x !== st) : [...cur, st]));

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Filter advances"
      subtitle="Product, lifecycle status and destination rail."
      eyebrow="Table filters"
      kind="drawer"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => { onReset(); onClose(); }}>Reset</button>
          <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => { onChange({ product: p, statuses: s, channel: c }); onClose(); }}>
            Apply ({resultCount})
          </button>
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        <div>
          <label className="wm-label" htmlFor="flt-prod">Product</label>
          <select id="flt-prod" className="form-select mt-1" value={p} onChange={(e) => setP(e.target.value as AdvanceProductKey | "all")}>
            <option value="all">All products</option>
            <option value="salary">Salary Advance</option>
            <option value="quick-1m">1-Month Quick Loan</option>
            <option value="short-3m">3-Month Short Loan</option>
            <option value="emergency">Emergency Advance</option>
          </select>
        </div>
        <div>
          <span className="wm-label">Status</span>
          <div className="d-flex flex-wrap gap-2 mt-1">
            {(Object.keys(advanceStatusMeta) as AdvanceStatus[]).map((st) => (
              <button
                key={st}
                type="button"
                className={`wm-btn wm-btn--sm ${s.includes(st) ? "wm-btn--primary" : "wm-btn--outline"}`}
                onClick={() => toggleStatus(st)}
                aria-pressed={s.includes(st)}
              >
                {advanceStatusMeta[st].label}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="wm-label" htmlFor="flt-chan">Channel</label>
          <select id="flt-chan" className="form-select mt-1" value={c} onChange={(e) => setC(e.target.value)}>
            <option value="all">All channels</option>
            {advanceChannels.map((ch) => <option key={ch.value} value={ch.value}>{ch.value}</option>)}
            <option value="KCB Bank ••••9071">KCB Bank ••••9071</option>
          </select>
        </div>
      </div>
    </Overlay>
  );
}

/* 14 — Column Picker Modal (Small) */
export function ColumnPickerModal({
  open,
  onClose,
  columns,
  visible,
  onToggle,
}: {
  open: boolean;
  onClose: () => void;
  columns: { key: string; label: string }[];
  visible: string[];
  onToggle: (key: string) => void;
}) {
  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Table columns"
      eyebrow="Display"
      size="sm"
      footer={<button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={onClose}>Done</button>}
    >
      <div className="d-flex flex-column gap-2">
        {columns.map((col) => (
          <label key={col.key} className="d-flex align-items-center gap-2 p-2 px-3" style={{ border: "1px solid var(--border-subtle)", borderRadius: 9, fontSize: "0.8125rem" }}>
            <input type="checkbox" checked={visible.includes(col.key)} onChange={() => onToggle(col.key)} />
            {col.label}
          </label>
        ))}
      </div>
    </Overlay>
  );
}

/* 15 — Export Advances Modal (Small) */
export function ExportAdvancesModal({
  open,
  onClose,
  count,
}: {
  open: boolean;
  onClose: () => void;
  count: number;
}) {
  const toast = useToast();
  const [format, setFormat] = useState("CSV");
  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Export advances statement"
      subtitle={`${count} record(s) matched`}
      eyebrow="Export"
      size="sm"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>Cancel</button>
          <button
            type="button"
            className="wm-btn wm-btn--primary wm-btn--sm"
            onClick={() => {
              toast.push(`SIMULATED ${format} export queued (${count} rows). No file generated.`, "warn");
              onClose();
            }}
          >
            Export {format}
          </button>
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        <div className="d-flex gap-2">
          {["CSV", "XLSX", "PDF"].map((f) => (
            <button key={f} type="button" className={`wm-btn wm-btn--sm ${format === f ? "wm-btn--primary" : "wm-btn--outline"}`} onClick={() => setFormat(f)}>
              {f}
            </button>
          ))}
        </div>
        <span className="wm-sim-badge align-self-start">SIMULATED EXPORT</span>
      </div>
    </Overlay>
  );
}

/* 16 — Guardrails Policy Modal (Medium) */
export function GuardrailsPolicyModal({
  open,
  onClose,
  rules,
}: {
  open: boolean;
  onClose: () => void;
  rules: GuardrailRule[];
}) {
  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Borrowing guardrails & policy"
      subtitle="Responsible work-now-pay-later rules protecting your take-home pay."
      eyebrow="S8 · Guardrails"
      size="md"
      footer={
        <>
          <Link href="/policies" className="wm-btn wm-btn--outline wm-btn--sm">Full policies</Link>
          <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={onClose}>Close</button>
        </>
      }
    >
      <div className="d-flex flex-column gap-2">
        {rules.map((r) => (
          <div key={r.id} className="d-flex align-items-start gap-2 p-2 px-3" style={{ border: "1px solid var(--border-subtle)", borderRadius: 10 }}>
            <i className={`bi ${r.icon}`} aria-hidden="true" style={{ color: "var(--brand-purple)", marginTop: 2 }} />
            <div className="flex-grow-1">
              <div className="d-flex align-items-center justify-content-between gap-2">
                <strong style={{ fontSize: "0.8125rem" }}>{r.title}</strong>
                <span className="wm-chip wm-chip--neutral">{r.limit}</span>
              </div>
              <div className="wm-muted" style={{ fontSize: "0.75rem" }}>{r.detail}</div>
            </div>
          </div>
        ))}
      </div>
    </Overlay>
  );
}

/* 17 — Dispute Advance Modal (Medium) */
export function DisputeAdvanceModal({
  open,
  advance,
  onClose,
}: {
  open: boolean;
  advance: AdvanceRecord | null;
  onClose: () => void;
}) {
  const toast = useToast();
  const [topic, setTopic] = useState("Fee / interest check");
  const [note, setNote] = useState("");
  useEffect(() => {
    if (open) { setTopic("Fee / interest check"); setNote(""); }
  }, [open]);
  if (!advance) return null;

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title={`Dispute · ${advance.ref}`}
      subtitle="Opens a finance officer case on F-13"
      eyebrow="Finance support"
      size="sm"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>Cancel</button>
          <button
            type="button"
            className="wm-btn wm-btn--primary wm-btn--sm"
            disabled={note.trim().length < 10}
            onClick={() => {
              const ref = `WM-DSP-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 899)}`;
              toast.push(`Dispute ${ref} logged for ${advance.ref} (SIMULATED).`, "warn");
              onClose();
            }}
          >
            Submit dispute
          </button>
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        <div>
          <label className="wm-label" htmlFor="dsp-topic">Reason</label>
          <select id="dsp-topic" className="form-select mt-1" value={topic} onChange={(e) => setTopic(e.target.value)}>
            <option>Fee / interest check</option>
            <option>Auto-deduct failed / duplicate</option>
            <option>Overdue status in error</option>
            <option>Disbursement not received</option>
          </select>
        </div>
        <div>
          <label className="wm-label" htmlFor="dsp-note">Details (min 10 chars)</label>
          <textarea id="dsp-note" className="form-control mt-1" rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="State date, M-Pesa ref, and what looks wrong." />
        </div>
        <span className="wm-sim-badge align-self-start">SIMULATED TICKET</span>
      </div>
    </Overlay>
  );
}

/* 18 — Boost Limit Modal (Small/Medium) */
export function BoostLimitModal({
  open,
  onClose,
  items,
  onClearOverdue,
}: {
  open: boolean;
  onClose: () => void;
  items: LimitBoostItem[];
  onClearOverdue: () => void;
}) {
  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Boost your advance limit"
      subtitle="Complete verified actions to raise your gross borrowing ceiling."
      eyebrow="Eligibility growth"
      size="md"
      footer={<button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={onClose}>Done</button>}
    >
      <div className="d-flex flex-column gap-2">
        {items.map((item) => (
          <div key={item.id} className="d-flex flex-wrap align-items-center gap-2 p-3" style={{ border: "1px solid var(--border-subtle)", borderRadius: 10 }}>
            <i className={`bi ${item.done ? "bi-check-circle-fill" : "bi-arrow-up-circle"}`} style={{ color: item.done ? "var(--brand-secondary)" : "var(--brand-purple)" }} aria-hidden="true" />
            <div className="flex-grow-1">
              <div style={{ fontWeight: 600, fontSize: "0.8125rem" }}>{item.title}</div>
              <div className="wm-num" style={{ fontSize: "0.75rem", color: "var(--brand-secondary)" }}>+{kes(item.gainKes)} ceiling</div>
            </div>
            {item.done ? (
              <span className="wm-chip" style={chipStyle("--brand-secondary")}>{item.cta}</span>
            ) : item.id === "lb-01" ? (
              <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => { onClose(); onClearOverdue(); }}>{item.cta}</button>
            ) : (
              <Link href={item.href} className="wm-btn wm-btn--outline wm-btn--sm" onClick={onClose}>{item.cta}</Link>
            )}
          </div>
        ))}
      </div>
    </Overlay>
  );
}

/* 19 — Audit Entry Detail Modal (Small) */
export function AdvanceAuditModal({
  open,
  entry,
  onClose,
}: {
  open: boolean;
  entry: AdvanceAuditItem | null;
  onClose: () => void;
}) {
  if (!entry) return null;
  return (
    <Overlay
      open={open}
      onClose={onClose}
      title={entry.action}
      subtitle={`${entry.at} · ${entry.actor}`}
      eyebrow="Audit record"
      size="sm"
      footer={<button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={onClose}>Done</button>}
    >
      <div className="wm-card p-3" style={{ background: "var(--surface-2)" }}>
        <div className="wm-label">Reference</div>
        <div className="wm-num mb-2" style={{ fontWeight: 700 }}>{entry.ref}</div>
        <div className="wm-label">Detail</div>
        <p className="mb-0" style={{ fontSize: "0.8125rem" }}>{entry.detail}</p>
      </div>
      <p className="mb-0 mt-2 wm-muted" style={{ fontSize: "0.6875rem" }}>Append-only ledger event · ID {entry.id}</p>
    </Overlay>
  );
}
