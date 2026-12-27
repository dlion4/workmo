"use client";

import Link from "@/compat/link";
import { useEffect, useState } from "react";
import { Overlay } from "@/job-dashboard/components/ui/overlay";
import { useToast } from "@/job-dashboard/components/ui/toast";
import { chipStyle, kes } from "@/job-dashboard/lib/format";
import type {
  LinkedDestination,
  SalaryMandate,
  VirtualActivity,
  VirtualAuditEntry,
  VirtualStatement,
} from "@/job-dashboard/data/virtual-account";

const statusTone = (status: string) =>
  status === "confirmed" || status === "ready" || status === "active"
    ? "--brand-secondary"
    : status === "pending" || status === "awaiting-employer" || status === "generating"
      ? "--brand-warning"
      : status === "paused"
        ? "--app-saved"
        : "--brand-danger";

/* 1 — Reveal full account number (2FA-gated) */
export function RevealAccountModal({
  open,
  onClose,
  masked,
  onRevealed,
}: {
  open: boolean;
  onClose: () => void;
  masked: string;
  onRevealed: (fullNumber: string, audit: VirtualAuditEntry) => void;
}) {
  const toast = useToast();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) setCode("");
  }, [open]);

  const submit = async () => {
    setBusy(true);
    try {
      const response = await fetch("/api/finance/account/reveal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ twoFactorCode: code }),
      });
      const payload = (await response.json()) as { ok: boolean; accountNoFull?: string; audit?: VirtualAuditEntry; error?: string };
      if (!payload.ok || !payload.accountNoFull || !payload.audit) {
        toast.push(payload.error ?? "2FA verification failed.", "warn");
        return;
      }
      onRevealed(payload.accountNoFull, payload.audit);
      toast.push("Account number revealed and audit-logged.", "success");
      onClose();
    } catch {
      toast.push("Could not verify 2FA right now.", "warn");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Reveal virtual account number"
      subtitle={`Currently masked as ${masked} · 2FA required`}
      eyebrow="Security check"
      size="sm"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>Cancel</button>
          <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" disabled={busy || code.length !== 6} onClick={submit}>
            {busy ? "Verifying…" : "Reveal number"}
          </button>
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        <div className="wm-card p-3" style={{ background: "var(--surface-2)" }}>
          <div className="wm-label">Why 2FA?</div>
          <p className="mb-0" style={{ fontSize: "0.8125rem" }}>Every full-number reveal is logged with timestamp and device.</p>
        </div>
        <div>
          <label className="wm-label" htmlFor="reveal-2fa">6-digit authenticator / OTP code</label>
          <input
            id="reveal-2fa"
            className="form-control mt-1 wm-num"
            style={{ letterSpacing: "0.35em", fontSize: "1.125rem" }}
            maxLength={6}
            value={code}
            onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
            placeholder="482913"
          />
        </div>
        <button type="button" className="wm-btn wm-btn--outline wm-btn--sm align-self-start" onClick={() => setCode("482913")}>
          <i className="bi bi-magic" aria-hidden="true" />
          Fill demo 2FA
        </button>
        <span className="wm-sim-badge align-self-start">SIMULATED 2FA · ANY 6 DIGITS WORK</span>
      </div>
    </Overlay>
  );
}

/* 2 — QR Deposit Modal */
export function QrDepositModal({
  open,
  onClose,
  bankName,
  holder,
  accountNo,
  paybill,
  onCopy,
  onSimulateDeposit,
}: {
  open: boolean;
  onClose: () => void;
  bankName: string;
  holder: string;
  accountNo: string;
  paybill: string;
  onCopy: (label: string, val: string) => void;
  onSimulateDeposit: () => void;
}) {
  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="QR deposit details"
      subtitle={`${bankName} · ${holder}`}
      eyebrow="Send money here"
      size="sm"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={onSimulateDeposit}>
            <i className="bi bi-lightning-charge" aria-hidden="true" />
            Test credit
          </button>
          <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={onClose}>Done</button>
        </>
      }
    >
      <div className="d-flex flex-column align-items-center gap-3">
        <div className="p-3" style={{ background: "var(--surface-1)", border: "1px solid var(--border-strong)", borderRadius: 14 }}>
          <svg width="164" height="164" viewBox="0 0 164 164" role="img" aria-label="WORKMO virtual account deposit QR code">
            {Array.from({ length: 81 }).map((_, idx) => {
              const col = idx % 9;
              const row = Math.floor(idx / 9);
              const corner = (col < 3 && row < 3) || (col > 5 && row < 3) || (col < 3 && row > 5);
              const filled = corner ? (col !== 1 || row !== 1) && (col !== 7 || row !== 1) && (col !== 1 || row !== 7) : (idx * 5 + row * 3 + col) % 2 === 0;
              return filled ? <rect key={idx} x={col * 17 + 6} y={row * 17 + 6} width="14" height="14" rx="2" fill="var(--brand-navy)" /> : null;
            })}
          </svg>
        </div>
        <div className="w-100 d-flex flex-column gap-2">
          <div className="d-flex align-items-center justify-content-between p-2 px-3" style={{ background: "var(--surface-2)", borderRadius: 10 }}>
            <div>
              <div className="wm-label">Paybill</div>
              <div className="wm-num" style={{ fontWeight: 700 }}>{paybill}</div>
            </div>
            <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => onCopy("Paybill", paybill)}>Copy</button>
          </div>
          <div className="d-flex align-items-center justify-content-between p-2 px-3" style={{ background: "var(--surface-2)", borderRadius: 10 }}>
            <div>
              <div className="wm-label">Account number</div>
              <div className="wm-num" style={{ fontWeight: 700 }}>{accountNo}</div>
            </div>
            <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => onCopy("Account no", accountNo)}>Copy</button>
          </div>
        </div>
        <span className="wm-sim-badge">SIMULATED QR PAYLOAD · TEST DEPOSITS ONLY</span>
      </div>
    </Overlay>
  );
}

