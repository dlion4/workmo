import { useState } from "react";
import { useAdminState } from "../../services/stateStore";
import { AdvanceRecord } from "../../types";
import { WmDrawer, WmModal } from "../shared/OverlayPrimitives";
import {
  ContractBadge,
  LoanStatusChip,
  SimulatedBadge,
} from "../shared/Badges";
import { ProgressRing } from "../shared/ProgressRing";
import { ConfigGate, useGateValidation } from "../contracts/ConfigGate";
import { kes, fmtDate, fmtShortDate } from "../../utils/format";

/* ═══════════════════════════════════════════════════════════════════
   1) LoanDetailDrawer (?drawer=loan-detail&id=WM-LON-...)
   ═══════════════════════════════════════════════════════════════════ */
interface LoanDetailDrawerProps {
  loanId: string;
  onClose: () => void;
  onOpenOverlay: (overlayKey: string, params?: Record<string, string>) => void;
}

type LoanTab = "summary" | "amortization" | "repayments" | "collateral" | "comms" | "audit";

export function LoanDetailDrawer({ loanId, onClose, onOpenOverlay }: LoanDetailDrawerProps) {
  const { loans, members, ledgerTransactions, auditEntries, can, addToast } = useAdminState();
  const [tab, setTab] = useState<LoanTab>("summary");
  const [commsText, setCommsText] = useState("");

  const loan = loans.find((l) => l.id === loanId) || loans[0];
  if (!loan) return null;

  const member = members.find((m) => m.id === loan.memberId);
  const pct = loan.totalRepayableKes > 0 ? Math.min(100, (loan.repaidKes / loan.totalRepayableKes) * 100) : 100;
  const term = Math.max(1, loan.termMonths || 12);
  const monthlyPrincipal = Math.round(loan.principalKes / term);
  const monthlyInterest = Math.max(0, Math.round((loan.totalRepayableKes - loan.principalKes) / term));
  const monthlyInstalment = loan.instalmentKes || monthlyPrincipal + monthlyInterest;
  const paidPeriods = monthlyInstalment > 0 ? Math.floor(loan.repaidKes / monthlyInstalment) : term;

  const amortRows = Array.from({ length: Math.min(12, term) }, (_, idx) => {
    const period = idx + 1;
    const isPaid = period <= paidPeriods || loan.status === "settled";
    const isOverdue = !isPaid && period === paidPeriods + 1 && loan.status === "overdue";
    const remaining = Math.max(0, loan.totalRepayableKes - period * monthlyInstalment);
    return {
      period,
      // eslint-disable-next-line react-hooks/purity -- Date.now() schedule derivation (zip original)
      dueDate: new Date(Date.now() + (idx - paidPeriods) * 30 * 86_400_000).toISOString(),
      principalKes: monthlyPrincipal,
      interestKes: monthlyInterest,
      instalmentKes: monthlyInstalment,
      balanceAfterKes: remaining,
      status: isPaid ? "paid" : isOverdue ? "overdue" : "due",
    };
  });

  const loanTxns = ledgerTransactions.filter(
    (t) => t.counterparty.includes(loan.memberName) || t.counterparty.includes(loan.id)
  );
  const loanAudit = auditEntries.filter((a) => a.entityId === loan.id || a.entityId === loan.memberId);

  return (
    <WmDrawer
      wide
      ariaLabel={`Loan ${loan.id}`}
      onClose={onClose}
      header={
        <div>
          <div className="d-flex align-items-center gap-2 flex-wrap mb-1">
            <span className="wm-mono wm-fs-xs fw-bold wm-text-brand">{loan.id}</span>
            <LoanStatusChip status={loan.status} />
            <ContractBadge contract={loan.contractType} compact />
            <SimulatedBadge note="One Ledger" />
          </div>
          <h3 className="wm-font-display fw-bold fs-6 m-0">{loan.memberName}</h3>
          <div className="wm-fs-xs wm-text-secondary mt-1">
            Principal {kes(loan.principalKes)} · Balance {kes(loan.balanceKes)} · {loan.model.toUpperCase()} ({loan.termMonths}m)
          </div>
        </div>
      }
      tabs={
        <div className="wm-tabs">
          {(
            [
              ["summary", "Summary"],
              ["amortization", `Amortization (${amortRows.length})`],
              ["repayments", `Repayments (${loanTxns.length})`],
              ["collateral", "Guarantors / Sponsor"],
              ["comms", "Comms"],
              ["audit", `Audit (${loanAudit.length})`],
            ] as [LoanTab, string][]
          ).map(([k, label]) => (
            <button
              key={k}
              type="button"
              className={`wm-tab ${tab === k ? "wm-tab--active" : ""}`}
              onClick={() => setTab(k)}
            >
              {label}
            </button>
          ))}
        </div>
      }
      footer={
        <>
          <div className="d-flex gap-2 flex-wrap">
            {can("approve:loans") && loan.balanceKes > 0 && (
              <button
                type="button"
                className="wm-btn wm-btn--success wm-btn--sm"
                onClick={() => onOpenOverlay("record-repayment", { loanId: loan.id })}
              >
                <i className="bi bi-arrow-down-left-circle" /> Post Repayment
              </button>
            )}
            {can("change:figures") && (
              <button
                type="button"
                className="wm-btn wm-btn--soft-purple wm-btn--sm"
                onClick={() => onOpenOverlay("change-figure", { loanId: loan.id })}
              >
                <i className="bi bi-sliders2" /> Change Figure
              </button>
            )}
            {can("mark:loan-free") && loan.balanceKes > 0 && (
              <button
                type="button"
                className="wm-btn wm-btn--outline wm-btn--sm"
                onClick={() => onOpenOverlay("confirm-action", { kind: "member-loan-free", id: loan.memberId })}
              >
                <i className="bi bi-award" /> Mark Loan-Free
              </button>
            )}
          </div>
          <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={onClose}>
            Close
          </button>
        </>
      }
    >
      {tab === "summary" && (
        <div className="d-flex flex-column gap-3">
          <div className="wm-card--nested d-flex align-items-center justify-content-between gap-3 flex-wrap">
            <div className="d-flex align-items-center gap-3">
              <ProgressRing
                percentage={pct}
                size={54}
                strokeWidth={5}
                color={loan.status === "overdue" ? "var(--brand-danger)" : "var(--brand-success)"}
              />
              <div>
                <div className="fw-bold wm-fs-sm">{Math.round(pct)}% Repaid</div>
                <div className="wm-fs-xs wm-text-secondary">
                  Repaid <strong className="wm-mono wm-text-success">{kes(loan.repaidKes)}</strong> of{" "}
                  <strong className="wm-mono">{kes(loan.totalRepayableKes)}</strong>
                </div>
              </div>
            </div>
            <span className="wm-chip wm-chip--slate text-uppercase">Rail: {loan.disbursementChannel}</span>
          </div>

          <div className="wm-card--nested wm-kv-grid">
            <div>
              <span className="wm-kv-label">Principal Financed</span>
              <span className="wm-kv-value wm-mono">{kes(loan.principalKes)}</span>
            </div>
            <div>
              <span className="wm-kv-label">Total Repayable</span>
              <span className="wm-kv-value wm-mono">{kes(loan.totalRepayableKes)}</span>
            </div>
            <div>
              <span className="wm-kv-label">Outstanding Balance</span>
              <span className="wm-kv-value wm-mono wm-text-danger">{kes(loan.balanceKes)}</span>
            </div>
            <div>
              <span className="wm-kv-label">Monthly Instalment</span>
              <span className="wm-kv-value wm-mono">{kes(loan.instalmentKes)}</span>
            </div>
            <div>
              <span className="wm-kv-label">Next Instalment (EAT)</span>
              <span className="wm-kv-value">{fmtShortDate(loan.nextInstalmentAt)}</span>
            </div>
            <div>
              <span className="wm-kv-label">Repayment Model</span>
              <span className="wm-kv-value text-uppercase">
                {loan.model} · {loan.termMonths} mos
              </span>
            </div>
          </div>

          {member && (
            <div className="wm-card--nested d-flex align-items-center justify-content-between gap-2 flex-wrap">
              <div>
                <div className="fw-semibold wm-fs-sm">
                  {member.name} <span className="wm-mono wm-fs-xs wm-text-tertiary">({member.id})</span>
                </div>
                <div className="wm-fs-xs wm-text-tertiary">
                  {member.jobTitle} · {member.country} · Wallet {kes(member.walletBalanceKes)}
                </div>
              </div>
              <button
                type="button"
                className="wm-btn wm-btn--outline-primary wm-btn--xs"
                onClick={() => onOpenOverlay("client-detail", { id: member.id })}
              >
                Client 360° <i className="bi bi-arrow-right" />
              </button>
            </div>
          )}
        </div>
      )}

      {tab === "amortization" && (
        <div className="wm-table-wrap">
          <table className="wm-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Due (EAT)</th>
                <th>Principal</th>
                <th>Charge</th>
                <th>Instalment</th>
                <th>Balance</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {amortRows.map((r) => (
                <tr key={r.period}>
                  <td className="wm-num fw-bold wm-fs-xs">{r.period}</td>
                  <td className="wm-fs-xs">{fmtShortDate(r.dueDate)}</td>
                  <td className="wm-mono wm-fs-xs">{kes(r.principalKes)}</td>
                  <td className="wm-mono wm-fs-xs">{kes(r.interestKes)}</td>
                  <td className="wm-mono fw-semibold wm-fs-xs">{kes(r.instalmentKes)}</td>
                  <td className="wm-mono wm-fs-xs">{kes(r.balanceAfterKes)}</td>
                  <td>
                    <span
                      className={`wm-chip ${
                        r.status === "paid"
                          ? "wm-chip--success"
                          : r.status === "overdue"
                          ? "wm-chip--danger"
                          : "wm-chip--slate"
                      }`}
                    >
                      {r.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "repayments" && (
        <div className="d-flex flex-column gap-2">
          {loanTxns.length === 0 ? (
            <div className="wm-empty">
              <i className="bi bi-receipt" />
              <span className="wm-fs-xs">No posted ledger entries matched yet.</span>
            </div>
          ) : (
            loanTxns.map((t) => (
              <div key={t.id} className="wm-card--nested d-flex align-items-center justify-content-between gap-2 flex-wrap">
                <div>
                  <div className="d-flex align-items-center gap-2">
                    <span className="wm-mono fw-bold wm-fs-xs wm-text-brand">{t.id}</span>
                    <span className="wm-chip wm-chip--sq wm-chip--success text-uppercase">{t.entryType}</span>
                  </div>
                  <div className="wm-fs-xs wm-text-secondary mt-1">{t.note}</div>
                  <div className="wm-fs-xs wm-text-tertiary">
                    {t.debitAccount} → {t.creditAccount} · {fmtDate(t.date)}
                  </div>
                </div>
                <strong className="wm-mono wm-fs-sm">{kes(t.amountKes)}</strong>
              </div>
            ))
          )}
        </div>
      )}

      {tab === "collateral" && (
        <div className="d-flex flex-column gap-3">
          <div className="wm-card--nested wm-kv-grid">
            <div>
              <span className="wm-kv-label">Contract Type</span>
              <ContractBadge contract={loan.contractType} />
            </div>
            <div>
              <span className="wm-kv-label">Co-Signed By</span>
              <span className="wm-kv-value">{loan.coSignedBy || "Dr. Lilian Omolo"}</span>
            </div>
            <div>
              <span className="wm-kv-label">Next of Kin / Guarantor</span>
              <span className="wm-kv-value">{member?.nextOfKin || "On file"}</span>
            </div>
            <div>
              <span className="wm-kv-label">Primary Bank Routing</span>
              <span className="wm-kv-value">{member?.bankName || "KCB Bank (522522)"}</span>
            </div>
          </div>
          <div className="wm-callout wm-callout--info">
            <i className="bi bi-shield-check wm-text-brand" />
            <span>
              Salary redirect is enforced via the worker&apos;s partner-bank virtual account. Any change to payout mobile or bank requires an approved AD-2 ChangeRequest.
            </span>
          </div>
        </div>
      )}

      {tab === "comms" && (
        <div className="d-flex flex-column gap-3">
          <div className="d-flex align-items-center justify-content-between gap-2 flex-wrap">
            <span className="wm-fs-label wm-text-tertiary">Repayment Reminder &amp; Collection Thread · {loan.memberName}</span>
            <SimulatedBadge note="SMS / WhatsApp" />
          </div>
          <div className="wm-fs-xs wm-text-tertiary">
            Registered line: {members.find((m) => m.id === loan.memberId)?.phone || "on file"} · language EN / SW
          </div>
          <div className="wm-card--nested">
            <div className="wm-fs-xs wm-text-tertiary mb-1">WORKMO Collections · {fmtShortDate(loan.nextInstalmentAt)}</div>
            <div className="wm-fs-xs">
              Upcoming {loan.model.toUpperCase()} instalment of <strong className="wm-mono">{kes(loan.instalmentKes)}</strong> is due. Outstanding balance: <strong className="wm-mono">{kes(loan.balanceKes)}</strong>. Pay via Paybill 522522 (KCB) using your virtual account number, or keep salary redirect active.
            </div>
          </div>
          <div className="wm-card--nested">
            <div className="wm-fs-xs wm-text-tertiary mb-1">Auto-debit notice · EAT</div>
            <div className="wm-fs-xs">
              {loan.status === "overdue"
                ? "Your account is past due. A collections officer has been assigned; contact WORKMO support on +254 709 000 100 or reply YES to arrange a restructure."
                : "Auto-collection is active. Keep your M-Pesa line and virtual account funded one day before the due date to avoid an STK retry."}
            </div>
          </div>
          <form
            className="d-flex flex-column gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (!commsText.trim()) return;
              addToast("info", "Message Queued (SIMULATED)", "SMS/WhatsApp reminder sent to " + loan.memberName + " on " + (members.find((m) => m.id === loan.memberId)?.phone || "registered line") + ".");
              setCommsText("");
            }}
          >
            <label className="wm-label" htmlFor="wm-loan-comms">Send repayment reminder / restructure offer</label>
            <textarea
              id="wm-loan-comms"
              className="wm-textarea"
              rows={3}
              value={commsText}
              onChange={(e) => setCommsText(e.target.value)}
              placeholder="e.g. We can extend your term to 18 months and lower your instalment to KES 9,800. Reply YES to accept."
            />
            <div className="d-flex justify-content-end">
              <button type="submit" className="wm-btn wm-btn--primary wm-btn--sm">
                <i className="bi bi-send" /> Send Message (SIMULATED)
              </button>
            </div>
          </form>
        </div>
      )}

      {tab === "audit" && (
        <div className="wm-timeline">
          {loanAudit.map((a) => (
            <div key={a.id} className="wm-timeline-item">
              <span className="wm-timeline-dot" />
              <div className="fw-bold wm-fs-xs">
                {a.action} <span className="wm-mono wm-text-tertiary">({a.id})</span>
              </div>
              <div className="wm-fs-xs wm-text-secondary">{a.reason}</div>
              <div className="wm-fs-xs wm-text-tertiary mt-1">
                {a.actor} · {fmtDate(a.timestamp)}
              </div>
            </div>
          ))}
        </div>
      )}
    </WmDrawer>
  );
}

/* ═══════════════════════════════════════════════════════════════════
   2) VirtualAccountDrawer (?drawer=virtual-account&id=WM-VAC-...)
   ═══════════════════════════════════════════════════════════════════ */
interface VirtualAccountDrawerProps {
  vacId: string;
  onClose: () => void;
  onOpenOverlay: (overlayKey: string, params?: Record<string, string>) => void;
}

export function VirtualAccountDrawer({ vacId, onClose, onOpenOverlay }: VirtualAccountDrawerProps) {
  const { virtualAccounts, loans, recordLoanRepayment, addToast, can } = useAdminState();
  const vac = virtualAccounts.find((v) => v.id === vacId) || virtualAccounts[0];
  if (!vac) return null;

  const linkedLoan = vac.linkedLoanId ? loans.find((l) => l.id === vac.linkedLoanId) : undefined;

  const triggerSweep = () => {
    if (linkedLoan && linkedLoan.balanceKes > 0) {
      const amt = Math.min(vac.balanceKes, linkedLoan.instalmentKes || 10000);
      recordLoanRepayment(linkedLoan.id, amt, "virtual", `SWP-${vac.id.slice(-4)}`);
    } else {
      addToast("info", "Virtual Account Sweep (SIMULATED)", `${vac.id} balance KES ${vac.balanceKes.toLocaleString("en-KE")} verified — no due instalment.`);
    }
    onClose();
  };

  return (
    <WmDrawer
      ariaLabel={`Virtual Account ${vac.id}`}
      onClose={onClose}
      header={
        <div>
          <div className="d-flex align-items-center gap-2 flex-wrap mb-1">
            <span className="wm-mono wm-fs-xs fw-bold wm-text-brand">{vac.id}</span>
            <span className={`wm-chip ${vac.status === "active" ? "wm-chip--success" : "wm-chip--danger"}`}>
              {vac.status}
            </span>
            <SimulatedBadge note="Partner Bank API" />
          </div>
          <h3 className="wm-font-display fw-bold fs-6 m-0">{vac.memberName}</h3>
          <div className="wm-fs-xs wm-text-secondary mt-1">
            {vac.bankName} · Paybill {vac.paybill} · {vac.accountNoMasked}
          </div>
        </div>
      }
      footer={
        <>
          {can("approve:loans") && vac.status === "active" && (
            <button type="button" className="wm-btn wm-btn--success wm-btn--sm" onClick={triggerSweep}>
              <i className="bi bi-arrow-left-right" /> Sweep Instalment (SIMULATED)
            </button>
          )}
          <button type="button" className="wm-btn wm-btn--outline wm-btn--sm" onClick={onClose}>
            Close
          </button>
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        <div className="wm-card--nested wm-kv-grid">
          <div>
            <span className="wm-kv-label">Holding Balance</span>
            <span className="wm-kv-value wm-mono wm-text-brand">{kes(vac.balanceKes)}</span>
          </div>
          <div>
            <span className="wm-kv-label">Last Salary Credit</span>
            <span className="wm-kv-value wm-mono wm-text-success">{kes(vac.lastCreditKes)}</span>
          </div>
          <div>
            <span className="wm-kv-label">Last Credit Date</span>
            <span className="wm-kv-value">{fmtDate(vac.lastCreditAt)}</span>
          </div>
          <div>
            <span className="wm-kv-label">Salary Redirect</span>
            <span className="wm-kv-value">{vac.salaryRedirectActive ? "Active · Auto-Match" : "Manual Deposit"}</span>
          </div>
        </div>

        {linkedLoan && (
          <div className="wm-card--nested d-flex align-items-center justify-content-between gap-2 flex-wrap">
            <div>
              <div className="fw-semibold wm-fs-sm">Linked Loan: {linkedLoan.id}</div>
              <div className="wm-fs-xs wm-text-secondary">
                Balance {kes(linkedLoan.balanceKes)} · Next instalment {kes(linkedLoan.instalmentKes)}
              </div>
            </div>
            <button
              type="button"
              className="wm-btn wm-btn--outline-primary wm-btn--xs"
              onClick={() => onOpenOverlay("loan-detail", { id: linkedLoan.id })}
            >
              Inspect Loan
            </button>
          </div>
        )}

        <div className="wm-callout wm-callout--info">
          <i className="bi bi-info-circle-fill wm-text-brand" />
          <span>
            Phase-1 virtual account holding balances are simulated locally. Phase 2 wires the partner-bank webhook (`POST /api/webhooks/virtual/:acct`) for live salary matching.
          </span>
        </div>
      </div>
    </WmDrawer>
  );
}

/* ═══════════════════════════════════════════════════════════════════
   3) DisburseAdvanceModal (?modal=disburse-advance&id=WM-ADV-...)
   ═══════════════════════════════════════════════════════════════════ */
interface DisburseAdvanceModalProps {
  advanceId?: string;
  onClose: () => void;
}

export function DisburseAdvanceModal({ advanceId, onClose }: DisburseAdvanceModalProps) {
  const { advances, members, can, disburseAdvance } = useAdminState();
  const validateGate = useGateValidation();
  const existing = advanceId ? advances.find((a) => a.id === advanceId) : undefined;

  const [memberId, setMemberId] = useState(existing?.memberId || members[0]?.id || "");
  const [product, setProduct] = useState<AdvanceRecord["product"]>(existing?.product || "salary-bridge");
  const [amountKes, setAmountKes] = useState(existing?.amountKes || 20000);
  const [termMonths, setTermMonths] = useState<1 | 2 | 3>(existing?.termMonths || 2);
  const [channel, setChannel] = useState<"mpesa" | "bank" | "virtual">(existing?.channel || "mpesa");
  const [gate, setGate] = useState({
    pin: "",
    coSigner: "Dr. Lilian Omolo (Finance Lead)",
    reason: existing ? `Approved pending advance ${existing.id}` : "Salary & pre-departure advance bridge",
  });

  const productLabels: Record<AdvanceRecord["product"], string> = {
    "salary-bridge": "Salary Bridge Advance",
    "medical-topup": "GAMCA Medical Top-Up",
    "visa-fast-track": "Visa Fast-Track Bridge",
    "landing-stipend": "Abroad Landing Stipend",
  };

  const canApprove = can("approve:loans");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canApprove) return;
    if (!validateGate(gate)) return;
    disburseAdvance(
      {
        advanceId: existing?.id,
        memberId,
        product,
        productLabel: existing?.productLabel || productLabels[product],
        amountKes: Number(amountKes) || 10000,
        termMonths,
        channel,
      },
      gate.coSigner,
      gate.reason
    );
    onClose();
  };

  return (
    <WmModal
      size="lg"
      title={existing ? `Approve & Disburse Advance — ${existing.id}` : "Disburse Quick Salary Advance"}
      subtitle="1–3 month short-term bridge · posts double-entry ledger debit/credit"
      badge={<SimulatedBadge note="AD-6 S8" />}
      onClose={onClose}
      footer={
        canApprove ? (
          <>
            <button type="button" className="wm-btn wm-btn--outline" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" form="wm-adv-form" className="wm-btn wm-btn--success">
              <i className="bi bi-lightning-charge-fill" /> Co-Sign &amp; Disburse {kes(Number(amountKes) || 0)}
            </button>
          </>
        ) : (
          <button type="button" className="wm-btn wm-btn--outline" onClick={onClose}>
            Close
          </button>
        )
      }
    >
      <form id="wm-adv-form" onSubmit={submit} className="d-flex flex-column gap-3">
        <div className="wm-editor-grid">
          <div>
            <label className="wm-label" htmlFor="wm-adv-member">Worker / Member</label>
            <select
              id="wm-adv-member"
              className="wm-form-select"
              value={memberId}
              onChange={(e) => setMemberId(e.target.value)}
              disabled={Boolean(existing)}
            >
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} ({m.id}) — {m.county}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="wm-label" htmlFor="wm-adv-prod">Advance Product</label>
            <select
              id="wm-adv-prod"
              className="wm-form-select"
              value={product}
              onChange={(e) => setProduct(e.target.value as AdvanceRecord["product"])}
            >
              <option value="salary-bridge">Salary Bridge Advance</option>
              <option value="medical-topup">GAMCA Medical Top-Up</option>
              <option value="visa-fast-track">Visa Fast-Track Bridge</option>
              <option value="landing-stipend">Abroad Landing Stipend</option>
            </select>
          </div>
          <div>
            <label className="wm-label" htmlFor="wm-adv-amt">Principal Amount (KES)</label>
            <input
              id="wm-adv-amt"
              type="number"
              min={2000}
              max={100000}
              className="wm-input wm-mono"
              value={amountKes}
              onChange={(e) => setAmountKes(Number(e.target.value))}
            />
          </div>
          <div>
            <label className="wm-label" htmlFor="wm-adv-term">Repayment Term (1–3 Months)</label>
            <select
              id="wm-adv-term"
              className="wm-form-select"
              value={termMonths}
              onChange={(e) => setTermMonths(Number(e.target.value) as 1 | 2 | 3)}
            >
              <option value={1}>1 Month ({kes(amountKes)}/mo)</option>
              <option value={2}>2 Months ({kes(Math.round(amountKes / 2))}/mo)</option>
              <option value={3}>3 Months ({kes(Math.round(amountKes / 3))}/mo)</option>
            </select>
          </div>
        </div>

        <div>
          <span className="wm-label">Payout Rail</span>
          <div className="row row-cols-3 g-2">
            {(
              [
                ["mpesa", "M-Pesa B2C", "bi-phone"],
                ["bank", "Bank EFT", "bi-bank"],
                ["virtual", "Virtual Account", "bi-wallet2"],
              ] as const
            ).map(([k, l, ic]) => (
              <div className="col" key={k}>
                <button
                  type="button"
                  className={`wm-option-card text-center ${channel === k ? "wm-option-card--selected-success" : ""}`}
                  onClick={() => setChannel(k)}
                >
                  <i className={`bi ${ic} d-block fs-5 mb-1`} />
                  <strong className="wm-fs-xs">{l}</strong>
                </button>
              </div>
            ))}
          </div>
        </div>

        <ConfigGate value={gate} onChange={setGate} reasonLabel="Advance approval justification *" />
      </form>
    </WmModal>
  );
}

/* ═══════════════════════════════════════════════════════════════════
   4) SettlementDetailModal (?modal=settlement-detail&id=WM-STL-...)
   ═══════════════════════════════════════════════════════════════════ */
interface SettlementDetailModalProps {
  settlementId: string;
  onClose: () => void;
}

export function SettlementDetailModal({ settlementId, onClose }: SettlementDetailModalProps) {
  const { pendingSettlements, can, settleTreasuryItem } = useAdminState();
  const validateGate = useGateValidation();
  const item = pendingSettlements.find((s) => s.id === settlementId) || pendingSettlements[0];
  const [gate, setGate] = useState({
    pin: "",
    coSigner: "Dr. Lilian Omolo (Finance Lead)",
    reason: `Verified treasury batch ${item?.batchRef || ""} against ledger`,
  });

  if (!item) return null;
  const isSettled = item.status === "settled";
  const canApprove = can("approve:loans");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canApprove || isSettled) return;
    if (!validateGate(gate)) return;
    settleTreasuryItem(item.id, gate.coSigner, gate.reason);
    onClose();
  };

  return (
    <WmModal
      title={`Treasury Settlement — ${item.id}`}
      subtitle={`${item.batchRef} · ${item.counterparty}`}
      badge={<SimulatedBadge note="AD-6 S5" />}
      onClose={onClose}
      footer={
        !isSettled && canApprove ? (
          <>
            <button type="button" className="wm-btn wm-btn--outline" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" form="wm-stl-form" className="wm-btn wm-btn--success">
              <i className="bi bi-check2-circle" /> Co-Sign &amp; Settle {kes(item.amountKes)}
            </button>
          </>
        ) : (
          <button type="button" className="wm-btn wm-btn--outline" onClick={onClose}>
            Close
          </button>
        )
      }
    >
      <form id="wm-stl-form" onSubmit={submit} className="d-flex flex-column gap-3">
        <div className="wm-card--nested wm-kv-grid">
          <div>
            <span className="wm-kv-label">Batch Ref</span>
            <span className="wm-kv-value wm-mono">{item.batchRef}</span>
          </div>
          <div>
            <span className="wm-kv-label">Amount</span>
            <span className="wm-kv-value wm-mono wm-text-brand">{kes(item.amountKes)}</span>
          </div>
          <div>
            <span className="wm-kv-label">Rail / Items</span>
            <span className="wm-kv-value text-uppercase">
              {item.channel} · {item.itemsCount} item(s)
            </span>
          </div>
          <div>
            <span className="wm-kv-label">Current Status</span>
            <span className="wm-kv-value text-capitalize">{item.status}</span>
          </div>
        </div>

        {!isSettled && canApprove ? (
          <ConfigGate value={gate} onChange={setGate} reasonLabel="Treasury release audit note *" />
        ) : (
          <div className="wm-callout wm-callout--success">
            <i className="bi bi-check-circle-fill" />
            <span>
              Settled{item.coSignedBy ? ` · Co-signed by ${item.coSignedBy}` : ""}. Double-entry ledger balanced.
            </span>
          </div>
        )}
      </form>
    </WmModal>
  );
}

