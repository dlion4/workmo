"use client";

import Link from "@/compat/link";
import { useEffect, useState } from "react";
import { Overlay } from "@/job-dashboard/components/ui/overlay";
import { useToast } from "@/job-dashboard/components/ui/toast";
import { chipStyle, kes } from "@/job-dashboard/lib/format";
import {
  advanceChannels,
  advancePurposes,
  advanceStatusMeta,
  computeAdvanceQuote,
  type AdvanceAuditItem,
  type AdvanceChannel,
  type AdvanceProduct,
  type AdvanceProductKey,
  type AdvanceRecord,
} from "@/job-dashboard/data/advances";

export type AdvanceDrawerTab = "summary" | "schedule" | "repayments" | "audit";

function StepStrip({ steps, current, accent = "--brand-purple" }: { steps: string[]; current: number; accent?: string }) {
  return (
    <ol className="d-flex flex-wrap gap-1 list-unstyled mb-3">
      {steps.map((label, index) => {
        const num = index + 1;
        const active = current >= num;
        return (
          <li key={label} className="flex-grow-1" style={{ minWidth: 88 }}>
            <div
              className="d-flex align-items-center gap-2 px-2 py-2 h-100"
              style={{
                borderRadius: 9,
                border: `1px solid ${active ? `var(${accent})` : "var(--border-subtle)"}`,
                background: active ? `color-mix(in srgb, var(${accent}) 8%, var(--surface-1))` : "var(--surface-1)",
                fontSize: "0.75rem",
                fontWeight: 600,
              }}
            >
              <span
                className="wm-num d-grid"
                style={{
                  width: 20,
                  height: 20,
                  placeItems: "center",
                  borderRadius: 999,
                  fontSize: "0.6875rem",
                  background: active ? `var(${accent})` : "var(--surface-3)",
                  color: active ? "var(--text-on-primary)" : "var(--text-secondary)",
                  flex: "0 0 auto",
                }}
              >
                {current > num ? "✓" : num}
              </span>
              <span className="text-truncate">{label}</span>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

/* 1 — 6-Step Apply Advance Wizard (Large) */
export function ApplyAdvanceWizard({
  open,
  onClose,
  products,
  availableLimitKes,
  activeFundedCount,
  maxActiveFunded,
  initialProductKey,
  initialAmountKes,
  initialTermMonths,
  onApplied,
}: {
  open: boolean;
  onClose: () => void;
  products: AdvanceProduct[];
  availableLimitKes: number;
  activeFundedCount: number;
  maxActiveFunded: number;
  initialProductKey: AdvanceProductKey;
  initialAmountKes?: number;
  initialTermMonths?: number;
  onApplied: (advance: AdvanceRecord, audit: AdvanceAuditItem) => void;
}) {
  const toast = useToast();
  const [step, setStep] = useState(1);
  const [productKey, setProductKey] = useState<AdvanceProductKey>(initialProductKey);
  const [amountKes, setAmountKes] = useState(initialAmountKes ?? 25000);
  const [termMonths, setTermMonths] = useState(initialTermMonths ?? 1);
  const [purpose, setPurpose] = useState(advancePurposes[0]);
  const [customNote, setCustomNote] = useState("");
  const [channel, setChannel] = useState<AdvanceChannel>("Virtual Account ••4190");
  const [autoDeduct, setAutoDeduct] = useState(true);
  const [accepted, setAccepted] = useState(false);
  const [pin, setPin] = useState("");
  const [twoFa, setTwoFa] = useState("");
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState<AdvanceRecord | null>(null);

  const product = products.find((p) => p.key === productKey) ?? products[0];
  const effectiveCap = Math.max(0, Math.min(product.eligibleMaxKes, availableLimitKes));

  useEffect(() => {
    if (!open) return;
    const p = products.find((item) => item.key === initialProductKey) ?? products[0];
    const cap = Math.max(0, Math.min(p.eligibleMaxKes, availableLimitKes));
    const seedAmt = initialAmountKes ?? Math.min(p.example.amountKes, cap);
    setStep(1);
    setProductKey(p.key);
    setAmountKes(cap >= p.minKes ? Math.max(p.minKes, Math.min(cap, seedAmt)) : p.minKes);
    setTermMonths(initialTermMonths && p.termOptionsMonths.includes(initialTermMonths) ? initialTermMonths : p.termOptionsMonths[0]);
    setPurpose(advancePurposes[0]);
    setCustomNote("");
    setChannel("Virtual Account ••4190");
    setAutoDeduct(true);
    setAccepted(false);
    setPin("");
    setTwoFa("");
    setCreated(null);
  }, [open, initialProductKey, initialAmountKes, initialTermMonths, products, availableLimitKes]);

  const selectProduct = (next: AdvanceProduct) => {
    setProductKey(next.key);
    const cap = Math.max(0, Math.min(next.eligibleMaxKes, availableLimitKes));
    setAmountKes(cap >= next.minKes ? Math.max(next.minKes, Math.min(cap, next.example.amountKes)) : next.minKes);
    if (!next.termOptionsMonths.includes(termMonths)) {
      setTermMonths(next.termOptionsMonths[0]);
    }
  };

  const quote = computeAdvanceQuote(product, amountKes, termMonths);
  const capBlocked = activeFundedCount >= maxActiveFunded || effectiveCap < product.minKes;
  const amountInvalid = amountKes < product.minKes || amountKes > effectiveCap;
  const fullPurpose = customNote.trim() ? `${purpose} — ${customNote.trim()}` : purpose;

  const submit = async () => {
    setBusy(true);
    try {
      const response = await fetch("/api/finance/advances/apply", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productKey: product.key,
          amountKes,
          termMonths,
          purpose: fullPurpose,
          channel,
          autoDeduct,
          pinConfirmed: pin.length === 4,
          twoFactorCode: twoFa,
        }),
      });
      const payload = (await response.json()) as {
        ok: boolean;
        advance?: AdvanceRecord;
        audit?: AdvanceAuditItem;
        error?: string;
      };
      if (!payload.ok || !payload.advance || !payload.audit) {
        toast.push(payload.error ?? "Application rejected.", "warn");
        return;
      }
      setCreated(payload.advance);
      onApplied(payload.advance, payload.audit);
      toast.push(`${payload.advance.ref} submitted — under review (SIMULATED).`, "success");
    } catch {
      toast.push("Advance service unavailable. Try again.", "warn");
    } finally {
      setBusy(false);
    }
  };

  const canContinue =
    (step === 1 && !capBlocked) ||
    (step === 2 && !amountInvalid) ||
    (step === 3 && fullPurpose.length >= 5) ||
    step === 4 ||
    (step === 5 && accepted);

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title={created ? `Submitted · ${created.ref}` : "Apply for an advance"}
      subtitle={created ? "Status: under review · SIMULATED submission" : `${product.name} · available ceiling ${kes(effectiveCap)}`}
      eyebrow="S3 · Apply wizard"
      size="lg"
      footer={
        created ? (
          <>
            <Link href="/finance/transactions" className="wm-btn wm-btn--outline wm-btn--sm">View ledger (F-2)</Link>
            <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={onClose}>Done</button>
          </>
        ) : (
          <>
            <span className="me-auto wm-muted wm-num" style={{ fontSize: "0.75rem" }}>
              Step {step}/6 · {kes(quote.instalmentKes)} × {quote.termMonths}mo
            </span>
            {step > 1 ? (
              <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => setStep(step - 1)}>Back</button>
            ) : (
              <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>Cancel</button>
            )}
            {step < 6 ? (
              <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" disabled={!canContinue} onClick={() => setStep(step + 1)}>
                Continue <i className="bi bi-arrow-right" aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                className="wm-btn wm-btn--primary wm-btn--sm"
                disabled={busy || pin.length !== 4 || twoFa.length !== 6}
                onClick={submit}
              >
                {busy ? "Submitting…" : `Submit ${kes(amountKes)}`}
              </button>
            )}
          </>
        )
      }
    >
      {created ? (
        <div className="d-flex flex-column gap-3">
          <div className="wm-card p-3" style={{ borderLeft: "4px solid var(--brand-purple)", background: "var(--surface-2)" }}>
            <div className="d-flex flex-wrap align-items-center gap-2">
              <span className="wm-chip wm-chip--dot" style={chipStyle("--app-applied")}>under review</span>
              <span className="wm-num ms-auto" style={{ fontWeight: 700 }}>{created.ref}</span>
            </div>
            <div className="wm-num mt-2" style={{ fontSize: "1.4rem", fontWeight: 700 }}>{kes(created.amountKes)}</div>
            <div className="wm-muted" style={{ fontSize: "0.8125rem" }}>
              {created.product} · {kes(created.totalRepayableKes)} total · to {created.channel}
            </div>
          </div>
          <div className="row g-2">
            <div className="col-6">
              <div className="wm-card p-2 px-3">
                <div className="wm-label">First due date</div>
                <div className="wm-num" style={{ fontSize: "0.8125rem", fontWeight: 600 }}>{created.nextDue}</div>
              </div>
            </div>
            <div className="col-6">
              <div className="wm-card p-2 px-3">
                <div className="wm-label">Ledger ref</div>
                <div className="wm-num" style={{ fontSize: "0.8125rem", fontWeight: 600 }}>{created.ledgerRef}</div>
              </div>
            </div>
          </div>
          <p className="mb-0 wm-muted" style={{ fontSize: "0.8125rem" }}>
            Added to Active Advances below. Use <strong>Disburse</strong> in the row drawer to preview live disbursement flash.
          </p>
          <span className="wm-sim-badge align-self-start">SIMULATED APPLICATION · NO REAL FUNDS MOVED</span>
        </div>
      ) : (
        <>
          <StepStrip steps={["Product", "Amount", "Term", "Channel", "Review", "PIN+2FA"]} current={step} />

          {step === 1 ? (
            <div className="d-flex flex-column gap-3">
              {capBlocked ? (
                <div className="wm-card p-3" style={{ borderLeft: "4px solid var(--brand-danger)", background: "var(--surface-2)", fontSize: "0.8125rem" }}>
                  Limit guardrail reached ({activeFundedCount}/{maxActiveFunded} active funded · available {kes(availableLimitKes)}). Repay an active balance first.
                </div>
              ) : null}
              <div className="row g-2">
                {products.map((item) => {
                  const selected = item.key === productKey;
                  const itemCap = Math.min(item.eligibleMaxKes, availableLimitKes);
                  return (
                    <div className="col-12 col-md-6" key={item.key}>
                      <button
                        type="button"
                        className="wm-card p-3 w-100 h-100 text-start"
                        style={{
                          cursor: "pointer",
                          borderColor: selected ? `var(${item.tone})` : "var(--border-subtle)",
                          boxShadow: selected ? `inset 0 0 0 1px var(${item.tone})` : undefined,
                        }}
                        onClick={() => selectProduct(item)}
                        aria-pressed={selected}
                      >
                        <div className="d-flex align-items-center gap-2">
                          <i className={`bi ${item.icon}`} aria-hidden="true" style={{ color: `var(${item.tone})` }} />
                          <strong style={{ fontSize: "0.875rem" }}>{item.name}</strong>
                          <span className="wm-chip wm-chip--neutral ms-auto">{item.termLabel}</span>
                        </div>
                        <div className="wm-muted mt-1" style={{ fontSize: "0.75rem" }}>{item.tagline}</div>
                        <div className="d-flex flex-wrap gap-2 mt-2 wm-num" style={{ fontSize: "0.75rem" }}>
                          <span>{item.monthlyRatePct}%/mo</span>
                          <span>·</span>
                          <span>{item.flatFeePct}% fee</span>
                          <span className="ms-auto" style={{ fontWeight: 600 }}>Cap {kes(itemCap)}</span>
                        </div>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : null}

          {step === 2 ? (
            <div className="d-flex flex-column gap-3">
              <div>
                <div className="d-flex justify-content-between align-items-baseline">
                  <label className="wm-label" htmlFor="adv-wiz-amt">Amount to borrow (KES)</label>
                  <span className="wm-muted wm-num" style={{ fontSize: "0.75rem" }}>
                    {kes(product.minKes)} – {kes(effectiveCap)}
                  </span>
                </div>
                <input
                  id="adv-wiz-amt"
                  type="number"
                  className="form-control mt-1 wm-num"
                  style={{ fontSize: "1.25rem", fontWeight: 700 }}
                  min={product.minKes}
                  max={effectiveCap}
                  step={500}
                  value={amountKes}
                  onChange={(e) => setAmountKes(Math.max(0, Number(e.target.value) || 0))}
                />
                <input
                  type="range"
                  className="form-range mt-2"
                  min={product.minKes}
                  max={Math.max(product.minKes, effectiveCap)}
                  step={500}
                  value={Math.min(Math.max(amountKes, product.minKes), Math.max(product.minKes, effectiveCap))}
                  onChange={(e) => setAmountKes(Number(e.target.value))}
                  aria-label="Advance amount slider"
                />
                {amountInvalid ? (
                  <div style={{ color: "var(--brand-danger)", fontSize: "0.75rem" }}>
                    Enter between {kes(product.minKes)} and {kes(effectiveCap)}.
                  </div>
                ) : null}
              </div>
              <div className="d-flex flex-wrap gap-2">
                {[10000, 25000, 50000, effectiveCap]
                  .filter((v, idx, arr) => v >= product.minKes && v <= effectiveCap && arr.indexOf(v) === idx)
                  .map((v) => (
                    <button
                      key={v}
                      type="button"
                      className={`wm-btn wm-btn--sm ${amountKes === v ? "wm-btn--primary" : "wm-btn--outline"}`}
                      onClick={() => setAmountKes(v)}
                    >
                      {v === effectiveCap ? `Max ${kes(v)}` : kes(v)}
                    </button>
                  ))}
              </div>
              <div className="row g-2">
                <div className="col-4"><div className="wm-card p-2 px-3"><div className="wm-label">Flat fee</div><div className="wm-num" style={{ fontWeight: 700 }}>{kes(quote.feeKes)}</div></div></div>
                <div className="col-4"><div className="wm-card p-2 px-3"><div className="wm-label">Interest</div><div className="wm-num" style={{ fontWeight: 700 }}>{kes(quote.interestKes)}</div></div></div>
                <div className="col-4"><div className="wm-card p-2 px-3"><div className="wm-label">Total</div><div className="wm-num" style={{ fontWeight: 700 }}>{kes(quote.totalRepayableKes)}</div></div></div>
              </div>
            </div>
          ) : null}

          {step === 3 ? (
            <div className="d-flex flex-column gap-3">
              <div>
                <span className="wm-label">Repayment term</span>
                <div className="d-flex flex-wrap gap-2 mt-1">
                  {product.termOptionsMonths.map((m) => {
                    const q = computeAdvanceQuote(product, amountKes, m);
                    return (
                      <button
                        key={m}
                        type="button"
                        className={`wm-btn wm-btn--sm ${termMonths === m ? "wm-btn--primary" : "wm-btn--outline"}`}
                        onClick={() => setTermMonths(m)}
                      >
                        {m} month{m > 1 ? "s" : ""} · {kes(q.instalmentKes)}/mo
                      </button>
                    );
                  })}
                </div>
              </div>
              <div>
                <label className="wm-label" htmlFor="adv-wiz-purpose">Purpose</label>
                <select id="adv-wiz-purpose" className="form-select mt-1" value={purpose} onChange={(e) => setPurpose(e.target.value)}>
                  {advancePurposes.map((item) => <option key={item}>{item}</option>)}
                </select>
              </div>
              <div>
                <label className="wm-label" htmlFor="adv-wiz-note">Short note (optional)</label>
                <input id="adv-wiz-note" className="form-control mt-1" value={customNote} onChange={(e) => setCustomNote(e.target.value)} placeholder="e.g. Bungoma term 1 fees" />
              </div>
            </div>
          ) : null}

          {step === 4 ? (
            <div className="d-flex flex-column gap-2">
              <span className="wm-label">Destination channel</span>
              {advanceChannels.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  className="wm-card p-3 d-flex align-items-center gap-3 text-start"
                  style={{
                    cursor: "pointer",
                    borderColor: channel === item.value ? "var(--brand-purple)" : "var(--border-subtle)",
                    boxShadow: channel === item.value ? "inset 0 0 0 1px var(--brand-purple)" : undefined,
                  }}
                  onClick={() => setChannel(item.value)}
                  aria-pressed={channel === item.value}
                >
                  <i className={`bi ${item.icon}`} aria-hidden="true" style={{ color: "var(--brand-purple)", fontSize: "1.125rem" }} />
                  <div className="flex-grow-1">
                    <div style={{ fontWeight: 600, fontSize: "0.875rem" }}>{item.value}</div>
                    <div className="wm-muted" style={{ fontSize: "0.75rem" }}>{item.eta} · {item.feeNote}</div>
                  </div>
                  {channel === item.value ? <i className="bi bi-check-circle-fill" style={{ color: "var(--brand-purple)" }} aria-hidden="true" /> : null}
                </button>
              ))}
              <label className="d-flex align-items-center gap-2 mt-2" style={{ fontSize: "0.8125rem" }}>
                <input type="checkbox" checked={autoDeduct} onChange={(e) => setAutoDeduct(e.target.checked)} />
                Auto-deduct instalment on due date from primary salary rail
              </label>
            </div>
          ) : null}

          {step === 5 ? (
            <div className="d-flex flex-column gap-3">
              <div className="wm-card p-3" style={{ background: "var(--surface-2)" }}>
                <div className="d-flex justify-content-between align-items-center">
                  <span className="wm-label">{product.name}</span>
                  <span className="wm-chip wm-chip--neutral">{quote.termMonths} mo</span>
                </div>
                <div className="wm-num mt-1" style={{ fontSize: "1.5rem", fontWeight: 700 }}>{kes(quote.amountKes)}</div>
                <div className="row g-2 mt-2" style={{ fontSize: "0.8125rem" }}>
                  <div className="col-6"><span className="wm-muted">Instalment:</span> <strong className="wm-num">{kes(quote.instalmentKes)}</strong></div>
                  <div className="col-6"><span className="wm-muted">Total repay:</span> <strong className="wm-num">{kes(quote.totalRepayableKes)}</strong></div>
                  <div className="col-6"><span className="wm-muted">Fee + interest:</span> <strong className="wm-num">{kes(quote.feeKes + quote.interestKes)}</strong></div>
                  <div className="col-6"><span className="wm-muted">Channel:</span> <strong>{channel}</strong></div>
                  <div className="col-12"><span className="wm-muted">First due:</span> <strong className="wm-num">{quote.firstDueDate}</strong></div>
                </div>
              </div>
              <label className="d-flex align-items-start gap-2" style={{ fontSize: "0.8125rem" }}>
                <input type="checkbox" className="mt-1" checked={accepted} onChange={(e) => setAccepted(e.target.checked)} />
                <span>I confirm the repayment schedule and authorize WORKMO ledger debit ({autoDeduct ? "auto-deduct on" : "manual pay"}).</span>
              </label>
            </div>
          ) : null}

          {step === 6 ? (
            <div className="d-flex flex-column gap-3">
              <div className="row g-2">
                <div className="col-12 col-sm-6">
                  <label className="wm-label" htmlFor="adv-pin">Wallet PIN (4 digits)</label>
                  <input
                    id="adv-pin"
                    type="password"
                    inputMode="numeric"
                    className="form-control mt-1 wm-num"
                    style={{ letterSpacing: "0.45em", fontSize: "1.125rem" }}
                    maxLength={4}
                    value={pin}
                    onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
                  />
                </div>
                <div className="col-12 col-sm-6">
                  <label className="wm-label" htmlFor="adv-2fa">2FA / OTP code (6 digits)</label>
                  <input
                    id="adv-2fa"
                    className="form-control mt-1 wm-num"
                    style={{ letterSpacing: "0.3em", fontSize: "1.125rem" }}
                    maxLength={6}
                    value={twoFa}
                    onChange={(e) => setTwoFa(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    placeholder="482913"
                  />
                </div>
              </div>
              <button
                type="button"
                className="wm-btn wm-btn--outline wm-btn--sm align-self-start"
                onClick={() => {
                  setPin("2468");
                  setTwoFa("482913");
                }}
              >
                <i className="bi bi-magic" aria-hidden="true" />
                Fill demo PIN &amp; 2FA
              </button>
              <span className="wm-sim-badge align-self-start">SIMULATED · PIN &amp; 2FA ARE NEVER STORED</span>
            </div>
          ) : null}
        </>
      )}
    </Overlay>
  );
}



/* 2 — 4-Tab Advance Detail Drawer (Wide) */
export function AdvanceDetailDrawer({
  open,
  advance,
  initialTab = "summary",
  onClose,
  onRepay,
  onRestructure,
  onSimulateDisburse,
  onCancel,
  onReceipt,
  onDispute,
}: {
  open: boolean;
  advance: AdvanceRecord | null;
  initialTab?: AdvanceDrawerTab;
  onClose: () => void;
  onRepay: (adv: AdvanceRecord) => void;
  onRestructure: (adv: AdvanceRecord) => void;
  onSimulateDisburse: (adv: AdvanceRecord) => void;
  onCancel: (adv: AdvanceRecord) => void;
  onReceipt: (adv: AdvanceRecord) => void;
  onDispute: (adv: AdvanceRecord) => void;
}) {
  const [tab, setTab] = useState<AdvanceDrawerTab>(initialTab);
  useEffect(() => {
    if (open) setTab(initialTab);
  }, [open, initialTab, advance?.id]);

  if (!advance) return null;
  const meta = advanceStatusMeta[advance.status];
  const pct = advance.totalRepayableKes > 0 ? Math.min(100, Math.round((advance.repaidKes / advance.totalRepayableKes) * 100)) : 0;
  const canRepay = advance.status === "disbursed" || advance.status === "repaying" || advance.status === "overdue";
  const canDisburse = advance.status === "applied" || advance.status === "approved";

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title={advance.ref}
      subtitle={`${advance.product} · ${advance.purpose}`}
      eyebrow="S5 · Advance detail"
      kind="drawer"
      size="drawer-wide"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => onReceipt(advance)}>
            <i className="bi bi-receipt" aria-hidden="true" />
            Receipt
          </button>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => onDispute(advance)}>
            <i className="bi bi-flag" aria-hidden="true" />
            Dispute
          </button>
          {canDisburse ? (
            <>
              <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => onCancel(advance)}>Cancel</button>
              <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => onSimulateDisburse(advance)}>
                {advance.status === "applied" ? "Simulate approve/disburse" : "Disburse (SIM)"}
              </button>
            </>
          ) : null}
          {canRepay ? (
            <>
              <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => onRestructure(advance)}>Restructure</button>
              <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => onRepay(advance)}>Repay now</button>
            </>
          ) : null}
        </>
      }
    >
      <div className="d-flex flex-wrap align-items-center gap-2 mb-3">
        <span className="wm-chip wm-chip--dot" style={chipStyle(meta.tone)}>{meta.label}</span>
        <span className="wm-chip wm-chip--neutral">{advance.termLabel}</span>
        <span className="wm-chip wm-chip--neutral">{advance.channel}</span>
        <span className="wm-num ms-auto wm-muted" style={{ fontSize: "0.75rem" }}>{advance.ledgerRef}</span>
      </div>

      <div className="d-flex flex-wrap gap-1 mb-3" role="tablist" aria-label="Advance detail tabs">
        {([
          { key: "summary", label: "Summary", icon: "bi-card-text" },
          { key: "schedule", label: "Schedule", icon: "bi-calendar3" },
          { key: "repayments", label: "Repayments", icon: "bi-cash-coin" },
          { key: "audit", label: "Audit", icon: "bi-clock-history" },
        ] as const).map((item) => (
          <button
            key={item.key}
            type="button"
            role="tab"
            aria-selected={tab === item.key}
            className={`wm-btn wm-btn--sm ${tab === item.key ? "wm-btn--navy" : "wm-btn--ghost"}`}
            onClick={() => setTab(item.key)}
          >
            <i className={`bi ${item.icon}`} aria-hidden="true" />
            {item.label}
          </button>
        ))}
      </div>

      {tab === "summary" ? (
        <div className="d-flex flex-column gap-3">
          <div className="wm-card p-3 d-flex align-items-center gap-3" style={{ background: "var(--surface-2)" }}>
            <svg width="82" height="82" viewBox="0 0 82 82" role="img" aria-label={`${pct}% repaid`}>
              <circle cx="41" cy="41" r="33" fill="none" stroke="var(--surface-3)" strokeWidth="8" />
              <circle
                cx="41"
                cy="41"
                r="33"
                fill="none"
                stroke={`var(${advance.status === "overdue" ? "--brand-danger" : "--brand-purple"})`}
                strokeWidth="8"
                strokeLinecap="round"
                strokeDasharray={207.35}
                strokeDashoffset={207.35 * (1 - pct / 100)}
                transform="rotate(-90 41 41)"
              />
              <text x="41" y="46" textAnchor="middle" style={{ fontFamily: "var(--font-numeric)", fontSize: "15px", fontWeight: 700, fill: "var(--text-primary)" }}>
                {pct}%
              </text>
            </svg>
            <div className="flex-grow-1">
              <div className="wm-label">Remaining balance</div>
              <div className="wm-num" style={{ fontSize: "1.4rem", fontWeight: 700 }}>{kes(advance.balanceKes)}</div>
              <div className="wm-muted wm-num" style={{ fontSize: "0.75rem" }}>
                Repaid {kes(advance.repaidKes)} of {kes(advance.totalRepayableKes)}
              </div>
            </div>
          </div>

          <div className="row g-2">
            {[
              { label: "Principal", value: kes(advance.amountKes) },
              { label: "Fee + interest", value: kes(advance.feeKes + advance.interestKes) },
              { label: "Instalment", value: kes(advance.instalmentKes) },
              { label: "Next due", value: advance.nextDue },
              { label: "Applied", value: advance.appliedAt },
              { label: "Disbursed", value: advance.disbursedAt ?? "Pending" },
              { label: "Auto-deduct", value: advance.autoDeduct ? "Enabled" : "Manual" },
              { label: "Destination", value: advance.channel },
            ].map((row) => (
              <div className="col-6" key={row.label}>
                <div className="wm-card p-2 px-3 h-100">
                  <div className="wm-label">{row.label}</div>
                  <div className="wm-num" style={{ fontSize: "0.8125rem", fontWeight: 600 }}>{row.value}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {tab === "schedule" ? (
        <div className="table-responsive">
          <table className="wm-table">
            <thead>
              <tr>
                <th scope="col">#</th>
                <th scope="col">Due (EAT)</th>
                <th scope="col">Principal</th>
                <th scope="col">Fee/Int</th>
                <th scope="col">Total</th>
                <th scope="col">Status</th>
              </tr>
            </thead>
            <tbody>
              {advance.schedule.map((row) => (
                <tr key={row.period}>
                  <td data-label="#" className="wm-num">{row.period}</td>
                  <td data-label="Due (EAT)" className="wm-num" style={{ fontSize: "0.75rem" }}>{row.dueDate}</td>
                  <td data-label="Principal" className="wm-num">{kes(row.principalKes)}</td>
                  <td data-label="Fee/Int" className="wm-num">{kes(row.feeInterestKes)}</td>
                  <td data-label="Total" className="wm-num" style={{ fontWeight: 700 }}>{kes(row.totalKes)}</td>
                  <td data-label="Status">
                    <span
                      className="wm-chip wm-chip--dot"
                      style={chipStyle(row.status === "paid" ? "--brand-secondary" : row.status === "overdue" ? "--brand-danger" : row.status === "due" ? "--brand-warning" : "--app-saved")}
                    >
                      {row.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}

      {tab === "repayments" ? (
        advance.repayments.length === 0 ? (
          <div className="p-4 text-center wm-card" style={{ background: "var(--surface-2)" }}>
            <p className="mb-2 wm-muted" style={{ fontSize: "0.8125rem" }}>No repayments posted yet.</p>
            {canRepay ? (
              <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => onRepay(advance)}>Make first repayment</button>
            ) : null}
          </div>
        ) : (
          <div className="d-flex flex-column gap-2">
            {advance.repayments.map((rp) => (
              <div key={rp.id} className="d-flex flex-wrap align-items-center gap-2 p-3" style={{ border: "1px solid var(--border-subtle)", borderRadius: 10 }}>
                <div>
                  <div className="wm-num" style={{ fontWeight: 700, color: "var(--brand-secondary)" }}>+{kes(rp.amountKes)}</div>
                  <div className="wm-muted wm-num" style={{ fontSize: "0.6875rem" }}>{rp.at} · {rp.channel}</div>
                </div>
                <div className="ms-auto text-end">
                  <div className="wm-num" style={{ fontSize: "0.75rem" }}>{rp.ref}</div>
                  <div className="wm-muted wm-num" style={{ fontSize: "0.6875rem" }}>Bal {kes(rp.balanceAfterKes)}</div>
                </div>
              </div>
            ))}
          </div>
        )
      ) : null}

      {tab === "audit" ? (
        <div className="d-flex flex-column gap-2">
          {advance.audit.map((entry, idx) => (
            <div key={`${entry.at}-${idx}`} className="d-flex align-items-start gap-2 p-2 px-3" style={{ border: "1px solid var(--border-subtle)", borderRadius: 10 }}>
              <i className="bi bi-shield-check" aria-hidden="true" style={{ color: "var(--brand-purple)", marginTop: 2 }} />
              <div>
                <div style={{ fontSize: "0.8125rem" }}>{entry.text}</div>
                <div className="wm-muted wm-num" style={{ fontSize: "0.6875rem" }}>{entry.actor} · {entry.at}</div>
              </div>
            </div>
          ))}
        </div>
      ) : null}
    </Overlay>
  );
}

/* 3 — 3-Step Repay Advance Wizard (Medium) */
export function RepayAdvanceWizard({
  open,
  advance,
  initialAmountKes,
  onClose,
  onRepaid,
}: {
  open: boolean;
  advance: AdvanceRecord | null;
  initialAmountKes?: number;
  onClose: () => void;
  onRepaid: (advance: AdvanceRecord, txRef: string, audit: AdvanceAuditItem) => void;
}) {
  const toast = useToast();
  const [step, setStep] = useState(1);
  const [amountKes, setAmountKes] = useState(0);
  const [channel, setChannel] = useState<AdvanceChannel>("Virtual Account ••4190");
  const [pin, setPin] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open || !advance) return;
    setStep(1);
    setAmountKes(initialAmountKes ? Math.min(initialAmountKes, advance.balanceKes) : Math.min(advance.instalmentKes, advance.balanceKes));
    setChannel("Virtual Account ••4190");
    setPin("");
  }, [open, advance, initialAmountKes]);

  if (!advance) return null;
  const afterBal = Math.max(0, advance.balanceKes - amountKes);

  const submit = async () => {
    setBusy(true);
    try {
      const response = await fetch("/api/finance/advances/repay", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: advance.id, amountKes, channel, pinConfirmed: pin.length === 4 }),
      });
      const payload = (await response.json()) as {
        ok: boolean;
        advance?: AdvanceRecord;
        txRef?: string;
        audit?: AdvanceAuditItem;
        error?: string;
      };
      if (!payload.ok || !payload.advance || !payload.txRef || !payload.audit) {
        toast.push(payload.error ?? "Repayment failed.", "warn");
        return;
      }
      onRepaid(payload.advance, payload.txRef, payload.audit);
      toast.push(`${payload.txRef} posted: ${kes(amountKes)} repaid (SIMULATED).`, "success");
      onClose();
    } catch {
      toast.push("Repayment service unavailable.", "warn");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title={`Repay ${advance.ref}`}
      subtitle={`${advance.product} · balance ${kes(advance.balanceKes)}`}
      eyebrow="S6 · Repay flow"
      size="md"
      footer={
        <>
          {step > 1 ? <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => setStep(step - 1)}>Back</button> : <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>Cancel</button>}
          {step < 3 ? (
            <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" disabled={amountKes < 100 || amountKes > advance.balanceKes} onClick={() => setStep(step + 1)}>
              Continue <i className="bi bi-arrow-right" aria-hidden="true" />
            </button>
          ) : (
            <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" disabled={busy || pin.length !== 4} onClick={submit}>
              {busy ? "Posting…" : `Confirm ${kes(amountKes)}`}
            </button>
          )}
        </>
      }
    >
      <StepStrip steps={["Amount", "Channel", "PIN"]} current={step} accent="--brand-secondary" />
      {step === 1 ? (
        <div className="d-flex flex-column gap-3">
          <div>
            <label className="wm-label" htmlFor="rep-adv-amt">Amount (KES 100 – {kes(advance.balanceKes)})</label>
            <input
              id="rep-adv-amt"
              type="number"
              className="form-control mt-1 wm-num"
              style={{ fontSize: "1.2rem", fontWeight: 700 }}
              min={100}
              max={advance.balanceKes}
              value={amountKes}
              onChange={(e) => setAmountKes(Math.max(0, Number(e.target.value) || 0))}
            />
          </div>
          <div className="d-flex flex-wrap gap-2">
            {[Math.min(5000, advance.balanceKes), Math.min(advance.instalmentKes, advance.balanceKes), advance.balanceKes]
              .filter((v, i, arr) => v >= 100 && arr.indexOf(v) === i)
              .map((v) => (
                <button key={v} type="button" className={`wm-btn wm-btn--sm ${amountKes === v ? "wm-btn--primary" : "wm-btn--outline"}`} onClick={() => setAmountKes(v)}>
                  {v === advance.balanceKes ? `Clear full ${kes(v)}` : kes(v)}
                </button>
              ))}
          </div>
          <div className="wm-card p-3" style={{ background: "var(--surface-2)" }}>
            <div className="wm-label">Balance after payment</div>
            <div className="wm-num" style={{ fontWeight: 700, fontSize: "1.0625rem" }}>{kes(afterBal)}</div>
          </div>
        </div>
      ) : null}

      {step === 2 ? (
        <div className="d-flex flex-column gap-2">
          <span className="wm-label">Pay from channel</span>
          {advanceChannels.map((c) => (
            <button
              key={c.value}
              type="button"
              className={`wm-btn wm-btn--sm justify-content-start ${channel === c.value ? "wm-btn--primary" : "wm-btn--outline"}`}
              onClick={() => setChannel(c.value)}
            >
              <i className={`bi ${c.icon}`} aria-hidden="true" />
              {c.value}
              <span className="ms-auto" style={{ fontSize: "0.75rem", opacity: 0.8 }}>{c.eta}</span>
            </button>
          ))}
        </div>
      ) : null}

      {step === 3 ? (
        <div className="d-flex flex-column gap-3">
          <div className="wm-card p-3" style={{ background: "var(--surface-2)" }}>
            <div className="wm-num" style={{ fontSize: "1.25rem", fontWeight: 700 }}>{kes(amountKes)}</div>
            <div style={{ fontSize: "0.8125rem" }}>{channel} → {advance.ref}</div>
            <div className="wm-muted wm-num" style={{ fontSize: "0.75rem" }}>New balance: {kes(afterBal)}</div>
          </div>
          <div>
            <label className="wm-label" htmlFor="rep-adv-pin">Wallet PIN (4 digits)</label>
            <input
              id="rep-adv-pin"
              type="password"
              inputMode="numeric"
              className="form-control mt-1 wm-num"
              style={{ letterSpacing: "0.45em", fontSize: "1.125rem" }}
              maxLength={4}
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 4))}
            />
          </div>
          <button type="button" className="wm-btn wm-btn--outline wm-btn--sm align-self-start" onClick={() => setPin("2468")}>
            <i className="bi bi-magic" aria-hidden="true" /> Fill demo PIN
          </button>
          <span className="wm-sim-badge align-self-start">SIMULATED PAYMENT · NO FUNDS DEBITED</span>
        </div>
      ) : null}
    </Overlay>
  );
}