/* 3 — Simulate Inbound Deposit Modal */
export function SimulateDepositModal({
  open,
  onClose,
  currentBalanceKes,
  onCredited,
}: {
  open: boolean;
  onClose: () => void;
  currentBalanceKes: number;
  onCredited: (activity: VirtualActivity, newBalanceKes: number, audit: VirtualAuditEntry) => void;
}) {
  const toast = useToast();
  const [rail, setRail] = useState<"M-Pesa" | "EFT" | "Payroll">("M-Pesa");
  const [amount, setAmount] = useState(5000);
  const [sender, setSender] = useState("M-Pesa ••••072");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      setRail("M-Pesa");
      setAmount(5000);
      setSender("M-Pesa ••••072");
    }
  }, [open]);

  const submit = async () => {
    setBusy(true);
    try {
      const response = await fetch("/api/finance/account/deposit-sim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rail, amountKes: amount, sender, currentBalanceKes }),
      });
      const payload = (await response.json()) as {
        ok: boolean;
        activity?: VirtualActivity;
        newBalanceKes?: number;
        audit?: VirtualAuditEntry;
        error?: string;
      };
      if (!payload.ok || !payload.activity || typeof payload.newBalanceKes !== "number" || !payload.audit) {
        toast.push(payload.error ?? "Could not simulate credit.", "warn");
        return;
      }
      onCredited(payload.activity, payload.newBalanceKes, payload.audit);
      toast.push(`SIMULATED +${kes(amount)} credited via ${rail}.`, "success");
      onClose();
    } catch {
      toast.push("Virtual account service unavailable.", "warn");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Simulate inbound credit"
      subtitle="Test M-Pesa, bank EFT or payroll credit into your virtual account."
      eyebrow="SIMULATED rail"
      size="sm"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>Cancel</button>
          <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" disabled={busy || amount < 100} onClick={submit}>
            {busy ? "Crediting…" : `Credit ${kes(amount)}`}
          </button>
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        <div>
          <span className="wm-label">Inbound rail</span>
          <div className="d-flex flex-wrap gap-2 mt-1">
            {(["M-Pesa", "EFT", "Payroll"] as const).map((option) => (
              <button
                key={option}
                type="button"
                className={`wm-btn wm-btn--sm ${rail === option ? "wm-btn--primary" : "wm-btn--outline"}`}
                onClick={() => {
                  setRail(option);
                  setSender(option === "Payroll" ? "Al Noor Facilities Co." : option === "EFT" ? "Equity Bank ••••4412" : "M-Pesa ••••072");
                }}
              >
                {option}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="wm-label" htmlFor="sim-dep-amt">Amount (KES)</label>
          <input id="sim-dep-amt" type="number" className="form-control mt-1 wm-num" min={100} max={500000} value={amount} onChange={(e) => setAmount(Number(e.target.value) || 0)} />
        </div>
        <div className="d-flex flex-wrap gap-2">
          {[1500, 5000, 15000, 44000].map((v) => (
            <button key={v} type="button" className={`wm-btn wm-btn--sm ${amount === v ? "wm-btn--primary" : "wm-btn--outline"}`} onClick={() => setAmount(v)}>{kes(v)}</button>
          ))}
        </div>
        <div>
          <label className="wm-label" htmlFor="sim-dep-sender">Sender</label>
          <input id="sim-dep-sender" className="form-control mt-1" value={sender} onChange={(e) => setSender(e.target.value)} />
        </div>
        <span className="wm-sim-badge">SIMULATED CREDIT · NO REAL FUNDS MOVED</span>
      </div>
    </Overlay>
  );
}

/* 4 — Transfer Out 4-Step Wizard */
export function TransferOutWizard({
  open,
  onClose,
  balanceKes,
  dailyCapKes,
  destinations,
  initialDestination,
  onTransferred,
}: {
  open: boolean;
  onClose: () => void;
  balanceKes: number;
  dailyCapKes: number;
  destinations: LinkedDestination[];
  initialDestination?: LinkedDestination | null;
  onTransferred: (activity: VirtualActivity, newBalanceKes: number, audit: VirtualAuditEntry) => void;
}) {
  const toast = useToast();
  const [step, setStep] = useState(1);
  const [destType, setDestType] = useState<"mpesa" | "bank" | "wallet" | "linked">("mpesa");
  const [destLabel, setDestLabel] = useState("Primary M-Pesa (+254 7•• ••• •78)");
  const [amount, setAmount] = useState(5000);
  const [reason, setReason] = useState("Family support transfer to Bungoma.");
  const [pin, setPin] = useState("");
  const [twoFa, setTwoFa] = useState("");
  const [busy, setBusy] = useState(false);
  const [doneActivity, setDoneActivity] = useState<VirtualActivity | null>(null);

  useEffect(() => {
    if (open) {
      setStep(1);
      setDoneActivity(null);
      setAmount(Math.min(5000, Math.max(500, balanceKes)));
      setReason("Family support transfer to Bungoma.");
      setPin("");
      setTwoFa("");
      if (initialDestination) {
        setDestType(initialDestination.type === "airtel" ? "linked" : initialDestination.type);
        setDestLabel(`${initialDestination.label} (${initialDestination.masked})`);
      } else {
        setDestType("mpesa");
        setDestLabel("Primary M-Pesa (+254 7•• ••• •78)");
      }
    }
  }, [open, balanceKes, initialDestination]);

  const maxAllowed = Math.min(balanceKes, dailyCapKes);

  const submit = async () => {
    setBusy(true);
    try {
      const response = await fetch("/api/finance/account/transfer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          destinationType: destType,
          destinationLabel: destLabel,
          amountKes: amount,
          reason,
          pinConfirmed: pin.length === 4,
          twoFactorCode: twoFa,
          currentBalanceKes: balanceKes,
        }),
      });
      const payload = (await response.json()) as {
        ok: boolean;
        activity?: VirtualActivity;
        newBalanceKes?: number;
        audit?: VirtualAuditEntry;
        error?: string;
      };
      if (!payload.ok || !payload.activity || typeof payload.newBalanceKes !== "number" || !payload.audit) {
        toast.push(payload.error ?? "Transfer failed.", "warn");
        return;
      }
      setDoneActivity(payload.activity);
      onTransferred(payload.activity, payload.newBalanceKes, payload.audit);
      toast.push(`${payload.activity.ref} sent (SIMULATED rail).`, "warn");
      setStep(5);
    } catch {
      toast.push("Transfer service unavailable.", "warn");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title={doneActivity ? "Transfer recorded" : "Transfer out from virtual account"}
      subtitle={doneActivity ? `${doneActivity.ref} · ${kes(Math.abs(doneActivity.amountKes))}` : `Available ${kes(balanceKes)} · daily cap ${kes(dailyCapKes)}`}
      eyebrow="S4 · Transfer out"
      size="lg"
      footer={
        doneActivity ? (
          <>
            <Link href="/finance/transactions" className="wm-btn wm-btn--outline wm-btn--sm">View in F-2</Link>
            <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={onClose}>Done</button>
          </>
        ) : (
          <>
            {step > 1 ? <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => setStep(step - 1)}>Back</button> : null}
            {step < 4 ? (
              <button
                type="button"
                className="wm-btn wm-btn--primary wm-btn--sm"
                disabled={step === 2 && (amount < 100 || amount > maxAllowed || reason.trim().length < 5)}
                onClick={() => setStep(step + 1)}
              >
                Continue <i className="bi bi-arrow-right" aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                className="wm-btn wm-btn--primary wm-btn--sm"
                disabled={busy || pin.length !== 4 || twoFa.length !== 6}
                onClick={submit}
              >
                {busy ? "Sending…" : `Transfer ${kes(amount)}`}
              </button>
            )}
          </>
        )
      }
    >
      {doneActivity ? (
        <div className="d-flex flex-column gap-3">
          <div className="wm-card p-3" style={{ background: "rgba(22,163,74,0.08)", borderColor: "rgba(22,163,74,0.3)" }}>
            <div className="wm-label">Ledger entry posted</div>
            <div className="wm-num" style={{ fontSize: "1.25rem", fontWeight: 700 }}>{kes(Math.abs(doneActivity.amountKes))}</div>
            <div className="wm-muted" style={{ fontSize: "0.8125rem" }}>To {doneActivity.counterparty} · New balance {kes(doneActivity.balanceAfterKes)}</div>
          </div>
          <span className="wm-sim-badge">SIMULATED TRANSFER · NO REAL FUNDS MOVED</span>
        </div>
      ) : (
        <>
          <ol className="d-flex flex-wrap gap-2 list-unstyled mb-3">
            {["Destination", "Amount & reason", "Review", "2FA & PIN"].map((label, index) => (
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
              <div className="d-flex flex-wrap gap-2">
                {([
                  { key: "mpesa", label: "M-Pesa", icon: "bi-phone" },
                  { key: "bank", label: "Bank EFT", icon: "bi-bank" },
                  { key: "wallet", label: "Workmo Wallet", icon: "bi-wallet2" },
                  { key: "linked", label: "Linked account", icon: "bi-link-45deg" },
                ] as const).map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    className={`wm-btn wm-btn--sm ${destType === opt.key ? "wm-btn--primary" : "wm-btn--outline"}`}
                    onClick={() => {
                      setDestType(opt.key);
                      const first = destinations.find((d) => (opt.key === "linked" ? d.verified : d.type === opt.key));
                      if (first) setDestLabel(`${first.label} (${first.masked})`);
                    }}
                  >
                    <i className={`bi ${opt.icon}`} aria-hidden="true" />
                    {opt.label}
                  </button>
                ))}
              </div>
              <div>
                <label className="wm-label" htmlFor="va-dest">Saved destination</label>
                <select id="va-dest" className="form-select mt-1" value={destLabel} onChange={(e) => setDestLabel(e.target.value)}>
                  {destinations.filter((d) => d.verified).map((d) => (
                    <option key={d.id} value={`${d.label} (${d.masked})`}>
                      {d.label} · {d.masked} ({d.holder})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          ) : null}

          {step === 2 ? (
            <div className="d-flex flex-column gap-3">
              <div>
                <label className="wm-label" htmlFor="va-amt">Amount (KES 100 – {kes(maxAllowed)})</label>
                <input id="va-amt" type="number" className="form-control mt-1 wm-num" value={amount} min={100} max={maxAllowed} onChange={(e) => setAmount(Math.max(0, Number(e.target.value) || 0))} />
                <div className="d-flex flex-wrap gap-2 mt-2">
                  {[1000, 5000, 10000, maxAllowed].map((v) => (
                    <button key={v} type="button" className={`wm-btn wm-btn--sm ${amount === v ? "wm-btn--primary" : "wm-btn--outline"}`} onClick={() => setAmount(v)}>
                      {v === maxAllowed ? `Max ${kes(v)}` : kes(v)}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="wm-label" htmlFor="va-reason">Reason</label>
                <input id="va-reason" className="form-control mt-1" value={reason} onChange={(e) => setReason(e.target.value)} />
              </div>
            </div>
          ) : null}

          {step === 3 ? (
            <div className="d-flex flex-column gap-2">
              <div className="wm-card p-3" style={{ background: "var(--surface-2)" }}>
                <div className="wm-label">Transfer summary</div>
                <div className="wm-num" style={{ fontSize: "1.35rem", fontWeight: 700 }}>{kes(amount)}</div>
                <div style={{ fontSize: "0.8125rem" }}>From Virtual Account ••4190 → {destLabel}</div>
                <div className="wm-muted mt-1" style={{ fontSize: "0.75rem" }}>Reason: {reason}</div>
                <div className="wm-num mt-1" style={{ fontSize: "0.75rem" }}>Remaining balance: {kes(Math.max(0, balanceKes - amount))}</div>
              </div>
            </div>
          ) : null}

          {step === 4 ? (
            <div className="d-flex flex-column gap-3">
              <div className="row g-2">
                <div className="col-12 col-sm-6">
                  <label className="wm-label" htmlFor="va-pin">Wallet PIN (4 digits)</label>
                  <input id="va-pin" type="password" inputMode="numeric" className="form-control mt-1 wm-num" style={{ letterSpacing: "0.45em" }} maxLength={4} value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 4))} />
                </div>
                <div className="col-12 col-sm-6">
                  <label className="wm-label" htmlFor="va-2fa">2FA code (6 digits)</label>
                  <input id="va-2fa" className="form-control mt-1 wm-num" style={{ letterSpacing: "0.3em" }} maxLength={6} value={twoFa} onChange={(e) => setTwoFa(e.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="482913" />
                </div>
              </div>
              <button type="button" className="wm-btn wm-btn--outline wm-btn--sm align-self-start" onClick={() => { setPin("2468"); setTwoFa("482913"); }}>
                <i className="bi bi-magic" aria-hidden="true" />
                Fill demo PIN &amp; 2FA
              </button>
              <span className="wm-sim-badge align-self-start">SIMULATED RAIL · PIN VALIDATED IN BROWSER</span>
            </div>
          ) : null}
        </>
      )}
    </Overlay>
  );
}

/* 5 — Salary Redirect 3-Step Wizard */
export function SalaryRedirectWizard({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: (mandate: SalaryMandate, audit: VirtualAuditEntry) => void;
}) {
  const toast = useToast();
  const [step, setStep] = useState(1);
  const [employer, setEmployer] = useState("Emirates Hospitality Group");
  const [country, setCountry] = useState("UAE");
  const [role, setRole] = useState("Front Desk Agent");
  const [sharePct, setSharePct] = useState(75);
  const [expectedKes, setExpectedKes] = useState(86000);
  const [payday, setPayday] = useState("28th monthly");
  const [autoRepay, setAutoRepay] = useState(true);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      setStep(1);
      setEmployer("Emirates Hospitality Group");
      setCountry("UAE");
      setRole("Front Desk Agent");
      setSharePct(75);
      setExpectedKes(86000);
      setPayday("28th monthly");
      setAutoRepay(true);
    }
  }, [open]);

  const submit = async () => {
    setBusy(true);
    try {
      const response = await fetch("/api/finance/account/salary-redirect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ employer, country, role, sharePct, expectedKes, payday, autoRepay }),
      });
      const payload = (await response.json()) as { ok: boolean; mandate?: SalaryMandate; audit?: VirtualAuditEntry; error?: string };
      if (!payload.ok || !payload.mandate || !payload.audit) {
        toast.push(payload.error ?? "Could not create salary mandate.", "warn");
        return;
      }
      onCreated(payload.mandate, payload.audit);
      toast.push(`${payload.mandate.ref} sent for employer confirmation (SIMULATED).`, "success");
      onClose();
    } catch {
      toast.push("Salary redirect service unavailable.", "warn");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Set up salary redirect"
      subtitle="Route employer payroll into your WORKMO virtual account."
      eyebrow="S5 · Salary redirect"
      size="md"
      footer={
        <>
          {step > 1 ? <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => setStep(step - 1)}>Back</button> : null}
          {step < 3 ? (
            <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => setStep(step + 1)}>Continue <i className="bi bi-arrow-right" aria-hidden="true" /></button>
          ) : (
            <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" disabled={busy} onClick={submit}>{busy ? "Submitting…" : "Send to employer"}</button>
          )}
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        {step === 1 ? (
          <>
            <div>
              <label className="wm-label" htmlFor="sr-emp">Employer</label>
              <select
                id="sr-emp"
                className="form-select mt-1"
                value={employer}
                onChange={(e) => {
                  const val = e.target.value;
                  setEmployer(val);
                  if (val.includes("Emirates")) { setCountry("UAE"); setRole("Front Desk Agent"); setExpectedKes(86000); }
                  else if (val.includes("NordCare")) { setCountry("Germany"); setRole("Care Assistant"); setExpectedKes(184000); }
                  else { setCountry("Saudi Arabia"); setRole("Facilities Technician"); setExpectedKes(95000); }
                }}
              >
                <option>Emirates Hospitality Group</option>
                <option>NordCare Health GmbH</option>
                <option>Al Noor Facilities Co.</option>
              </select>
            </div>
            <div className="row g-2">
              <div className="col-6"><div className="wm-label">Country</div><div style={{ fontSize: "0.875rem", fontWeight: 600 }}>{country}</div></div>
              <div className="col-6"><div className="wm-label">Role</div><div style={{ fontSize: "0.875rem", fontWeight: 600 }}>{role}</div></div>
            </div>
          </>
        ) : null}
        {step === 2 ? (
          <>
            <div>
              <label className="wm-label" htmlFor="sr-pct">Salary share routed here ({sharePct}%)</label>
              <input id="sr-pct" type="range" className="form-range mt-1" min={20} max={100} step={5} value={sharePct} onChange={(e) => setSharePct(Number(e.target.value))} />
              <div className="wm-num" style={{ fontWeight: 700 }}>{kes(Math.round((expectedKes * sharePct) / 100))} / month</div>
            </div>
            <div>
              <label className="wm-label" htmlFor="sr-payday">Payday</label>
              <select id="sr-payday" className="form-select mt-1" value={payday} onChange={(e) => setPayday(e.target.value)}>
                <option>28th monthly</option>
                <option>25th monthly</option>
                <option>5th monthly</option>
              </select>
            </div>
            <label className="d-flex align-items-start gap-2" style={{ fontSize: "0.8125rem" }}>
              <input type="checkbox" className="mt-1" checked={autoRepay} onChange={(e) => setAutoRepay(e.target.checked)} />
              Automatically sweep due loan instalments when salary lands.
            </label>
          </>
        ) : null}
        {step === 3 ? (
          <div className="d-flex flex-column gap-2">
            <div className="wm-card p-3" style={{ background: "var(--surface-2)" }}>
              <div className="wm-label">Mandate summary</div>
              <div style={{ fontWeight: 700 }}>{employer} · {country}</div>
              <div className="wm-num">{sharePct}% (~{kes(Math.round((expectedKes * sharePct) / 100))}) on {payday}</div>
              <div className="wm-muted" style={{ fontSize: "0.75rem" }}>Auto-repay from salary: {autoRepay ? "Enabled" : "Off"}</div>
            </div>
            <span className="wm-sim-badge align-self-start">SIMULATED EMPLOYER CONFIRMATION</span>
          </div>
        ) : null}
      </div>
    </Overlay>
  );
}

