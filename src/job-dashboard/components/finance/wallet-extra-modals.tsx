"use client";

import Link from "@/compat/link";
import { useEffect, useState } from "react";
import { Overlay } from "@/job-dashboard/components/ui/overlay";
import { useToast } from "@/job-dashboard/components/ui/toast";
import { chipStyle, kes } from "@/job-dashboard/lib/format";
import {
  walletTypeMeta,
  type SavingsGoal,
  type ScheduledTransfer,
  type WalletActivity,
  type WalletAuditItem,
  type WalletTxType,
} from "@/job-dashboard/data/wallet";

/* 7 — Quick Top-Up Simulator Modal (Medium + F-7 deep link) */
export function TopUpQuickModal({
  open,
  onClose,
  onCredited,
}: {
  open: boolean;
  onClose: () => void;
  onCredited: (res: { balanceKes: number; savingsBalanceKes: number; dailyUsedKes: number; activity: WalletActivity; audit: WalletAuditItem }) => void;
}) {
  const toast = useToast();
  const [rail, setRail] = useState("M-Pesa STK ••••78");
  const [amountKes, setAmountKes] = useState(5000);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      setRail("M-Pesa STK ••••78");
      setAmountKes(5000);
    }
  }, [open]);

  const submit = async () => {
    setBusy(true);
    try {
      const response = await fetch("/api/finance/wallet/move", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "sim-topup", amountKes, destinationLabel: rail, note: "Quick wallet top-up" }),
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
        toast.push(payload.error ?? "Top-up failed.", "warn");
        return;
      }
      onCredited({
        balanceKes: payload.balanceKes,
        savingsBalanceKes: payload.savingsBalanceKes,
        dailyUsedKes: payload.dailyUsedKes,
        activity: payload.activity,
        audit: payload.audit,
      });
      toast.push(`+${kes(amountKes)} credited via ${rail} (SIMULATED).`, "success");
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Top up wallet"
      subtitle="Instant M-Pesa STK, bank EFT, or open full Deposits (F-7)"
      eyebrow="S1 · Top up"
      size="md"
      footer={
        <>
          <Link href="/finance/deposits" className="wm-btn wm-btn--outline wm-btn--sm">Full Deposits (F-7)</Link>
          <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" disabled={busy || amountKes < 100} onClick={submit}>
            {busy ? "Crediting…" : `Simulate +${kes(amountKes)}`}
          </button>
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        <div>
          <label className="wm-label" htmlFor="tu-rail">Funding rail</label>
          <select id="tu-rail" className="form-select mt-1" value={rail} onChange={(e) => setRail(e.target.value)}>
            <option>M-Pesa STK ••••78</option>
            <option>Equity Bank ••••4412</option>
            <option>Cash Agent · Bungoma</option>
          </select>
        </div>
        <div>
          <label className="wm-label" htmlFor="tu-amt">Amount (KES)</label>
          <input id="tu-amt" type="number" className="form-control mt-1 wm-num" min={100} max={200000} value={amountKes} onChange={(e) => setAmountKes(Math.max(0, Number(e.target.value) || 0))} />
        </div>
        <div className="d-flex flex-wrap gap-2">
          {[1000, 3000, 5000, 10000].map((v) => (
            <button key={v} type="button" className={`wm-btn wm-btn--sm ${amountKes === v ? "wm-btn--primary" : "wm-btn--outline"}`} onClick={() => setAmountKes(v)}>
              {kes(v)}
            </button>
          ))}
        </div>
        <span className="wm-sim-badge align-self-start">SIMULATED M-PESA STK PUSH</span>
      </div>
    </Overlay>
  );
}

