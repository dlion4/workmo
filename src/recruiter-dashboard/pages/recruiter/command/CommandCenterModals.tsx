// src/pages/recruiter/command/CommandCenterModals.tsx — R-2 wizards & quick-action modals (8 modals)
import { useEffect, useMemo, useState } from "react";
import { KENYA_COUNTIES, REGION_OPTIONS } from "../../../data/mockRecruiter";
import { fmtDate, kes, maskPhone } from "../../../data/format";
import { useToast } from "../../../hooks/useToast";
import {
  addRecruitConfirmSchema,
  addRecruitIdentitySchema,
  addRecruitTargetSchema,
  nudgeSchema,
  referSomeoneSchema,
  withdrawSchema,
  zodErrorsToMap,
  type StepErrorMap,
} from "../../../schemas/commandCenterSchemas";
import type {
  BonusTier,
  PayoutEntry,
  RecruitLead,
  RecruiterTarget,
} from "../../../types/workmo";
import { ConfirmDialog, ModalShell } from "../../../components/shared/Overlays";
import { OTPInput, PhoneInput, WalletPinPad } from "../../../components/shared/SecurityInputs";
import { MoneyBadge, SimulatedBadge } from "../../../components/shared/ChipsAndBadges";
import { CommissionBreakdown } from "../../../components/shared/DataTable";
import { EarningsCurve } from "../../../components/shared/Charts";

interface Props {
  activeModal: string;
  urlParams: Record<string, string>;
  onClose: () => void;
  leads: RecruitLead[];
  payouts: PayoutEntry[];
  tiers: BonusTier[];
  target: RecruiterTarget;
  curve: import("../../../types/workmo").EarningsPoint[];
  availableKes: number;
  onAddLead: (lead: RecruitLead) => void;
  onRefer: (payload: { name: string; phone: string; county: string; channel: string }) => void;
  onNudgeConfirm: (leadId: string, leadName: string, channel: "whatsapp" | "sms" | "call", reason: string) => void;
  onWithdraw: (amountKes: number) => void;
  onExport: (reason: string) => void;
  onNavigate: (route: "/recruiter/recruits" | "/recruiter/wallet" | "/recruiter/referrals" | "/recruiter/support") => void;
}

