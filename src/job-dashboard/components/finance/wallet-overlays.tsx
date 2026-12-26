"use client";

import Link from "@/compat/link";
import { useEffect, useState } from "react";
import { Overlay } from "@/job-dashboard/components/ui/overlay";
import { useToast } from "@/job-dashboard/components/ui/toast";
import { chipStyle, kes } from "@/job-dashboard/lib/format";
import {
  walletTypeMeta,
  type SavingsGoal,
  type WalletActivity,
  type WalletAuditItem,
  type WorkmoMember,
} from "@/job-dashboard/data/wallet";

function StepStrip({ steps, current, accent = "--brand-primary" }: { steps: string[]; current: number; accent?: string }) {
  return (
    <ol className="d-flex flex-wrap gap-1 list-unstyled mb-3">
      {steps.map((label, idx) => {
        const num = idx + 1;
        const active = current >= num;
        return (
          <li key={label} className="flex-grow-1" style={{ minWidth: 86 }}>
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

/* 1 — Wallet-to-Wallet 4-Step Wizard (Large) */
export function WalletToWalletWizard({
  open,
  onClose,
  members,
  initialMember,
  balanceKes,
  singleP2pCapKes,
  onSent,
}: {
  open: boolean;
  onClose: () => void;
  members: WorkmoMember[];
  initialMember?: WorkmoMember | null;
  balanceKes: number;
  singleP2pCapKes: number;
  onSent: (res: { balanceKes: number; dailyUsedKes: number; activity: WalletActivity; audit: WalletAuditItem }) => void;
}) {
  const toast = useToast();
  const [step, setStep] = useState(1);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<WorkmoMember>(initialMember ?? members[0]);
  const [amountKes, setAmountKes] = useState(1500);
  const [note, setNote] = useState("Shared transport & upkeep");
  const [pin, setPin] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<WalletActivity | null>(null);

  useEffect(() => {
    if (!open) return;
    setStep(initialMember ? 2 : 1);
    setQuery("");
    setSelected(initialMember ?? members[0]);
    setAmountKes(Math.min(1500, Math.max(50, balanceKes)));
    setNote("Shared transport & upkeep");
    setPin("");
    setDone(null);
  }, [open, initialMember, members, balanceKes]);

  const maxAllowed = Math.min(balanceKes, singleP2pCapKes);
  const matches = members.filter(
    (m) => !query.trim() || `${m.name} ${m.walletId} ${m.county} ${m.role}`.toLowerCase().includes(query.trim().toLowerCase()),
  );

  const submit = async () => {
    setBusy(true);
    try {
      const response = await fetch("/api/finance/wallet/p2p", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recipientWalletId: selected.walletId,
          recipientName: selected.name,
          amountKes,
          note,
          pinConfirmed: pin.length === 4,
        }),
      });
      const payload = (await response.json()) as {
        ok: boolean;
        balanceKes?: number;
        dailyUsedKes?: number;
        activity?: WalletActivity;
        audit?: WalletAuditItem;
        error?: string;
      };
      if (!payload.ok || typeof payload.balanceKes !== "number" || typeof payload.dailyUsedKes !== "number" || !payload.activity || !payload.audit) {
        toast.push(payload.error ?? "Member transfer failed.", "warn");
        return;
      }
      setDone(payload.activity);
      onSent({
        balanceKes: payload.balanceKes,
        dailyUsedKes: payload.dailyUsedKes,
        activity: payload.activity,
        audit: payload.audit,
      });
      toast.push(`${payload.activity.ref} sent to ${selected.name} (SIMULATED).`, "success");
    } catch {
      toast.push("Wallet service unavailable.", "warn");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title={done ? `Sent · ${done.ref}` : "Send to WORKMO member"}
      subtitle={done ? `To ${selected.name} (${selected.walletId}) · SIMULATED` : `Available ${kes(balanceKes)} · P2P cap ${kes(singleP2pCapKes)}`}
      eyebrow="S5 · Wallet-to-Wallet"
      size="lg"
      footer={
        done ? (
          <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={onClose}>Done</button>
        ) : (
          <>
            {step > 1 ? (
              <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => setStep(step - 1)}>Back</button>
            ) : (
              <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>Cancel</button>
            )}
            {step < 4 ? (
              <button
                type="button"
                className="wm-btn wm-btn--primary wm-btn--sm"
                disabled={step === 2 && (amountKes < 50 || amountKes > maxAllowed)}
                onClick={() => setStep(step + 1)}
              >
                Continue <i className="bi bi-arrow-right" aria-hidden="true" />
              </button>
            ) : (
              <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" disabled={busy || pin.length !== 4} onClick={submit}>
                {busy ? "Sending…" : `Send ${kes(amountKes)}`}
              </button>
            )}
          </>
        )
      }
    >
      {done ? (
        <div className="d-flex flex-column gap-3">
          <div className="wm-card p-3" style={{ background: "var(--surface-2)", borderLeft: "4px solid var(--brand-secondary)" }}>
            <div className="wm-label">Member transfer posted</div>
            <div className="wm-num" style={{ fontSize: "1.4rem", fontWeight: 700 }}>{kes(Math.abs(done.amountKes))}</div>
            <div className="wm-muted" style={{ fontSize: "0.8125rem" }}>
              To {selected.name} ({selected.walletId}) · Balance after {kes(done.balanceAfterKes)}
            </div>
          </div>
          <span className="wm-sim-badge align-self-start">SIMULATED WALLET-TO-WALLET · KES 0 FEE</span>
        </div>
      ) : (
        <>
          <StepStrip steps={["Member", "Amount", "Review", "Wallet PIN"]} current={step} />
          {step === 1 ? (
            <div className="d-flex flex-column gap-2">
              <label className="wm-label" htmlFor="p2p-search">Search member or wallet ID</label>
              <input id="p2p-search" className="form-control" placeholder="e.g. Faith Chebet, Mombasa, WM-WAL-" value={query} onChange={(e) => setQuery(e.target.value)} />
              <div className="d-flex flex-column gap-1 mt-1" style={{ maxHeight: 260, overflowY: "auto" }}>
                {matches.map((m) => {
                  const active = selected?.id === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      className="wm-card p-2 px-3 d-flex align-items-center gap-2 text-start"
                      style={{
                        cursor: "pointer",
                        borderColor: active ? "var(--brand-primary)" : "var(--border-subtle)",
                        boxShadow: active ? "inset 0 0 0 1px var(--brand-primary)" : undefined,
                      }}
                      onClick={() => setSelected(m)}
                      aria-pressed={active}
                    >
                      <span className="wm-avatar wm-avatar--sm" style={{ background: "var(--surface-2)", color: "var(--brand-primary)" }}>{m.initials}</span>
                      <div className="flex-grow-1" style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: 600, fontSize: "0.8125rem" }}>{m.name}</div>
                        <div className="wm-muted" style={{ fontSize: "0.6875rem" }}>{m.county} · {m.role}</div>
                      </div>
                      <span className="wm-num wm-chip wm-chip--neutral">{m.walletId}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}

          {step === 2 ? (
            <div className="d-flex flex-column gap-3">
              <div className="wm-card p-2 px-3 d-flex align-items-center gap-2" style={{ background: "var(--surface-2)" }}>
                <span className="wm-avatar wm-avatar--sm" style={{ background: "var(--brand-primary)", color: "var(--text-on-primary)" }}>{selected.initials}</span>
                <div>
                  <strong style={{ fontSize: "0.8125rem" }}>{selected.name}</strong>
                  <div className="wm-num wm-muted" style={{ fontSize: "0.6875rem" }}>{selected.walletId} · {selected.county}</div>
                </div>
              </div>
              <div>
                <label className="wm-label" htmlFor="p2p-amt">Amount (KES 50 – {kes(maxAllowed)})</label>
                <input
                  id="p2p-amt"
                  type="number"
                  className="form-control mt-1 wm-num"
                  style={{ fontSize: "1.2rem", fontWeight: 700 }}
                  min={50}
                  max={maxAllowed}
                  value={amountKes}
                  onChange={(e) => setAmountKes(Math.max(0, Number(e.target.value) || 0))}
                />
                <div className="d-flex flex-wrap gap-2 mt-2">
                  {[500, 1500, 3000, 5000]
                    .filter((v) => v <= maxAllowed)
                    .map((v) => (
                      <button key={v} type="button" className={`wm-btn wm-btn--sm ${amountKes === v ? "wm-btn--primary" : "wm-btn--outline"}`} onClick={() => setAmountKes(v)}>
                        {kes(v)}
                      </button>
                    ))}
                </div>
              </div>
              <div>
                <label className="wm-label" htmlFor="p2p-note">Note (optional)</label>
                <input id="p2p-note" className="form-control mt-1" value={note} onChange={(e) => setNote(e.target.value)} />
              </div>
            </div>
          ) : null}

          {step === 3 ? (
            <div className="wm-card p-3" style={{ background: "var(--surface-2)" }}>
              <div className="wm-label">Review P2P transfer</div>
              <div className="wm-num mt-1" style={{ fontSize: "1.35rem", fontWeight: 700 }}>{kes(amountKes)}</div>
              <div style={{ fontSize: "0.8125rem" }}>To {selected.name} ({selected.walletId}) · KES 0 fee</div>
              <div className="wm-muted mt-1" style={{ fontSize: "0.75rem" }}>Note: {note || "—"}</div>
              <div className="wm-num mt-1" style={{ fontSize: "0.75rem" }}>Remaining wallet balance: {kes(Math.max(0, balanceKes - amountKes))}</div>
            </div>
          ) : null}

          {step === 4 ? (
            <div className="d-flex flex-column gap-3">
              <div>
                <label className="wm-label" htmlFor="p2p-pin">Wallet PIN (4 digits)</label>
                <input
                  id="p2p-pin"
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
              <span className="wm-sim-badge align-self-start">SIMULATED · PIN NEVER STORED</span>
            </div>
          ) : null}
        </>
      )}
    </Overlay>
  );
}

/* 2 — Send to Linked Account 4-Step Wizard (Large) */
export function SendToLinkedWizard({
  open,
  onClose,
  targets,
  balanceKes,
  onMoved,
}: {
  open: boolean;
  onClose: () => void;
  targets: { id: string; label: string; type: string; verified: boolean; defaultPayout: boolean }[];
  balanceKes: number;
  onMoved: (res: { balanceKes: number; savingsBalanceKes: number; dailyUsedKes: number; activity: WalletActivity; audit: WalletAuditItem }) => void;
}) {
  const toast = useToast();
  const [step, setStep] = useState(1);
  const [target, setTarget] = useState(targets[0]?.label ?? "Equity Bank ••••4412");
  const [amountKes, setAmountKes] = useState(3000);
  const [note, setNote] = useState("Payout to linked account");
  const [pin, setPin] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setStep(1);
    setTarget(targets[0]?.label ?? "Equity Bank ••••4412");
    setAmountKes(Math.min(3000, Math.max(100, balanceKes)));
    setNote("Payout to linked account");
    setPin("");
  }, [open, targets, balanceKes]);

  const submit = async () => {
    setBusy(true);
    try {
      const response = await fetch("/api/finance/wallet/move", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "to-linked",
          amountKes,
          destinationLabel: target,
          note,
          pinConfirmed: pin.length === 4,
        }),
      });
      const payload = (await response.json()) as {
        ok: boolean;
        balanceKes?: number;
        savingsBalanceKes?: number;
        dailyUsedKes?: number;
        activity?: WalletActivity;
        audit?: WalletAuditItem;
        error?: string;
      };
      if (!payload.ok || typeof payload.balanceKes !== "number" || typeof payload.savingsBalanceKes !== "number" || typeof payload.dailyUsedKes !== "number" || !payload.activity || !payload.audit) {
        toast.push(payload.error ?? "Transfer failed.", "warn");
        return;
      }
      onMoved({
        balanceKes: payload.balanceKes,
        savingsBalanceKes: payload.savingsBalanceKes,
        dailyUsedKes: payload.dailyUsedKes,
        activity: payload.activity,
        audit: payload.audit,
      });
      toast.push(`${payload.activity.ref} sent to ${target} (SIMULATED).`, "success");
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Send to linked account"
      subtitle={`Available ${kes(balanceKes)} · whitelist verified`}
      eyebrow="S4 · Quick action"
      size="lg"
      footer={
        <>
          {step > 1 ? <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => setStep(step - 1)}>Back</button> : <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>Cancel</button>}
          {step < 4 ? (
            <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" disabled={step === 2 && (amountKes < 100 || amountKes > balanceKes)} onClick={() => setStep(step + 1)}>
              Continue <i className="bi bi-arrow-right" aria-hidden="true" />
            </button>
          ) : (
            <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" disabled={busy || pin.length !== 4} onClick={submit}>
              {busy ? "Sending…" : `Send ${kes(amountKes)}`}
            </button>
          )}
        </>
      }
    >
      <StepStrip steps={["Account", "Amount", "Review", "Wallet PIN"]} current={step} />
      {step === 1 ? (
        <div className="d-flex flex-column gap-2">
          {targets.map((item) => (
            <button
              key={item.id}
              type="button"
              className="wm-card p-3 d-flex align-items-center gap-2 text-start"
              style={{
                cursor: "pointer",
                borderColor: target === item.label ? "var(--brand-primary)" : "var(--border-subtle)",
                boxShadow: target === item.label ? "inset 0 0 0 1px var(--brand-primary)" : undefined,
              }}
              onClick={() => setTarget(item.label)}
            >
              <i className={`bi ${item.type === "mpesa" ? "bi-phone" : item.type === "virtual" ? "bi-credit-card-2-front" : "bi-bank"}`} style={{ color: "var(--brand-primary)" }} aria-hidden="true" />
              <strong style={{ fontSize: "0.875rem" }}>{item.label}</strong>
              {item.defaultPayout ? <span className="wm-chip ms-auto" style={chipStyle("--brand-secondary")}>default</span> : <span className="wm-chip wm-chip--neutral ms-auto">verified</span>}
            </button>
          ))}
        </div>
      ) : null}

      {step === 2 ? (
        <div className="d-flex flex-column gap-3">
          <div>
            <label className="wm-label" htmlFor="lnk-amt">Amount (KES 100 – {kes(balanceKes)})</label>
            <input id="lnk-amt" type="number" className="form-control mt-1 wm-num" min={100} max={balanceKes} value={amountKes} onChange={(e) => setAmountKes(Math.max(0, Number(e.target.value) || 0))} />
          </div>
          <div>
            <label className="wm-label" htmlFor="lnk-note">Reason</label>
            <input id="lnk-note" className="form-control mt-1" value={note} onChange={(e) => setNote(e.target.value)} />
          </div>
        </div>
      ) : null}

      {step === 3 ? (
        <div className="wm-card p-3" style={{ background: "var(--surface-2)" }}>
          <div className="wm-label">Review</div>
          <div className="wm-num" style={{ fontSize: "1.25rem", fontWeight: 700 }}>{kes(amountKes)}</div>
          <div style={{ fontSize: "0.8125rem" }}>Workmo Wallet → {target}</div>
          <div className="wm-muted" style={{ fontSize: "0.75rem" }}>{note}</div>
        </div>
      ) : null}

      {step === 4 ? (
        <div className="d-flex flex-column gap-3">
          <div>
            <label className="wm-label" htmlFor="lnk-pin">Wallet PIN (4 digits)</label>
            <input id="lnk-pin" type="password" inputMode="numeric" className="form-control mt-1 wm-num" style={{ letterSpacing: "0.45em", fontSize: "1.125rem" }} maxLength={4} value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 4))} />
          </div>
          <button type="button" className="wm-btn wm-btn--outline wm-btn--sm align-self-start" onClick={() => setPin("2468")}>
            <i className="bi bi-magic" aria-hidden="true" /> Fill demo PIN
          </button>
          <span className="wm-sim-badge align-self-start">SIMULATED PAYOUT</span>
        </div>
      ) : null}
    </Overlay>
  );
}

