"use client";

import Link from "@/compat/link";
import { useEffect, useState } from "react";
import { Overlay } from "@/job-dashboard/components/ui/overlay";
import { useToast } from "@/job-dashboard/components/ui/toast";
import { chipStyle, kes } from "@/job-dashboard/lib/format";
import { modelLabels, type RepaymentLoan, type RepaymentModel } from "@/job-dashboard/data/repayment";
import type { ModelHistoryEntry } from "@/job-dashboard/data/repayment";

/* 1 — Lock model (3 steps, 2FA) */
export function LockModelWizard({
  open,
  onClose,
  loan,
  model,
  termMonths,
  instalmentKes,
  totalKes,
  onLocked,
}: {
  open: boolean;
  onClose: () => void;
  loan: RepaymentLoan | null;
  model: RepaymentModel;
  termMonths: number;
  instalmentKes: number;
  totalKes: number;
  onLocked: (loanRef: string, model: RepaymentModel) => void;
}) {
  const toast = useToast();
  const [step, setStep] = useState(1);
  const [code, setCode] = useState("");
  const [ack, setAck] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ ref: string; at: string } | null>(null);

  useEffect(() => {
    if (open) {
      setStep(1);
      setCode("");
      setAck(false);
      setResult(null);
    }
  }, [open]);

  if (!loan) return null;
  const isChange = Boolean(loan.lockedModel) && loan.lockedModel !== model;

  const submit = async () => {
    setBusy(true);
    try {
      const response = await fetch("/api/finance/repayment/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ loanRef: loan.ref, model, termMonths, instalmentKes, twoFactorCode: code }),
      });
      const payload = (await response.json()) as { ok: boolean; lockedAt?: string; error?: string };
      if (!payload.ok) {
        toast.push(payload.error ?? "Could not lock this model.", "warn");
        return;
      }
      setResult({ ref: loan.ref, at: payload.lockedAt ?? "" });
      onLocked(loan.ref, model);
      toast.push(`${modelLabels[model].label} model locked · ${loan.ref} (SIMULATED).`, "success");
      setStep(4);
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
      title={result ? "Model locked" : isChange ? "Change repayment model" : "Lock repayment model"}
      subtitle={result ? `${result.ref} · ${result.at}` : `2FA required${isChange ? " · a locked plan can only change with 2FA" : ""}`}
      eyebrow="Repayment plan"
      size="md"
      footer={
        result ? (
          <>
            <Link href="/finance/statements" className="wm-btn wm-btn--outline wm-btn--sm">Statement</Link>
            <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={onClose}>Done</button>
          </>
        ) : (
          <>
            {step > 1 ? <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => setStep(step - 1)}>Back</button> : null}
            {step < 3 ? (
              <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => setStep(step + 1)}>Continue <i className="bi bi-arrow-right" aria-hidden="true" /></button>
            ) : (
              <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" disabled={busy || code.length !== 6 || !ack} onClick={submit}>{busy ? "Locking…" : "Confirm lock"}</button>
            )}
          </>
        )
      }
    >
      {result ? (
        <div className="d-flex flex-column gap-3">
          <div className="wm-card p-3" style={{ background: "rgba(22,163,74,0.08)", borderColor: "rgba(22,163,74,0.3)" }}>
            <div className="wm-label">Locked plan</div>
            <div style={{ fontWeight: 700 }}>{modelLabels[model].label}</div>
            <div className="wm-num">{kes(instalmentKes)} × {termMonths} months</div>
            <div className="wm-muted" style={{ fontSize: "0.75rem" }}>Total repayable {kes(totalKes)} · audit entry written</div>
          </div>
          <span className="wm-sim-badge">SIMULATED LOCK · NO REAL MONEY MOVED</span>
        </div>
      ) : (
        <>
          <ol className="d-flex flex-wrap gap-2 list-unstyled mb-3">
            {["Plan", "Review", "2FA"].map((label, index) => (
              <li key={label} className="flex-grow-1">
                <div className="d-flex align-items-center gap-2 p-2 px-3 h-100" style={{ borderRadius: 10, border: `1px solid ${step >= index + 1 ? "var(--brand-primary)" : "var(--border-subtle)"}`, background: step >= index + 1 ? "rgba(21,101,216,0.06)" : "var(--surface-1)", fontSize: "0.75rem", fontWeight: 600 }}>
                  <span className="wm-num d-grid" style={{ width: 20, height: 20, placeItems: "center", borderRadius: 999, background: step >= index + 1 ? "var(--brand-primary)" : "var(--surface-3)", color: step >= index + 1 ? "var(--text-on-primary)" : "var(--text-secondary)", fontSize: "0.6875rem" }}>
                    {step > index + 1 ? "✓" : index + 1}
                  </span>
                  {label}
                </div>
              </li>
            ))}
          </ol>

          {step === 1 ? (
            <div className="d-flex flex-column gap-3">
              <div className="wm-card p-3" style={{ background: "var(--surface-2)" }}>
                <div className="wm-label">Selected model</div>
                <div style={{ fontWeight: 700 }}>{modelLabels[model].label}</div>
                <div className="wm-muted" style={{ fontSize: "0.75rem" }}>{modelLabels[model].detail}</div>
              </div>
              <div className="row g-2">
                <div className="col-6"><div className="wm-label">Instalment</div><div className="wm-num" style={{ fontWeight: 700 }}>{kes(instalmentKes)}</div></div>
                <div className="col-6"><div className="wm-label">Term</div><div className="wm-num" style={{ fontWeight: 700 }}>{termMonths} months</div></div>
                <div className="col-6"><div className="wm-label">Total repayable</div><div className="wm-num" style={{ fontWeight: 700 }}>{kes(totalKes)}</div></div>
                <div className="col-6"><div className="wm-label">Outstanding</div><div className="wm-num" style={{ fontWeight: 700 }}>{kes(loan.outstandingKes)}</div></div>
              </div>
            </div>
          ) : null}

          {step === 2 ? (
            <div className="d-flex flex-column gap-3">
              {isChange ? (
                <div className="wm-card p-3" style={{ background: "rgba(245,158,11,0.08)", borderColor: "rgba(245,158,11,0.3)" }}>
                  <div className="wm-label">Changing a locked plan</div>
                  <p className="mb-0" style={{ fontSize: "0.8125rem" }}>
                    {loan.ref} is currently on {loan.lockedModel ? modelLabels[loan.lockedModel].label : "no model"} since {loan.lockedAt}. Changing it requires 2FA and is audit-logged.
                  </p>
                </div>
              ) : null}
              <div className="wm-card p-3" style={{ background: "var(--surface-2)" }}>
                <div className="wm-label">What locking does</div>
                <ul className="mb-0 ps-3" style={{ fontSize: "0.8125rem" }}>
                  <li>Sets the instalment and term used for auto-collection.</li>
                  <li>Locks the schedule until an approved change or restructure.</li>
                  <li>Writes an audit entry you can see in repayment history.</li>
                </ul>
              </div>
              <label className="d-flex align-items-start gap-2" style={{ fontSize: "0.8125rem" }}>
                <input type="checkbox" className="mt-1" checked={ack} onChange={(event) => setAck(event.target.checked)} />
                I understand this plan applies to {loan.ref} and that changing it later needs 2FA.
              </label>
            </div>
          ) : null}

          {step === 3 ? (
            <div className="d-flex flex-column gap-3">
              <label className="wm-label" htmlFor="lock-2fa">6-digit authenticator code</label>
              <input id="lock-2fa" className="form-control wm-num" style={{ letterSpacing: "0.35em", fontSize: "1.125rem" }} maxLength={6} value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="000000" />
              <p className="mb-0 wm-muted" style={{ fontSize: "0.75rem" }}>Any 6 digits are accepted in this build; no code is transmitted.</p>
              <span className="wm-sim-badge">SIMULATED 2FA</span>
            </div>
          ) : null}
        </>
      )}
    </Overlay>
  );
}

