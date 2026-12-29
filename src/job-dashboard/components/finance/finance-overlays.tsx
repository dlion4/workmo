"use client";

import Link from "@/compat/link";
import { CrossLinkChip } from "@/components/shared/cross-link-chip";
import { LEGACY_LOAN, WORK_LOAN } from "@/data/loans";
import { useEffect, useState } from "react";
import { Overlay } from "@/job-dashboard/components/ui/overlay";
import { useToast } from "@/job-dashboard/components/ui/toast";
import { chipStyle, kes } from "@/job-dashboard/lib/format";
import type { FinanceAlert, FinanceLoan, FinanceTransaction } from "@/job-dashboard/data/finance";

export type MoneyMoveKind = "transfer" | "deposit" | "withdrawal" | "repay" | "advance";

const moneyMoveCopy: Record<MoneyMoveKind, { title: string; eyebrow: string; submit: string; icon: string }> = {
  transfer: { title: "Transfer money", eyebrow: "Wallet & virtual account", submit: "Send transfer", icon: "bi-arrow-left-right" },
  deposit: { title: "Deposit to wallet", eyebrow: "Money in", submit: "Deposit now", icon: "bi-box-arrow-in-down" },
  withdrawal: { title: "Withdraw from wallet", eyebrow: "Money out", submit: "Request withdrawal", icon: "bi-box-arrow-up" },
  repay: { title: "Make a repayment", eyebrow: "Loan", submit: "Pay instalment", icon: "bi-calendar-check" },
  advance: { title: "Quick advance", eyebrow: "Advance · 1–3 months", submit: "Request advance", icon: "bi-cash-stack" },
};

/* 1 — Money move wizard (3 steps) */
export function MoneyMoveWizard({
  open,
  onClose,
  kind,
  maxAmount,
  onSubmitted,
}: {
  open: boolean;
  onClose: () => void;
  kind: MoneyMoveKind;
  maxAmount: number;
  onSubmitted: (transaction: FinanceTransaction) => void;
}) {
  const toast = useToast();
  const [step, setStep] = useState(1);
  const [amount, setAmount] = useState(kind === "advance" ? 10000 : 5000);
  const [source, setSource] = useState("Wallet");
  const [destination, setDestination] = useState("Equity Bank ••••4412");
  const [note, setNote] = useState("");
  const [pin, setPin] = useState("");
  const [busy, setBusy] = useState(false);
  const copy = moneyMoveCopy[kind];

  useEffect(() => {
    if (open) {
      setStep(1);
      setAmount(kind === "advance" ? 10000 : 5000);
      setSource(kind === "repay" ? "Wallet" : "M-Pesa ••••072");
      setDestination(kind === "repay" ? "Loan WM-LON-2025-00123" : "Equity Bank ••••4412");
      setNote("");
      setPin("");
    }
  }, [open, kind]);

  const submit = async () => {
    setBusy(true);
    try {
      const response = await fetch("/api/finance/move", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind, amountKes: amount, source, destination, note, pinConfirmed: pin.length === 4 }),
      });
      const payload = (await response.json()) as { ok: boolean; transaction?: FinanceTransaction; ref?: string; error?: string };
      if (!payload.ok || !payload.transaction) {
        toast.push(payload.error ?? "Request could not be processed.", "warn");
        return;
      }
      onSubmitted(payload.transaction);
      toast.push(`${payload.transaction.ref} recorded — SIMULATED rail, no real funds moved.`, "warn");
      setStep(4);
    } catch {
      toast.push("Finance service unavailable. Try again shortly.", "warn");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title={step === 4 ? "Request recorded" : copy.title}
      subtitle={step === 4 ? "Ledger entry queued · SIMULATED rail" : "3 steps · confirm with your wallet PIN"}
      eyebrow={copy.eyebrow}
      size="md"
      footer={
        step === 4 ? (
          <>
            <Link href="/finance/transactions" className="wm-btn wm-btn--outline wm-btn--sm">View transactions</Link>
            <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={onClose}>Done</button>
          </>
        ) : (
          <>
            {step > 1 ? <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => setStep(step - 1)}>Back</button> : null}
            {step < 3 ? (
              <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => setStep(step + 1)}>Continue <i className="bi bi-arrow-right" aria-hidden="true" /></button>
            ) : (
              <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" disabled={busy || pin.length !== 4} onClick={submit}>{busy ? "Processing…" : copy.submit}</button>
            )}
          </>
        )
      }
    >
      {step === 4 ? (
        <div className="d-flex flex-column gap-3">
          <div className="wm-card p-3" style={{ background: "rgba(22,163,74,0.08)", borderColor: "rgba(22,163,74,0.3)" }}>
            <div className="wm-label">Ledger entry</div>
            <div className="wm-num" style={{ fontSize: "1.125rem", fontWeight: 700 }}>{kes(amount)}</div>
            <div className="wm-muted" style={{ fontSize: "0.8125rem" }}>{source} → {destination}</div>
          </div>
          <span className="wm-sim-badge">SIMULATED · NO REAL FUNDS MOVED</span>
        </div>
      ) : (
        <>
          <ol className="d-flex flex-wrap gap-2 list-unstyled mb-3">
            {["Amount", "Route", "Confirm"].map((label, index) => (
              <li key={label} className="flex-grow-1">
                <div
                  className="d-flex align-items-center gap-2 p-2 px-3 h-100"
                  style={{
                    borderRadius: 10,
                    border: `1px solid ${step >= index + 1 ? "var(--brand-primary)" : "var(--border-subtle)"}`,
                    background: step >= index + 1 ? "rgba(21,101,216,0.06)" : "var(--surface-1)",
                    fontSize: "0.75rem",
                    fontWeight: 600,
                  }}
                >
                  <span className="wm-num d-grid" style={{ width: 20, height: 20, placeItems: "center", borderRadius: 999, fontSize: "0.6875rem", background: step >= index + 1 ? "var(--brand-primary)" : "var(--surface-3)", color: step >= index + 1 ? "var(--text-on-primary)" : "var(--text-secondary)" }}>
                    {step > index + 1 ? "✓" : index + 1}
                  </span>
                  {label}
                </div>
              </li>
            ))}
          </ol>

          {step === 1 ? (
            <div className="d-flex flex-column gap-3">
              <label className="wm-label" htmlFor="move-amount">Amount (KES)</label>
              <input id="move-amount" type="number" className="form-control wm-num" style={{ fontSize: "1.125rem" }} value={amount} min={100} max={maxAmount} onChange={(event) => setAmount(Math.max(0, Math.min(maxAmount, Number(event.target.value) || 0)))} />
              <div className="d-flex flex-wrap gap-2">
                {[1000, 5000, 10000, maxAmount].map((value) => (
                  <button key={value} type="button" className={`wm-btn wm-btn--sm ${amount === value ? "wm-btn--primary" : "wm-btn--outline"}`} onClick={() => setAmount(value)} aria-pressed={amount === value}>
                    {value === maxAmount ? `Max ${kes(value)}` : kes(value)}
                  </button>
                ))}
              </div>
              <div className="wm-card p-3" style={{ background: "var(--surface-2)" }}>
                <div className="wm-label">Limit</div>
                <div className="wm-num" style={{ fontSize: "0.8125rem" }}>Up to {kes(maxAmount)} · wallet PIN required</div>
              </div>
            </div>
          ) : null}

          {step === 2 ? (
            <div className="d-flex flex-column gap-3">
              <div>
                <label className="wm-label" htmlFor="move-source">Source</label>
                <select id="move-source" className="form-select mt-1" value={source} onChange={(event) => setSource(event.target.value)}>
                  {["Wallet", "M-Pesa ••••072", "Equity Bank ••••4412", "Virtual account ••4190", "KCB ••••9071"].map((option) => <option key={option}>{option}</option>)}
                </select>
              </div>
              <div>
                <label className="wm-label" htmlFor="move-destination">Destination</label>
                <select id="move-destination" className="form-select mt-1" value={destination} onChange={(event) => setDestination(event.target.value)}>
                  {(kind === "repay"
                    ? ["Loan WM-LON-2025-00123", "Loan WM-LON-2025-00098", "Advance WM-ADV-2024-0455"]
                    : ["Equity Bank ••••4412", "M-Pesa ••••072", "Virtual account ••4190", "SOS fund", "Merchant · Till 884122"]
                  ).map((option) => <option key={option}>{option}</option>)}
                </select>
              </div>
              <div>
                <label className="wm-label" htmlFor="move-note">Note (optional)</label>
                <input id="move-note" className="form-control mt-1" value={note} onChange={(event) => setNote(event.target.value)} placeholder="e.g. Rent for February" />
              </div>
            </div>
          ) : null}

          {step === 3 ? (
            <div className="d-flex flex-column gap-3">
              <div className="wm-card p-3" style={{ background: "var(--surface-2)" }}>
                <div className="wm-label">Summary</div>
                <div className="wm-num" style={{ fontSize: "1.25rem", fontWeight: 700 }}>{kes(amount)}</div>
                <div style={{ fontSize: "0.8125rem" }}>{source} → {destination}</div>
                {note ? <div className="wm-muted mt-1" style={{ fontSize: "0.75rem" }}>{note}</div> : null}
              </div>
              <label className="wm-label" htmlFor="move-pin">Wallet PIN (4 digits)</label>
              <input id="move-pin" type="password" inputMode="numeric" className="form-control wm-num mt-1" style={{ letterSpacing: "0.5em", fontSize: "1.125rem" }} value={pin} maxLength={4} onChange={(event) => setPin(event.target.value.replace(/\D/g, "").slice(0, 4))} />
              <p className="mb-0 wm-muted" style={{ fontSize: "0.75rem" }}>The PIN is validated in your browser only. This build simulates the rail.</p>
              <span className="wm-sim-badge">SIMULATED TRANSACTION</span>
            </div>
          ) : null}
        </>
      )}
    </Overlay>
  );
}