/* 6 — Activity Detail Drawer (3 tabs) */
export function VirtualActivityDrawer({
  open,
  onClose,
  activity,
}: {
  open: boolean;
  onClose: () => void;
  activity: VirtualActivity | null;
}) {
  const [tab, setTab] = useState<"summary" | "ledger" | "audit">("summary");
  useEffect(() => { if (open) setTab("summary"); }, [open, activity?.id]);
  if (!activity) return null;
  const pos = activity.amountKes > 0;

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title={activity.title}
      subtitle={`${activity.ref} · ${activity.at}`}
      eyebrow="Virtual account activity"
      kind="drawer"
      footer={
        <>
          <Link href="/finance/transactions" className="wm-btn wm-btn--outline wm-btn--sm">Open F-2</Link>
          <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={onClose}>Done</button>
        </>
      }
    >
      <div className="d-flex flex-wrap gap-2 mb-3">
        <span className="wm-chip wm-chip--dot" style={chipStyle(statusTone(activity.status))}>{activity.status}</span>
        <span className="wm-chip wm-chip--neutral">{activity.channel}</span>
        <span className="wm-chip wm-chip--neutral">{activity.type.replace("-", " ")}</span>
      </div>
      <div className="d-flex gap-1 mb-3" role="tablist">
        {([["summary", "Summary"], ["ledger", "Ledger"], ["audit", "Audit"]] as const).map(([key, label]) => (
          <button key={key} type="button" role="tab" aria-selected={tab === key} className={`wm-btn wm-btn--sm ${tab === key ? "wm-btn--navy" : "wm-btn--ghost"}`} onClick={() => setTab(key)}>{label}</button>
        ))}
      </div>
      {tab === "summary" ? (
        <div className="d-flex flex-column gap-3">
          <div className="wm-card p-3" style={{ background: "var(--surface-2)" }}>
            <div className="wm-label">Amount</div>
            <div className="wm-num" style={{ fontSize: "1.4rem", fontWeight: 700, color: pos ? "var(--brand-secondary)" : "var(--text-primary)" }}>
              {pos ? "+" : ""}{kes(activity.amountKes)}
            </div>
            <div className="wm-muted" style={{ fontSize: "0.75rem" }}>Channel ref {activity.channelRef}</div>
          </div>
          <div><div className="wm-label">Counterparty</div><div style={{ fontSize: "0.8125rem" }}>{activity.counterparty}</div></div>
          <div><div className="wm-label">Note</div><div style={{ fontSize: "0.8125rem" }}>{activity.note}</div></div>
        </div>
      ) : null}
      {tab === "ledger" ? (
        <div className="d-flex flex-column gap-2">
          <div className="d-flex justify-content-between p-2 px-3" style={{ border: "1px solid var(--border-subtle)", borderRadius: 10 }}>
            <span className="wm-chip" style={chipStyle("--brand-danger")}>Debit</span>
            <span style={{ fontSize: "0.8125rem" }}>{pos ? "Partner Clearing" : "Virtual Account ••4190"}</span>
            <span className="wm-num" style={{ fontWeight: 600 }}>{kes(Math.abs(activity.amountKes))}</span>
          </div>
          <div className="d-flex justify-content-between p-2 px-3" style={{ border: "1px solid var(--border-subtle)", borderRadius: 10 }}>
            <span className="wm-chip" style={chipStyle("--brand-secondary")}>Credit</span>
            <span style={{ fontSize: "0.8125rem" }}>{pos ? "Virtual Account ••4190" : activity.counterparty}</span>
            <span className="wm-num" style={{ fontWeight: 600 }}>{kes(Math.abs(activity.amountKes))}</span>
          </div>
        </div>
      ) : null}
      {tab === "audit" ? (
        <div className="wm-card p-3" style={{ background: "var(--surface-2)" }}>
          <div className="wm-label">Immutable trail</div>
          <p className="mb-0" style={{ fontSize: "0.8125rem" }}>Posted {activity.at} via {activity.channel} ({activity.channelRef}).</p>
        </div>
      ) : null}
    </Overlay>
  );
}