/* 2 — Early repayment (4 steps) */
export function EarlyRepayWizard({
  open,
  onClose,
  loan,
  onApplied,
}: {
  open: boolean;
  onClose: () => void;
  loan: RepaymentLoan | null;
  onApplied: (newBalance: number, amountKes: number) => void;
}) {
  const toast = useToast();
  const [step, setStep] = useState(1);
  const [amount, setAmount] = useState(5000);
  const [channel, setChannel] = useState("Wallet");
  const [pin, setPin] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ newBalanceKes: number; savedKes: number } | null>(null);

  useEffect(() => {
    if (open) {
      setStep(1);
      setAmount(5000);
      setChannel("Wallet");
      setPin("");
      setResult(null);
    }
  }, [open, loan?.ref]);

  if (!loan) return null;

  const submit = async () => {
    setBusy(true);
    try {
      const response = await fetch("/api/finance/repayment/early", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ loanRef: loan.ref, amountKes: amount, channel, pinConfirmed: pin.length === 4 }),
      });
      const payload = (await response.json()) as { ok: boolean; newBalanceKes?: number; savedKes?: number; error?: string };
      if (!payload.ok) {
        toast.push(payload.error ?? "Could not apply this repayment.", "warn");
        return;
      }
      const nextBalance = payload.newBalanceKes ?? Math.max(0, loan.outstandingKes - amount);
      setResult({ newBalanceKes: nextBalance, savedKes: payload.savedKes ?? 0 });
      onApplied(nextBalance, amount);
      toast.push(`${kes(amount)} applied to ${loan.ref} — balance now ${kes(nextBalance)} (SIMULATED).`, "warn");
      setStep(5);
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
      title={result ? "Early repayment applied" : "Clear early"}
      subtitle={result ? `${loan.ref} · balance ${kes(result.newBalanceKes)}` : `${loan.ref} · outstanding ${kes(loan.outstandingKes)}`}
      eyebrow="Early repayment"
      size="md"
      footer={
        step === 5 ? (
          <>
            <Link href="/finance/transactions" className="wm-btn wm-btn--outline wm-btn--sm">View transaction</Link>
            <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={onClose}>Done</button>
          </>
        ) : (
          <>
            {step > 1 ? <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => setStep(step - 1)}>Back</button> : null}
            {step < 4 ? (
              <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => setStep(step + 1)}>Continue <i className="bi bi-arrow-right" aria-hidden="true" /></button>
            ) : (
              <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" disabled={busy || pin.length !== 4} onClick={submit}>{busy ? "Applying…" : `Pay ${kes(amount)}`}</button>
            )}
          </>
        )
      }
    >
      {step === 5 && result ? (
        <div className="d-flex flex-column gap-3">
          <div className="wm-card p-3" style={{ background: "rgba(22,163,74,0.08)", borderColor: "rgba(22,163,74,0.3)" }}>
            <div className="wm-label">New balance</div>
            <div className="wm-num" style={{ fontSize: "1.5rem", fontWeight: 700 }}>{kes(result.newBalanceKes)}</div>
            <div className="wm-muted" style={{ fontSize: "0.8125rem" }}>
              {result.savedKes > 0 ? `${kes(result.savedKes)} interest/bonus saved · ` : ""}schedule reduced
            </div>
          </div>
          <span className="wm-sim-badge">SIMULATED PAYMENT · NO FUNDS MOVED</span>
        </div>
      ) : (
        <>
          <ol className="d-flex flex-wrap gap-2 list-unstyled mb-3">
            {["Amount", "Channel", "Review", "PIN"].map((label, index) => (
              <li key={label} className="flex-grow-1">
                <div className="d-flex align-items-center gap-2 p-2 px-3 h-100" style={{ borderRadius: 10, border: `1px solid ${step >= index + 1 ? "var(--brand-secondary)" : "var(--border-subtle)"}`, background: step >= index + 1 ? "rgba(14,166,98,0.08)" : "var(--surface-1)", fontSize: "0.75rem", fontWeight: 600 }}>
                  <span className="wm-num d-grid" style={{ width: 20, height: 20, placeItems: "center", borderRadius: 999, background: step >= index + 1 ? "var(--brand-secondary)" : "var(--surface-3)", color: step >= index + 1 ? "var(--text-on-primary)" : "var(--text-secondary)", fontSize: "0.6875rem" }}>
                    {step > index + 1 ? "✓" : index + 1}
                  </span>
                  {label}
                </div>
              </li>
            ))}
          </ol>

          {step === 1 ? (
            <div className="d-flex flex-column gap-3">
              <label className="wm-label" htmlFor="early-amount">Amount to pay now (KES)</label>
              <input id="early-amount" type="number" className="form-control wm-num" style={{ fontSize: "1.125rem" }} value={amount} min={500} max={loan.outstandingKes} onChange={(event) => setAmount(Math.max(0, Math.min(loan.outstandingKes, Number(event.target.value) || 0)))} />
              <div className="d-flex flex-wrap gap-2">
                {[5000, 15000, Math.round(loan.outstandingKes / 2), loan.outstandingKes].map((value) => (
                  <button key={value} type="button" className={`wm-btn wm-btn--sm ${amount === value ? "wm-btn--primary" : "wm-btn--outline"}`} onClick={() => setAmount(value)} aria-pressed={amount === value}>
                    {value === loan.outstandingKes ? `Clear all ${kes(value)}` : kes(value)}
                  </button>
                ))}
              </div>
              <div className="wm-card p-3" style={{ background: "var(--surface-2)" }}>
                <div className="wm-label">After this payment</div>
                <div className="wm-num" style={{ fontWeight: 600 }}>{kes(Math.max(0, loan.outstandingKes - amount))} outstanding</div>
                <div className="wm-muted" style={{ fontSize: "0.75rem" }}>No early-repayment penalty applies on any WORKMO contract.</div>
              </div>
            </div>
          ) : null}

          {step === 2 ? (
            <div className="d-flex flex-column gap-2">
              <span className="wm-label">Pay from</span>
              {["Wallet", "M-Pesa ••••072", "Equity Bank ••••4412", "Virtual account ••4190"].map((option) => (
                <button key={option} type="button" className={`wm-btn wm-btn--sm justify-content-start ${channel === option ? "wm-btn--primary" : "wm-btn--outline"}`} onClick={() => setChannel(option)} aria-pressed={channel === option}>
                  <i className={`bi ${option === "Wallet" ? "bi-wallet2" : option.includes("M-Pesa") ? "bi-phone" : option.includes("Equity") ? "bi-bank" : "bi-credit-card-2-front"}`} aria-hidden="true" />
                  {option}
                </button>
              ))}
            </div>
          ) : null}

          {step === 3 ? (
            <div className="wm-card p-3" style={{ background: "var(--surface-2)" }}>
              <div className="wm-label">Summary</div>
              <div className="wm-num" style={{ fontSize: "1.25rem", fontWeight: 700 }}>{kes(amount)}</div>
              <div style={{ fontSize: "0.8125rem" }}>{channel} → {loan.ref}</div>
              <div className="wm-muted mt-1" style={{ fontSize: "0.75rem" }}>Balance moves from {kes(loan.outstandingKes)} to {kes(Math.max(0, loan.outstandingKes - amount))}.</div>
            </div>
          ) : null}

          {step === 4 ? (
            <div className="d-flex flex-column gap-3">
              <label className="wm-label" htmlFor="early-pin">Wallet PIN (4 digits)</label>
              <input id="early-pin" type="password" inputMode="numeric" className="form-control wm-num" style={{ letterSpacing: "0.5em", fontSize: "1.125rem" }} maxLength={4} value={pin} onChange={(event) => setPin(event.target.value.replace(/\D/g, "").slice(0, 4))} />
              <span className="wm-sim-badge">PIN VALIDATED IN BROWSER · SIMULATED PAYMENT</span>
            </div>
          ) : null}
        </>
      )}
    </Overlay>
  );
}