/* 8 — Quick Withdraw Modal (Medium + F-8 deep link) */
export function WithdrawQuickModal({
  open,
  balanceKes,
  onClose,
  onWithdrawn,
}: {
  open: boolean;
  balanceKes: number;
  onClose: () => void;
  onWithdrawn: (res: { balanceKes: number; savingsBalanceKes: number; dailyUsedKes: number; activity: WalletActivity; audit: WalletAuditItem }) => void;
}) {
  const toast = useToast();
  const [dest, setDest] = useState("Primary M-Pesa ••••78");
  const [amountKes, setAmountKes] = useState(2000);
  const [pin, setPin] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      setDest("Primary M-Pesa ••••78");
      setAmountKes(Math.min(2000, Math.max(100, balanceKes)));
      setPin("");
    }
  }, [open, balanceKes]);

  const submit = async () => {
    setBusy(true);
    try {
      const response = await fetch("/api/finance/wallet/move", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "sim-withdraw",
          amountKes,
          destinationLabel: dest,
          note: "Quick wallet withdrawal",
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
        toast.push(payload.error ?? "Withdrawal failed.", "warn");
        return;
      }
      onWithdrawn({
        balanceKes: payload.balanceKes,
        savingsBalanceKes: payload.savingsBalanceKes,
        dailyUsedKes: payload.dailyUsedKes,
        activity: payload.activity,
        audit: payload.audit,
      });
      toast.push(`${payload.activity.ref} sent to ${dest} (SIMULATED).`, "warn");
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Withdraw from wallet"
      subtitle={`Available ${kes(balanceKes)} · or open full Withdrawals (F-8)`}
      eyebrow="S1 · Withdraw"
      size="md"
      footer={
        <>
          <Link href="/finance/withdrawals" className="wm-btn wm-btn--outline wm-btn--sm">Full Withdrawals (F-8)</Link>
          <button
            type="button"
            className="wm-btn wm-btn--primary wm-btn--sm"
            disabled={busy || pin.length !== 4 || amountKes < 100 || amountKes > balanceKes}
            onClick={submit}
          >
            {busy ? "Sending…" : `Withdraw ${kes(amountKes)}`}
          </button>
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        <div>
          <label className="wm-label" htmlFor="wd-dest">Whitelisted destination</label>
          <select id="wd-dest" className="form-select mt-1" value={dest} onChange={(e) => setDest(e.target.value)}>
            <option>Primary M-Pesa ••••78</option>
            <option>Equity Bank ••••4412</option>
            <option>KCB Bank ••••9071</option>
          </select>
        </div>
        <div>
          <label className="wm-label" htmlFor="wd-amt">Amount (KES 100 – {kes(balanceKes)})</label>
          <input id="wd-amt" type="number" className="form-control mt-1 wm-num" min={100} max={balanceKes} value={amountKes} onChange={(e) => setAmountKes(Math.max(0, Number(e.target.value) || 0))} />
        </div>
        <div className="d-flex align-items-end gap-2">
          <div className="flex-grow-1">
            <label className="wm-label" htmlFor="wd-pin">Wallet PIN (4 digits)</label>
            <input id="wd-pin" type="password" inputMode="numeric" className="form-control mt-1 wm-num" style={{ letterSpacing: "0.4em" }} maxLength={4} value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 4))} />
          </div>
          <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setPin("2468")}>Demo PIN</button>
        </div>
        <span className="wm-sim-badge align-self-start">SIMULATED PAYOUT · PIN VALIDATED IN BROWSER</span>
      </div>
    </Overlay>
  );
}