/* 7 — Activity Filter Drawer */
export function VirtualFilterDrawer({
  open,
  onClose,
  direction,
  channel,
  onChange,
  onReset,
}: {
  open: boolean;
  onClose: () => void;
  direction: "all" | "in" | "out";
  channel: string;
  onChange: (val: { direction: "all" | "in" | "out"; channel: string }) => void;
  onReset: () => void;
}) {
  const [d, setD] = useState(direction);
  const [c, setC] = useState(channel);
  useEffect(() => { if (open) { setD(direction); setC(channel); } }, [open, direction, channel]);

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Filter account activity"
      eyebrow="Filters"
      kind="drawer"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => { onReset(); onClose(); }}>Reset</button>
          <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => { onChange({ direction: d, channel: c }); onClose(); }}>Apply</button>
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        <div>
          <span className="wm-label">Direction</span>
          <div className="d-flex gap-2 mt-1">
            {([["all", "All"], ["in", "Credits in"], ["out", "Transfers out"]] as const).map(([key, label]) => (
              <button key={key} type="button" className={`wm-btn wm-btn--sm ${d === key ? "wm-btn--primary" : "wm-btn--outline"}`} onClick={() => setD(key)}>{label}</button>
            ))}
          </div>
        </div>
        <div>
          <span className="wm-label">Channel</span>
          <div className="d-flex flex-wrap gap-2 mt-1">
            {["all", "Payroll", "M-Pesa", "EFT", "Internal"].map((opt) => (
              <button key={opt} type="button" className={`wm-btn wm-btn--sm ${c === opt ? "wm-btn--primary" : "wm-btn--outline"}`} onClick={() => setC(opt)}>{opt === "all" ? "All channels" : opt}</button>
            ))}
          </div>
        </div>
      </div>
    </Overlay>
  );
}

