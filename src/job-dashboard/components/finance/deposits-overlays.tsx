"use client";

import Link from "@/compat/link";
import { useEffect, useMemo, useState } from "react";
import { Overlay } from "@/job-dashboard/components/ui/overlay";
import { useToast } from "@/job-dashboard/components/ui/toast";
import { chipStyle, kes } from "@/job-dashboard/lib/format";
import type {
  DepositDestination,
  DepositRail,
  DepositRailSpec,
  DepositRecord,
  DepositStatus,
  ScheduledDeposit,
} from "@/job-dashboard/data/deposits";
import { calcDepositFee, depositDestinationMeta, depositRailSpecs, depositStatusMeta } from "@/job-dashboard/data/deposits";

/* ─── shared helpers ─── */
function StepStrip({ steps, current, accent = "--brand-primary" }: { steps: string[]; current: number; accent?: string }) {
  return (
    <ol className="d-flex flex-wrap gap-1 list-unstyled mb-3">
      {steps.map((label, idx) => {
        const num = idx + 1;
        const active = current >= num;
        return (
          <li key={label} className="flex-grow-1" style={{ minWidth: 76 }}>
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

function railFor(rail: DepositRail): DepositRailSpec {
  return depositRailSpecs.find((r) => r.rail === rail) ?? depositRailSpecs[0];
}

/* ─── 1. Deposit Wizard (5-step) ─── */
export function DepositWizard({
  open,
  onClose,
  initialDestination,
  initialRail,
  initialAmountKes,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  initialDestination?: DepositDestination;
  initialRail?: DepositRail;
  initialAmountKes?: number;
  onCreated: (record: DepositRecord) => void;
}) {
  const toast = useToast();
  const [step, setStep] = useState(1);
  const [destination, setDestination] = useState<DepositDestination>(initialDestination ?? "wallet");
  const [rail, setRail] = useState<DepositRail>(initialRail ?? "mpesa-stk");
  const [amountKes, setAmountKes] = useState(5000);
  const [phone, setPhone] = useState("+254 712 345 678");
  const [bankName, setBankName] = useState("Equity Bank");
  const [agentCode, setAgentCode] = useState("AG-KE-BGM-014");
  const [agentName, setAgentName] = useState("Mercy Wanjiru · Bungoma Town");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<DepositRecord | null>(null);

  const availableRails = useMemo(
    () => depositRailSpecs.filter((r) => r.destinations.includes(destination)),
    [destination],
  );
  const selectedRail = railFor(rail);
  const feeKes = calcDepositFee(rail, amountKes);
  const netKes = Math.max(0, amountKes - feeKes);

  useEffect(() => {
    if (!open) return;
    setStep(1);
    setDestination(initialDestination ?? "wallet");
    setRail(initialRail ?? "mpesa-stk");
    setAmountKes(5000);
    setPhone("+254 712 345 678");
    setBankName("Equity Bank");
    setAgentCode("AG-KE-BGM-014");
    setAgentName("Mercy Wanjiru · Bungoma Town");
    setNote("");
    setBusy(false);
    setDone(null);
  }, [open, initialDestination, initialRail]);

  useEffect(() => {
    if (!availableRails.some((r) => r.rail === rail) && availableRails[0]) {
      setRail(availableRails[0].rail);
    }
  }, [availableRails, rail]);

  const canNext =
    (step === 1 && Boolean(destination)) ||
    (step === 2 && Boolean(rail)) ||
    (step === 3 &&
      amountKes >= selectedRail.minKes &&
      amountKes <= selectedRail.maxKes &&
      (selectedRail.field !== "phone" || phone.replace(/\D/g, "").length >= 9) &&
      (selectedRail.field !== "bank" || bankName.trim().length >= 2) &&
      (selectedRail.field !== "agent" || agentCode.trim().length >= 3)) ||
    step === 4;

  const submit = async () => {
    setBusy(true);
    try {
      const response = await fetch("/api/finance/deposits", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ destination, rail, amountKes, phone, bankName, agentCode, agentName, note }),
      });
      const payload = (await response.json()) as { ok: boolean; record?: DepositRecord; error?: string };
      if (!payload.ok || !payload.record) {
        toast.push(payload.error ?? "Deposit could not be created.", "warn");
        return;
      }
      setDone(payload.record);
      onCreated(payload.record);
      const st = depositStatusMeta[payload.record.status];
      toast.push(`${payload.record.ref} ${st.label.toLowerCase()} — ${kes(payload.record.netKes)} net (SIMULATED).`, payload.record.status === "confirmed" ? "success" : "info");
      setStep(5);
    } catch {
      toast.push("Deposit service unavailable.", "warn");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title={done ? `Deposit ${depositStatusMeta[done.status].label.toLowerCase()}` : "Fund account"}
      subtitle={done ? `${done.ref} · ${done.railLabel}` : "M-Pesa, bank, cash agent, salary or member P2P — SIMULATED rails"}
      eyebrow="S2 · Deposit wizard"
      size="lg"
      footer={
        done ? (
          <>
            <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => { setDone(null); setStep(1); }}>New deposit</button>
            <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={onClose}>Done</button>
          </>
        ) : (
          <>
            <span className="me-auto wm-muted wm-num" style={{ fontSize: "0.75rem" }}>Step {step}/5 · net {kes(netKes)}</span>
            {step > 1 ? <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => setStep(step - 1)}>Back</button> : <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>Cancel</button>}
            {step < 4 ? (
              <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" disabled={!canNext} onClick={() => setStep(step + 1)}>Continue <i className="bi bi-arrow-right" aria-hidden="true" /></button>
            ) : step === 4 ? (
              <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={submit} disabled={busy}>{busy ? "Submitting…" : "Confirm deposit"}</button>
            ) : null}
          </>
        )
      }
    >
      {done ? (
        <div className="d-flex flex-column gap-3">
          <div className={`wm-card p-3${done.status === "confirmed" ? " wm-flash-received" : ""}`} style={{ borderLeft: `4px solid var(${depositStatusMeta[done.status].tone})`, background: "var(--surface-2)" }}>
            <div className="d-flex flex-wrap align-items-center gap-2">
              <span className="wm-chip wm-chip--dot" style={chipStyle(depositStatusMeta[done.status].tone)}>{depositStatusMeta[done.status].label}</span>
              <span className="wm-num ms-auto" style={{ fontWeight: 700 }}>{done.ref}</span>
            </div>
            <div className="wm-num mt-2" style={{ fontSize: "1.5rem", fontWeight: 700 }}>{kes(done.netKes)}</div>
            <div className="wm-muted" style={{ fontSize: "0.8125rem" }}>Credited net to {done.destinationLabel} via {done.railLabel}</div>
          </div>
          <div className="row g-2">
            <div className="col-6"><div className="wm-card p-2 px-3"><div className="wm-label">Fee</div><div className="wm-num" style={{ fontWeight: 600 }}>{kes(done.feeKes)}</div></div></div>
            <div className="col-6"><div className="wm-card p-2 px-3"><div className="wm-label">Channel ref</div><div className="wm-num" style={{ fontWeight: 600, fontSize: "0.8125rem" }}>{done.channelRef}</div></div></div>
            <div className="col-6"><div className="wm-card p-2 px-3"><div className="wm-label">Ledger</div><div className="wm-num" style={{ fontWeight: 600, fontSize: "0.8125rem" }}>{done.ledgerRef}</div></div></div>
            <div className="col-6"><div className="wm-card p-2 px-3"><div className="wm-label">Balance after</div><div className="wm-num" style={{ fontWeight: 600 }}>{done.balanceAfterKes ? kes(done.balanceAfterKes) : "Pending"}</div></div></div>
          </div>
          <span className="wm-sim-badge align-self-start">SIMULATED RAIL · NO REAL FUNDS MOVED</span>
        </div>
      ) : (
        <>
          <StepStrip steps={["Destination", "Rail", "Amount", "Review", "Confirm"]} current={step} accent="--brand-secondary" />

          {step === 1 ? (
            <div className="row g-3">
              {(["wallet", "virtual"] as DepositDestination[]).map((dest) => {
                const meta = depositDestinationMeta[dest];
                const active = destination === dest;
                return (
                  <div className="col-12 col-md-6" key={dest}>
                    <button
                      type="button"
                      className="wm-card p-3 w-100 h-100 text-start"
                      style={{ cursor: "pointer", borderColor: active ? "var(--brand-primary)" : "var(--border-subtle)", boxShadow: active ? "inset 0 0 0 1px var(--brand-primary)" : undefined }}
                      onClick={() => setDestination(dest)}
                      aria-pressed={active}
                    >
                      <div className="d-flex align-items-center gap-2">
                        <i className={`bi ${meta.icon}`} aria-hidden="true" style={{ color: "var(--brand-primary)", fontSize: "1.25rem" }} />
                        <strong style={{ fontSize: "0.9375rem" }}>{meta.label}</strong>
                        {active ? <i className="bi bi-check-circle-fill ms-auto" style={{ color: "var(--brand-primary)" }} aria-hidden="true" /> : null}
                      </div>
                      <div className="wm-num wm-muted mt-1" style={{ fontSize: "0.75rem" }}>{meta.account}</div>
                      <div className="wm-muted mt-2" style={{ fontSize: "0.75rem" }}>
                        {dest === "wallet" ? "For spending, P2P, and quick payments." : "For salary, repayments, and larger deposits."}
                      </div>
                    </button>
                  </div>
                );
              })}
            </div>
          ) : null}

          {step === 2 ? (
            <div className="row g-2">
              {availableRails.map((r) => {
                const active = rail === r.rail;
                return (
                  <div className="col-12 col-md-6" key={r.rail}>
                    <button
                      type="button"
                      className="wm-card p-3 w-100 h-100 text-start"
                      style={{ cursor: "pointer", borderColor: active ? `var(${r.tone})` : "var(--border-subtle)", boxShadow: active ? `inset 0 0 0 1px var(${r.tone})` : undefined }}
                      onClick={() => setRail(r.rail)}
                      aria-pressed={active}
                    >
                      <div className="d-flex align-items-center gap-2">
                        <i className={`bi ${r.icon}`} aria-hidden="true" style={{ color: `var(${r.tone})` }} />
                        <strong style={{ fontSize: "0.875rem" }}>{r.label}</strong>
                        <span className="wm-sim-badge ms-auto">{r.badge}</span>
                      </div>
                      <div className="wm-muted mt-1" style={{ fontSize: "0.75rem" }}>{r.summary}</div>
                      <div className="d-flex flex-wrap gap-2 mt-2 wm-num" style={{ fontSize: "0.6875rem" }}>
                        <span>ETA {r.eta}</span>
                        <span>·</span>
                        <span>{r.feeLabel}</span>
                      </div>
                    </button>
                  </div>
                );
              })}
            </div>
          ) : null}

          {step === 3 ? (
            <div className="d-flex flex-column gap-3">
              <div>
                <div className="d-flex justify-content-between align-items-baseline">
                  <label className="wm-label" htmlFor="dep-amt">Amount (KES)</label>
                  <span className="wm-muted wm-num" style={{ fontSize: "0.75rem" }}>{kes(selectedRail.minKes)} – {kes(selectedRail.maxKes)}</span>
                </div>
                <input
                  id="dep-amt"
                  type="number"
                  className="form-control mt-1 wm-num"
                  style={{ fontSize: "1.25rem", fontWeight: 700 }}
                  min={selectedRail.minKes}
                  max={selectedRail.maxKes}
                  value={amountKes}
                  onChange={(e) => setAmountKes(Math.max(0, Number(e.target.value) || 0))}
                />
                <div className="d-flex flex-wrap gap-2 mt-2">
                  {[1000, 2500, 5000, 10000, 25000].filter((v) => v >= selectedRail.minKes && v <= selectedRail.maxKes).map((v) => (
                    <button key={v} type="button" className={`wm-btn wm-btn--sm ${amountKes === v ? "wm-btn--primary" : "wm-btn--outline"}`} onClick={() => setAmountKes(v)}>{kes(v)}</button>
                  ))}
                </div>
                {amountKes > 0 && (amountKes < selectedRail.minKes || amountKes > selectedRail.maxKes) ? (
                  <div style={{ color: "var(--brand-danger)", fontSize: "0.75rem", marginTop: 4 }}>Enter between {kes(selectedRail.minKes)} and {kes(selectedRail.maxKes)}.</div>
                ) : null}
              </div>

              {selectedRail.field === "phone" ? (
                <div>
                  <label className="wm-label" htmlFor="dep-phone">M-Pesa phone number</label>
                  <input id="dep-phone" className="form-control mt-1" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+254 7•• ••• •78" />
                </div>
              ) : null}
              {selectedRail.field === "bank" ? (
                <div>
                  <label className="wm-label" htmlFor="dep-bank">Sending bank</label>
                  <select id="dep-bank" className="form-select mt-1" value={bankName} onChange={(e) => setBankName(e.target.value)}>
                    {["Equity Bank", "KCB Bank", "Co-operative Bank", "NCBA", "Absa Kenya", "Stanbic Bank"].map((b) => <option key={b}>{b}</option>)}
                  </select>
                </div>
              ) : null}
              {selectedRail.field === "agent" ? (
                <div className="row g-2">
                  <div className="col-12 col-sm-6">
                    <label className="wm-label" htmlFor="dep-agent-code">Agent code</label>
                    <input id="dep-agent-code" className="form-control mt-1" value={agentCode} onChange={(e) => setAgentCode(e.target.value)} placeholder="AG-KE-..." />
                  </div>
                  <div className="col-12 col-sm-6">
                    <label className="wm-label" htmlFor="dep-agent-name">Agent name (optional)</label>
                    <input id="dep-agent-name" className="form-control mt-1" value={agentName} onChange={(e) => setAgentName(e.target.value)} />
                  </div>
                </div>
              ) : null}
              {selectedRail.field === "salary" ? (
                <div className="wm-card p-3" style={{ background: "var(--surface-2)" }}>
                  <div className="wm-label">Salary redirect source</div>
                  <div style={{ fontWeight: 600, fontSize: "0.875rem" }}>Al Noor Facilities Co. · Saudi Arabia</div>
                  <div className="wm-muted" style={{ fontSize: "0.75rem" }}>100% of KES 88,000 routed to Equity Virtual ••4190 on the 28th.</div>
                </div>
              ) : null}
              {selectedRail.field === "member" ? (
                <div>
                  <label className="wm-label" htmlFor="dep-member">Request from (member / note)</label>
                  <input id="dep-member" className="form-control mt-1" value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Faith Chebet (WM-WAL-0018)" />
                </div>
              ) : null}

              <div>
                <label className="wm-label" htmlFor="dep-note">Note (optional)</label>
                <input id="dep-note" className="form-control mt-1" value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. February rent top-up" />
              </div>
            </div>
          ) : null}

          {step === 4 ? (
            <div className="d-flex flex-column gap-3">
              <div className="wm-card p-3" style={{ background: "var(--surface-2)" }}>
                <div className="wm-label">Review deposit</div>
                <div className="wm-num mt-1" style={{ fontSize: "1.5rem", fontWeight: 700 }}>{kes(amountKes)}</div>
                <div style={{ fontSize: "0.8125rem" }}>{selectedRail.label} → {depositDestinationMeta[destination].label}</div>
              </div>
              <div className="row g-2" style={{ fontSize: "0.8125rem" }}>
                <div className="col-6"><span className="wm-muted">Fee:</span> <strong className="wm-num">{kes(feeKes)}</strong></div>
                <div className="col-6"><span className="wm-muted">Net credit:</span> <strong className="wm-num">{kes(netKes)}</strong></div>
                <div className="col-6"><span className="wm-muted">ETA:</span> <strong>{selectedRail.eta}</strong></div>
                <div className="col-6"><span className="wm-muted">Rail ref:</span> <strong>Generated on submit</strong></div>
                <div className="col-12"><span className="wm-muted">Destination:</span> <strong>{depositDestinationMeta[destination].label}</strong></div>
                {phone && selectedRail.field === "phone" ? <div className="col-12"><span className="wm-muted">M-Pesa line:</span> <strong className="wm-num">{phone}</strong></div> : null}
                {bankName && selectedRail.field === "bank" ? <div className="col-12"><span className="wm-muted">Bank:</span> <strong>{bankName}</strong></div> : null}
                {agentCode && selectedRail.field === "agent" ? <div className="col-12"><span className="wm-muted">Agent:</span> <strong>{agentCode} {agentName ? `· ${agentName}` : ""}</strong></div> : null}
              </div>
              <span className="wm-sim-badge align-self-start">SIMULATED — NO REAL FUNDS MOVED</span>
            </div>
          ) : null}

          {/* step 5 is handled by submit->done; but we keep a fallback */}
          {step === 5 && !done ? (
            <div className="d-flex flex-column align-items-center gap-3 py-4">
              <div className="wm-num" style={{ fontSize: "0.875rem", color: "var(--text-secondary)" }}>Submitting deposit…</div>
            </div>
          ) : null}
        </>
      )}
    </Overlay>
  );
}

/* ─── 2. Deposit Detail Drawer (3 tabs) ─── */
export function DepositDetailDrawer({
  open,
  onClose,
  record,
  onRetry,
  onConfirm,
  onReceipt,
  onProof,
}: {
  open: boolean;
  onClose: () => void;
  record: DepositRecord | null;
  onRetry: (record: DepositRecord) => void;
  onConfirm: (record: DepositRecord) => void;
  onReceipt: (record: DepositRecord) => void;
  onProof: (record: DepositRecord) => void;
}) {
  const [tab, setTab] = useState<"lifecycle" | "ledger" | "proof">("lifecycle");
  useEffect(() => { if (open) setTab("lifecycle"); }, [open, record?.id]);
  if (!record) return null;
  const st = depositStatusMeta[record.status];
  const rail = railFor(record.rail);

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title={record.ref}
      subtitle={`${record.railLabel} → ${record.destinationLabel}`}
      eyebrow="Deposit detail"
      kind="drawer"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => onReceipt(record)}><i className="bi bi-receipt" aria-hidden="true" /> Receipt</button>
          {record.status === "failed" && record.canRetry ? <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => onRetry(record)}>Retry deposit</button> : null}
          {record.status === "pending" ? <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => onConfirm(record)}>Simulate confirm</button> : null}
        </>
      }
    >
      <div className="d-flex flex-wrap align-items-center gap-2 mb-3">
        <span className="wm-chip wm-chip--dot" style={chipStyle(st.tone)}>{st.label}</span>
        <span className="wm-chip wm-chip--neutral">{rail.label}</span>
        <span className="wm-num ms-auto wm-muted" style={{ fontSize: "0.75rem" }}>{record.at}</span>
      </div>

      <div className="d-flex flex-wrap gap-1 mb-3" role="tablist" aria-label="Deposit detail tabs">
        {([["lifecycle", "Lifecycle", "bi-clock-history"], ["ledger", "Ledger", "bi-journal-text"], ["proof", "Proof & refs", "bi-file-earmark-check"]] as const).map(([key, label, icon]) => (
          <button key={key} type="button" role="tab" aria-selected={tab === key} className={`wm-btn wm-btn--sm ${tab === key ? "wm-btn--navy" : "wm-btn--ghost"}`} onClick={() => setTab(key)}>
            <i className={`bi ${icon}`} aria-hidden="true" /> {label}
          </button>
        ))}
      </div>

      {tab === "lifecycle" ? (
        <div className="d-flex flex-column gap-3">
          <div className="wm-card p-3 d-flex align-items-center gap-3" style={{ background: "var(--surface-2)" }}>
            <div className="flex-grow-1">
              <div className="wm-label">Net credited</div>
              <div className="wm-num" style={{ fontSize: "1.4rem", fontWeight: 700 }}>{kes(record.netKes)}</div>
              <div className="wm-muted wm-num" style={{ fontSize: "0.75rem" }}>Gross {kes(record.amountKes)} · fee {kes(record.feeKes)}</div>
            </div>
            <div className="text-end">
              <div className="wm-label">Balance after</div>
              <div className="wm-num" style={{ fontWeight: 700 }}>{record.balanceAfterKes ? kes(record.balanceAfterKes) : "Pending"}</div>
            </div>
          </div>
          <div>
            <div className="wm-label mb-1">Status timeline</div>
            <div className="d-flex flex-column gap-2">
              {record.timeline.map((step, idx) => (
                <div key={`${step.status}-${idx}`} className="d-flex align-items-start gap-2 p-2 px-3" style={{ border: "1px solid var(--border-subtle)", borderRadius: 10 }}>
                  <i className={`bi ${step.status === "confirmed" || step.status === "ledger-posted" ? "bi-check-circle-fill" : step.status === "failed" ? "bi-x-circle-fill" : "bi-clock"}`} aria-hidden="true" style={{ color: step.status === "confirmed" || step.status === "ledger-posted" ? "var(--brand-secondary)" : step.status === "failed" ? "var(--brand-danger)" : "var(--brand-warning)", marginTop: 2 }} />
                  <div>
                    <div style={{ fontSize: "0.8125rem" }}>{step.note}</div>
                    <div className="wm-muted wm-num" style={{ fontSize: "0.6875rem" }}>{step.status} · {step.at}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
          {record.failureReason ? (
            <div className="wm-card p-3" style={{ borderLeft: "4px solid var(--brand-danger)", background: "var(--surface-2)" }}>
              <div className="wm-label" style={{ color: "var(--brand-danger)" }}>Failure reason</div>
              <div style={{ fontSize: "0.8125rem", fontWeight: 600 }}>{record.failureReason}</div>
              {record.failureAction ? <div className="wm-muted mt-1" style={{ fontSize: "0.75rem" }}>{record.failureAction}</div> : null}
            </div>
          ) : null}
        </div>
      ) : null}

      {tab === "ledger" ? (
        <div className="d-flex flex-column gap-2">
          <div className="wm-card p-3" style={{ background: "var(--surface-2)" }}>
            <div className="wm-label">Double-entry ledger</div>
            <p className="mb-0 wm-muted" style={{ fontSize: "0.75rem" }}>Immutable mirrored entries for this deposit.</p>
          </div>
          <div className="d-flex justify-content-between p-2 px-3" style={{ border: "1px solid var(--border-subtle)", borderRadius: 10 }}>
            <span className="wm-chip" style={chipStyle("--brand-secondary")}>Credit</span>
            <span style={{ fontSize: "0.8125rem" }}>{record.destinationLabel}</span>
            <span className="wm-num" style={{ fontWeight: 600 }}>{kes(record.netKes)}</span>
          </div>
          <div className="d-flex justify-content-between p-2 px-3" style={{ border: "1px solid var(--border-subtle)", borderRadius: 10 }}>
            <span className="wm-chip" style={chipStyle("--brand-danger")}>Debit</span>
            <span style={{ fontSize: "0.8125rem" }}>{record.counterparty} clearing</span>
            <span className="wm-num" style={{ fontWeight: 600 }}>{kes(record.amountKes)}</span>
          </div>
          {record.feeKes > 0 ? (
            <div className="d-flex justify-content-between p-2 px-3" style={{ border: "1px solid var(--border-subtle)", borderRadius: 10 }}>
              <span className="wm-chip" style={chipStyle("--brand-warning")}>Fee</span>
              <span style={{ fontSize: "0.8125rem" }}>Rail / processing fee</span>
              <span className="wm-num" style={{ fontWeight: 600 }}>{kes(record.feeKes)}</span>
            </div>
          ) : null}
          <div className="wm-muted wm-num mt-1" style={{ fontSize: "0.6875rem" }}>Ledger ref: {record.ledgerRef} · Channel ref: {record.channelRef}</div>
        </div>
      ) : null}

      {tab === "proof" ? (
        <div className="d-flex flex-column gap-3">
          <div className="row g-2">
            <div className="col-6"><div className="wm-label">Channel ref</div><div className="wm-num" style={{ fontSize: "0.8125rem", fontWeight: 600 }}>{record.channelRef}</div></div>
            <div className="col-6"><div className="wm-label">Ledger ref</div><div className="wm-num" style={{ fontSize: "0.8125rem", fontWeight: 600 }}>{record.ledgerRef}</div></div>
            <div className="col-6"><div className="wm-label">Counterparty</div><div style={{ fontSize: "0.8125rem" }}>{record.counterparty}</div></div>
            <div className="col-6"><div className="wm-label">Rail</div><div style={{ fontSize: "0.8125rem" }}>{record.railLabel}</div></div>
            {record.phone ? <div className="col-6"><div className="wm-label">Phone</div><div className="wm-num" style={{ fontSize: "0.8125rem" }}>{record.phone}</div></div> : null}
            {record.agentCode ? <div className="col-6"><div className="wm-label">Agent code</div><div className="wm-num" style={{ fontSize: "0.8125rem" }}>{record.agentCode}</div></div> : null}
          </div>
          <div className="wm-card p-3" style={{ background: "var(--surface-2)" }}>
            <div className="wm-label mb-1">Proof / attachment</div>
            <p className="mb-2 wm-muted" style={{ fontSize: "0.75rem" }}>Upload a screenshot or receipt for reconciliation (SIMULATED).</p>
            <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => onProof(record)}><i className="bi bi-paperclip" aria-hidden="true" /> Attach proof</button>
          </div>
        </div>
      ) : null}
    </Overlay>
  );
}

