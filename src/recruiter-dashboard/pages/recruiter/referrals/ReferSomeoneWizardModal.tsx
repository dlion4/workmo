// src/pages/recruiter/referrals/ReferSomeoneWizardModal.tsx — S3: 3-Step Refer Someone Wizard (?refer=1&step=1..3)
import { useEffect, useState } from "react";
import { KENYA_COUNTIES, REGION_OPTIONS } from "../../../data/mockRecruiter";
import { buildInviteUrl, kes, regionColorVar } from "../../../data/format";
import {
  refZodToMap,
  referStep1Schema,
  referStep2Schema,
  referStep3Schema,
  type ReferralErrorMap,
} from "../../../schemas/referralsSchemas";
import { recruiterService } from "../../../services/recruiterService";
import { useToast } from "../../../hooks/useToast";
import type { ReferralEntry, Region } from "../../../types/workmo";
import { ModalShell } from "../../../components/shared/Overlays";
import { Stepper, type StepDefinition } from "../../../components/shared/Stepper";
import { PhoneInput } from "../../../components/shared/SecurityInputs";
import { RegionBadge, SimulatedBadge } from "../../../components/shared/ChipsAndBadges";
import { InviteQrBox } from "../recruits/InviteQrBox";

const REFER_STEPS: StepDefinition[] = [
  { number: 1, label: "Recruiter Info", shortLabel: "Details", icon: "bi-person-plus" },
  { number: 2, label: "Channel & Pitch", shortLabel: "Invite", icon: "bi-whatsapp" },
  { number: 3, label: "Compliance & Send", shortLabel: "Send", icon: "bi-shield-check" },
];