/* 3 — Create Savings Goal 3-Step Wizard (Medium) */
export function CreateGoalWizard({
  open,
  onClose,
  balanceKes,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  balanceKes: number;
  onCreated: (res: { goal: SavingsGoal; balanceKes: number; savingsBalanceKes: number; activity?: WalletActivity; audit: WalletAuditItem }) => void;
}) {
  const toast = useToast();
  const [step, setStep] = useState(1);
  const [name, setName] = useState("Eldoret Farm Inputs");
  const [category, setCategory] = useState("Land & housing");
  const [targetKes, setTargetKes] = useState(35000);
  const [targetDate, setTargetDate] = useState("Sep 2025");
  const [initialDepositKes, setInitialDepositKes] = useState(2000);
  const [autoSaveKes, setAutoSaveKes] = useState(2500);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setStep(1);
    setName("Eldoret Farm Inputs");
    setCategory("Land & housing");
    setTargetKes(35000);
    setTargetDate("Sep 2025");
    setInitialDepositKes(Math.min(2000, balanceKes));
    setAutoSaveKes(2500);
  }, [open, balanceKes]);

  const iconByCat: Record<string, { icon: string; tone: string }> = {
    "Land & housing": { icon: "bi-house-heart", tone: "--brand-primary" },
    "Safety net": { icon: "bi-shield-check", tone: "--brand-secondary" },
    "Travel prep": { icon: "bi-airplane", tone: "--brand-accent" },
    "Side income": { icon: "bi-bicycle", tone: "--brand-purple" },
  };

  const submit = async () => {
    setBusy(true);
    const visual = iconByCat[category] ?? { icon: "bi-piggy-bank", tone: "--brand-primary" };
    try {
      const response = await fetch("/api/finance/wallet/goals", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          category,
          targetKes,
          targetDate,
          initialDepositKes,
          autoSaveKes,
          icon: visual.icon,
          tone: visual.tone,
        }),
      });
      const payload = (await response.json()) as {
        ok: boolean;
        goal?: SavingsGoal;
        balanceKes?: number;
        savingsBalanceKes?: number;
        activity?: WalletActivity;
        audit?: WalletAuditItem;
        error?: string;
      };
      if (!payload.ok || !payload.goal || typeof payload.balanceKes !== "number" || typeof payload.savingsBalanceKes !== "number" || !payload.audit) {
        toast.push(payload.error ?? "Could not create savings goal.", "warn");
        return;
      }
      onCreated({
        goal: payload.goal,
        balanceKes: payload.balanceKes,
        savingsBalanceKes: payload.savingsBalanceKes,
        activity: payload.activity,
        audit: payload.audit,
      });
      toast.push(`Goal “${payload.goal.name}” created (6.5% p.a. mock).`, "success");
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Create savings goal"
      subtitle="Save with WORKMO · 6.5% p.a. (mock interest)"
      eyebrow="S2 · Savings"
      size="md"
      footer={
        <>
          {step > 1 ? <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => setStep(step - 1)}>Back</button> : <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>Cancel</button>}
          {step < 3 ? (
            <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" disabled={step === 1 && name.trim().length < 3} onClick={() => setStep(step + 1)}>
              Continue <i className="bi bi-arrow-right" aria-hidden="true" />
            </button>
          ) : (
            <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" disabled={busy || initialDepositKes > balanceKes} onClick={submit}>
              {busy ? "Creating…" : "Create goal"}
            </button>
          )}
        </>
      }
    >
      <StepStrip steps={["Name", "Target", "Fund"]} current={step} accent="--brand-secondary" />
      {step === 1 ? (
        <div className="d-flex flex-column gap-3">
          <div>
            <label className="wm-label" htmlFor="sg-name">Goal name</label>
            <input id="sg-name" className="form-control mt-1" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
          <div>
            <label className="wm-label" htmlFor="sg-cat">Category</label>
            <select id="sg-cat" className="form-select mt-1" value={category} onChange={(e) => setCategory(e.target.value)}>
              <option>Land &amp; housing</option>
              <option>Safety net</option>
              <option>Travel prep</option>
              <option>Side income</option>
            </select>
          </div>
        </div>
      ) : null}
      {step === 2 ? (
        <div className="d-flex flex-column gap-3">
          <div>
            <label className="wm-label" htmlFor="sg-target">Target amount (KES)</label>
            <input id="sg-target" type="number" className="form-control mt-1 wm-num" min={2000} step={1000} value={targetKes} onChange={(e) => setTargetKes(Math.max(2000, Number(e.target.value) || 0))} />
          </div>
          <div>
            <label className="wm-label" htmlFor="sg-date">Target date</label>
            <select id="sg-date" className="form-select mt-1" value={targetDate} onChange={(e) => setTargetDate(e.target.value)}>
              {["Jun 2025", "Sep 2025", "Dec 2025", "Mar 2026"].map((d) => <option key={d}>{d}</option>)}
            </select>
          </div>
        </div>
      ) : null}
      {step === 3 ? (
        <div className="d-flex flex-column gap-3">
          <div>
            <label className="wm-label" htmlFor="sg-init">Initial deposit from wallet (max {kes(balanceKes)})</label>
            <input id="sg-init" type="number" className="form-control mt-1 wm-num" min={0} max={balanceKes} step={500} value={initialDepositKes} onChange={(e) => setInitialDepositKes(Math.max(0, Number(e.target.value) || 0))} />
          </div>
          <div>
            <label className="wm-label" htmlFor="sg-auto">Monthly auto-save (KES, optional)</label>
            <input id="sg-auto" type="number" className="form-control mt-1 wm-num" min={0} step={500} value={autoSaveKes} onChange={(e) => setAutoSaveKes(Math.max(0, Number(e.target.value) || 0))} />
          </div>
          <span className="wm-sim-badge align-self-start">6.5% P.A. INTEREST · MOCK RATE</span>
        </div>
      ) : null}
    </Overlay>
  );
}