/* 8 — Destination Detail Drawer */
export function DestinationDrawer({
  open,
  onClose,
  destination,
  onTransferHere,
}: {
  open: boolean;
  onClose: () => void;
  destination: LinkedDestination | null;
  onTransferHere: (dest: LinkedDestination) => void;
}) {
  if (!destination) return null;
  return (
    <Overlay
      open={open}
      onClose={onClose}
      title={destination.label}
      subtitle={`${destination.masked} · ${destination.holder}`}
      eyebrow="Linked destination"
      kind="drawer"
      footer={
        <>
          <Link href="/finance/linked" className="wm-btn wm-btn--outline wm-btn--sm">Manage in F-12</Link>
          <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" disabled={!destination.verified} onClick={() => { onClose(); onTransferHere(destination); }}>
            Transfer here
          </button>
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        <div className="d-flex flex-wrap gap-2">
          <span className="wm-chip wm-chip--dot" style={chipStyle(destination.verified ? "--brand-secondary" : "--brand-warning")}>
            {destination.verified ? "verified" : "verification pending"}
          </span>
          {destination.adminGated ? <span className="wm-chip" style={chipStyle("--brand-warning")}>admin-gated</span> : null}
          {destination.defaultPayout ? <span className="wm-chip" style={chipStyle("--brand-primary")}>default payout</span> : null}
        </div>
        <div className="wm-card p-3" style={{ background: "var(--surface-2)" }}>
          <div className="wm-label">Daily transfer cap</div>
          <div className="wm-num" style={{ fontWeight: 700 }}>{kes(destination.dailyCapKes)}</div>
        </div>
        {destination.adminGated ? (
          <p className="mb-0 wm-muted" style={{ fontSize: "0.75rem" }}>
            Changes to this repayment-bearing route require an admin request in <Link href="/app/account">J-15 Account</Link>.
          </p>
        ) : null}
      </div>
    </Overlay>
  );
}

/* 9 — Statement Preview Modal */
export function StatementPreviewModal({
  open,
  onClose,
  statement,
}: {
  open: boolean;
  onClose: () => void;
  statement: VirtualStatement | null;
}) {
  const toast = useToast();
  if (!statement) return null;
  return (
    <Overlay
      open={open}
      onClose={onClose}
      title={`Statement · ${statement.period}`}
      subtitle={`${statement.ref} · ${statement.txCount} transactions`}
      eyebrow="Virtual account statement"
      size="md"
      footer={
        <>
          <Link href="/finance/statements" className="wm-btn wm-btn--outline wm-btn--sm">All statements (F-10)</Link>
          <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => { toast.push(`SIMULATED PDF download: ${statement.ref}.pdf`, "warn"); onClose(); }}>
            <i className="bi bi-download" aria-hidden="true" />
            Download PDF
          </button>
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        <div className="d-flex flex-wrap gap-2">
          <span className="wm-chip wm-chip--dot" style={chipStyle("--brand-secondary")}>{statement.status}</span>
          {statement.brokerVerified ? <span className="wm-badge-verified"><i className="bi bi-patch-check-fill" aria-hidden="true" />Bank-verified</span> : null}
        </div>
        <div className="row g-2">
          {[
            { label: "Opening balance", value: kes(statement.openingKes) },
            { label: "Credits", value: `+${kes(statement.creditsKes)}` },
            { label: "Debits", value: `-${kes(statement.debitsKes)}` },
            { label: "Closing balance", value: kes(statement.closingKes) },
          ].map((item) => (
            <div className="col-6" key={item.label}>
              <div className="wm-card p-2 px-3">
                <div className="wm-label">{item.label}</div>
                <div className="wm-num" style={{ fontWeight: 700 }}>{item.value}</div>
              </div>
            </div>
          ))}
        </div>
        <span className="wm-sim-badge align-self-start">SIMULATED PDF EXPORT</span>
      </div>
    </Overlay>
  );
}

/* 10 — Statement Generator Modal */
export function StatementGenerateModal({
  open,
  onClose,
  onGenerated,
}: {
  open: boolean;
  onClose: () => void;
  onGenerated: (ref: string, audit: VirtualAuditEntry) => void;
}) {
  const toast = useToast();
  const [period, setPeriod] = useState("January 2025");
  const [format, setFormat] = useState<"PDF" | "XLSX" | "CSV">("PDF");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setBusy(true);
    try {
      const response = await fetch("/api/finance/account/statement", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ period, format }),
      });
      const payload = (await response.json()) as { ok: boolean; ref?: string; audit?: VirtualAuditEntry; error?: string };
      if (!payload.ok || !payload.ref || !payload.audit) {
        toast.push(payload.error ?? "Statement generation failed.", "warn");
        return;
      }
      onGenerated(payload.ref, payload.audit);
      toast.push(`${payload.ref} generated (${format}) — SIMULATED.`, "warn");
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Generate virtual account statement"
      subtitle="Full monthly breakdown · PDF, XLSX or CSV"
      eyebrow="S7 · Statements"
      size="sm"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>Cancel</button>
          <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" disabled={busy} onClick={submit}>{busy ? "Generating…" : "Generate"}</button>
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        <div>
          <label className="wm-label" htmlFor="va-stmt-period">Month</label>
          <select id="va-stmt-period" className="form-select mt-1" value={period} onChange={(e) => setPeriod(e.target.value)}>
            {["January 2025", "December 2024", "November 2024", "October 2024"].map((m) => <option key={m}>{m}</option>)}
          </select>
        </div>
        <div>
          <label className="wm-label" htmlFor="va-stmt-fmt">Format</label>
          <select id="va-stmt-fmt" className="form-select mt-1" value={format} onChange={(e) => setFormat(e.target.value as "PDF" | "XLSX" | "CSV")}>
            <option value="PDF">PDF</option>
            <option value="XLSX">XLSX</option>
            <option value="CSV">CSV</option>
          </select>
        </div>
        <span className="wm-sim-badge align-self-start">SIMULATED EXPORT JOB</span>
      </div>
    </Overlay>
  );
}