/* 2 — Loan detail drawer (3 tabs) */
export function LoanDrawer({
  open,
  onClose,
  loan,
  onRepay,
}: {
  open: boolean;
  onClose: () => void;
  loan: FinanceLoan | null;
  onRepay: () => void;
}) {
  const [tab, setTab] = useState<"schedule" | "details" | "history">("schedule");
  useEffect(() => { if (open) setTab("schedule"); }, [open, loan?.id]);
  if (!loan) return null;
  const progress = Math.round((loan.repaidKes / loan.totalRepayableKes) * 100);

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title={loan.ref}
      subtitle={`${loan.contractType} · ${loan.employer}`}
      eyebrow="Loan detail"
      kind="drawer"
      size="drawer-wide"
      footer={
        <>
          <Link href="/finance/statements" className="wm-btn wm-btn--ghost wm-btn--sm">Statement</Link>
          <Link href="/finance/repayment" className="wm-btn wm-btn--outline wm-btn--sm">Manage plan</Link>
          {loan.status === "repaying" ? <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={onRepay}>Pay instalment</button> : null}
        </>
      }
    >
      <div className="d-flex flex-wrap align-items-center gap-2 mb-3">
        <span className="wm-chip wm-chip--dot" style={chipStyle(loan.status === "repaying" ? "--brand-primary" : loan.status === "settled" ? "--brand-secondary" : "--brand-warning")}>{loan.status}</span>
        <span className="wm-chip wm-chip--neutral">{loan.repaymentModel} · {loan.termMonths} months</span>
        <span className="wm-chip wm-chip--neutral">{loan.channel}</span>
        <span className="wm-num ms-auto" style={{ fontSize: "0.75rem" }}>{progress}% repaid</span>
      </div>

      {loan.ref === WORK_LOAN.id && WORK_LOAN.linkage.kind === "job" ? (
        <div className="p-3 mb-3" style={{ border: "1px dashed var(--border-subtle, #cbd5e1)", borderRadius: 12, background: "var(--surface-1, rgba(148,163,184,0.08))" }}>
          <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
            <strong style={{ fontSize: "0.8125rem" }}><i className="bi bi-briefcase-fill me-1" />This loan pays for</strong>
            <CrossLinkChip href="/app/status" icon="bi-geo-alt" label={`Job · ${WORK_LOAN.linkage.applicationId} · Gulf Star Security`} title="Open the placement status on the Jobs dashboard" solid />
          </div>
          <div className="row g-2" style={{ fontSize: "0.72rem" }}>
            <div className="col-6 col-md-3"><div className="text-muted">Placement</div><div style={{ fontWeight: 600 }}>{WORK_LOAN.linkage.jobTitle} · {WORK_LOAN.linkage.city}, {WORK_LOAN.linkage.country}</div></div>
            <div className="col-6 col-md-3"><div className="text-muted">Departs</div><div style={{ fontWeight: 600 }}>{new Date(WORK_LOAN.linkage.placementStart).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</div></div>
            <div className="col-6 col-md-3"><div className="text-muted">Monthly salary</div><div style={{ fontWeight: 600 }}>KES {WORK_LOAN.linkage.monthlySalaryKes.toLocaleString("en-KE")}</div></div>
            <div className="col-6 col-md-3"><div className="text-muted">Repayments start</div><div style={{ fontWeight: 600 }}>{WORK_LOAN.linkage.repaymentTrigger}</div></div>
          </div>
        </div>
      ) : loan.ref === LEGACY_LOAN.id ? (
        <div className="p-2 mb-3 d-flex flex-wrap align-items-center gap-2" style={{ border: "1px dashed var(--border-subtle, #cbd5e1)", borderRadius: 12, background: "var(--surface-1, rgba(148,163,184,0.08))", fontSize: "0.72rem" }}>
          <CrossLinkChip href="/app/status" icon="bi-geo-alt" label="Your active job loan · WM-LON-2026-00412" title="Open placement status on the Jobs dashboard" />
          <span className="text-muted">{LEGACY_LOAN.linkage.kind === "legacy" ? LEGACY_LOAN.linkage.note : ""}</span>
        </div>
      ) : null}

      <div className="d-flex flex-wrap gap-1 mb-3" role="tablist" aria-label="Loan tabs">
        {([["schedule", "Schedule"], ["details", "Details"], ["history", "History"]] as const).map(([key, label]) => (
          <button key={key} type="button" role="tab" aria-selected={tab === key} className={`wm-btn wm-btn--sm ${tab === key ? "wm-btn--navy" : "wm-btn--ghost"}`} onClick={() => setTab(key)}>{label}</button>
        ))}
      </div>

      {tab === "schedule" ? (
        <div className="table-responsive">
          <table className="wm-table">
            <caption className="visually-hidden">Loan repayment schedule</caption>
            <thead>
              <tr><th scope="col">Period</th><th scope="col">Date</th><th scope="col">Instalment</th><th scope="col">Principal</th><th scope="col">Balance</th><th scope="col">Status</th></tr>
            </thead>
            <tbody>
              {loan.schedule.map((row) => (
                <tr key={row.period}>
                  <td data-label="Period" className="wm-num">{row.period}</td>
                  <td data-label="Date" className="wm-num" style={{ fontSize: "0.75rem" }}>{row.date}</td>
                  <td data-label="Instalment" className="wm-num">{kes(row.instalmentKes)}</td>
                  <td data-label="Principal" className="wm-num">{kes(row.principalKes)}</td>
                  <td data-label="Balance" className="wm-num">{kes(row.balanceKes)}</td>
                  <td data-label="Status">
                    <span className="wm-chip wm-chip--dot" style={chipStyle(row.status === "paid" ? "--brand-secondary" : row.status === "due" ? "--brand-warning" : "--app-saved")}>{row.status}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}

      {tab === "details" ? (
        <div className="row g-2">
          {[
            { label: "Principal", value: kes(loan.principalKes) },
            { label: "Interest", value: `${loan.interestPct}%` },
            { label: "Total repayable", value: kes(loan.totalRepayableKes) },
            { label: "Repaid", value: kes(loan.repaidKes) },
            { label: "Outstanding", value: kes(loan.balanceKes) },
            { label: "Next instalment", value: loan.nextInstalmentAt },
            { label: "Disbursed", value: loan.disbursedAt },
            { label: "Collection channel", value: loan.channel },
          ].map((item) => (
            <div className="col-12 col-sm-6" key={item.label}>
              <div className="wm-card p-2 px-3 h-100">
                <div className="wm-label">{item.label}</div>
                <div className="wm-num" style={{ fontSize: "0.8125rem", fontWeight: 600 }}>{item.value}</div>
              </div>
            </div>
          ))}
        </div>
      ) : null}

      {tab === "history" ? (
        <div className="d-flex flex-column gap-2">
          {[
            { at: loan.disbursedAt, text: "Loan disbursed and ledger entry written." },
            { at: loan.schedule[0]?.date ?? loan.disbursedAt, text: `Instalment ${loan.schedule[0]?.instalmentKes ? kes(loan.schedule[0].instalmentKes) : ""} collected from ${loan.channel}.` },
            { at: loan.nextInstalmentAt, text: "Next collection scheduled." },
          ].map((entry, index) => (
            <div key={index} className="d-flex align-items-start gap-2 p-2 px-3" style={{ border: "1px solid var(--border-subtle)", borderRadius: 10 }}>
              <i className="bi bi-clock-history" aria-hidden="true" style={{ color: "var(--brand-primary)" }} />
              <div>
                <div style={{ fontSize: "0.8125rem" }}>{entry.text}</div>
                <div className="wm-muted wm-num" style={{ fontSize: "0.6875rem" }}>{entry.at}</div>
              </div>
            </div>
          ))}
        </div>
      ) : null}
    </Overlay>
  );
}

/* 3 — Transaction detail drawer */
export function TransactionDrawer({
  open,
  onClose,
  transaction,
}: {
  open: boolean;
  onClose: () => void;
  transaction: FinanceTransaction | null;
}) {
  const [tab, setTab] = useState<"summary" | "ledger" | "actions">("summary");
  useEffect(() => { if (open) setTab("summary"); }, [open, transaction?.id]);
  if (!transaction) return null;
  const positive = transaction.amountKes > 0;

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title={transaction.title}
      subtitle={`${transaction.ref} · ${transaction.at}`}
      eyebrow="Transaction"
      kind="drawer"
      footer={
        <>
          <Link href="/finance/support" className="wm-btn wm-btn--ghost wm-btn--sm">Dispute</Link>
          <Link href="/finance/statements" className="wm-btn wm-btn--outline wm-btn--sm">Statement</Link>
          <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={onClose}>Done</button>
        </>
      }
    >
      <div className="d-flex flex-wrap align-items-center gap-2 mb-3">
        <span className="wm-chip wm-chip--dot" style={chipStyle(transaction.status === "completed" ? "--brand-secondary" : transaction.status === "pending" ? "--brand-warning" : "--app-saved")}>{transaction.status}</span>
        <span className="wm-chip wm-chip--neutral">{transaction.type.replace("-", " ")}</span>
        <span className="wm-chip wm-chip--neutral">{transaction.channel}</span>
      </div>
      <div className="d-flex flex-wrap gap-1 mb-3" role="tablist" aria-label="Transaction tabs">
        {([["summary", "Summary"], ["ledger", "Ledger"], ["actions", "Actions"]] as const).map(([key, label]) => (
          <button key={key} type="button" role="tab" aria-selected={tab === key} className={`wm-btn wm-btn--sm ${tab === key ? "wm-btn--navy" : "wm-btn--ghost"}`} onClick={() => setTab(key)}>{label}</button>
        ))}
      </div>
      {tab === "summary" ? (
        <div className="d-flex flex-column gap-3">
          <div className="wm-card p-3" style={{ background: "var(--surface-2)" }}>
            <div className="wm-label">Amount</div>
            <div className="wm-num" style={{ fontSize: "1.5rem", fontWeight: 700, color: positive ? "var(--brand-secondary)" : "var(--text-primary)" }}>
              {positive ? "+" : ""}{kes(transaction.amountKes)}
            </div>
            <div className="wm-muted" style={{ fontSize: "0.75rem" }}>Balance after · {kes(transaction.balanceAfterKes)}</div>
          </div>
          <div className="row g-2">
            <div className="col-6"><div className="wm-label">Counterparty</div><div style={{ fontSize: "0.8125rem" }}>{transaction.counterparty}</div></div>
            <div className="col-6"><div className="wm-label">Account</div><div style={{ fontSize: "0.8125rem", textTransform: "capitalize" }}>{transaction.account}</div></div>
            <div className="col-6"><div className="wm-label">Channel</div><div style={{ fontSize: "0.8125rem" }}>{transaction.channel}</div></div>
            <div className="col-6"><div className="wm-label">Reference</div><div className="wm-num" style={{ fontSize: "0.75rem" }}>{transaction.ref}</div></div>
          </div>
        </div>
      ) : null}
      {tab === "ledger" ? (
        <div className="d-flex flex-column gap-2">
          {[{ side: "Debit", account: positive ? "WORKMO Capital" : `Member wallet · ${transaction.account}`, value: Math.abs(transaction.amountKes) }, { side: "Credit", account: positive ? `Member wallet · ${transaction.account}` : "WORKMO Clearing", value: Math.abs(transaction.amountKes) }].map((row) => (
            <div key={row.side} className="d-flex align-items-center gap-2 p-2 px-3" style={{ border: "1px solid var(--border-subtle)", borderRadius: 10 }}>
              <span className="wm-chip" style={chipStyle(row.side === "Debit" ? "--brand-danger" : "--brand-secondary")}>{row.side}</span>
              <span className="flex-grow-1" style={{ fontSize: "0.8125rem" }}>{row.account}</span>
              <span className="wm-num" style={{ fontWeight: 600 }}>{kes(row.value)}</span>
            </div>
          ))}
          <p className="mb-0 wm-muted" style={{ fontSize: "0.75rem" }}>Balanced double-entry. Ledger refs are immutable — corrections post as new entries.</p>
        </div>
      ) : null}
      {tab === "actions" ? (
        <div className="d-flex flex-column gap-2">
          <Link href="/finance/transactions" className="wm-btn wm-btn--outline wm-btn--sm justify-content-start">Open full transaction list</Link>
          <Link href="/finance/support" className="wm-btn wm-btn--outline wm-btn--sm justify-content-start">Dispute this transaction</Link>
          <Link href="/finance/statements" className="wm-btn wm-btn--outline wm-btn--sm justify-content-start">Add to a statement</Link>
          <Link href="/app/timeline" className="wm-btn wm-btn--ghost wm-btn--sm justify-content-start">See on timeline</Link>
        </div>
      ) : null}
    </Overlay>
  );
}

/* 4 — Advance eligibility wizard (4 steps) */
export function AdvanceWizard({
  open,
  onClose,
  eligibleKes,
  onSubmitted,
}: {
  open: boolean;
  onClose: () => void;
  eligibleKes: number;
  onSubmitted: (transaction: FinanceTransaction) => void;
}) {
  const toast = useToast();
  const [step, setStep] = useState(1);
  const [amount, setAmount] = useState(Math.round(eligibleKes / 2 / 1000) * 1000);
  const [term, setTerm] = useState(2);
  const [reason, setReason] = useState("Rent and transport before my February salary lands.");
  const [pin, setPin] = useState("");
  const [busy, setBusy] = useState(false);
  const instalment = Math.round(amount / term);

  useEffect(() => {
    if (open) {
      setStep(1);
      setAmount(Math.round(eligibleKes / 2 / 1000) * 1000);
      setTerm(2);
      setReason("Rent and transport before my February salary lands.");
      setPin("");
    }
  }, [open, eligibleKes]);

  const submit = async () => {
    setBusy(true);
    try {
      const response = await fetch("/api/finance/move", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "advance", amountKes: amount, source: "WORKMO Treasury", destination: "Virtual account ••4190", note: reason, pinConfirmed: pin.length === 4 }),
      });
      const payload = (await response.json()) as { ok: boolean; transaction?: FinanceTransaction; error?: string };
      if (!payload.ok || !payload.transaction) {
        toast.push(payload.error ?? "Advance request failed.", "warn");
        return;
      }
      onSubmitted(payload.transaction);
      toast.push(`${payload.transaction.ref} recorded — SIMULATED advance, no funds moved.`, "warn");
      setStep(5);
    } catch {
      toast.push("Finance service unavailable.", "warn");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title={step === 5 ? "Advance requested" : "Quick advance"}
      subtitle={step === 5 ? "SIMULATED disbursement" : `Eligible up to ${kes(eligibleKes)} · 0% arrangement fee`}
      eyebrow="Advances · F-5"
      size="lg"
      footer={
        step === 5 ? (
          <>
            <Link href="/finance/advances" className="wm-btn wm-btn--outline wm-btn--sm">Open advances</Link>
            <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={onClose}>Done</button>
          </>
        ) : (
          <>
            {step > 1 ? <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => setStep(step - 1)}>Back</button> : null}
            {step < 4 ? (
              <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => setStep(step + 1)}>Continue <i className="bi bi-arrow-right" aria-hidden="true" /></button>
            ) : (
              <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" disabled={busy || pin.length !== 4} onClick={submit}>{busy ? "Submitting…" : "Request advance"}</button>
            )}
          </>
        )
      }
    >
      {step === 5 ? (
        <div className="wm-card p-3" style={{ background: "rgba(22,163,74,0.08)", borderColor: "rgba(22,163,74,0.3)" }}>
          <div className="wm-label">Advance summary</div>
          <div className="wm-num" style={{ fontSize: "1.25rem", fontWeight: 700 }}>{kes(amount)} over {term} months</div>
          <div className="wm-muted" style={{ fontSize: "0.8125rem" }}>{kes(instalment)} per month · repayable from salary</div>
          <span className="wm-sim-badge mt-2">SIMULATED · NO FUNDS MOVED</span>
        </div>
      ) : (
        <>
          <ol className="d-flex flex-wrap gap-2 list-unstyled mb-3">
            {["Amount", "Term", "Reason", "Confirm"].map((label, index) => (
              <li key={label} className="flex-grow-1">
                <div className="d-flex align-items-center gap-2 p-2 px-3 h-100" style={{ borderRadius: 10, border: `1px solid ${step >= index + 1 ? "var(--brand-accent)" : "var(--border-subtle)"}`, background: step >= index + 1 ? "rgba(255,176,32,0.1)" : "var(--surface-1)", fontSize: "0.75rem", fontWeight: 600 }}>
                  <span className="wm-num d-grid" style={{ width: 20, height: 20, placeItems: "center", borderRadius: 999, fontSize: "0.6875rem", background: step >= index + 1 ? "var(--brand-accent)" : "var(--surface-3)", color: step >= index + 1 ? "var(--text-on-accent)" : "var(--text-secondary)" }}>
                    {step > index + 1 ? "✓" : index + 1}
                  </span>
                  {label}
                </div>
              </li>
            ))}
          </ol>

          {step === 1 ? (
            <div className="d-flex flex-column gap-3">
              <label className="wm-label" htmlFor="adv-amount">Amount (KES)</label>
              <input id="adv-amount" type="number" className="form-control wm-num" style={{ fontSize: "1.125rem" }} value={amount} min={1000} max={eligibleKes} step={1000} onChange={(event) => setAmount(Math.max(0, Math.min(eligibleKes, Number(event.target.value) || 0)))} />
              <input type="range" className="form-range" min={1000} max={eligibleKes} step={1000} value={amount} onChange={(event) => setAmount(Number(event.target.value))} aria-label="Advance amount slider" />
              <div className="d-flex justify-content-between">
                <span className="wm-muted wm-num" style={{ fontSize: "0.75rem" }}>{kes(1000)}</span>
                <span className="wm-num" style={{ fontWeight: 700 }}>{kes(amount)}</span>
                <span className="wm-muted wm-num" style={{ fontSize: "0.75rem" }}>{kes(eligibleKes)}</span>
              </div>
              <div className="wm-card p-3" style={{ background: "var(--surface-2)" }}>
                <div className="wm-label">Why this limit?</div>
                <div style={{ fontSize: "0.8125rem" }}>Salary KES 88,000 verified · 9 clean instalments · no arrears.</div>
              </div>
            </div>
          ) : null}

          {step === 2 ? (
            <div className="d-flex flex-column gap-3">
              <div>
                <span className="wm-label">Repayment term</span>
                <div className="d-flex flex-wrap gap-2 mt-1">
                  {[1, 2, 3].map((value) => (
                    <button key={value} type="button" className={`wm-btn wm-btn--sm ${term === value ? "wm-btn--primary" : "wm-btn--outline"}`} onClick={() => setTerm(value)} aria-pressed={term === value}>
                      {value} month{value > 1 ? "s" : ""} · {kes(Math.round(amount / value))}/mo
                    </button>
                  ))}
                </div>
              </div>
              <div className="wm-card p-3" style={{ background: "var(--surface-2)" }}>
                <div className="wm-label">Schedule preview</div>
                <div className="d-flex flex-column gap-1 mt-1">
                  {Array.from({ length: term }).map((_, index) => (
                    <div key={index} className="d-flex justify-content-between" style={{ fontSize: "0.8125rem" }}>
                      <span className="wm-num">Instalment {index + 1} · {["10 Mar 2025", "10 Apr 2025", "10 May 2025"][index]}</span>
                      <span className="wm-num" style={{ fontWeight: 600 }}>{kes(instalment)}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="d-flex flex-wrap gap-2">
                <span className="wm-chip" style={chipStyle("--brand-secondary")}>0% arrangement fee</span>
                <span className="wm-chip wm-chip--neutral">No early-repayment penalty</span>
              </div>
            </div>
          ) : null}

          {step === 3 ? (
            <div className="d-flex flex-column gap-3">
              <label className="wm-label" htmlFor="adv-reason">What will you use it for? (min 15 characters)</label>
              <textarea id="adv-reason" className="form-control" rows={4} value={reason} onChange={(event) => setReason(event.target.value)} />
              <div className="wm-muted" style={{ fontSize: "0.6875rem" }}>{reason.trim().length}/15 characters</div>
              <div className="d-flex flex-wrap gap-2">
                {["Rent", "Transport", "School fees", "Medical", "Work tools"].map((chip) => (
                  <button key={chip} type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => setReason((current) => `${current} ${chip}.`.trim())}>+ {chip}</button>
                ))}
              </div>
            </div>
          ) : null}

          {step === 4 ? (
            <div className="d-flex flex-column gap-3">
              <div className="wm-card p-3" style={{ background: "var(--surface-2)" }}>
                <div className="wm-label">Review</div>
                <div className="wm-num" style={{ fontSize: "1.25rem", fontWeight: 700 }}>{kes(amount)}</div>
                <div style={{ fontSize: "0.8125rem" }}>{term} months · {kes(instalment)} per month · 0% fee</div>
                <div className="wm-muted mt-1" style={{ fontSize: "0.75rem" }}>{reason}</div>
              </div>
              <label className="wm-label" htmlFor="adv-pin">Wallet PIN (4 digits)</label>
              <input id="adv-pin" type="password" inputMode="numeric" className="form-control wm-num mt-1" style={{ letterSpacing: "0.5em", fontSize: "1.125rem" }} value={pin} maxLength={4} onChange={(event) => setPin(event.target.value.replace(/\D/g, "").slice(0, 4))} />
              <span className="wm-sim-badge">SIMULATED ADVANCE · PIN NOT TRANSMITTED</span>
            </div>
          ) : null}
        </>
      )}
    </Overlay>
  );
}

/* 5 — Alert rule builder */
export function AlertRuleModal({ open, onClose, onSaved }: { open: boolean; onClose: () => void; onSaved: (label: string) => void }) {
  const toast = useToast();
  const [rule, setRule] = useState("Balance below KES 5,000");
  const [threshold, setThreshold] = useState(5000);
  const [channels, setChannels] = useState<string[]>(["In-app", "SMS"]);
  const [active, setActive] = useState(true);

  useEffect(() => {
    if (open) {
      setRule("Balance below KES 5,000");
      setThreshold(5000);
      setChannels(["In-app", "SMS"]);
      setActive(true);
    }
  }, [open]);

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Create an alert rule"
      subtitle="Balance thresholds, large debits and missed instalments."
      eyebrow="Alert rules"
      size="md"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>Cancel</button>
          <button
            type="button"
            className="wm-btn wm-btn--primary wm-btn--sm"
            disabled={channels.length === 0}
            onClick={() => {
              onSaved(rule);
              toast.push(`Alert rule saved: ${rule} (SIMULATED delivery).`, "success");
              onClose();
            }}
          >
            Save rule
          </button>
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        <div>
          <span className="wm-label">Rule type</span>
          <div className="d-flex flex-wrap gap-2 mt-1">
            {["Balance below KES 5,000", "Debit above KES 50,000", "Instalment missed", "Salary credit received", "SOS contribution failed"].map((option) => (
              <button key={option} type="button" className={`wm-btn wm-btn--sm ${rule === option ? "wm-btn--primary" : "wm-btn--outline"}`} onClick={() => setRule(option)} aria-pressed={rule === option}>
                {option}
              </button>
            ))}
          </div>
        </div>
        {rule.startsWith("Balance below") ? (
          <div>
            <label className="wm-label" htmlFor="rule-threshold">Threshold (KES)</label>
            <input id="rule-threshold" type="number" className="form-control mt-1 wm-num" value={threshold} min={500} max={100000} step={500} onChange={(event) => setThreshold(Number(event.target.value) || 0)} />
          </div>
        ) : null}
        <div>
          <span className="wm-label">Notify me via</span>
          <div className="d-flex flex-wrap gap-2 mt-1">
            {["In-app", "SMS", "WhatsApp", "Email", "Push"].map((channel) => (
              <button key={channel} type="button" className={`wm-btn wm-btn--sm ${channels.includes(channel) ? "wm-btn--primary" : "wm-btn--outline"}`} onClick={() => setChannels((current) => (current.includes(channel) ? current.filter((item) => item !== channel) : [...current, channel]))} aria-pressed={channels.includes(channel)}>
                {channel}
              </button>
            ))}
          </div>
        </div>
        <label className="d-flex align-items-center gap-2" style={{ fontSize: "0.8125rem" }}>
          <input type="checkbox" checked={active} onChange={(event) => setActive(event.target.checked)} />
          Rule active immediately
        </label>
        <span className="wm-sim-badge">SIMULATED ALERT RULE</span>
      </div>
    </Overlay>
  );
}

