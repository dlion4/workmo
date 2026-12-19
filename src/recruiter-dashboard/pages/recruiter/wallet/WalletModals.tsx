// src/pages/recruiter/wallet/WalletModals.tsx — 11 deep-linkable modals & wizards for R-4 Payment Wallet
import { useEffect, useState } from "react";
import { KENYA_BANKS, WALLET_FEE_SCHEDULE } from "../../../data/mockRecruiter";
import { fmtDate, kes, maskAccount, maskPhone } from "../../../data/format";
import {
  disputePayoutSchema,
  taxExportSchema,
  walletChangeRequestSchema,
  walletZodToMap,
  type WalletErrorMap,
} from "../../../schemas/walletSchemas";
import { recruiterService } from "../../../services/recruiterService";
import { useToast } from "../../../hooks/useToast";
import type {
  ChangeRequestRecord,
  CommissionEntry,
  EarningsPoint,
  OnboardingDraft,
  PayoutEntry,
  RecruiterRoute,
  TaxStubRecord,
  WalletSummary,
} from "../../../types/workmo";
import { ConfirmDialog, ModalShell } from "../../../components/shared/Overlays";
import { OTPInput, WalletPinPad } from "../../../components/shared/SecurityInputs";
import { MoneyBadge, ProgressRing, SimulatedBadge } from "../../../components/shared/ChipsAndBadges";
import { EarningsCurve } from "../../../components/shared/Charts";

