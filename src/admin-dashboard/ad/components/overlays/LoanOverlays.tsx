import { useState } from "react";
import { useAdminState } from "../../services/stateStore";
import { Loan } from "../../types";
import { WmModal } from "../shared/OverlayPrimitives";
import { ContractBadge, LoanStatusChip, SimulatedBadge } from "../shared/Badges";
import { ConfigGate, useGateValidation } from "../contracts/ConfigGate";
import { LOAN_COSIGN_THRESHOLD_KES, WRITE_OFF_COSIGN_THRESHOLD_KES } from "../../data/ad7MockData";
import { kes, fmtShortDate } from "../../utils/format";

function LoanFacts({ loan }: { loan: Loan }) {
  return (
    <div className="wm-card--nested wm-kv-grid">
      <div>
        <span className="wm-kv-label">Client</span>
        <span className="wm-kv-value">
          {loan.memberName} <span className="wm-mono wm-fs-xs wm-text-tertiary">({loan.memberId})</span>
        </span>
      </div>
      <div>
        <span className="wm-kv-label">Facility</span>
        <span className="d-flex align-items-center gap-1 flex-wrap">
          <ContractBadge contract={loan.contractType} compact />
          <LoanStatusChip status={loan.status} />
        </span>
      </div>
      <div>
        <span className="wm-kv-label">Principal / Total repayable</span>
        <span className="wm-kv-value wm-mono">
          {kes(loan.principalKes)} · {kes(loan.totalRepayableKes)}
        </span>
      </div>
      <div>
        <span className="wm-kv-label">Outstanding / Repaid</span>
        <span className="wm-kv-value wm-mono">
          {kes(loan.balanceKes)} · {kes(loan.repaidKes)}
        </span>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════════
   S4 — LoanDecisionModal (?modal=loan-decision&id=WM-LON-...&decision=approve|decline)
   Approve/Decline (2FA + reason) → Disburse(channel SIMULATED) → ledger
   ═══════════════════════════════════════════════════════════════════ */
interface LoanDecisionModalProps {
  loanId?: string;
  presetDecision?: "approve" | "decline";
  onClose: () => void;
}

export function LoanDecisionModal({ loanId, presetDecision, onClose }: LoanDecisionModalProps) {
  const { loans, can, decideLoanApproval } = useAdminState();
  const validateGate = useGateValidation();
  const loan =
    loans.find((l) => l.id === loanId) ||
    loans.find((l) => l.status === "applied" || l.status === "approved") ||
    loans[0];

  const [decision, setDecision] = useState<"approve" | "decline">(presetDecision || "approve");
  const [channel, setChannel] = useState<"mpesa" | "bank" | "virtual">(loan?.disbursementChannel || "mpesa");
  const [gate, setGate] = useState({
    pin: "",
    coSigner: "Dr. Lilian Omolo (Finance Lead)",
    reason: "",
  });

  if (!loan) return null;

  const canApprove = can("approve:loans");
  const inQueue = loan.status === "applied" || loan.status === "approved";

  if (!inQueue || !canApprove) {
    return (
      <WmModal
        size="sm"
        title="Loan Approval Decision"
        subtitle={`${loan.id} · ${loan.memberName}`}
        onClose={onClose}
        footer={
          <button type="button" className="wm-btn wm-btn--outline" onClick={onClose}>
            Close
          </button>
        }
      >
        <div className="wm-callout wm-callout--warning">
          <i className="bi bi-shield-lock flex-shrink-0" />
          <span>
            {inQueue
              ? "Approving or declining a loan application requires approve:loans (Finance Admin / Super Admin scope). The controls are not rendered for your role."
              : `${loan.id} is already ${loan.status}; only applied or approved loans can be decided in the approval queue.`}
          </span>
        </div>
      </WmModal>
    );
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateGate(gate)) return;
    decideLoanApproval(loan.id, decision, channel, gate.coSigner, gate.reason);
    onClose();
  };

  return (
    <WmModal
      size="lg"
      headTone={decision === "decline" ? "danger" : "default"}
      title="Loan Approval Decision"
      subtitle={`${loan.id} · ${loan.memberName} · requested ${fmtd(loan.principalKes)}`}
      badge={<><LoanStatusChip status={loan.status} /><SimulatedBadge note="AD-7 S4" /></>}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--outline" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" form="wm-loan-decision-form" className={`wm-btn ${decision === "approve" ? "wm-btn--success" : "wm-btn--danger"}`}>
            <i className="bi bi-shield-lock-fill" />{" "}
            {decision === "approve" ? `Co-Sign & Disburse ${kes(loan.principalKes)}` : "Confirm Decline"}
          </button>
        </>
      }
    >
      <form id="wm-loan-decision-form" onSubmit={submit} className="d-flex flex-column gap-3">
        <LoanFacts loan={loan} />

        <div className="wm-editor-grid">
          <button
            type="button"
            className={`wm-option-card ${decision === "approve" ? "wm-option-card--selected-success" : ""}`}
            onClick={() => setDecision("approve")}
            aria-pressed={decision === "approve"}
          >
            <div className="d-flex align-items-center justify-content-between gap-2">
              <strong className="wm-fs-sm"><i className="bi bi-check-circle me-2" />Approve &amp; disburse</strong>
              {decision === "approve" && <i className="bi bi-check-circle-fill wm-text-success" />}
            </div>
            <div className="wm-fs-xs wm-text-tertiary mt-1">
              Creates the facility, releases funds to the member, and posts a double-entry ledger disbursement.
            </div>
          </button>
          <button
            type="button"
            className={`wm-option-card ${decision === "decline" ? "wm-option-card--selected" : ""}`}
            onClick={() => setDecision("decline")}
            aria-pressed={decision === "decline"}
          >
            <div className="d-flex align-items-center justify-content-between gap-2">
              <strong className="wm-fs-sm"><i className="bi bi-x-circle me-2" />Decline application</strong>
              {decision === "decline" && <i className="bi bi-check-circle-fill wm-text-brand" />}
            </div>
            <div className="wm-fs-xs wm-text-tertiary mt-1">
              No facility is created. The client is notified (SIMULATED) and the reason is written to the immutable audit trail.
            </div>
          </button>
        </div>

        {decision === "approve" ? (
          <>
            <div>
              <span className="wm-label">Disbursement channel (SIMULATED)</span>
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
                      aria-pressed={channel === k}
                    >
                      <i className={`bi ${ic} d-block fs-5 mb-1`} />
                      <strong className="wm-fs-xs">{l}</strong>
                    </button>
                  </div>
                ))}
              </div>
            </div>
            <div className="wm-card--nested wm-kv-grid">
              <div>
                <span className="wm-kv-label">Ledger debit</span>
                <span className="wm-kv-value wm-mono">1200 · Loans Receivable</span>
              </div>
              <div>
                <span className="wm-kv-label">Ledger credit</span>
                <span className="wm-kv-value wm-mono">
                  {channel === "mpesa" ? "1030 · M-Pesa B2C Float" : channel === "bank" ? "1020 · Bank EFT Pool" : "1010 · Virtual Custody"}
                </span>
              </div>
              <div>
                <span className="wm-kv-label">First instalment due</span>
                {/* eslint-disable-next-line react-hooks/purity -- Date.now() render expression (zip original) */}
                <span className="wm-kv-value">{fmtShortDate(new Date(Date.now() + 30 * 86_400_000).toISOString())} (EAT)</span>
              </div>
              <div>
                <span className="wm-kv-label">4-eyes threshold</span>
                <span className="wm-kv-value">
                  {loan.principalKes >= LOAN_COSIGN_THRESHOLD_KES ? "Co-sign required" : "Co-sign recorded anyway"}
                  <span className="wm-fs-xs wm-text-tertiary"> · {kes(LOAN_COSIGN_THRESHOLD_KES)}+</span>
                </span>
              </div>
            </div>
          </>
        ) : (
          <div className="wm-callout wm-callout--danger">
            <i className="bi bi-exclamation-triangle-fill flex-shrink-0" />
            <span>
              Declining {loan.id} closes the money request for {loan.memberName}. No ledger entry is posted and no facility exists. The audit reason below is shared with the client.
            </span>
          </div>
        )}

        <ConfigGate
          value={gate}
          onChange={setGate}
          reasonLabel={decision === "approve" ? "Approval & disbursement justification *" : "Reason for declining the application *"}
        />
      </form>
    </WmModal>
  );
}