/* 6 — SOS contribution change */
export function SosContributionModal({ open, onClose, onSaved }: { open: boolean; onClose: () => void; onSaved: (amount: number, cadence: string) => void }) {
  const toast = useToast();
  const [amount, setAmount] = useState(1500);
  const [cadence, setCadence] = useState("Monthly · 1st of the month");
  const [source, setSource] = useState("M-Pesa Paybill 400200");

  useEffect(() => {
    if (open) {
      setAmount(1500);
      setCadence("Monthly · 1st of the month");
      setSource("M-Pesa Paybill 400200");
    }
  }, [open]);

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Manage SOS fund contribution"
      subtitle="Contributions keep your full-repatriation coverage active."
      eyebrow="SOS fund · F-11"
      size="md"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>Cancel</button>
          <button
            type="button"
            className="wm-btn wm-btn--primary wm-btn--sm"
            onClick={() => {
              onSaved(amount, cadence);
              toast.push(`Contribution set to ${kes(amount)} · ${cadence} (SIMULATED mandate).`, "warn");
              onClose();
            }}
          >
            Save contribution
          </button>
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        <div>
          <span className="wm-label">Monthly amount</span>
          <div className="d-flex flex-wrap gap-2 mt-1">
            {[500, 1000, 1500, 3000, 5000].map((value) => (
              <button key={value} type="button" className={`wm-btn wm-btn--sm ${amount === value ? "wm-btn--primary" : "wm-btn--outline"}`} onClick={() => setAmount(value)} aria-pressed={amount === value}>
                {kes(value)}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="wm-label" htmlFor="sos-cadence">Cadence</label>
          <select id="sos-cadence" className="form-select mt-1" value={cadence} onChange={(event) => setCadence(event.target.value)}>
            {["Monthly · 1st of the month", "Monthly · 15th", "Every 2 weeks", "Weekly · Monday"].map((option) => <option key={option}>{option}</option>)}
          </select>
        </div>
        <div>
          <label className="wm-label" htmlFor="sos-source">Source</label>
          <select id="sos-source" className="form-select mt-1" value={source} onChange={(event) => setSource(event.target.value)}>
            {["M-Pesa Paybill 400200", "Wallet balance", "Virtual account ••4190", "Equity Paybill 247247"].map((option) => <option key={option}>{option}</option>)}
          </select>
        </div>
        <div className="wm-card p-3" style={{ background: "var(--surface-2)" }}>
          <div className="wm-label">Coverage tier</div>
          <div style={{ fontWeight: 600 }}>Full repatriation · KES 250,000 ceiling</div>
          <div className="wm-muted" style={{ fontSize: "0.75rem" }}>Agent dispatch, flight, safe house, legal and family notification.</div>
        </div>
        <span className="wm-sim-badge">SIMULATED MANDATE</span>
      </div>
    </Overlay>
  );
}

/* 7 — Salary redirect */
export function SalaryRedirectModal({ open, onClose, onSaved }: { open: boolean; onClose: () => void; onSaved: (enabled: boolean) => void }) {
  const toast = useToast();
  const [enabled, setEnabled] = useState(true);
  const [employer, setEmployer] = useState("Al Noor Facilities Co.");

  useEffect(() => {
    if (open) {
      setEnabled(true);
      setEmployer("Al Noor Facilities Co.");
    }
  }, [open]);

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Salary redirect"
      subtitle="Route salary straight into your WORKMO virtual account."
      eyebrow="Virtual account · F-4"
      size="sm"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>Cancel</button>
          <button
            type="button"
            className="wm-btn wm-btn--primary wm-btn--sm"
            onClick={() => {
              onSaved(enabled);
              toast.push(`Salary redirect ${enabled ? "enabled" : "paused"} for ${employer} (SIMULATED).`, "warn");
              onClose();
            }}
          >
            Save redirect
          </button>
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        <div className="d-flex flex-wrap gap-2">
          {[true, false].map((value) => (
            <button key={String(value)} type="button" className={`wm-btn wm-btn--sm ${enabled === value ? "wm-btn--primary" : "wm-btn--outline"}`} onClick={() => setEnabled(value)} aria-pressed={enabled === value}>
              {value ? "Redirect enabled" : "Redirect paused"}
            </button>
          ))}
        </div>
        <div>
          <label className="wm-label" htmlFor="redirect-employer">Employer</label>
          <select id="redirect-employer" className="form-select mt-1" value={employer} onChange={(event) => setEmployer(event.target.value)}>
            {["Al Noor Facilities Co.", "Mombasa Port Logistics", "Sakura Precision Works K.K."].map((option) => <option key={option}>{option}</option>)}
          </select>
        </div>
        <div className="wm-card p-3" style={{ background: "var(--surface-2)" }}>
          <div className="wm-label">Destination</div>
          <div className="wm-num" style={{ fontWeight: 600 }}>Equity Bank · 2201 •••• •••• 4190</div>
          <div className="wm-muted" style={{ fontSize: "0.75rem" }}>Repayments collect from this balance automatically.</div>
        </div>
        <span className="wm-sim-badge">SIMULATED PAYROLL CHANGE</span>
      </div>
    </Overlay>
  );
}

/* 8 — Limits & caps */
export function LimitsModal({ open, onClose, onSaved }: { open: boolean; onClose: () => void; onSaved: (daily: number) => void }) {
  const toast = useToast();
  const [daily, setDaily] = useState(150000);
  const [whitelist, setWhitelist] = useState(true);

  useEffect(() => {
    if (open) {
      setDaily(150000);
      setWhitelist(true);
    }
  }, [open]);

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Limits & controls"
      subtitle="Per-transaction and daily caps for your wallet."
      eyebrow="Wallet controls"
      size="sm"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>Cancel</button>
          <button
            type="button"
            className="wm-btn wm-btn--primary wm-btn--sm"
            onClick={() => {
              onSaved(daily);
              toast.push(`Daily transfer cap set to ${kes(daily)} (SIMULATED).`, "success");
              onClose();
            }}
          >
            Save limits
          </button>
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        <div>
          <label className="wm-label" htmlFor="limit-daily">Daily transfer cap (KES)</label>
          <input id="limit-daily" type="number" className="form-control mt-1 wm-num" value={daily} min={10000} max={500000} step={10000} onChange={(event) => setDaily(Number(event.target.value) || 0)} />
          <div className="wm-muted mt-1" style={{ fontSize: "0.6875rem" }}>Standard cap KES 150,000 · raised caps need admin review.</div>
        </div>
        <label className="d-flex align-items-start gap-2" style={{ fontSize: "0.8125rem" }}>
          <input type="checkbox" className="mt-1" checked={whitelist} onChange={(event) => setWhitelist(event.target.checked)} />
          Enforce my withdrawal whitelist — payouts only to linked and verified accounts.
        </label>
        <div className="wm-card p-3" style={{ background: "var(--surface-2)" }}>
          <div className="wm-label">Monthly usage</div>
          <div className="wm-num" style={{ fontWeight: 600 }}>KES 63,450 of KES 500,000</div>
          <div className="wm-muted" style={{ fontSize: "0.75rem" }}>Resets on the 1st of each month.</div>
        </div>
      </div>
    </Overlay>
  );
}