/* 9 — Move Wallet ↔ Savings Modal (Small) */
export function MoveToSavingsModal({
  open,
  balanceKes,
  savingsKes,
  onClose,
  onMoved,
}: {
  open: boolean;
  balanceKes: number;
  savingsKes: number;
  onClose: () => void;
  onMoved: (res: { balanceKes: number; savingsBalanceKes: number; dailyUsedKes: number; activity: WalletActivity; audit: WalletAuditItem }) => void;
}) {
  const toast = useToast();
  const [dir, setDir] = useState<"to-savings" | "from-savings">("to-savings");
  const [amountKes, setAmountKes] = useState(2500);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      setDir("to-savings");
      setAmountKes(Math.min(2500, Math.max(100, balanceKes)));
    }
  }, [open, balanceKes]);

  const max = dir === "to-savings" ? balanceKes : savingsKes;

  const submit = async () => {
    setBusy(true);
    try {
      const response = await fetch("/api/finance/wallet/move", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: dir, amountKes, destinationLabel: "WORKMO Savings Vault", note: "Internal savings move" }),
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
      toast.push(`${kes(amountKes)} moved ${dir === "to-savings" ? "into savings" : "to wallet"}.`, "success");
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Move to / from savings"
      subtitle={`Wallet ${kes(balanceKes)} · Savings ${kes(savingsKes)}`}
      eyebrow="S4 · Savings vault"
      size="sm"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>Cancel</button>
          <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" disabled={busy || amountKes < 100 || amountKes > max} onClick={submit}>
            {busy ? "Moving…" : `Move ${kes(amountKes)}`}
          </button>
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        <div className="d-flex gap-2">
          <button type="button" className={`wm-btn wm-btn--sm flex-grow-1 ${dir === "to-savings" ? "wm-btn--primary" : "wm-btn--outline"}`} onClick={() => setDir("to-savings")}>Wallet → Savings</button>
          <button type="button" className={`wm-btn wm-btn--sm flex-grow-1 ${dir === "from-savings" ? "wm-btn--primary" : "wm-btn--outline"}`} onClick={() => setDir("from-savings")}>Savings → Wallet</button>
        </div>
        <div>
          <label className="wm-label" htmlFor="ms-amt">Amount (max {kes(max)})</label>
          <input id="ms-amt" type="number" className="form-control mt-1 wm-num" min={100} max={max} value={amountKes} onChange={(e) => setAmountKes(Math.max(0, Number(e.target.value) || 0))} />
        </div>
      </div>
    </Overlay>
  );
}

/* 10 — Move Wallet ↔ Virtual Account Modal (Small) */
export function MoveToVirtualModal({
  open,
  balanceKes,
  virtualBalanceKes,
  onClose,
  onMoved,
}: {
  open: boolean;
  balanceKes: number;
  virtualBalanceKes: number;
  onClose: () => void;
  onMoved: (res: { balanceKes: number; savingsBalanceKes: number; dailyUsedKes: number; activity: WalletActivity; audit: WalletAuditItem }) => void;
}) {
  const toast = useToast();
  const [dir, setDir] = useState<"to-virtual" | "from-virtual">("to-virtual");
  const [amountKes, setAmountKes] = useState(3000);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      setDir("to-virtual");
      setAmountKes(Math.min(3000, Math.max(100, balanceKes)));
    }
  }, [open, balanceKes]);

  const max = dir === "to-virtual" ? balanceKes : virtualBalanceKes;

  const submit = async () => {
    setBusy(true);
    try {
      const response = await fetch("/api/finance/wallet/move", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: dir, amountKes, destinationLabel: "Equity Virtual ••4190", note: "Internal wallet ↔ virtual move" }),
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
      toast.push(`${kes(amountKes)} moved ${dir === "to-virtual" ? "to virtual account" : "into wallet"}.`, "success");
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Move wallet ↔ virtual account"
      subtitle={`Wallet ${kes(balanceKes)} · Virtual ${kes(virtualBalanceKes)}`}
      eyebrow="S4 · Internal ledger"
      size="sm"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>Cancel</button>
          <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" disabled={busy || amountKes < 100 || amountKes > max} onClick={submit}>
            {busy ? "Moving…" : `Move ${kes(amountKes)}`}
          </button>
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        <div className="d-flex gap-2">
          <button type="button" className={`wm-btn wm-btn--sm flex-grow-1 ${dir === "to-virtual" ? "wm-btn--primary" : "wm-btn--outline"}`} onClick={() => setDir("to-virtual")}>Wallet → Virtual</button>
          <button type="button" className={`wm-btn wm-btn--sm flex-grow-1 ${dir === "from-virtual" ? "wm-btn--primary" : "wm-btn--outline"}`} onClick={() => setDir("from-virtual")}>Virtual → Wallet</button>
        </div>
        <div>
          <label className="wm-label" htmlFor="mv-amt">Amount (max {kes(max)})</label>
          <input id="mv-amt" type="number" className="form-control mt-1 wm-num" min={100} max={max} value={amountKes} onChange={(e) => setAmountKes(Math.max(0, Number(e.target.value) || 0))} />
        </div>
      </div>
    </Overlay>
  );
}