/* ─── 3. Rail Detail Modal ─── */
export function RailDetailModal({
  open,
  onClose,
  rail,
  destination,
  onUse,
}: {
  open: boolean;
  onClose: () => void;
  rail: DepositRailSpec | null;
  destination: DepositDestination;
  onUse: (rail: DepositRail, destination: DepositDestination) => void;
}) {
  if (!rail) return null;
  const dest = depositDestinationMeta[destination];
  return (
    <Overlay
      open={open}
      onClose={onClose}
      title={rail.label}
      subtitle={`${dest.label} · ${dest.account}`}
      eyebrow="Rail capability"
      size="md"
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>Close</button>
          <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => onUse(rail.rail, destination)}>Use this rail</button>
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        <div className="d-flex flex-wrap gap-2">
          <span className="wm-sim-badge">{rail.badge}</span>
          <span className="wm-chip" style={chipStyle(rail.tone)}>ETA {rail.eta}</span>
        </div>
        <p className="mb-0" style={{ fontSize: "0.875rem" }}>{rail.summary}</p>
        <div className="row g-2">
          <div className="col-6"><div className="wm-card p-2 px-3"><div className="wm-label">Fee</div><div style={{ fontWeight: 600, fontSize: "0.8125rem" }}>{rail.feeLabel}</div></div></div>
          <div className="col-6"><div className="wm-card p-2 px-3"><div className="wm-label">Range</div><div className="wm-num" style={{ fontWeight: 600, fontSize: "0.8125rem" }}>{kes(rail.minKes)} – {kes(rail.maxKes)}</div></div></div>
          <div className="col-6"><div className="wm-card p-2 px-3"><div className="wm-label">Destinations</div><div style={{ fontWeight: 600, fontSize: "0.8125rem" }}>{rail.destinations.map((d) => depositDestinationMeta[d].label).join(", ")}</div></div></div>
          <div className="col-6"><div className="wm-card p-2 px-3"><div className="wm-label">Status</div><span className="wm-chip wm-chip--dot" style={chipStyle("--brand-secondary")}>Available</span></div></div>
        </div>
      </div>
    </Overlay>
  );
}