/* 9 — Statement generator */
export function StatementModal({ open, onClose, onGenerated }: { open: boolean; onClose: () => void; onGenerated: (ref: string) => void }) {
  const toast = useToast();
  const [account, setAccount] = useState("Wallet");
  const [period, setPeriod] = useState("January 2025");
  const [format, setFormat] = useState("PDF");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      setAccount("Wallet");
      setPeriod("January 2025");
      setFormat("PDF");
    }
  }, [open]);

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Generate a statement"
      subtitle="Opening balance → activity → closing balance, broker-verified where possible."
      eyebrow="Statements · F-10"
      size="md"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>Cancel</button>
          <button
            type="button"
            className="wm-btn wm-btn--primary wm-btn--sm"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              await new Promise((resolve) => setTimeout(resolve, 700));
              const ref = `WM-STM-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 899)}`;
              onGenerated(ref);
              toast.push(`${ref} queued for ${account} · ${period} (${format}). SIMULATED file.`, "warn");
              setBusy(false);
              onClose();
            }}
          >
            {busy ? "Generating…" : "Generate statement"}
          </button>
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        <div>
          <label className="wm-label" htmlFor="stm-account">Account</label>
          <select id="stm-account" className="form-select mt-1" value={account} onChange={(event) => setAccount(event.target.value)}>
            {["Wallet", "Virtual account ••4190", "Loan WM-LON-2025-00123", "SOS fund", "All accounts"].map((option) => <option key={option}>{option}</option>)}
          </select>
        </div>
        <div className="row g-2">
          <div className="col-6">
            <label className="wm-label" htmlFor="stm-period">Period</label>
            <select id="stm-period" className="form-select mt-1" value={period} onChange={(event) => setPeriod(event.target.value)}>
              {["January 2025", "December 2024", "Q4 2024", "Year 2024", "Year-to-date 2025"].map((option) => <option key={option}>{option}</option>)}
            </select>
          </div>
          <div className="col-6">
            <label className="wm-label" htmlFor="stm-format">Format</label>
            <select id="stm-format" className="form-select mt-1" value={format} onChange={(event) => setFormat(event.target.value)}>
              {["PDF", "XLSX", "CSV"].map((option) => <option key={option}>{option}</option>)}
            </select>
          </div>
        </div>
        <div className="wm-card p-3" style={{ background: "var(--surface-2)" }}>
          <div className="wm-label">Included</div>
          <div className="d-flex flex-wrap gap-1 mt-1">
            {["Opening balance", "Deposits", "Withdrawals", "Repayments", "Fees", "Closing balance", "Broker verification"].map((item) => (
              <span key={item} className="wm-chip wm-chip--neutral">{item}</span>
            ))}
          </div>
        </div>
        <span className="wm-sim-badge">SIMULATED GENERATION</span>
      </div>
    </Overlay>
  );
}