/* 4 — Goal Detail Drawer (3 Tabs, Wide) */
export function GoalDetailDrawer({
  open,
  goal,
  onClose,
  onAddFunds,
  onWithdrawFromGoal,
}: {
  open: boolean;
  goal: SavingsGoal | null;
  onClose: () => void;
  onAddFunds: (goal: SavingsGoal) => void;
  onWithdrawFromGoal: (goal: SavingsGoal, amountKes: number) => void;
}) {
  const [tab, setTab] = useState<"overview" | "interest" | "withdraw">("overview");
  const [wdAmt, setWdAmt] = useState(1000);

  useEffect(() => {
    if (open && goal) {
      setTab("overview");
      setWdAmt(Math.min(2000, Math.max(100, goal.currentKes)));
    }
  }, [open, goal]);

  if (!goal) return null;
  const pct = Math.min(100, Math.round((goal.currentKes / Math.max(1, goal.targetKes)) * 100));
  const estAnnualInterest = Math.round((goal.currentKes * goal.ratePct) / 100);

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title={goal.name}
      subtitle={`${goal.category} · target ${goal.targetDate}`}
      eyebrow="S2 · Savings goal"
      kind="drawer"
      size="drawer-wide"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>Close</button>
          <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => { onClose(); onAddFunds(goal); }}>
            <i className="bi bi-plus-lg" aria-hidden="true" /> Add funds
          </button>
        </>
      }
    >
      <div className="d-flex gap-1 mb-3" role="tablist">
        {([["overview", "Overview"], ["interest", "Interest (mock)"], ["withdraw", "Withdraw"]] as const).map(([key, label]) => (
          <button key={key} type="button" role="tab" aria-selected={tab === key} className={`wm-btn wm-btn--sm ${tab === key ? "wm-btn--navy" : "wm-btn--ghost"}`} onClick={() => setTab(key)}>
            {label}
          </button>
        ))}
      </div>

      {tab === "overview" ? (
        <div className="d-flex flex-column gap-3">
          <div className="wm-card p-3 d-flex align-items-center gap-3" style={{ background: "var(--surface-2)" }}>
            <div className="wm-num" style={{ fontSize: "1.6rem", fontWeight: 700, color: `var(${goal.tone})` }}>{pct}%</div>
            <div className="flex-grow-1">
              <div className="wm-label">Saved so far</div>
              <div className="wm-num" style={{ fontWeight: 700, fontSize: "1.2rem" }}>{kes(goal.currentKes)} <span className="wm-muted" style={{ fontSize: "0.75rem" }}>of {kes(goal.targetKes)}</span></div>
              <div className="mt-2" style={{ height: 7, borderRadius: 99, background: "var(--surface-3)", overflow: "hidden" }}>
                <div style={{ height: "100%", width: `${pct}%`, background: `var(${goal.tone})` }} />
              </div>
            </div>
          </div>
          <div className="row g-2">
            <div className="col-6"><div className="wm-card p-2 px-3"><div className="wm-label">Auto-save</div><div className="wm-num" style={{ fontWeight: 600 }}>{goal.autoSaveKes ? `${kes(goal.autoSaveKes)}/mo` : "Manual"}</div></div></div>
            <div className="col-6"><div className="wm-card p-2 px-3"><div className="wm-label">Last deposit</div><div className="wm-num" style={{ fontSize: "0.75rem", fontWeight: 600 }}>{goal.lastDepositAt}</div></div></div>
          </div>
        </div>
      ) : null}

      {tab === "interest" ? (
        <div className="d-flex flex-column gap-2">
          <div className="wm-card p-3" style={{ background: "var(--surface-2)" }}>
            <div className="wm-label">Annual rate (mock)</div>
            <div className="wm-num" style={{ fontSize: "1.4rem", fontWeight: 700, color: "var(--brand-secondary)" }}>{goal.ratePct}% p.a.</div>
            <div className="wm-muted wm-num" style={{ fontSize: "0.75rem" }}>Projected yearly yield on current balance: +{kes(estAnnualInterest)}</div>
          </div>
          <span className="wm-sim-badge align-self-start">SIMULATED SAVINGS YIELD</span>
        </div>
      ) : null}

      {tab === "withdraw" ? (
        goal.currentKes < 100 ? (
          <p className="wm-muted" style={{ fontSize: "0.8125rem" }}>Goal balance is under KES 100.</p>
        ) : (
          <div className="d-flex flex-column gap-3">
            <div>
              <label className="wm-label" htmlFor="gw-amt">Move back to Workmo Wallet (max {kes(goal.currentKes)})</label>
              <input id="gw-amt" type="number" className="form-control mt-1 wm-num" min={100} max={goal.currentKes} value={wdAmt} onChange={(e) => setWdAmt(Math.max(0, Number(e.target.value) || 0))} />
            </div>
            <button
              type="button"
              className="wm-btn wm-btn--outline wm-btn--sm align-self-start"
              disabled={wdAmt < 100 || wdAmt > goal.currentKes}
              onClick={() => onWithdrawFromGoal(goal, wdAmt)}
            >
              Move {kes(wdAmt)} to wallet
            </button>
          </div>
        )
      ) : null}
    </Overlay>
  );
}