export function CommandCenterModals(props: Props) {
  const { pushToast } = useToast();
  const {
    activeModal,
    urlParams,
    onClose,
    leads,
    payouts,
    tiers,
    target,
    curve,
    availableKes,
    onAddLead,
    onRefer,
    onNudgeConfirm,
    onWithdraw,
    onExport,
    onNavigate,
  } = props;

  /* ── Add-recruit wizard (3 steps) ── */
  const [wizardStep, setWizardStep] = useState<1 | 2 | 3>(1);
  const [wizardErrors, setWizardErrors] = useState<StepErrorMap>({});
  const [form, setForm] = useState({
    name: "",
    phone: "",
    county: "",
    targetRegion: "",
    targetRole: "",
    notes: "",
    consentGiven: false,
    followUpChannel: "whatsapp" as "whatsapp" | "sms" | "call",
  });
  const [wizardBusy, setWizardBusy] = useState(false);

  useEffect(() => {
    if (activeModal === "add-recruit") {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- zip original pattern (workmo-recruiter-dashboard-build (2).zip)
      setWizardStep(1);
      setWizardErrors({});
      setForm({
        name: "",
        phone: "",
        county: "",
        targetRegion: "",
        targetRole: "",
        notes: "",
        consentGiven: false,
        followUpChannel: "whatsapp",
      });
    }
  }, [activeModal]);

  const patchForm = (patch: Partial<typeof form>) => {
    setForm((prev) => ({ ...prev, ...patch }));
    setWizardErrors({});
  };

  const advanceWizard = () => {
    if (wizardStep === 1) {
      const parsed = addRecruitIdentitySchema.safeParse(form);
      if (!parsed.success) {
        setWizardErrors(zodErrorsToMap(parsed.error));
        return;
      }
      setWizardErrors({});
      setWizardStep(2);
      return;
    }
    if (wizardStep === 2) {
      const parsed = addRecruitTargetSchema.safeParse(form);
      if (!parsed.success) {
        setWizardErrors(zodErrorsToMap(parsed.error));
        return;
      }
      setWizardErrors({});
      setWizardStep(3);
      return;
    }
    const parsed = addRecruitConfirmSchema.safeParse(form);
    if (!parsed.success) {
      setWizardErrors(zodErrorsToMap(parsed.error));
      return;
    }
    setWizardBusy(true);
    window.setTimeout(() => {
      setWizardBusy(false);
      const newLead: RecruitLead = {
        id: `WM-LEAD-${String(100 + leads.length + 1).padStart(4, "0")}`,
        recruiterId: "WM-RCT-0412",
        name: form.name.trim(),
        phone: form.phone,
        county: form.county,
        targetRegion: form.targetRegion as RecruitLead["targetRegion"],
        targetRole: form.targetRole.trim(),
        status: "new",
        recruitedAt: new Date().toISOString(),
        lastFollowUpAt: new Date().toISOString(),
        commissioned: false,
        commissionKes: 0,
        projectedKes: 500,
        notes: form.notes.trim() || "Added from R-2 Command Center quick action (SIMULATED).",
        statusTrail: [{ status: "new", at: new Date().toISOString(), actor: "Recruiter Portal (R-2)" }],
      };
      onAddLead(newLead);
      pushToast(
        "success",
        `${form.name.trim()} added to your pipeline`,
        `${newLead.id} is now 'new'. ${kes(500)} projects once the lead turns solid.`
      );
      onClose();
    }, 600);
  };

  /* ── Refer-someone wizard (2 steps) ── */
  const [referStep, setReferStep] = useState<1 | 2>(1);
  const [referErrors, setReferErrors] = useState<StepErrorMap>({});
  const [referForm, setReferForm] = useState({ name: "", phone: "", county: "", channel: "whatsapp" as "whatsapp" | "sms" | "share-link" });

  useEffect(() => {
    if (activeModal === "refer") {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- zip original pattern (workmo-recruiter-dashboard-build (2).zip)
      setReferStep(1);
      setReferErrors({});
      setReferForm({ name: "", phone: "", county: "", channel: "whatsapp" });
    }
  }, [activeModal]);

  /* ── Nudge confirm ── */
  const [nudgeChannel, setNudgeChannel] = useState<"whatsapp" | "sms" | "call">("whatsapp");
  const nudgeLeadId = urlParams.lead ?? "";
  const nudgeLead = leads.find((l) => l.id === nudgeLeadId) ?? null;

  useEffect(() => {
    if (activeModal === "nudge") {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- zip original pattern (workmo-recruiter-dashboard-build (2).zip)
      setNudgeChannel("whatsapp");
    }
  }, [activeModal, nudgeLeadId]);

  /* ── Withdraw (PIN + 2FA) ── */
  const [wdStage, setWdStage] = useState<"amount" | "pin" | "otp">("amount");
  const [wdAmount, setWdAmount] = useState("1500");
  const [wdPin, setWdPin] = useState("");
  const [wdOtp, setWdOtp] = useState("");
  const [wdError, setWdError] = useState("");
  const [wdBusy, setWdBusy] = useState(false);

  useEffect(() => {
    if (activeModal === "withdraw") {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- zip original pattern (workmo-recruiter-dashboard-build (2).zip)
      setWdStage("amount");
      setWdAmount("1500");
      setWdPin("");
      setWdOtp("");
      setWdError("");
    }
  }, [activeModal]);

  const activeTier = useMemo(
    () => tiers.find((t) => t.id === (urlParams.tier ?? "")) ?? null,
    [tiers, urlParams.tier]
  );
  const activePayout = useMemo(
    () => payouts.find((p) => p.id === (urlParams.payout ?? "")) ?? null,
    [payouts, urlParams.payout]
  );

  const withdrawStageLabels = [
    { id: "amount", label: "1. Amount" },
    { id: "pin", label: "2. Wallet PIN" },
    { id: "otp", label: "3. 2FA OTP" },
  ];

  return (
    <>
      {/* ── Modal 1: Add-recruit wizard (3 steps) ── */}
      <ModalShell
        open={activeModal === "add-recruit"}
        onClose={onClose}
        size="lg"
        title="Add a Recruit"
        subtitle="Register a Kenyan lead. Status starts at 'new' and advances via Admin / Employer Feed."
        headerBadge={<SimulatedBadge label={`Step ${wizardStep} of 3`} />}
        footer={
          <>
            <button
              type="button"
              className="wm-btn wm-btn-ghost"
              onClick={() => (wizardStep === 1 ? onClose() : setWizardStep((s) => (s - 1) as 1 | 2 | 3))}
            >
              {wizardStep === 1 ? "Cancel" : "← Back"}
            </button>
            <button type="button" className="wm-btn wm-btn-primary" onClick={advanceWizard} disabled={wizardBusy}>
              {wizardBusy && <span className="spinner-border spinner-border-sm" />}
              {wizardStep === 3 ? "Add to pipeline" : "Next →"}
            </button>
          </>
        }
      >
        <div className="d-flex gap-2 mb-4 flex-wrap">
          {["1. Identity", "2. Role & Region", "3. Consent"].map((lbl, idx) => (
            <span
              key={lbl}
              className="wm-chip"
              style={{
                background: wizardStep === idx + 1 ? "var(--brand-primary)" : "var(--surface-2)",
                color: wizardStep === idx + 1 ? "#FFFFFF" : "var(--text-secondary)",
              }}
            >
              {lbl}
            </span>
          ))}
        </div>

        {wizardStep === 1 && (
          <div className="row g-3">
            <div className="col-12 col-md-6">
              <label className="wm-form-label" htmlFor="nr-name">Full name <span className="text-danger">*</span></label>
              <input
                id="nr-name"
                type="text"
                className={`wm-input ${wizardErrors.name ? "is-invalid" : ""}`}
                placeholder="e.g. Salma Juma Bakari"
                value={form.name}
                onChange={(e) => patchForm({ name: e.target.value })}
              />
              {wizardErrors.name && <div className="wm-form-error"><i className="bi bi-exclamation-circle" />{wizardErrors.name}</div>}
            </div>
            <div className="col-12 col-md-6">
              <PhoneInput
                id="nr-phone"
                label="Phone (+254)"
                required
                value={form.phone}
                onChange={(val) => patchForm({ phone: val })}
                error={wizardErrors.phone}
                hint="Normalised to E.164 before storage."
              />
            </div>
            <div className="col-12">
              <label className="wm-form-label" htmlFor="nr-county">County <span className="text-danger">*</span></label>
              <select
                id="nr-county"
                className={`wm-select ${wizardErrors.county ? "is-invalid" : ""}`}
                value={form.county}
                onChange={(e) => patchForm({ county: e.target.value })}
              >
                <option value="">Select county…</option>
                {KENYA_COUNTIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              {wizardErrors.county && <div className="wm-form-error"><i className="bi bi-exclamation-circle" />{wizardErrors.county}</div>}
            </div>
          </div>
        )}

        {wizardStep === 2 && (
          <div className="row g-3">
            <div className="col-12">
              <label className="wm-form-label">Target placement region <span className="text-danger">*</span></label>
              <div className="row g-2">
                {REGION_OPTIONS.map((r) => (
                  <div key={r.id} className="col-6 col-md-3">
                    <button
                      type="button"
                      className={`w-100 text-start p-2 rounded-3 border small ${form.targetRegion === r.id ? "border-primary" : ""}`}
                      style={{
                        borderColor: form.targetRegion === r.id ? "var(--brand-primary)" : "var(--border-subtle)",
                        background: form.targetRegion === r.id ? "var(--brand-primary-soft)" : "var(--surface-1)",
                        cursor: "pointer",
                      }}
                      onClick={() => patchForm({ targetRegion: r.id })}
                    >
                      {r.label}
                    </button>
                  </div>
                ))}
              </div>
              {wizardErrors.targetRegion && <div className="wm-form-error"><i className="bi bi-exclamation-circle" />{wizardErrors.targetRegion}</div>}
            </div>
            <div className="col-12">
              <label className="wm-form-label" htmlFor="nr-role">Target role <span className="text-danger">*</span></label>
              <input
                id="nr-role"
                type="text"
                className={`wm-input ${wizardErrors.targetRole ? "is-invalid" : ""}`}
                placeholder="e.g. Hospitality Steward (Dubai)"
                value={form.targetRole}
                onChange={(e) => patchForm({ targetRole: e.target.value })}
              />
              {wizardErrors.targetRole && <div className="wm-form-error"><i className="bi bi-exclamation-circle" />{wizardErrors.targetRole}</div>}
            </div>
            <div className="col-12">
              <label className="wm-form-label" htmlFor="nr-notes">Recruiter notes (optional)</label>
              <textarea
                id="nr-notes"
                rows={2}
                className="wm-textarea"
                placeholder="Context from the field, e.g. referred by a church youth group in Kitui…"
                value={form.notes}
                onChange={(e) => patchForm({ notes: e.target.value })}
              />
              <div className="wm-form-hint wm-tabular">{form.notes.length}/280 characters</div>
            </div>
          </div>
        )}

        {wizardStep === 3 && (
          <div className="d-flex flex-column gap-3">
            <div className="wm-card-muted p-3 rounded-3 small">
              <div className="fw-bold mb-1">Review before adding</div>
              <div>{form.name || "—"} · {form.county || "—"} · {form.phone || "—"}</div>
              <div className="text-secondary mt-1">
                Target: {REGION_OPTIONS.find((r) => r.id === form.targetRegion)?.label ?? "—"} · {form.targetRole || "—"}
              </div>
              <div className="text-secondary mt-1">
                Status will start as <strong>new</strong>. Projected commission {kes(500)} vests when the lead turns <strong>solid</strong>.
              </div>
            </div>
            <div className={`p-3 rounded-3 border ${wizardErrors.consentGiven ? "border-danger" : "border-subtle"}`}>
              <div className="form-check">
                <input
                  id="nr-consent"
                  type="checkbox"
                  className="form-check-input"
                  checked={form.consentGiven}
                  onChange={(e) => patchForm({ consentGiven: e.target.checked })}
                />
                <label className="form-check-label small fw-medium" htmlFor="nr-consent">
                  The recruit gave verbal/written consent to register these details (Kenya DPA 2019).
                </label>
              </div>
              {wizardErrors.consentGiven && (
                <div className="wm-form-error ms-4 mt-1"><i className="bi bi-exclamation-circle" />{wizardErrors.consentGiven}</div>
              )}
            </div>
            <div>
              <label className="wm-form-label">Schedule first follow-up via</label>
              <div className="btn-group btn-group-sm" role="group">
                {(["whatsapp", "sms", "call"] as const).map((ch) => (
                  <button
                    key={ch}
                    type="button"
                    className={`btn ${form.followUpChannel === ch ? "btn-primary" : "btn-outline-secondary"}`}
                    onClick={() => patchForm({ followUpChannel: ch })}
                  >
                    {ch === "call" ? "Phone call" : ch === "sms" ? "SMS" : "WhatsApp"}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </ModalShell>

      {/* ── Modal 2: Refer-someone wizard (2 steps) ── */}
      <ModalShell
        open={activeModal === "refer"}
        onClose={onClose}
        size="md"
        title="Refer a Recruiter"
        subtitle="Earn KES 50 for every active client your referred recruiter brings."
        headerBadge={<SimulatedBadge label={`Step ${referStep} of 2`} />}
        footer={
          <>
            <button
              type="button"
              className="wm-btn wm-btn-ghost"
              onClick={() => (referStep === 1 ? onClose() : setReferStep(1))}
            >
              {referStep === 1 ? "Cancel" : "← Back"}
            </button>
            <button
              type="button"
              className="wm-btn wm-btn-accent"
              onClick={() => {
                if (referStep === 1) {
                  const parsed = referSomeoneSchema.safeParse(referForm);
                  if (!parsed.success) {
                    setReferErrors(zodErrorsToMap(parsed.error));
                    return;
                  }
                  setReferErrors({});
                  setReferStep(2);
                  return;
                }
                onRefer(referForm);
                pushToast(
                  "info",
                  "SIMULATED referral invite queued",
                  `Invite for ${referForm.name} sent via ${referForm.channel} with your WM-REF code.`
                );
                onClose();
              }}
            >
              {referStep === 1 ? "Next →" : "Send invite (SIM)"}
            </button>
          </>
        }
      >
        {referStep === 1 ? (
          <div className="row g-3">
            <div className="col-12 col-md-6">
              <label className="wm-form-label" htmlFor="rf-name">Name <span className="text-danger">*</span></label>
              <input
                id="rf-name"
                type="text"
                className={`wm-input ${referErrors.name ? "is-invalid" : ""}`}
                placeholder="e.g. Grace Wanjiru Njoroge"
                value={referForm.name}
                onChange={(e) => setReferForm((p) => ({ ...p, name: e.target.value }))}
              />
              {referErrors.name && <div className="wm-form-error"><i className="bi bi-exclamation-circle" />{referErrors.name}</div>}
            </div>
            <div className="col-12 col-md-6">
              <PhoneInput
                id="rf-phone"
                label="Phone (+254)"
                required
                value={referForm.phone}
                onChange={(val) => setReferForm((p) => ({ ...p, phone: val }))}
                error={referErrors.phone}
              />
            </div>
            <div className="col-12 col-md-6">
              <label className="wm-form-label" htmlFor="rf-county">County <span className="text-danger">*</span></label>
              <select
                id="rf-county"
                className={`wm-select ${referErrors.county ? "is-invalid" : ""}`}
                value={referForm.county}
                onChange={(e) => setReferForm((p) => ({ ...p, county: e.target.value }))}
              >
                <option value="">Select county…</option>
                {KENYA_COUNTIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              {referErrors.county && <div className="wm-form-error"><i className="bi bi-exclamation-circle" />{referErrors.county}</div>}
            </div>
            <div className="col-12 col-md-6">
              <label className="wm-form-label" htmlFor="rf-channel">Share via</label>
              <select
                id="rf-channel"
                className="wm-select"
                value={referForm.channel}
                onChange={(e) => setReferForm((p) => ({ ...p, channel: e.target.value as typeof referForm.channel }))}
              >
                <option value="whatsapp">WhatsApp</option>
                <option value="sms">SMS</option>
                <option value="share-link">Copy share link</option>
              </select>
            </div>
          </div>
        ) : (
          <div className="d-flex flex-column gap-3">
            <div className="wm-card-muted p-3 rounded-3 small">
              <div className="fw-bold mb-1">Invite preview</div>
              <div className="text-secondary">
                “Karibu WORKMO! Join as a ground recruiter under my code <strong>WM-REF-NKW-4821</strong>. You earn KES 500 per solid placement, and I earn KES 50 per active client you bring. Zero upfront bribes — everything is transparent in the dashboard.”
              </div>
            </div>
            <div className="text-secondary small">
              Channel: <strong>{referForm.channel}</strong> · recipient {maskPhone(referForm.phone)} · county {referForm.county}
            </div>
          </div>
        )}
      </ModalShell>

      {/* ── Modal 3: Nudge confirm (reason required) ── */}
      <ConfirmDialog
        open={activeModal === "nudge"}
        onClose={onClose}
        title={nudgeLead ? `Follow up ${nudgeLead.name}` : "Follow up recruit"}
        description="Send a designed, simulated outreach message. No real SMS/WhatsApp is dispatched in Phase 1."
        confirmLabel="Queue follow-up (SIM)"
        confirmTone="success"
        requireReason
        reasonLabel="Follow-up reason (logged to R-6 Logs)"
        reasonPlaceholder="e.g. Remind him to upload the NITA certificate before the visa batch closes…"
        onConfirm={(reason) => {
          if (!nudgeLead) return;
          const parsed = nudgeSchema.safeParse({ reason, channel: nudgeChannel });
          if (!parsed.success) {
            pushToast("warning", "Check the follow-up form", parsed.error.issues[0]?.message ?? "Invalid input");
            return;
          }
          onNudgeConfirm(nudgeLead.id, nudgeLead.name, nudgeChannel, reason);
          onClose();
        }}
      >
        <div className="mb-3">
          <label className="wm-form-label">Channel</label>
          <div className="btn-group btn-group-sm w-100" role="group">
            {(["whatsapp", "sms", "call"] as const).map((ch) => (
              <button
                key={ch}
                type="button"
                className={`btn ${nudgeChannel === ch ? "btn-primary" : "btn-outline-secondary"}`}
                onClick={() => setNudgeChannel(ch)}
              >
                {ch === "call" ? "Phone call" : ch === "sms" ? "SMS" : "WhatsApp"}
              </button>
            ))}
          </div>
        </div>
        {nudgeLead && (
          <div className="wm-card-muted p-3 rounded-3 small">
            <div className="d-flex justify-content-between align-items-center flex-wrap gap-2">
              <span className="fw-semibold">{nudgeLead.id} · {nudgeLead.county}</span>
              <LeadStatusChipInline status={nudgeLead.status} />
            </div>
            <div className="text-secondary mt-1">{nudgeLead.notes}</div>
          </div>
        )}
      </ConfirmDialog>

      {/* ── Modal 4: Withdraw quick action (amount → PIN → OTP) ── */}
      <ModalShell
        open={activeModal === "withdraw"}
        onClose={onClose}
        size="md"
        title="Withdraw to M-Pesa (Quick Action)"
        subtitle="Uses your locked settlement line. PIN + 2FA OTP required."
        headerBadge={<SimulatedBadge label="M-Pesa B2C · SIM" />}
        footer={
          <>
            <button type="button" className="wm-btn wm-btn-ghost" onClick={() => (wdStage === "amount" ? onClose() : setWdStage(wdStage === "otp" ? "pin" : "amount"))}>
              {wdStage === "amount" ? "Cancel" : "← Back"}
            </button>
            <button
              type="button"
              className="wm-btn wm-btn-primary"
              disabled={wdBusy}
              onClick={() => {
                if (wdStage === "amount") {
                  const amt = Number(wdAmount);
                  if (!Number.isFinite(amt) || amt < 500) {
                    setWdError("Minimum withdrawal is KES 500.");
                    return;
                  }
                  if (amt > availableKes) {
                    setWdError(`Available balance is ${kes(availableKes)}.`);
                    return;
                  }
                  setWdError("");
                  setWdStage("pin");
                  return;
                }
                if (wdStage === "pin") {
                  if (!/^\d{4}$/.test(wdPin)) {
                    setWdError("Enter your 4-digit wallet PIN.");
                    return;
                  }
                  setWdError("");
                  setWdStage("otp");
                  return;
                }
                const parsed = withdrawSchema.safeParse({
                  pin: wdPin,
                  otp: wdOtp,
                  amountKes: Number(wdAmount),
                });
                if (!parsed.success) {
                  setWdError(parsed.error.issues[0]?.message ?? "Check the details");
                  return;
                }
                setWdBusy(true);
                window.setTimeout(() => {
                  setWdBusy(false);
                  onWithdraw(Number(wdAmount));
                  pushToast(
                    "info",
                    "SIMULATED withdrawal queued",
                    `${kes(Number(wdAmount))} to your locked M-Pesa line. Phase 2 wires Daraja B2C.`
                  );
                  onClose();
                }, 650);
              }}
            >
              {wdBusy && <span className="spinner-border spinner-border-sm" />}
              {wdStage === "amount" ? "Continue" : wdStage === "pin" ? "Confirm PIN" : "Authorise"}
            </button>
          </>
        }
      >
        <div className="d-flex gap-2 mb-4 flex-wrap">
          {withdrawStageLabels.map((s) => (
            <span
              key={s.id}
              className="wm-chip"
              style={{
                background: wdStage === s.id ? "var(--brand-navy)" : "var(--surface-2)",
                color: wdStage === s.id ? "#FFFFFF" : "var(--text-secondary)",
              }}
            >
              {s.label}
            </span>
          ))}
        </div>

        {wdStage === "amount" && (
          <div>
            <label className="wm-form-label" htmlFor="wd-amt">Amount (KES)</label>
            <input
              id="wd-amt"
              type="number"
              min={500}
              step={100}
              className={`wm-input wm-tabular ${wdError ? "is-invalid" : ""}`}
              value={wdAmount}
              onChange={(e) => setWdAmount(e.target.value)}
            />
            <div className="wm-form-hint wm-tabular">
              Available: {kes(availableKes)} · min KES 500 · settles to your locked M-Pesa line.
            </div>
            {wdError && <div className="wm-form-error"><i className="bi bi-exclamation-circle" />{wdError}</div>}
            <div className="mt-3">
              <CommissionBreakdown selectedModel="per-head" solidCount={3} abroadActiveCount={3} referralActiveClients={13} />
            </div>
          </div>
        )}

        {wdStage === "pin" && (
          <WalletPinPad
            value={wdPin}
            onChange={(val) => {
              setWdPin(val);
              setWdError("");
            }}
            label="Enter your 4-digit wallet PIN"
            onComplete={() => {
              setWdError("");
              setWdStage("otp");
            }}
          />
        )}

        {wdStage === "otp" && (
          <div>
            <p className="small text-secondary text-center mb-3">
              2FA OTP simulated to your registered line. Enter any 6 digits.
            </p>
            <OTPInput value={wdOtp} onChange={(v) => { setWdOtp(v); setWdError(""); }} />
          </div>
        )}

        {wdError && wdStage !== "amount" && (
          <div className="wm-form-error justify-content-center mt-3">
            <i className="bi bi-exclamation-circle" /> {wdError}
          </div>
        )}
      </ModalShell>

      {/* ── Modal 5: Payout detail (small) ── */}
      <ModalShell
        open={activeModal === "payout"}
        onClose={onClose}
        size="sm"
        title="Payout receipt"
        subtitle={activePayout ? `${activePayout.ref} · ${fmtDate(activePayout.date, true)}` : "Payout record"}
        headerBadge={<SimulatedBadge label="Receipt" />}
        footer={
          <>
            <button type="button" className="wm-btn wm-btn-secondary" onClick={() => onNavigate("/recruiter/wallet")}>
              <i className="bi bi-wallet2" /> Open R-4 Wallet
            </button>
            <button type="button" className="wm-btn wm-btn-ghost" onClick={onClose}>
              Close
            </button>
          </>
        }
      >
        {activePayout ? (
          <div className="d-flex flex-column gap-2 small">
            <div className="d-flex justify-content-between"><span className="text-secondary">Amount</span><MoneyBadge amount={activePayout.amountKes} tone="positive" /></div>
            <div className="d-flex justify-content-between"><span className="text-secondary">Channel</span><span className="fw-semibold text-uppercase">{activePayout.channel}</span></div>
            <div className="d-flex justify-content-between"><span className="text-secondary">Destination</span><span className="wm-tabular">{activePayout.destination}</span></div>
            <div className="d-flex justify-content-between"><span className="text-secondary">Status</span><span className="fw-semibold text-success">{activePayout.status}</span></div>
            <div className="d-flex justify-content-between"><span className="text-secondary">Ledger ref</span><code>{activePayout.ref}-LED</code></div>
            <button
              type="button"
              className="wm-btn wm-btn-ghost wm-btn-sm mt-2"
              onClick={() => {
                navigator.clipboard?.writeText(`${activePayout.ref} ${kes(activePayout.amountKes)}`).catch(() => {});
                pushToast("success", "Receipt details copied", `${activePayout.ref} · ${kes(activePayout.amountKes)}`);
              }}
            >
              <i className="bi bi-clipboard" /> Copy receipt
            </button>
          </div>
        ) : (
          <div className="text-secondary small">No payout selected.</div>
        )}
      </ModalShell>

      {/* ── Modal 6: Bonus tier detail (small) ── */}
      <ModalShell
        open={activeModal === "tier"}
        onClose={onClose}
        size="sm"
        title={activeTier ? activeTier.label : "Bonus tier"}
        subtitle="Quarterly team bonus ladder"
        footer={
          <button type="button" className="wm-btn wm-btn-secondary" onClick={onClose}>
            Close
          </button>
        }
      >
        {activeTier ? (
          <div className="d-flex flex-column gap-2 small">
            <div className="d-flex justify-content-between"><span className="text-secondary">Requirement</span><span className="fw-semibold">{activeTier.recruits} solid recruits</span></div>
            <div className="d-flex justify-content-between"><span className="text-secondary">Bonus</span><MoneyBadge amount={activeTier.bonusKes} tone="accent" /></div>
            <div className="d-flex justify-content-between"><span className="text-secondary">Your progress</span><span className="wm-tabular fw-semibold">{target.achievedRecruits} / {activeTier.recruits}</span></div>
            <div className="progress" style={{ height: 8, background: "var(--surface-3)" }}>
              <div
                className="progress-bar"
                style={{ width: `${Math.min(100, Math.round((target.achievedRecruits / activeTier.recruits) * 100))}%`, background: "var(--brand-accent)" }}
              />
            </div>
            <div className="text-secondary mt-2">
              Bonuses settle with the quarterly reconciliation once the employer feed confirms each placement. Solid recruits are verified against the job acquisition record.
            </div>
          </div>
        ) : (
          <div className="text-secondary small">No tier selected.</div>
        )}
      </ModalShell>

      {/* ── Modal 7: Export earnings statement (reason required) ── */}
      <ConfirmDialog
        open={activeModal === "export"}
        onClose={onClose}
        title="Export Earnings Statement"
        description="Generate a KES-denominated statement for the current cycle. SIMULATED — no real file is produced in Phase 1."
        confirmLabel="Generate statement (SIM)"
        confirmTone="primary"
        requireReason
        reasonLabel="Reason for export (audited)"
        reasonPlaceholder="e.g. Monthly reconciliation pack for the Nairobi ground team…"
        onConfirm={(reason) => {
          onExport(reason);
          onClose();
        }}
      >
        <div className="wm-card-muted p-3 rounded-3 small">
          <div className="d-flex justify-content-between mb-1"><span className="text-secondary">Cycle</span><span className="fw-semibold">{target.monthLabel}</span></div>
          <div className="d-flex justify-content-between mb-1"><span className="text-secondary">Actual</span><MoneyBadge amount={target.actualKes} tone="positive" /></div>
          <div className="d-flex justify-content-between mb-1"><span className="text-secondary">Projected</span><MoneyBadge amount={target.projectedKes} tone="projected" /></div>
          <div className="d-flex justify-content-between"><span className="text-secondary">Next payout</span><span className="wm-tabular">{fmtDate(target.nextPayoutDate)}</span></div>
        </div>
      </ConfirmDialog>

      {/* ── Modal 8: Rank ladder info (small) ── */}
      <ModalShell
        open={activeModal === "rank"}
        onClose={onClose}
        size="sm"
        title="Recruiter Rank Ladder"
        subtitle="Ranks drive lead allocation and quarterly bonus eligibility."
        footer={
          <button type="button" className="wm-btn wm-btn-primary" onClick={onClose}>
            Got it
          </button>
        }
      >
        <div className="d-flex flex-column gap-2 small">
          {[
            { rank: "Bronze", need: "0 solid", perk: "Base lead allocation" },
            { rank: "Silver", need: "15 solid", perk: "+15% lead allocation" },
            { rank: "Gold", need: "30 solid", perk: "KES 2,500 quarterly bonus" },
            { rank: "Platinum", need: "50 solid", perk: "KES 5,000 bonus + priority desk" },
            { rank: "Diamond", need: "100 solid", perk: "KES 12,000 bonus + regional team lead" },
          ].map((r) => (
            <div
              key={r.rank}
              className={`wm-tier ${target.rank === r.rank ? "is-current" : ""}`}
            >
              <span className="fw-semibold">{r.rank} <span className="text-secondary">({r.need})</span></span>
              <span className="text-secondary text-end">{r.perk}</span>
            </div>
          ))}
          <div className="text-secondary mt-2">
            You are currently <strong>{target.rank}</strong> ({target.rankProgressPct}% toward the next tier).
          </div>
        </div>
      </ModalShell>

      {/* ── Modal 9: Curve deep-dive (extra overlay for density) ── */}
      <ModalShell
        open={activeModal === "curve"}
        onClose={onClose}
        size="lg"
        title="Projected vs Actual Earnings Curve"
        subtitle="Monthly cadence, EAT. Projected = pending + active recruits; actual = credited commissions."
        headerBadge={<SimulatedBadge label="Projection" />}
        footer={
          <button type="button" className="wm-btn wm-btn-secondary" onClick={onClose}>
            Close
          </button>
        }
      >
        <EarningsCurve points={curve} height={240} />
        <div className="wm-legend mt-3">
          <span className="d-inline-flex align-items-center gap-2">
            <span className="wm-legend__swatch" style={{ background: "var(--brand-accent)" }} /> Actual credited
          </span>
          <span className="d-inline-flex align-items-center gap-2">
            <span className="wm-legend__swatch wm-legend__swatch--dashed" /> Projected
          </span>
        </div>
      </ModalShell>
    </>
  );
}

function LeadStatusChipInline({ status }: { status: RecruitLead["status"] }) {
  const map: Record<RecruitLead["status"], { label: string; color: string }> = {
    new: { label: "New", color: "var(--lead-new)" },
    inactive: { label: "Inactive", color: "var(--lead-inactive)" },
    pending: { label: "Pending", color: "var(--lead-pending)" },
    active: { label: "Active", color: "var(--lead-active)" },
    onboarded: { label: "Onboarded", color: "var(--lead-onboarded)" },
    solid: { label: "Solid", color: "var(--lead-solid)" },
  };
  const meta = map[status];
  return (
    <span className="wm-status-pill" style={{ borderColor: meta.color, color: meta.color }}>
      {meta.label}
    </span>
  );
}