/* 3 — Restructure (4 steps) */
export function RestructureWizard({
  open,
  onClose,
  loan,
  onSubmitted,
}: {
  open: boolean;
  onClose: () => void;
  loan: RepaymentLoan | null;
  onSubmitted: (entry: ModelHistoryEntry) => void;
}) {
  const toast = useToast();
  const [step, setStep] = useState(1);
  const [term, setTerm] = useState(loan?.termMonths ?? 3);
  const [reason, setReason] = useState("My employer reduced shift days this month, so I need a lower instalment.");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ ref: string; requiresAdmin: boolean } | null>(null);

  useEffect(() => {
    if (open) {
      setStep(1);
      setTerm(loan?.termMonths ?? 3);
      setReason("My employer reduced shift days this month, so I need a lower instalment.");
      setCode("");
      setResult(null);
    }
  }, [open, loan?.termMonths]);

  if (!loan) return null;
  const instalment = Math.round(loan.outstandingKes / Math.max(1, term));

  const submit = async () => {
    setBusy(true);
    try {
      const response = await fetch("/api/finance/repayment/restructure", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ loanRef: loan.ref, newTermMonths: term, reason, twoFactorCode: code }),
      });
      const payload = (await response.json()) as { ok: boolean; ref?: string; requiresAdmin?: boolean; history?: ModelHistoryEntry; error?: string };
      if (!payload.ok) {
        toast.push(payload.error ?? "Restructure could not be submitted.", "warn");
        return;
      }
      setResult({ ref: payload.ref ?? "WM-RST", requiresAdmin: Boolean(payload.requiresAdmin) });
      if (payload.history) onSubmitted(payload.history);
      toast.push(`${payload.ref} submitted${payload.requiresAdmin ? " for admin approval" : " and applied"} (SIMULATED).`, "warn");
      setStep(5);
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
      title={result ? "Restructure requested" : "Restructure repayment"}
      subtitle={result ? result.ref : `${loan.ref} · current ${loan.termMonths} months at ${kes(loan.instalmentKes)}`}
      eyebrow="Restructure"
      size="md"
      footer={
        step === 5 ? <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={onClose}>Done</button> : (
          <>
            {step > 1 ? <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => setStep(step - 1)}>Back</button> : null}
            {step < 4 ? (
              <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => setStep(step + 1)}>Continue <i className="bi bi-arrow-right" aria-hidden="true" /></button>
            ) : (
              <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" disabled={busy || code.length !== 6 || reason.trim().length < 20} onClick={submit}>{busy ? "Submitting…" : "Submit restructure"}</button>
            )}
          </>
        )
      }
    >
      {step === 5 && result ? (
        <div className="d-flex flex-column gap-3">
          <div className="wm-card p-3" style={{ background: "rgba(245,158,11,0.08)", borderColor: "rgba(245,158,11,0.3)" }}>
            <div className="wm-label">{result.requiresAdmin ? "Awaiting admin approval" : "Applied"}</div>
            <div className="wm-num" style={{ fontWeight: 700 }}>{result.ref}</div>
            <p className="mb-0 mt-1" style={{ fontSize: "0.8125rem" }}>
              {result.requiresAdmin
                ? `The outstanding balance is above ${kes(loan.adminThresholdKes)}, so a finance admin must approve this restructure.`
                : "Your new schedule is active and reflected in the amortisation table."}
            </p>
          </div>
          <span className="wm-sim-badge">SIMULATED RESTRUCTURE</span>
        </div>
      ) : (
        <>
          <ol className="d-flex flex-wrap gap-2 list-unstyled mb-3">
            {["Term", "Reason", "2FA", "Review"].map((label, index) => (
              <li key={label} className="flex-grow-1">
                <div className="d-flex align-items-center gap-2 p-2 px-3 h-100" style={{ borderRadius: 10, border: `1px solid ${step >= index + 1 ? "var(--brand-purple)" : "var(--border-subtle)"}`, background: step >= index + 1 ? "rgba(124,58,237,0.08)" : "var(--surface-1)", fontSize: "0.75rem", fontWeight: 600 }}>
                  <span className="wm-num d-grid" style={{ width: 20, height: 20, placeItems: "center", borderRadius: 999, background: step >= index + 1 ? "var(--brand-purple)" : "var(--surface-3)", color: step >= index + 1 ? "var(--text-on-primary)" : "var(--text-secondary)", fontSize: "0.6875rem" }}>
                    {step > index + 1 ? "✓" : index + 1}
                  </span>
                  {label}
                </div>
              </li>
            ))}
          </ol>

          {step === 1 ? (
            <div className="d-flex flex-column gap-3">
              <span className="wm-label">New term</span>
              <div className="d-flex flex-wrap gap-2">
                {[2, 3, 4, 6, 9, 12].map((value) => (
                  <button key={value} type="button" className={`wm-btn wm-btn--sm ${term === value ? "wm-btn--primary" : "wm-btn--outline"}`} onClick={() => setTerm(value)} aria-pressed={term === value}>
                    {value} months · {kes(Math.round(loan.outstandingKes / value))}
                  </button>
                ))}
              </div>
              <div className="wm-card p-3" style={{ background: "var(--surface-2)" }}>
                <div className="wm-label">New instalment</div>
                <div className="wm-num" style={{ fontSize: "1.25rem", fontWeight: 700 }}>{kes(instalment)}</div>
                <div className="wm-muted" style={{ fontSize: "0.75rem" }}>From {kes(loan.instalmentKes)} currently · no fee for one restructure per loan.</div>
              </div>
            </div>
          ) : null}

          {step === 2 ? (
            <div className="d-flex flex-column gap-2">
              <label className="wm-label" htmlFor="restructure-reason">Reason (min 20 characters)</label>
              <textarea id="restructure-reason" className="form-control mt-1" rows={4} value={reason} onChange={(event) => setReason(event.target.value)} />
              <div className="wm-muted" style={{ fontSize: "0.6875rem" }}>{reason.trim().length}/20 characters</div>
              <div className="d-flex flex-wrap gap-2 mt-1">
                {["Reduced hours at work", "Medical costs", "Relocation", "Seasonal income"].map((chip) => (
                  <button key={chip} type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => setReason((current) => `${current} ${chip}.`.trim())}>+ {chip}</button>
                ))}
              </div>
            </div>
          ) : null}

          {step === 3 ? (
            <div className="d-flex flex-column gap-3">
              <label className="wm-label" htmlFor="restructure-2fa">6-digit authenticator code</label>
              <input id="restructure-2fa" className="form-control wm-num" style={{ letterSpacing: "0.35em", fontSize: "1.125rem" }} maxLength={6} value={code} onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))} />
              <span className="wm-sim-badge">SIMULATED 2FA</span>
            </div>
          ) : null}

          {step === 4 ? (
            <div className="wm-card p-3" style={{ background: "var(--surface-2)" }}>
              <div className="wm-label">Review</div>
              <div className="wm-num" style={{ fontWeight: 600 }}>{kes(instalment)} × {term} months</div>
              <div style={{ fontSize: "0.8125rem" }}>{loan.ref}</div>
              <div className="wm-muted mt-1" style={{ fontSize: "0.75rem" }}>{reason}</div>
              {loan.outstandingKes > loan.adminThresholdKes ? (
                <div className="wm-chip mt-2" style={{ ...chipStyle("--brand-warning") }}>Above {kes(loan.adminThresholdKes)} — admin approval needed</div>
              ) : null}
            </div>
          ) : null}
        </>
      )}
    </Overlay>
  );
}

