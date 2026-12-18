"use client";

/* J-6 Application & Repayment Status overlays — drawers, modals, wizards for
   schedule lock (2FA), full amortization table, early lump-sum payoff,
   restructure wizard, application selector, and audit trail drawer. */

import { useState } from "react";
import Link from "@/components/ui/wm-link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import type {
  AmortizationRow,
  FinancingSummary,
  PlacementSummary,
  RepaymentModelType,
  RepaymentProgress,
  RepaymentSchedule,
  StatusAuditEntry,
} from "@/types/app-status";
import { Modal } from "@/components/ui/modal";
import { Sheet } from "@/components/ui/sheet";
import { Wizard, type WizardStep } from "@/components/ui/wizard";
import { SimulatedChip } from "@/components/ui/badges";
import { useToast } from "@/components/providers";
import { useCopyToClipboard, useDownloadText } from "@/components/ui/use-actions";
import { fmtDate, fmtDateTime, kes } from "@/data/format";
import type { useStatusDashboardActions } from "@/services/hooks";

type StatusActions = ReturnType<typeof useStatusDashboardActions>;

/* ---------------- 1 · Lock Model Modal (2FA) ---------------- */
export function LockModelModal({
  open,
  onClose,
  model,
  schedule,
  appId,
  actions,
}: {
  open: boolean;
  onClose: () => void;
  model: RepaymentModelType;
  schedule: RepaymentSchedule;
  appId: string;
  actions: StatusActions;
}) {
  const toast = useToast();
  const [code, setCode] = useState("123456");

  const handleConfirm = () => {
    actions.lockModel.mutate(
      {
        appId,
        model,
        details: `${schedule.termMonths} periods at KES ${schedule.monthlyInstalmentKes.toLocaleString("en-KE")}/mo`,
        otp2fa: code,
      },
      {
        onSuccess: (res) => {
          toast.push({
            variant: "sim",
            title: "Repayment Model Locked",
            body: res.note,
          });
          onClose();
        },
      }
    );
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Lock Repayment Model"
      subtitle={`Model: ${model.toUpperCase()} · ${schedule.termMonths} Months`}
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="wm-btn wm-btn--primary"
            disabled={code.length < 6 || actions.lockModel.isPending}
            onClick={handleConfirm}
          >
            {actions.lockModel.isPending ? "Locking Schedule..." : "Confirm & Lock Model"}
          </button>
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        <div className="alert alert-warning py-2 small mb-0">
          <i className="bi bi-shield-lock me-1" aria-hidden="true" />
          Locking this model registers your schedule with the internal ledger and employer auto-collection. Future modifications require administrative review and 2FA authentication.
        </div>

        <div className="p-3 bg-light rounded border small">
          <div className="d-flex justify-content-between mb-1">
            <span className="text-muted">Monthly Deduction:</span>
            <span className="fw-bold text-primary">{kes(schedule.monthlyInstalmentKes)}</span>
          </div>
          <div className="d-flex justify-content-between mb-1">
            <span className="text-muted">Total Tenor:</span>
            <span className="fw-semibold">{schedule.termMonths} Months</span>
          </div>
          <div className="d-flex justify-content-between">
            <span className="text-muted">Total Repayable:</span>
            <span className="fw-bold">{kes(schedule.totalRepayableKes)}</span>
          </div>
        </div>

        <div>
          <label htmlFor="otp2fa-input" className="form-label small fw-semibold">
            Enter 6-Digit 2FA / SMS Code to Authorize
          </label>
          <input
            id="otp2fa-input"
            type="text"
            className="form-control text-center fw-bold fs-5 wm-num"
            value={code}
            maxLength={6}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
          />
          <div className="text-muted small text-center mt-1">
            Demo code: <span className="fw-semibold">123456</span>
          </div>
        </div>
      </div>
    </Modal>
  );
}