/* ─── 4. Salary Redirect Setup Wizard (3-step) ─── */
export function SalaryRedirectWizard({
  open,
  onClose,
  initial,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  initial: { employer: string; sharePct: number; expectedKes: number; payday: string; destinationLabel: string; autoRepay: boolean };
  onSaved: (next: { employer: string; sharePct: number; expectedKes: number; payday: string; destinationLabel: string; autoRepay: boolean; status: "confirmed" }) => void;
}) {
  const toast = useToast();
  const [step, setStep] = useState(1);
  const [employer, setEmployer] = useState(initial.employer);
  const [sharePct, setSharePct] = useState(initial.sharePct);
  const [expectedKes, setExpectedKes] = useState(initial.expectedKes);
  const [payday, setPayday] = useState(initial.payday);
  const [dest, setDest] = useState<DepositDestination>("virtual");
  const [autoRepay, setAutoRepay] = useState(initial.autoRepay);
  const [code, setCode] = useState("");

  useEffect(() => {
    if (!open) return;
    setStep(1);
    setEmployer(initial.employer);
    setSharePct(initial.sharePct);
    setExpectedKes(initial.expectedKes);
    setPayday(initial.payday);
    setDest("virtual");
    setAutoRepay(initial.autoRepay);
    setCode("");
  }, [open, initial]);

  const submit = () => {
    const next = { employer, sharePct, expectedKes, payday, destinationLabel: depositDestinationMeta[dest].label + " · " + depositDestinationMeta[dest].account, autoRepay, status: "confirmed" as const };
    onSaved(next);
    toast.push(`Salary redirect confirmed for ${employer} (SIMULATED).`, "success");
    onClose();
  };

  return (
    <Overlay
      open={open}
      onClose={onClose}
      title="Set up salary redirect"
      subtitle="Route employer payroll into your WORKMO account and optionally auto-sweep repayments."
      eyebrow="S6 · Salary redirect"
      size="md"
      footer={
        <>
          {step > 1 ? <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => setStep(step - 1)}>Back</button> : <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>Cancel</button>}
          {step < 3 ? <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => setStep(step + 1)}>Continue <i className="bi bi-arrow-right" aria-hidden="true" /></button> : <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" disabled={code.length !== 6} onClick={submit}>Confirm redirect</button>}
        </>
      }
    >
      <StepStrip steps={["Employer & split", "Destination", "Confirm 2FA"]} current={step} accent="--brand-accent" />
      {step === 1 ? (
        <div className="d-flex flex-column gap-3">
          <div>
            <label className="wm-label" htmlFor="sr-emp">Employer</label>
            <select id="sr-emp" className="form-select mt-1" value={employer} onChange={(e) => setEmployer(e.target.value)}>
              {["Al Noor Facilities Co.", "Emirates Hospitality Group", "NordCare Health GmbH", "Mombasa Port Logistics"].map((e) => <option key={e}>{e}</option>)}
            </select>
          </div>
          <div className="row g-2">
            <div className="col-6"><label className="wm-label" htmlFor="sr-share">Salary share (%)</label><input id="sr-share" type="number" className="form-control mt-1" min={10} max={100} step={5} value={sharePct} onChange={(e) => setSharePct(Number(e.target.value) || 0)} /></div>
            <div className="col-6"><label className="wm-label" htmlFor="sr-amt">Expected (KES)</label><input id="sr-amt" type="number" className="form-control mt-1 wm-num" value={expectedKes} onChange={(e) => setExpectedKes(Number(e.target.value) || 0)} /></div>
          </div>
          <div>
            <label className="wm-label" htmlFor="sr-payday">Payday</label>
            <select id="sr-payday" className="form-select mt-1" value={payday} onChange={(e) => setPayday(e.target.value)}>
              {["28th monthly", "25th monthly", "5th monthly", "Last working day"].map((d) => <option key={d}>{d}</option>)}
            </select>
          </div>
        </div>
      ) : null}
      {step === 2 ? (
        <div className="d-flex flex-column gap-3">
          <div className="d-flex gap-2">
            {(["virtual", "wallet"] as DepositDestination[]).map((d) => (
              <button key={d} type="button" className={`wm-btn wm-btn--sm flex-grow-1 ${dest === d ? "wm-btn--primary" : "wm-btn--outline"}`} onClick={() => setDest(d)}>{depositDestinationMeta[d].label}</button>
            ))}
          </div>
          <label className="d-flex align-items-start gap-2" style={{ fontSize: "0.8125rem" }}>
            <input type="checkbox" className="mt-1" checked={autoRepay} onChange={(e) => setAutoRepay(e.target.checked)} />
            <span>Auto-sweep due loan instalments when salary lands (recommended).</span>
          </label>
          <div className="wm-card p-3" style={{ background: "var(--surface-2)" }}>
            <div className="wm-label">Routed amount</div>
            <div className="wm-num" style={{ fontSize: "1.25rem", fontWeight: 700 }}>{kes(Math.round((expectedKes * sharePct) / 100))}<span className="wm-muted" style={{ fontSize: "0.75rem" }}> / month</span></div>
          </div>
        </div>
      ) : null}
      {step === 3 ? (
        <div className="d-flex flex-column gap-3">
          <p style={{ fontSize: "0.875rem" }}>Confirm the payroll mandate for <strong>{employer}</strong> to {depositDestinationMeta[dest].label}.</p>
          <div>
            <label className="wm-label" htmlFor="sr-2fa">6-digit 2FA code</label>
            <input id="sr-2fa" className="form-control mt-1 wm-num" style={{ letterSpacing: "0.3em" }} maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="482913" />
          </div>
          <button type="button" className="wm-btn wm-btn--outline wm-btn--sm align-self-start" onClick={() => setCode("482913")}><i className="bi bi-magic" aria-hidden="true" /> Fill demo 2FA</button>
          <span className="wm-sim-badge align-self-start">SIMULATED MANDATE</span>
        </div>
      ) : null}
    </Overlay>
  );
}