function fmtd(n: number) {
  return kes(n);
}

/* ═══════════════════════════════════════════════════════════════════
   S6 — LoanRestructureModal (?modal=loan-restructure&id=WM-LON-...)
   ═══════════════════════════════════════════════════════════════════ */
interface LoanRestructureModalProps {
  loanId: string;
  onClose: () => void;
}

const RESTRUCTURE_STATUSES: Loan["status"][] = ["disbursed", "repaying", "overdue"];

export function LoanRestructureModal({ loanId, onClose }: LoanRestructureModalProps) {
  const { loans, can, restructureLoan } = useAdminState();
  const validateGate = useGateValidation();
  const loan = loans.find((l) => l.id === loanId) || loans[0];

  const [termMonths, setTermMonths] = useState(
    loan ? Math.min(48, Math.max(6, (loan.termMonths || 12) + 6)) : 12
  );
  const [gate, setGate] = useState({
    pin: "",
    coSigner: "Dr. Lilian Omolo (Finance Lead)",
    reason: "",
  });

  if (!loan) return null;

  const canRestructure = can("approve:loans");
  const eligible = RESTRUCTURE_STATUSES.includes(loan.status) && loan.balanceKes > 0;

  if (!eligible || !canRestructure) {
    return (
      <WmModal
        size="sm"
        title="Restructure Loan"
        subtitle={`${loan.id} · ${loan.memberName}`}
        onClose={onClose}
        footer={<button type="button" className="wm-btn wm-btn--outline" onClick={onClose}>Close</button>}
      >
        <div className="wm-callout wm-callout--warning">
          <i className="bi bi-shield-lock flex-shrink-0" />
          <span>
            {eligible
              ? "Restructuring is a money-touching config action that requires approve:loans (Finance Admin / Super Admin)."
              : `${loan.id} cannot be restructured — only disbursed, repaying or overdue facilities with a balance can be re-amortised (current status: ${loan.status}).`}
          </span>
        </div>
      </WmModal>
    );
  }

  const oldTerm = Math.max(1, loan.termMonths);
  const baseInterest = Math.max(0, loan.totalRepayableKes - loan.principalKes);
  const newInterest = Math.round(baseInterest * (termMonths / oldTerm));
  const newTotal = loan.principalKes + newInterest;
  const newBalance = Math.max(0, newTotal - loan.repaidKes);
  const paidPeriods = loan.instalmentKes > 0 ? Math.floor(loan.repaidKes / loan.instalmentKes) : 0;
  const remainingMonths = Math.max(1, termMonths - paidPeriods);
  const newInstalment = newBalance > 0 ? Math.ceil(newBalance / remainingMonths) : 0;
  const extended = termMonths > oldTerm;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateGate(gate)) return;
    restructureLoan(loan.id, Number(termMonths), gate.reason, gate.coSigner);
    onClose();
  };

  return (
    <WmModal
      size="lg"
      title="Restructure Loan Schedule"
      subtitle="Re-amortise an active facility: new term · recalculated instalment · audit trail"
      badge={<><LoanStatusChip status={loan.status} /><SimulatedBadge note="AD-7 S6" /></>}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--outline" onClick={onClose}>Cancel</button>
          <button type="submit" form="wm-loan-restructure-form" className="wm-btn wm-btn--purple">
            <i className="bi bi-shield-lock-fill" /> Co-Sign &amp; Restructure
          </button>
        </>
      }
    >
      <form id="wm-loan-restructure-form" onSubmit={submit} className="d-flex flex-column gap-3">
        <LoanFacts loan={loan} />

        <div className="wm-card--nested">
          <label className="wm-label" htmlFor="wm-rs-term">New repayment term (months)</label>
          <div className="d-flex align-items-center gap-2 flex-wrap">
            <input
              id="wm-rs-term"
              type="number"
              min={1}
              max={60}
              className="wm-input wm-mono"
              style={{ maxWidth: 130 }}
              value={termMonths}
              onChange={(e) => setTermMonths(Number(e.target.value) || 1)}
            />
            <button type="button" className="wm-btn wm-btn--outline wm-btn--xs" onClick={() => setTermMonths(Math.min(60, oldTerm + 6))}>
              +6 months
            </button>
            <button type="button" className="wm-btn wm-btn--outline wm-btn--xs" onClick={() => setTermMonths(Math.min(60, oldTerm + 12))}>
              +12 months
            </button>
            <button type="button" className="wm-btn wm-btn--ghost wm-btn--xs" onClick={() => setTermMonths(oldTerm)}>
              Reset to current
            </button>
          </div>
          {extended && (
            <div className="wm-fs-xs wm-text-warning mt-2">
              <i className="bi bi-exclamation-triangle-fill me-1" />
              Term extension of {termMonths - oldTerm} month(s) — 4-eyes co-sign is mandatory for this change.
            </div>
          )}
        </div>

        <div className="wm-row-compare row row-cols-2 row-cols-md-4 g-2">
          <div className="col"><div className="wm-card--nested h-100"><span className="wm-kv-label">Term</span><span className="wm-kv-value wm-num">{oldTerm}m → {termMonths}m</span></div></div>
          <div className="col"><div className="wm-card--nested h-100"><span className="wm-kv-label">Monthly instalment</span><span className="wm-kv-value wm-mono">{kes(loan.instalmentKes)} → {kes(newInstalment)}</span></div></div>
          <div className="col"><div className="wm-card--nested h-100"><span className="wm-kv-label">Total repayable</span><span className="wm-kv-value wm-mono">{kes(loan.totalRepayableKes)} → {kes(newTotal)}</span></div></div>
          <div className="col"><div className="wm-card--nested h-100"><span className="wm-kv-label">Remaining balance</span><span className="wm-kv-value wm-mono">{kes(loan.balanceKes)} → {kes(newBalance)}</span></div></div>
        </div>

        <div className="wm-callout wm-callout--info">
          <i className="bi bi-info-circle-fill wm-text-brand flex-shrink-0" />
          <span>
            Instalments already paid ({paidPeriods}) stay untouched. The facility charge is pro-rated across the new term; the next collection is rescheduled to the new instalment (SIMULATED). Restructure #{((loan.restructureCount || 0) + 1)}.
          </span>
        </div>

        <ConfigGate value={gate} onChange={setGate} reasonLabel="Restructure justification (income change, hardship, etc.) *" />
      </form>
    </WmModal>
  );
}

