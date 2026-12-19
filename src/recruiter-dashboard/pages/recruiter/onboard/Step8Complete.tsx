// src/pages/recruiter/onboard/Step8Complete.tsx — S8 Post-Onboard Celebration & Route to R-2
import { fmtDate, kes, maskAccount, maskPhone } from "../../../data/format";
import { KENYA_BANKS } from "../../../data/mockRecruiter";
import { useToast } from "../../../hooks/useToast";
import type { OnboardingDraft, RecruiterRoute } from "../../../types/workmo";
import { SimulatedBadge } from "../../../components/shared/ChipsAndBadges";

export function Step8Complete({
  draft,
  onNavigate,
  onOpenQrModal,
  onOpenChangeRequest,
  onRestartDemo,
}: {
  draft: OnboardingDraft;
  onNavigate: (route: RecruiterRoute) => void;
  onOpenQrModal: () => void;
  onOpenChangeRequest: () => void;
  onRestartDemo: () => void;
}) {
  const { pushToast } = useToast();
  const bank = KENYA_BANKS.find((b) => b.id === draft.bankId);

  const handleCopy = (val: string, label: string) => {
    navigator.clipboard?.writeText(val).catch(() => {});
    pushToast("success", `${label} copied`, val);
  };

  return (
    <div className="wm-reveal wm-flash-received">
      <div
        className="rounded-4 p-4 p-md-5 mb-4 text-center position-relative overflow-hidden"
        style={{ background: "var(--brand-navy)", color: "#FFFFFF" }}
      >
        <div
          className="rounded-circle mx-auto mb-3 d-inline-flex align-items-center justify-content-center"
          style={{
            width: 68,
            height: 68,
            background: "rgba(14, 166, 98, 0.2)",
            border: "2px solid var(--brand-secondary)",
            color: "#6EE7B7",
          }}
        >
          <i className="bi bi-patch-check-fill fs-1" />
        </div>

        <div className="mb-2">
          <SimulatedBadge label="Onboarding Complete · SIMULATED Record" />
        </div>
        <h3 className="fw-bold mb-2">Welcome aboard, {draft.fullName.split(" ")[0] || "Recruiter"}!</h3>
        <p className="text-white-50 mx-auto mb-4" style={{ maxWidth: 540 }}>
          Your ground-team profile is active, your payment settlement details are locked for your protection, and your official referral code is ready to share.
        </p>

        <div className="row g-3 justify-content-center mb-4">
          <div className="col-12 col-sm-5 col-lg-4">
            <div className="p-3 rounded-3" style={{ background: "rgba(255,255,255,0.08)", border: "1px solid rgba(255,255,255,0.14)" }}>
              <div className="text-white-50 text-uppercase fw-semibold" style={{ fontSize: "0.68rem", letterSpacing: "0.06em" }}>
                Recruiter ID
              </div>
              <div className="fw-bold wm-font-display wm-tabular fs-5 mt-1 text-white">
                {draft.recruiterId || "WM-RCT-0412"}
              </div>
            </div>
          </div>
          <div className="col-12 col-sm-5 col-lg-4">
            <div className="p-3 rounded-3" style={{ background: "rgba(255,176,32,0.14)", border: "1px solid rgba(255,176,32,0.42)" }}>
              <div className="text-white-50 text-uppercase fw-semibold" style={{ fontSize: "0.68rem", letterSpacing: "0.06em" }}>
                Issued Referral Code
              </div>
              <div className="fw-bold wm-font-display wm-tabular fs-5 mt-1" style={{ color: "var(--brand-accent)" }}>
                {draft.referralCode}
              </div>
            </div>
          </div>
        </div>

        <div className="d-flex justify-content-center flex-wrap gap-2">
          <button type="button" className="wm-btn wm-btn-accent wm-btn-lg" onClick={() => onNavigate("/recruiter")}>
            <i className="bi bi-grid-1x2-fill" />
            Enter Command Center (R-2) →
          </button>
          <button type="button" className="wm-btn wm-btn-secondary wm-btn-lg" onClick={() => handleCopy(draft.referralCode, "Referral code")}>
            <i className="bi bi-clipboard-check" />
            Copy Code
          </button>
          <button type="button" className="wm-btn wm-btn-ghost wm-btn-lg text-white border-white border-opacity-25" onClick={onOpenQrModal}>
            <i className="bi bi-qr-code" />
            QR Poster
          </button>
        </div>
      </div>

      {/* Locked Snapshot & Next Route Cards */}
      <div className="row g-3 mb-4">
        <div className="col-12 col-lg-7">
          <div className="wm-summary-section wm-summary-section--locked h-100">
            <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 mb-3">
              <div className="d-flex align-items-center gap-2">
                <span className="wm-lock-badge">
                  <i className="bi bi-lock-fill" />
                  Payment Locked
                </span>
                <span className="fw-bold small">Submitted {fmtDate(draft.submittedAt || new Date().toISOString(), true)}</span>
              </div>
              <button type="button" className="wm-btn wm-btn-navy wm-btn-sm" onClick={onOpenChangeRequest}>
                Request Admin Change →
              </button>
            </div>
            <div className="row g-3 small">
              <div className="col-6">
                <div className="text-secondary">Commission Model</div>
                <div className="fw-bold">
                  {draft.commissionModel === "per-head" ? `Per-Head (${kes(500)}/solid)` : `Recurring (${kes(350)}/mo)`}
                </div>
              </div>
              <div className="col-6">
                <div className="text-secondary">Payout Form</div>
                <div className="fw-bold">
                  {draft.payoutForm === "instant" ? "Instant-on-Solid" : "Monthly Cycle"}
                </div>
              </div>
              <div className="col-6">
                <div className="text-secondary">M-Pesa B2C Line</div>
                <div className="fw-bold wm-tabular">{maskPhone(draft.mpesaPhone)}</div>
              </div>
              <div className="col-6">
                <div className="text-secondary">Bank Settlement</div>
                <div className="fw-bold wm-tabular">
                  {bank?.name ?? "KCB"} · {maskAccount(draft.bankAccountNumber)}
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="col-12 col-lg-5">
          <div className="wm-card p-3 h-100 d-flex flex-column justify-content-between">
            <div>
              <h6 className="fw-bold mb-2">Launch Checklist</h6>
              <div className="d-flex flex-column gap-2 small">
                <button
                  type="button"
                  className="wm-dropdown-item border"
                  onClick={() => onNavigate("/recruiter/recruits")}
                >
                  <i className="bi bi-person-plus-fill text-primary" />
                  <span>Add your first recruit lead (R-3)</span>
                </button>
                <button
                  type="button"
                  className="wm-dropdown-item border"
                  onClick={() => onNavigate("/recruiter/wallet")}
                >
                  <i className="bi bi-wallet2 text-success" />
                  <span>Inspect Payment Wallet (R-4)</span>
                </button>
                <button
                  type="button"
                  className="wm-dropdown-item border"
                  onClick={() =>
                    pushToast(
                      "success",
                      "SIMULATED Welcome Certificate prepared",
                      `Issued for ${draft.recruiterId || "WM-RCT-0412"} (${draft.signatureHash}).`
                    )
                  }
                >
                  <i className="bi bi-file-earmark-pdf-fill text-danger" />
                  <span>Download Welcome Certificate (Sim PDF)</span>
                </button>
              </div>
            </div>
            <div className="text-end mt-3">
              <button type="button" className="btn btn-link btn-sm text-secondary text-decoration-none p-0" onClick={onRestartDemo}>
                Reset onboarding demo & start again
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