/* 10 — Alert detail */
export function AlertDetailModal({ open, onClose, alert }: { open: boolean; onClose: () => void; alert: FinanceAlert | null }) {
  if (!alert) return null;
  return (
    <Overlay
      open={open}
      onClose={onClose}
      title={alert.title}
      subtitle={`${alert.at} · ${alert.priority}`}
      eyebrow="Finance alert"
      size="sm"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>Close</button>
          <Link href={alert.href} className="wm-btn wm-btn--primary wm-btn--sm">{alert.actionLabel}<i className="bi bi-arrow-right" aria-hidden="true" /></Link>
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        <div className="d-flex flex-wrap gap-2">
          <span className="wm-chip wm-chip--dot" style={chipStyle(alert.priority === "warning" ? "--brand-warning" : alert.priority === "positive" ? "--brand-secondary" : alert.priority === "critical" ? "--brand-danger" : "--brand-info")}>{alert.priority}</span>
          <span className="wm-chip wm-chip--neutral">{alert.kind.replace("-", " ")}</span>
          {alert.amountKes ? <span className="wm-chip" style={chipStyle("--brand-accent")}>{kes(alert.amountKes)}</span> : null}
        </div>
        <p className="mb-0" style={{ fontSize: "0.875rem" }}>{alert.body}</p>
      </div>
    </Overlay>
  );
}