/* ─── 5. Create Scheduled Deposit Wizard (3-step) ─── */
export function CreateScheduledDepositWizard({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: (schedule: ScheduledDeposit) => void;
}) {
  const toast = useToast();
  const [step, setStep] = useState(1);
  const [title, setTitle] = useState("Monthly M-Pesa top-up");
  const [destination, setDestination] = useState<DepositDestination>("wallet");
  const [rail, setRail] = useState<DepositRail>("mpesa-stk");
  const [amountKes, setAmountKes] = useState(5000);
  const [cadence, setCadence] = useState<ScheduledDeposit["cadence"]>("Monthly · 1st");
  const [sourceLabel, setSourceLabel] = useState("M-Pesa ••••78");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setStep(1); setTitle("Monthly M-Pesa top-up"); setDestination("wallet"); setRail("mpesa-stk"); setAmountKes(5000); setCadence("Monthly · 1st"); setSourceLabel("M-Pesa ••••78");
  }, [open]);

  const submit = async () => {
    setBusy(true);
    try {
      const response = await fetch("/api/finance/deposits/scheduled", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ title, destination, rail, amountKes, cadence, sourceLabel }) });
      const payload = (await response.json()) as { ok: boolean; schedule?: ScheduledDeposit; error?: string };
      if (!payload.ok || !payload.schedule) { toast.push(payload.error ?? "Could not create schedule.", "warn"); return; }
      onCreated(payload.schedule);
      toast.push(`${payload.schedule.ref} scheduled (SIMULATED).`, "success");
      onClose();
    } finally { setBusy(false); }
  };

  return (
    <Overlay open={open} onClose={onClose} title="Schedule a recurring deposit" subtitle="Automate wallet or virtual account top-ups" eyebrow="S7 · Scheduled deposit" size="md"
      footer={<>{step > 1 ? <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => setStep(step - 1)}>Back</button> : <button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>Cancel</button>}{step < 3 ? <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" disabled={title.trim().length < 3} onClick={() => setStep(step + 1)}>Continue <i className="bi bi-arrow-right" aria-hidden="true" /></button> : <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" disabled={busy || amountKes < 100} onClick={submit}>{busy ? "Saving…" : "Activate schedule"}</button>}</>}>
      <StepStrip steps={["Details", "Amount & cadence", "Review"]} current={step} />
      {step === 1 ? (
        <div className="d-flex flex-column gap-3">
          <div><label className="wm-label" htmlFor="sd-title">Title</label><input id="sd-title" className="form-control mt-1" value={title} onChange={(e) => setTitle(e.target.value)} /></div>
          <div className="row g-2">
            <div className="col-6"><label className="wm-label" htmlFor="sd-dest">Destination</label><select id="sd-dest" className="form-select mt-1" value={destination} onChange={(e) => setDestination(e.target.value as DepositDestination)}><option value="wallet">Workmo Wallet</option><option value="virtual">Equity Virtual</option></select></div>
            <div className="col-6"><label className="wm-label" htmlFor="sd-rail">Rail</label><select id="sd-rail" className="form-select mt-1" value={rail} onChange={(e) => setRail(e.target.value as DepositRail)}><option value="mpesa-stk">M-Pesa STK</option><option value="bank-eft">Bank EFT</option><option value="cash-agent">Cash Agent</option><option value="salary">Salary Redirect</option></select></div>
          </div>
        </div>
      ) : null}
      {step === 2 ? (
        <div className="d-flex flex-column gap-3">
          <div><label className="wm-label" htmlFor="sd-amt">Amount (KES)</label><input id="sd-amt" type="number" className="form-control mt-1 wm-num" min={100} value={amountKes} onChange={(e) => setAmountKes(Number(e.target.value) || 0)} /></div>
          <div className="row g-2">
            <div className="col-6"><label className="wm-label" htmlFor="sd-cad">Cadence</label><select id="sd-cad" className="form-select mt-1" value={cadence} onChange={(e) => setCadence(e.target.value as ScheduledDeposit["cadence"])}><option>Monthly · 1st</option><option>Monthly · 28th</option><option>Bi-weekly · Fri</option><option>Weekly · Mon</option></select></div>
            <div className="col-6"><label className="wm-label" htmlFor="sd-src">Source label</label><input id="sd-src" className="form-control mt-1" value={sourceLabel} onChange={(e) => setSourceLabel(e.target.value)} /></div>
          </div>
        </div>
      ) : null}
      {step === 3 ? (
        <div className="wm-card p-3" style={{ background: "var(--surface-2)" }}>
          <div className="wm-label">Review schedule</div>
          <div style={{ fontWeight: 700 }}>{title}</div>
          <div className="wm-num">{kes(amountKes)} · {cadence}</div>
          <div className="wm-muted" style={{ fontSize: "0.8125rem" }}>{depositRailSpecs.find((r) => r.rail === rail)?.label} → {depositDestinationMeta[destination].label} · source {sourceLabel}</div>
          <span className="wm-sim-badge mt-2">SIMULATED SCHEDULE</span>
        </div>
      ) : null}
    </Overlay>
  );
}