/* 11 — Wallet Activity Filter Drawer */
export function WalletFilterDrawer({
  open,
  onClose,
  types,
  direction,
  status,
  onChange,
  onReset,
  resultCount,
}: {
  open: boolean;
  onClose: () => void;
  types: WalletTxType[];
  direction: "all" | "in" | "out";
  status: string;
  onChange: (vals: { types: WalletTxType[]; direction: "all" | "in" | "out"; status: string }) => void;
  onReset: () => void;
  resultCount: number;
}) {
  const [t, setT] = useState<WalletTxType[]>(types);
  const [d, setD] = useState(direction);
  const [s, setS] = useState(status);

  useEffect(() => {
    if (!open) return;
    setT(types);
    setD(direction);
    setS(status);
  }, [open, types, direction, status]);

  const toggle = (item: WalletTxType) => setT((cur) => (cur.includes(item) ? cur.filter((x) => x !== item) : [...cur, item]));

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Filter wallet activity"
      eyebrow="S3 · Filters"
      kind="drawer"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => { onReset(); onClose(); }}>Reset</button>
          <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => { onChange({ types: t, direction: d, status: s }); onClose(); }}>
            Apply ({resultCount})
          </button>
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        <div>
          <span className="wm-label">Direction</span>
          <div className="d-flex gap-2 mt-1">
            {([["all", "All"], ["in", "Credits"], ["out", "Debits"]] as const).map(([key, label]) => (
              <button key={key} type="button" className={`wm-btn wm-btn--sm ${d === key ? "wm-btn--primary" : "wm-btn--outline"}`} onClick={() => setD(key)}>{label}</button>
            ))}
          </div>
        </div>
        <div>
          <span className="wm-label">Status</span>
          <div className="d-flex gap-2 mt-1">
            {["all", "confirmed", "pending", "failed"].map((st) => (
              <button key={st} type="button" className={`wm-btn wm-btn--sm ${s === st ? "wm-btn--primary" : "wm-btn--outline"}`} onClick={() => setS(st)}>{st}</button>
            ))}
          </div>
        </div>
        <div>
          <span className="wm-label">Transaction type</span>
          <div className="d-flex flex-wrap gap-1 mt-1">
            {(Object.keys(walletTypeMeta) as WalletTxType[]).map((k) => (
              <button
                key={k}
                type="button"
                className={`wm-btn wm-btn--sm ${t.includes(k) ? "wm-btn--primary" : "wm-btn--outline"}`}
                onClick={() => toggle(k)}
              >
                {walletTypeMeta[k].label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </Overlay>
  );
}

/* 12 — Create Scheduled Transfer 3-Step Wizard (Medium) */
export function CreateScheduledWizard({
  open,
  goals,
  onClose,
  onCreated,
}: {
  open: boolean;
  goals: SavingsGoal[];
  onClose: () => void;
  onCreated: (schedule: ScheduledTransfer, audit: WalletAuditItem) => void;
}) {
  const toast = useToast();
  const [step, setStep] = useState(1);
  const [title, setTitle] = useState("Monthly savings split");
  const [kind, setKind] = useState<ScheduledTransfer["kind"]>("savings-goal");
  const [destination, setDestination] = useState(goals[0]?.name ?? "WORKMO Savings Vault");
  const [amountKes, setAmountKes] = useState(3000);
  const [cadence, setCadence] = useState<ScheduledTransfer["cadence"]>("Monthly · 28th");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setStep(1);
    setTitle("Monthly savings split");
    setKind("savings-goal");
    setDestination(goals[0]?.name ?? "WORKMO Savings Vault");
    setAmountKes(3000);
    setCadence("Monthly · 28th");
  }, [open, goals]);

  const submit = async () => {
    setBusy(true);
    try {
      const response = await fetch("/api/finance/wallet/scheduled", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, kind, destination, amountKes, cadence, nextRun: "28 Feb 2025 · 08:00 EAT" }),
      });
      const payload = (await response.json()) as { ok: boolean; schedule?: ScheduledTransfer; audit?: WalletAuditItem; error?: string };
      if (!payload.ok || !payload.schedule || !payload.audit) {
        toast.push(payload.error ?? "Could not create schedule.", "warn");
        return;
      }
      onCreated(payload.schedule, payload.audit);
      toast.push(`${payload.schedule.ref} activated (SIMULATED).`, "success");
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="New scheduled transfer"
      subtitle="Automate savings goals, salary splits, or monthly upkeep"
      eyebrow="S6 · Scheduled"
      size="md"
      footer={
        <>
          {step > 1 ? <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => setStep(step - 1)}>Back</button> : <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>Cancel</button>}
          {step < 3 ? (
            <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" disabled={step === 1 && title.trim().length < 3} onClick={() => setStep(step + 1)}>
              Continue <i className="bi bi-arrow-right" aria-hidden="true" />
            </button>
          ) : (
            <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" disabled={busy || amountKes < 200} onClick={submit}>
              {busy ? "Saving…" : "Activate schedule"}
            </button>
          )}
        </>
      }
    >
      {step === 1 ? (
        <div className="d-flex flex-column gap-3">
          <div>
            <label className="wm-label" htmlFor="sch-title">Schedule title</label>
            <input id="sch-title" className="form-control mt-1" value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div>
            <label className="wm-label" htmlFor="sch-kind">Type</label>
            <select
              id="sch-kind"
              className="form-select mt-1"
              value={kind}
              onChange={(e) => {
                const k = e.target.value as ScheduledTransfer["kind"];
                setKind(k);
                setDestination(k === "savings-goal" ? (goals[0]?.name ?? "Savings Goal") : k === "virtual-account" ? "Equity Virtual ••4190" : k === "linked-bank" ? "Equity Bank ••••4412" : k === "p2p" ? "WM-WAL-0018 · Faith Chebet" : "WORKMO Savings Vault");
              }}
            >
              <option value="savings-goal">Salary split → Savings goal</option>
              <option value="savings-vault">Monthly savings vault</option>
              <option value="virtual-account">Virtual account sweep</option>
              <option value="linked-bank">Linked bank transfer</option>
              <option value="p2p">Member recurring transfer</option>
            </select>
          </div>
        </div>
      ) : null}
      {step === 2 ? (
        <div className="d-flex flex-column gap-3">
          <div>
            <label className="wm-label" htmlFor="sch-dest">Destination</label>
            <input id="sch-dest" className="form-control mt-1" value={destination} onChange={(e) => setDestination(e.target.value)} />
          </div>
          <div className="row g-2">
            <div className="col-6">
              <label className="wm-label" htmlFor="sch-amt">Amount (KES)</label>
              <input id="sch-amt" type="number" className="form-control mt-1 wm-num" min={200} value={amountKes} onChange={(e) => setAmountKes(Math.max(200, Number(e.target.value) || 0))} />
            </div>
            <div className="col-6">
              <label className="wm-label" htmlFor="sch-cad">Cadence</label>
              <select id="sch-cad" className="form-select mt-1" value={cadence} onChange={(e) => setCadence(e.target.value as ScheduledTransfer["cadence"])}>
                <option>Monthly · 28th</option>
                <option>Monthly · 1st</option>
                <option>Bi-weekly · Fri</option>
                <option>Weekly · Mon</option>
              </select>
            </div>
          </div>
        </div>
      ) : null}
      {step === 3 ? (
        <div className="d-flex flex-column gap-2">
          <div className="wm-card p-3" style={{ background: "var(--surface-2)" }}>
            <div className="wm-label">Review schedule</div>
            <div style={{ fontWeight: 700 }}>{title}</div>
            <div className="wm-num">{kes(amountKes)} · {cadence} → {destination}</div>
          </div>
          <span className="wm-sim-badge align-self-start">SIMULATED RECURRING RULE</span>
        </div>
      ) : null}
    </Overlay>
  );
}