/* 11 — Ask finance */
export function AskFinanceModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const toast = useToast();
  const [topic, setTopic] = useState("Repayment");
  const [message, setMessage] = useState("");
  const [sent, setSent] = useState(false);

  useEffect(() => {
    if (open) {
      setTopic("Repayment");
      setMessage("");
      setSent(false);
    }
  }, [open]);

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title={sent ? "Message queued" : "Message the finance officer"}
      subtitle={sent ? "A finance officer replies within one working day" : "Replies appear in your finance thread"}
      eyebrow="Finance comms · F-13"
      size="sm"
      footer={
        sent ? (
          <>
            <Link href="/finance/communications" className="wm-btn wm-btn--outline wm-btn--sm">Open finance thread</Link>
            <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={onClose}>Done</button>
          </>
        ) : (
          <>
            <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>Cancel</button>
            <button
              type="button"
              className="wm-btn wm-btn--primary wm-btn--sm"
              disabled={message.trim().length < 10}
              onClick={() => {
                setSent(true);
                toast.push("Message queued to the finance officer (SIMULATED — nothing was sent).", "warn");
              }}
            >
              Send message
            </button>
          </>
        )
      }
    >
      {sent ? (
        <div className="wm-card p-3" style={{ background: "rgba(21,101,216,0.06)" }}>
          <div className="wm-label">Case opened</div>
          <div className="wm-num" style={{ fontWeight: 700 }}>WM-FIN-{new Date().getFullYear()}-{Math.floor(100 + Math.random() * 899)}</div>
          <p className="mb-0 mt-1" style={{ fontSize: "0.8125rem" }}>{message}</p>
        </div>
      ) : (
        <div className="d-flex flex-column gap-3">
          <div>
            <span className="wm-label">Topic</span>
            <div className="d-flex flex-wrap gap-2 mt-1">
              {["Repayment", "Wallet", "Advances", "Statement", "Dispute", "Limits"].map((option) => (
                <button key={option} type="button" className={`wm-btn wm-btn--sm ${topic === option ? "wm-btn--primary" : "wm-btn--outline"}`} onClick={() => setTopic(option)} aria-pressed={topic === option}>
                  {option}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="wm-label" htmlFor="ask-fin-message">Message (min 10 characters)</label>
            <textarea id="ask-fin-message" className="form-control mt-1" rows={4} value={message} onChange={(event) => setMessage(event.target.value)} placeholder="e.g. Can I move my February collection date to the 12th?" />
          </div>
          <div className="d-flex flex-wrap gap-2">
            {["Change collection date", "Explain a fee", "Restructure repayment"].map((chip) => (
              <button key={chip} type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => setMessage(chip)}>+ {chip}</button>
            ))}
          </div>
          <span className="wm-sim-badge">SIMULATED MESSAGE</span>
        </div>
      )}
    </Overlay>
  );
}