/* ─── 6. Scheduled Deposit Detail Modal ─── */
export function ScheduleDetailModal({
  open,
  onClose,
  schedule,
  onToggle,
}: {
  open: boolean;
  onClose: () => void;
  schedule: ScheduledDeposit | null;
  onToggle: (schedule: ScheduledDeposit) => void;
}) {
  if (!schedule) return null;
  return (
    <Overlay open={open} onClose={onClose} title={schedule.title} subtitle={`${schedule.ref} · ${schedule.cadence}`} eyebrow="Scheduled deposit" size="sm"
      footer={<><button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>Close</button><button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => { onToggle(schedule); onClose(); }}>{schedule.status === "active" ? "Pause rule" : "Resume rule"}</button></>}>
      <div className="d-flex flex-column gap-2" style={{ fontSize: "0.8125rem" }}>
        <div className="d-flex justify-content-between"><span className="wm-muted">Destination</span><strong>{schedule.destinationLabel}</strong></div>
        <div className="d-flex justify-content-between"><span className="wm-muted">Rail</span><strong>{schedule.railLabel}</strong></div>
        <div className="d-flex justify-content-between"><span className="wm-muted">Amount</span><strong className="wm-num">{kes(schedule.amountKes)}</strong></div>
        <div className="d-flex justify-content-between"><span className="wm-muted">Next run</span><strong className="wm-num">{schedule.nextRun}</strong></div>
        <div className="d-flex justify-content-between"><span className="wm-muted">Runs completed</span><strong className="wm-num">{schedule.runsCompleted}</strong></div>
        <div className="d-flex justify-content-between"><span className="wm-muted">Status</span><span className="wm-chip wm-chip--dot" style={chipStyle(schedule.status === "active" ? "--brand-secondary" : "--app-saved")}>{schedule.status}</span></div>
      </div>
    </Overlay>
  );
}