/* 13 — Scheduled Transfer Detail Modal (Medium) */
export function ScheduledDetailModal({
  open,
  schedule,
  onClose,
  onToggle,
}: {
  open: boolean;
  schedule: ScheduledTransfer | null;
  onClose: () => void;
  onToggle: (schedule: ScheduledTransfer) => void;
}) {
  const toast = useToast();
  if (!schedule) return null;
  return (
    <Overlay
      open={open}
      onClose={onClose}
      title={schedule.title}
      subtitle={`${schedule.ref} · ${schedule.cadence}`}
      eyebrow="Scheduled transfer"
      size="sm"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => { toast.push(`SIMULATED run: ${schedule.title} (${kes(schedule.amountKes)}).`, "info"); onClose(); }}>
            Run now (SIM)
          </button>
          <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => { onToggle(schedule); onClose(); }}>
            {schedule.status === "active" ? "Pause rule" : "Resume rule"}
          </button>
        </>
      }
    >
      <div className="d-flex flex-column gap-2" style={{ fontSize: "0.8125rem" }}>
        <div className="d-flex justify-content-between"><span className="wm-muted">Destination</span><strong>{schedule.destination}</strong></div>
        <div className="d-flex justify-content-between"><span className="wm-muted">Amount</span><strong className="wm-num">{kes(schedule.amountKes)}</strong></div>
        <div className="d-flex justify-content-between"><span className="wm-muted">Next run</span><strong className="wm-num">{schedule.nextRun}</strong></div>
        <div className="d-flex justify-content-between"><span className="wm-muted">Completed runs</span><strong className="wm-num">{schedule.runsCompleted}</strong></div>
      </div>
    </Overlay>
  );
}