/* 4 — Auto-collection */
export function AutoCollectModal({
  open,
  onClose,
  loan,
  enabled,
  channel,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  loan: RepaymentLoan | null;
  enabled: boolean;
  channel: string;
  onSaved: (enabled: boolean, channel: string, graceDays: number) => void;
}) {
  const toast = useToast();
  const [draftEnabled, setDraftEnabled] = useState(enabled);
  const [draftChannel, setDraftChannel] = useState(channel);
  const [graceDays, setGraceDays] = useState(loan?.graceDays ?? 7);
  const [reminderDays, setReminderDays] = useState(3);
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      setDraftEnabled(enabled);
      setDraftChannel(channel);
      setGraceDays(loan?.graceDays ?? 7);
      setReminderDays(3);
      setConsent(false);
    }
  }, [open, enabled, channel, loan?.graceDays]);

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Auto-collection"
      subtitle="STK push on the due date · SIMULATED rails"
      eyebrow="Auto-collection"
      size="md"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>Cancel</button>
          <button
            type="button"
            className="wm-btn wm-btn--primary wm-btn--sm"
            disabled={busy || !consent}
            onClick={async () => {
              setBusy(true);
              try {
                const response = await fetch("/api/finance/repayment/auto-collect", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ enabled: draftEnabled, channel: draftChannel, graceDays, reminderDaysBefore: reminderDays }),
                });
                const payload = (await response.json()) as { ok: boolean; error?: string };
                if (!payload.ok) {
                  toast.push(payload.error ?? "Could not update auto-collection.", "warn");
                  return;
                }
                onSaved(draftEnabled, draftChannel, graceDays);
                toast.push(`Auto-collection ${draftEnabled ? "enabled" : "paused"} on ${draftChannel} (SIMULATED mandate).`, "success");
                onClose();
              } catch {
                toast.push("Collection service unavailable.", "warn");
              } finally {
                setBusy(false);
              }
            }}
          >
            {busy ? "Saving…" : "Save auto-collection"}
          </button>
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        <div className="d-flex flex-wrap gap-2">
          {[true, false].map((value) => (
            <button key={String(value)} type="button" className={`wm-btn wm-btn--sm ${draftEnabled === value ? "wm-btn--primary" : "wm-btn--outline"}`} onClick={() => setDraftEnabled(value)} aria-pressed={draftEnabled === value}>
              {value ? "Enabled · STK push on due date" : "Paused · I will pay manually"}
            </button>
          ))}
        </div>
        <div>
          <label className="wm-label" htmlFor="collect-channel">Collection channel</label>
          <select id="collect-channel" className="form-select mt-1" value={draftChannel} onChange={(event) => setDraftChannel(event.target.value)}>
            {["Equity Bank ••••4412", "M-Pesa ••••072", "Virtual account ••4190", "KCB ••••9071"].map((option) => <option key={option}>{option}</option>)}
          </select>
        </div>
        <div className="row g-2">
          <div className="col-6">
            <label className="wm-label" htmlFor="collect-grace">Grace period (days)</label>
            <input id="collect-grace" type="number" className="form-control mt-1 wm-num" min={0} max={30} value={graceDays} onChange={(event) => setGraceDays(Math.max(0, Math.min(30, Number(event.target.value) || 0)))} />
          </div>
          <div className="col-6">
            <label className="wm-label" htmlFor="collect-reminder">Reminder before (days)</label>
            <input id="collect-reminder" type="number" className="form-control mt-1 wm-num" min={0} max={14} value={reminderDays} onChange={(event) => setReminderDays(Math.max(0, Math.min(14, Number(event.target.value) || 0)))} />
          </div>
        </div>
        <label className="d-flex align-items-start gap-2" style={{ fontSize: "0.8125rem" }}>
          <input type="checkbox" className="mt-1" checked={consent} onChange={(event) => setConsent(event.target.checked)} />
          I authorise WORKMO to request {kes(loan?.instalmentKes ?? 0)} from this channel on each due date.
        </label>
        <span className="wm-sim-badge">SIMULATED MANDATE</span>
      </div>
    </Overlay>
  );
}