/* 4 — 3-Step Restructure Advance Wizard (Medium) */
export function RestructureAdvanceWizard({
  open,
  advance,
  onClose,
  onRestructured,
}: {
  open: boolean;
  advance: AdvanceRecord | null;
  onClose: () => void;
  onRestructured: (advance: AdvanceRecord, audit: AdvanceAuditItem) => void;
}) {
  const toast = useToast();
  const [step, setStep] = useState(1);
  const [newTerm, setNewTerm] = useState(3);
  const [reason, setReason] = useState("Payroll credit shifted by two weeks; requesting smaller monthly split.");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open || !advance) return;
    setStep(1);
    setNewTerm(Math.min(4, Math.max(2, advance.termMonths + 1)));
    setReason("Payroll credit shifted by two weeks; requesting smaller monthly split.");
    setCode("");
  }, [open, advance]);

  if (!advance) return null;
  const nextInst = Math.ceil(advance.balanceKes / newTerm);

  const submit = async () => {
    setBusy(true);
    try {
      const response = await fetch("/api/finance/advances/restructure", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: advance.id, newTermMonths: newTerm, reason, twoFactorCode: code }),
      });
      const payload = (await response.json()) as {
        ok: boolean;
        advance?: AdvanceRecord;
        ref?: string;
        audit?: AdvanceAuditItem;
        error?: string;
      };
      if (!payload.ok || !payload.advance || !payload.audit) {
        toast.push(payload.error ?? "Restructure rejected.", "warn");
        return;
      }
      onRestructured(payload.advance, payload.audit);
      toast.push(`${payload.ref} applied: ${newTerm}mo × ${kes(nextInst)} (SIMULATED).`, "success");
      onClose();
    } catch {
      toast.push("Restructure service unavailable.", "warn");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title={`Restructure ${advance.ref}`}
      subtitle={`Balance ${kes(advance.balanceKes)} · extend up to 4 months`}
      eyebrow="Restructure"
      size="md"
      footer={
        <>
          {step > 1 ? <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => setStep(step - 1)}>Back</button> : <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>Cancel</button>}
          {step < 3 ? (
            <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" disabled={step === 2 && reason.trim().length < 12} onClick={() => setStep(step + 1)}>
              Continue <i className="bi bi-arrow-right" aria-hidden="true" />
            </button>
          ) : (
            <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" disabled={busy || code.length !== 6} onClick={submit}>
              {busy ? "Applying…" : "Confirm restructure"}
            </button>
          )}
        </>
      }
    >
      <StepStrip steps={["Term", "Reason", "2FA"]} current={step} />
      {step === 1 ? (
        <div className="d-flex flex-column gap-3">
          <div className="d-flex flex-wrap gap-2">
            {[2, 3, 4].map((m) => (
              <button key={m} type="button" className={`wm-btn wm-btn--sm ${newTerm === m ? "wm-btn--primary" : "wm-btn--outline"}`} onClick={() => setNewTerm(m)}>
                {m} months · {kes(Math.ceil(advance.balanceKes / m))}/mo
              </button>
            ))}
          </div>
          <div className="wm-card p-3" style={{ background: "var(--surface-2)" }}>
            <div className="wm-label">Projected monthly instalment</div>
            <div className="wm-num" style={{ fontSize: "1.25rem", fontWeight: 700 }}>{kes(nextInst)}</div>
            <div className="wm-muted" style={{ fontSize: "0.75rem" }}>Previously {kes(advance.instalmentKes)} · clears overdue tag.</div>
          </div>
        </div>
      ) : null}
      {step === 2 ? (
        <div>
          <label className="wm-label" htmlFor="rst-reason">Reason (min 12 chars)</label>
          <textarea id="rst-reason" className="form-control mt-1" rows={3} value={reason} onChange={(e) => setReason(e.target.value)} />
        </div>
      ) : null}
      {step === 3 ? (
        <div className="d-flex flex-column gap-3">
          <div>
            <label className="wm-label" htmlFor="rst-2fa">6-digit 2FA code</label>
            <input id="rst-2fa" className="form-control mt-1 wm-num" style={{ letterSpacing: "0.3em" }} maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="482913" />
          </div>
          <button type="button" className="wm-btn wm-btn--outline wm-btn--sm align-self-start" onClick={() => setCode("482913")}>
            <i className="bi bi-magic" aria-hidden="true" /> Fill demo 2FA
          </button>
          <span className="wm-sim-badge align-self-start">SIMULATED RESTRUCTURE</span>
        </div>
      ) : null}
    </Overlay>
  );
}