/* ---------------- 2 · Full Amortization Schedule Drawer ---------------- */
export function AmortizationDrawer({
  open,
  onClose,
  rows,
  totalRepayable,
}: {
  open: boolean;
  onClose: () => void;
  rows: AmortizationRow[];
  totalRepayable: number;
}) {
  const download = useDownloadText();

  const handleExportCsv = () => {
    const header = "Period,Date (EAT),Principal (KES),Interest (KES),Instalment (KES),Balance (KES),Status\n";
    const body = rows
      .map(
        (r) =>
          `${r.period},${r.date.slice(0, 10)},${r.principalKes},${r.interestKes},${r.instalmentKes},${r.balanceKes},${r.status}`
      )
      .join("\n");
    download("amortization-schedule.csv", header + body, "Amortization CSV");
  };

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Amortization Schedule"
      subtitle={`Complete table (${rows.length} periods, Total: ${kes(totalRepayable)})`}
      width="lg"
      footer={
        <div className="d-flex justify-content-between align-items-center w-100">
          <button
            type="button"
            className="wm-btn wm-btn--outline wm-btn--sm"
            onClick={handleExportCsv}
          >
            <i className="bi bi-file-earmark-spreadsheet me-1" aria-hidden="true" /> Export .CSV
          </button>
          <button type="button" className="wm-btn wm-btn--ghost" onClick={onClose}>
            Close
          </button>
        </div>
      }
    >
      <div className="table-responsive">
        <table className="table table-sm table-hover align-middle small mb-0">
          <thead className="table-light">
            <tr>
              <th>#</th>
              <th>Date (EAT)</th>
              <th className="text-end">Principal</th>
              <th className="text-end">Interest</th>
              <th className="text-end">Instalment</th>
              <th className="text-end">Balance</th>
              <th className="text-center">Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.period}>
                <td className="fw-bold wm-num">{r.period}</td>
                <td className="wm-num">{fmtDate(r.date)}</td>
                <td className="text-end wm-money text-muted">{kes(r.principalKes)}</td>
                <td className="text-end wm-money text-muted">{kes(r.interestKes)}</td>
                <td className="text-end wm-money fw-semibold text-primary">{kes(r.instalmentKes)}</td>
                <td className="text-end wm-money fw-bold">{kes(r.balanceKes)}</td>
                <td className="text-center">
                  <span
                    className={`badge ${
                      r.status === "paid"
                        ? "bg-success-subtle text-success"
                        : r.status === "due"
                        ? "bg-danger-subtle text-danger"
                        : "bg-light text-muted border"
                    }`}
                  >
                    {r.status.toUpperCase()}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Sheet>
  );
}

/* ---------------- 3 · Early Repayment / Lump Sum Payoff Wizard ---------------- */
export function EarlyRepayWizard({
  open,
  onClose,
  balanceKes,
  appId,
  actions,
}: {
  open: boolean;
  onClose: () => void;
  balanceKes: number;
  appId: string;
  actions: StatusActions;
}) {
  const toast = useToast();
  const [payAmount, setPayAmount] = useState<number>(balanceKes);
  const [phone, setPhone] = useState("0722118402");

  const bonusDiscount = Math.round(payAmount * 0.02);
  const netDue = Math.max(0, payAmount - bonusDiscount);

  const steps: WizardStep[] = [
    {
      id: "amount",
      label: "Payoff Amount",
      icon: "bi-cash-coin",
      body: (
        <div className="d-flex flex-column gap-3">
          <p className="text-secondary small">
            Clear your loan early and receive a <strong>2% instant bonus discount</strong> directly applied to your balance.
          </p>
          <div>
            <label className="form-label small fw-semibold">Amount to Pay Off (KES)</label>
            <input
              type="number"
              className="form-control"
              value={payAmount}
              onChange={(e) => setPayAmount(Number(e.target.value))}
              max={balanceKes}
            />
            <span className="text-muted small">Outstanding Balance: {kes(balanceKes)}</span>
          </div>
          <div className="p-3 bg-success-subtle rounded border border-success-subtle small">
            <div className="d-flex justify-content-between mb-1">
              <span>Gross Lump Sum:</span>
              <span className="fw-semibold">{kes(payAmount)}</span>
            </div>
            <div className="d-flex justify-content-between mb-1 text-success fw-bold">
              <span>2% Early-Clear Bonus:</span>
              <span>- {kes(bonusDiscount)}</span>
            </div>
            <hr className="my-1" />
            <div className="d-flex justify-content-between fw-bold fs-6">
              <span>Net M-Pesa Amount:</span>
              <span className="text-primary">{kes(netDue)}</span>
            </div>
          </div>
        </div>
      ),
    },
    {
      id: "mpesa",
      label: "M-Pesa STK",
      icon: "bi-phone",
      body: (
        <div className="d-flex flex-column gap-3">
          <p className="text-secondary small">
            Enter the Safaricom M-Pesa phone number that will receive the instant PIN prompt.
          </p>
          <div>
            <label className="form-label small fw-semibold">M-Pesa Number (+254)</label>
            <input
              type="text"
              className="form-control wm-num"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="0712345678"
            />
          </div>
          <div className="p-3 bg-light rounded border text-muted small">
            <i className="bi bi-info-circle me-1" aria-hidden="true" />
            A prompt for <strong>{kes(netDue)}</strong> will appear on your phone screen.
          </div>
        </div>
      ),
    },
  ];

  const onSubmit = () => {
    actions.earlyRepay.mutate(
      {
        appId,
        amountKes: payAmount,
        phoneMpesa: phone,
      },
      {
        onSuccess: (res) => {
          toast.push({
            variant: "sim",
            title: "M-Pesa STK Push Dispatched",
            body: res.note,
          });
          onClose();
        },
      }
    );
  };

  return (
    <Wizard
      open={open}
      onClose={onClose}
      title="Early Repayment &amp; Bonus Payoff"
      subtitle={`Application ${appId}`}
      steps={steps}
      submitLabel="Send M-Pesa STK Prompt"
      onSubmit={onSubmit}
      pending={actions.earlyRepay.isPending}
    />
  );
}