/* 5 — Add Funds to Goal Modal (Small) */
export function AddToGoalModal({
  open,
  goal,
  balanceKes,
  onClose,
  onFunded,
}: {
  open: boolean;
  goal: SavingsGoal | null;
  balanceKes: number;
  onClose: () => void;
  onFunded: (res: { goal: SavingsGoal; balanceKes: number; savingsBalanceKes: number; activity: WalletActivity; audit: WalletAuditItem }) => void;
}) {
  const toast = useToast();
  const [amountKes, setAmountKes] = useState(2000);
  const [source, setSource] = useState<"wallet" | "virtual">("wallet");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open && goal) {
      setAmountKes(Math.min(2000, Math.max(500, balanceKes)));
      setSource("wallet");
    }
  }, [open, goal, balanceKes]);

  if (!goal) return null;

  const submit = async () => {
    setBusy(true);
    try {
      const response = await fetch("/api/finance/wallet/goals", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ goalId: goal.id, direction: "add", amountKes, source }),
      });
      const payload = (await response.json()) as {
        ok: boolean;
        goal?: SavingsGoal;
        balanceKes?: number;
        savingsBalanceKes?: number;
        activity?: WalletActivity;
        audit?: WalletAuditItem;
        error?: string;
      };
      if (!payload.ok || !payload.goal || typeof payload.balanceKes !== "number" || typeof payload.savingsBalanceKes !== "number" || !payload.activity || !payload.audit) {
        toast.push(payload.error ?? "Could not add funds.", "warn");
        return;
      }
      onFunded({
        goal: payload.goal,
        balanceKes: payload.balanceKes,
        savingsBalanceKes: payload.savingsBalanceKes,
        activity: payload.activity,
        audit: payload.audit,
      });
      toast.push(`+${kes(amountKes)} added to ${goal.name}.`, "success");
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title={`Add funds · ${goal.name}`}
      subtitle={`Current ${kes(goal.currentKes)} of ${kes(goal.targetKes)}`}
      eyebrow="S2 · Savings"
      size="sm"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>Cancel</button>
          <button
            type="button"
            className="wm-btn wm-btn--primary wm-btn--sm"
            disabled={busy || amountKes < 100 || (source === "wallet" && amountKes > balanceKes)}
            onClick={submit}
          >
            {busy ? "Saving…" : `Add ${kes(amountKes)}`}
          </button>
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        <div className="d-flex gap-2">
          <button type="button" className={`wm-btn wm-btn--sm flex-grow-1 ${source === "wallet" ? "wm-btn--primary" : "wm-btn--outline"}`} onClick={() => setSource("wallet")}>
            Wallet ({kes(balanceKes)})
          </button>
          <button type="button" className={`wm-btn wm-btn--sm flex-grow-1 ${source === "virtual" ? "wm-btn--primary" : "wm-btn--outline"}`} onClick={() => setSource("virtual")}>
            Virtual ••4190
          </button>
        </div>
        <div>
          <label className="wm-label" htmlFor="ag-amt">Amount (KES)</label>
          <input id="ag-amt" type="number" className="form-control mt-1 wm-num" min={100} value={amountKes} onChange={(e) => setAmountKes(Math.max(0, Number(e.target.value) || 0))} />
        </div>
        <div className="d-flex flex-wrap gap-2">
          {[500, 1000, 2000, 5000].map((v) => (
            <button key={v} type="button" className={`wm-btn wm-btn--sm ${amountKes === v ? "wm-btn--primary" : "wm-btn--outline"}`} onClick={() => setAmountKes(v)}>
              {kes(v)}
            </button>
          ))}
        </div>
      </div>
    </Overlay>
  );
}