export function ReferSomeoneWizardModal({
  open,
  onClose,
  stepParam,
  onStepChange,
  referralCode,
  defaultCounty,
  onCreated,
  onOpenReferral,
}: {
  open: boolean;
  onClose: () => void;
  stepParam?: string;
  onStepChange: (step: number) => void;
  referralCode: string;
  defaultCounty: string;
  onCreated: (ref: ReferralEntry) => void;
  onOpenReferral: (id: string) => void;
}) {
  const { pushToast } = useToast();
  const [form, setForm] = useState({
    referredName: "",
    phone: "",
    county: defaultCounty || "Nairobi",
    targetRegion: "gulf" as Region,
    channel: "whatsapp" as "whatsapp" | "sms" | "both" | "share-link",
    language: "sw" as "en" | "sw",
    note: "",
    consentNotSelf: false,
    consentTerms: false,
  });
  const [completedSteps, setCompletedSteps] = useState<number[]>([]);
  const [errors, setErrors] = useState<ReferralErrorMap>({});
  const [errorStep, setErrorStep] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [receipt, setReceipt] = useState<{ referral: ReferralEntry; inviteRef: string } | null>(null);

  const parsedStep = Number(stepParam);
  const step = Number.isFinite(parsedStep) && parsedStep >= 1 && parsedStep <= 3 ? parsedStep : 1;

  useEffect(() => {
    if (open) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- zip original pattern (workmo-recruiter-dashboard-build (2).zip)
      setReceipt(null);
      setErrors({});
      setErrorStep(null);
    }
  }, [open]);

  const patch = (next: Partial<typeof form>) => {
    setForm((prev) => ({ ...prev, ...next }));
    setErrors({});
    setErrorStep(null);
  };

  const resetAll = () => {
    setForm({
      referredName: "",
      phone: "",
      county: defaultCounty || "Nairobi",
      targetRegion: "gulf",
      channel: "whatsapp",
      language: "sw",
      note: "",
      consentNotSelf: false,
      consentTerms: false,
    });
    setCompletedSteps([]);
    setErrors({});
    setErrorStep(null);
    setReceipt(null);
    onStepChange(1);
  };

  const validate = (s: number): boolean => {
    const res =
      s === 1
        ? referStep1Schema.safeParse(form)
        : s === 2
        ? referStep2Schema.safeParse(form)
        : referStep3Schema.safeParse(form);
    if (!res.success) {
      const map = refZodToMap(res.error);
      setErrors(map);
      setErrorStep(s);
      pushToast("warning", `Complete Step ${s}`, Object.values(map)[0] ?? "Please review highlighted fields.");
      return false;
    }
    setErrors({});
    setErrorStep(null);
    return true;
  };

  const handleNext = () => {
    if (!validate(step)) return;
    setCompletedSteps((prev) => (prev.includes(step) ? prev : [...prev, step]));
    if (step < 3) onStepChange(step + 1);
  };

  const handleSubmit = async () => {
    if (!validate(1)) { onStepChange(1); return; }
    if (!validate(2)) { onStepChange(2); return; }
    if (!validate(3)) { onStepChange(3); return; }
    setBusy(true);
    try {
      const res = await recruiterService.createReferralInviteSimulated({
        referredName: form.referredName,
        phone: form.phone,
        county: form.county,
        targetRegion: form.targetRegion,
        channel: form.channel,
        language: form.language,
        note: form.note,
        referralCode,
      });
      setReceipt(res);
      setCompletedSteps([1, 2, 3]);
      onCreated(res.referral);
      pushToast(
        "info",
        `SIMULATED recruiter invite queued (${res.inviteRef})`,
        `${res.referral.referredName} added as onboarding · earns ${kes(50)} per active client.`
      );
    } finally {
      setBusy(false);
    }
  };

  const first = form.referredName.trim().split(/\s+/)[0] || "Friend";
  const inviteUrl = buildInviteUrl(referralCode);
  const msgPreview =
    form.language === "sw"
      ? `Habari ${first}! Jiunge kama mwakilishi wa WORKMO (Ground Team) ukitumia code yangu ${referralCode}. Unapata KES 500 kwa kila mtu anayepata kazi (solid), na mimi napata KES 50 kwa kila mteja active. Jisajili hapa: ${inviteUrl}.`
      : `Hello ${first}! Join WORKMO as a ground recruiter using my official code ${referralCode}. You earn KES 500 per solid placement, and I earn KES 50 per active client you bring. Onboard free here: ${inviteUrl}.`;

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      size="lg"
      title={receipt ? "Recruiter Invite Queued (SIMULATED)" : "Refer Someone to WORKMO"}
      subtitle={
        receipt
          ? "Added to your Referred Recruiters list in 'onboarding' status."
          : `Earn ${kes(50)} recurring per active client brought by every recruiter you invite.`
      }
      headerBadge={<SimulatedBadge label={receipt ? "Invite Queued" : `Step ${step} of 3`} />}
      footer={
        receipt ? (
          <>
            <button type="button" className="wm-btn wm-btn-ghost" onClick={resetAll}>
              <i className="bi bi-plus-circle" />
              Refer Another
            </button>
            <button
              type="button"
              className="wm-btn wm-btn-secondary"
              onClick={() => {
                const id = receipt.referral.id;
                resetAll();
                onOpenReferral(id);
              }}
            >
              <i className="bi bi-window-sidebar" />
              Open Referral Drawer
            </button>
            <button
              type="button"
              className="wm-btn wm-btn-primary"
              onClick={() => {
                resetAll();
                onClose();
              }}
            >
              Done
            </button>
          </>
        ) : (
          <div className="d-flex justify-content-between align-items-center w-100 flex-wrap gap-2">
            <button
              type="button"
              className="wm-btn wm-btn-ghost"
              onClick={() => (step === 1 ? onClose() : onStepChange(step - 1))}
              disabled={busy}
            >
              {step === 1 ? "Cancel" : "← Back"}
            </button>
            {step === 3 ? (
              <button type="button" className="wm-btn wm-btn-accent" onClick={handleSubmit} disabled={busy}>
                {busy && <span className="spinner-border spinner-border-sm" aria-hidden="true" />}
                <i className="bi bi-send-check-fill" />
                Send Invite (SIMULATED)
              </button>
            ) : (
              <button type="button" className="wm-btn wm-btn-primary" onClick={handleNext}>
                Continue →
              </button>
            )}
          </div>
        )
      }
    >
      <div className="page-recr-referrals">
        {receipt ? (
          <div className="row g-3 align-items-center">
            <div className="col-12 col-md-7">
              <div className="d-flex align-items-center gap-2 mb-2">
                <i className="bi bi-patch-check-fill text-success fs-3" />
                <div>
                  <div className="fw-bold">{receipt.referral.referredName}</div>
                  <div className="small text-secondary wm-tabular">
                    {receipt.referral.id} · Invite Ref {receipt.inviteRef}
                  </div>
                </div>
              </div>
              <div className="d-flex flex-wrap gap-2 mb-3">
                <span className="wm-rstat wm-rstat--onboarding">Onboarding</span>
                {receipt.referral.targetRegion && <RegionBadge region={receipt.referral.targetRegion} />}
              </div>
              <div className="wm-card-muted p-3 rounded-3 small">
                <div><strong>County:</strong> {receipt.referral.county}</div>
                <div><strong>Channel:</strong> {receipt.referral.inviteChannel?.toUpperCase()} (SIMULATED)</div>
                <div className="mt-1">
                  Once <strong>{receipt.referral.referredName.split(" ")[0]}</strong> completes R-1 onboarding and brings active clients, you automatically receive{" "}
                  <strong>{kes(50)}</strong> per active client each cycle.
                </div>
              </div>
            </div>
            <div className="col-12 col-md-5">
              <InviteQrBox referralCode={referralCode} leadName={receipt.referral.referredName} />
            </div>
          </div>
        ) : (
          <>
            <div className="mb-4">
              <Stepper
                steps={REFER_STEPS}
                currentStep={step}
                completedSteps={completedSteps}
                errorStep={errorStep}
                onSelectStep={(s) => onStepChange(s)}
              />
            </div>

            {step === 1 && (
              <div className="row g-3 wm-reveal">
                <div className="col-12 col-md-6">
                  <label className="wm-form-label" htmlFor="ref-name">
                    Full Name <span className="text-danger">*</span>
                  </label>
                  <input
                    id="ref-name"
                    type="text"
                    className={`wm-input ${errors.referredName ? "is-invalid" : ""}`}
                    placeholder="e.g. Lydia Chepngetich Ruto"
                    value={form.referredName}
                    onChange={(e) => patch({ referredName: e.target.value })}
                  />
                  {errors.referredName && <div className="wm-form-error">{errors.referredName}</div>}
                </div>
                <div className="col-12 col-md-6">
                  <PhoneInput
                    id="ref-phone"
                    label="Kenyan Mobile (+254)"
                    required
                    value={form.phone}
                    onChange={(val) => patch({ phone: val })}
                    error={errors.phone}
                  />
                </div>
                <div className="col-12 col-md-6">
                  <label className="wm-form-label" htmlFor="ref-county">
                    County <span className="text-danger">*</span>
                  </label>
                  <select
                    id="ref-county"
                    className={`wm-select ${errors.county ? "is-invalid" : ""}`}
                    value={form.county}
                    onChange={(e) => patch({ county: e.target.value })}
                  >
                    <option value="">Select county…</option>
                    {KENYA_COUNTIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                  {errors.county && <div className="wm-form-error">{errors.county}</div>}
                </div>
                <div className="col-12 col-md-6">
                  <label className="wm-form-label">Primary Placement Focus</label>
                  <div className="d-flex flex-wrap gap-1">
                    {REGION_OPTIONS.slice(0, 6).map((r) => {
                      const active = form.targetRegion === r.id;
                      const color = regionColorVar(r.id);
                      return (
                        <button
                          key={r.id}
                          type="button"
                          className="wm-tool-pill"
                          style={active ? { borderColor: color, color, background: "var(--surface-2)" } : undefined}
                          onClick={() => patch({ targetRegion: r.id })}
                        >
                          {r.label.split(" ")[0]}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="d-flex flex-column gap-3 wm-reveal">
                <div className="row g-3">
                  <div className="col-12 col-md-7">
                    <label className="wm-form-label">Invite Delivery Channel (SIMULATED)</label>
                    <div className="btn-group btn-group-sm w-100" role="group">
                      {([
                        { id: "whatsapp", label: "WhatsApp" },
                        { id: "sms", label: "SMS" },
                        { id: "both", label: "Both" },
                        { id: "share-link", label: "Link only" },
                      ] as const).map((ch) => (
                        <button
                          key={ch.id}
                          type="button"
                          className={`btn ${form.channel === ch.id ? "btn-primary" : "btn-outline-secondary"}`}
                          onClick={() => patch({ channel: ch.id })}
                        >
                          {ch.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="col-12 col-md-5">
                    <label className="wm-form-label">Language</label>
                    <div className="btn-group btn-group-sm w-100" role="group">
                      <button
                        type="button"
                        className={`btn ${form.language === "sw" ? "btn-primary" : "btn-outline-secondary"}`}
                        onClick={() => patch({ language: "sw" })}
                      >
                        Kiswahili
                      </button>
                      <button
                        type="button"
                        className={`btn ${form.language === "en" ? "btn-primary" : "btn-outline-secondary"}`}
                        onClick={() => patch({ language: "en" })}
                      >
                        English
                      </button>
                    </div>
                  </div>
                </div>

                <div>
                  <div className="wm-form-label">Message Preview</div>
                  <div className="wm-card-muted p-3 rounded-3 small" style={{ lineHeight: 1.65 }}>
                    {msgPreview}
                  </div>
                </div>

                <div>
                  <label className="wm-form-label" htmlFor="ref-note">Personal Context Note (optional)</label>
                  <textarea
                    id="ref-note"
                    rows={2}
                    className="wm-textarea"
                    placeholder="e.g. Former youth leader in Naivasha with strong hospitality contacts…"
                    value={form.note}
                    onChange={(e) => patch({ note: e.target.value })}
                  />
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="d-flex flex-column gap-3 wm-reveal">
                <div className="wm-card-muted p-3 rounded-3 small">
                  <div className="fw-bold mb-1">Invite Summary</div>
                  <div><strong>Recruiter:</strong> {form.referredName} · {form.phone}</div>
                  <div><strong>Territory:</strong> {form.county} · Focus: {form.targetRegion.toUpperCase()}</div>
                  <div><strong>Code Attached:</strong> <code>{referralCode}</code> · Channel: {form.channel.toUpperCase()}</div>
                </div>

                <div className={`p-3 rounded-3 border ${errors.consentNotSelf || errors.consentTerms ? "border-danger" : ""}`}>
                  <div className="form-check mb-2">
                    <input
                      id="rc-noself"
                      type="checkbox"
                      className="form-check-input"
                      checked={form.consentNotSelf}
                      onChange={(e) => patch({ consentNotSelf: e.target.checked })}
                    />
                    <label className="form-check-label small fw-medium" htmlFor="rc-noself">
                      I confirm this is a real, independent person — not a self-referral or duplicate SIM line.
                    </label>
                  </div>
                  {errors.consentNotSelf && <div className="wm-form-error ms-4 mb-2">{errors.consentNotSelf}</div>}

                  <div className="form-check">
                    <input
                      id="rc-terms"
                      type="checkbox"
                      className="form-check-input"
                      checked={form.consentTerms}
                      onChange={(e) => patch({ consentTerms: e.target.checked })}
                    />
                    <label className="form-check-label small fw-medium" htmlFor="rc-terms">
                      I explained WORKMO&apos;s zero-bribe policy and that KES 50 credits recur while their clients remain active.
                    </label>
                  </div>
                  {errors.consentTerms && <div className="wm-form-error ms-4 mt-1">{errors.consentTerms}</div>}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </ModalShell>
  );
}