/* ═══════════════════════════════════════════════════════════════════
   5) LedgerReconcileModal (?modal=ledger-reconcile&rail=...)
   ═══════════════════════════════════════════════════════════════════ */
interface LedgerReconcileModalProps {
  initialRail?: string;
  onClose: () => void;
}

export function LedgerReconcileModal({ initialRail = "all", onClose }: LedgerReconcileModalProps) {
  const { ledgerTransactions, can, runLedgerReconciliation } = useAdminState();
  const validateGate = useGateValidation();
  const [rail, setRail] = useState<"all" | "mpesa" | "bank" | "virtual">(
    initialRail === "mpesa" || initialRail === "bank" || initialRail === "virtual" ? initialRail : "all"
  );
  const [gate, setGate] = useState({
    pin: "",
    coSigner: "Dr. Lilian Omolo (Finance Lead)",
    reason: "Reconciled external Daraja B2C & partner bank statements against internal double-entry ledger",
  });

  const exceptions = ledgerTransactions.filter((t) => t.status === "exception");
  const totalPosted = ledgerTransactions.reduce((s, t) => s + t.amountKes, 0);
  const canReconcile = can("approve:loans");

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canReconcile) return;
    if (!validateGate(gate)) return;
    runLedgerReconciliation(rail, gate.reason, gate.coSigner);
    onClose();
  };

  return (
    <WmModal
      size="lg"
      headTone={exceptions.length > 0 ? "warning" : "default"}
      title="Double-Entry Ledger Reconciliation"
      subtitle="Internal One-Ledger vs M-Pesa Daraja, Partner Bank EFT & Virtual Account statements"
      badge={<SimulatedBadge note="AD-6 S8" />}
      onClose={onClose}
      footer={
        canReconcile ? (
          <>
            <button type="button" className="wm-btn wm-btn--outline" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" form="wm-recon-form" className="wm-btn wm-btn--primary">
              <i className="bi bi-check2-all" /> Co-Sign &amp; Mark SYNCED
            </button>
          </>
        ) : (
          <button type="button" className="wm-btn wm-btn--outline" onClick={onClose}>
            Close
          </button>
        )
      }
    >
      <form id="wm-recon-form" onSubmit={submit} className="d-flex flex-column gap-3">
        <div className="wm-card--nested wm-kv-grid">
          <div>
            <span className="wm-kv-label">Total Debits = Credits</span>
            <span className="wm-kv-value wm-mono wm-text-success">{kes(totalPosted)}</span>
          </div>
          <div>
            <span className="wm-kv-label">Statement Exceptions</span>
            <span className="wm-kv-value wm-num">
              {exceptions.length === 0 ? "0 · SYNCED" : `${exceptions.length} · DRIFT (${kes(14500)})`}
            </span>
          </div>
        </div>

        <div>
          <label className="wm-label" htmlFor="wm-recon-rail">Target Rail</label>
          <select
            id="wm-recon-rail"
            className="wm-form-select"
            value={rail}
            onChange={(e) => setRail(e.target.value as typeof rail)}
          >
            <option value="all">All Rails (M-Pesa + Bank EFT + Virtual Custody)</option>
            <option value="mpesa">Safaricom M-Pesa Daraja (Paybill 522522)</option>
            <option value="bank">Kenyan Partner Banks (KCB / Equity / Co-op / NCBA)</option>
            <option value="virtual">Virtual Bank Accounts Custody</option>
          </select>
        </div>

        {exceptions.length > 0 && (
          <div className="wm-callout wm-callout--warning">
            <i className="bi bi-exclamation-triangle-fill flex-shrink-0" />
            <span>
              Exception <strong>{exceptions[0].id}</strong> ({exceptions[0].txnRef} · {kes(exceptions[0].amountKes)}) will be matched and cleared upon reconciliation sign-off.
            </span>
          </div>
        )}

        {canReconcile && <ConfigGate value={gate} onChange={setGate} reasonLabel="Reconciliation sign-off note *" />}
      </form>
    </WmModal>
  );
}