/* ─── 7. Retry Failed Deposit Modal ─── */
export function RetryDepositModal({
  open,
  onClose,
  record,
  onRetried,
}: {
  open: boolean;
  onClose: () => void;
  record: DepositRecord | null;
  onRetried: (newRecord: DepositRecord) => void;
}) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  if (!record) return null;

  const retry = async () => {
    setBusy(true);
    try {
      const response = await fetch("/api/finance/deposits/retry", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: record.id, action: "retry" }) });
      const payload = (await response.json()) as { ok: boolean; record?: DepositRecord; error?: string };
      if (!payload.ok || !payload.record) { toast.push(payload.error ?? "Retry failed.", "warn"); return; }
      onRetried(payload.record);
      toast.push(`${payload.record.ref} created as retry (SIMULATED).`, "success");
      onClose();
    } finally { setBusy(false); }
  };

  return (
    <Overlay open={open} onClose={onClose} title="Retry failed deposit" subtitle={`${record.ref} · ${kes(record.amountKes)}`} eyebrow="Failed recovery" size="sm"
      footer={<><button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>Cancel</button><button type="button" className="wm-btn wm-btn--primary wm-btn--sm" disabled={busy} onClick={retry}>{busy ? "Retrying…" : "Retry deposit"}</button></>}>
      <div className="d-flex flex-column gap-3">
        <div className="wm-card p-3" style={{ borderLeft: "4px solid var(--brand-danger)", background: "var(--surface-2)" }}>
          <div className="wm-label" style={{ color: "var(--brand-danger)" }}>Failure reason</div>
          <div style={{ fontSize: "0.8125rem", fontWeight: 600 }}>{record.failureReason ?? "Unknown failure."}</div>
          {record.failureAction ? <div className="wm-muted mt-1" style={{ fontSize: "0.75rem" }}>{record.failureAction}</div> : null}
        </div>
        <p className="mb-0" style={{ fontSize: "0.8125rem" }}>Retry creates a new deposit attempt with the same details. The original record stays in the ledger.</p>
        <span className="wm-sim-badge align-self-start">SIMULATED RETRY</span>
      </div>
    </Overlay>
  );
}