/* 11 — Security & Admin-Gated Controls Modal */
export function AccountSecurityModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Virtual account security"
      subtitle="Locked to member WM-2024-0081 · admin-gated routing changes"
      eyebrow="S8 · Security"
      size="md"
      footer={
        <>
          <Link href="/app/account" className="wm-btn wm-btn--outline wm-btn--sm">Account routing (J-15)</Link>
          <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={onClose}>Done</button>
        </>
      }
    >
      <div className="d-flex flex-column gap-2">
        {[
          "Account number is masked by default; revealing requires 2FA + writes an audit log.",
          "Repayment-bearing numbers and bank accounts are admin-gated (old stays active until approved).",
          "Outbound transfers require 4-digit wallet PIN + 6-digit 2FA.",
          "Daily outbound cap is KES 150,000; any change triggers a security alert.",
        ].map((rule) => (
          <div key={rule} className="d-flex align-items-start gap-2 p-2 px-3" style={{ border: "1px solid var(--border-subtle)", borderRadius: 10, fontSize: "0.8125rem" }}>
            <i className="bi bi-shield-check" aria-hidden="true" style={{ color: "var(--brand-secondary)" }} />
            <span>{rule}</span>
          </div>
        ))}
      </div>
    </Overlay>
  );
}

/* 12 — Full Access Audit Drawer */
export function VirtualAuditDrawer({ open, onClose, audit }: { open: boolean; onClose: () => void; audit: VirtualAuditEntry[] }) {
  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Virtual account access audit"
      subtitle={`${audit.length} append-only entries · EAT`}
      eyebrow="Audit trail"
      kind="drawer"
      size="drawer-wide"
      footer={<button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={onClose}>Done</button>}
    >
      <div className="d-flex flex-column gap-2">
        {audit.map((entry) => (
          <div key={entry.id} className="p-2 px-3" style={{ border: "1px solid var(--border-subtle)", borderRadius: 10 }}>
            <div className="d-flex flex-wrap justify-content-between gap-2">
              <strong style={{ fontSize: "0.8125rem" }}>{entry.action}</strong>
              <span className="wm-num wm-muted" style={{ fontSize: "0.6875rem" }}>{entry.at}</span>
            </div>
            <div style={{ fontSize: "0.8125rem" }}>{entry.detail}</div>
            <div className="wm-muted wm-num" style={{ fontSize: "0.6875rem" }}>{entry.actor} · {entry.ip}</div>
          </div>
        ))}
      </div>
    </Overlay>
  );
}