/* 14 — Request Limit Increase Modal (Admin-Configurable · Medium) */
export function RequestLimitModal({
  open,
  currentDailyKes,
  currentMaxBalKes,
  onClose,
  onSubmitted,
}: {
  open: boolean;
  currentDailyKes: number;
  currentMaxBalKes: number;
  onClose: () => void;
  onSubmitted: (audit: WalletAuditItem) => void;
}) {
  const toast = useToast();
  const [dailyKes, setDailyKes] = useState(250000);
  const [maxBalKes, setMaxBalKes] = useState(1000000);
  const [reason, setReason] = useState("Receiving full overseas salary & moving family plot funds.");
  const [twoFa, setTwoFa] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      setDailyKes(Math.max(currentDailyKes, 250000));
      setMaxBalKes(Math.max(currentMaxBalKes, 1000000));
      setReason("Receiving full overseas salary & moving family plot funds.");
      setTwoFa("");
    }
  }, [open, currentDailyKes, currentMaxBalKes]);

  const submit = async () => {
    setBusy(true);
    try {
      const response = await fetch("/api/finance/wallet/limits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dailyTransferCapKes: dailyKes, maxBalanceKes: maxBalKes, reason, twoFactorCode: twoFa }),
      });
      const payload = (await response.json()) as { ok: boolean; ref?: string; audit?: WalletAuditItem; error?: string };
      if (!payload.ok || !payload.audit) {
        toast.push(payload.error ?? "Limit request failed.", "warn");
        return;
      }
      onSubmitted(payload.audit);
      toast.push(`${payload.ref} sent to admin review (SIMULATED).`, "success");
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Request wallet limit change"
      subtitle="Admin-configurable · requires 2FA + compliance review"
      eyebrow="S7 · Wallet limits"
      size="md"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>Cancel</button>
          <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" disabled={busy || twoFa.length !== 6 || reason.trim().length < 10} onClick={submit}>
            {busy ? "Sending…" : "Submit to admin"}
          </button>
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        <div className="row g-2">
          <div className="col-6">
            <label className="wm-label" htmlFor="lim-daily">Daily transfer cap</label>
            <input id="lim-daily" type="number" className="form-control mt-1 wm-num" step={25000} min={50000} max={500000} value={dailyKes} onChange={(e) => setDailyKes(Number(e.target.value) || 50000)} />
          </div>
          <div className="col-6">
            <label className="wm-label" htmlFor="lim-max">Max wallet balance</label>
            <input id="lim-max" type="number" className="form-control mt-1 wm-num" step={100000} min={250000} max={2000000} value={maxBalKes} onChange={(e) => setMaxBalKes(Number(e.target.value) || 250000)} />
          </div>
        </div>
        <div>
          <label className="wm-label" htmlFor="lim-reason">Reason (min 10 chars)</label>
          <textarea id="lim-reason" className="form-control mt-1" rows={2} value={reason} onChange={(e) => setReason(e.target.value)} />
        </div>
        <div className="d-flex align-items-end gap-2">
          <div className="flex-grow-1">
            <label className="wm-label" htmlFor="lim-2fa">6-digit 2FA code</label>
            <input id="lim-2fa" className="form-control mt-1 wm-num" maxLength={6} value={twoFa} onChange={(e) => setTwoFa(e.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="482913" />
          </div>
          <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setTwoFa("482913")}>Demo 2FA</button>
        </div>
        <span className="wm-sim-badge align-self-start">ADMIN-GATED · SIMULATED QUEUE</span>
      </div>
    </Overlay>
  );
}