/* 5 — History detail */
export function HistoryDetailModal({ open, onClose, entry }: { open: boolean; onClose: () => void; entry: ModelHistoryEntry | null }) {
  if (!entry) return null;
  return (
    <Overlay
      open={open}
      onClose={onClose}
      title={entry.title}
      subtitle={`${entry.at} · ${entry.actor}`}
      eyebrow="Repayment history"
      size="sm"
      footer={<button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={onClose}>Done</button>}
    >
      <div className="d-flex flex-column gap-3">
        <div className="d-flex flex-wrap gap-2">
          <span className="wm-chip" style={chipStyle("--brand-primary")}>{entry.kind.replace("-", " ")}</span>
          <span className="wm-num wm-chip wm-chip--neutral">{entry.ref}</span>
          {entry.amountKes ? <span className="wm-chip" style={chipStyle("--brand-accent")}>{kes(entry.amountKes)}</span> : null}
        </div>
        <div className="wm-card p-3" style={{ background: "var(--surface-2)" }}>
          <div className="wm-label">Detail</div>
          <p className="mb-0" style={{ fontSize: "0.8125rem" }}>{entry.detail}</p>
        </div>
        <p className="mb-0 wm-muted" style={{ fontSize: "0.75rem" }}>History entries are append-only and cannot be edited.</p>
      </div>
    </Overlay>
  );
}