/* ---------------- 4 · Restructure Loan Wizard (3 steps) ---------------- */
export function RestructureWizard({
  open,
  onClose,
  appId,
  currentPrincipal,
  actions,
}: {
  open: boolean;
  onClose: () => void;
  appId: string;
  currentPrincipal: number;
  actions: StatusActions;
}) {
  const toast = useToast();
  const [newModel, setNewModel] = useState<RepaymentModelType>("fixed");
  const [newTerm, setNewTerm] = useState<number>(24);
  const [reason, setReason] = useState("");
  const [otp, setOtp] = useState("123456");

  const steps: WizardStep[] = [
    {
      id: "terms",
      label: "New Model & Tenor",
      icon: "bi-sliders",
      body: (
        <div className="d-flex flex-column gap-3">
          <p className="text-secondary small">
            Restructure your schedule to lower monthly pressure or adjust to new employer conditions.
          </p>
          <div>
            <label className="form-label small fw-semibold">Select New Model</label>
            <select
              className="form-select form-select-sm"
              value={newModel}
              onChange={(e) => setNewModel(e.target.value as RepaymentModelType)}
            >
              <option value="fixed">Fixed Duration Reducing (12 - 36 mo)</option>
              <option value="payg">Pay-As-You-Go Percentage</option>
              <option value="lump">Lump Sum Payoff</option>
            </select>
          </div>
          {newModel === "fixed" && (
            <div>
              <label className="form-label small fw-semibold">Target Tenor (Months)</label>
              <select
                className="form-select form-select-sm"
                value={newTerm}
                onChange={(e) => setNewTerm(Number(e.target.value))}
              >
                <option value={18}>18 Months</option>
                <option value={24}>24 Months</option>
                <option value={30}>30 Months</option>
                <option value={36}>36 Months (Maximum Grace Extension)</option>
              </select>
            </div>
          )}
        </div>
      ),
    },
    {
      id: "reason",
      label: "Reason for Restructure",
      icon: "bi-chat-left-text",
      validate: () => reason.trim().length >= 15,
      body: (
        <div className="d-flex flex-column gap-2">
          <label className="form-label small fw-semibold">
            Justification Statement (Required, min 15 chars)
          </label>
          <textarea
            className="form-control"
            rows={3}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g. My employer shifted our work rotation to fewer hours per month, so I request lower monthly instalments..."
          />
          <span className="text-muted small">
            Restructuring requires a valid audit trail reason for compliance under CBK regulations.
          </span>
        </div>
      ),
    },
    {
      id: "auth",
      label: "2FA Authorization",
      icon: "bi-shield-lock",
      validate: () => otp.length === 6,
      body: (
        <div className="d-flex flex-column gap-3">
          <div className="alert alert-info py-2 small mb-0">
            Authorizing schedule restructure to {newModel.toUpperCase()} for {newTerm} months.
          </div>
          <div>
            <label className="form-label small fw-semibold">Enter 2FA Code (SMS / Authenticator)</label>
            <input
              type="text"
              className="form-control text-center fw-bold fs-5 wm-num"
              value={otp}
              maxLength={6}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
            />
            <div className="text-muted small text-center mt-1">Demo code: 123456</div>
          </div>
        </div>
      ),
    },
  ];

  const onSubmit = () => {
    actions.restructure.mutate(
      {
        appId,
        reason,
        newModel,
        newTermMonths: newTerm,
        otp2fa: otp,
      },
      {
        onSuccess: (res) => {
          toast.push({
            variant: "sim",
            title: "Restructure Applied",
            body: res.note,
          });
          onClose();
        },
      }
    );
  };

  return (
    <Wizard
      open={open}
      onClose={onClose}
      title="Restructure Loan Schedule"
      subtitle={`Application ${appId}`}
      steps={steps}
      submitLabel="Authorize Restructure"
      onSubmit={onSubmit}
      pending={actions.restructure.isPending}
    />
  );
}