/* 5 — Simulate Approve / Disburse Modal (Small) */
export function SimulateDisburseModal({
  open,
  advance,
  onClose,
  onUpdated,
}: {
  open: boolean;
  advance: AdvanceRecord | null;
  onClose: () => void;
  onUpdated: (advance: AdvanceRecord, audit: AdvanceAuditItem, disbursed: boolean) => void;
}) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  if (!advance) return null;

  const run = async (action: "approve" | "disburse") => {
    setBusy(true);
    try {
      const response = await fetch("/api/finance/advances/status", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: advance.id, action }),
      });
      const payload = (await response.json()) as { ok: boolean; advance?: AdvanceRecord; audit?: AdvanceAuditItem; error?: string };
      if (!payload.ok || !payload.advance || !payload.audit) {
        toast.push(payload.error ?? "Status update failed.", "warn");
        return;
      }
      onUpdated(payload.advance, payload.audit, action === "disburse");
      toast.push(`${payload.advance.ref} ${action === "disburse" ? "disbursed" : "approved"} (SIMULATED).`, "success");
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Advance status (simulator)"
      subtitle={`${advance.ref} · ${kes(advance.amountKes)} → ${advance.channel}`}
      eyebrow="SIMULATED lifecycle"
      size="sm"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>Cancel</button>
          {advance.status === "applied" ? (
            <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" disabled={busy} onClick={() => run("approve")}>Approve only</button>
          ) : null}
          <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" disabled={busy} onClick={() => run("disburse")}>
            {busy ? "Posting…" : "Disburse now"}
          </button>
        </>
      }
    >
      <p className="mb-2" style={{ fontSize: "0.8125rem" }}>
        Preview the treasury disbursement flow. Marks <strong>{advance.ref}</strong> as disbursed and triggers ledger flash.
      </p>
      <span className="wm-sim-badge">SIMULATED TREASURY RAIL</span>
    </Overlay>
  );
}