/* 6 — Model comparison detail */
export function CompareModelsModal({
  open,
  onClose,
  rows,
}: {
  open: boolean;
  onClose: () => void;
  rows: { model: RepaymentModel; instalmentKes: number; months: number; totalKes: number; interestKes: number; savingKes: number }[];
}) {
  const best = rows.reduce((min, row) => (row.totalKes < min.totalKes ? row : min), rows[0]);
  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Compare repayment models"
      subtitle="Same outstanding balance, three different schedules."
      eyebrow="Model comparison"
      size="md"
      footer={<button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={onClose}>Done</button>}
    >
      <div className="table-responsive">
        <table className="wm-table">
          <thead>
            <tr>
              <th scope="col">Model</th>
              <th scope="col">Instalment</th>
              <th scope="col">Term</th>
              <th scope="col">Total</th>
              <th scope="col">Interest</th>
              <th scope="col">Saving</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.model}>
                <td data-label="Model">
                  <span className="wm-chip" style={chipStyle(modelLabels[row.model].tone)}>{modelLabels[row.model].label}</span>
                  {row.model === best.model ? <span className="wm-chip wm-chip--neutral ms-1">cheapest</span> : null}
                </td>
                <td data-label="Instalment" className="wm-num">{kes(row.instalmentKes)}</td>
                <td data-label="Term" className="wm-num">{row.months} mo</td>
                <td data-label="Total" className="wm-num" style={{ fontWeight: 700 }}>{kes(row.totalKes)}</td>
                <td data-label="Interest" className="wm-num">{kes(row.interestKes)}</td>
                <td data-label="Saving" className="wm-num" style={{ color: row.savingKes > 0 ? "var(--brand-secondary)" : "var(--text-secondary)" }}>{row.savingKes > 0 ? kes(row.savingKes) : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mb-0 mt-2 wm-muted" style={{ fontSize: "0.75rem" }}>Lump-sum and pay-as-you-go projections assume the same salary and no missed instalments.</p>
    </Overlay>
  );
}

