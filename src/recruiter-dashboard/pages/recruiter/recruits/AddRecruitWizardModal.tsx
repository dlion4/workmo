// src/pages/recruiter/recruits/AddRecruitWizardModal.tsx — S4: 4-Step Add Recruit Wizard (deep-linkable ?add=1)
import { useEffect, useState } from "react";
import {
  CONTRACT_INTEREST_OPTIONS,
  ELIGIBILITY_RULES,
  KENYA_COUNTIES,
  REGION_OPTIONS,
  SECTOR_OPTIONS,
} from "../../../data/mockRecruiter";
import { buildInviteUrl, kes, regionColorVar, sectorColorVar } from "../../../data/format";
import {
  addStep1Schema,
  addStep2Schema,
  addStep3Schema,
  toErrorMap,
  type RecruitsErrorMap,
} from "../../../schemas/recruitsSchemas";
import { recruiterService } from "../../../services/recruiterService";
import { useToast } from "../../../hooks/useToast";
import type { RecruitLead, Region, Sector } from "../../../types/workmo";
import { ModalShell } from "../../../components/shared/Overlays";
import { Stepper, type StepDefinition } from "../../../components/shared/Stepper";
import { PhoneInput } from "../../../components/shared/SecurityInputs";
import { LeadStatusChip, RegionBadge, SectorBadge, SimulatedBadge } from "../../../components/shared/ChipsAndBadges";
import { InviteQrBox } from "./InviteQrBox";

const WIZARD_STEPS: StepDefinition[] = [
  { number: 1, label: "Brief Details", shortLabel: "Details", icon: "bi-person-plus" },
  { number: 2, label: "Sector & Target Region", shortLabel: "Interest", icon: "bi-briefcase" },
  { number: 3, label: "Consent & Invite", shortLabel: "Consent", icon: "bi-shield-check" },
  { number: 4, label: "Review & Send Invite", shortLabel: "Review", icon: "bi-send-check" },
];

interface WizardForm {
  name: string;
  phone: string;
  email: string;
  county: string;
  town: string;
  sector: Sector | "";
  targetRegion: Region | "";
  targetRole: string;
  contractInterest: string;
  consentDpa: boolean;
  consentZeroFee: boolean;
  inviteChannel: "whatsapp" | "sms" | "both";
  inviteLanguage: "en" | "sw";
  notes: string;
  scheduleFollowUp: boolean;
  followUpDate: string;
}