/* 15 — Wallet PIN Manage 3-Step Wizard (Medium · 4-eyes, PIN never stored) */
export function WalletPinManageWizard({
  open,
  onClose,
  onSubmitted,
}: {
  open: boolean;
  onClose: () => void;
  onSubmitted: (audit: WalletAuditItem) => void;
}) {
  const toast = useToast();
  const [step, setStep] = useState(1);
  const [pin, setPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [reason, setReason] = useState("Routine wallet PIN update.");
  const [twoFa, setTwoFa] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setStep(1);
    setPin("");
    setConfirmPin("");
    setReason("Routine wallet PIN update.");
    setTwoFa("");
  }, [open]);

  const pinOk = pin.length === 4 && pin === confirmPin;

  const submit = async () => {
    setBusy(true);
    try {
      const response = await fetch("/api/finance/wallet/security", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "pin-change", reason, twoFactorCode: twoFa, pinConfirmed: pinOk }),
      });
      const payload = (await response.json()) as { ok: boolean; ref?: string; audit?: WalletAuditItem; error?: string };
      if (!payload.ok || !payload.audit) {
        toast.push(payload.error ?? "PIN update failed.", "warn");
        return;
      }
      onSubmitted(payload.audit);
      toast.push(`${payload.ref} submitted for 4-eyes admin co-sign. PIN not stored.`, "success");
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Change wallet PIN"
      subtitle="Separate from login password · requires 2FA + admin co-sign (4-eyes)"
      eyebrow="S8 · Security"
      size="md"
      footer={
        <>
          {step > 1 ? <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => setStep(step - 1)}>Back</button> : <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>Cancel</button>}
          {step < 3 ? (
            <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" disabled={step === 1 && !pinOk} onClick={() => setStep(step + 1)}>
              Continue <i className="bi bi-arrow-right" aria-hidden="true" />
            </button>
          ) : (
            <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" disabled={busy || twoFa.length !== 6} onClick={submit}>
              {busy ? "Submitting…" : "Request 4-eyes co-sign"}
            </button>
          )}
        </>
      }
    >
      {step === 1 ? (
        <div className="d-flex flex-column gap-3">
          <div>
            <label className="wm-label" htmlFor="wp-new">New 4-digit PIN</label>
            <input id="wp-new" type="password" inputMode="numeric" className="form-control mt-1 wm-num" style={{ letterSpacing: "0.45em" }} maxLength={4} value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 4))} />
          </div>
          <div>
            <label className="wm-label" htmlFor="wp-conf">Confirm new PIN</label>
            <input id="wp-conf" type="password" inputMode="numeric" className="form-control mt-1 wm-num" style={{ letterSpacing: "0.45em" }} maxLength={4} value={confirmPin} onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, "").slice(0, 4))} />
          </div>
          <p className="mb-0 wm-muted" style={{ fontSize: "0.75rem" }}>Validated locally in your browser; never sent or stored on disk.</p>
        </div>
      ) : null}
      {step === 2 ? (
        <div>
          <label className="wm-label" htmlFor="wp-rsn">Reason</label>
          <input id="wp-rsn" className="form-control mt-1" value={reason} onChange={(e) => setReason(e.target.value)} />
        </div>
      ) : null}
      {step === 3 ? (
        <div className="d-flex flex-column gap-3">
          <div className="d-flex align-items-end gap-2">
            <div className="flex-grow-1">
              <label className="wm-label" htmlFor="wp-2fa">6-digit 2FA code</label>
              <input id="wp-2fa" className="form-control mt-1 wm-num" maxLength={6} value={twoFa} onChange={(e) => setTwoFa(e.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="482913" />
            </div>
            <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setTwoFa("482913")}>Demo 2FA</button>
          </div>
          <span className="wm-sim-badge align-self-start">4-EYES ADMIN CO-SIGN · SIMULATED</span>
        </div>
      ) : null}
    </Overlay>
  );
}