/* ─── 8. Confirm Pending Deposit Modal ─── */
export function ConfirmPendingModal({
  open,
  onClose,
  record,
  onConfirmed,
}: {
  open: boolean;
  onClose: () => void;
  record: DepositRecord | null;
  onConfirmed: (record: DepositRecord) => void;
}) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  if (!record) return null;

  const confirm = async () => {
    setBusy(true);
    try {
      const response = await fetch("/api/finance/deposits/retry", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: record.id, action: "confirm" }) });
      const payload = (await response.json()) as { ok: boolean; record?: DepositRecord; error?: string };
      if (!payload.ok || !payload.record) { toast.push(payload.error ?? "Could not confirm.", "warn"); return; }
      onConfirmed(payload.record);
      toast.push(`${payload.record.ref} confirmed (SIMULATED).`, "success");
      onClose();
    } finally { setBusy(false); }
  };

  return (
    <Overlay open={open} onClose={onClose} title="Simulate deposit confirmation" subtitle={`${record.ref} · ${kes(record.amountKes)}`} eyebrow="Pending deposit" size="sm"
      footer={<><button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>Cancel</button><button type="button" className="wm-btn wm-btn--primary wm-btn--sm" disabled={busy} onClick={confirm}>{busy ? "Confirming…" : "Confirm deposit"}</button></>}>
      <div className="d-flex flex-column gap-3">
        <p className="mb-0" style={{ fontSize: "0.8125rem" }}>This simulates a provider callback confirming the pending deposit and posting the ledger entry.</p>
        <div className="wm-card p-3" style={{ background: "var(--surface-2)" }}>
          <div className="d-flex justify-content-between" style={{ fontSize: "0.8125rem" }}><span className="wm-muted">Net credit</span><strong className="wm-num">{kes(record.netKes)}</strong></div>
          <div className="d-flex justify-content-between" style={{ fontSize: "0.8125rem" }}><span className="wm-muted">Rail</span><strong>{record.railLabel}</strong></div>
        </div>
        <span className="wm-sim-badge align-self-start">SIMULATED CALLBACK</span>
      </div>
    </Overlay>
  );
}

/* ─── 9. Filters Drawer ─── */
export function DepositsFilterDrawer({
  open,
  onClose,
  status,
  rail,
  destination,
  onChange,
  onReset,
  resultCount,
}: {
  open: boolean;
  onClose: () => void;
  status: DepositStatus | "all";
  rail: DepositRail | "all";
  destination: DepositDestination | "all";
  onChange: (v: { status: DepositStatus | "all"; rail: DepositRail | "all"; destination: DepositDestination | "all" }) => void;
  onReset: () => void;
  resultCount: number;
}) {
  const [s, setS] = useState(status);
  const [r, setR] = useState(rail);
  const [d, setD] = useState(destination);
  useEffect(() => { if (open) { setS(status); setR(rail); setD(destination); } }, [open, status, rail, destination]);

  return (
    <Overlay open={open} onClose={onClose} title="Filter deposits" eyebrow="Filters" kind="drawer"
      footer={<><button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={() => { onReset(); onClose(); }}>Reset</button><button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => { onChange({ status: s, rail: r, destination: d }); onClose(); }}>Show {resultCount} records</button></>}>
      <div className="d-flex flex-column gap-3">
        <div>
          <span className="wm-label">Status</span>
          <div className="d-flex flex-wrap gap-2 mt-1">
            {(["all", "initiated", "pending", "confirmed", "failed"] as const).map((v) => <button key={v} type="button" className={`wm-btn wm-btn--sm ${s === v ? "wm-btn--primary" : "wm-btn--outline"}`} onClick={() => setS(v)}>{v}</button>)}
          </div>
        </div>
        <div>
          <span className="wm-label">Rail</span>
          <div className="d-flex flex-wrap gap-2 mt-1">
            {(["all", "mpesa-stk", "bank-eft", "cash-agent", "salary", "wallet-p2p"] as const).map((v) => <button key={v} type="button" className={`wm-btn wm-btn--sm ${r === v ? "wm-btn--primary" : "wm-btn--outline"}`} onClick={() => setR(v)}>{v === "all" ? "all" : railFor(v as DepositRail).label}</button>)}
          </div>
        </div>
        <div>
          <span className="wm-label">Destination</span>
          <div className="d-flex flex-wrap gap-2 mt-1">
            {(["all", "wallet", "virtual"] as const).map((v) => <button key={v} type="button" className={`wm-btn wm-btn--sm ${d === v ? "wm-btn--primary" : "wm-btn--outline"}`} onClick={() => setD(v)}>{v === "all" ? "all" : depositDestinationMeta[v as DepositDestination].label}</button>)}
          </div>
        </div>
      </div>
    </Overlay>
  );
}

/* ─── 10. Export Deposits Modal ─── */
export function ExportDepositsModal({ open, onClose, count }: { open: boolean; onClose: () => void; count: number }) {
  const toast = useToast();
  const [format, setFormat] = useState("CSV");
  return (
    <Overlay open={open} onClose={onClose} title="Export deposits" subtitle={`${count} records in current view`} eyebrow="Export" size="sm"
      footer={<><button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>Cancel</button><button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => { toast.push(`SIMULATED ${format} export queued (${count} rows).`, "warn"); onClose(); }}>Export {format}</button></>}>
      <div className="d-flex flex-column gap-3">
        <div className="d-flex gap-2">{["CSV", "XLSX", "PDF"].map((f) => <button key={f} type="button" className={`wm-btn wm-btn--sm ${format === f ? "wm-btn--primary" : "wm-btn--outline"}`} onClick={() => setFormat(f)}>{f}</button>)}</div>
        <span className="wm-sim-badge align-self-start">SIMULATED EXPORT</span>
      </div>
    </Overlay>
  );
}

/* ─── 11. Receipt Modal ─── */
export function DepositReceiptModal({ open, onClose, record }: { open: boolean; onClose: () => void; record: DepositRecord | null }) {
  const toast = useToast();
  if (!record) return null;
  return (
    <Overlay open={open} onClose={onClose} title={`Receipt · ${record.ref}`} subtitle={`${record.railLabel} · ${record.at}`} eyebrow="Deposit receipt" size="sm"
      footer={<><button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>Close</button><button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => { toast.push(`SIMULATED download: ${record.ref}-receipt.pdf`, "warn"); onClose(); }}><i className="bi bi-download" aria-hidden="true" /> PDF</button></>}>
      <div className="p-3 wm-card" style={{ background: "var(--surface-2)", fontSize: "0.8125rem" }}>
        <div className="d-flex justify-content-between mb-1"><span>Status</span><strong>{depositStatusMeta[record.status].label}</strong></div>
        <div className="d-flex justify-content-between mb-1"><span>Amount</span><strong className="wm-num">{kes(record.amountKes)}</strong></div>
        <div className="d-flex justify-content-between mb-1"><span>Fee</span><strong className="wm-num">{kes(record.feeKes)}</strong></div>
        <div className="d-flex justify-content-between mb-1"><span>Net credited</span><strong className="wm-num">{kes(record.netKes)}</strong></div>
        <div className="d-flex justify-content-between mb-1"><span>Destination</span><strong>{record.destinationLabel}</strong></div>
        <div className="d-flex justify-content-between mb-1"><span>Channel ref</span><strong className="wm-num">{record.channelRef}</strong></div>
        <div className="d-flex justify-content-between pt-2" style={{ borderTop: "1px dashed var(--border-strong)" }}><strong>Ledger ref</strong><strong className="wm-num">{record.ledgerRef}</strong></div>
      </div>
      <div className="mt-2"><span className="wm-sim-badge">SIMULATED RECEIPT</span></div>
    </Overlay>
  );
}

