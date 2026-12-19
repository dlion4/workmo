// src/pages/recruiter/onboard/Step5RecruitmentKit.tsx — S5 Recruitment Kit, Pitch Customizer & Referral Code
import { KIT_MATERIALS, REGION_OPTIONS } from "../../../data/mockRecruiter";
import { generateRefCode } from "../../../data/format";
import { useToast } from "../../../hooks/useToast";
import type { StepErrorMap } from "../../../schemas/onboardSchemas";
import type { KitMaterial, OnboardingDraft, Region } from "../../../types/workmo";
import { SimulatedBadge } from "../../../components/shared/ChipsAndBadges";
import { recruiterService } from "../../../services/recruiterService";

export function Step5RecruitmentKit({
  draft,
  errors,
  onChange,
  onPreviewKit,
  onOpenQrModal,
  onOpenEligibilityDrawer,
  onOpenSampleRecruits,
}: {
  draft: OnboardingDraft;
  errors: StepErrorMap;
  onChange: (patch: Partial<OnboardingDraft>) => void;
  onPreviewKit: (kit: KitMaterial) => void;
  onOpenQrModal: () => void;
  onOpenEligibilityDrawer: () => void;
  onOpenSampleRecruits: () => void;
}) {
  const { pushToast } = useToast();

  const regionLabel = REGION_OPTIONS.find((r) => r.id === draft.pitchRegion)?.label ?? "Gulf";
  const generatedPitch =
    draft.pitchLanguage === "sw"
      ? `Habari! Je, unatafuta kazi ya kuaminika (${regionLabel}) bila pesa ya mbele ya visa na tiketi? Kupitia WORKMO (Work Now, Pay Later), kampuni inakugharamia mahitaji ya safari na unalipa polepole ukianza kupata mshahara. Jisajili bure hapa ukitumia invite code yangu: ${draft.referralCode}. Hakuna rushwa!`
      : `Hello! Looking for a verified job (${regionLabel}) without paying upfront for visas, medicals, or air tickets? With WORKMO (Work Now, Pay Later), financing covers your upfront placement costs and you repay only once you start earning. Sign up free with my official invite code: ${draft.referralCode}.`;

  const copyText = (text: string, label: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    pushToast("success", `${label} copied`, text.slice(0, 72) + (text.length > 72 ? "…" : ""));
  };

  const handleShareWhatsApp = async () => {
    const res = await recruiterService.shareWhatsAppSimulated(draft.referralCode);
    pushToast(
      "info",
      "SIMULATED WhatsApp share queued",
      `Ref ${res.ref} — Ready to connect WhatsApp Cloud API in Phase 2.`
    );
  };

  return (
    <div className="wm-reveal">
      <div className="d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3 mb-4">
        <div>
          <span className="wm-chip mb-2" style={{ background: "var(--brand-primary-soft)", color: "var(--brand-primary)" }}>
            Step 5 of 8 · Field Kit
          </span>
          <h4 className="fw-bold mb-1">Recruitment Kit & Invite Code</h4>
          <p className="text-secondary small mb-0">
            Claim your unique <code>WM-REF-…</code> code, customize your pitch, and preview at least one kit asset.
          </p>
        </div>
        <div className="d-flex gap-2 flex-wrap">
          <button type="button" className="wm-btn wm-btn-secondary wm-btn-sm" onClick={onOpenEligibilityDrawer}>
            <i className="bi bi-card-checklist" />
            Eligibility Cheatsheet
          </button>
          <button type="button" className="wm-btn wm-btn-ghost wm-btn-sm" onClick={onOpenSampleRecruits}>
            <i className="bi bi-people" />
            Sample Pipeline (12)
          </button>
        </div>
      </div>

      {/* Referral / Invite Code Generator */}
      <div className="wm-ref-code-box mb-4">
        <div className="d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3">
          <div>
            <div className="d-flex align-items-center gap-2 mb-1">
              <span className="text-white-50 small fw-semibold text-uppercase" style={{ letterSpacing: "0.06em" }}>
                Your Unique Invite / Referral Code
              </span>
              <SimulatedBadge label="Active On Submit" />
            </div>
            <div className="wm-ref-code-value wm-tabular">{draft.referralCode}</div>
            <div className="text-white-50 small mt-1">
              Tracks every recruit you bring AND awards KES 50/active client from recruiters you refer.
            </div>
          </div>
          <div className="d-flex flex-wrap gap-2">
            <button
              type="button"
              className="wm-btn wm-btn-accent wm-btn-sm"
              onClick={() => copyText(draft.referralCode, "Referral code")}
            >
              <i className="bi bi-clipboard-check" />
              Copy Code
            </button>
            <button
              type="button"
              className="wm-btn wm-btn-secondary wm-btn-sm"
              onClick={onOpenQrModal}
            >
              <i className="bi bi-qr-code" />
              QR Poster
            </button>
            <button
              type="button"
              className="wm-btn wm-btn-success wm-btn-sm"
              onClick={handleShareWhatsApp}
            >
              <i className="bi bi-whatsapp" />
              Share (Sim)
            </button>
            <button
              type="button"
              className="wm-btn wm-btn-ghost wm-btn-sm text-white border-white border-opacity-25"
              onClick={() => {
                const next = generateRefCode(draft.fullName, draft.homeCounty);
                onChange({ referralCode: next });
                pushToast("info", "New invite code generated", `Updated to ${next}`);
              }}
            >
              <i className="bi bi-arrow-clockwise" />
              Regenerate
            </button>
          </div>
        </div>
      </div>

      {/* Pitch Customizer */}
      <div className="wm-card-muted p-3 p-md-4 mb-4">
        <div className="d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-2 mb-3">
          <div className="fw-bold d-flex align-items-center gap-2">
            <i className="bi bi-megaphone-fill text-primary" />
            Ready-to-Send Pitch Customizer
          </div>
          <div className="d-flex gap-2">
            <select
              className="wm-select py-1 px-2"
              style={{ width: "auto", fontSize: "0.8rem" }}
              value={draft.pitchRegion}
              onChange={(e) => onChange({ pitchRegion: e.target.value as Region })}
            >
              {REGION_OPTIONS.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.label}
                </option>
              ))}
            </select>
            <div className="btn-group btn-group-sm" role="group" aria-label="Pitch language">
              <button
                type="button"
                className={`btn ${draft.pitchLanguage === "en" ? "btn-primary" : "btn-outline-secondary"}`}
                onClick={() => onChange({ pitchLanguage: "en" })}
              >
                EN
              </button>
              <button
                type="button"
                className={`btn ${draft.pitchLanguage === "sw" ? "btn-primary" : "btn-outline-secondary"}`}
                onClick={() => onChange({ pitchLanguage: "sw" })}
              >
                Kiswahili
              </button>
            </div>
          </div>
        </div>
        <div
          className="p-3 rounded-3 border bg-white text-dark small mb-2"
          style={{ borderColor: "var(--border-subtle)", lineHeight: 1.6 }}
        >
          {generatedPitch}
        </div>
        <div className="d-flex justify-content-end gap-2">
          <button
            type="button"
            className="wm-btn wm-btn-primary wm-btn-sm"
            onClick={() => copyText(generatedPitch, "Pitch message")}
          >
            <i className="bi bi-clipboard" />
            Copy Pitch
          </button>
        </div>
      </div>

      {/* Materials Grid */}
      <div className="d-flex align-items-center justify-content-between mb-2">
        <label className="wm-form-label mb-0">
          Field Materials Library <span className="text-danger">*</span>
        </label>
        <span className="small text-secondary wm-tabular">
          {draft.reviewedKitIds.length}/{KIT_MATERIALS.length} previewed
        </span>
      </div>

      {errors.reviewedKitIds && (
        <div className="wm-form-error mb-2">
          <i className="bi bi-exclamation-circle" />
          {errors.reviewedKitIds}
        </div>
      )}

      <div className="row g-3">
        {KIT_MATERIALS.map((kit) => {
          const reviewed = draft.reviewedKitIds.includes(kit.id);
          return (
            <div key={kit.id} className="col-12 col-md-6">
              <div className="wm-card wm-hover-lift p-3 h-100 d-flex flex-column">
                <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                  <span
                    className="wm-chip"
                    style={{
                      background: reviewed ? "var(--brand-success-soft)" : "var(--surface-2)",
                      color: reviewed ? "var(--brand-success)" : "var(--text-secondary)",
                    }}
                  >
                    <i className={`bi ${reviewed ? "bi-check-circle-fill" : "bi-file-earmark-text"}`} />
                    {kit.format}
                  </span>
                  <span className="text-secondary" style={{ fontSize: "0.72rem" }}>
                    {kit.language} · {kit.fileSize}
                  </span>
                </div>
                <h6 className="fw-bold mb-1">{kit.title}</h6>
                <p className="text-secondary small mb-3 flex-grow-1">{kit.summary}</p>
                <div className="d-flex gap-2">
                  <button
                    type="button"
                    className="wm-btn wm-btn-secondary wm-btn-sm flex-grow-1"
                    onClick={() => onPreviewKit(kit)}
                  >
                    <i className="bi bi-eye" />
                    {reviewed ? "Re-open Preview" : "Preview Asset"}
                  </button>
                  <button
                    type="button"
                    className="wm-btn wm-btn-ghost wm-btn-sm"
                    onClick={() => {
                      const next = reviewed ? draft.reviewedKitIds : [...draft.reviewedKitIds, kit.id];
                      onChange({ reviewedKitIds: next });
                      pushToast("info", `SIMULATED download: ${kit.title}`, `${kit.fileSize} asset stamped with ${draft.referralCode}.`);
                    }}
                  >
                    <i className="bi bi-download" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