/* 7 — Schedule export */
export function ScheduleExportModal({ open, onClose, onExported }: { open: boolean; onClose: () => void; onExported: (ref: string) => void }) {
  const toast = useToast();
  const [format, setFormat] = useState("PDF");
  const [include, setInclude] = useState<string[]>(["Schedule", "Summary"]);

  useEffect(() => {
    if (open) {
      setFormat("PDF");
      setInclude(["Schedule", "Summary"]);
    }
  }, [open]);

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Export amortisation schedule"
      subtitle="Share with your employer or keep for your records."
      eyebrow="Export"
      size="sm"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>Cancel</button>
          <button
            type="button"
            className="wm-btn wm-btn--primary wm-btn--sm"
            disabled={include.length === 0}
            onClick={() => {
              const ref = `WM-SCH-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 899)}`;
              onExported(ref);
              toast.push(`SIMULATED export ${ref} (${format}). No file was created.`, "warn");
              onClose();
            }}
          >
            Generate export
          </button>
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        <div>
          <label className="wm-label" htmlFor="sched-format">Format</label>
          <select id="sched-format" className="form-select mt-1" value={format} onChange={(event) => setFormat(event.target.value)}>
            {["PDF", "XLSX", "CSV"].map((option) => <option key={option}>{option}</option>)}
          </select>
        </div>
        <div>
          <span className="wm-label">Include</span>
          <div className="d-flex flex-wrap gap-2 mt-1">
            {["Schedule", "Summary", "History"].map((option) => (
              <button key={option} type="button" className={`wm-btn wm-btn--sm ${include.includes(option) ? "wm-btn--primary" : "wm-btn--outline"}`} onClick={() => setInclude((current) => (current.includes(option) ? current.filter((item) => item !== option) : [...current, option]))} aria-pressed={include.includes(option)}>
                {option}
              </button>
            ))}
          </div>
        </div>
        <span className="wm-sim-badge">SIMULATED EXPORT</span>
      </div>
    </Overlay>
  );
}