/* ---------------- 5 · Application Switcher Modal ---------------- */
export function ApplicationSwitcherModal({
  open,
  onClose,
  applications,
  currentAppId,
  onSelectApp,
}: {
  open: boolean;
  onClose: () => void;
  applications: { id: string; jobTitle: string; employerName: string; state: string }[];
  currentAppId: string;
  onSelectApp: (id: string) => void;
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Select Worker Application"
      subtitle="View repayment and placement status across your applications"
      wide
      footer={
        <button type="button" className="wm-btn wm-btn--ghost" onClick={onClose}>
          Close
        </button>
      }
    >
      <div className="d-flex flex-column gap-2">
        {applications.map((app) => {
          const isSelected = app.id === currentAppId;
          return (
            <div
              key={app.id}
              className={`p-3 rounded border d-flex justify-content-between align-items-center ${
                isSelected ? "bg-light border-primary" : "bg-white"
              }`}
            >
              <div>
                <div className="fw-semibold">{app.jobTitle}</div>
                <div className="text-muted small">
                  {app.id} • {app.employerName} • Status:{" "}
                  <span className="badge bg-secondary-subtle text-secondary">{app.state}</span>
                </div>
              </div>
              <div>
                {isSelected ? (
                  <span className="badge bg-primary px-3 py-2">Current View</span>
                ) : (
                  <button
                    type="button"
                    className="wm-btn wm-btn--outline wm-btn--sm"
                    onClick={() => {
                      onSelectApp(app.id);
                      onClose();
                    }}
                  >
                    View Status
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </Modal>
  );
}

/* ---------------- 6 · Audit Trail History Drawer ---------------- */
export function AuditTrailDrawer({
  open,
  onClose,
  entries,
  appId,
}: {
  open: boolean;
  onClose: () => void;
  entries: StatusAuditEntry[];
  appId: string;
}) {
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Status &amp; Ledger Audit Trail"
      subtitle={`Chronological compliance events for ${appId}`}
      width="md"
      footer={
        <button type="button" className="wm-btn wm-btn--ghost" onClick={onClose}>
          Close
        </button>
      }
    >
      <ul className="list-unstyled d-flex flex-column gap-3 mb-0">
        {entries.map((entry) => (
          <li key={entry.id} className="p-3 rounded border bg-light">
            <div className="d-flex justify-content-between align-items-start mb-1">
              <span className="fw-bold text-dark">{entry.event}</span>
              <span className="badge bg-light text-muted border small">{entry.id}</span>
            </div>
            <div className="text-secondary small mb-2">{entry.details}</div>
            <div className="d-flex justify-content-between text-muted small pt-1 border-top">
              <span>Actor: {entry.actor}</span>
              <span className="wm-num">{fmtDateTime(entry.at)}</span>
            </div>
          </li>
        ))}
      </ul>
    </Sheet>
  );
}

/* ---------------- 7 · Repayment Contract Document Preview Modal ---------------- */
export function RepaymentContractModal({
  open,
  onClose,
  loanRef,
  totalRepayable,
  contractType,
}: {
  open: boolean;
  onClose: () => void;
  loanRef: string;
  totalRepayable: number;
  contractType: string;
}) {
  const copy = useCopyToClipboard();
  const hash = "SHA256:7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d3e4f5a6b7c8d9e0f";

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Signed Repayment Contract (Vault)"
      subtitle={`Document Ref: ${loanRef}-repayment`}
      wide
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost" onClick={onClose}>
            Close
          </button>
          <button
            type="button"
            className="wm-btn wm-btn--outline"
            onClick={() => void copy(hash, "Signature Hash")}
          >
            <i className="bi bi-clipboard me-1" aria-hidden="true" /> Copy Hash
          </button>
          <Link href="/app/documents" className="wm-btn wm-btn--primary">
            Open in Document Vault (J-7)
          </Link>
        </>
      }
    >
      <div className="d-flex flex-column gap-3 small">
        <div className="p-3 bg-light rounded border">
          <div className="d-flex justify-content-between mb-2 pb-2 border-bottom">
            <span>
              <strong>Contract Product:</strong> {contractType.toUpperCase()}
            </span>
            <span className="badge bg-success-subtle text-success">Digitally Signed</span>
          </div>
          <div className="d-flex justify-content-between mb-1">
            <span className="text-muted">Total Repayable:</span>
            <span className="fw-bold">{kes(totalRepayable)}</span>
          </div>
          <div className="d-flex justify-content-between mb-1">
            <span className="text-muted">E-Sign Signature Timestamp:</span>
            <span>2026-11-20 10:14:22 EAT</span>
          </div>
          <div className="d-flex justify-content-between">
            <span className="text-muted">Cryptographic Proof:</span>
            <span className="wm-num text-truncate" style={{ maxWidth: 220 }}>
              {hash}
            </span>
          </div>
        </div>
        <p className="text-secondary mb-0">
          This covenant is binding under the Kenya Information and Communications Act (Electronic Transactions) and DPA 2019. Repayments commence exclusively following verified salary remittance.
        </p>
      </div>
    </Modal>
  );
}

/* ---------------- 8 · Quick M-Pesa Instalment Modal ---------------- */
export function MpesaInstalmentModal({
  open,
  onClose,
  instalmentAmount,
  appId,
  actions,
}: {
  open: boolean;
  onClose: () => void;
  instalmentAmount: number;
  appId: string;
  actions: StatusActions;
}) {
  const toast = useToast();
  const [phone, setPhone] = useState("0722118402");

  const handlePay = () => {
    actions.earlyRepay.mutate(
      {
        appId,
        amountKes: instalmentAmount,
        phoneMpesa: phone,
      },
      {
        onSuccess: (res) => {
          toast.push({
            variant: "sim",
            title: "M-Pesa STK Push Dispatched",
            body: res.note,
          });
          onClose();
        },
      }
    );
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Pay Monthly Instalment"
      subtitle={`Instalment: ${kes(instalmentAmount)}`}
      footer={
        <>
          <button type="button" className="wm-btn wm-btn--ghost" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="wm-btn wm-btn--primary"
            onClick={handlePay}
            disabled={actions.earlyRepay.isPending}
          >
            {actions.earlyRepay.isPending ? "Sending STK..." : "Pay with M-Pesa"}
          </button>
        </>
      }
    >
      <div className="d-flex flex-column gap-3">
        <p className="text-secondary small">
          Initiate an instant M-Pesa STK prompt to your Safaricom phone to settle this month&apos;s instalment.
        </p>
        <div>
          <label className="form-label small fw-semibold">M-Pesa Number (+254)</label>
          <input
            type="text"
            className="form-control wm-num"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
          />
        </div>
        <div className="p-3 bg-light rounded border small">
          <div className="d-flex justify-content-between mb-1">
            <span>Bill Amount:</span>
            <span className="fw-bold text-primary">{kes(instalmentAmount)}</span>
          </div>
          <div className="d-flex justify-content-between">
            <span>Paybill Number:</span>
            <span className="fw-bold">522522 (KCB WORKMO Collection)</span>
          </div>
        </div>
        <div className="text-center">
          <SimulatedChip>Phase 1 Simulation · Daraja B2C / STK Push</SimulatedChip>
        </div>
      </div>
    </Modal>
  );
}