/* ═══════════════════════════════════════════════════════════════════
   S6 — LoanWriteOffModal (?modal=loan-writeoff&id=WM-LON-...)
   ═══════════════════════════════════════════════════════════════════ */
interface LoanWriteOffModalProps {
  loanId: string;
  onClose: () => void;
}

export function LoanWriteOffModal({ loanId, onClose }: LoanWriteOffModalProps) {
  const { loans, can, writeOffLoan } = useAdminState();
  const validateGate = useGateValidation();
  const loan = loans.find((l) => l.id === loanId) || loans[0];
  const [amountKes, setAmountKes] = useState(loan ? loan.balanceKes : 0);
  const [gate, setGate] = useState({
    pin: "",
    coSigner: "Dr. Lilian Omolo (Finance Lead)",
    reason: "",
  });

  if (!loan) return null;

  const canWriteOff = can("approve:loans");
  const eligible = loan.balanceKes > 0 && loan.status !== "applied" && loan.status !== "approved" && loan.status !== "declined";

  if (!eligible || !canWriteOff) {
    return (
      <WmModal
        size="sm"
        title="Write-Off Loan"
        subtitle={`${loan.id} · ${loan.memberName}`}
        onClose={onClose}
        footer={<button type="button" className="wm-btn wm-btn--outline" onClick={onClose}>Close</button>}
      >
        <div className="wm-callout wm-callout--warning">
          <i className="bi bi-shield-lock flex-shrink-0" />
          <span>
            {eligible
              ? "Writing off a facility requires approve:loans with 2FA and 4-eyes co-sign for amounts at or above KES 50,000."
              : `${loan.id} has no write-offable balance (status: ${loan.status}, balance ${kes(loan.balanceKes)}).`}
          </span>
        </div>
      </WmModal>
    );
  }

  const amount = Math.min(loan.balanceKes, Math.max(0, Math.round(Number(amountKes) || 0)));
  const remaining = loan.balanceKes - amount;
  const full = amount > 0 && remaining === 0;
  const needsCoSign = amount >= WRITE_OFF_COSIGN_THRESHOLD_KES;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateGate(gate)) return;
    writeOffLoan(loan.id, amount, gate.reason, gate.coSigner);
    onClose();
  };

  return (
    <WmModal
      size="lg"
      headTone="warning"
      title="Write-Off Loan Facility"
      subtitle="Charges the unrecoverable balance to Bad Debt · ledger entry · audit · co-sign above threshold"
      badge={<><LoanStatusChip status={loan.status} /><SimulatedBadge note="AD-7 S6" /></>}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--outline" onClick={onClose}>Cancel</button>
          <button type="submit" form="wm-loan-writeoff-form" className="wm-btn wm-btn--danger">
            <i className="bi bi-shield-lock-fill" /> Co-Sign Write-Off {kes(amount)}
          </button>
        </>
      }
    >
      <form id="wm-loan-writeoff-form" onSubmit={submit} className="d-flex flex-column gap-3">
        <LoanFacts loan={loan} />

        <div className="wm-card--nested">
          <label className="wm-label" htmlFor="wm-wo-amount">Write-off amount (KES)</label>
          <div className="d-flex align-items-center gap-2 flex-wrap">
            <input
              id="wm-wo-amount"
              type="number"
              min={0}
              max={loan.balanceKes}
              className="wm-input wm-mono"
              style={{ maxWidth: 190 }}
              value={amountKes}
              onChange={(e) => setAmountKes(Number(e.target.value))}
            />
            <button type="button" className="wm-btn wm-btn--outline wm-btn--xs" onClick={() => setAmountKes(loan.balanceKes)}>
              Full balance
            </button>
            <button type="button" className="wm-btn wm-btn--outline wm-btn--xs" onClick={() => setAmountKes(Math.floor(loan.balanceKes / 2))}>
              50%
            </button>
            <button type="button" className="wm-btn wm-btn--ghost wm-btn--xs" onClick={() => setAmountKes(0)}>
              Clear
            </button>
          </div>
          <div className="row row-cols-3 g-2 mt-2">
            <div className="col">
              <span className="wm-kv-label">Write-off</span>
              <div className="wm-mono fw-bold wm-fs-sm">{kes(amount)}</div>
            </div>
            <div className="col">
              <span className="wm-kv-label">Remaining balance</span>
              <div className="wm-mono fw-bold wm-fs-sm">{kes(remaining)}</div>
            </div>
            <div className="col">
              <span className="wm-kv-label">Outcome</span>
              <div className="wm-fs-xs fw-semibold">
                {amount <= 0 ? "—" : full ? "Full write-off · facility closed" : "Partial write-off · balance remains"}
              </div>
            </div>
          </div>
        </div>

        <div className={`wm-callout ${needsCoSign ? "wm-callout--danger" : "wm-callout--warning"}`}>
          <i className={`bi ${needsCoSign ? "bi-people-fill" : "bi-exclamation-triangle-fill"} flex-shrink-0`} />
          <span>
            {needsCoSign
              ? `This write-off is at or above KES 50,000 — 4-eyes co-sign is mandatory. `
              : `Write-off below KES 50,000 — co-sign captured with the gate. `}
            Posting debits <strong>5600 · Bad Debt Write-Off</strong> and credits <strong>1200 · Loans Receivable</strong> (SIMULATED, ledger posted).
            {full ? " The facility is closed and the member's loan status becomes written-off." : " The facility remains active on the reduced balance."}
          </span>
        </div>

        <ConfigGate value={gate} onChange={setGate} reasonLabel="Write-off justification (collections exhausted, fraud, insolvency…) *" />
      </form>
    </WmModal>
  );
}