/* 12 — Export modal */
export function FinanceExportModal({ open, onClose, onExported }: { open: boolean; onClose: () => void; onExported: (ref: string) => void }) {
  const toast = useToast();
  const [scope, setScope] = useState<string[]>(["Transactions", "Loans"]);
  const [format, setFormat] = useState("CSV");
  const options = ["Transactions", "Loans", "SOS fund", "Wallet", "Virtual account", "Advances", "Alerts"];

  useEffect(() => {
    if (open) {
      setScope(["Transactions", "Loans"]);
      setFormat("CSV");
    }
  }, [open]);

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Export finance data"
      subtitle="Download a copy of your financial records."
      eyebrow="Export"
      size="sm"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>Cancel</button>
          <button
            type="button"
            className="wm-btn wm-btn--primary wm-btn--sm"
            disabled={scope.length === 0}
            onClick={() => {
              const ref = `WM-EXP-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 899)}`;
              onExported(ref);
              toast.push(`SIMULATED export ${ref} (${format}) · ${scope.length} section(s). No file was created.`, "warn");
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
          <span className="wm-label">Include</span>
          <div className="d-flex flex-wrap gap-2 mt-1">
            {options.map((option) => (
              <button key={option} type="button" className={`wm-btn wm-btn--sm ${scope.includes(option) ? "wm-btn--primary" : "wm-btn--outline"}`} onClick={() => setScope((current) => (current.includes(option) ? current.filter((item) => item !== option) : [...current, option]))} aria-pressed={scope.includes(option)}>
                {option}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="wm-label" htmlFor="exp-format">Format</label>
          <select id="exp-format" className="form-select mt-1" value={format} onChange={(event) => setFormat(event.target.value)}>
            {["CSV", "XLSX", "PDF", "JSON"].map((option) => <option key={option}>{option}</option>)}
          </select>
        </div>
        <span className="wm-sim-badge">SIMULATED EXPORT</span>
      </div>
    </Overlay>
  );
}

/* 13 — Payee shortcut (Pay modal) */
export function PayModal({ open, onClose, onSubmitted }: { open: boolean; onClose: () => void; onSubmitted: (transaction: FinanceTransaction) => void }) {
  const toast = useToast();
  const [payee, setPayee] = useState("King's Supermarket · Till 884122");
  const [amount, setAmount] = useState(2500);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      setPayee("King's Supermarket · Till 884122");
      setAmount(2500);
    }
  }, [open]);

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Pay from wallet"
      subtitle="Bills, merchants, members and airtime."
      eyebrow="Pay · F-9"
      size="sm"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>Cancel</button>
          <button
            type="button"
            className="wm-btn wm-btn--primary wm-btn--sm"
            disabled={busy || amount < 10}
            onClick={async () => {
              setBusy(true);
              try {
                const response = await fetch("/api/finance/move", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ kind: "transfer", amountKes: amount, source: "Wallet", destination: payee, note: "Payment from wallet", pinConfirmed: true }),
                });
                const payload = (await response.json()) as { ok: boolean; transaction?: FinanceTransaction };
                if (payload.ok && payload.transaction) {
                  onSubmitted(payload.transaction);
                  toast.push(`${payload.transaction.ref} recorded — SIMULATED payment.`, "warn");
                  onClose();
                } else {
                  toast.push("Payment could not be processed.", "warn");
                }
              } finally {
                setBusy(false);
              }
            }}
          >
            {busy ? "Processing…" : `Pay ${kes(amount)}`}
          </button>
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        <div>
          <label className="wm-label" htmlFor="pay-payee">Payee</label>
          <select id="pay-payee" className="form-select mt-1" value={payee} onChange={(event) => setPayee(event.target.value)}>
            {["King's Supermarket · Till 884122", "KPLC Paybill 444400", "Safaricom Airtime", "Faith Chebet · member", "WORKMO Service Desk"].map((option) => <option key={option}>{option}</option>)}
          </select>
        </div>
        <div>
          <label className="wm-label" htmlFor="pay-amount">Amount (KES)</label>
          <input id="pay-amount" type="number" className="form-control mt-1 wm-num" value={amount} min={10} max={50000} onChange={(event) => setAmount(Number(event.target.value) || 0)} />
        </div>
        <div className="d-flex flex-wrap gap-2">
          {[500, 1000, 2500, 5000].map((value) => (
            <button key={value} type="button" className={`wm-btn wm-btn--sm ${amount === value ? "wm-btn--primary" : "wm-btn--outline"}`} onClick={() => setAmount(value)}>{kes(value)}</button>
          ))}
        </div>
        <span className="wm-sim-badge">SIMULATED PAYMENT</span>
      </div>
    </Overlay>
  );
}