/* 8 — Contract viewer */
export function ContractModal({
  open,
  onClose,
  contract,
}: {
  open: boolean;
  onClose: () => void;
  contract: { name: string; ref: string; docId: string; signedAt: string; status: string } | null;
}) {
  const toast = useToast();
  if (!contract) return null;
  return (
    <Overlay
      open={open}
      onClose={onClose}
      title={contract.name}
      subtitle={`${contract.docId} · ${contract.status}`}
      eyebrow="Signed repayment contract"
      size="md"
      footer={
        <>
          <Link href={`/app/documents?doc=${contract.docId}`} className="wm-btn wm-btn--outline wm-btn--sm">Open in vault</Link>
          <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => { toast.push(`SIMULATED download of ${contract.docId}.pdf.`, "warn"); onClose(); }}>
            <i className="bi bi-download" aria-hidden="true" />
            Download
          </button>
        </>
      }
    >
      <div className="p-4 mx-auto" style={{ maxWidth: 460, background: "var(--surface-1)", border: "1px solid var(--border-strong)", borderRadius: 6 }}>
        <div className="wm-label">WORKMO repayment agreement</div>
        <h3 style={{ fontSize: "1rem", marginTop: 4 }}>{contract.name}</h3>
        <p className="wm-muted" style={{ fontSize: "0.75rem" }}>{contract.ref} · signed {contract.signedAt}</p>
        <div className="d-flex flex-column gap-2 my-3">
          {[96, 88, 100, 72, 92, 64].map((width, index) => (
            <span key={index} style={{ display: "block", height: 6, width: `${width}%`, background: "var(--surface-3)", borderRadius: 3 }} />
          ))}
        </div>
        <div className="text-center" style={{ fontSize: "0.625rem", letterSpacing: "0.16em", color: "var(--text-tertiary)" }}>
          PREVIEW · SIMULATED CONTRACT
        </div>
      </div>
    </Overlay>
  );
}

/* 9 — Help */
export function RepaymentHelpModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="How repayment models work"
      subtitle="Pick the model that matches your income pattern."
      eyebrow="Help"
      size="md"
      footer={<Link href="/finance/support" className="wm-btn wm-btn--primary wm-btn--sm">Ask finance support</Link>}
    >
      <div className="d-flex flex-column gap-3">
        {(Object.keys(modelLabels) as RepaymentModel[]).map((key) => (
          <div key={key} className="wm-card p-3">
            <div className="d-flex align-items-center gap-2">
              <i className={`bi ${modelLabels[key].icon}`} aria-hidden="true" style={{ color: `var(${modelLabels[key].tone})` }} />
              <strong style={{ fontSize: "0.875rem" }}>{modelLabels[key].label}</strong>
            </div>
            <p className="mb-0 mt-1" style={{ fontSize: "0.8125rem" }}>{modelLabels[key].detail}</p>
          </div>
        ))}
        <p className="mb-0 wm-muted" style={{ fontSize: "0.75rem" }}>Every model has no early-repayment penalty. Changing a locked model requires 2FA and leaves an audit entry.</p>
      </div>
    </Overlay>
  );
}

/* 10 — Missed payment simulator */
export function MissedPaymentModal({ open, onClose, loan }: { open: boolean; onClose: () => void; loan: RepaymentLoan | null }) {
  const toast = useToast();
  const [days, setDays] = useState(7);
  useEffect(() => { if (open) setDays(7); }, [open]);
  if (!loan) return null;
  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="If I miss a payment"
      subtitle="Grace, reminders and what happens next."
      eyebrow="What-if"
      size="sm"
      footer={<button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => { toast.push(`Reminder plan previewed for ${days} days late (SIMULATED).`, "info"); onClose(); }}>Understood</button>}
    >
      <div className="d-flex flex-column gap-3">
        <div>
          <label className="wm-label" htmlFor="missed-days">Days late</label>
          <input id="missed-days" type="range" className="form-range mt-1" min={0} max={30} step={1} value={days} onChange={(event) => setDays(Number(event.target.value))} />
          <div className="d-flex justify-content-between wm-num" style={{ fontSize: "0.75rem" }}><span>0</span><span style={{ fontWeight: 700 }}>{days} days</span><span>30</span></div>
        </div>
        <div className="wm-card p-3" style={{ background: "var(--surface-2)" }}>
          <div className="wm-label">Outcome</div>
          <ul className="mb-0 ps-3" style={{ fontSize: "0.8125rem" }}>
            <li>Reminder at {loan.graceDays ? "3 days" : "1 day"} before the due date, plus an SMS on the day.</li>
            <li>{days <= loan.graceDays ? `Within the ${loan.graceDays}-day grace period — no penalty.` : `Beyond the ${loan.graceDays}-day grace — a case handler calls you and can restructure.`}</li>
            <li>Payment history stays visible to WORKMO; no blacklist for a first late payment.</li>
          </ul>
        </div>
      </div>
    </Overlay>
  );
}