/* ─── 12. Share Instructions Modal ─── */
export function ShareInstructionsModal({ open, onClose, destination }: { open: boolean; onClose: () => void; destination: DepositDestination }) {
  const toast = useToast();
  const meta = depositDestinationMeta[destination];
  const text = destination === "virtual"
    ? `Send KES to Equity Bank, Account 2201••••4190 (Oscar Kipkania · WORKMO). Sort EQBLKE068.`
    : `Send KES to Workmo Wallet WM-WAL-0081 (Oscar Kipkania) via P2P or M-Pesa Paybill 247247.`;
  return (
    <Overlay open={open} onClose={onClose} title="Share deposit instructions" subtitle={meta.label} eyebrow="Share" size="sm"
      footer={<button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={onClose}>Done</button>}>
      <div className="d-flex flex-column gap-3">
        <div className="p-3 wm-num" style={{ background: "var(--surface-2)", borderRadius: 10, fontSize: "0.8125rem" }}>{text}</div>
        <div className="d-flex flex-wrap gap-2">
          <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => { navigator.clipboard?.writeText(text); toast.push("Instructions copied.", "success"); }}>Copy text</button>
          <button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={() => toast.push("SIMULATED WhatsApp share — nothing sent.", "warn")}>WhatsApp</button>
        </div>
        <span className="wm-sim-badge align-self-start">SIMULATED SHARE</span>
      </div>
    </Overlay>
  );
}

/* ─── 13. Help Modal ─── */
export function HelpDepositsModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Overlay open={open} onClose={onClose} title="How deposits work" subtitle="Rails, timing, and what to do when something fails." eyebrow="Help" size="md"
      footer={<Link href="/finance/support" className="wm-btn wm-btn--primary wm-btn--sm" onClick={onClose}>Finance support</Link>}>
      <div className="d-flex flex-column gap-3">
        {depositRailSpecs.map((r) => (
          <div key={r.rail} className="wm-card p-3">
            <div className="d-flex align-items-center gap-2"><i className={`bi ${r.icon}`} aria-hidden="true" style={{ color: `var(${r.tone})` }} /><strong style={{ fontSize: "0.875rem" }}>{r.label}</strong><span className="wm-sim-badge ms-auto">{r.badge}</span></div>
            <p className="mb-0 mt-1" style={{ fontSize: "0.8125rem" }}>{r.summary} ETA {r.eta}. {r.feeLabel}.</p>
          </div>
        ))}
        <p className="mb-0 wm-muted" style={{ fontSize: "0.75rem" }}>If a deposit is stuck, use Failed recovery to retry or contact Finance support with the channel reference.</p>
      </div>
    </Overlay>
  );
}

/* ─── 14. Proof Upload Modal (simulated) ─── */
export function ProofUploadModal({ open, onClose, record }: { open: boolean; onClose: () => void; record: DepositRecord | null }) {
  const toast = useToast();
  const [name, setName] = useState("");
  useEffect(() => { if (open) setName(""); }, [open]);
  if (!record) return null;
  return (
    <Overlay open={open} onClose={onClose} title="Attach deposit proof" subtitle={`${record.ref} · SIMULATED upload`} eyebrow="Proof" size="sm"
      footer={<><button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>Cancel</button><button type="button" className="wm-btn wm-btn--primary wm-btn--sm" disabled={name.trim().length < 3} onClick={() => { toast.push(`Proof "${name}" attached to ${record.ref} (SIMULATED).`, "success"); onClose(); }}>Attach proof</button></>}>
      <div className="d-flex flex-column gap-3">
        <div><label className="wm-label" htmlFor="proof-name">File name / note</label><input id="proof-name" className="form-control mt-1" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. mpesa-screenshot-1301.jpg" /></div>
        <div className="wm-card p-3" style={{ background: "var(--surface-2)", fontSize: "0.8125rem" }}><i className="bi bi-paperclip me-2" aria-hidden="true" />Screenshot, bank receipt, or agent slip. Stored with the deposit record.</div>
        <span className="wm-sim-badge align-self-start">SIMULATED UPLOAD</span>
      </div>
    </Overlay>
  );
}

/* ─── 15. Destination Instructions Modal ─── */
export function DestinationInstructionsModal({
  open,
  onClose,
  destination,
  onCopy,
  onSimulate,
}: {
  open: boolean;
  onClose: () => void;
  destination: DepositDestination;
  onCopy: (label: string, value: string) => void;
  onSimulate: () => void;
}) {
  const meta = depositDestinationMeta[destination];
  const rows = destination === "virtual"
    ? [
        { label: "Paybill", value: "247247" },
        { label: "Account number", value: "22010819004190" },
        { label: "Account name", value: "Oscar Kipkania · WORKMO" },
        { label: "Bank", value: "Equity Bank Kenya" },
      ]
    : [
        { label: "Wallet ID", value: "WM-WAL-0081" },
        { label: "P2P name", value: "Oscar Kipkania" },
        { label: "M-Pesa line (STK)", value: "+254 712 345 678" },
      ];
  return (
    <Overlay open={open} onClose={onClose} title={`${meta.label} deposit details`} subtitle="Copy details or simulate an inbound credit" eyebrow="Deposit instructions" size="sm"
      footer={<><button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={() => { onClose(); onSimulate(); }}><i className="bi bi-lightning-charge" aria-hidden="true" /> Test credit</button><button type="button" className="wm-btn wm-btn--primary wm-btn--sm" onClick={onClose}>Done</button></>}>
      <div className="d-flex flex-column gap-2">
        {rows.map((r) => (
          <div key={r.label} className="d-flex align-items-center justify-content-between gap-2 p-2 px-3" style={{ background: "var(--surface-2)", borderRadius: 9 }}>
            <div><div className="wm-label">{r.label}</div><div className="wm-num" style={{ fontWeight: 600, fontSize: "0.8125rem" }}>{r.value}</div></div>
            <button type="button" className="wm-icon-btn" style={{ width: 30, height: 30 }} aria-label={`Copy ${r.label}`} onClick={() => onCopy(r.label, r.value)}><i className="bi bi-clipboard" aria-hidden="true" /></button>
          </div>
        ))}
      </div>
    </Overlay>
  );
}

/* ─── 16. Cancel Scheduled Deposit Modal ─── */
export function CancelScheduleModal({ open, onClose, schedule, onCancelled }: { open: boolean; onClose: () => void; schedule: ScheduledDeposit | null; onCancelled: (schedule: ScheduledDeposit) => void }) {
  if (!schedule) return null;
  return (
    <Overlay open={open} onClose={onClose} title="Pause scheduled deposit?" subtitle={schedule.title} eyebrow="Confirm" size="sm"
      footer={<><button type="button" className="wm-btn wm-btn--ghost wm-btn--sm" onClick={onClose}>Keep active</button><button type="button" className="wm-btn wm-btn--sos wm-btn--sm" onClick={() => { onCancelled(schedule); onClose(); }}>Pause schedule</button></>}>
      <p className="mb-0" style={{ fontSize: "0.875rem" }}>This pauses future runs. You can resume it any time from Scheduled deposits.</p>
    </Overlay>
  );
}