function defaultFollowUpInput(): string {
  const d = new Date(Date.now() + 48 * 3600 * 1000);
  d.setMinutes(0, 0, 0);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:00`;
}

const EMPTY_FORM = (): WizardForm => ({
  name: "",
  phone: "",
  email: "",
  county: "",
  town: "",
  sector: "",
  targetRegion: "gulf",
  targetRole: "",
  contractInterest: "total-cover",
  consentDpa: false,
  consentZeroFee: false,
  inviteChannel: "whatsapp",
  inviteLanguage: "sw",
  notes: "",
  scheduleFollowUp: true,
  followUpDate: defaultFollowUpInput(),
});

export function AddRecruitWizardModal({
  open,
  onClose,
  stepParam,
  onStepChange,
  recruiterId,
  referralCode,
  defaultCounty,
  onCreated,
  onOpenLead,
}: {
  open: boolean;
  onClose: () => void;
  stepParam?: string;
  onStepChange: (step: number) => void;
  recruiterId: string;
  referralCode: string;
  defaultCounty: string;
  onCreated: (lead: RecruitLead) => void;
  onOpenLead: (leadId: string) => void;
}) {
  const { pushToast } = useToast();
  const [form, setForm] = useState<WizardForm>(() => EMPTY_FORM());
  const [completedSteps, setCompletedSteps] = useState<number[]>([]);
  const [errors, setErrors] = useState<RecruitsErrorMap>({});
  const [errorStep, setErrorStep] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [receipt, setReceipt] = useState<{ lead: RecruitLead; inviteRef: string; hasFollowUp: boolean } | null>(null);

  const parsedStep = Number(stepParam);
  const step = Number.isFinite(parsedStep) && parsedStep >= 1 && parsedStep <= 4 ? parsedStep : 1;

  useEffect(() => {
    if (open) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- zip original pattern (workmo-recruiter-dashboard-build (2).zip)
      setReceipt(null);
      setErrors({});
      setErrorStep(null);
      setForm((prev) => ({
        ...prev,
        county: prev.county || defaultCounty || "Nairobi",
      }));
    }
  }, [open, defaultCounty]);

  const patch = (next: Partial<WizardForm>) => {
    setForm((prev) => ({ ...prev, ...next }));
    setErrors({});
    setErrorStep(null);
  };

  const resetAll = () => {
    setForm({ ...EMPTY_FORM(), county: defaultCounty || "Nairobi" });
    setCompletedSteps([]);
    setErrors({});
    setErrorStep(null);
    setReceipt(null);
    onStepChange(1);
  };

  const validate = (s: number): boolean => {
    const res =
      s === 1
        ? addStep1Schema.safeParse(form)
        : s === 2
        ? addStep2Schema.safeParse(form)
        : s === 3
        ? addStep3Schema.safeParse(form)
        : { success: true as const };

    if (!res.success && "error" in res) {
      const map = toErrorMap(res.error);
      setErrors(map);
      setErrorStep(s);
      pushToast("warning", `Complete Step ${s}`, Object.values(map)[0] ?? "Please check highlighted fields.");
      return false;
    }
    setErrors({});
    setErrorStep(null);
    return true;
  };

  const handleNext = () => {
    if (!validate(step)) return;
    setCompletedSteps((prev) => (prev.includes(step) ? prev : [...prev, step]));
    if (step < 4) {
      onStepChange(step + 1);
    }
  };

  const handleSubmit = async () => {
    if (!validate(1)) { onStepChange(1); return; }
    if (!validate(2)) { onStepChange(2); return; }
    if (!validate(3)) { onStepChange(3); return; }

    setBusy(true);
    try {
      const res = await recruiterService.createRecruit({
        recruiterId,
        referralCode,
        name: form.name,
        phone: form.phone,
        email: form.email,
        county: form.county,
        town: form.town,
        sector: form.sector as Sector,
        targetRegion: form.targetRegion as Region,
        targetRole: form.targetRole,
        contractInterest: form.contractInterest,
        inviteChannel: form.inviteChannel,
        inviteLanguage: form.inviteLanguage,
        notes: form.notes,
        scheduleFollowUp: form.scheduleFollowUp,
        followUpDate: form.followUpDate,
      });
      setReceipt({ lead: res.lead, inviteRef: res.inviteRef, hasFollowUp: Boolean(res.followUp) });
      setCompletedSteps([1, 2, 3, 4]);
      onCreated(res.lead);
      pushToast(
        "success",
        `${res.lead.name} added (${res.lead.id})`,
        `Status: new · Invite ${res.inviteRef} queued via ${form.inviteChannel.toUpperCase()} (SIMULATED).`
      );
    } finally {
      setBusy(false);
    }
  };

  const selectedSector = SECTOR_OPTIONS.find((s) => s.id === form.sector);
  const selectedRule = ELIGIBILITY_RULES.find((r) => r.region === form.targetRegion);
  const firstName = form.name.trim().split(/\s+/)[0] || "Friend";
  const previewUrl = buildInviteUrl(referralCode);
  const previewMsg =
    form.inviteLanguage === "sw"
      ? `Habari ${firstName}! Umesajiliwa na mwakilishi wa WORKMO kwa nafasi ya ${form.targetRole || "kazi"}. Fungua link hii ya bure ukitumia code ${referralCode}: ${previewUrl}. Hakuna malipo ya rushwa!`
      : `Hello ${firstName}! Your WORKMO recruiter added you for ${form.targetRole || "a placement"}. Finish your free signup using code ${referralCode}: ${previewUrl}. Zero upfront bribes.`;

  return (
    <ModalShell
      open={open}
      onClose={onClose}
      size="lg"
      title={receipt ? "Recruit Added & Invite Queued" : "Add Recruit Wizard"}
      subtitle={
        receipt
          ? "Saved locally. Status stays 'new' until the client opens the invite and becomes 'pending'."
          : "Capture brief field details (4 steps). Status starts at 'new' and advances only via client/admin events."
      }
      headerBadge={
        receipt ? (
          <SimulatedBadge label="Invite Queued · SIM" />
        ) : (
          <SimulatedBadge label={`Step ${step} of 4`} />
        )
      }
      footer={
        receipt ? (
          <>
            <button type="button" className="wm-btn wm-btn-ghost" onClick={resetAll}>
              <i className="bi bi-plus-circle" />
              Add Another Recruit
            </button>
            <button
              type="button"
              className="wm-btn wm-btn-secondary"
              onClick={() => {
                const id = receipt.lead.id;
                resetAll();
                onOpenLead(id);
              }}
            >
              <i className="bi bi-window-sidebar" />
              Open Lead Drawer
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
          <div className="d-flex align-items-center justify-content-between w-100 flex-wrap gap-2">
            <button
              type="button"
              className="wm-btn wm-btn-ghost"
              onClick={() => (step === 1 ? onClose() : onStepChange(step - 1))}
              disabled={busy}
            >
              {step === 1 ? "Cancel" : "← Back"}
            </button>
            <div className="d-flex align-items-center gap-2">
              {step === 4 ? (
                <button
                  type="button"
                  className="wm-btn wm-btn-accent"
                  onClick={handleSubmit}
                  disabled={busy}
                >
                  {busy && <span className="spinner-border spinner-border-sm" aria-hidden="true" />}
                  <i className="bi bi-send-check-fill" />
                  Submit & Queue Invite (SIM)
                </button>
              ) : (
                <button type="button" className="wm-btn wm-btn-primary" onClick={handleNext}>
                  Continue →
                </button>
              )}
            </div>
          </div>
        )
      }
    >
      {receipt ? (
        <div className="row g-3 align-items-center">
          <div className="col-12 col-md-7">
            <div className="d-flex align-items-center gap-2 mb-2">
              <i className="bi bi-patch-check-fill text-success fs-3" />
              <div>
                <div className="fw-bold">{receipt.lead.name}</div>
                <div className="small text-secondary wm-tabular">
                  {receipt.lead.id} · Ref {receipt.inviteRef}
                </div>
              </div>
            </div>
            <div className="d-flex flex-wrap gap-2 mb-3">
              <LeadStatusChip status={receipt.lead.status} />
              <RegionBadge region={receipt.lead.targetRegion} />
              <SectorBadge sector={receipt.lead.sector} />
            </div>
            <div className="wm-card-muted p-3 rounded-3 small d-flex flex-column gap-1">
              <div><strong>Target role:</strong> {receipt.lead.targetRole}</div>
              <div><strong>County:</strong> {receipt.lead.county}{receipt.lead.town ? `, ${receipt.lead.town}` : ""}</div>
              <div><strong>Projected commission:</strong> <span className="fw-bold text-primary wm-tabular">{kes(500)}</span> (vests on <strong>solid</strong>)</div>
              {receipt.hasFollowUp && (
                <div className="text-success mt-1">
                  <i className="bi bi-calendar-check me-1" />
                  Follow-up reminder automatically added to S6 queue.
                </div>
              )}
            </div>
            <p className="text-secondary small mt-3 mb-0">
              <strong>Note:</strong> No live SMS/WhatsApp message was sent. In Phase 2, Africa&apos;s Talking &amp; WhatsApp Cloud API will deliver the invite and advance this lead to <code>pending</code> once the recruit starts signup.
            </p>
          </div>
          <div className="col-12 col-md-5">
            <InviteQrBox
              referralCode={referralCode}
              leadId={receipt.lead.id}
              leadName={receipt.lead.name}
            />
          </div>
        </div>
      ) : (
        <>
          <div className="mb-4">
            <Stepper
              steps={WIZARD_STEPS}
              currentStep={step}
              completedSteps={completedSteps}
              errorStep={errorStep}
              onSelectStep={(s) => onStepChange(s)}
            />
          </div>

          {step === 1 && (
            <div className="row g-3 wm-reveal">
              <div className="col-12 col-md-6">
                <label className="wm-form-label" htmlFor="ar-name">
                  Full Name <span className="text-danger">*</span>
                </label>
                <input
                  id="ar-name"
                  type="text"
                  className={`wm-input ${errors.name ? "is-invalid" : ""}`}
                  placeholder="e.g. Beatrice Akinyi Omondi"
                  value={form.name}
                  onChange={(e) => patch({ name: e.target.value })}
                />
                {errors.name && (
                  <div className="wm-form-error">
                    <i className="bi bi-exclamation-circle" />
                    {errors.name}
                  </div>
                )}
              </div>

              <div className="col-12 col-md-6">
                <PhoneInput
                  id="ar-phone"
                  label="Kenyan Mobile (+254)"
                  required
                  value={form.phone}
                  onChange={(val) => patch({ phone: val })}
                  error={errors.phone}
                  hint="Masked automatically in the table & default exports."
                />
              </div>

              <div className="col-12 col-md-4">
                <label className="wm-form-label" htmlFor="ar-county">
                  Home / Current County <span className="text-danger">*</span>
                </label>
                <select
                  id="ar-county"
                  className={`wm-select ${errors.county ? "is-invalid" : ""}`}
                  value={form.county}
                  onChange={(e) => patch({ county: e.target.value })}
                >
                  <option value="">Select county…</option>
                  {KENYA_COUNTIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
                {errors.county && (
                  <div className="wm-form-error">
                    <i className="bi bi-exclamation-circle" />
                    {errors.county}
                  </div>
                )}
              </div>

              <div className="col-12 col-md-4">
                <label className="wm-form-label" htmlFor="ar-town">
                  Town / Ward (optional)
                </label>
                <input
                  id="ar-town"
                  type="text"
                  className="wm-input"
                  placeholder="e.g. Kasarani, Webuye…"
                  value={form.town}
                  onChange={(e) => patch({ town: e.target.value })}
                />
              </div>

              <div className="col-12 col-md-4">
                <label className="wm-form-label" htmlFor="ar-email">
                  Email (optional)
                </label>
                <input
                  id="ar-email"
                  type="email"
                  className={`wm-input ${errors.email ? "is-invalid" : ""}`}
                  placeholder="name@example.co.ke"
                  value={form.email}
                  onChange={(e) => patch({ email: e.target.value })}
                />
                {errors.email && (
                  <div className="wm-form-error">
                    <i className="bi bi-exclamation-circle" />
                    {errors.email}
                  </div>
                )}
              </div>

              <div className="col-12">
                <div className="wm-card-muted p-3 rounded-3 small text-secondary d-flex align-items-start gap-2">
                  <i className="bi bi-info-circle text-primary mt-1" />
                  <span>
                    Keep intake brief — do <strong>not</strong> ask for passport copies or National ID scans here. The recruit uploads their own verified KYC documents securely after clicking their invite link.
                  </span>
                </div>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="d-flex flex-column gap-3 wm-reveal">
              <div>
                <label className="wm-form-label">
                  Sector of Interest <span className="text-danger">*</span>
                </label>
                <div className="row g-2">
                  {SECTOR_OPTIONS.map((sec) => {
                    const selected = form.sector === sec.id;
                    const color = sectorColorVar(sec.id);
                    return (
                      <div key={sec.id} className="col-6 col-sm-4 col-md-3">
                        <button
                          type="button"
                          className={`wm-pick-tile ${selected ? "is-selected" : ""}`}
                          onClick={() => patch({ sector: sec.id })}
                        >
                          <div className="d-flex align-items-center justify-content-between mb-1">
                            <span className="rounded-circle" style={{ width: 8, height: 8, background: color }} />
                            {selected && <i className="bi bi-check-circle-fill text-primary small" />}
                          </div>
                          <div className="fw-semibold" style={{ fontSize: "0.78rem" }}>{sec.label}</div>
                        </button>
                      </div>
                    );
                  })}
                </div>
                {errors.sector && (
                  <div className="wm-form-error mt-1">
                    <i className="bi bi-exclamation-circle" />
                    {errors.sector}
                  </div>
                )}
              </div>

              <div className="row g-3">
                <div className="col-12 col-md-6">
                  <label className="wm-form-label" htmlFor="ar-role">
                    Desired Job Role <span className="text-danger">*</span>
                  </label>
                  <input
                    id="ar-role"
                    type="text"
                    className={`wm-input ${errors.targetRole ? "is-invalid" : ""}`}
                    placeholder="e.g. Heavy Truck Driver (Riyadh)"
                    value={form.targetRole}
                    onChange={(e) => patch({ targetRole: e.target.value })}
                  />
                  {errors.targetRole && (
                    <div className="wm-form-error">
                      <i className="bi bi-exclamation-circle" />
                      {errors.targetRole}
                    </div>
                  )}
                  {selectedSector && (
                    <div className="d-flex flex-wrap gap-1 mt-2">
                      {selectedSector.suggestions.map((sug) => (
                        <button
                          key={sug}
                          type="button"
                          className="wm-btn wm-btn-ghost wm-btn-sm py-0 px-2"
                          style={{ fontSize: "0.7rem" }}
                          onClick={() => patch({ targetRole: sug })}
                        >
                          + {sug}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="col-12 col-md-6">
                  <label className="wm-form-label" htmlFor="ar-contract">
                    Likely Financing Contract <span className="text-danger">*</span>
                  </label>
                  <select
                    id="ar-contract"
                    className="wm-select"
                    value={form.contractInterest}
                    onChange={(e) => patch({ contractInterest: e.target.value })}
                  >
                    {CONTRACT_INTEREST_OPTIONS.map((c) => (
                      <option key={c.id} value={c.id}>{c.label} — {c.note}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="wm-form-label">
                  Target Placement Region <span className="text-danger">*</span>
                </label>
                <div className="row g-2">
                  {REGION_OPTIONS.map((reg) => {
                    const selected = form.targetRegion === reg.id;
                    const color = regionColorVar(reg.id);
                    return (
                      <div key={reg.id} className="col-6 col-md-3">
                        <button
                          type="button"
                          className={`wm-pick-tile ${selected ? "is-selected" : ""}`}
                          style={selected ? { borderColor: color } : undefined}
                          onClick={() => patch({ targetRegion: reg.id })}
                        >
                          <div className="d-flex align-items-center justify-content-between mb-1">
                            <span className="rounded-circle" style={{ width: 8, height: 8, background: color }} />
                            {selected && <i className="bi bi-check-circle-fill small" style={{ color }} />}
                          </div>
                          <div className="fw-semibold" style={{ fontSize: "0.78rem" }}>{reg.label}</div>
                          <div className="text-secondary" style={{ fontSize: "0.68rem" }}>{reg.highlight}</div>
                        </button>
                      </div>
                    );
                  })}
                </div>
                {selectedRule && (
                  <div className="wm-card-muted p-2 px-3 rounded-3 mt-2 small text-secondary d-flex justify-content-between flex-wrap gap-2">
                    <span><strong>Indicative salary:</strong> {selectedRule.salaryBandKes}</span>
                    <span><strong>Typical ETA:</strong> {selectedRule.typicalTimeline}</span>
                    <span><strong>Min age:</strong> {selectedRule.minAge}+</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="d-flex flex-column gap-3 wm-reveal">
              <div className="row g-3">
                <div className="col-12 col-md-6">
                  <label className="wm-form-label">Invite Delivery Channel (SIMULATED)</label>
                  <div className="btn-group btn-group-sm w-100" role="group" aria-label="Invite channel">
                    {([
                      { id: "whatsapp", label: "WhatsApp", icon: "bi-whatsapp" },
                      { id: "sms", label: "SMS", icon: "bi-chat-dots" },
                      { id: "both", label: "Both", icon: "bi-send" },
                    ] as const).map((ch) => (
                      <button
                        key={ch.id}
                        type="button"
                        className={`btn ${form.inviteChannel === ch.id ? "btn-primary" : "btn-outline-secondary"}`}
                        onClick={() => patch({ inviteChannel: ch.id })}
                      >
                        <i className={`bi ${ch.icon} me-1`} />
                        {ch.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="col-12 col-md-6">
                  <label className="wm-form-label">Invite Pitch Language</label>
                  <div className="btn-group btn-group-sm w-100" role="group" aria-label="Invite language">
                    <button
                      type="button"
                      className={`btn ${form.inviteLanguage === "sw" ? "btn-primary" : "btn-outline-secondary"}`}
                      onClick={() => patch({ inviteLanguage: "sw" })}
                    >
                      Kiswahili
                    </button>
                    <button
                      type="button"
                      className={`btn ${form.inviteLanguage === "en" ? "btn-primary" : "btn-outline-secondary"}`}
                      onClick={() => patch({ inviteLanguage: "en" })}
                    >
                      English
                    </button>
                  </div>
                </div>
              </div>

              <div>
                <div className="wm-form-label">Invite Message Preview</div>
                <div className="wm-card-muted p-3 rounded-3 small" style={{ lineHeight: 1.6 }}>
                  {previewMsg}
                </div>
              </div>

              <div>
                <label className="wm-form-label" htmlFor="ar-notes">Field Notes (optional)</label>
                <textarea
                  id="ar-notes"
                  rows={2}
                  className="wm-textarea"
                  placeholder="e.g. Met at Bungoma polytechnic; already holds NITA Grade III and valid passport."
                  value={form.notes}
                  onChange={(e) => patch({ notes: e.target.value })}
                />
                <div className="wm-form-hint wm-tabular">{form.notes.length}/320 characters</div>
              </div>

              <div className="wm-card-muted p-3 rounded-3">
                <div className="form-check form-switch mb-2">
                  <input
                    id="ar-sched"
                    type="checkbox"
                    className="form-check-input"
                    checked={form.scheduleFollowUp}
                    onChange={(e) => patch({ scheduleFollowUp: e.target.checked })}
                  />
                  <label className="form-check-label small fw-semibold" htmlFor="ar-sched">
                    Schedule a 48-hour follow-up reminder if still not signed up
                  </label>
                </div>
                {form.scheduleFollowUp && (
                  <input
                    type="datetime-local"
                    className="wm-input"
                    style={{ maxWidth: 260 }}
                    value={form.followUpDate}
                    onChange={(e) => patch({ followUpDate: e.target.value })}
                  />
                )}
              </div>

              <div className={`p-3 rounded-3 border ${errors.consentDpa || errors.consentZeroFee ? "border-danger" : ""}`}>
                <div className="form-check mb-2">
                  <input
                    id="ar-dpa"
                    type="checkbox"
                    className="form-check-input"
                    checked={form.consentDpa}
                    onChange={(e) => patch({ consentDpa: e.target.checked })}
                  />
                  <label className="form-check-label small fw-medium" htmlFor="ar-dpa">
                    The recruit gave clear verbal or written consent to share their phone &amp; job interest with WORKMO (Kenya DPA 2019).
                  </label>
                </div>
                {errors.consentDpa && (
                  <div className="wm-form-error ms-4 mb-2">
                    <i className="bi bi-exclamation-circle" />
                    {errors.consentDpa}
                  </div>
                )}

                <div className="form-check">
                  <input
                    id="ar-nofee"
                    type="checkbox"
                    className="form-check-input"
                    checked={form.consentZeroFee}
                    onChange={(e) => patch({ consentZeroFee: e.target.checked })}
                  />
                  <label className="form-check-label small fw-medium" htmlFor="ar-nofee">
                    I collected zero cash fees, bribes, or physical passport deposits from this recruit.
                  </label>
                </div>
                {errors.consentZeroFee && (
                  <div className="wm-form-error ms-4 mt-1">
                    <i className="bi bi-exclamation-circle" />
                    {errors.consentZeroFee}
                  </div>
                )}
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="d-flex flex-column gap-3 wm-reveal">
              <div className="row g-3">
                <div className="col-12 col-md-6">
                  <div className="wm-card-muted p-3 rounded-3 h-100 small">
                    <div className="d-flex justify-content-between align-items-center mb-2">
                      <span className="fw-bold text-uppercase text-secondary" style={{ fontSize: "0.7rem" }}>
                        1. Recruit Details
                      </span>
                      <button type="button" className="btn btn-link btn-sm p-0 text-decoration-none" onClick={() => onStepChange(1)}>
                        Edit
                      </button>
                    </div>
                    <div><strong>Name:</strong> {form.name}</div>
                    <div><strong>Phone:</strong> <span className="wm-tabular">{form.phone}</span></div>
                    <div><strong>Location:</strong> {form.county}{form.town ? `, ${form.town}` : ""}</div>
                    {form.email && <div><strong>Email:</strong> {form.email}</div>}
                  </div>
                </div>

                <div className="col-12 col-md-6">
                  <div className="wm-card-muted p-3 rounded-3 h-100 small">
                    <div className="d-flex justify-content-between align-items-center mb-2">
                      <span className="fw-bold text-uppercase text-secondary" style={{ fontSize: "0.7rem" }}>
                        2. Interest &amp; Target
                      </span>
                      <button type="button" className="btn btn-link btn-sm p-0 text-decoration-none" onClick={() => onStepChange(2)}>
                        Edit
                      </button>
                    </div>
                    <div className="d-flex flex-wrap gap-1 mb-1">
                      {form.sector && <SectorBadge sector={form.sector} />}
                      {form.targetRegion && <RegionBadge region={form.targetRegion} />}
                    </div>
                    <div><strong>Role:</strong> {form.targetRole}</div>
                    <div>
                      <strong>Contract:</strong>{" "}
                      {CONTRACT_INTEREST_OPTIONS.find((c) => c.id === form.contractInterest)?.label}
                    </div>
                  </div>
                </div>
              </div>

              <div className="wm-card p-3 small">
                <div className="fw-bold mb-2">
                  <i className="bi bi-diagram-3 text-primary me-1" />
                  What happens after you submit?
                </div>
                <div className="d-flex align-items-center gap-2 flex-wrap">
                  <LeadStatusChip status="new" />
                  <i className="bi bi-arrow-right text-secondary" />
                  <span className="text-secondary">Invite link &amp; <code>{referralCode}</code> sent</span>
                  <i className="bi bi-arrow-right text-secondary" />
                  <LeadStatusChip status="pending" />
                  <i className="bi bi-arrow-right text-secondary" />
                  <span className="text-secondary">Client completes signup &amp; job</span>
                  <i className="bi bi-arrow-right text-secondary" />
                  <LeadStatusChip status="solid" />
                  <span className="fw-bold text-success wm-tabular">(+{kes(500)})</span>
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </ModalShell>
  );
}