/* 16 — Wallet 2FA Challenge Modal (Small) */
export function WalletTwoFactorModal({
  open,
  onClose,
  onVerified,
}: {
  open: boolean;
  onClose: () => void;
  onVerified: (audit: WalletAuditItem) => void;
}) {
  const toast = useToast();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => { if (open) setCode(""); }, [open]);

  const submit = async () => {
    setBusy(true);
    try {
      const response = await fetch("/api/finance/wallet/security", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "two-factor", twoFactorCode: code }),
      });
      const payload = (await response.json()) as { ok: boolean; audit?: WalletAuditItem; error?: string };
      if (!payload.ok || !payload.audit) {
        toast.push(payload.error ?? "2FA verification failed.", "warn");
        return;
      }
      onVerified(payload.audit);
      toast.push("Wallet 2FA challenge verified (SIMULATED).", "success");
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="2FA authenticator check"
      subtitle="TOTP 30s active on WM-WAL-0081"
      eyebrow="S8 · 2FA"
      size="sm"
      footer={
        <>
          <Link href="/auth/2fa" className="wm-btn wm-btn--outline wm-btn--sm">2FA setup (A-8)</Link>
          <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" disabled={busy || code.length !== 6} onClick={submit}>
            {busy ? "Checking…" : "Verify code"}
          </button>
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        <div className="d-flex align-items-end gap-2">
          <div className="flex-grow-1">
            <label className="wm-label" htmlFor="w2fa-code">6-digit authenticator code</label>
            <input id="w2fa-code" className="form-control mt-1 wm-num" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="482913" />
          </div>
          <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => setCode("482913")}>Demo 2FA</button>
        </div>
        <span className="wm-sim-badge align-self-start">SIMULATED TOTP CHECK</span>
      </div>
    </Overlay>
  );
}

/* 17 — Full Wallet Audit Drawer (Wide Drawer) */
export function WalletAuditDrawer({ open, onClose, audit }: { open: boolean; onClose: () => void; audit: WalletAuditItem[] }) {
  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Wallet access & security audit"
      subtitle={`${audit.length} append-only entries · EAT`}
      eyebrow="S8 · Audit"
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
            <div className="wm-muted wm-num" style={{ fontSize: "0.6875rem" }}>{entry.ref} · {entry.actor} · {entry.ip}</div>
          </div>
        ))}
      </div>
    </Overlay>
  );
}

/* 18 — Wallet Receive QR Modal (Small) */
export function WalletQrModal({
  open,
  onClose,
  walletId,
  holderName,
}: {
  open: boolean;
  onClose: () => void;
  walletId: string;
  holderName: string;
}) {
  const toast = useToast();
  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Receive to Workmo Wallet"
      subtitle={`${holderName} · ${walletId}`}
      eyebrow="P2P receive QR"
      size="sm"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => { navigator.clipboard?.writeText(walletId); toast.push(`Copied ${walletId}.`, "success"); }}>
            Copy ID
          </button>
          <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={onClose}>Done</button>
        </>
      }
    >
      <div className="d-flex flex-column align-items-center gap-3">
        <div className="p-3" style={{ background: "var(--surface-1)", border: "1px solid var(--border-strong)", borderRadius: 14 }}>
          <svg width="156" height="156" viewBox="0 0 156 156" role="img" aria-label={`QR code for ${walletId}`}>
            {Array.from({ length: 64 }).map((_, i) => {
              const c = i % 8;
              const r = Math.floor(i / 8);
              const corner = (c < 2 && r < 2) || (c > 5 && r < 2) || (c < 2 && r > 5);
              const fill = corner || (i * 3 + r * 5 + c) % 2 === 0;
              return fill ? <rect key={i} x={c * 18 + 6} y={r * 18 + 6} width="14" height="14" rx="2" fill="var(--brand-navy)" /> : null;
            })}
          </svg>
        </div>
        <div className="wm-chip" style={chipStyle("--brand-primary")}>{walletId}</div>
        <span className="wm-sim-badge">SIMULATED P2P RECEIVE QR</span>
      </div>
    </Overlay>
  );
}