/* 6 — Wallet Activity Detail Drawer (3 Tabs) */
export function WalletActivityDrawer({
  open,
  activity,
  onClose,
}: {
  open: boolean;
  activity: WalletActivity | null;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<"summary" | "ledger" | "audit">("summary");
  useEffect(() => { if (open) setTab("summary"); }, [open, activity?.id]);
  if (!activity) return null;
  const pos = activity.amountKes > 0;
  const tMeta = walletTypeMeta[activity.type];

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title={activity.title}
      subtitle={`${activity.ref} · ${activity.at}`}
      eyebrow="S3 · Wallet activity"
      kind="drawer"
      footer={
        <>
          <Link href="/finance/transactions" className="wm-btn wm-btn--outline wm-btn--sm">All records (F-2)</Link>
          <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={onClose}>Done</button>
        </>
      }
    >
      <div className="d-flex flex-wrap gap-2 mb-3">
        <span className="wm-chip" style={chipStyle(tMeta.tone)}>{tMeta.label}</span>
        <span className="wm-chip wm-chip--dot" style={chipStyle(activity.status === "confirmed" ? "--brand-secondary" : activity.status === "pending" ? "--brand-warning" : "--brand-danger")}>
          {activity.status}
        </span>
        <span className="wm-chip wm-chip--neutral">{activity.channel}</span>
      </div>
      <div className="d-flex gap-1 mb-3" role="tablist">
        {([["summary", "Summary"], ["ledger", "Ledger"], ["audit", "Audit"]] as const).map(([key, label]) => (
          <button key={key} type="button" role="tab" aria-selected={tab === key} className={`wm-btn wm-btn--sm ${tab === key ? "wm-btn--navy" : "wm-btn--ghost"}`} onClick={() => setTab(key)}>
            {label}
          </button>
        ))}
      </div>

      {tab === "summary" ? (
        <div className="d-flex flex-column gap-3">
          <div className="wm-card p-3" style={{ background: "var(--surface-2)" }}>
            <div className="wm-label">Amount</div>
            <div className="wm-num" style={{ fontSize: "1.4rem", fontWeight: 700, color: pos ? "var(--brand-secondary)" : "var(--text-primary)" }}>
              {pos ? "+" : ""}{kes(activity.amountKes)}
            </div>
            <div className="wm-muted wm-num" style={{ fontSize: "0.75rem" }}>Balance after: {kes(activity.balanceAfterKes)}</div>
          </div>
          <div><div className="wm-label">Counterparty</div><div style={{ fontSize: "0.8125rem" }}>{activity.counterparty}</div></div>
          <div><div className="wm-label">Ledger reference</div><div className="wm-num" style={{ fontSize: "0.8125rem" }}>{activity.ledgerRef}</div></div>
          <div><div className="wm-label">Note</div><div style={{ fontSize: "0.8125rem" }}>{activity.note}</div></div>
        </div>
      ) : null}

      {tab === "ledger" ? (
        <div className="d-flex flex-column gap-2">
          <div className="d-flex justify-content-between p-2 px-3" style={{ border: "1px solid var(--border-subtle)", borderRadius: 10 }}>
            <span className="wm-chip" style={chipStyle("--brand-danger")}>Debit</span>
            <span style={{ fontSize: "0.8125rem" }}>{pos ? activity.channel : "Workmo Wallet · WM-WAL-0081"}</span>
            <strong className="wm-num">{kes(Math.abs(activity.amountKes))}</strong>
          </div>
          <div className="d-flex justify-content-between p-2 px-3" style={{ border: "1px solid var(--border-subtle)", borderRadius: 10 }}>
            <span className="wm-chip" style={chipStyle("--brand-secondary")}>Credit</span>
            <span style={{ fontSize: "0.8125rem" }}>{pos ? "Workmo Wallet · WM-WAL-0081" : activity.counterparty}</span>
            <strong className="wm-num">{kes(Math.abs(activity.amountKes))}</strong>
          </div>
        </div>
      ) : null}

      {tab === "audit" ? (
        <div className="wm-card p-3" style={{ background: "var(--surface-2)" }}>
          <div className="wm-label">Immutable entry</div>
          <p className="mb-0" style={{ fontSize: "0.8125rem" }}>Posted {activity.at} · {activity.ledgerRef} · status {activity.status}.</p>
        </div>
      ) : null}
    </Overlay>
  );
}