/* 6 — Cancel Unfunded Application Modal (Small) */
export function CancelAdvanceModal({
  open,
  advance,
  onClose,
  onCancelled,
}: {
  open: boolean;
  advance: AdvanceRecord | null;
  onClose: () => void;
  onCancelled: (advance: AdvanceRecord, audit: AdvanceAuditItem) => void;
}) {
  const toast = useToast();
  const [reason, setReason] = useState("No longer needed this month.");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) setReason("No longer needed this month.");
  }, [open]);

  if (!advance) return null;

  const submit = async () => {
    setBusy(true);
    try {
      const response = await fetch("/api/finance/advances/status", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: advance.id, action: "cancel", reason }),
      });
      const payload = (await response.json()) as { ok: boolean; advance?: AdvanceRecord; audit?: AdvanceAuditItem; error?: string };
      if (!payload.ok || !payload.advance || !payload.audit) {
        toast.push(payload.error ?? "Cancellation failed.", "warn");
        return;
      }
      onCancelled(payload.advance, payload.audit);
      toast.push(`${payload.advance.ref} cancelled. No fee charged.`, "info");
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title={`Cancel ${advance.ref}?`}
      subtitle={`${advance.product} · ${kes(advance.amountKes)}`}
      eyebrow="Confirm cancel"
      size="sm"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>Keep</button>
          <button type="button" className="wm-btn wm-btn--sos wm-btn--sm" disabled={busy || reason.trim().length < 5} onClick={submit}>
            {busy ? "Cancelling…" : "Cancel application"}
          </button>
        </>
      }
    >
      <div className="d-flex flex-column gap-2">
        <label className="wm-label" htmlFor="cancel-adv-reason">Reason</label>
        <input id="cancel-adv-reason" className="form-control" value={reason} onChange={(e) => setReason(e.target.value)} />
        <p className="mb-0 wm-muted" style={{ fontSize: "0.75rem" }}>Only unfunded applications can be cancelled. Zero fee applies.</p>
      </div>
    </Overlay>
  );
}