/* ═══════════════════════════════════════════════════════════════════
   S7 — LoanFreeModal (?modal=loan-free&id=WM-LON-...)
   Absolute power: clears loan, certifies client loan-free, audit + cert
   ═══════════════════════════════════════════════════════════════════ */
interface LoanFreeModalProps {
  loanId: string;
  onClose: () => void;
}

export function LoanFreeModal({ loanId, onClose }: LoanFreeModalProps) {
  const { loans, can, markLoanFree } = useAdminState();
  const validateGate = useGateValidation();
  const loan = loans.find((l) => l.id === loanId) || loans[0];
  const [gate, setGate] = useState({
    pin: "",
    coSigner: "Dr. Lilian Omolo (Finance Lead)",
    reason: "Cleared by Super Admin under absolute record authority — full settlement / management release",
  });

  if (!loan) return null;

  const canMark = can("mark:loan-free");
  const eligible = !loan.clearanceCertNo && loan.status !== "declined" && loan.status !== "applied" && loan.status !== "approved";

  if (!eligible || !canMark) {
    return (
      <WmModal
        size="sm"
        title="Mark Client Loan-Free"
        subtitle={`${loan.id} · ${loan.memberName}`}
        onClose={onClose}
        footer={<button type="button" className="wm-btn wm-btn--outline" onClick={onClose}>Close</button>}
      >
        <div className="wm-callout wm-callout--warning">
          <i className="bi bi-shield-lock flex-shrink-0" />
          <span>
            {eligible
              ? "Marking a client loan-free is an absolute-power action reserved for the Super Admin scope (mark:loan-free)."
              : `${loan.memberName} is already certified loan-free (certificate ${loan.clearanceCertNo || "on file"}) or the facility was never disbursed.`}
          </span>
        </div>
      </WmModal>
    );
  }

  const year = new Date().getFullYear();

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateGate(gate)) return;
    markLoanFree(loan.id, gate.reason, gate.coSigner);
    onClose();
  };

  return (
    <WmModal
      size="lg"
      headTone="purple"
      title="Mark Client Loan-Free — Absolute Authority"
      subtitle="Clears the outstanding balance, certifies the client loan-free, and issues a clearance certificate"
      badge={<><LoanStatusChip status={loan.status} /><SimulatedBadge note="AD-7 S7" /></>}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--outline" onClick={onClose}>Cancel</button>
          <button type="submit" form="wm-loan-free-form" className="wm-btn wm-btn--success">
            <i className="bi bi-award-fill" /> Co-Sign &amp; Certify Loan-Free
          </button>
        </>
      }
    >
      <form id="wm-loan-free-form" onSubmit={submit} className="d-flex flex-column gap-3">
        <LoanFacts loan={loan} />

        <div className="wm-card--nested wm-kv-grid">
          <div>
            <span className="wm-kv-label">Balance to clear</span>
            <span className="wm-kv-value wm-mono wm-text-danger">{kes(loan.balanceKes)}</span>
          </div>
          <div>
            <span className="wm-kv-label">Instalments remaining</span>
            <span className="wm-kv-value wm-num">
              {loan.instalmentKes > 0 ? Math.max(0, loan.termMonths - Math.floor(loan.repaidKes / loan.instalmentKes)) : 0}
            </span>
          </div>
          <div>
            <span className="wm-kv-label">Certificate number (issued on co-sign)</span>
            <span className="wm-kv-value wm-mono">WM-CLR-{year}-•••</span>
          </div>
          <div>
            <span className="wm-kv-label">Client status after action</span>
            <span className="wm-kv-value">loan-free · loan status settled</span>
          </div>
        </div>

        <div className="wm-callout wm-callout--warning">
          <i className="bi bi-shield-exclamation flex-shrink-0" />
          <span>
            This is an absolute-power record action: it zeros the balance of {loan.id}, marks the loan <strong>settled</strong>, sets {loan.memberName} to <strong>loan-free</strong>, issues a clearance certificate, and notifies the client. A release rationale and 2FA + 4-eyes co-sign are mandatory and permanently stamped to the audit trail.
          </span>
        </div>

        <ConfigGate value={gate} onChange={setGate} reasonLabel="Reason for loan-free certification (settlement proof, management release…) *" />
      </form>
    </WmModal>
  );
}