/* 13 — Share Deposit Instructions Modal */
export function ShareDepositModal({ open, onClose, paybill, accountNo }: { open: boolean; onClose: () => void; paybill: string; accountNo: string }) {
  const toast = useToast();
  const text = `Send KES to Equity Paybill ${paybill}, Account ${accountNo} (Oscar Kipkania · WORKMO).`;
  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Share deposit instructions"
      subtitle="Send M-Pesa / bank details to your employer or family"
      eyebrow="Share · SIMULATED"
      size="sm"
      footer={<button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={onClose}>Done</button>}
    >
      <div className="d-flex flex-column gap-3">
        <div className="p-3 wm-num" style={{ background: "var(--surface-2)", borderRadius: 10, fontSize: "0.8125rem" }}>{text}</div>
        <div className="d-flex flex-wrap gap-2">
          <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => { navigator.clipboard?.writeText(text); toast.push("Instructions copied.", "success"); }}>Copy text</button>
          <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => toast.push("SIMULATED WhatsApp share — nothing sent.", "warn")}>Share on WhatsApp</button>
        </div>
        <span className="wm-sim-badge align-self-start">SIMULATED SHARE</span>
      </div>
    </Overlay>
  );
}

/* 14 — Auto-Sweep Repayment Settings Modal */
export function AutoSweepModal({
  open,
  onClose,
  enabled,
  onToggle,
}: {
  open: boolean;
  onClose: () => void;
  enabled: boolean;
  onToggle: (next: boolean) => void;
}) {
  const toast = useToast();
  const [val, setVal] = useState(enabled);
  useEffect(() => { if (open) setVal(enabled); }, [open, enabled]);

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Auto-sweep repayments"
      subtitle="Automatically clear due loan instalments when credits land here."
      eyebrow="Repayment automation"
      size="sm"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>Cancel</button>
          <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => { onToggle(val); toast.push(`Auto-sweep ${val ? "enabled" : "paused"} (SIMULATED).`, "success"); onClose(); }}>Save</button>
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        <div className="d-flex gap-2">
          {[true, false].map((opt) => (
            <button key={String(opt)} type="button" className={`wm-btn wm-btn--sm ${val === opt ? "wm-btn--primary" : "wm-btn--outline"}`} onClick={() => setVal(opt)}>
              {opt ? "Auto-sweep ON" : "Paused"}
            </button>
          ))}
        </div>
        <p className="mb-0 wm-muted" style={{ fontSize: "0.8125rem" }}>Earliest overdue instalment settles first; remaining salary stays available for transfer.</p>
      </div>
    </Overlay>
  );
}