/* ═══════════════════════════════════════════════════════════════════
   6) RecordRepaymentModal (?modal=record-repayment&loanId=...)
   ═══════════════════════════════════════════════════════════════════ */
interface RecordRepaymentModalProps {
  initialLoanId?: string;
  onClose: () => void;
}

export function RecordRepaymentModal({ initialLoanId, onClose }: RecordRepaymentModalProps) {
  const { loans, recordLoanRepayment } = useAdminState();
  const activeLoans = loans.filter((l) => l.balanceKes > 0);
  const [loanId, setLoanId] = useState(initialLoanId || activeLoans[0]?.id || loans[0]?.id || "");
  const loan = loans.find((l) => l.id === loanId) || loans[0];
  const [amountKes, setAmountKes] = useState(loan?.instalmentKes || 15000);
  const [channel, setChannel] = useState<"mpesa" | "bank" | "virtual">("mpesa");
  // eslint-disable-next-line react-hooks/purity -- Math.random() ref note in useState initializer (zip original)
  const [refNote, setRefNote] = useState(`MPE-STK-${Math.floor(10000 + Math.random() * 89999)}`);

  if (!loan) return null;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    recordLoanRepayment(loan.id, Number(amountKes) || 1000, channel, refNote);
    onClose();
  };

  return (
    <WmModal
      size="sm"
      title="Post Loan Repayment"
      subtitle="Credits Loans Receivable & updates member repayment progress ring"
      badge={<SimulatedBadge />}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--outline" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form="wm-rep-form" className="wm-btn wm-btn--success">
            <i className="bi bi-check2-circle" /> Post {kes(Number(amountKes) || 0)}
          </button>
        </>
      }
    >
      <form id="wm-rep-form" onSubmit={submit} className="d-flex flex-column gap-3">
        <div>
          <label className="wm-label" htmlFor="wm-rep-loan">Loan Account</label>
          <select
            id="wm-rep-loan"
            className="wm-form-select wm-mono"
            value={loanId}
            onChange={(e) => {
              const id = e.target.value;
              setLoanId(id);
              const found = loans.find((x) => x.id === id);
              if (found) setAmountKes(found.instalmentKes || found.balanceKes);
            }}
          >
            {loans.map((l) => (
              <option key={l.id} value={l.id}>
                {l.id} — {l.memberName} (Bal {kes(l.balanceKes)})
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="wm-label" htmlFor="wm-rep-amt">Repayment Amount (KES)</label>
          <input
            id="wm-rep-amt"
            type="number"
            min={500}
            className="wm-input wm-mono"
            value={amountKes}
            onChange={(e) => setAmountKes(Number(e.target.value))}
          />
        </div>
        <div>
          <label className="wm-label" htmlFor="wm-rep-chan">Collection Channel</label>
          <select
            id="wm-rep-chan"
            className="wm-form-select"
            value={channel}
            onChange={(e) => setChannel(e.target.value as typeof channel)}
          >
            <option value="mpesa">M-Pesa STK Push (Paybill 522522)</option>
            <option value="virtual">Virtual Bank Account Auto-Sweep</option>
            <option value="bank">Direct Bank EFT / RTGS</option>
          </select>
        </div>
        <div>
          <label className="wm-label" htmlFor="wm-rep-ref">Transaction Reference</label>
          <input
            id="wm-rep-ref"
            className="wm-input wm-mono"
            value={refNote}
            onChange={(e) => setRefNote(e.target.value)}
          />
        </div>
      </form>
    </WmModal>
  );
}