export function WalletModals({
  activeModal,
  targetPayout,
  targetStub,
  allStubs,
  curvePoints,
  draft,
  summary,
  onClose,
  onUpdateDraft,
  onAddChangeRequest,
  onPayoutUpdated,
  onPayoutSettled,
  onCreditSimulated,
  onSummaryUpdated,
  onNavigate,
}: {
  activeModal: string;
  targetPayout: PayoutEntry | null;
  targetStub: TaxStubRecord | null;
  allStubs: TaxStubRecord[];
  curvePoints: EarningsPoint[];
  draft: OnboardingDraft;
  summary: WalletSummary;
  onClose: () => void;
  onUpdateDraft: (patch: Partial<OnboardingDraft>) => void;
  onAddChangeRequest: (req: ChangeRequestRecord) => void;
  onPayoutUpdated: (payout: PayoutEntry) => void;
  onPayoutSettled: (res: { summary: WalletSummary; payout: PayoutEntry }) => void;
  onCreditSimulated: (res: { summary: WalletSummary; credit: CommissionEntry }) => void;
  onSummaryUpdated: (summary: WalletSummary) => void;
  onNavigate: (route: RecruiterRoute) => void;
}) {
  const { pushToast } = useToast();
  const [busy, setBusy] = useState(false);

  const bank = KENYA_BANKS.find((b) => b.id === draft.bankId) ?? KENYA_BANKS[0];

  /* ── 1. 3-Step Change Request Wizard ── */
  const [crStep, setCrStep] = useState<1 | 2 | 3>(1);
  const [crField, setCrField] = useState<ChangeRequestRecord["field"]>("mpesaPhone");
  const [crValue, setCrValue] = useState("");
  const [crReason, setCrReason] = useState("");
  const [crOtp, setCrOtp] = useState("");
  const [crErrors, setCrErrors] = useState<WalletErrorMap>({});
  const [crReceipt, setCrReceipt] = useState<ChangeRequestRecord | null>(null);

  /* ── 2. Tax Export & Stub Preview ── */
  const [taxPeriod, setTaxPeriod] = useState("YTD");
  const [taxFormat, setTaxFormat] = useState<"CSV" | "PDF" | "ITAX-STUB">("CSV");
  const [taxMaskPin, setTaxMaskPin] = useState(true);
  const [taxIncludeLedger, setTaxIncludeLedger] = useState(false);
  const [taxReason, setTaxReason] = useState("");
  const [taxErrors, setTaxErrors] = useState<WalletErrorMap>({});
  const [taxReceipt, setTaxReceipt] = useState<{
    ref: string;
    preview: string;
    grossKes: number;
    whtKes: number;
    netKes: number;
  } | null>(null);

  /* ── 3. Dispute Payout ── */
  const [dispCat, setDispCat] = useState<"not-received" | "wrong-amount" | "wrong-destination" | "duplicate" | "other">("not-received");
  const [dispReason, setDispReason] = useState("");
  const [dispError, setDispError] = useState("");

  /* ── 4. Simulate Commission Credit ── */
  const [simTrigger, setSimTrigger] = useState<"solid" | "recurring" | "referral">("solid");

  /* ── 5. Model Compare Calculator ── */
  const [calcSolid, setCalcSolid] = useState(6);
  const [calcAbroadPct, setCalcAbroadPct] = useState(70);
  const [calcRefs, setCalcRefs] = useState(5);

  /* ── 6. Set Wallet PIN ── */
  const [pinStage, setPinStage] = useState<"enter" | "confirm">("enter");
  const [pinFirst, setPinFirst] = useState("");
  const [pinConfirm, setPinConfirm] = useState("");
  const [pinError, setPinError] = useState("");

  /* ── 7. Reconciliation Check ── */
  const [recResult, setRecResult] = useState<{
    debitsKes: number;
    creditsKes: number;
    deltaKes: number;
    checkedAt: string;
    ref: string;
  } | null>(null);

  useEffect(() => {
    if (activeModal === "change-request") {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- zip original pattern (workmo-recruiter-dashboard-build (2).zip)
      setCrStep(1);
      setCrValue("");
      setCrReason("");
      setCrOtp("");
      setCrErrors({});
      setCrReceipt(null);
    }
    if (activeModal === "tax-export") {
      setTaxPeriod(targetStub?.periodCode ?? "YTD");
      setTaxFormat("CSV");
      setTaxMaskPin(true);
      setTaxIncludeLedger(false);
      setTaxReason("");
      setTaxErrors({});
      setTaxReceipt(null);
    }
    if (activeModal === "dispute") {
      setDispCat("not-received");
      setDispReason("");
      setDispError("");
    }
    if (activeModal === "simulate-credit") {
      setSimTrigger("solid");
    }
    if (activeModal === "set-pin") {
      setPinStage("enter");
      setPinFirst("");
      setPinConfirm("");
      setPinError("");
    }
    if (activeModal === "reconcile") {
      setRecResult(null);
    }
  }, [activeModal, targetStub]);

  const dailyPct = Math.min(100, Math.round((summary.dailyUsedKes / summary.dailyLimitKes) * 100));
  const monthlyPct = Math.min(100, Math.round((summary.monthlyUsedKes / summary.monthlyLimitKes) * 100));

  const perHeadAnnual = calcSolid * 12 * 500;
  const recurringAnnual = Math.round(calcSolid * (calcAbroadPct / 100) * 78 * 350);
  const referralAnnual = calcRefs * 2 * 50 * 12;

  return (
    <div className="page-recr-wallet">
      {/* 1. 3-Step Admin Payment-Details Change Request Wizard */}
      <ModalShell
        open={activeModal === "change-request"}
        onClose={onClose}
        size="lg"
        title="Request Admin Payment-Details Change"
        subtitle="Locked after R-1 onboarding: Reason → 6-Digit OTP → Admin Review Queue (shared with R-9 Settings)."
        headerBadge={<SimulatedBadge label={`Step ${crStep} of 3`} />}
        footer={
          crStep === 3 ? (
            <>
              <button
                type="button"
                className="wm-btn wm-btn-secondary"
                onClick={() => onNavigate("/recruiter/settings")}
              >
                Open R-9 Settings →
              </button>
              <button type="button" className="wm-btn wm-btn-primary" onClick={onClose}>
                Done
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className="wm-btn wm-btn-ghost"
                onClick={() => (crStep === 1 ? onClose() : setCrStep(1))}
                disabled={busy}
              >
                {crStep === 1 ? "Cancel" : "← Back"}
              </button>
              {crStep === 1 ? (
                <button
                  type="button"
                  className="wm-btn wm-btn-primary"
                  onClick={() => {
                    const parsed = walletChangeRequestSchema.safeParse({
                      field: crField,
                      requestedValue: crValue,
                      reason: crReason,
                    });
                    if (!parsed.success) {
                      setCrErrors(walletZodToMap(parsed.error));
                      return;
                    }
                    setCrErrors({});
                    setCrStep(2);
                  }}
                >
                  Next: Verify OTP →
                </button>
              ) : (
                <button
                  type="button"
                  className="wm-btn wm-btn-navy"
                  disabled={crOtp.length < 6 || busy}
                  onClick={async () => {
                    setBusy(true);
                    try {
                      const currentMasked =
                        crField === "mpesaPhone"
                          ? maskPhone(draft.mpesaPhone || "+254712849201")
                          : crField === "bankAccount"
                          ? `${bank.name} ${maskAccount(draft.bankAccountNumber || "128492044821")}`
                          : crField === "payoutForm"
                          ? draft.payoutForm
                          : "••••";
                      const receipt = await recruiterService.submitChangeRequest({
                        field: crField,
                        currentValueMasked: currentMasked,
                        requestedValue: crValue.trim(),
                        reason: crReason.trim(),
                        otpVerified: true,
                      });
                      setCrReceipt(receipt);
                      onAddChangeRequest(receipt);
                      setCrStep(3);
                      pushToast("success", `Change Request ${receipt.id} queued`, "Existing details stay active until Admin approves.");
                    } finally {
                      setBusy(false);
                    }
                  }}
                >
                  {busy && <span className="spinner-border spinner-border-sm" />}
                  Submit to Admin Queue
                </button>
              )}
            </>
          )
        }
      >
        <div className="d-flex gap-2 mb-4 flex-wrap">
          {["1. Field & Reason", "2. 6-Digit OTP", "3. Receipt"].map((lbl, idx) => (
            <span
              key={lbl}
              className="wm-chip"
              style={{
                background: crStep === idx + 1 ? "var(--brand-primary)" : "var(--surface-2)",
                color: crStep === idx + 1 ? "var(--text-on-primary)" : "var(--text-secondary)",
              }}
            >
              {lbl}
            </span>
          ))}
        </div>

        {crStep === 1 && (
          <div className="row g-3">
            <div className="col-12 col-md-5">
              <label className="wm-form-label" htmlFor="wcr-field">Locked Field</label>
              <select
                id="wcr-field"
                className="wm-select"
                value={crField}
                onChange={(e) => setCrField(e.target.value as ChangeRequestRecord["field"])}
              >
                <option value="mpesaPhone">M-Pesa B2C Line</option>
                <option value="bankAccount">Settlement Bank Account</option>
                <option value="payoutForm">Payout Form (Instant / Monthly)</option>
                <option value="walletPin">Wallet PIN Reset</option>
              </select>
            </div>
            <div className="col-12 col-md-7">
              <label className="wm-form-label" htmlFor="wcr-val">Proposed New Value</label>
              <input
                id="wcr-val"
                type="text"
                className={`wm-input ${crErrors.requestedValue ? "is-invalid" : ""}`}
                placeholder="e.g. +254799112233 or Equity 01234567890"
                value={crValue}
                onChange={(e) => setCrValue(e.target.value)}
              />
              {crErrors.requestedValue && <div className="wm-form-error">{crErrors.requestedValue}</div>}
            </div>
            <div className="col-12">
              <label className="wm-form-label" htmlFor="wcr-reason">Audit Reason</label>
              <textarea
                id="wcr-reason"
                rows={3}
                className={`wm-textarea ${crErrors.reason ? "is-invalid" : ""}`}
                placeholder="Explain why you need to update this locked rail (e.g. Safaricom SIM replacement, new bank account)…"
                value={crReason}
                onChange={(e) => setCrReason(e.target.value)}
              />
              {crErrors.reason && <div className="wm-form-error">{crErrors.reason}</div>}
            </div>
          </div>
        )}

        {crStep === 2 && (
          <div className="text-center py-2">
            <p className="small text-secondary mb-3">
              Confirm ownership of your active line (<strong>{maskPhone(draft.phone || "+254712849201")}</strong>). Your old details remain active until Admin co-signs.
            </p>
            <OTPInput value={crOtp} onChange={setCrOtp} />
            <div className="text-secondary small mt-3">Enter any 6 digits to simulate OTP verification.</div>
          </div>
        )}

        {crStep === 3 && crReceipt && (
          <div className="text-center py-3">
            <i className="bi bi-check-circle-fill text-success display-5 d-block mb-2" />
            <h5 className="fw-bold mb-1">Queued for Admin Approval (SIMULATED)</h5>
            <code className="d-inline-block px-3 py-1 rounded bg-light text-dark fw-bold mb-2">
              {crReceipt.id}
            </code>
            <p className="small text-secondary mx-auto mb-0" style={{ maxWidth: 420 }}>
              Old details stay active until Finance &amp; Compliance approve. Track all requests inside the Change Requests drawer or R-9 Settings.
            </p>
          </div>
        )}
      </ModalShell>

      {/* 2. Tax Stub / Statement Export & Preview Modal */}
      <ModalShell
        open={activeModal === "tax-export"}
        onClose={onClose}
        size="lg"
        title={taxReceipt ? `Tax Statement Ready (${taxReceipt.ref})` : "Export Tax Stub & Statement"}
        subtitle="Illustrative KRA withholding-tax estimate (5% agency/commission stub) — verify with a licensed accountant."
        headerBadge={<SimulatedBadge label={`${taxFormat} · SIMULATED`} />}
        footer={
          taxReceipt ? (
            <>
              <button
                type="button"
                className="wm-btn wm-btn-secondary"
                onClick={() => {
                  navigator.clipboard?.writeText(taxReceipt.preview).catch(() => {});
                  pushToast("success", "Tax statement copied", `${taxReceipt.ref} copied to clipboard.`);
                }}
              >
                <i className="bi bi-clipboard" />
                Copy Statement
              </button>
              <button type="button" className="wm-btn wm-btn-primary" onClick={onClose}>
                Done
              </button>
            </>
          ) : (
            <>
              <button type="button" className="wm-btn wm-btn-ghost" onClick={onClose} disabled={busy}>
                Cancel
              </button>
              <button
                type="button"
                className="wm-btn wm-btn-primary"
                disabled={busy}
                onClick={async () => {
                  const parsed = taxExportSchema.safeParse({
                    periodCode: taxPeriod,
                    format: taxFormat,
                    includeLedger: taxIncludeLedger,
                    maskKraPin: taxMaskPin,
                    reason: taxReason,
                  });
                  if (!parsed.success) {
                    setTaxErrors(walletZodToMap(parsed.error));
                    return;
                  }
                  setTaxErrors({});
                  setBusy(true);
                  try {
                    const match = taxPeriod === "YTD" ? "YTD" : allStubs.find((s) => s.periodCode === taxPeriod) ?? "YTD";
                    const res = await recruiterService.exportTaxStubSimulated({
                      stub: match,
                      allStubs,
                      format: taxFormat,
                      maskKraPin: taxMaskPin,
                      reason: taxReason,
                      recruiterName: draft.fullName || "Recruiter",
                      walletId: summary.walletId,
                      kraPinMasked: summary.kraPinMasked,
                    });
                    setTaxReceipt(res);
                    pushToast("success", `SIMULATED tax stub ${res.ref} generated`, `Gross ${kes(res.grossKes)} · Est. WHT ${kes(res.whtKes)}.`);
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                {busy && <span className="spinner-border spinner-border-sm" />}
                Generate {taxFormat} (SIM)
              </button>
            </>
          )
        }
      >
        {taxReceipt ? (
          <div className="d-flex flex-column gap-3">
            <div className="row g-2 small text-center">
              <div className="col-4">
                <div className="wm-card-muted p-2 rounded-3">
                  <div className="text-secondary" style={{ fontSize: "0.7rem" }}>Gross</div>
                  <MoneyBadge amount={taxReceipt.grossKes} />
                </div>
              </div>
              <div className="col-4">
                <div className="wm-card-muted p-2 rounded-3">
                  <div className="text-secondary" style={{ fontSize: "0.7rem" }}>WHT (5% Est.)</div>
                  <MoneyBadge amount={taxReceipt.whtKes} tone="accent" />
                </div>
              </div>
              <div className="col-4">
                <div className="wm-card-muted p-2 rounded-3">
                  <div className="text-secondary" style={{ fontSize: "0.7rem" }}>Net Payout</div>
                  <MoneyBadge amount={taxReceipt.netKes} tone="positive" />
                </div>
              </div>
            </div>
            <div className="wm-code-preview">{taxReceipt.preview}</div>
          </div>
        ) : (
          <div className="row g-3">
            <div className="col-12 col-sm-6">
              <label className="wm-form-label" htmlFor="tx-period">Period (EAT)</label>
              <select id="tx-period" className="wm-select" value={taxPeriod} onChange={(e) => setTaxPeriod(e.target.value)}>
                <option value="YTD">FY 2025/2026 — All 6 Months Combined</option>
                {allStubs.map((s) => (
                  <option key={s.id} value={s.periodCode}>
                    {s.periodLabel} ({kes(s.grossCommissionsKes)})
                  </option>
                ))}
              </select>
            </div>
            <div className="col-12 col-sm-6">
              <label className="wm-form-label" htmlFor="tx-fmt">Format</label>
              <select id="tx-fmt" className="wm-select" value={taxFormat} onChange={(e) => setTaxFormat(e.target.value as typeof taxFormat)}>
                <option value="CSV">CSV Statement (with preview)</option>
                <option value="ITAX-STUB">KRA iTax WHT Stub (SIM)</option>
                <option value="PDF">PDF Summary (SIM)</option>
              </select>
            </div>
            <div className="col-12 d-flex flex-column gap-2 small">
              <div className="form-check form-switch">
                <input id="tx-mask" type="checkbox" className="form-check-input" checked={taxMaskPin} onChange={(e) => setTaxMaskPin(e.target.checked)} />
                <label className="form-check-label" htmlFor="tx-mask">Mask KRA PIN ({summary.kraPinMasked})</label>
              </div>
              <div className="form-check form-switch">
                <input id="tx-led" type="checkbox" className="form-check-input" checked={taxIncludeLedger} onChange={(e) => setTaxIncludeLedger(e.target.checked)} />
                <label className="form-check-label" htmlFor="tx-led">Attach ledger reference appendix</label>
              </div>
            </div>
            <div className="col-12">
              <label className="wm-form-label" htmlFor="tx-reason">Audit Reason</label>
              <input
                id="tx-reason"
                type="text"
                className={`wm-input ${taxErrors.reason ? "is-invalid" : ""}`}
                placeholder="e.g. Monthly KRA filing / personal income records"
                value={taxReason}
                onChange={(e) => setTaxReason(e.target.value)}
              />
              {taxErrors.reason && <div className="wm-form-error">{taxErrors.reason}</div>}
            </div>
          </div>
        )}
      </ModalShell>

      {/* 3. Dispute / Flag Payout Confirm */}
      <ModalShell
        open={activeModal === "dispute"}
        onClose={onClose}
        size="sm"
        title={targetPayout ? `Dispute ${targetPayout.ref}` : "Dispute Payout"}
        subtitle="Opens a simulated ticket in R-8 Support Finance Desk."
        footer={
          <>
            <button type="button" className="wm-btn wm-btn-ghost" onClick={onClose} disabled={busy}>
              Cancel
            </button>
            <button
              type="button"
              className="wm-btn wm-btn-danger"
              disabled={busy || !targetPayout}
              onClick={async () => {
                if (!targetPayout) return;
                const parsed = disputePayoutSchema.safeParse({ category: dispCat, reason: dispReason });
                if (!parsed.success) {
                  setDispError(parsed.error.issues[0]?.message ?? "Check inputs");
                  return;
                }
                setDispError("");
                setBusy(true);
                try {
                  const res = await recruiterService.disputePayoutSimulated(targetPayout.id, dispCat, dispReason);
                  onPayoutUpdated(res.payout);
                  pushToast("warning", `Dispute logged · ${res.ticketRef}`, "Finance Desk ticket queued (SIMULATED).");
                  onClose();
                } finally {
                  setBusy(false);
                }
              }}
            >
              {busy && <span className="spinner-border spinner-border-sm" />}
              Submit Dispute
            </button>
          </>
        }
      >
        <div className="d-flex flex-column gap-3">
          {targetPayout && (
            <div className="wm-card-muted p-2 px-3 rounded-3 small d-flex justify-content-between">
              <span>{targetPayout.channel.toUpperCase()} · {targetPayout.destination}</span>
              <MoneyBadge amount={targetPayout.amountKes} />
            </div>
          )}
          <div>
            <label className="wm-form-label" htmlFor="dp-cat">Issue Category</label>
            <select id="dp-cat" className="wm-select" value={dispCat} onChange={(e) => setDispCat(e.target.value as typeof dispCat)}>
              <option value="not-received">Funds not received on M-Pesa / Bank</option>
              <option value="wrong-amount">Amount mismatch</option>
              <option value="wrong-destination">Sent to wrong destination</option>
              <option value="duplicate">Duplicate deduction</option>
              <option value="other">Other</option>
            </select>
          </div>
          <div>
            <label className="wm-form-label" htmlFor="dp-reason">Details</label>
            <textarea
              id="dp-reason"
              rows={3}
              className={`wm-textarea ${dispError ? "is-invalid" : ""}`}
              placeholder="Include M-Pesa SMS text or bank timestamp if applicable…"
              value={dispReason}
              onChange={(e) => setDispReason(e.target.value)}
            />
            {dispError && <div className="wm-form-error">{dispError}</div>}
          </div>
        </div>
      </ModalShell>

      {/* 4. Simulate Commission Credit (Test wm-flash-received) */}
      <ConfirmDialog
        open={activeModal === "simulate-credit"}
        onClose={onClose}
        title="Simulate Commission Credit"
        description="Test how the wallet updates when a recruit turns solid, earns a monthly abroad recurring credit, or refers active clients."
        confirmLabel="Post Credit (SIM)"
        confirmTone="accent"
        busy={busy}
        onConfirm={async () => {
          setBusy(true);
          try {
            const res = await recruiterService.simulateCommissionCredit(simTrigger);
            onCreditSimulated({ summary: res.summary, credit: res.credit });
            pushToast(
              "success",
              `SIMULATED credit +${kes(res.credit.amountKes)} posted`,
              `${res.credit.recruitName} (${res.credit.trigger}) · ${res.credit.ref}`
            );
            onClose();
          } finally {
            setBusy(false);
          }
        }}
      >
        <div className="d-flex flex-column gap-2">
          {([
            { id: "solid", label: "Per-Head Solid (+KES 500)", sub: "Hamza Hassan Abdullahi · Dubai" },
            { id: "recurring", label: "Monthly Recurring (+KES 350)", sub: "Brian Otieno Ochieng · Riyadh" },
            { id: "referral", label: "Referral Bonus (+KES 150)", sub: "Collins Omondi · 3 active × KES 50" },
          ] as const).map((opt) => (
            <button
              key={opt.id}
              type="button"
              className={`wm-rail-tile ${simTrigger === opt.id ? "is-selected" : ""}`}
              onClick={() => setSimTrigger(opt.id)}
            >
              <div className="fw-bold small">{opt.label}</div>
              <div className="text-secondary" style={{ fontSize: "0.72rem" }}>{opt.sub}</div>
            </button>
          ))}
        </div>
      </ConfirmDialog>

      {/* 5. Simulate Payout Settled Confirm */}
      <ConfirmDialog
        open={activeModal === "settle-payout"}
        onClose={onClose}
        title={targetPayout ? `Mark ${targetPayout.ref} Settled?` : "Mark Payout Settled?"}
        description="Simulates a Daraja B2C / Bank EFT confirmation webhook. Moves the amount from Pending Payouts to Lifetime Withdrawn and marks the row completed."
        confirmLabel="Simulate Webhook (SIM)"
        confirmTone="success"
        busy={busy}
        onConfirm={async () => {
          if (!targetPayout) return;
          setBusy(true);
          try {
            const res = await recruiterService.settlePayoutSimulated(targetPayout.id);
            onPayoutSettled(res);
            pushToast("success", `SIMULATED settlement: ${res.payout.ref}`, `${kes(res.payout.amountKes)} cleared to ${res.payout.destination}.`);
            onClose();
          } finally {
            setBusy(false);
          }
        }}
      >
        {targetPayout && (
          <div className="wm-card-muted p-2 px-3 rounded-3 small d-flex justify-content-between">
            <span>{targetPayout.destination}</span>
            <MoneyBadge amount={targetPayout.amountKes} tone="positive" />
          </div>
        )}
      </ConfirmDialog>

      {/* 6. Commission Model Compare Calculator */}
      <ModalShell
        open={activeModal === "model-compare"}
        onClose={onClose}
        size="lg"
        title="Compare Commission Models (12-Month Forecast)"
        subtitle="See how Per-Head (KES 500) stacks up against Monthly Recurring (KES 350/mo abroad)."
        headerBadge={<SimulatedBadge label="Illustrative" />}
        footer={
          <>
            <button type="button" className="wm-btn wm-btn-secondary" onClick={() => onNavigate("/recruiter/settings")}>
              Request Model Switch (R-9) →
            </button>
            <button type="button" className="wm-btn wm-btn-primary" onClick={onClose}>
              Close
            </button>
          </>
        }
      >
        <div className="row g-3 mb-3 small">
          <div className="col-12 col-md-4">
            <label className="wm-form-label d-flex justify-content-between">
              <span>Solid / month</span>
              <strong className="wm-tabular text-primary">{calcSolid}</strong>
            </label>
            <input type="range" className="form-range" min={1} max={25} value={calcSolid} onChange={(e) => setCalcSolid(Number(e.target.value))} />
          </div>
          <div className="col-12 col-md-4">
            <label className="wm-form-label d-flex justify-content-between">
              <span>Abroad share</span>
              <strong className="wm-tabular text-primary">{calcAbroadPct}%</strong>
            </label>
            <input type="range" className="form-range" min={10} max={100} step={5} value={calcAbroadPct} onChange={(e) => setCalcAbroadPct(Number(e.target.value))} />
          </div>
          <div className="col-12 col-md-4">
            <label className="wm-form-label d-flex justify-content-between">
              <span>Referred agents</span>
              <strong className="wm-tabular text-primary">{calcRefs}</strong>
            </label>
            <input type="range" className="form-range" min={0} max={20} value={calcRefs} onChange={(e) => setCalcRefs(Number(e.target.value))} />
          </div>
        </div>
        <div className="row g-3">
          <div className="col-12 col-md-6">
            <div className="wm-stream-card wm-stream-card--head">
              <div className="small fw-bold text-uppercase text-secondary">Per-Head + Referrals</div>
              <div className="wm-stream-card__amount">{kes(perHeadAnnual + referralAnnual)}</div>
              <div className="small text-secondary">Base {kes(perHeadAnnual)} · Refs {kes(referralAnnual)}</div>
            </div>
          </div>
          <div className="col-12 col-md-6">
            <div className="wm-stream-card wm-stream-card--rec">
              <div className="small fw-bold text-uppercase text-secondary">Monthly Recurring + Referrals</div>
              <div className="wm-stream-card__amount">{kes(recurringAnnual + referralAnnual)}</div>
              <div className="small text-secondary">Base {kes(recurringAnnual)} · Refs {kes(referralAnnual)}</div>
            </div>
          </div>
        </div>
      </ModalShell>

      {/* 7. Expanded Earnings Curve */}
      <ModalShell
        open={activeModal === "curve"}
        onClose={onClose}
        size="lg"
        title="Projected vs Actual Earnings — Full View"
        subtitle="Hover any month to inspect exact KES figures (EAT cycles)."
        footer={
          <button type="button" className="wm-btn wm-btn-primary" onClick={onClose}>
            Close
          </button>
        }
      >
        <EarningsCurve points={curvePoints} height={260} actualUntilIndex={5} />
        <div className="wm-legend mt-3">
          <span className="d-inline-flex align-items-center gap-2">
            <span className="wm-legend__swatch wm-legend__swatch--gold" /> Actual credited (Sep 2025 – Feb 2026)
          </span>
          <span className="d-inline-flex align-items-center gap-2">
            <span className="wm-legend__swatch wm-legend__swatch--dashed" /> Projected (incl. upcoming)
          </span>
        </div>
      </ModalShell>

      {/* 8. Wallet Limits & Fee Schedule */}
      <ModalShell
        open={activeModal === "limits"}
        onClose={onClose}
        size="md"
        title="Withdrawal Limits & Fee Schedule"
        subtitle={`Tier: Verified Field Recruiter · Wallet ${summary.walletId}`}
        footer={
          <button type="button" className="wm-btn wm-btn-primary" onClick={onClose}>
            Close
          </button>
        }
      >
        <div className="row g-3 mb-4">
          <div className="col-6 text-center">
            <ProgressRing value={dailyPct} size={74} stroke={7} color="var(--brand-primary)" trackColor="var(--surface-3)" />
            <div className="fw-bold small mt-2">Daily Limit</div>
            <div className="text-secondary wm-tabular" style={{ fontSize: "0.72rem" }}>
              {kes(summary.dailyUsedKes)} / {kes(summary.dailyLimitKes)}
            </div>
          </div>
          <div className="col-6 text-center">
            <ProgressRing value={monthlyPct} size={74} stroke={7} color="var(--brand-accent)" trackColor="var(--surface-3)" />
            <div className="fw-bold small mt-2">Monthly Limit</div>
            <div className="text-secondary wm-tabular" style={{ fontSize: "0.72rem" }}>
              {kes(summary.monthlyUsedKes)} / {kes(summary.monthlyLimitKes)}
            </div>
          </div>
        </div>
        <div className="d-flex flex-column gap-2 small">
          {WALLET_FEE_SCHEDULE.map((row) => (
            <div key={row.rail} className="wm-card-muted p-3 rounded-3 d-flex justify-content-between align-items-center flex-wrap gap-2">
              <div>
                <div className="fw-bold">{row.rail}</div>
                <div className="text-secondary" style={{ fontSize: "0.72rem" }}>
                  Min {kes(row.minKes)} · Max {kes(row.maxKes)} · {row.eta}
                </div>
              </div>
              <span className="fw-semibold wm-tabular">{row.feeLabel}</span>
            </div>
          ))}
        </div>
      </ModalShell>

      {/* 9. Payout Schedule & Cycle Info */}
      <ModalShell
        open={activeModal === "schedule"}
        onClose={onClose}
        size="md"
        title="Payout Form & Settlement Schedule"
        subtitle={`Currently elected: ${draft.payoutForm === "instant" ? "Instant-on-Solid" : "Monthly Batch Cycle"} (locked)`}
        footer={
          <button type="button" className="wm-btn wm-btn-primary" onClick={onClose}>
            Understood
          </button>
        }
      >
        <div className="d-flex flex-column gap-3 small">
          <div className="wm-card-muted p-3 rounded-3">
            <div className="fw-bold text-primary mb-1">
              <i className="bi bi-zap-fill me-1" />
              Instant-on-Solid (M-Pesa B2C)
            </div>
            <div className="text-secondary">
              Credits KES 500 immediately when a recruit is confirmed <strong>solid</strong> by the Employer Feed. Available for instant withdrawal or automatic sweep.
            </div>
          </div>
          <div className="wm-card-muted p-3 rounded-3">
            <div className="fw-bold text-success mb-1">
              <i className="bi bi-calendar-check-fill me-1" />
              Monthly Batch Cycle (EAT)
            </div>
            <div className="text-secondary">
              Recurring abroad credits (KES 350/mo) and monthly referral sweeps aggregate and settle on the <strong>last Friday of each month at 17:00 EAT</strong>.
            </div>
          </div>
          <div className="d-flex justify-content-between align-items-center p-2 px-3 rounded border">
            <span className="text-secondary">Next upcoming monthly run</span>
            <strong className="wm-tabular">{fmtDate(summary.nextCycleDate, true)}</strong>
          </div>
        </div>
      </ModalShell>

      {/* 10. Set Wallet PIN Modal */}
      <ModalShell
        open={activeModal === "set-pin"}
        onClose={onClose}
        size="sm"
        title={pinStage === "enter" ? "Set 4-Digit Wallet PIN" : "Confirm Wallet PIN"}
        subtitle="Required alongside 2FA OTP before every withdrawal."
        footer={
          <button type="button" className="wm-btn wm-btn-ghost" onClick={onClose}>
            Cancel
          </button>
        }
      >
        {pinStage === "enter" ? (
          <WalletPinPad
            value={pinFirst}
            onChange={(v) => { setPinFirst(v); setPinError(""); }}
            label="Tap 4 digits"
            onComplete={() => setPinStage("confirm")}
          />
        ) : (
          <WalletPinPad
            value={pinConfirm}
            onChange={(v) => { setPinConfirm(v); setPinError(""); }}
            label="Re-enter the same 4 digits"
            onComplete={(confirmed) => {
              if (confirmed !== pinFirst) {
                setPinError("PINs did not match. Try again.");
                setPinConfirm("");
                return;
              }
              onUpdateDraft({ walletPinSet: true, walletPinMasked: "••••" });
              pushToast("success", "Wallet PIN saved", "Simulated vault updated.");
              onClose();
            }}
          />
        )}
        {pinError && <div className="wm-form-error justify-content-center mt-3">{pinError}</div>}
      </ModalShell>

      {/* 11. Ledger Reconciliation Check Modal */}
      <ModalShell
        open={activeModal === "reconcile"}
        onClose={onClose}
        size="sm"
        title="Ledger Reconciliation"
        subtitle={`Checks debits vs credits across ${summary.walletId}.`}
        headerBadge={<SimulatedBadge label="SYNCED" />}
        footer={
          <>
            <button type="button" className="wm-btn wm-btn-ghost" onClick={onClose} disabled={busy}>
              Close
            </button>
            <button
              type="button"
              className="wm-btn wm-btn-primary"
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  const res = await recruiterService.runReconciliationSimulated();
                  setRecResult(res);
                  onSummaryUpdated(res.summary);
                  pushToast("success", `Reconciliation SYNCED (${res.ref})`, "Debits equal credits · Zero drift.");
                } finally {
                  setBusy(false);
                }
              }}
            >
              {busy && <span className="spinner-border spinner-border-sm" />}
              Run Check Now
            </button>
          </>
        }
      >
        <div className="d-flex flex-column gap-2 small">
          <div className="wm-card-muted p-3 rounded-3">
            <div className="d-flex justify-content-between mb-1">
              <span className="text-secondary">Lifetime Credited</span>
              <MoneyBadge amount={summary.lifetimeCreditedKes} tone="positive" />
            </div>
            <div className="d-flex justify-content-between mb-1">
              <span className="text-secondary">Lifetime Withdrawn</span>
              <MoneyBadge amount={summary.lifetimeWithdrawnKes} />
            </div>
            <div className="d-flex justify-content-between mb-1">
              <span className="text-secondary">Pending Holds</span>
              <MoneyBadge amount={summary.pendingPayoutsKes} tone="accent" />
            </div>
            <hr className="my-1 opacity-25" />
            <div className="d-flex justify-content-between fw-bold">
              <span>Available Balance</span>
              <MoneyBadge amount={summary.availableBalanceKes} tone="projected" />
            </div>
          </div>
          {recResult && (
            <div className="p-2 px-3 rounded-3 border border-success small text-success fw-semibold">
              <i className="bi bi-check-circle-fill me-1" />
              {recResult.ref}: DR {kes(recResult.debitsKes)} = CR {kes(recResult.creditsKes)} (Δ KES 0)
            </div>
          )}
          <div className="text-secondary wm-tabular" style={{ fontSize: "0.72rem" }}>
            Last checked: {fmtDate(summary.lastReconciledAt, true)}
          </div>
        </div>
      </ModalShell>
    </div>
  );
}
